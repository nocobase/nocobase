import {
  corePolicies,
  nodePolicy,
  seatsOf,
  type Seat as PolicySeat,
  type Verdict,
} from './policies.js';
import type { AvailableAction, ExtensionInput } from '../../shared/actions.js';
import { matchActions, type ApprovalActions } from './actions.js';
import type {
  ApprovalExtensionRegistry,
  TaskActionInputFields,
} from '../spi.js';
import { markWriteBackRows } from '../documents/write-back.js';
import {
  compatibleDraft,
  checkPersonFields,
  prepareRelationValues,
  stampDraftRelations,
} from '../documents/relations.js';
import { noticePerson, type NoticePerson } from '../notifications/people.js';
import {
  isNodeEvent,
  deliveryChannels,
  type NoticeExtension,
  defaultNoticeRule,
  type NoticeEvent,
} from '../../shared/notifications/templates.js';
import { isSequential } from '../../shared/definition/approval-mode.js';
import { applicant, scopeLookup } from './assignees.js';
import {
  flowCondition,
  userConditions,
  type UsesScope,
} from '../../shared/user-scope.js';
import { resolveApprovalScope } from './people.js';
import { lockFlow } from '../definitions/service.js';

/**
 * The approval engine (`docs/approval/spec/engine.md`): the second layer of an approval lifecycle. While a document is
 * `running` it walks the locked version's flow, creates and settles tasks, writes the timeline, and fires the
 * conclusion (`approve`, `reject`, `return`) on the document's lifecycle when it reaches one.
 *
 * Every operation is one `runtime.transaction()`: it deduplicates by run and `requestId`. Changes to the run take
 * its `revision` with a conditional update, while comments lock the run without advancing it.
 * The engine fires the conclusion expecting the record version the run entered with (section 6), and checks who may do
 * what inside an approval (applicant, assignee); business actions such as `documents/manage` are checked by the
 * routes, which tell the engine with `admin`.
 */
import { createHash } from 'node:crypto';
import { fieldOptionKey } from '../../shared/field-display.js';
import { canonical } from '../../shared/definition/canonical.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import type {
  DatabaseConnection,
  DatabaseDriverRuntimeContext,
  DatabaseManager,
  RepositoryFilter,
} from '@nocobase/db';
import {
  LifecycleError,
  type EnterStateHookContext,
  type JsonObject,
  type LifecycleTransaction,
  type StateHookContext,
} from '@nocobase/lifecycle';

import {
  COLLECTIONS,
  lifecycleDefinitionName,
  USER_COLLECTION,
} from '../../shared/names.js';
import type {
  ApprovalLifecycleHooks,
  ApprovalLifecycleTypes,
  DocumentFields,
  DocumentRow,
  DocumentState,
} from '../documents/lifecycle.js';
import type {
  ActContext,
  AutoAction,
  BaseContext,
  LeaveContext,
  NodeContext,
  UserRef,
} from '../../shared/hooks.js';
import { hasHook, isHookFile } from '../code/hooks.js';
import type {
  ApprovalHookRuntime,
  HookViolation,
} from '../code/hook-runtime.js';
import {
  HOOK_OPERATION_BUDGET_MS,
  type HookExecutionBudget,
} from '../code/sandbox.js';
import { actionAllowsSet, hookCanSetField } from '../code/hook-set.js';
import { fieldChanges } from '../documents/changes.js';
import {
  bindAttachments,
  type AttachmentRow,
} from '../documents/attachments.js';
import { userRefs } from '../documents/users.js';
import {
  checkValues,
  checkWritable,
  storedDocumentValues,
  numericDocumentValues,
} from '../documents/fields.js';
import type {
  CompiledApproveNode,
  CompiledCcNode,
  CompiledHandleNode,
  CompiledNode,
  FlowModel,
} from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';

import { chooseBranch, nodeAfter, pathOf } from './flow.js';
import { activePeople, type ApprovalPeopleDirectory } from './people.js';
import {
  OPEN_TASK_STATUSES,
  sameId,
  type AutoReason,
  type EventAction,
  type EventRow,
  type NodeRunRow,
  type RequestRow,
  type RunRow,
  type RunStatus,
  type TaskKind,
  type TaskRow,
  type TaskStatus,
} from './rows.js';

type Id = string | number;
type WorkNode = CompiledApproveNode | CompiledHandleNode;
type HookAction = ActContext<object>['action'] | (string & {});
type AutoDecision = {
  reason: AutoReason;
  comment: string | null;
  from?: string;
};
type Seat = Pick<TaskRow, 'assigneeId' | 'seat'> & {
  readonly attemptedUserId?: string;
  readonly rule?: unknown;
  readonly reason?: string;
};

const HOOK_ACTIONS: Readonly<Record<string, string>> = {
  approved: 'approve',
  rejected: 'reject',
  done: 'done',
  returned: 'return',
  transferred: 'transfer',
};

function hookTaskStatus(
  task: TaskRow,
  extensions: ApprovalExtensionRegistry | undefined,
): string {
  if (task.auto) return 'autoApprove';
  if (Object.hasOwn(HOOK_ACTIONS, task.status))
    return HOOK_ACTIONS[task.status];
  for (const handler of extensions?.taskActions.values() ?? [])
    for (const [action, status] of Object.entries(handler.hookActions ?? {}))
      if (status === task.status) return action;
  return task.status;
}

/** Who acts. `admin` is set by a route that checked `approvalFlows.documents/manage` or an extension's administrator action. */
export interface EngineActor {
  readonly authorization?:
    | import('@nocobase/app-plugin-authorization').AuthorizationContext
    | undefined;
  readonly id: string;
  readonly viaAgent?: boolean;
  readonly admin?: boolean;
  /** The actor's language, for messages. */
  readonly locale?: string;
  readonly timeZone?: string | undefined;
}

/** Document values submitted under the current operation's field permissions. */
export type RecordValues = Readonly<Record<string, unknown>>;

export interface EngineResult {
  readonly documentId: string;
  readonly runId: string | null;
  readonly taskId?: string;
  readonly status: DocumentState;
  /** Whether the same `requestId` had done this already. */
  readonly replayed: boolean;
  readonly reviewRequired?: boolean;
}

export interface EngineOptions {
  readonly extensions?: ApprovalExtensionRegistry | undefined;
  readonly actions?: ApprovalActions | undefined;
  readonly database: DatabaseManager;
  readonly runtime: {
    transaction<R>(work: (tx: LifecycleTransaction) => Promise<R>): Promise<R>;
  };
  readonly definitions: {
    announce?: import('../definitions/service.js').ApprovalDefinitionsService['announce'];
    models?: import('../definitions/service.js').ApprovalDefinitionsService['models'];
    model(versionId: Id, connection?: DatabaseConnection): Promise<FlowModel>;
    versionFor(key: string, initiator?: string): Promise<FlowModel | undefined>;
  };
  readonly people: ApprovalPeopleDirectory;
  readonly clock?: () => Date;
  readonly hookRuntime?: ApprovalHookRuntime;
  /** The application's language, for what the engine writes once for every reader, such as a document's title. */
  readonly defaultLocale?: string;
  readonly deleteAttachment?: (file: AttachmentRow) => Promise<void>;
  /** Where notices go after each commit (section 9); none are sent without one. */
  readonly notifier?: () => ApprovalNotifier | undefined;
  readonly logger?: {
    error(message: string, details: Record<string, unknown>): void;
  };
}

/**
 * What the engine tells people (section 9): `todo` a new open task to its assignee, `cc` a copy, `unassigned` a task
 * nobody was found for (to the administrators, whom the notifier finds), `approved` / `rejected` / `returned` the
 * conclusion to the applicant.
 */
export type ApprovalNoticeType = NoticeEvent;

export interface ApprovalNotice {
  readonly direct?: boolean;
  readonly extension?: NoticeExtension;
  readonly bodySuffix?: (locale: string) => string;
  readonly rule?: ReturnType<typeof defaultNoticeRule>;
  readonly variables?: Readonly<Record<string, string>>;
  readonly applicant?: NoticePerson | undefined;
  readonly actor?: NoticePerson | undefined;
  readonly type: NoticeEvent;
  readonly channelTypes: readonly string[];
  readonly key: string;
  readonly userIds: readonly string[];
  readonly model: FlowModel;
  readonly document: Pick<
    DocumentRow,
    'id' | 'refKey' | 'title' | 'localizedTitles' | 'data'
  >;
  readonly status: RunStatus;
  readonly action: {
    type: string;
    comment: string | null;
    actorId: string | null;
  };
  readonly nodeKey: string | null;
  readonly taskId: string | null;
}

export interface ApprovalNotifier {
  readonly channelTypes: readonly string[];
  send(notices: readonly ApprovalNotice[]): Promise<void>;
}

export type TaskAction = BaseTaskAction | (string & {});
type BaseTaskAction = 'approve' | 'reject' | 'complete' | 'return' | 'markRead';

/** The input of a task action; an extension's actions add their own fields to `TaskActionInputFields`. */
export interface TaskActionInput extends TaskActionInputFields {
  readonly requestId: string;
  /** Only for markRead. Older callers omit it to mark a copy read. */
  readonly read?: boolean;
  /** Required for decisions (D22). */
  readonly revision?: number;
  readonly comment?: string | null;
  /** `return`: `applicant` or a node key. */
  readonly target?: string;
  /** The person a task goes to, such as by `transfer`. */
  readonly userId?: string;
  /** Dirty top-level fields on a decision. */
  readonly values?: RecordValues;
}

export type ApprovalPrecheckInput =
  | (ExtensionInput & { readonly event: 'extension' })
  | { readonly event: 'start'; readonly values?: RecordValues }
  | (Omit<TaskActionInput, 'requestId'> & {
      readonly event: 'act';
      readonly action: Exclude<BaseTaskAction, 'markRead'> | (string & {});
      readonly taskId?: string;
    });

export interface ApprovalPrecheckResult {
  readonly ok: boolean;
  readonly fieldViolations: readonly HookViolation[];
  readonly set: JsonObject;
}

class PrecheckRollback extends Error {
  public constructor(public readonly set: JsonObject) {
    super('Precheck rollback');
  }
}

const PROCESSING_ACTIONS: readonly EventAction[] = [
  'approve',
  'reject',
  'done',
  'return',
  'transfer',
];

const RUN_STATUS: Partial<Record<DocumentState, RunStatus>> = {
  approved: 'approved',
  rejected: 'rejected',
  returned: 'returned',
  withdrawn: 'withdrawn',
  terminated: 'terminated',
};

type Conclusion = 'approve' | 'reject' | 'return';

const CONCLUSION_NOTICES: Readonly<Record<Conclusion, ApprovalNoticeType>> = {
  approve: 'approved',
  reject: 'rejected',
  return: 'returned',
};

/**
 * The people an operation may involve: role members, who is active. They are read before
 * the operation's transaction opens, from stores outside it (the authorization plugin, the users collection); reading
 * them inside would wait on a second connection, which a one-connection SQLite pool never gives.
 */
interface PlanItem {
  condition: import('../../shared/user-scope.js').UserScopeCondition;
  needs?: import('@nocobase/app-plugin-users/server/tokens').UserScopeNeeds;
  ids?: readonly string[];
}
export interface PeopleSnapshot {
  readonly plans?: ReadonlyMap<string, PlanItem[]>;
  readonly scopes: ReadonlyMap<string, readonly string[]>;
  readonly active: ReadonlySet<string>;
}

/** What an operation runs on, prepared before its transaction. */
interface Prepared {
  readonly model: FlowModel;
  readonly people: PeopleSnapshot;
  readonly actor?: EngineActor;
  readonly changes?: JsonObject;
}

/** One operation on one run, inside its transaction. */
interface Operation {
  readonly db: DatabaseConnection;
  readonly tx: LifecycleTransaction;
  run: RunRow;
  /** The document of the run, read on first use. */
  document?: DocumentRow;
  readonly model: FlowModel;
  readonly now: Date;
  readonly actor: EngineActor;
  /** Who the operation may involve, read before its transaction opened. */
  readonly people: PeopleSnapshot;
  changes?: JsonObject | undefined;
  conclusion?: Conclusion;
  conclusionComment?: string | null;
  leaving?: { node: WorkNode; run: NodeRunRow };
  /** Where the run stops when the operation ends without a conclusion. */
  position?: string;
  /** Sent after the commit; dropped with a rollback. */
  readonly notices: ApprovalNotice[];
  /** A vacancy may close again during the same transaction. Only notify for seats still vacant at commit. */
  readonly vacancyNotices: Map<string, () => Promise<void>>;
  readonly noticePeople: Map<string, NoticePerson | undefined>;
  notify?: ApprovalNotifier;
  action?: ApprovalNotice['action'];
  /** The task action the operation performs, whose handler names the people its hooks see as `target.users`. */
  taskAction?: TaskAction;
}

export function fail(
  code: ConstructorParameters<typeof ApprovalFlowsError>[0],
  message: string,
  details: Record<string, unknown> = {},
): never {
  throw new ApprovalFlowsError(code, message, details);
}

/** The lifecycle errors an operation may meet, as this plugin's reasons (api.md section 1). */
const LIFECYCLE_REASONS: Readonly<
  Partial<
    Record<
      LifecycleError['code'],
      ConstructorParameters<typeof ApprovalFlowsError>[0]
    >
  >
> = {
  CONFLICT: 'DOCUMENT_CHANGED',
  INVALID_STATE: 'INVALID_DOCUMENT_STATE',
  REQUEST_REUSED: 'REQUEST_ID_REUSED',
  RECORD_NOT_FOUND: 'DOCUMENT_NOT_FOUND',
};

function translate(error: unknown): never {
  if (error instanceof LifecycleError) {
    const reason = LIFECYCLE_REASONS[error.code];
    if (reason)
      fail(
        reason,
        reason === 'DOCUMENT_CHANGED'
          ? 'The document changed; refresh it.'
          : error.message,
      );
  }
  throw error;
}

const isOpen = (task: TaskRow): boolean =>
  OPEN_TASK_STATUSES.includes(task.status);

const CORE_SETTINGS: ReadonlySet<string> = new Set([
  'withdraw',
  'onEmpty',
  'onApplicant',
]);

/** A setting a version turns on that no installed extension provides, such as after the extension was removed. */
function unprovidedSetting(
  model: FlowModel,
  extensions: ApprovalExtensionRegistry | undefined,
): string | undefined {
  const provided = new Set(
    [
      ...(extensions?.fields ?? []),
      ...[...(extensions?.decisions.values() ?? [])].map(
        ({ fields }) => fields,
      ),
      ...[...(extensions?.taskActions.values() ?? [])].map(
        ({ fields }) => fields,
      ),
    ].flatMap((fields) => Object.keys(fields?.settings ?? {})),
  );
  return Object.entries(model.settings).find(
    ([key, value]) =>
      !CORE_SETTINGS.has(key) &&
      value !== undefined &&
      value !== false &&
      !provided.has(key),
  )?.[0];
}

const ballotStatus: Partial<Record<HookAction, TaskStatus>> = {
  done: 'done',
  approve: 'approved',
  autoApprove: 'approved',
  reject: 'rejected',
};

export function jsonValue(value: unknown): JsonObject[string] {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return value;
  return JSON.parse(JSON.stringify(value)) as JsonObject[string];
}

function printable(value: JsonObject[string]): string {
  return typeof value === 'object' && value !== null
    ? JSON.stringify(value)
    : String(value);
}

/**
 * The message of `key` in `locale`, else in English, else `key` itself (a literal name): the same rule the designer's
 * canvas (`packageText`) and the version comparison (`textOf`) follow, so every page names a node alike.
 */
export function modelText(
  model: FlowModel,
  key: string,
  locale?: string,
): string {
  for (const candidate of [locale, 'en-US']) {
    const text = candidate ? model.locales.get(candidate)?.[key] : undefined;
    if (typeof text === 'string') return text;
  }
  return key;
}

const text = (model: FlowModel, key: string): string => modelText(model, key);

/**
 * The label of an option in `locale`, else in English, else in the first other locale by name that has it. Unlike a
 * node's name (`modelText`), a title made from one untranslated template is a single snapshot shared by every reader,
 * so it keeps the only label the package gives rather than showing the stored value.
 */
function optionLabel(
  model: FlowModel,
  key: string,
  locale?: string,
): string | undefined {
  const others = [...model.locales.keys()].sort();
  for (const candidate of [locale, 'en-US', ...others]) {
    const text = candidate ? model.locales.get(candidate)?.[key] : undefined;
    if (typeof text === 'string') return text;
  }
  return undefined;
}

/**
 * What a person reads as a step's name when it cannot be entered: the first non-blank translation in `locale`, in
 * English, then in any other locale by name; else the name itself when it is a literal; else the step's key. Unlike
 * `modelText`, it never shows a message key, such as the `node.<key>` the compiler gives an unnamed step.
 */
function readableStepName(
  model: FlowModel,
  node: { readonly key: string; readonly name?: string },
  locale?: string,
): string {
  const name = node.name ?? '';
  const others = [...model.locales.keys()].sort();
  for (const candidate of [locale, 'en-US', ...others]) {
    const text = candidate ? model.locales.get(candidate)?.[name] : undefined;
    if (typeof text === 'string' && text.trim()) return text;
  }
  const isKey =
    name === `node.${node.key}` ||
    [...model.locales.values()].some((messages) => name in messages);
  return isKey || !name.trim() ? node.key : name;
}

/** The name of node `key` in `locale`, else `fallback` (a key the model no longer places). */
export function localizedNodeName(
  model: FlowModel,
  key: string,
  fallback: string,
  locale?: string,
): string {
  const node = model.places.get(key)?.node;
  return node ? modelText(model, node.name, locale) : fallback;
}

/** One step of the path a document is expected to take (api.md section 3, `ApprovalPathStep`). */
export interface PathStep {
  readonly deferred?: boolean;
  readonly verdict?: Verdict;
  readonly policy?: {
    readonly name: string;
    readonly settings: Readonly<Record<string, unknown>>;
  };
  readonly nodeKey: string;
  readonly name: string;
  readonly type: 'approve' | 'handle' | 'cc';
  /** User ids, in the order tasks would be created. */
  readonly assignees: readonly string[];
  /** What happens when nobody is found. */
  readonly empty?: string;
  readonly auto?: 'applicant';
}

/** `{{field}}` and `{{applicant.field}}` filled in; the approval's name and the record id without a template. */
export function documentTitle(
  model: FlowModel,
  record: Readonly<Record<string, unknown>>,
  applicant: Readonly<Record<string, unknown>> | undefined,
  documentId: string,
  template: string | undefined = model.approval.title,
  /** The language of the template, for the labels of the options it shows. */
  locale?: string,
): string {
  const fallback = `${modelText(model, model.approval.name, locale)} #${documentId}`;
  if (!template) return fallback;
  // An option reads as its label, as the summary and the form show it, rather than its stored value.
  const label = (path: string, value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    return optionLabel(model, fieldOptionKey(path, value), locale);
  };
  return (
    template
      .replace(/\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g, (_match, path: string) => {
        const [head, field] = path.split('.', 2);
        if (head === 'applicant' && field !== undefined) {
          const value = applicant?.[field];
          return value === null || value === undefined
            ? ''
            : printable(jsonValue(value));
        }
        const value = Object.hasOwn(record, path) ? record[path] : undefined;
        if (value === null || value === undefined) return '';
        if (Array.isArray(value) && value.some((item) => label(path, item)))
          return value
            .map((item) => label(path, item) ?? printable(jsonValue(item)))
            .join(', ');
        return label(path, value) ?? printable(jsonValue(value));
      })
      .trim() || fallback
  );
}

/** Never weaken a frozen version's field boundary through a stored title, including a locale fallback. */
export function visibleTitle(
  model: FlowModel,
  row: Pick<DocumentFields, 'title' | 'localizedTitles'>,
  id: Id,
  locale?: string,
  fallback?: string,
): string {
  const language = [locale, fallback].find(
    (lang) => lang && Object.hasOwn(row.localizedTitles ?? {}, lang),
  );
  const member = language ? 'localizedTitles/' + language : 'title';
  if (
    model.unsafeReferences.has(member) ||
    (language && !Object.hasOwn(model.approval.localizedTitles ?? {}, language))
  )
    return `${modelText(model, model.approval.name, locale)} #${String(id)}`;
  return language ? row.localizedTitles![language] : row.title;
}

function templateReference(
  model: FlowModel,
  record: Readonly<Record<string, unknown>>,
): string | null {
  return (
    model.approval.refKey?.replace(
      /\{\{\s*([^}]*?)\s*\}\}/g,
      (_match, field: string) => {
        const value = Object.hasOwn(record, field) ? record[field] : undefined;
        return value == null ? '' : printable(jsonValue(value));
      },
    ) || null
  );
}

/** D21. Keep opaque keys for internal write-back. Publish only proven template values or numbered business IDs. */
export function visibleReference(
  model: FlowModel,
  refKey: string | null,
  record: Readonly<Record<string, unknown>>,
): string | null {
  if (!refKey || model.unsafeReferences.has('refKey')) return null;
  if (model.approval.refKey)
    return templateReference(model, record) === refKey ? refKey : null;
  if (!/^(?:[a-zA-Z][\w-]*:){1,2}[0-9]+$/.test(refKey)) return null;
  // Reject private text copied as a key or segment, including digit strings.
  // Numeric measures (e.g. two leave days) can coincide with unrelated record IDs.
  const parts = refKey.split(':');
  for (const [field, value] of Object.entries(record)) {
    if (
      !model.sharedFields.has(field) &&
      typeof value === 'string' &&
      (value === refKey || parts.includes(value))
    )
      return null;
  }
  return refKey;
}

function titleSnapshots(
  model: FlowModel,
  record: JsonObject,
  applicant: Readonly<Record<string, unknown>> | undefined,
  id: string,
  defaultLocale: string | undefined,
) {
  const templates = Object.entries(model.approval.localizedTitles ?? {});
  return {
    title: documentTitle(
      model,
      record,
      applicant,
      id,
      model.approval.title,
      defaultLocale,
    ),
    localizedTitles: templates.length
      ? Object.fromEntries(
          templates.map(([locale, template]) => [
            locale,
            documentTitle(model, record, applicant, id, template, locale),
          ]),
        )
      : null,
  };
}

export function documentSummary(
  model: FlowModel,
  record: Readonly<Record<string, unknown>>,
): JsonObject {
  return Object.fromEntries(
    (model.approval.summary ?? []).map((field) => [
      field,
      jsonValue(record[field]),
    ]),
  );
}

/** Values from a request, as the JSON an operation keeps. */
function jsonObject(
  values: Readonly<Record<string, unknown>> | undefined,
): JsonObject {
  return values ? (JSON.parse(JSON.stringify(values)) as JsonObject) : {};
}

/** A new document's row. */
function newDocument(input: {
  readonly approvalKey: string;
  readonly data: string;
  readonly title: string;
  readonly refKey: string | null;
  readonly applicantId: string;
  readonly now: Date;
}) {
  return {
    approvalKey: input.approvalKey,
    data: input.data,
    refKey: input.refKey,
    applicantId: input.applicantId,
    versionId: null,
    runId: null,
    status: 'draft' as const,
    statusChangedAt: null,
    lifecycleVersion: 0,
    lifecycle: lifecycleDefinitionName(),
    title: input.title,
    createdAt: input.now,
    updatedAt: input.now,
  };
}

export function requestDigest(intent: object): string {
  return createHash('sha256')
    .update(JSON.stringify(canonical(intent)))
    .digest('hex');
}

function reused(): never {
  fail(
    'REQUEST_ID_REUSED',
    'This request cannot be confirmed. Check your documents before trying again.',
  );
}

export class ApprovalEngine {
  private readonly usesScope: UsesScope;
  protected readonly clock: () => Date;
  private readonly prepared = new AsyncLocalStorage<{
    documentId: string;
    data: Prepared;
  }>();
  private readonly hookBudget = new AsyncLocalStorage<HookExecutionBudget>();

  public constructor(private readonly options: EngineOptions) {
    this.usesScope = scopeLookup(options.extensions?.checks());
    this.clock = options.clock ?? (() => new Date());
    this.kernel = this.createKernel();
  }

  public readonly kernel: ApprovalKernel;
  private createKernel(): ApprovalKernel {
    return {
      options: this.options,
      events: (db) => db.repository<EventRow>(COLLECTIONS.events),
      nodeRecords: (db) => db.repository<NodeRunRow>(COLLECTIONS.nodeRuns),
      beforeTaskAction: this.beforeTaskAction.bind(this),
      afterAct: this.afterAct.bind(this),
      afterEnter: this.afterEnter.bind(this),
      afterLeave: this.afterLeave.bind(this),
      bump: this.bump.bind(this),
      clock: this.clock.bind(this),
      closeTask: this.closeTask.bind(this),
      confirmAfterRollback: this.confirmAfterRollback.bind(this),
      createTask: this.createTask.bind(this),
      documentTransition: this.documentTransition.bind(this),
      event: this.event.bind(this),
      finishNodeRun: this.finishNodeRun.bind(this),
      notice: this.notice.bind(this),
      onDocument: this.onDocument.bind(this),
      operation: this.operation.bind(this),
      nodeTasks: this.nodeTasks.bind(this),
      person: this.person.bind(this),
      request: this.request.bind(this),
      requireApplicant: this.requireApplicant.bind(this),
      run: this.run.bind(this),
      saveRequest: this.saveRequest.bind(this),
      setRun: this.setRun.bind(this),
      settleNode: this.settleNode.bind(this),
      task: this.task.bind(this),
      tasks: this.tasks.bind(this),
      transaction: this.transaction.bind(this),
      replaceTask: this.replaceTask.bind(this),
      updateTask: this.updateTask.bind(this),
    };
  }
  public hooks(): ApprovalLifecycleHooks {
    return {
      enterRunning: (context) => this.enterRunning(context),
      leaveRunning: (context) => this.leaveRunning(context),
    };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Document operations (section 2.1).

  /** `draft` → `running` on the current version (api.md section 4). */
  public async submit(input: {
    readonly versionId?: string | undefined;
    readonly revision?: number | undefined;
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly values?: RecordValues;
  }): Promise<EngineResult> {
    const { documentId, actor } = input;
    const outside = this.options.database.connection();
    const before = await this.documentRow(outside, documentId);
    if (before.applicantId !== actor.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can submit this draft.');
    const digest = requestDigest({
      versionId: input.versionId,
      revision: input.revision,
      values: input.values ?? {},
    });
    const replay = (db: DatabaseConnection) =>
      this.lifecycleReplay(db, before, input.requestId, 'submit', digest);
    if (await replay(outside)) return this.result(documentId, true);
    if (before.status !== 'draft')
      fail('INVALID_DOCUMENT_STATE', 'Only a draft can be submitted.', {
        status: before.status,
      });
    // The draft creation receipt lives outside the lifecycle. Its key cannot authorize a submit.
    const creation = await outside
      .repository<RequestRow>(COLLECTIONS.requests)
      .findOne({ filter: { runId: '0', requestId: input.requestId } });
    if (creation?.response.documentId === documentId) reused();
    const model = await this.startable(before.approvalKey, actor.id);
    if (
      (input.versionId !== undefined && input.versionId !== model.versionId) ||
      (input.revision !== undefined && input.revision !== model.revision)
    )
      fail(
        'DOCUMENT_CHANGED',
        'The approval definition changed. Refresh the form.',
      );

    const values = await prepareRelationValues(
      outside,
      model,
      'start',
      actor,
      jsonObject(input.values),
      JSON.parse(before.data) as JsonObject,
      true,
    );
    const prepared = await this.prepare(model, actor, actor.id);
    const replayed = await this.confirmAfterRollback(
      () => replay(outside),
      () =>
        this.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          if (await replay(db)) return true;
          await this.lockStartVersion(db, model);
          await this.claimDocument(db, before);
          const current = await this.documentRow(db, documentId);
          this.checkPreparedDocument(current, before);
          const changes = await this.startValues(tx, prepared, current, values);
          const result = await this.firing(
            documentId,
            { ...prepared, changes },
            () =>
              tx.fire(lifecycleDefinitionName(), documentId, 'submit', {
                manual: true,
                actor: { id: actor.id },
                requestId: input.requestId,
                input: {
                  digest,
                  approvalKey: before.approvalKey,
                  versionId: model.versionId,
                  viaAgent: actor.viaAgent === true,
                },
              }),
          );
          if (result.replayed)
            fail('DOCUMENT_CHANGED', 'Confirm the original submission.');
          return false;
        }),
    );
    return this.result(documentId, replayed === true);
  }

  /**
   * Creates a document from the approval center (api.md section 3): a document with its own JSON values, submitted unless it is kept as a draft. The values are checked against the
   * `start` column before anything is written. A replay of the same `requestId` by the same person answers with the
   * document it created.
   */
  public async start(input: {
    readonly versionId?: string | undefined;
    readonly revision?: number | undefined;
    readonly key: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly submit: boolean;
    readonly values: RecordValues;
    readonly refKey?: string | undefined;
  }): Promise<EngineResult> {
    const { actor } = input;
    const operation = `start:${input.key}:${actor.id}`;
    const outside = this.options.database.connection();
    const action = input.submit ? 'submit' : 'draft';
    const digest = requestDigest({
      versionId: input.versionId,
      revision: input.revision,
      values: input.values,
      refKey: input.refKey,
    });
    const receipt = async (db: DatabaseConnection) => {
      const seen = await this.request(db, '0', input.requestId, operation);
      if (!seen) return;
      const { documentId } = seen.response;
      if (
        seen.response.action !== action ||
        seen.response.digest !== digest ||
        typeof documentId !== 'string'
      )
        reused();
      return { documentId, replayed: true };
    };
    const seen = await receipt(outside);
    if (seen) return this.result(seen.documentId, true);
    const model = await this.startable(input.key, actor.id);
    if (
      (input.versionId !== undefined && input.versionId !== model.versionId) ||
      (input.revision !== undefined && input.revision !== model.revision)
    )
      fail(
        'DOCUMENT_CHANGED',
        'The approval definition changed. Refresh the form.',
      );

    if (!input.submit && !model.start.draft)
      fail('ACTION_NOT_ALLOWED', 'This approval does not keep drafts.');
    const values = await prepareRelationValues(
      outside,
      model,
      'start',
      actor,
      jsonObject(input.values),
      {},
    );
    const prepared = await this.prepare(model, actor, actor.id);
    const outcome = await this.confirmAfterRollback(
      () => receipt(outside),
      () =>
        this.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          const existing = await receipt(db);
          if (existing) return existing;
          if (input.submit) await this.lockStartVersion(db, model);
          const now = this.clock();
          const documents = db.repository<DocumentFields>(
            COLLECTIONS.documents,
          );
          const { record: created } = await documents.createOne({
            values: newDocument({
              approvalKey: input.key,
              data: '{}',
              title: input.key,
              refKey: input.refKey ?? null,
              applicantId: actor.id,
              now,
            }),
          });
          const id = String(created.id);
          // Reserve the unique key before any hook, task or write-back. A losing insert rolls back the new document.
          await this.saveRequest(
            db,
            '0',
            input.requestId,
            operation,
            { documentId: id, action, digest },
            now,
          );
          const document = created as DocumentRow;
          if (input.submit) {
            const changes = await this.startValues(
              tx,
              prepared,
              document,
              values,
            );
            await this.firing(id, { ...prepared, changes }, () =>
              tx.fire(lifecycleDefinitionName(), id, 'submit', {
                manual: true,
                actor: { id: actor.id },
                requestId: input.requestId,
                input: {
                  approvalKey: input.key,
                  versionId: model.versionId,
                  viaAgent: actor.viaAgent === true,
                },
              }),
            );
          } else {
            await this.saveValues(
              db,
              model,
              id,
              'start',
              actor.id,
              values,
              false,
              document,
            );
            await this.updateTitle(db, model, await this.documentRow(db, id));
          }
          return { documentId: id, replayed: false };
        }),
    );
    return this.result(outcome.documentId, outcome.replayed);
  }

  /** Changes a draft (`start` fields) or a returned document (`resubmit` fields) of its applicant (api.md section 3). */
  public async save(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly values: RecordValues;
  }): Promise<EngineResult> {
    const { documentId, actor } = input;
    const outside = this.options.database.connection();
    const before = await this.documentRow(outside, documentId);
    const { status } = before;
    if (before.applicantId !== actor.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can change this document.');
    if (status !== 'draft' && status !== 'returned')
      fail(
        'INVALID_DOCUMENT_STATE',
        'Only a draft or a returned document can be changed.',
        { status },
      );
    const model = await this.documentModel(before);
    const column = status === 'draft' ? 'start' : 'resubmit';
    const values = await prepareRelationValues(
      outside,
      model,
      column,
      actor,
      jsonObject(input.values),
      JSON.parse(before.data) as JsonObject,
      status === 'draft',
    );
    await this.transaction(async (tx) => {
      const db = tx.handle as DatabaseConnection;
      await this.claimDocument(db, before);
      const document = await this.saveValues(
        db,
        model,
        documentId,
        column,
        actor.id,
        values,
        false,
      );
      if (status === 'draft') await this.updateTitle(db, model, document);
    });
    return this.result(documentId, false);
  }

  /** Deletes an applicant’s draft (api.md section 3). */
  public async removeDraft(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
  }): Promise<undefined> {
    const outside = this.options.database.connection();
    const before = await this.documentRow(outside, input.documentId);
    if (before.applicantId !== input.actor.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can change this document.');
    if (before.status !== 'draft')
      fail('INVALID_DOCUMENT_STATE', 'Only a draft can be deleted.', {
        status: before.status,
      });
    await this.transaction(async (tx) => {
      const db = tx.handle as DatabaseConnection;
      const { deletedCount } = await db
        .repository<DocumentFields>(COLLECTIONS.documents)
        .deleteMany({ filter: { id: before.id, status: 'draft' } });
      if (deletedCount === 0)
        fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
      const attachments = db.repository<AttachmentRow>(COLLECTIONS.attachments);
      const filter = { documentId: before.id };
      const files = await attachments.findMany({ filter });
      if (files.length) {
        await attachments.deleteMany({ filter });
        tx.afterCommit(async () => {
          for (const file of files) {
            if (file.sourceCollection) continue;
            try {
              await this.options.deleteAttachment?.(file);
            } catch (error) {
              this.options.logger?.error(
                'Could not delete a draft attachment.',
                {
                  fileId: file.id,
                  error,
                },
              );
            }
          }
        });
      }
    });
    return undefined;
  }

  /** The version a document's fields follow: the one it is locked to, or the current one for a draft. */
  private async documentModel(document: DocumentRow): Promise<FlowModel> {
    const model =
      document.versionId !== null
        ? await this.options.definitions.model(document.versionId)
        : await this.options.definitions.versionFor(document.approvalKey);
    if (!model)
      fail('APPROVAL_DISABLED', 'The approval has no current version.', {
        key: document.approvalKey,
      });
    return model;
  }

  // ---------------------------------------------------------------------------------------------------------------
  private async claimDocument(
    db: DatabaseConnection,
    before: DocumentRow,
  ): Promise<void> {
    // The document is still in the state the values were checked against.
    const { updatedCount } = await db
      .repository<DocumentFields>(COLLECTIONS.documents)
      .updateMany({
        filter: {
          id: before.id,
          status: before.status,
          data: before.data,
          lifecycleVersion: before.lifecycleVersion,
        },
        values: { updatedAt: this.clock() },
      });
    if (updatedCount === 0)
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
  }

  private checkPreparedDocument(
    current: DocumentRow,
    before: DocumentRow,
  ): void {
    if (
      current.status !== before.status ||
      current.versionId !== before.versionId ||
      current.runId !== before.runId ||
      current.data !== before.data ||
      current.lifecycleVersion !== before.lifecycleVersion
    )
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
  }

  /** All document values are stored in the approval transaction (D21). */
  private async saveValues(
    db: DatabaseConnection,
    model: FlowModel,
    documentId: string,
    column: string,
    actorId: string,
    values: JsonObject,
    required: boolean,
    document?: DocumentRow,
  ): Promise<DocumentRow> {
    document ??= await this.documentRow(db, documentId);
    const { edited } = await this.edits(
      db,
      model,
      document,
      column,
      actorId,
      values,
      required,
    );
    await checkPersonFields(db, model, edited);
    return this.storeValues(
      db,
      document,
      document.status === 'draft' ? stampDraftRelations(model, edited) : edited,
    );
  }

  private async edits(
    db: DatabaseConnection,
    model: FlowModel,
    document: DocumentRow,
    column: string,
    actorId: string,
    values: JsonObject,
    required: boolean,
  ): Promise<{ previous: JsonObject; edited: JsonObject }> {
    const stored = JSON.parse(document.data) as JsonObject;
    const current =
      document.status === 'draft'
        ? compatibleDraft(model, stored).values
        : stored;
    // The start paths check applicant input in prepareRelationValues before
    // adding server-owned defaults, including values hidden from the applicant.
    if (column !== 'start') checkWritable(model, column, values);
    const patch = await bindAttachments(
      db,
      model,
      String(document.id),
      actorId,
      values,
    );
    checkValues(model, column, patch, { current, required });
    const normalized = storedDocumentValues(model, patch);
    markWriteBackRows(model, normalized);
    return { previous: current, edited: { ...current, ...normalized } };
  }

  private async storeValues(
    db: DatabaseConnection,
    document: DocumentRow,
    values: JsonObject,
  ): Promise<DocumentRow> {
    const data = JSON.stringify(values);
    if (data === document.data) return document;
    const documentId = String(document.id);
    const { updatedCount } = await db
      .repository<DocumentFields>(COLLECTIONS.documents)
      .updateMany({
        filter: (f) =>
          f.and([
            f.number('id').eq(documentId),
            f.string('status').eq(document.status),
            f.date('updatedAt').notBefore(document.updatedAt),
            f.date('updatedAt').notAfter(document.updatedAt),
          ]),
        values: { data, updatedAt: this.clock() },
      });
    if (updatedCount !== 1)
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
    return { ...document, data };
  }

  protected transaction<T>(
    work: (tx: LifecycleTransaction) => Promise<T>,
  ): Promise<T> {
    return this.hookBudget.run(
      this.options.hookRuntime?.createBudget() ?? {
        remainingMs: HOOK_OPERATION_BUDGET_MS,
      },
      () => this.options.runtime.transaction(work),
    );
  }

  private async updateTitle(
    db: DatabaseConnection,
    model: FlowModel,
    document: DocumentRow,
  ): Promise<Pick<DocumentFields, 'title' | 'localizedTitles'>> {
    const applicant = await this.user(db, document.applicantId);
    const titles = titleSnapshots(
      model,
      JSON.parse(document.data) as JsonObject,
      applicant,
      String(document.id),
      this.options.defaultLocale,
    );
    await db.repository<DocumentFields>(COLLECTIONS.documents).updateMany({
      filter: { id: document.id },
      values: { ...titles, updatedAt: this.clock() },
    });
    return titles;
  }

  /** Runs a fire whose entry into `running` takes `prepared` (enterRunning reads it). */
  private async firing<T>(
    documentId: string,
    prepared: Prepared,
    fire: () => Promise<T>,
  ): Promise<T> {
    return this.prepared.run({ documentId, data: prepared }, fire);
  }

  /** The people `model` may involve for a run of `initiatorId`, and `extra` people an operation names. */
  private async prepare(
    model: FlowModel,
    actor: EngineActor,
    initiator: string,
    people: readonly string[] = [],
  ): Promise<Prepared> {
    return {
      model,
      people: await this.snapshot(model, initiator, people),
      actor,
    };
  }

  public async snapshot(
    model: FlowModel,
    initiatorId: string,
    extra: readonly string[],
  ): Promise<PeopleSnapshot> {
    const { people } = this.options;
    const users = new Set([initiatorId, ...extra]);
    const setting = unprovidedSetting(model, this.options.extensions);
    if (setting)
      fail('FEATURE_UNAVAILABLE', 'Missing provider for setting ' + setting);
    const plans = new Map<string, PlanItem[]>();
    const scopes = new Map<string, readonly string[]>();
    const cache = new Map<string, readonly string[]>();
    const enabled = new Set<string>();
    for (const { node } of model.places.values()) {
      if (node.type === 'branch') continue;
      const ids = new Set<string>();
      const plan: PlanItem[] = [];
      const entries = node.type === 'cc' ? node.to : [node.assignee].flat();
      for (const condition of people.scopes
        ? userConditions(
            entries,
            node.users,
            node.type === 'cc' ? undefined : node.scope,
            this.usesScope,
          )
        : entries) {
        const service = people.scopes;
        if (service?.has(condition.type)) {
          const entry = flowCondition(condition);
          try {
            const [needs] = service.validate([entry], {
              subject: true,
              variables: true,
            });
            if (needs.subject || needs.variables?.length) {
              plan.push({ condition: entry, needs });
              continue;
            }
            const key = JSON.stringify([
              entry,
              node.type !== 'cc' && Array.isArray(node.assignee),
            ]);
            let result = cache.get(key);
            if (!result) {
              result =
                entry.type === 'role' &&
                (node.type === 'cc' || !Array.isArray(node.assignee))
                  ? await resolveApprovalScope(
                      people,
                      [entry],
                      initiatorId,
                      node.key,
                    )
                  : await service.resolve([entry]);
              cache.set(key, result);
            }
            plan.push({ condition: entry, ids: result });
            for (const id of result) {
              ids.add(id);
              enabled.add(id);
            }
          } catch (error) {
            this.unavailable(node.key, plan.length, error);
          }
          continue;
        }
        if (condition.type === 'env') {
          for (const id of node.users) {
            users.add(id);
            ids.add(id);
          }
          continue;
        }
        const resolver =
          this.options.extensions?.assignees.get(condition.type) ??
          (condition.type === applicant.key ? applicant : undefined);
        if (resolver) {
          const resolved = await resolver.resolve(
            resolver.params.parse(condition.params),
            {
              people,
              nodeKey: node.key,
              initiatorId,
              scope: node.type === 'cc' ? [] : (node.scope ?? []),
            },
          );
          plan.push({ condition, ids: resolved });
          for (const id of resolved) {
            ids.add(id);
            users.add(id);
          }
          continue;
        }
        const entry = flowCondition(condition);
        const key = JSON.stringify(entry);
        let resolved = cache.get(key);
        if (!resolved) {
          resolved = await resolveApprovalScope(
            people,
            [entry],
            initiatorId,
            node.key,
          );
          cache.set(key, resolved);
        }
        for (const id of resolved) {
          ids.add(id);
          enabled.add(id);
        }
      }
      if (plan.some((item) => item.needs)) plans.set(node.key, plan);
      scopes.set(node.key, [...ids]);
    }
    const active = new Set(
      await activePeople(people, [...users].filter(Boolean)),
    );
    for (const id of enabled) active.add(id);
    return { plans, scopes, active };
  }

  /** `returned` → `running`: a new run on the version the document is locked to (section 3.6). */
  public async resubmit(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly runId?: string | undefined;
    readonly revision?: number | undefined;
    readonly values?: RecordValues;
  }): Promise<EngineResult> {
    const { documentId, actor, requestId } = input;
    const outside = this.options.database.connection();
    const before = await this.documentRow(outside, documentId);
    if (before.applicantId !== actor.id)
      fail('NOT_INITIATOR', 'Only the applicant can resubmit.');
    const digest = requestDigest({ values: input.values ?? {} });
    const replay = (db: DatabaseConnection) =>
      this.lifecycleReplay(db, before, requestId, 'resubmit', digest, input);
    const result = async (outcome: boolean | 'legacy') => ({
      ...(await this.result(documentId, Boolean(outcome))),
      ...(outcome === 'legacy' ? { reviewRequired: true } : {}),
    });
    const seen = await replay(outside);
    if (seen) return result(seen);
    if (before.status !== 'returned' || before.runId === null)
      fail(
        input.runId === undefined
          ? 'INVALID_DOCUMENT_STATE'
          : 'DOCUMENT_CHANGED',
        'Only a returned document can be resubmitted.',
        { status: before.status },
      );

    // Bind this attempt to the returned run, even if another round starts and returns during preparation.
    const outcome = await this.confirmAfterRollback(
      () => replay(outside),
      async () => {
        const runId = String(before.runId);
        const source = await this.run(outside, runId);
        const revision = source.revision;
        const legacy =
          input.runId === undefined && input.revision === undefined;
        if (
          legacy
            ? source.seq !== 1
            : input.runId !== runId || input.revision !== revision
        )
          fail(
            'DOCUMENT_CHANGED',
            'Refresh the returned document before resubmitting.',
          );
        const model = await this.documentModel(before);
        const values = await prepareRelationValues(
          outside,
          model,
          'resubmit',
          actor,
          jsonObject(input.values),
          JSON.parse(before.data) as JsonObject,
        );
        const prepared = await this.prepare(model, actor, actor.id);
        return this.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          const prior = await replay(db);
          if (prior) return prior;
          const run = await this.run(db, runId);
          if (
            !run.latest ||
            run.status !== 'returned' ||
            run.revision !== revision ||
            run.initiatorId !== actor.id ||
            !sameId(run.versionId, before.versionId) ||
            !sameId(run.documentId, before.id)
          )
            fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
          if (await this.request(db, runId, requestId, 'resubmit')) reused();
          const claimed = await this.bump(db, run, revision);
          await this.claimDocument(db, before);
          const current = await this.documentRow(db, documentId);
          this.checkPreparedDocument(current, before);
          const changes = await this.startValues(
            tx,
            prepared,
            current,
            values,
            claimed,
          );
          const fired = await this.firing(
            documentId,
            { ...prepared, changes },
            () =>
              tx.fire(before.lifecycle, documentId, 'resubmit', {
                manual: true,
                actor: { id: actor.id },
                requestId,
                expect: { version: before.lifecycleVersion },
                input: {
                  viaAgent: actor.viaAgent === true,
                  runId,
                  revision,
                  digest,
                },
              }),
          );
          // A replay here would otherwise commit the draft edits and revision claim above.
          if (fired.replayed)
            fail('DOCUMENT_CHANGED', 'Confirm the original resubmission.');
          await this.saveRequest(
            db,
            runId,
            requestId,
            'resubmit',
            {},
            this.clock(),
          );
          return false;
        });
      },
    );
    return result(outcome);
  }

  /** D24: preview only the same interceptors and validation the real write uses. */
  public async precheck(
    documentId: string,
    actor: EngineActor,
    input: ApprovalPrecheckInput,
  ): Promise<ApprovalPrecheckResult> {
    if (input.event === 'extension') {
      try {
        await this.executeAction(documentId, actor, input);
      } catch (error) {
        if (error instanceof PrecheckRollback)
          return { ok: true, fieldViolations: [], set: {} };
        throw error;
      }
      throw new Error('Precheck must roll back.');
    }
    const db = this.options.database.connection();
    const document = await this.documentRow(db, documentId);
    const run =
      document.runId === null
        ? undefined
        : await this.run(db, String(document.runId));
    if (input.event === 'start' && document.applicantId !== actor.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can submit this document.');
    let candidate: TaskRow | undefined;
    if (input.event === 'act') {
      if (!run)
        fail('NOT_ASSIGNEE', 'No open task on this document belongs to you.');
      const rawTasks = await db
        .repository<TaskRow>(COLLECTIONS.tasks)
        .findMany({
          filter: {
            runId: run.id,
            assigneeId: actor.id,
            status: 'pending',
            ...(input.taskId === undefined ? {} : { id: input.taskId }),
          },
          limit: 2,
        });
      const tasks = await this.hydrateTasks(db, rawTasks);
      candidate = tasks[0];
      if (!candidate)
        fail('NOT_ASSIGNEE', 'No open task on this document belongs to you.');
      if (document.status !== 'running')
        fail('INVALID_DOCUMENT_STATE', 'The document is not running.');
      if (tasks.length > 1)
        fail('INVALID_ARGUMENT', 'Select the task to precheck.', {
          field: 'taskId',
        });
    }
    if (
      input.event === 'start' &&
      document.status !== 'draft' &&
      document.status !== 'returned'
    )
      fail(
        'INVALID_DOCUMENT_STATE',
        'Only drafts and returned documents can be submitted.',
      );
    const model = run
      ? await this.options.definitions.model(run.versionId)
      : await this.startable(document.approvalKey, actor.id);
    const named = input.event === 'act' ? this.named(input.action, input) : [];
    const prepared = await this.prepare(
      model,
      actor,
      document.applicantId,
      named,
    );
    const column =
      candidate?.nodeKey ??
      (document.status === 'returned' ? 'resubmit' : 'start');
    const values = await prepareRelationValues(
      db,
      model,
      column,
      actor,
      jsonObject(input.values),
      JSON.parse(document.data) as JsonObject,
      document.status === 'draft',
    );
    try {
      await this.transaction(async (tx) => {
        const currentDb = tx.handle as DatabaseConnection;
        const current = await this.documentRow(currentDb, documentId);
        if (
          current.status !== document.status ||
          current.lifecycleVersion !== document.lifecycleVersion
        )
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        this.checkPreparedDocument(current, document);
        if (input.event === 'start')
          throw new PrecheckRollback(
            await this.startValues(tx, prepared, current, values, run, true),
          );

        const currentRun = await this.run(currentDb, String(run!.id));
        if (
          !currentRun.latest ||
          (input.revision !== undefined &&
            input.revision !== currentRun.revision)
        )
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        const task = await this.task(currentDb, String(candidate!.id));
        const op = this.operation(
          currentDb,
          tx,
          currentRun,
          actor,
          this.clock(),
          prepared,
        );
        op.document = current;
        const set = await this.perform(
          op,
          task,
          input.action,
          { ...input, values, requestId: '' },
          true,
        );
        throw new PrecheckRollback(set ?? {});
      });
    } catch (error) {
      if (error instanceof PrecheckRollback)
        return { ok: true, fieldViolations: [], set: error.set };
      if (error instanceof ApprovalFlowsError && error.code === 'HOOK_REJECTED')
        return {
          ok: false,
          fieldViolations: error.details['fieldViolations'] as HookViolation[],
          set: {},
        };
      throw error;
    }
    throw new Error('Precheck must roll back.');
  }

  /** `running` → `withdrawn`, as `settings.withdraw` allows (section 2.2). */
  public async withdraw(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
  }): Promise<EngineResult> {
    return this.documentTransition(input, 'withdraw', async (op) => {
      if (op.run.status !== 'running')
        fail(
          'INVALID_DOCUMENT_STATE',
          'Only a running document can be withdrawn.',
          {
            status: op.run.status,
          },
        );
      this.requireApplicant(op);
      const reason = await this.withdrawBlocker(op.db, op.run, op.model);
      if (reason)
        fail('WITHDRAW_NOT_ALLOWED', 'The document cannot be withdrawn.', {
          rule: reason,
        });
      await this.event(op, 'withdraw', {});
    });
  }

  /** Why the applicant cannot withdraw now: the rule that stops it, or undefined. */
  public async withdrawBlocker(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
  ): Promise<'never' | 'beforeFirstAction' | undefined> {
    const rule = model.settings.withdraw;
    if (rule === 'never') return 'never';
    if (rule === 'beforeEnd') return undefined;
    const acted = await db.repository<EventRow>(COLLECTIONS.events).exists({
      filter: (f) =>
        f.and([
          f.number('runId').eq(run.id),
          f.or(
            [
              ...PROCESSING_ACTIONS,
              ...(this.options.extensions?.processingEvents ?? []),
            ].map((action) => f.string('action').eq(action)),
          ),
        ]),
    });
    return acted ? 'beforeFirstAction' : undefined;
  }

  /** `returned` → `withdrawn`: the applicant gives up a returned document. */
  public async cancel(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
  }): Promise<EngineResult> {
    return this.documentTransition(input, 'cancel', async (op) => {
      if (op.run.status !== 'returned')
        fail(
          'INVALID_DOCUMENT_STATE',
          'Only a returned document can be cancelled.',
          {
            status: op.run.status,
          },
        );
      this.requireApplicant(op);
      await this.event(op, 'cancel', {});
      await this.setRun(op, { status: 'withdrawn' });
    });
  }

  /**
   * `running` or `returned` → `terminated`: an administrator ends the document with a reason, and the applicant is
   * notified. The route checks `approvalFlows.documents/manage` and says so with `actor.admin`.
   */
  public async terminate(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly reason: string;
  }): Promise<EngineResult> {
    return this.documentTransition(
      input,
      'terminate',
      async (op) => {
        if (!op.actor.admin)
          fail('NOT_PARTICIPANT', 'Only an administrator can terminate.');
        if (!input.reason.trim())
          fail('COMMENT_REQUIRED', 'A reason is required.', {
            field: 'reason',
          });
        if (op.run.status !== 'running' && op.run.status !== 'returned')
          fail(
            'INVALID_DOCUMENT_STATE',
            'Only a running or returned document can be terminated.',
            { status: op.run.status },
          );
        op.action = {
          type: 'terminate',
          comment: input.reason,
          actorId: op.actor.id,
        };
        await this.event(op, 'terminate', { reason: input.reason });
        if (op.run.status === 'returned')
          await this.setRun(op, { status: 'terminated' });
      },
      {
        status: 'terminated',
        reason: input.reason,
        notify: (op) =>
          this.notice(
            op,
            'terminated',
            [op.run.initiatorId],
            String(op.run.revision),
          ),
      },
    );
  }

  public execute<Result = unknown>(
    name: string,
    input: unknown,
  ): Promise<Result> {
    const handler =
      this.options.extensions?.commands.get(name) ??
      // Terminating is this engine's own; callers that ran it as an extension command keep working.
      (name === 'terminate'
        ? (_kernel: ApprovalKernel, value: unknown) =>
            this.terminate(value as Parameters<ApprovalEngine['terminate']>[0])
        : undefined);
    if (!handler)
      fail('FEATURE_UNAVAILABLE', 'Missing document action ' + name);
    return handler(this.kernel, input) as Promise<Result>;
  }

  public async availableActions(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    actor: EngineActor,
    tasks: readonly TaskRow[],
  ): Promise<AvailableAction[]> {
    return (
      await matchActions(this.options.actions, db, run, model, actor, tasks)
    ).map((m) => m.view);
  }

  /** Omitting the receipt is reserved for the rollback-only precheck. */
  public async executeAction(
    documentId: string,
    actor: EngineActor,
    input: ExtensionInput,
    requestId?: string,
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    const registry = this.options.actions;
    const action = registry?.entries.get(input.key);
    if (!registry || !action)
      fail('ACTION_NOT_ALLOWED', 'Unknown approval action.');
    const before = await this.options.database
      .connection()
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { documentId, latest: true } });
    if (!before)
      fail('INVALID_DOCUMENT_STATE', 'The document has not been submitted.');
    // Bind the receipt to the actor, target and payload. The run already scopes the receipt.
    const operation =
      'extension:' +
      requestDigest({
        actor: actor.id,
        key: input.key,
        task: input.taskId ?? null,
        input: input.input,
      });
    return this.onRun(
      before,
      operation,
      requestId ?? '',
      actor,
      [],
      async (op) => {
        if (!op.run.latest) fail('DOCUMENT_CHANGED', 'This round has ended.');
        const tasks = await this.tasks(op.db, { runId: op.run.id });
        const owns = tasks.some((t) => t.assigneeId === actor.id);
        if (!owns && !actor.admin && actor.id !== op.run.initiatorId)
          fail('NOT_PARTICIPANT', 'You do not take part in this round.');
        if (!action.statuses.includes(op.run.status))
          fail(
            'INVALID_DOCUMENT_STATE',
            'The action is unavailable in this state.',
          );
        const task = tasks.find((t) => String(t.id) === input.taskId);
        if (action.target === 'task') {
          if (!task || task.assigneeId !== actor.id)
            fail('NOT_ASSIGNEE', 'The task is not yours.');
          if (task.status !== 'pending')
            fail('TASK_NOT_PENDING', 'The task is no longer pending.');
        } else if (input.taskId !== undefined)
          fail('INVALID_ARGUMENT', 'Document actions take no task ID.');
        const [match] = await matchActions(
          registry,
          op.db,
          op.run,
          op.model,
          actor,
          tasks,
          input,
        );
        if (!match) fail('ACTION_NOT_ALLOWED', 'This action is not available.');
        const parsed = await action.schema.safeParseAsync(input.input);
        if (!parsed.success)
          fail('INVALID_ARGUMENT', 'Invalid action input.', {
            field: 'input.' + parsed.error.issues[0]?.path.join('.'),
          });
        const { data, notify } = await action.execute(
          match.context,
          parsed.data,
        );
        const eventId = String(
          await this.event(
            op,
            'extension',
            { ...data, key: action.key },
            task,
            match.context.node.key,
          ),
        );
        if (notify) {
          const extension = registry.notices
            .list()
            .find((n) => n.event === notify.event);
          if (!extension || extension.context === 'unassigned')
            fail('INVALID_ARGUMENT', 'Unknown participant notification.');
          const recipients = [...new Set(notify.userIds)];
          if (recipients.some((id) => !match.context.participants.has(id)))
            fail('INVALID_ASSIGNEE', 'Notify active participants only.');
          op.action = {
            type: extension.event,
            actorId: actor.id,
            comment: notify.comment ?? null,
          };
          await this.notice(
            op,
            extension.context,
            recipients,
            eventId,
            task,
            extension,
          );
        }
        if (requestId === undefined) throw new PrecheckRollback({});
        return { eventId };
      },
      () => input.revision,
      { bump: action.bumpRevision, preview: requestId === undefined },
    );
  }

  /** Writes a comment on the document's last run. Who may comment is the route's call (api.md section 4). */
  public async comment(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly comment: string;
    readonly taskId?: string;
  }): Promise<EngineResult> {
    if (!input.comment.trim())
      fail('COMMENT_REQUIRED', 'A comment is required.', { field: 'comment' });
    return this.onDocument(input, 'comment', async (op) => {
      const task = input.taskId
        ? await this.task(op.db, input.taskId)
        : undefined;
      if (task) {
        this.requireAssignee(op, task);
        if (!sameId(task.runId, op.run.id) || task.status !== 'pending')
          fail('TASK_NOT_PENDING', 'This task is not pending on this run.');
      }
      await this.event(op, 'comment', { comment: input.comment }, task);
      return {};
    });
  }

  /** The people a task action's input names, read before its transaction opens. */
  private named(
    action: TaskAction,
    input: Omit<TaskActionInput, 'requestId'>,
  ): string[] {
    return [
      ...(input.userId ? [input.userId] : []),
      ...(this.options.extensions?.taskActions.get(action)?.people?.(input) ??
        []),
    ];
  }

  private isDecision(
    action: TaskAction,
    node: CompiledNode | undefined,
  ): boolean {
    const handler = this.options.extensions?.taskActions.get(action);
    if (handler)
      return (
        !!node &&
        (node.type === 'approve' || node.type === 'handle') &&
        (handler.decision?.(node) ?? false)
      );
    return (
      action === 'approve' ||
      action === 'complete' ||
      action === 'return' ||
      action === 'reject'
    );
  }

  public async act(
    taskId: string,
    action: TaskAction,
    actor: EngineActor,
    input: TaskActionInput,
  ): Promise<EngineResult> {
    const outside = this.options.database.connection();
    const rawTask = await outside
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findOne({ filter: { id: taskId } });
    if (!rawTask)
      fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    const [task] = await this.hydrateTasks(outside, [rawTask]);
    const run = await outside
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: task.runId } });
    if (!run) fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    // Permission comes before any receipt, revision or state, so a stranger neither probes
    // other documents' tasks nor contends for their write lock.
    const handler = this.options.extensions?.taskActions.get(action);
    handler?.authorize?.(task, actor);
    if (action === 'markRead') return this.markCopy(run, task, actor, input);
    const named = this.named(action, input);
    let draft:
      { readonly before: DocumentRow; readonly values: JsonObject } | undefined;
    if (
      task.assigneeId === actor.id &&
      task.status === 'pending' &&
      run.status === 'running' &&
      Object.keys(input.values ?? {}).length &&
      !(await this.request(outside, String(run.id), input.requestId, action))
    ) {
      const model = await this.options.definitions.model(run.versionId);
      if (
        this.isDecision(action, model.places.get(task.nodeKey)?.node) &&
        input.revision === run.revision
      ) {
        const before = await this.documentRow(outside, String(run.documentId));
        const values = await prepareRelationValues(
          outside,
          model,
          task.nodeKey,
          actor,
          jsonObject(input.values),
          JSON.parse(before.data) as JsonObject,
        );
        draft = { before, values };
      }
    }
    const result = await this.onRun(
      run,
      handler?.receipt?.(taskId, actor.id) ?? action,
      input.requestId,
      actor,
      named,
      async (op) => {
        const current = await this.task(op.db, taskId);
        if (draft)
          this.checkPreparedDocument(await this.documentOf(op), draft.before);
        else if (
          Object.keys(input.values ?? {}).length &&
          current.assigneeId === actor.id &&
          current.status === 'pending' &&
          this.isDecision(action, op.model.places.get(current.nodeKey)?.node)
        )
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        await this.perform(
          op,
          current,
          action,
          draft ? { ...input, values: draft.values } : input,
        );
        return { taskId: String(current.id) };
      },
      (model) => {
        if (!this.isDecision(action, model.places.get(task.nodeKey)?.node))
          return undefined;
        const revision = input.revision;
        if (
          revision === undefined ||
          !Number.isSafeInteger(revision) ||
          revision < 0
        )
          fail('INVALID_ARGUMENT', 'The opened run revision is required.', {
            field: 'revision',
          });
        return revision;
      },
    );
    return { ...result, taskId };
  }

  private async perform(
    op: Operation,
    task: TaskRow,
    action: Exclude<TaskAction, 'markRead'>,
    input: TaskActionInput,
    precheck = false,
  ): Promise<JsonObject | void> {
    // Checked again inside the transaction: the seat may have changed hands since the first read.
    const handler = this.options.extensions?.taskActions.get(action);
    handler?.authorize?.(task, op.actor);
    if (op.run.status !== 'running')
      fail('INVALID_DOCUMENT_STATE', 'The document is not running.', {
        status: op.run.status,
      });
    const node = op.model.places.get(task.nodeKey)?.node;
    if (node?.type !== 'approve' && node?.type !== 'handle')
      fail('ACTION_NOT_ALLOWED', `Node "${task.nodeKey}" has no such action.`);
    const nodeRun = await this.nodeRun(op.db, task.nodeRunId);
    if (nodeRun.status !== 'active')
      fail('TASK_NOT_PENDING', 'The task is no longer open.');

    const comment = input.comment?.trim() ? input.comment : null;
    op.taskAction = action;
    op.action = {
      type: handler?.event ?? (action === 'complete' ? 'done' : action),
      comment,
      actorId: op.actor.id,
    };
    const values = jsonObject(input.values);
    if (!this.isDecision(action, node) && Object.keys(values).length)
      fail('FIELD_NOT_WRITABLE', 'Only decisions can write fields.');
    if (handler?.requirePending) {
      this.requireAssignee(op, task);
      if (task.status !== 'pending')
        fail('TASK_NOT_PENDING', 'The task is not pending.', {
          status: task.status,
        });
    }
    if (handler)
      return handler.run(
        this.kernel,
        op,
        task,
        nodeRun,
        node,
        input,
        comment,
        precheck,
        action,
      );
    if (
      action !== 'approve' &&
      action !== 'reject' &&
      action !== 'complete' &&
      action !== 'return'
    )
      fail('FEATURE_UNAVAILABLE', 'Missing task action ' + action);
    this.options.extensions?.taskGuard?.(task, action, op.actor);

    this.requireAssignee(op, task);
    if (task.status !== 'pending')
      fail('TASK_NOT_PENDING', 'The task is not pending.', {
        status: task.status,
      });
    switch (action) {
      case 'approve':
        if (node.type !== 'approve')
          fail(
            'ACTION_NOT_ALLOWED',
            'A handling node is completed, not approved.',
          );
        if (node.actions.approveNeedsComment && !comment)
          fail('COMMENT_REQUIRED', 'A comment is required to approve.', {
            field: 'comment',
          });
        break;
      case 'complete':
        if (node.type !== 'handle')
          fail(
            'ACTION_NOT_ALLOWED',
            'An approval node is approved, not completed.',
          );
        if (node.actions.doneNeedsComment && !comment)
          fail('COMMENT_REQUIRED', 'A comment is required to complete.', {
            field: 'comment',
          });
        break;
      case 'reject':
        if (node.type !== 'approve' || !node.actions.reject)
          fail('ACTION_NOT_ALLOWED', 'This node does not allow rejection.');
        if (node.actions.rejectNeedsComment && !comment)
          fail('COMMENT_REQUIRED', 'A comment is required to reject.', {
            field: 'comment',
          });
        break;
      case 'return': {
        if (!comment)
          fail('COMMENT_REQUIRED', 'A comment is required to return.', {
            field: 'comment',
          });
        const targets = await this.returnTargets(
          op.db,
          op.run,
          op.model,
          nodeRun,
          node,
        );
        const target = input.target ?? 'applicant';
        if (!targets.includes(target))
          fail('INVALID_RETURN_TARGET', `Cannot return to "${target}".`, {
            targets,
          });
        input = { ...input, target };
        break;
      }
    }
    const hookAction: HookAction = action === 'complete' ? 'done' : action;
    const set = await this.beforeTaskAction(
      op,
      node,
      nodeRun,
      task,
      hookAction,
      comment,
      input,
      precheck,
    );
    if (precheck) return set;
    const diff: JsonObject =
      op.changes && Object.keys(op.changes).length
        ? { changes: op.changes }
        : {};

    switch (action) {
      case 'approve':
      case 'complete':
        await this.closeTask(
          op,
          task,
          action === 'approve' ? 'approved' : 'done',
          comment,
        );
        await this.event(
          op,
          hookAction === 'done' ? 'done' : 'approve',
          { comment, ...diff },
          task,
        );
        await this.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        return this.settleNode(op, nodeRun, node);
      case 'reject':
        await this.closeTask(op, task, 'rejected', comment);
        await this.event(op, 'reject', { comment, ...diff }, task);
        await this.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        return this.settleNode(op, nodeRun, node, comment);
      case 'return': {
        const target = input.target!;
        await this.closeTask(op, task, 'returned', comment);
        await this.cancelOpen(op, nodeRun);
        await this.event(op, 'return', { comment, target, ...diff }, task);
        await this.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        await this.finishNodeRun(op, nodeRun, 'cancelled', null);
        await this.afterLeave(op, node, nodeRun, 'returned', target);
        if (target === 'applicant') {
          op.conclusion = 'return';
          return;
        }
        return this.walk(op, op.model.places.get(target)!.node);
      }
    }
  }

  protected async beforeTaskAction(
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    precheck: boolean,
    decision: boolean = actionAllowsSet(action),
    required: boolean = action === 'approve' || action === 'done',
  ): Promise<JsonObject> {
    const enabled = await this.hasNodeHook(op.model, node.key, 'beforeAct');
    const values = (input.values ?? {}) as JsonObject;
    if (!enabled && !decision) return {};
    const document = await this.documentOf(op);
    const previous = JSON.parse(document.data) as JsonObject;
    const { edited } =
      decision && (required || Object.keys(values).length > 0)
        ? await this.edits(
            op.db,
            op.model,
            document,
            node.key,
            op.actor.id,
            values,
            required,
          )
        : { edited: previous };
    const set = enabled
      ? await this.intercept(op.tx, op, document, {
          key: node.key,
          moment: 'beforeAct',
          column: node.key,
          previous,
          edited,
          initialValues: JSON.parse(op.run.initialData) as JsonObject,
          run: op.run.seq,
          now: op.now,
          extra: await this.actContext(
            op,
            node,
            nodeRun,
            task,
            action,
            comment,
            input,
          ),
          suffix: [
            node.key,
            nodeRun.attempt,
            String(task.id),
            action,
            op.run.revision + Number(precheck),
          ],
          canSet: decision,
          required,
        })
      : {};
    if (precheck) return this.visibleSet(op.model, node.key, set);
    const after = { ...edited, ...set };
    await checkPersonFields(op.db, op.model, after);
    op.changes = fieldChanges(previous, edited, after);
    op.document = await this.storeValues(op.db, document, after);
    if (op.document.data !== document.data) {
      const titles = await this.updateTitle(op.db, op.model, op.document);
      await this.setRun(op, titles);
      op.document = { ...op.document, ...titles };
    }
    return set;
  }

  /** The return targets of a task on `node`: `applicant` and node keys (section 3.5). */
  public async returnTargets(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    nodeRun: NodeRunRow,
    node: WorkNode,
  ): Promise<string[]> {
    const allowed = node.actions.return;
    const targets: string[] = [];
    if (allowed.includes('applicant')) targets.push('applicant');
    if (!allowed.includes('previous') && !allowed.includes('visited'))
      return targets;
    const done = (
      await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
        filter: { runId: run.id, status: 'completed' },
        sort: (s) => s.field('id').desc(),
      })
    ).filter(
      (row) =>
        (row.nodeType === 'approve' || row.nodeType === 'handle') &&
        row.nodeKey !== node.key &&
        Number(row.id) < Number(nodeRun.id) &&
        model.places.has(row.nodeKey),
    );
    if (allowed.includes('visited')) {
      for (const row of done)
        if (!targets.includes(row.nodeKey)) targets.push(row.nodeKey);
    } else if (done[0]) targets.push(done[0].nodeKey);
    return targets;
  }

  /**
   * D16 and D26 (engine.cc, engine.cc.middle). A copy belongs to its original run, even after resubmission.
   * Marking it never makes an approval decision.
   */
  private async markCopy(
    run: RunRow,
    task: TaskRow,
    actor: EngineActor,
    input: TaskActionInput,
  ): Promise<EngineResult> {
    const runId = String(run.id);
    const taskId = String(task.id);
    const { requestId, read = true } = input;
    const status = read ? 'read' : 'unread';
    const check = (row: TaskRow) => {
      if (
        row.kind !== 'cc' ||
        String(row.runId) !== runId ||
        (row.status !== 'read' && row.status !== 'unread')
      )
        fail('ACTION_NOT_ALLOWED', 'Only a copy can be marked read or unread.');
      if (row.assigneeId !== actor.id)
        fail('NOT_ASSIGNEE', 'The task is not yours.');
    };
    check(task);
    const replay = async (db: DatabaseConnection) => {
      const current = await this.task(db, taskId);
      check(current);
      const seen = await this.request(db, runId, requestId, 'markRead');
      if (seen) {
        // Legacy receipts only stored taskId. A copy cannot be reassigned and the only old target was read.
        const response = seen.response;
        if (
          response.taskId !== taskId ||
          (response.actorId === undefined && response.read === undefined
            ? !read
            : response.actorId !== actor.id || response.read !== read)
        )
          reused();
      }
      return { current, seen };
    };
    const lock = await this.runLock(runId);
    const result = await this.confirmAfterRollback(
      async () =>
        (await replay(this.options.database.connection())).seen
          ? { replayed: true }
          : undefined,
      () =>
        this.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          await lock(db);
          const { current, seen } = await replay(db);
          if (seen) return { replayed: true };
          const now = this.clock();
          if (current.status !== status) {
            const { updatedCount } = await db
              .repository<TaskRow>(COLLECTIONS.tasks)
              .updateMany({
                filter: {
                  id: current.id,
                  kind: 'cc',
                  assigneeId: actor.id,
                  status: current.status,
                },
                values: { status, actedAt: read ? now : null, updatedAt: now },
              });
            if (updatedCount !== 1)
              fail('DOCUMENT_CHANGED', 'The copy changed. Refresh it.');
            await this.event({ db, run, actor, now }, status, {}, current);
          }
          await this.saveRequest(
            db,
            runId,
            requestId,
            'markRead',
            { taskId, actorId: actor.id, read },
            now,
          );
          return { replayed: false };
        }),
    );
    return {
      ...(await this.result(String(run.documentId), result.replayed)),
      taskId,
    };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Lifecycle hooks (section 6).

  private async lockStartVersion(
    db: DatabaseConnection,
    model: FlowModel,
  ): Promise<void> {
    if (!model.frozen) return lockFlow(db, model.key);
    // Concurrent starts share the pointer lock. An activation or deletion waits for the readers.
    if (db.dialect === 'sqlite') return;
    if (db.dialect !== 'postgres' && db.dialect !== 'mysql')
      return lockFlow(db, model.key);
    const table = await db.collections.getPhysical(COLLECTIONS.flows);
    if (!table) throw new Error('Missing approval flows collection.');
    const client =
      await db.client<ReturnType<DatabaseDriverRuntimeContext['getClient']>>();
    const query = client(table.tableName).where('key', model.key).select('id');
    if (table.schema) query.withSchema(table.schema);
    await query.forShare();
  }

  private async enterRunning(
    context: EnterStateHookContext<ApprovalLifecycleTypes>,
  ): Promise<void> {
    const db = context.tx.handle as DatabaseConnection;
    const document = context.record;
    const documentId = String(document.id);
    const runs = db.repository<RunRow>(COLLECTIONS.runs);
    const [previous] = await runs.findMany({
      filter: { documentId },
      sort: (s) => s.field('seq').desc(),
      limit: 1,
    });
    const resubmit = context.transition === 'resubmit';
    const input = context.input;
    const approvalKey = resubmit ? previous.approvalKey : document.approvalKey;
    const versionId = resubmit
      ? String(previous.versionId)
      : (input['versionId'] as string);
    const initiatorId = resubmit ? previous.initiatorId : document.applicantId;
    // Prepared by the operation firing the transition; read here in the transaction otherwise.
    const inScope = this.prepared.getStore();
    const prepared: Prepared = (inScope?.documentId === documentId
      ? inScope.data
      : undefined) ?? {
      model: await this.options.definitions.model(versionId, db),
      people: {
        scopes: new Map(),
        active: new Set<string>(),
      },
    };
    const { model } = prepared;
    if (!resubmit) {
      if (inScope?.documentId !== documentId)
        await this.lockStartVersion(db, model);
      const current = await db
        .repository(COLLECTIONS.flows)
        .findOne({ filter: { key: approvalKey, currentVersionId: versionId } });
      if (
        !(await db.repository(COLLECTIONS.settings).exists({
          filter: { key: approvalKey, enabled: true },
        }))
      )
        fail('APPROVAL_DISABLED', 'This approval is disabled.', {
          key: approvalKey,
        });
      const versions = db.repository(COLLECTIONS.versions);
      const stored = await versions.findOne({
        select: (s) => s.fields('firstUsedAt'),
        filter: {
          key: approvalKey,
          id: versionId,
          revision: model.revision,
          hash: model.hash,
          envHash: model.envHash,
        },
      });
      if (!current || !stored)
        fail(
          'DOCUMENT_CHANGED',
          'The approval definition changed. Refresh the form.',
        );
      if (!stored.firstUsedAt) {
        const frozen = await versions.updateMany({
          filter: (f) =>
            f.and([
              f.string('key').eq(approvalKey),
              f.number('id').eq(versionId),
              f.number('revision').eq(model.revision),
              f.date('firstUsedAt').empty(),
            ]),
          values: { firstUsedAt: context.now },
        });
        this.options.definitions.announce?.(
          db,
          {
            key: approvalKey,
            id: versionId,
            no: model.versionNo,
            revision: model.revision,
          },
          'frozen',
        );
        if (frozen.updatedCount !== 1)
          fail(
            'DOCUMENT_CHANGED',
            'The approval definition changed. Refresh the form.',
          );
      }
    }

    const record = JSON.parse(document.data) as JsonObject;
    const previousStart =
      resubmit && document.refKey !== null && model.approval.refKey
        ? await db.repository<EventRow>(COLLECTIONS.events).findOne({
            filter: {
              runId: previous.id,
              action: previous.seq === 1 ? 'submit' : 'resubmit',
            },
          })
        : undefined;
    // Keep explicit references stable, including older runs without template provenance.
    const templateRef =
      previousStart &&
      (JSON.parse(previousStart.data) as JsonObject)['templateRef'];
    const useTemplate =
      document.refKey === null || templateRef === document.refKey;
    const refKey = useTemplate
      ? templateReference(model, record)
      : document.refKey;
    if (refKey && refKey.length > 255)
      fail(
        'INVALID_ARGUMENT',
        'The document reference is longer than 255 characters.',
        { field: 'refKey' },
      );
    const applicant = await this.user(db, initiatorId);
    if (previous)
      await runs.updateMany({
        filter: { documentId },
        values: { latest: false },
      });
    const titles = titleSnapshots(
      model,
      record,
      applicant,
      documentId,
      this.options.defaultLocale,
    );
    const large = Buffer.byteLength(document.data) > 4000;
    const { record: created } = await runs.createOne({
      values: {
        approvalKey,
        versionId,
        documentId,
        recordVersion: Number(document.lifecycleVersion),
        seq: (previous?.seq ?? 0) + 1,
        latest: true,
        initiatorId,
        status: 'running',
        cursor: [],
        currentNodeKey: null,
        ...titles,
        initialData: large ? '{}' : document.data,
        // Approval parameters are not part of the first phase's flow format; the snapshot stays empty.
        params: previous?.params ?? {},
        revision: 0,
        startedAt: context.now,
        endedAt: null,
      },
    });
    if (large)
      await runs.updateMany({
        filter: { id: created.id },
        values: { initialData: document.data },
      });
    const run = { ...created, initialData: document.data };
    await db.repository<DocumentFields>(COLLECTIONS.documents).updateMany({
      filter: { id: document.id },
      values: {
        versionId,
        runId: String(run.id),
        refKey,
        ...titles,
        updatedAt: context.now,
      },
    });
    const actor: EngineActor = prepared.actor ?? {
      id: context.actor.id,
      viaAgent: input['viaAgent'] === true,
    };
    const op = this.operation(
      db,
      context.tx,
      run,
      actor,
      context.now,
      prepared,
    );
    op.document = {
      ...document,
      versionId,
      refKey,
      ...titles,
      runId: String(run.id),
    };
    op.action = {
      type: resubmit ? 'resubmit' : 'submit',
      comment: null,
      actorId: op.actor.id,
    };
    op.changes = prepared.changes;
    await this.event(op, resubmit ? 'resubmit' : 'submit', {
      ...(useTemplate && refKey ? { templateRef: refKey } : {}),
      ...(op.changes && Object.keys(op.changes).length
        ? { changes: op.changes }
        : {}),
    });
    context.afterEntry(async () => {
      await this.post(op, null, 'afterStart', { resubmit });
      await this.walk(op, model.nodes[0]);
      await this.finish(op);
    });
  }

  private async leaveRunning(
    context: StateHookContext<ApprovalLifecycleTypes>,
  ): Promise<void> {
    const db = context.tx.handle as DatabaseConnection;
    const runId = context.record.runId ?? context.previous?.runId;
    if (runId === null || runId === undefined) return;
    const status = RUN_STATUS[context.to];
    await db.repository<RunRow>(COLLECTIONS.runs).updateMany({
      filter: { id: runId },
      values: {
        ...(status ? { status } : {}),
        currentNodeKey: null,
        endedAt: context.now,
      },
    });
    await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).updateMany({
      filter: { runId, status: 'active' },
      values: { status: 'cancelled', endedAt: context.now },
    });
    await db.repository<TaskRow>(COLLECTIONS.tasks).updateMany({
      filter: (f) =>
        f.and([
          f.number('runId').eq(runId),
          f.or(OPEN_TASK_STATUSES.map((value) => f.string('status').eq(value))),
        ]),
      values: { status: 'cancelled', updatedAt: context.now },
    });
  }

  private hooksEnabled(model: FlowModel): boolean {
    return (
      this.options.hookRuntime !== undefined &&
      [...model.files.keys()].some(isHookFile)
    );
  }

  private async hookContext(
    db: DatabaseConnection,
    document: DocumentRow,
    model: FlowModel,
    actor: EngineActor,
    now: Date,
    run: number,
    system = false,
  ): Promise<
    Pick<
      BaseContext<object>,
      'document' | 'actor' | 'now' | 'locale' | 'idempotencyKey'
    >
  > {
    const refs = await userRefs(
      db,
      system ? [document.applicantId] : [document.applicantId, actor.id],
    );
    const applicant = refs.get(document.applicantId)!;
    const actorRef = system ? { system: true as const } : refs.get(actor.id)!;
    return {
      document: {
        id: String(document.id),
        title: document.title,
        refKey: document.refKey,
        applicant,
        status: document.status,
        version: model.versionNo,
        run,
      },
      actor: actorRef,
      locale: actor.locale ?? 'en-US',
      now: now.toISOString(),
      idempotencyKey: '',
    };
  }

  private async intercept(
    tx: LifecycleTransaction,
    prepared: Prepared,
    document: DocumentRow,
    options: {
      key: string | null;
      moment: 'beforeStart' | 'beforeAct';
      column: string;
      previous: JsonObject;
      edited: JsonObject;
      initialValues: JsonObject;
      run: number;
      now: Date;
      extra: object;
      suffix?: readonly (string | number | null)[];
      canSet: boolean;
      required: boolean;
    },
  ): Promise<JsonObject> {
    const runtime = this.options.hookRuntime;
    const { model } = prepared;
    if (!runtime || !this.hooksEnabled(model)) return {};
    const db = tx.handle as DatabaseConnection;
    const actor = prepared.actor!;
    const { moment, previous, edited, initialValues, run, extra, column } =
      options;
    const key = options.key;
    const event = key === null ? moment : `node.${key}.${moment}`;
    if (!(await hasHook(model.files, event))) return {};
    const base = await this.hookContext(
      db,
      document,
      model,
      actor,
      options.now,
      run,
    );
    const patch = await runtime.run({
      model,
      db,
      tx,
      budget: this.hookBudget.getStore(),
      name: event,
      before: true,
      event,
      context: {
        ...base,
        ...extra,
        previous: numericDocumentValues(model, previous),
        values: numericDocumentValues(model, edited),
        initialValues: numericDocumentValues(model, initialValues),
        changes: fieldChanges(previous, edited),
        idempotencyKey: JSON.stringify([
          String(document.id),
          run,
          event,
          key,
          ...(options.suffix ?? []),
        ]),
      },
      async setRefKey() {
        throw new Error('A before hook cannot set a reference.');
      },
      async audit() {
        throw new Error('A before hook cannot write records.');
      },
    });
    if (Object.keys(patch).length === 0) return {};
    try {
      for (const field of Object.keys(patch)) {
        const access = model.access(column, field);
        if (
          !options.canSet ||
          !hookCanSetField(model.documentModel, field, access)
        )
          throw new Error(`A hook cannot set "${field}" in "${column}".`);
      }
      checkValues(model, column, patch, {
        current: edited,
        required: options.required,
      });
    } catch (error) {
      throw runtime.failed(
        { event, approvalKey: model.key, documentId: String(document.id) },
        'set',
        error,
      );
    }
    return storedDocumentValues(model, patch);
  }

  private async startValues(
    tx: LifecycleTransaction,
    prepared: Prepared,
    document: DocumentRow,
    values: JsonObject,
    run?: RunRow,
    preview = false,
  ): Promise<JsonObject> {
    const db = tx.handle as DatabaseConnection;
    const { model } = prepared;
    const actor = prepared.actor!;
    const resubmit = document.status === 'returned';
    const column = resubmit ? 'resubmit' : 'start';
    const { previous, edited } = await this.edits(
      db,
      model,
      document,
      column,
      actor.id,
      values,
      true,
    );
    const set = await this.intercept(tx, prepared, document, {
      key: null,
      moment: 'beforeStart',
      column,
      previous,
      edited,
      initialValues: run ? (JSON.parse(run.initialData) as JsonObject) : {},
      run: (run?.seq ?? 0) + 1,
      now: this.clock(),
      extra: { resubmit },
      canSet: true,
      required: true,
    });
    if (preview) return this.visibleSet(model, column, set);
    const after = { ...edited, ...set };
    await checkPersonFields(db, model, after);
    await this.storeValues(db, document, after);
    return fieldChanges(previous, edited, after);
  }

  private visibleSet(
    model: FlowModel,
    column: string,
    set: JsonObject,
  ): JsonObject {
    return Object.fromEntries(
      Object.entries(set).filter(
        ([field]) => model.access(column, field) !== 'hide',
      ),
    );
  }

  private async post(
    op: Operation,
    nodeKey: string | null,
    moment:
      'afterStart' | 'afterEnter' | 'afterAct' | 'afterLeave' | 'afterEnd',
    extra: object,
    identity: readonly (string | number | null)[] = [],
    system = false,
  ): Promise<void> {
    const runtime = this.options.hookRuntime;
    if (!runtime || !this.hooksEnabled(op.model)) return;
    const event = nodeKey === null ? moment : `node.${nodeKey}.${moment}`;
    if (!(await hasHook(op.model.files, event))) return;
    const document = await this.documentOf(op);
    const base = await this.hookContext(
      op.db,
      document,
      op.model,
      op.actor,
      op.now,
      op.run.seq,
      system,
    );
    await runtime.run({
      model: op.model,
      db: op.db,
      tx: op.tx,
      budget: this.hookBudget.getStore(),
      name: event,
      before: false,
      event,
      context: {
        ...base,
        ...extra,
        document: { ...base.document, refKey: op.document!.refKey },
        idempotencyKey: JSON.stringify([
          String(document.id),
          op.run.seq,
          event,
          nodeKey,
          ...identity,
        ]),
        values: numericDocumentValues(
          op.model,
          JSON.parse(document.data) as JsonObject,
        ),
        initialValues: numericDocumentValues(
          op.model,
          JSON.parse(op.run.initialData) as JsonObject,
        ),
        changes: op.changes ?? {},
      },
      writeBackValues: JSON.parse(document.data) as JsonObject,
      recordWriteBack: async (results) => {
        if (!results.length) return;
        const writeBackResults = [
          ...(op.document?.writeBackResults ?? []),
          ...results,
        ];
        await op.db
          .repository<DocumentFields>(COLLECTIONS.documents)
          .updateMany({
            filter: { id: document.id },
            values: { writeBackResults },
          });
        op.document = { ...op.document!, writeBackResults };
      },
      setRefKey: async (refKey) => {
        await op.db
          .repository<DocumentFields>(COLLECTIONS.documents)
          .updateMany({
            filter: { id: document.id },
            values: { refKey },
          });
        op.document = { ...op.document!, refKey };
        // Tasks are created before node hooks run. Keep that node's pending
        // notices in step with its writes, preserving earlier nodes' snapshots.
        for (const [index, notice] of op.notices.entries())
          if (notice.nodeKey === nodeKey)
            op.notices[index] = {
              ...notice,
              document: { ...notice.document, refKey },
            };
      },
      audit: async (data, action = 'hook_write') => {
        await this.event(
          op,
          action,
          { ...data, event },
          undefined,
          nodeKey ?? undefined,
          undefined,
          op.actor.id,
        );
      },
    });
  }

  private nodeContext(
    op: Operation,
    node: WorkNode | CompiledCcNode,
    nodeRun: NodeRunRow,
    tasks: readonly TaskRow[],
    refs: ReadonlyMap<string, UserRef>,
    vacant: Map<string, string> = new Map<string, string>(),
  ): Pick<NodeContext<object>, 'node' | 'round' | 'assignees'> {
    const replaced = new Set(
      tasks.flatMap((task) =>
        task.fromTaskId == null ? [] : [String(task.fromTaskId)],
      ),
    );
    const assignees = tasks.flatMap((task) => {
      const attempted = vacant.get(String(task.id));
      const id = task.assigneeId ?? attempted;
      if (!id || replaced.has(String(task.id))) return [];
      return [
        {
          ...refs.get(id)!,
          ...this.options.extensions?.seatResolver?.hookFields?.(
            task.seat ? refs.get(task.seat.ownerId)! : null,
          ),
          vacant: attempted !== undefined,
        },
      ];
    });
    return {
      node: {
        key: node.key,
        type: node.type,
        name: modelText(op.model, node.name, op.actor.locale),
        ...this.completion(node, tasks),
      },
      round: nodeRun.attempt,
      assignees,
    };
  }

  private async hasNodeHook(
    model: FlowModel,
    key: string,
    moment: string,
  ): Promise<boolean> {
    return (
      this.hooksEnabled(model) &&
      (await hasHook(model.files, `node.${key}.${moment}`))
    );
  }

  protected async afterEnter(
    op: Operation,
    node: WorkNode | CompiledCcNode,
    nodeRun: NodeRunRow,
    vacant: Map<string, string> = new Map<string, string>(),
  ): Promise<void> {
    if (!(await this.hasNodeHook(op.model, node.key, 'afterEnter'))) return;
    const tasks = await this.nodeTasks(op.db, nodeRun);
    const refs = await userRefs(op.db, [
      ...tasks.flatMap((task) => [task.assigneeId, task.seat?.ownerId]),
      ...vacant.values(),
    ]);
    await this.post(
      op,
      node.key,
      'afterEnter',
      this.nodeContext(op, node, nodeRun, tasks, refs, vacant),
      [nodeRun.attempt],
    );
  }

  protected async afterLeave(
    op: Operation,
    node: WorkNode | CompiledCcNode,
    nodeRun: NodeRunRow,
    outcome: LeaveContext<object>['outcome'],
    target?: string,
  ): Promise<void> {
    if (!(await this.hasNodeHook(op.model, node.key, 'afterLeave'))) return;
    const tasks = await this.nodeTasks(op.db, nodeRun);
    const refs = await userRefs(
      op.db,
      tasks.flatMap((task) => [task.assigneeId, task.seat?.ownerId]),
    );
    const actions: LeaveContext<object>['actions'] = tasks
      .filter((task) => task.kind !== 'cc')
      .map((task) => ({
        user: task.assigneeId === null ? null : refs.get(task.assigneeId)!,
        action: hookTaskStatus(task, this.options.extensions),
        comment: task.comment,
        at: task.actedAt === null ? null : new Date(task.actedAt).toISOString(),
        auto: (task.auto ?? false) as AutoAction,
        status: task.status === 'cancelled' ? 'cancelled' : 'done',
      }));
    await this.post(
      op,
      node.key,
      'afterLeave',
      {
        ...this.nodeContext(op, node, nodeRun, tasks, refs),
        outcome,
        actions,
        ...(target === undefined ? {} : { target: { node: target } }),
      },
      [nodeRun.attempt],
    );
  }

  /** The task status an extension's hook action closes a task with. */
  private extensionStatus(action: HookAction): TaskStatus | undefined {
    for (const handler of this.options.extensions?.taskActions.values() ?? []) {
      const status = handler.hookActions?.[action];
      if (status) return status;
    }
    return undefined;
  }

  private async actContext(
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow | undefined,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    auto: ActContext<object>['auto'] = false,
  ): Promise<object> {
    const named =
      op.taskAction === undefined
        ? undefined
        : this.options.extensions?.taskActions
            .get(op.taskAction)
            ?.people?.(input);
    const tasks = await this.nodeTasks(op.db, nodeRun);
    const replaced = new Set(
      tasks.flatMap((item) =>
        item.fromTaskId == null ? [] : [String(item.fromTaskId)],
      ),
    );
    const active = tasks.filter((item) => !replaced.has(String(item.id)));
    const refs = await userRefs(op.db, [
      ...tasks.flatMap((item) => [item.assigneeId, item.seat?.ownerId]),
      input.userId,
      ...(named ?? []),
    ]);
    const user = (id: string | null) => (id === null ? null : refs.get(id)!);
    const current = task && active.find((item) => sameId(task.id, item.id));
    const status = ballotStatus[action] ?? this.extensionStatus(action);
    const verdict = this.evaluate(
      node,
      seatsOf(
        active.map((item) =>
          task && status && sameId(item.id, task.id)
            ? { ...item, status }
            : item,
        ),
      ),
    );
    const completes =
      action === 'return' ||
      (!task && auto === 'empty') ||
      verdict.kind !== 'continue';
    const parent =
      task?.parentTaskId == null
        ? undefined
        : tasks.find((item) => sameId(item.id, task.parentTaskId));
    const context = this.nodeContext(op, node, nodeRun, tasks, refs);
    return {
      ...context,
      node: { ...context.node, verdict },
      task: {
        id: task === undefined ? '' : String(task.id),
        user: user(task?.assigneeId ?? null),
        ...this.options.extensions?.seatResolver?.hookFields?.(
          user(task?.seat?.ownerId ?? null),
        ),
        kind: task?.kind ?? 'main',
        ...(task?.seq == null ? {} : { order: task.seq }),
        ...(parent?.assigneeId ? { addedBy: user(parent.assigneeId) } : {}),
      },
      action,
      comment,
      ...(input.target === undefined &&
      input.userId === undefined &&
      named === undefined
        ? {}
        : {
            target: {
              ...(input.target === undefined ? {} : { node: input.target }),
              ...(input.userId === undefined
                ? {}
                : { user: user(input.userId) }),
              ...(named === undefined
                ? {}
                : { users: [...new Set(named)].map(user) }),
            },
          }),
      progress: {
        total: active.length,
        approved: active.filter(
          (item) => item.status === 'approved' || item.status === 'done',
        ).length,
        pending: active.filter(isOpen).length,
      },
      completes,
      ...this.options.extensions?.actionViews.hookFields?.(task, active, refs),
      auto: current?.auto ?? auto,
    };
  }

  protected async afterAct(
    op: Operation,
    node: WorkNode,
    nodeRun: NodeRunRow,
    task: TaskRow | undefined,
    action: HookAction,
    comment: string | null,
    input: TaskActionInput,
    auto: ActContext<object>['auto'] = false,
  ): Promise<void> {
    if (!(await this.hasNodeHook(op.model, node.key, 'afterAct'))) return;
    await this.post(
      op,
      node.key,
      'afterAct',
      await this.actContext(
        op,
        node,
        nodeRun,
        task,
        action,
        comment,
        input,
        auto,
      ),
      [nodeRun.attempt, task ? String(task.id) : null, action, op.run.revision],
      auto !== false,
    );
  }

  private async endHooks(
    op: Operation,
    outcome: 'approved' | 'rejected' | 'withdrawn' | 'terminated',
    comment: string | null,
  ): Promise<void> {
    if (!this.hooksEnabled(op.model)) return;
    op.document = await this.documentRow(op.db, String(op.run.documentId));
    await this.post(op, null, 'afterEnd', { outcome, comment });
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Advancing (sections 3.3–3.5, 4.1).

  /** Enters `node` and goes on until a node waits for someone or the flow ends. */
  private async walk(
    op: Operation,
    start: CompiledNode | undefined,
  ): Promise<void> {
    let node = start;
    for (;;) {
      if (!node) {
        op.conclusion = 'approve';
        return;
      }
      const next = await this.enter(op, node);
      if (op.conclusion) return;
      if (next === 'wait') {
        op.position = node.key;
        return;
      }
      node = next.next;
    }
  }

  private async enter(
    op: Operation,
    node: CompiledNode,
  ): Promise<'wait' | { readonly next: CompiledNode | undefined }> {
    switch (node.type) {
      case 'branch': {
        const record = JSON.parse(
          (await this.documentOf(op)).data,
        ) as JsonObject;
        const applicant = await this.user(op.db, op.run.initiatorId);
        const results = node.stepKeys.length
          ? await op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
              filter: (f) =>
                f.and([
                  f.number('runId').eq(op.run.id),
                  f.string('status').eq('completed'),
                  f.or(node.stepKeys.map((key) => f.string('nodeKey').eq(key))),
                ]),
              select: (s) => s.fields('nodeKey', 'outcome'),
              sort: (s) => s.field('id').asc(),
            })
          : [];
        const choice = chooseBranch(node, {
          values: numericDocumentValues(op.model, record),
          relationKey: (field) =>
            op.model.documentModel.properties[field]?.source?.targetKey,
          steps: new Map(
            results.map(({ nodeKey, outcome }) => [nodeKey, { outcome }]),
          ),
          ...(applicant ? { applicant } : {}),
        });
        const nodeRun = await this.createNodeRun(
          op,
          node,
          'completed',
          choice.branch?.key ?? null,
        );
        await this.event(
          op,
          'branch',
          {
            branch: choice.branch?.key ?? null,
            ...(choice.errors.length
              ? { errors: choice.errors as unknown as JsonObject[string] }
              : {}),
          },
          undefined,
          node.key,
          nodeRun,
        );
        return {
          next: choice.branch?.nodes[0] ?? nodeAfter(op.model, node.key),
        };
      }
      case 'cc': {
        const nodeRun = await this.createNodeRun(op, node, 'completed', null);
        const users = await this.arriving(op, node, nodeRun);
        for (const userId of users)
          await this.createTask(op, nodeRun, node.key, {
            kind: 'cc',
            assigneeId: userId,
            status: 'unread',
          });
        await this.event(op, 'cc', { users }, undefined, node.key);
        await this.afterEnter(op, node, nodeRun);
        await this.afterLeave(op, node, nodeRun, 'approved');
        return { next: nodeAfter(op.model, node.key) };
      }
      default:
        return this.enterWork(op, node);
    }
  }

  private emptyPolicy(model: FlowModel): string {
    return (
      model.settings.onEmpty ?? this.options.extensions?.defaultEmpty ?? 'fail'
    );
  }
  private async enterWork(
    op: Operation,
    node: WorkNode,
  ): Promise<'wait' | { readonly next: CompiledNode | undefined }> {
    const nodeRun = await this.createNodeRun(op, node, 'active', null);
    const people = await this.arriving(op, node, nodeRun);
    if (people.length === 0) {
      const policy = this.options.extensions?.empty.get(
        this.emptyPolicy(op.model),
      );
      if (policy) return policy(this.kernel, op, node, nodeRun);
      if (this.emptyPolicy(op.model) !== 'fail')
        fail('FEATURE_UNAVAILABLE', 'Missing empty assignee policy.');
      // `nodeName` is the version's message key; `stepName` is what a person reads, in the requester's language.
      const stepName = readableStepName(op.model, node, op.actor.locale);
      fail(
        'NO_ASSIGNEE',
        `Step "${stepName}" has no active assignees. Check role members or copy the version to configure people.`,
        { nodeKey: node.key, nodeName: node.name ?? node.key, stepName },
      );
    }
    const entry = this.evaluate(
      node,
      people.map((userId, i) => ({
        id: String(i + 1),
        userId,
        order: i + 1,
        state: 'inactive',
      })),
    );
    const activate = new Set(entry.kind === 'continue' ? entry.activate : []);
    const initial = people.filter((_, i) => activate.has(String(i + 1)));
    const auto = new Map<string, AutoDecision | undefined>();
    for (const id of initial) auto.set(id, await this.autoReason(op, node, id));
    const rules = await this.seatRules(
      op.db,
      initial.filter((id) => !auto.get(id)),
      op.now,
    );
    const vacant = new Map<string, string>();
    for (const [index, userId] of people.entries()) {
      const pending = auto.has(userId);
      const seat =
        pending && !auto.get(userId)
          ? await this.resolveSeat(op, node, userId, rules.get(userId))
          : { assigneeId: userId };
      const task = await this.createTask(op, nodeRun, node.key, {
        ...seat,
        kind: 'main',
        status: !pending
          ? 'waiting'
          : seat.assigneeId === null
            ? 'unassigned'
            : 'pending',
        ...(isSequential(node) ? { seq: index + 1 } : {}),
      });
      await this.recordSeat(op, task, userId, seat);
      if (seat.assigneeId === null && seat.attemptedUserId)
        vacant.set(String(task.id), seat.attemptedUserId);
    }
    await this.afterEnter(op, node, nodeRun, vacant);
    return (await this.autoProcess(op, nodeRun, node, null, auto))
      ? { next: nodeAfter(op.model, node.key) }
      : 'wait';
  }

  protected async resolveSeat(
    op: Operation,
    node: WorkNode,
    owner: string,
    rule?: unknown,
  ): Promise<Seat> {
    const handler = this.options.extensions?.seatResolver?.resolveSeat;
    if (!handler) {
      return { assigneeId: owner };
    }
    return handler(this.kernel, op, node, owner, rule);
  }

  protected async recordSeat(
    op: Operation,
    task: TaskRow,
    owner: string,
    seat: Seat,
  ): Promise<void> {
    const handler = this.options.extensions?.seatResolver?.recordSeat;
    if (!handler) {
      return;
    }
    return handler(this.kernel, op, task, owner, seat);
  }

  /**
   * Settles the pending tasks that need nobody (section 3.4 step 4), activates the next person in a sequential countersign, and
   * completes the node when its rule is met. Returns whether the node completed.
   */
  private async autoProcess(
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
    rejectionComment: string | null = null,
    initialAuto?: ReadonlyMap<string, AutoDecision | undefined>,
  ): Promise<boolean> {
    for (;;) {
      const tasks = await this.nodeTasks(op.db, nodeRun);
      const verdict = this.evaluate(node, seatsOf(tasks));
      if (verdict.kind === 'pass') {
        await this.completeNode(op, nodeRun, node);
        return true;
      }
      if (verdict.kind === 'fail') {
        op.conclusion = 'reject';
        op.conclusionComment = rejectionComment;
        op.leaving = { node, run: nodeRun };
        return false;
      }
      let changed = false;
      for (const task of tasks) {
        if (
          task.kind !== 'main' ||
          task.status !== 'pending' ||
          !task.assigneeId ||
          this.options.extensions?.seatResolver?.independent?.(task)
        )
          continue;
        const auto = initialAuto?.has(task.assigneeId)
          ? initialAuto.get(task.assigneeId)
          : await this.autoReason(op, node, task.assigneeId);
        if (!auto) continue;
        await this.updateTask(op, task, {
          status: node.type === 'approve' ? 'approved' : 'done',
          auto: auto.reason,
          comment: auto.comment,
          actedAt: op.now,
        });
        op.action = {
          type: 'auto_approve',
          comment: auto.comment,
          actorId: null,
        };
        await this.event(
          op,
          'auto_approve',
          {
            reason: auto.reason,
            ...(auto.from ? { from: auto.from } : {}),
          },
          task,
          undefined,
          undefined,
          null,
        );
        await this.afterAct(
          op,
          node,
          nodeRun,
          task,
          'autoApprove',
          auto.comment,
          { requestId: '' },
          auto.reason as AutoAction,
        );
        changed = true;
        break;
      }
      initialAuto = undefined;
      if (changed) continue;
      const ids = new Set(verdict.activate);
      const next = tasks.filter(
        (task) => task.status === 'waiting' && ids.has(String(task.id)),
      );
      if (!next.length) return false;
      for (const task of next) await this.activate(op, node, task);
    }
  }

  public completion(
    node: CompiledNode | undefined,
    tasks: readonly TaskRow[],
  ): Pick<NodeContext<object>['node'], 'policy' | 'verdict'> {
    if (node?.type !== 'approve' && node?.type !== 'handle') return {};
    return {
      policy: this.policy(node),
      verdict: this.evaluate(node, seatsOf(tasks)),
    };
  }
  private policy(node: WorkNode) {
    return nodePolicy(
      node,
      this.options.extensions ? [this.options.extensions.policies] : [],
    );
  }

  private evaluate(node: WorkNode, seats: readonly PolicySeat[]): Verdict {
    const { name, settings } = this.policy(node);
    const policy =
      this.options.extensions?.policies.get(name) ??
      corePolicies.find((p) => p.name === name);
    if (!policy)
      fail('FEATURE_UNAVAILABLE', 'Missing completion policy ' + name);
    return policy.evaluate(seats, settings);
  }

  private async autoReason(
    op: Operation,
    node: WorkNode,
    userId: string,
  ): Promise<AutoDecision | undefined> {
    const { settings } = op.model;
    if (settings.onApplicant === 'autoApprove' && userId === op.run.initiatorId)
      return { reason: 'applicant', comment: null };
    for (const { run: decide } of this.options.extensions?.decisions.values() ??
      []) {
      const result = await decide(this.kernel, op, node, userId);
      if (result) return result;
    }
    return undefined;
  }

  private async activate(
    op: Operation,
    node: WorkNode,
    next: TaskRow,
  ): Promise<void> {
    const userId = next.assigneeId;
    if (
      !userId ||
      next.fromTaskId != null ||
      (await this.autoReason(op, node, userId)) ||
      // A person deactivated after the node was entered is no longer resolved as an approver, so their rules do not
      // apply: the seat stays theirs, for an administrator to hand over.
      !(await this.options.people.isActive(userId, op.db))
    ) {
      await this.updateTask(op, next, { status: 'pending' });
    } else {
      const seat = await this.resolveSeat(
        op,
        node,
        userId,
        (await this.seatRules(op.db, [userId], op.now)).get(userId),
      );
      await this.updateTask(op, next, {
        assigneeId: seat.assigneeId,
        seat: seat.seat ?? null,
        status: seat.assigneeId === null ? 'unassigned' : 'pending',
      });
      await this.recordSeat(op, next, userId, seat);
    }
  }

  private async completeNode(
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
  ): Promise<void> {
    await this.cancelOpen(op, nodeRun);
    await this.finishNodeRun(
      op,
      nodeRun,
      'completed',
      node.type === 'approve' ? 'approved' : 'done',
    );
    await this.afterLeave(op, node, nodeRun, 'approved');
  }

  protected async settleNode(
    op: Operation,
    nodeRun: NodeRunRow,
    node: WorkNode,
    rejectionComment: string | null = null,
  ): Promise<void> {
    if (await this.autoProcess(op, nodeRun, node, rejectionComment))
      return this.walk(op, nodeAfter(op.model, node.key));
    op.position = node.key;
  }

  /** Replace the holder of a seat, retaining its position and reparenting dependent tasks atomically. */
  protected async replaceTask(
    op: Operation,
    task: TaskRow,
    userId: string,
    comment: string | null,
    nodeRun: NodeRunRow,
    change: {
      event: EventAction;
      hook: HookAction;
      status: 'transferred' | 'cancelled';
      before: boolean;
      precheck?: boolean;
      replacements?: Map<string, Id>;
      data?: JsonObject;
      notify?: () => void;
    },
  ): Promise<JsonObject | void> {
    if (userId === task.assigneeId)
      fail('INVALID_ASSIGNEE', 'The task is already theirs.');
    const node = op.model.places.get(task.nodeKey)?.node;
    if (node?.type !== 'approve' && node?.type !== 'handle')
      fail('ACTION_NOT_ALLOWED', 'This node does not allow transfer.');
    const input = { requestId: '', userId };
    const hookAction = change.hook;
    const set = change.before
      ? await this.beforeTaskAction(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
          !!change.precheck,
        )
      : {};
    if (change.precheck) return set;
    op.action = {
      type: change.status === 'cancelled' ? change.hook : change.event,
      comment,
      actorId: op.actor.id,
    };
    await this.updateTask(op, task, {
      status: change.status,
      comment,
      actedAt: op.now,
    });
    const created = await this.createTask(op, nodeRun, task.nodeKey, {
      kind: task.kind,
      assigneeId: userId,
      status: task.status,
      seq: task.seq,
      parentTaskId: task.parentTaskId,
      completionMode: task.completionMode,
      fromTaskId: task.id,
    });
    change.replacements?.set(String(task.id), created.id);
    await op.db.repository<TaskRow>(COLLECTIONS.tasks).updateMany({
      filter: { parentTaskId: task.id },
      values: { parentTaskId: created.id },
    });
    await this.event(
      op,
      change.event,
      {
        from: task.assigneeId,
        ...change.data,
        to: userId,
        comment,
        newTaskId: String(created.id),
      },
      task,
    );
    change.notify?.();
    await this.afterAct(op, node, nodeRun, task, hookAction, comment, input);
  }

  private unavailable(nodeKey: string, index: number, error: unknown): never {
    throw new ApprovalFlowsError(
      'ASSIGNEE_UNAVAILABLE',
      'Could not resolve condition ' + (index + 1),
      {
        nodeKey,
        index,
        code:
          error instanceof Error && 'code' in error
            ? String(error.code)
            : 'RESOLUTION_FAILED',
      },
    );
  }
  private async arriving(
    op: Operation,
    node: WorkNode | CompiledCcNode,
    run: NodeRunRow,
  ): Promise<string[]> {
    const plan = op.people.plans?.get(node.key);
    if (!plan) return this.limit(this.assigneesOf(op.people, node));
    const values = JSON.parse((await this.documentOf(op)).data) as JsonObject;
    const subjectId = op.run.initiatorId;
    const applicant = plan.some((item) =>
      item.needs?.variables?.some((path) => path.startsWith('applicant.')),
    )
      ? await this.user(op.db, subjectId)
      : undefined;
    const { inputs, assignees } = await this.evaluatePlan(
      plan,
      node.key,
      op.db,
      op.people.active,
      values,
      subjectId,
      applicant,
    );
    // Persist only identifiers for people fields, never cached display names.
    for (const [path, value] of Object.entries(inputs)) {
      const [root, field, ...rest] = path.split('.');
      if (
        root === 'values' &&
        !rest.length &&
        op.model.documentModel.properties[field]?.source?.target === 'users'
      ) {
        inputs[path] = (Array.isArray(value) ? value : [value]).flatMap(
          (person: unknown) => {
            const id =
              person && typeof person === 'object' && 'id' in person
                ? person.id
                : person;
            return typeof id === 'number' || typeof id === 'string'
              ? [String(id)]
              : [];
          },
        );
      }
    }
    await this.event(
      op,
      'resolve',
      {
        attempt: run.attempt,
        conditions: plan.map((item) => item.condition),
        variables: inputs,
        assignees,
        ...(plan.some((item) => item.needs?.subject) ? { subjectId } : {}),
        ...(!assignees.length && node.type !== 'cc'
          ? { empty: this.emptyPolicy(op.model) }
          : {}),
      } as unknown as JsonObject,
      undefined,
      node.key,
      run,
      null,
    );
    return assignees;
  }
  private async evaluatePlan(
    plan: PlanItem[],
    nodeKey: string,
    db: DatabaseConnection,
    active: ReadonlySet<string>,
    values: Readonly<Record<string, unknown>>,
    subjectId: string,
    applicant: Record<string, unknown> | undefined,
  ) {
    const inputs: Record<string, unknown> = {};
    const ids = new Set<string>();
    for (const [index, { condition, needs, ids: fixed }] of plan.entries()) {
      try {
        const variables: Record<string, unknown> = {};
        for (const path of needs?.variables ?? []) {
          const parts = path.split('.');
          let source: unknown = { values, applicant };
          let target = variables;
          for (const [i, key] of parts.entries()) {
            if (
              !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(key) ||
              key === 'constructor' ||
              key === 'prototype'
            )
              throw new Error('Invalid path');
            source =
              source && typeof source === 'object' && Object.hasOwn(source, key)
                ? Reflect.get(source, key)
                : null;
            if (i === parts.length - 1) {
              target[key] = structuredClone(source);
              inputs[path] = source;
            } else target = (target[key] ??= {}) as Record<string, unknown>;
          }
        }
        const resolved =
          fixed ??
          (await this.options.people.scopes!.resolve([condition], {
            connection: db,
            subjectId,
            variables,
          }));
        for (const id of resolved) if (!fixed || active.has(id)) ids.add(id);
      } catch (error) {
        this.unavailable(nodeKey, index, error);
      }
    }
    const assignees = this.limit([...ids]);
    return { inputs, assignees };
  }
  private limit(ids: string[]): string[] {
    if (ids.length > 500)
      fail('ASSIGNEE_LIMIT', 'A step cannot have more than 500 people.');
    return ids;
  }
  private assigneesOf(
    people: PeopleSnapshot,
    node: WorkNode | CompiledCcNode,
  ): string[] {
    return (people.scopes.get(node.key) ?? []).filter((id) =>
      people.active.has(id),
    );
  }

  /**
   * The path a document of `initiatorId` with `record` would take from `from` (the first node when left out):
   * branches chosen on the values as they are, the people each node would get now (api.md section 3, `previewPath`).
   * Nothing is written. A node whose people cannot be resolved has none.
   */
  public async previewPath(
    model: FlowModel,
    record: Readonly<Record<string, unknown>>,
    initiatorId: string,
    from?: CompiledNode,
    history: readonly NodeRunRow[] = [],
    simulate = false,
  ): Promise<PathStep[]> {
    const people = await this.snapshot(model, initiatorId, []);
    const applicant = await this.user(
      this.options.database.connection(),
      initiatorId,
    );
    // History is ordered by execution. Preview assumes each remaining work step succeeds.
    const outputs = new Map<string, { outcome: string | null }>();
    for (const row of history) {
      if (row.status === 'completed')
        outputs.set(row.nodeKey, { outcome: row.outcome });
      else if (
        row.status === 'active' &&
        (row.nodeType === 'approve' || row.nodeType === 'handle')
      )
        outputs.set(row.nodeKey, {
          outcome: row.nodeType === 'approve' ? 'approved' : 'done',
        });
    }
    const steps: PathStep[] = [];
    let node: CompiledNode | undefined = from ?? model.nodes[0];
    for (let guard = 0; node && guard < model.places.size + 1; guard++) {
      if (node.type === 'branch') {
        const { branch } = chooseBranch(node, {
          values: numericDocumentValues(model, record),
          relationKey: (field) =>
            model.documentModel.properties[field]?.source?.targetKey,
          steps: outputs,
          ...(applicant ? { applicant } : {}),
        });
        outputs.set(node.key, { outcome: branch?.key ?? null });
        node = branch?.nodes[0] ?? nodeAfter(model, node.key);
        continue;
      }
      const plan = people.plans?.get(node.key);
      if (plan && simulate) {
        const { assignees } = await this.evaluatePlan(
          plan,
          node.key,
          this.options.database.connection(),
          people.active,
          record,
          initiatorId,
          applicant,
        );
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.type,
          assignees,
          ...(!assignees.length && node.type !== 'cc'
            ? { empty: this.emptyPolicy(model) }
            : {}),
        });
        if (node.type !== 'cc')
          outputs.set(node.key, {
            outcome: node.type === 'approve' ? 'approved' : 'done',
          });
      } else if (plan) {
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.type,
          assignees: [],
          deferred: true,
        });
        if (node.type !== 'cc')
          outputs.set(node.key, {
            outcome: node.type === 'approve' ? 'approved' : 'done',
          });
      } else if (node.type === 'cc')
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: 'cc',
          assignees: this.assigneesOf(people, node),
        });
      else {
        outputs.set(node.key, {
          outcome: node.type === 'approve' ? 'approved' : 'done',
        });
        let assignees: string[];
        try {
          assignees = this.assigneesOf(people, node);
        } catch (error) {
          if (
            !(error instanceof ApprovalFlowsError) ||
            error.code !== 'ASSIGNEE_UNAVAILABLE'
          )
            throw error;
          assignees = [];
        }
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.type,
          assignees,
          policy: this.policy(node),
          ...(assignees.length
            ? {
                verdict: this.evaluate(
                  node,
                  assignees.map((userId, i) => ({
                    id: String(i + 1),
                    order: i + 1,
                    state: 'inactive',
                    userId,
                  })),
                ),
              }
            : {}),
          ...(assignees.length === 0 ? { empty: this.emptyPolicy(model) } : {}),
          ...(model.settings.onApplicant === 'autoApprove' &&
          assignees.includes(initiatorId)
            ? { auto: 'applicant' as const }
            : {}),
        });
      }
      node = nodeAfter(model, node.key);
    }
    return steps;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Transactions, idempotency and concurrency (section 6).

  /** A document operation that fires a transition people fire: withdraw, cancel, terminate. */
  protected async documentTransition(
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
    },
    transition: 'withdraw' | 'cancel' | 'terminate',
    check: (op: Operation) => Promise<void>,
    end?: {
      status: 'terminated' | 'withdrawn';
      reason: string;
      notify: (op: Operation) => Promise<void>;
    },
  ): Promise<EngineResult> {
    return this.onDocument(input, transition, async (op) => {
      await check(op);
      const previousKey = op.run.currentNodeKey;
      const activeNode = previousKey && op.model.places.get(previousKey)?.node;
      const active =
        this.hooksEnabled(op.model) &&
        activeNode &&
        (activeNode.type === 'approve' || activeNode.type === 'handle')
          ? await op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findOne({
              filter: {
                runId: op.run.id,
                nodeKey: activeNode.key,
                status: 'active',
              },
            })
          : undefined;

      await this.firing(String(op.run.documentId), op, () =>
        op.tx.fire(
          lifecycleDefinitionName(),
          String(op.run.documentId),
          transition,
          {
            manual: true,
            actor: { id: op.actor.id },
            requestId: input.requestId,
            input: { viaAgent: op.actor.viaAgent === true },
          },
        ),
      );
      if (this.hooksEnabled(op.model)) {
        op.document = await this.documentRow(op.db, String(op.run.documentId));
        if (
          active &&
          activeNode &&
          (activeNode.type === 'approve' || activeNode.type === 'handle')
        )
          await this.afterLeave(op, activeNode, active, 'cancelled');
        await this.endHooks(
          op,
          end?.status ?? 'withdrawn',
          end?.reason ?? null,
        );
      }
      await end?.notify(op);
      return {};
    });
  }

  /** An operation on the last run of a document. */
  protected async onDocument(
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
    },
    operation: string,
    work: (op: Operation) => Promise<JsonObject>,
    effect?: 'timeline',
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    const outside = this.options.database.connection();
    const run = await outside.repository<RunRow>(COLLECTIONS.runs).findOne({
      filter: { documentId: input.documentId, latest: true },
    });
    if (!run) {
      await this.documentRow(outside, input.documentId);
      fail('INVALID_DOCUMENT_STATE', 'The document has not been submitted.', {
        status: 'draft',
      });
    }
    // Keep the revision selected with the latest run across model and people loading.
    return this.onRun(
      run,
      operation,
      input.requestId,
      input.actor,
      [],
      work,
      () => run.revision,
      effect === 'timeline' ? { bump: false, preview: false } : undefined,
    );
  }

  /**
   * One operation on `run` in one transaction, deduplicated by `requestId`. The version's model and the people
   * are prepared before the transaction opens.
   */
  private async onRun(
    before: RunRow,
    operation: string,
    requestId: string,
    actor: EngineActor,
    named: readonly string[],
    work: (op: Operation) => Promise<JsonObject>,
    openedRevision?: (model: FlowModel) => number | undefined,
    extension?: { bump: boolean; preview: boolean },
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    const runId = String(before.id);
    const model = await this.options.definitions.model(before.versionId);
    const prepared = await this.prepare(
      model,
      actor,
      before.initiatorId,
      named,
    );
    const timelineOnly = extension ? !extension.bump : operation === 'comment';
    const lock =
      timelineOnly || extension ? await this.runLock(runId) : undefined;
    const outcome = await this.guarded(() =>
      this.transaction(async (tx) => {
        const db = tx.handle as DatabaseConnection;
        await lock?.(db);
        const run = await this.run(db, runId);
        const seen = extension?.preview
          ? undefined
          : await this.request(db, runId, requestId, operation);
        if (seen) return { response: seen.response, replayed: true };
        const opened = openedRevision?.(model);
        if (extension?.bump && opened === undefined)
          fail('INVALID_ARGUMENT', 'A revision is required.', {
            field: 'revision',
          });
        const revision = opened ?? run.revision;
        if (!run.latest || revision !== run.revision)
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        const now = this.clock();
        const op = this.operation(
          db,
          tx,
          timelineOnly ? run : await this.bump(db, run, revision),
          actor,
          now,
          prepared,
        );
        const response = await work(op);
        await this.finish(op);
        await this.saveRequest(db, runId, requestId, operation, response, now);
        return { response, replayed: false };
      }),
    );
    const result = await this.result(
      String(before.documentId),
      outcome.replayed,
    );
    return { ...result, response: outcome.response };
  }

  /** Writes where the run stopped, or fires its conclusion expecting the version it entered with. */
  private async finish(op: Operation): Promise<void> {
    if (op.conclusion) {
      // Tasks opened and closed within this operation were never actionable.
      for (let i = op.notices.length - 1; i >= 0; i--)
        if (op.notices[i]?.type === 'todo') op.notices.splice(i, 1);
      await op.tx.fire(
        lifecycleDefinitionName(),
        String(op.run.documentId),
        op.conclusion,
        {
          actor: { id: op.actor.id },
          expect: { version: op.run.recordVersion },
        },
      );
      if (op.leaving && this.hooksEnabled(op.model)) {
        op.document = await this.documentRow(op.db, String(op.run.documentId));
        await this.afterLeave(op, op.leaving.node, op.leaving.run, 'rejected');
      }
      if (op.conclusion === 'approve' || op.conclusion === 'reject')
        await this.endHooks(
          op,
          op.conclusion === 'approve' ? 'approved' : 'rejected',
          op.conclusionComment ?? null,
        );
      await this.notice(
        op,
        CONCLUSION_NOTICES[op.conclusion],
        [op.run.initiatorId],
        String(op.run.revision),
      );
      return;
    }
    if (op.position && op.position !== op.run.currentNodeKey)
      await this.setRun(op, {
        cursor: pathOf(op.model, op.position),
        currentNodeKey: op.position,
      });
  }

  /** Resolve metadata outside the transaction, then serialize non-decision writes before reading receipts. */
  private async runLock(runId: string) {
    const table = await this.options.database
      .connection()
      .collections.getPhysical(COLLECTIONS.runs);
    if (!table) throw new Error('The approval runs collection is missing.');
    return async (db: DatabaseConnection) => {
      const client =
        await db.client<
          ReturnType<DatabaseDriverRuntimeContext['getClient']>
        >();
      const query = client(table.tableName).where('id', runId).select('id');
      if (table.schema) query.withSchema(table.schema);
      await query.forUpdate();
    };
  }

  /** Takes the run: a conditional update of its revision; a concurrent operation finds it changed. */
  protected async bump(
    db: DatabaseConnection,
    run: RunRow,
    revision: number = run.revision,
  ): Promise<RunRow> {
    const { updatedCount } = await db
      .repository<RunRow>(COLLECTIONS.runs)
      .updateMany({
        filter: { id: run.id, latest: true, revision },
        values: { revision: run.revision + 1 },
      });
    if (updatedCount !== 1)
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
    return { ...run, revision: run.revision + 1 };
  }

  protected async request(
    db: DatabaseConnection,
    runId: string,
    requestId: string,
    operation: string,
  ): Promise<RequestRow | undefined> {
    if (!requestId) fail('REQUEST_ID_REUSED', 'A requestId is required.');
    const seen = await db
      .repository<RequestRow>(COLLECTIONS.requests)
      .findOne({ filter: { runId, requestId } });
    if (seen && seen.operation !== operation)
      fail(
        'REQUEST_ID_REUSED',
        'The requestId was used for another operation.',
      );
    return seen;
  }

  protected async saveRequest(
    db: DatabaseConnection,
    runId: string,
    requestId: string,
    operation: string,
    response: JsonObject,
    now: Date,
  ): Promise<void> {
    await db.repository(COLLECTIONS.requests).createOne({
      values: { runId, requestId, operation, response, createdAt: now },
    });
  }

  private async guarded<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      translate(error);
    }
  }

  /** A competing transaction may have committed while this one lost its claim. Never repeat its work. */
  protected async confirmAfterRollback<T>(
    read: () => Promise<T | undefined>,
    write: () => Promise<T>,
  ): Promise<T> {
    try {
      return await write();
    } catch (error) {
      const confirmed = await read();
      if (confirmed) return confirmed;
      translate(error);
    }
  }

  private async lifecycleReplay(
    db: DatabaseConnection,
    document: DocumentRow,
    requestId: string,
    transition: 'submit' | 'resubmit',
    digest: string,
    source?: { runId?: string | undefined; revision?: number | undefined },
  ): Promise<boolean | 'legacy'> {
    const entry = await db
      .repository<{
        lifecycle: string;
        recordId: string;
        requestKey: string;
        requestId: string;
        actorId: string;
        transition: string;
        input: JsonObject;
      }>(COLLECTIONS.transitions)
      .findOne({
        filter: {
          lifecycle: document.lifecycle,
          recordId: String(document.id),
          requestKey: requestId,
        },
      });
    if (!entry) return false;
    if (
      entry.requestId !== requestId ||
      entry.transition !== transition ||
      entry.actorId !== document.applicantId
    )
      reused();
    if (transition === 'resubmit' && entry.input.digest === undefined)
      return 'legacy';
    if (
      entry.input.digest !== digest ||
      (source?.runId !== undefined && source.runId !== entry.input.runId) ||
      (source?.revision !== undefined &&
        source.revision !== entry.input.revision)
    )
      reused();
    return true;
  }

  private async result(
    documentId: string,
    replayed: boolean,
  ): Promise<EngineResult> {
    const db = this.options.database.connection();
    const document = await this.documentRow(db, documentId);
    return {
      documentId,
      runId: document.runId === null ? null : String(document.runId),
      status: document.status,
      replayed,
    };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Checks.

  /** The model a new document of `key` starts on, when `userId` may start it (api.md section 2.3). */
  public async startable(key: string, userId: string): Promise<FlowModel> {
    const db = this.options.database.connection();
    const settings = await db
      .repository<{ key: string; enabled: boolean }>(COLLECTIONS.settings)
      .findOne({ filter: { key } });
    const model =
      settings?.enabled === true
        ? await this.options.definitions.versionFor(key, userId)
        : undefined;
    if (!model)
      fail(
        'APPROVAL_DISABLED',
        `Approval "${key}" is disabled or has no current version.`,
        { key },
      );
    if (!(await this.isInitiator(model, userId)))
      fail('NOT_INITIATOR', `You cannot start approval "${key}".`, { key });
    return model;
  }

  public async isInitiator(model: FlowModel, userId: string): Promise<boolean> {
    if (!(await this.options.people.isActive(userId))) return false;
    if (model.start.allUsers) return true;
    const conditions = userConditions(
      model.start.initiators,
      model.start.users,
      model.start.scope,
      this.usesScope,
    );
    return (
      await resolveApprovalScope(
        this.options.people,
        conditions,
        userId,
        'start',
      )
    ).includes(userId);
  }

  protected requireApplicant(op: Operation): void {
    if (op.actor.id !== op.run.initiatorId)
      fail('NOT_INITIATOR', 'Only the applicant can do this.');
  }

  private requireAssignee(op: Operation, task: TaskRow): void {
    if (task.assigneeId !== op.actor.id)
      fail('NOT_ASSIGNEE', 'The task is not yours.');
  }

  /** A person an operation names, checked against the snapshot taken before its transaction. */
  protected person(op: Operation, userId: string | undefined): string {
    if (!userId || !op.people.active.has(userId))
      fail('INVALID_ASSIGNEE', 'The person does not exist or is disabled.', {
        userId: userId ?? null,
      });
    return userId;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Rows.

  protected operation(
    db: DatabaseConnection,
    tx: LifecycleTransaction,
    run: RunRow,
    actor: EngineActor,
    now: Date,
    prepared: Prepared,
  ): Operation {
    const op: Operation = {
      db,
      tx,
      run,
      model: prepared.model,
      people: prepared.people,
      now,
      actor,
      notices: [],
      vacancyNotices: new Map(),
      noticePeople: new Map(),
    };
    tx.afterCommit(async () => {
      for (const send of op.vacancyNotices.values()) await send();
    });
    const notifier = this.options.notifier?.();
    if (notifier) {
      op.notify = notifier;
      tx.afterCommit(async () => {
        if (op.notices.length === 0) return;
        // A notice that cannot be sent never undoes the operation that committed.
        try {
          await notifier.send(op.notices);
        } catch {
          for (const { key, userIds } of op.notices)
            this.options.logger?.error(
              'Approval notification delivery failed.',
              { key, userIds },
            );
        }
      });
    }
    return op;
  }

  private async seatRules(
    db: DatabaseConnection,
    owners: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, unknown>> {
    const lookup = this.options.extensions?.seatResolver?.rules;
    if (!lookup || owners.length === 0) return new Map();
    return lookup(db, owners, now);
  }

  protected async hydrateTasks<T extends Pick<TaskRow, 'id'>>(
    db: DatabaseConnection,
    tasks: readonly T[],
  ): Promise<Array<T & Pick<TaskRow, 'seat'>>> {
    return this.options.extensions?.seats?.hydrate(db, tasks) ?? [...tasks];
  }

  private async notifyVacancy(
    op: Operation,
    task: TaskRow,
    fact: string,
  ): Promise<void> {
    const recipients = this.options.extensions?.seatResolver?.vacancyRecipients;
    const userIds = recipients ? recipients(task) : [];
    if (userIds) await this.notice(op, 'unassigned', userIds, fact, task);
  }

  /** Plans a notice; the key names the fact, so a retried send is deduplicated by the notification service. */
  protected async notice(
    op: Operation,
    type: ApprovalNoticeType,
    userIds: readonly string[],
    fact: string,
    task?: Pick<TaskRow, 'id' | 'nodeKey' | 'seat'>,
    extension?: NoticeExtension,
  ): Promise<void> {
    const nodeKey = task?.nodeKey ?? (extension ? op.run.currentNodeKey : null);
    const resolve = this.options.extensions?.noticeResolver;
    const rule = resolve
      ? resolve(
          op.model.notifications ?? {},
          extension?.event ?? type,
          nodeKey
            ? op.model.places.get(nodeKey)?.node.notifications
            : undefined,
          type,
        )
      : defaultNoticeRule(type);
    if (!op.notify || (type !== 'unassigned' && !userIds.length)) return;
    const channels = deliveryChannels(rule, op.notify.channelTypes);
    if (!channels.length) return;
    // A live application template can reference either person, even when the version has no overrides.
    const person = async (id: string | null | undefined) => {
      if (!id) return undefined;
      if (!op.noticePeople.has(id))
        op.noticePeople.set(id, await noticePerson(op.db, id));
      return op.noticePeople.get(id);
    };
    const applicant = await person(op.run.initiatorId);
    const actor = await person(op.action?.actorId);
    const { id, title, localizedTitles, refKey, data } =
      await this.documentOf(op);
    const owner =
      !extension && type === 'todo'
        ? await person(task?.seat?.ownerId)
        : undefined;
    op.notices.push({
      rule,
      ...(extension ? { extension, direct: true } : {}),
      type,
      ...this.options.extensions?.seatNotice?.(
        type,
        owner?.nickname ?? owner?.id,
      ),
      channelTypes: channels,
      key: `approvalFlows:${String(op.run.id)}:${extension?.event ?? type}:${fact}`,
      userIds,
      applicant,
      actor,
      model: op.model,
      document: {
        id,
        title,
        ...(localizedTitles ? { localizedTitles } : {}),
        refKey,
        data,
      },
      status: extension ? op.run.status : isNodeEvent(type) ? 'running' : type,
      action: op.action ?? {
        type: 'auto_approve',
        comment: null,
        actorId: null,
      },
      nodeKey,
      taskId: task ? String(task.id) : null,
    });
  }

  /** The document `documentId`, or `DOCUMENT_NOT_FOUND`. */
  public async documentRow(
    db: DatabaseConnection,
    documentId: string,
  ): Promise<DocumentRow> {
    const document = /^\d+$/.test(documentId)
      ? await db
          .repository<DocumentFields>(COLLECTIONS.documents)
          .findOne({ filter: { id: documentId } })
      : undefined;
    if (!document)
      fail('DOCUMENT_NOT_FOUND', 'There is no such document.', { documentId });
    return document as DocumentRow;
  }

  /** The document of the operation's run. */
  private async documentOf(op: Operation): Promise<DocumentRow> {
    op.document ??= await this.documentRow(op.db, String(op.run.documentId));
    return op.document;
  }

  private async user(
    db: DatabaseConnection,
    userId: string,
  ): Promise<Record<string, unknown> | undefined> {
    return db
      .repository<Record<string, unknown>>(USER_COLLECTION)
      .findOne({ filter: { id: userId } });
  }

  protected async run(db: DatabaseConnection, runId: string): Promise<RunRow> {
    const run = await db
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: runId } });
    if (!run) fail('DOCUMENT_NOT_FOUND', `There is no run ${runId}.`);
    return run;
  }

  protected async task(
    db: DatabaseConnection,
    taskId: string,
  ): Promise<TaskRow> {
    const task = await db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findOne({ filter: { id: taskId } });
    if (!task)
      fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    const [hydrated] = await this.hydrateTasks(db, [task]);
    return hydrated;
  }

  private async nodeRun(db: DatabaseConnection, id: Id): Promise<NodeRunRow> {
    const row = await db
      .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
      .findOne({ filter: { id } });
    if (!row) throw new Error(`There is no node run ${String(id)}.`);
    return row;
  }

  protected async tasks(
    db: DatabaseConnection,
    filter: RepositoryFilter<TaskRow>,
  ): Promise<TaskRow[]> {
    const rows = await db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findMany({ filter });
    return this.hydrateTasks(db, rows);
  }

  protected async nodeTasks(
    db: DatabaseConnection,
    nodeRun: NodeRunRow,
  ): Promise<TaskRow[]> {
    const rows = await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
      filter: { runId: nodeRun.runId, nodeRunId: nodeRun.id },
      sort: (s) => s.field('id').asc(),
    });
    return this.hydrateTasks(db, rows);
  }

  private async createNodeRun(
    op: Operation,
    node: CompiledNode,
    status: 'active' | 'completed',
    outcome: string | null,
  ): Promise<NodeRunRow> {
    const repository = op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns);
    const attempt =
      (await repository.count({
        filter: { runId: op.run.id, nodeKey: node.key },
      })) + 1;
    const values = {
      runId: op.run.id,
      nodeKey: node.key,
      nodeType: node.type,
      attempt,
      status,
      outcome,
      auto: null,
      startedAt: op.now,
      endedAt: status === 'completed' ? op.now : null,
    };
    const { record } = await repository.createOne({ values });
    return { ...values, id: record.id };
  }

  protected async finishNodeRun(
    op: Operation,
    nodeRun: NodeRunRow,
    status: 'completed' | 'cancelled',
    outcome: string | null,
    auto: AutoReason | null = null,
  ): Promise<void> {
    await op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).updateMany({
      filter: { id: nodeRun.id },
      values: { status, outcome, auto, endedAt: op.now },
    });
  }

  protected async createTask(
    op: Operation,
    nodeRun: NodeRunRow,
    nodeKey: string,
    task: {
      readonly kind: TaskKind;
      readonly assigneeId: string | null;
      readonly status: TaskStatus;
      readonly seat?: TaskRow['seat'];
      readonly seq?: number | null;
      readonly parentTaskId?: Id | null;
      readonly completionMode?: 'decision' | 'opinion' | null;
      readonly fromTaskId?: Id | null;
    },
  ): Promise<TaskRow> {
    const dbValues = {
      runId: op.run.id,
      nodeRunId: nodeRun.id,
      approvalKey: op.run.approvalKey,
      nodeKey,
      kind: task.kind,
      assigneeId: task.assigneeId,
      workStartedAt: task.status === 'pending' ? op.now : null,
      status: task.status,
      auto: null,
      seq: task.seq ?? null,
      parentTaskId: task.parentTaskId ?? null,
      completionMode: task.completionMode ?? null,
      fromTaskId: task.fromTaskId ?? null,
      comment: null,
      actedAt: null,
      createdAt: op.now,
      updatedAt: op.now,
    };
    const { record } = await op.db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .createOne({ values: dbValues });
    const created: TaskRow = {
      ...dbValues,
      seat: task.seat,
      id: record.id,
    };
    await this.options.extensions?.seats?.persist(op.db, created, task, op.now);
    const fact = `${String(record.id)}:${op.run.revision}`;
    if (task.kind === 'cc')
      await this.notice(
        op,
        'cc',
        [task.assigneeId ?? ''].filter(Boolean),
        fact,
        created,
      );
    else if (task.status === 'unassigned')
      await this.notifyVacancy(op, created, fact);
    else if (task.status === 'pending' && task.assigneeId)
      await this.notice(op, 'todo', [task.assigneeId], fact, created);
    return created;
  }

  protected async updateTask(
    op: Operation,
    task: TaskRow,
    values: Partial<TaskRow>,
  ): Promise<void> {
    const { seat: _seat, ...dbValues } = values;
    await op.db.repository<TaskRow>(COLLECTIONS.tasks).updateMany({
      filter: { id: task.id },
      values: {
        ...dbValues,
        ...(values.status === 'pending' && task.status !== 'pending'
          ? { workStartedAt: op.now }
          : {}),
        updatedAt: op.now,
      },
    });
    await this.options.extensions?.seats?.persist(op.db, task, values, op.now);
    if (values.status && values.status !== 'pending') {
      const index = op.notices.findIndex(
        (n) =>
          (n.type === 'todo' || n.type === 'unassigned') &&
          n.taskId === String(task.id),
      );
      if (index >= 0) op.notices.splice(index, 1);
    }
    // A seat filled or closed later in the same operation is no longer vacant.
    if (values.status && values.status !== 'unassigned')
      op.vacancyNotices.delete(String(task.id));
    const assignee =
      values.assigneeId === undefined ? task.assigneeId : values.assigneeId;
    if (values.status === 'unassigned' && task.status !== 'unassigned')
      await this.notifyVacancy(
        op,
        { ...task, ...values },
        `${String(task.id)}:${op.run.revision}`,
      );
    if (values.status === 'pending' && task.status !== 'pending' && assignee)
      await this.notice(
        op,
        'todo',
        [assignee],
        `${String(task.id)}:${op.run.revision}`,
        { ...task, ...values },
      );
  }

  protected async closeTask(
    op: Operation,
    task: TaskRow,
    status: TaskStatus,
    comment: string | null,
  ): Promise<void> {
    await this.updateTask(op, task, { status, comment, actedAt: op.now });
  }

  /** Cancels the open tasks of a node run, added signers' included. */
  private async cancelOpen(op: Operation, nodeRun: NodeRunRow): Promise<void> {
    for (const task of await this.nodeTasks(op.db, nodeRun))
      if (isOpen(task))
        await this.updateTask(op, task, { status: 'cancelled' });
  }

  protected async setRun(
    op: Operation,
    values: Partial<RunRow>,
  ): Promise<void> {
    await op.db
      .repository<RunRow>(COLLECTIONS.runs)
      .updateMany({ filter: { id: op.run.id }, values });
    op.run = { ...op.run, ...values };
  }

  protected async event(
    op: Pick<Operation, 'db' | 'run' | 'actor' | 'now'>,
    action: EventAction,
    data: JsonObject,
    task?: TaskRow,
    nodeKey?: string,
    _nodeRun?: NodeRunRow,
    actorId: string | null = op.actor.id,
  ): Promise<EventRow['id']> {
    const events = op.db.repository<EventRow>(COLLECTIONS.events);
    const extra =
      task && this.options.extensions?.seats?.eventData(task, actorId, action);
    const encoded = JSON.stringify(extra ? { ...data, ...extra } : data);
    const large = Buffer.byteLength(encoded) > 4000;
    const { record } = await events.createOne({
      values: {
        runId: op.run.id,
        nodeKey: nodeKey ?? task?.nodeKey ?? null,
        taskId: task?.id ?? null,
        actorId,
        automated: actorId !== null && op.actor.viaAgent === true,
        action,
        data: large ? '{}' : encoded,
        at: op.now,
      },
    });
    if (large)
      await events.updateMany({
        filter: { id: record.id },
        values: { data: encoded },
      });
    return record.id;
  }
}

export interface ApprovalKernel {
  readonly options: Pick<
    EngineOptions,
    'people' | 'extensions' | 'definitions' | 'database' | 'notifier'
  >;
  events(
    db: DatabaseConnection,
  ): Pick<import('@nocobase/db').Repository<EventRow>, 'findMany'>;
  nodeRecords(
    db: DatabaseConnection,
  ): Pick<import('@nocobase/db').Repository<NodeRunRow>, 'findMany'>;
  readonly beforeTaskAction: ApprovalEngine['beforeTaskAction'];
  readonly afterAct: ApprovalEngine['afterAct'];
  readonly afterEnter: ApprovalEngine['afterEnter'];
  readonly afterLeave: ApprovalEngine['afterLeave'];
  readonly bump: ApprovalEngine['bump'];
  readonly clock: ApprovalEngine['clock'];
  readonly closeTask: ApprovalEngine['closeTask'];
  readonly confirmAfterRollback: ApprovalEngine['confirmAfterRollback'];
  readonly createTask: ApprovalEngine['createTask'];
  readonly documentTransition: ApprovalEngine['documentTransition'];
  readonly event: ApprovalEngine['event'];
  readonly finishNodeRun: ApprovalEngine['finishNodeRun'];
  readonly notice: ApprovalEngine['notice'];
  readonly onDocument: ApprovalEngine['onDocument'];
  readonly operation: ApprovalEngine['operation'];
  readonly nodeTasks: ApprovalEngine['nodeTasks'];
  readonly person: ApprovalEngine['person'];
  readonly request: ApprovalEngine['request'];
  readonly requireApplicant: ApprovalEngine['requireApplicant'];
  readonly run: ApprovalEngine['run'];
  readonly saveRequest: ApprovalEngine['saveRequest'];
  readonly setRun: ApprovalEngine['setRun'];
  readonly settleNode: ApprovalEngine['settleNode'];
  readonly task: ApprovalEngine['task'];
  readonly tasks: ApprovalEngine['tasks'];
  readonly transaction: ApprovalEngine['transaction'];
  readonly replaceTask: ApprovalEngine['replaceTask'];
  readonly updateTask: ApprovalEngine['updateTask'];
}
export type TaskExecutor = (
  kernel: ApprovalKernel,
  op: Operation,
  task: TaskRow,
  nodeRun: NodeRunRow,
  node: WorkNode,
  input: TaskActionInput,
  comment: string | null,
  precheck: boolean,
  action: TaskAction,
) => Promise<JsonObject | void>;
export type EmptyAssigneePolicy = (
  kernel: ApprovalKernel,
  op: Operation,
  node: WorkNode,
  nodeRun: NodeRunRow,
) => Promise<'wait' | { readonly next: CompiledNode | undefined }>;
export type AutoDecisionProvider = (
  kernel: ApprovalKernel,
  op: Operation,
  node: WorkNode,
  userId: string,
) => Promise<AutoDecision | undefined>;
export type { AssigneeResolver } from './assignees.js';
export interface TaskActionHandler {
  readonly fields?: import('../../shared/schemas/flow.js').DefinitionFields;
  readonly run: TaskExecutor;
  readonly requirePending?: boolean;
  readonly event?: EventAction;
  readonly authorize?: (task: TaskRow, actor: EngineActor) => void;
  readonly receipt?: (taskId: string, actorId: string) => string;
  readonly decision?: (node: WorkNode) => boolean;
  /** Whether a precheck may try the action. */
  readonly precheck?: boolean;
  /** Other names a precheck or a package test step may give the action, each with the input it implies. */
  readonly aliases?: Readonly<Record<string, Partial<TaskActionInput>>>;
  /** The input standing for the people a precheck's `target` or a package test step's `userIds` names. */
  readonly target?: (people: readonly string[]) => Partial<TaskActionInput>;
  /** Fields of the action's own input that a precheck body or a package test step passes on. */
  readonly input?: import('zod').ZodRawShape;
  /** The people the input names besides `userId`: read before the operation, and shown to hooks as `target.users`. */
  readonly people?: (
    input: Omit<TaskActionInput, 'requestId'>,
  ) => readonly string[] | undefined;
  /**
   * The hook `action`s the task action reports, each with the status it closes the task with (`null` for none). They
   * are `when.action` conditions of `beforeAct` and `afterAct` hooks, or of `afterAct` only with `afterActOnly`.
   */
  readonly hookActions?: Readonly<Record<string, TaskStatus | null>>;
  readonly afterActOnly?: boolean;
  /** Representative calls the hook check makes `beforeAct` hooks answer. */
  readonly probes?: (
    node:
      | import('../../shared/definition/types.js').ApproveNode
      | import('../../shared/definition/types.js').HandleNode,
    actor: { readonly id: string },
    other: { readonly id: string },
  ) => readonly import('../code/hook-probe.js').HookProbe[];
}
export interface ActionViews {
  readonly hookFields?: (
    parent: TaskRow | undefined,
    tasks: readonly TaskRow[],
    people: ReadonlyMap<
      string,
      import('../../shared/views.js').ApprovalUserRef
    >,
  ) => object;
  readonly task?: (
    task: TaskRow,
    node: WorkNode,
    canExit: boolean,
  ) => Pick<import('../../shared/views.js').ApprovalTaskView, 'allowed'> & {
    exclusive?: boolean;
    fields?: object;
  };
  readonly seatActions?: (
    tasks: readonly TaskRow[],
    viewerId: string,
    personalSession: boolean,
    exits: ReadonlySet<string>,
  ) => object;
  readonly documentActions?: (
    kernel: ApprovalKernel,
    db: DatabaseConnection,
    tasks: readonly TaskRow[],
    run: RunRow | undefined,
    model: FlowModel | undefined,
    viewer: import('../documents/views.js').Viewer,
    applicant: boolean,
    status: string,
  ) => Promise<object>;
}
export interface SeatOperations {
  /** An independently represented seat can coexist with another for its holder and requires their explicit decision. */
  readonly independent?: (task: TaskRow) => boolean;
  readonly vacancyRecipients?: (task: TaskRow) => readonly string[] | null;
  readonly resolveSeat?: (
    kernel: ApprovalKernel,
    ...args: Parameters<ApprovalEngine['resolveSeat']>
  ) => ReturnType<ApprovalEngine['resolveSeat']>;
  readonly recordSeat?: (
    kernel: ApprovalKernel,
    ...args: Parameters<ApprovalEngine['recordSeat']>
  ) => ReturnType<ApprovalEngine['recordSeat']>;
}
