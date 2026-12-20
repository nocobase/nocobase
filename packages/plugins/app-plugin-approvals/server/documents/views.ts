import type { ApprovalPersonFields } from '../../shared/definition.js';
import { chunked, QUERY_BATCH_SIZE } from '../batches.js';

import { temporalDefault } from '../../shared/definition/field-model.js';
import { fieldViews } from '../../shared/field-display.js';
import type { JsonObject } from '@nocobase/lifecycle';
import {
  compatibleDraft,
  draftFieldLabel,
  relationOptions,
} from './relations.js';
/**
 * The read model of the approval center (`docs/approval/spec/api.md` sections 3–5): what one person may start, the
 * documents and tasks they see, a document's detail with the fields and buttons their identity gives them, the
 * timeline and the expected path. Who may see what follows section 2.3; the fields follow section 2.4.
 */
import type {
  DatabaseConnection,
  DatabaseManager,
  FilterBuilder,
  FilterNode,
} from '@nocobase/db';

export interface ApprovalUiCodeAssetsLike {
  readonly available: boolean;
  page(
    key: string,
    files: ReadonlyMap<string, string>,
    node: string,
  ): Promise<ApprovalPageAssets | null>;
}

import { COLLECTIONS, USER_COLLECTION } from '../../shared/names.js';
import type {
  DocumentFields,
  DocumentRow,
  DocumentState,
} from './lifecycle.js';
import type {
  CompiledApproveNode,
  CompiledHandleNode,
  CompiledNode,
  FlowModel,
} from '../compiler/index.js';
import type { FlowRow } from '../definitions/service.js';
import { ApprovalFlowsError } from '../errors.js';
import {
  documentSummary,
  documentTitle,
  visibleTitle,
  visibleReference,
  modelText,
  type ApprovalEngine,
} from '../engine/engine.js';
import { nodeAfter } from '../engine/flow.js';
import {
  OPEN_TASK_STATUSES,
  PARTICIPANT_EVENTS,
  type EventRow,
  type NodeRunRow,
  type RequestRow,
  type RunRow,
  type TaskRow,
} from '../engine/rows.js';
import {
  allColumns,
  checkWritable,
  fieldAccess,
  visibleValues,
  type VisibleAccess,
} from './fields.js';
import { modelDisplay } from './display.js';
import { modelFields } from '../../shared/definition/model.js';
import { userRefs, type ApprovalUserRef } from './users.js';
import type {
  ApprovalFlowCard,
  ApprovalFieldView,
  ApprovalStartForm,
  ApprovalPageAssets,
  ApprovalPathStepView,
  TaskActionName,
  ApprovalTaskView,
  ApprovalCopy,
  ApprovalNodeView,
  ApprovalDocumentActions,
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalProgress,
  ApprovalTaskListItem,
  ApprovalEventView,
  ApprovalTaskGroup,
  ApprovalTaskGroups,
  TaskListQuery,
  DocumentListQuery,
  CursorPage,
  DocumentPage,
} from '../../shared/views.js';

export type {
  ApprovalFlowCard,
  ApprovalFieldView,
  ApprovalStartForm,
  ApprovalPathStepView,
  TaskActionName,
  ApprovalTaskView,
  ApprovalNodeView,
  ApprovalRunView,
  ApprovalDocumentActions,
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalTaskListItem,
  ApprovalEventView,
  TaskBox,
  TaskListQuery,
  DocumentListQuery,
  CursorPage,
  DocumentPage,
  NumberedPage,
} from '../../shared/views.js';

type Id = string | number;
type Row = Record<string, unknown>;
type ListDocument = Pick<DocumentFields, 'id' | 'refKey'> & { values: Row };
type ListDraft = Pick<
  DocumentFields,
  | 'id'
  | 'refKey'
  | 'approvalKey'
  | 'title'
  | 'localizedTitles'
  | 'applicantId'
  | 'status'
  | 'runId'
>;

const LIST_RUN_FIELDS = [
  'id',
  'approvalKey',
  'versionId',
  'documentId',
  'latest',
  'initiatorId',
  'status',
  'currentNodeKey',
  'title',
  'localizedTitles',
  'startedAt',
  'endedAt',
] as const;
type ListRun = Pick<RunRow, (typeof LIST_RUN_FIELDS)[number]>;

/** Who is looking, with the business actions the route found they hold. */
export interface Viewer {
  readonly authorization?:
    | import('@nocobase/app-plugin-authorization').AuthorizationContext
    | undefined;
  readonly id: string;
  /** `approvalFlows.documents/view`. */
  readonly canView?: boolean;
  /** `approvalFlows.documents/manage`. */
  readonly canManage?: boolean;
  /** Whether the caller signed in themselves; read only for a running document's personal actions. */
  readonly personalSession?: () => Promise<boolean>;
  readonly locale?: string;
  readonly timeZone?: string | undefined;
}

const ACTED: readonly string[] = [
  'approved',
  'rejected',
  'returned',
  'done',
  'transferred',
];

/** Choose the applicant grant before unioning independent task and administrator grants (api.md 2.4). */
function applicantColumns(model: FlowModel, status: DocumentState): string[] {
  if (status === 'returned') return ['resubmit'];
  if (status === 'draft') return ['start'];
  const columns = ['start'];
  for (const place of model.places.values())
    if (place.node.type === 'cc') columns.push(place.node.key);
  return columns;
}

/** A run in flight: someone still has to act on it. */
const LIVE_RUN_STATUSES: ReadonlySet<string> = new Set(['running', 'returned']);
const LIVE_RUN_STATUS_LIST: readonly string[] = ['running', 'returned'];
const MAX_BIGINT = 9223372036854775807n;

type UserDisplayField = 'nickname' | 'name' | 'username';

type InitiatorSearch =
  | { readonly mode: 'none' }
  | { readonly mode: 'ids'; readonly ids: readonly string[] }
  | { readonly mode: 'subquery'; readonly fields: readonly UserDisplayField[] };

interface RunQueryScope {
  readonly viewerId: string;
  readonly mine: boolean;
  readonly approvalKey?: string;
  readonly versionNo?: number;
  readonly versionIds?: readonly Id[];
  readonly versionSubquery: boolean;
  readonly hiddenTitles: readonly Id[];
  readonly trimmedQ: string;
  readonly documentIdSearch?: string;
  readonly initiatorSearch: InitiatorSearch;
}

function parseDocumentIdSearch(value: string): string | undefined {
  if (!/^\d{1,19}$/.test(value)) return undefined;
  try {
    const parsed = BigInt(value);
    return parsed > 0n && parsed <= MAX_BIGINT ? value : undefined;
  } catch {
    return undefined;
  }
}

function bigIntParam(id: Id): number | string {
  if (typeof id === 'number') return id;
  const numeric = Number(id);
  return Number.isSafeInteger(numeric) && String(numeric) === id ? numeric : id;
}

const iso = (value: Date | string | null | undefined): string | null =>
  value === null || value === undefined ? null : new Date(value).toISOString();

const idOf = (value: Id | null | undefined): string | undefined =>
  value === null || value === undefined ? undefined : String(value);

function fail(
  code: ConstructorParameters<typeof ApprovalFlowsError>[0],
  message: string,
  details: Record<string, unknown> = {},
): never {
  throw new ApprovalFlowsError(code, message, details);
}

function encodeToken(id: string): string {
  return Buffer.from(JSON.stringify({ id }), 'utf8').toString('base64url');
}

function decodeToken(token: string | undefined): string | undefined {
  if (!token) return undefined;
  try {
    const value = JSON.parse(
      Buffer.from(token, 'base64url').toString('utf8'),
    ) as { id?: unknown };
    if (typeof value.id === 'string' && /^\d+$/.test(value.id)) return value.id;
  } catch {
    // Reported below.
  }
  fail('INVALID_ARGUMENT', 'The page token is not valid.', {
    fieldViolations: [{ field: 'pageToken', description: 'Not a page token.' }],
  });
}

export interface ApprovalViewsOptions {
  readonly defaultLocale?: string;
  readonly database: DatabaseManager;
  readonly engine: ApprovalEngine;
  readonly definitions: {
    models(ids: readonly Id[]): Promise<Map<string, FlowModel>>;
    hiddenTitleVersions(key?: string): Promise<Id[]>;
    model(versionId: Id, connection?: DatabaseConnection): Promise<FlowModel>;
    versionFor(key: string, initiator?: string): Promise<FlowModel | undefined>;
    flow(key: string): Promise<FlowRow | undefined>;
  };
  /** The versions' interface code; without it every node uses the default form. */
  readonly uiCode?: ApprovalUiCodeAssetsLike;
  /** The roles (permission set keys) each person holds besides the built-in member set. */
  readonly rolesOf?: (
    ids: readonly string[],
  ) => Promise<ReadonlyMap<string, readonly string[]>>;
  readonly extensions?: import('../spi.js').ApprovalExtensionRegistry;
}

/** A person found by a people lookup. */
export interface ApprovalPerson extends ApprovalUserRef, ApprovalPersonFields {
  readonly username?: string;
  readonly email?: string;
  readonly roles?: readonly string[];
  readonly ambiguous?: true;
  readonly disabled?: true;
}

/** `wang.wei@example.com` becomes `w***@example.com`: enough to tell two people apart, not to write to them. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

/** What one person is to one document. */
interface Identity {
  readonly applicant: boolean;
  readonly tasks: readonly TaskRow[];
  readonly admin: boolean;
}

export class ApprovalViews {
  public constructor(private readonly options: ApprovalViewsOptions) {}

  /** The statuses of a task its assignee handled, with those an extension's actions close a task with. */
  private acted(): readonly string[] {
    return [
      ...ACTED,
      ...[...(this.options.extensions?.taskActions.values() ?? [])].flatMap(
        ({ hookActions }) =>
          Object.values(hookActions ?? {}).filter(
            (status): status is string => !!status,
          ),
      ),
    ];
  }

  private draftTitle(
    document: Pick<DocumentFields, 'id' | 'title' | 'localizedTitles'>,
    model: FlowModel,
    draft: ReturnType<typeof compatibleDraft>,
    applicant: ApprovalUserRef | undefined,
    locale?: string,
  ): string {
    const access = fieldAccess(model, [], 'start');
    const fallback = this.options.defaultLocale ?? 'en-US';
    const templates = model.approval.localizedTitles;
    const language = [locale, fallback].find(
      (lang) => lang && Object.hasOwn(templates ?? {}, lang),
    );
    if (
      model.unsafeReferences.has(
        language ? 'localizedTitles/' + language : 'title',
      )
    )
      return `${modelText(model, model.approval.name, locale)} #${String(document.id)}`;
    return documentTitle(
      model,
      visibleValues(draft.values, access),
      { ...applicant },
      String(document.id),
      language ? templates?.[language] : model.approval.title,
      language ?? fallback,
    );
  }

  private db(): DatabaseConnection {
    return this.options.database.connection();
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Starting (section 3).

  /** The approvals `viewer` may start now. */
  public async startable(viewer: Viewer): Promise<ApprovalFlowCard[]> {
    const db = this.db();
    const flows = await db.repository<FlowRow>(COLLECTIONS.flows).findMany({
      sort: (s) => s.field('key').asc(),
    });
    const enabled = new Set(
      (
        await db
          .repository<{ key: string; enabled: boolean }>(COLLECTIONS.settings)
          .findMany({ filter: { enabled: true } })
      ).map((row) => row.key),
    );
    const cards: ApprovalFlowCard[] = [];
    for (const flow of flows) {
      if (flow.currentVersionId === null || !enabled.has(flow.key)) continue;
      const model = await this.options.definitions.versionFor(flow.key);
      if (!model || !(await this.options.engine.isInitiator(model, viewer.id)))
        continue;
      cards.push(this.card(model, viewer.locale));
    }
    return cards;
  }

  private card(model: FlowModel, locale?: string): ApprovalFlowCard {
    const { approval } = model;
    return {
      key: model.key,
      name: modelText(model, approval.name, locale),
      icon: approval.icon ?? 'file-check',
      category: approval.category
        ? modelText(model, approval.category, locale)
        : '',
      ...(approval.description
        ? { description: modelText(model, approval.description, locale) }
        : {}),
    };
  }

  public async startForm(
    key: string,
    viewer: Viewer,
    requestId?: string,
  ): Promise<ApprovalStartForm> {
    const model = await this.options.engine.startable(key, viewer.id);
    const description = model.approval.description
      ? modelText(model, model.approval.description, viewer.locale)
      : undefined;
    const formFields = fieldViews(
      fieldAccess(model, [], 'start'),
      modelFields(model.documentModel),
      modelDisplay(model, viewer.locale),
      model.approval.startFormOrder,
    );
    const usesActor = (field: ApprovalFieldView) =>
      (field.permission === 'edit' || field.permission === 'req') &&
      field.relation?.kind === 'person' &&
      model.documentModel.properties[field.name]?.source?.defaultValue ===
        '{{actor.id}}';
    const actor = formFields.some(usesActor)
      ? (await userRefs(this.db(), [viewer.id])).get(viewer.id)
      : undefined;
    const receipt = requestId
      ? await this.db()
          .repository<RequestRow>(COLLECTIONS.requests)
          .findOne({
            filter: {
              runId: '0',
              requestId,
              operation: `start:${key}:${viewer.id}`,
            },
          })
      : undefined;
    const createdDocumentId =
      receipt?.operation === `start:${key}:${viewer.id}` &&
      receipt.requestId === requestId
        ? receipt?.response.documentId
        : undefined;
    const defaultTime = new Date();
    return {
      key,
      viewerId: viewer.id,
      ...(typeof createdDocumentId === 'string' ? { createdDocumentId } : {}),
      versionId: model.versionId,
      revision: model.revision,
      versionNo: await this.versionNo(model.versionId),
      name: modelText(model, model.approval.name, viewer.locale),
      icon: model.approval.icon ?? 'file-check',
      ...(description ? { description } : {}),
      fields: formFields.map((field) => {
        if (actor && usesActor(field))
          return {
            ...field,
            defaultValue: field.relation?.multiple ? [actor] : actor,
          };
        const source = model.documentModel.properties[field.name]?.source;
        const defaultValue =
          source && !source.readOnly
            ? temporalDefault(source, defaultTime, viewer.timeZone)
            : undefined;
        if (defaultValue !== undefined) return { ...field, defaultValue };
        if (field.permission === 'read') {
          const { defaultValue: _default, ...withoutDefault } = field;
          return withoutDefault;
        }
        return field;
      }),
      draftAllowed: model.start.draft,
      ...(await this.formPage(model, 'start', viewer.locale)),
    };
  }

  public async hasStartablePeopleField(
    key: string,
    viewer: Viewer,
  ): Promise<boolean> {
    const model = await this.options.engine
      .startable(key, viewer.id)
      .catch((error: unknown) => {
        if (
          error instanceof ApprovalFlowsError &&
          (error.code === 'NOT_INITIATOR' || error.code === 'APPROVAL_DISABLED')
        )
          return undefined;
        throw error;
      });
    if (!model) return false;
    const people = (
      field: import('../../shared/definition/field-model.js').DocumentField,
    ): boolean =>
      field.target === 'users' || (field.fields?.some(people) ?? false);
    return Object.values(model.documentModel.properties).some(
      ({ source }) =>
        source &&
        !source.readOnly &&
        ['edit', 'req'].includes(model.access('start', source.name) ?? '') &&
        people(source),
    );
  }

  public async relationOptions(
    key: string,
    viewer: Viewer,
    field: string,
    documentId?: string,
    targetKey?: string,
    bindings?: Readonly<Record<string, unknown>>,
    all?: boolean,
    q?: string,
  ): Promise<import('@nocobase/lifecycle').JsonObject[]> {
    const top = field.split('.')[0];
    let model: FlowModel | undefined;
    if (documentId) {
      const document = await this.document(documentId, viewer);
      if (
        document.approvalKey !== key ||
        !document.fields.some(
          ({ name, permission }) =>
            name === top && (permission === 'req' || permission === 'edit'),
        )
      )
        fail('FIELD_NOT_WRITABLE', 'The relation is not writable here.');
      model = document.version
        ? await this.options.definitions.model(document.version.id)
        : await this.options.definitions.versionFor(key);
    } else {
      model = await this.options.engine.startable(key, viewer.id);
      checkWritable(model, 'start', { [top]: null });
    }
    if (!model)
      fail('APPROVAL_DISABLED', 'The approval has no current version.');
    if (model.documentModel.properties[top]?.readOnly)
      fail('FIELD_NOT_WRITABLE', 'The relation is not writable here.');
    return relationOptions(
      this.db(),
      model,
      viewer.authorization,
      field,
      targetKey,
      bindings,
      all,
      q,
    );
  }

  /** The path a document with `values` would take if `viewer` submitted it now. */
  public async previewPath(
    key: string,
    viewer: Viewer,
    values: Readonly<Record<string, unknown>>,
    expected?: {
      versionId?: string | undefined;
      revision?: number | undefined;
    },
  ): Promise<ApprovalPathStepView[]> {
    const model = await this.options.engine.startable(key, viewer.id);
    if (
      (expected?.versionId !== undefined &&
        expected.versionId !== model.versionId) ||
      (expected?.revision !== undefined && expected.revision !== model.revision)
    )
      fail('DOCUMENT_CHANGED', 'Refresh the form to preview this version.');
    const steps = await this.options.engine.previewPath(
      model,
      values,
      viewer.id,
    );
    const refs = await userRefs(
      this.db(),
      steps.flatMap((step) => step.assignees),
    );
    return steps.map((step) => ({
      ...step,
      // The engine names a step in the first locale it finds; the launch page shows it in the viewer's.
      name: this.nodeName(model, step.nodeKey, viewer.locale),
      assignees: step.assignees.map((id) => refs.get(id)!),
    }));
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Documents (section 4).

  /** The detail of one document as `viewer` may see it. */
  public async document(
    documentId: string,
    viewer: Viewer,
  ): Promise<ApprovalDocument> {
    const db = this.db();
    // Read revision before the materialized values so the response never pairs older values with a newer revision.
    const runs = await this.runsOf(db, documentId);
    const document = await this.visibleDocument(db, documentId, viewer);
    const identity = await this.identity(document, runs, viewer, db);
    const stored = JSON.parse(document.data) as JsonObject;
    const run = runs.find((row) => row.latest);
    if (idOf(document.runId) !== idOf(run?.id))
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
    const model = run
      ? await this.options.definitions.model(run.versionId)
      : await this.options.definitions.versionFor(document.approvalKey);
    const { status, applicantId } = document;
    const draft =
      status === 'draft' && model ? compatibleDraft(model, stored) : undefined;
    const record = draft?.values ?? stored;
    const people = new Set<string>([applicantId]);

    let nodes: ApprovalNodeView[] = [];
    let runTasks: TaskRow[] = [];
    if (run && model) {
      runTasks = await this.tasksOf(db, [run.id]);
      for (const task of runTasks) {
        if (task.assigneeId) people.add(task.assigneeId);
        if (task.seat) people.add(task.seat.ownerId);
      }
    }
    const nodeRuns =
      run && model
        ? await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
            filter: { runId: run.id },
            sort: (s) => s.field('id').asc(),
          })
        : [];
    // The nodes after the current one; none when it is the last (previewPath without a node starts from the first).
    const next =
      run && model && run.status === 'running' && run.currentNodeKey
        ? nodeAfter(model, run.currentNodeKey)
        : undefined;
    const todo =
      run && model && next
        ? await this.options.engine.previewPath(
            model,
            record,
            run.initiatorId,
            next,
            nodeRuns,
          )
        : [];
    todo.forEach((step) => step.assignees.forEach((id) => people.add(id)));
    const refs = await userRefs(db, people);

    const myOpen = run
      ? runTasks.filter(
          (task) =>
            task.assigneeId === viewer.id &&
            (task.status === 'pending' || task.status === 'waiting'),
        )
      : [];
    const personalSession =
      run?.status === 'running' &&
      !!this.options.extensions?.seatResolver &&
      (await viewer.personalSession?.()) === true;
    const exits = personalSession
      ? ((await this.options.extensions?.seatResolver?.exits?.(
          db,
          runTasks,
          viewer.id,
        )) ?? new Set<string>())
      : new Set<string>();
    const myCopies: ApprovalCopy[] = [];
    const sequences = new Map(runs.map((row) => [String(row.id), row.seq]));
    for (const task of identity.tasks) {
      const seq = sequences.get(String(task.runId));
      if (seq === undefined) continue;
      const copy = this.copyView(model, task, seq, viewer.locale);
      if (copy) myCopies.push(copy);
    }
    const myTasks: ApprovalTaskView[] = [];
    if (run && model)
      for (const task of myOpen)
        myTasks.push(
          await this.myTask(
            db,
            run,
            model,
            task,
            refs,
            viewer.locale,
            exits.has(String(task.id)),
          ),
        );

    if (run && model) {
      nodes = nodeRuns.map((nodeRun) => {
        const tasks = runTasks.filter(
          (task) => String(task.nodeRunId) === String(nodeRun.id),
        );
        return {
          ...this.options.engine.completion(
            model.places.get(nodeRun.nodeKey)?.node,
            tasks,
          ),
          key: nodeRun.nodeKey,
          name: this.nodeName(model, nodeRun.nodeKey, viewer.locale),
          type: nodeRun.nodeType,
          status:
            nodeRun.status === 'active'
              ? 'active'
              : nodeRun.status === 'completed'
                ? 'done'
                : // Cancelled: the run ended while this step was in progress; it was not skipped.
                  'stopped',
          tasks: tasks.map((task) =>
            this.taskView(model, task, refs, viewer.locale),
          ),
        };
      });
      nodes.push(
        ...todo.map((step) => ({
          key: step.nodeKey,
          ...(step.policy ? { policy: step.policy } : {}),
          ...(step.verdict ? { verdict: step.verdict } : {}),
          // The engine names a step in the default locale; the page shows it in the viewer's.
          name: this.nodeName(model, step.nodeKey, viewer.locale),
          type: step.type,
          status: 'todo' as const,
          ...(step.deferred ? { deferred: true } : {}),
          tasks: [],
          assignees: step.assignees.map((id) => refs.get(id)!),
        })),
      );
    }

    const access = model
      ? this.access(model, status, identity, myOpen)
      : new Map<string, VisibleAccess>();
    const baseActions = await this.actions(
      runTasks,
      db,
      status,
      run,
      model,
      identity,
      viewer,
    );
    const version = run
      ? { id: String(run.versionId), no: await this.versionNo(run.versionId) }
      : null;
    return {
      id: documentId,
      refKey: model ? visibleReference(model, document.refKey, record) : null,
      ...(document.writeBackResults?.length
        ? {
            writeBackResults: document.writeBackResults.filter(({ path }) =>
              access.has(path.split('.')[1]),
            ),
          }
        : {}),
      approvalKey: document.approvalKey,
      name: model ? modelText(model, model.approval.name, viewer.locale) : '',
      icon: model?.approval.icon ?? 'file-check',
      status,
      title:
        draft && model
          ? this.draftTitle(
              document,
              model,
              draft,
              refs.get(applicantId),
              viewer.locale,
            )
          : model
            ? visibleTitle(
                model,
                document,
                document.id,
                viewer.locale,
                this.options.defaultLocale ?? 'en-US',
              )
            : `${document.approvalKey} #${documentId}`,
      ...(model && draft?.dropped.length && identity.applicant
        ? {
            draftLoss: {
              labels: draft.dropped.map((name) =>
                draftFieldLabel(model, stored, name, viewer.locale),
              ),
              fields: draft.dropped.filter((name) => access.has(name)),
              concealed: draft.dropped.some((name) => !access.has(name)),
            },
          }
        : {}),
      summary: model
        ? Object.fromEntries(
            Object.entries(documentSummary(model, record)).filter(([field]) =>
              access.has(field),
            ),
          )
        : {},
      initiator: refs.get(applicantId) ?? null,
      version,
      run: run
        ? {
            id: String(run.id),
            seq: run.seq,
            revision: run.revision,
            status: run.status,
            currentNodeKey: run.currentNodeKey,
            startedAt: iso(run.startedAt)!,
            endedAt: iso(run.endedAt),
            nodes,
          }
        : null,
      values: visibleValues(record, access),
      initialValues: run
        ? visibleValues(JSON.parse(run.initialData) as Row, access)
        : null,
      fields: fieldViews(
        access,
        modelFields(model?.documentModel),
        modelDisplay(model, viewer.locale),
        identity.applicant && (status === 'draft' || status === 'returned')
          ? model?.approval.startFormOrder
          : undefined,
      ),
      myTasks,
      myCopies,
      actions: {
        ...baseActions,
        ...(this.options.extensions?.actionViews.seatActions?.(
          runTasks,
          viewer.id,
          personalSession,
          exits,
        ) ?? {}),
      },
      ...(model
        ? await this.formPage(
            model,
            this.pageNode(status, identity, myOpen, runTasks, viewer),
            viewer.locale,
          )
        : { ui: null }),
    };
  }

  /**
   * The document `documentId`. Identity comes before existence: only an administrator learns that a document does not
   * exist; anyone else is told they take no part in it.
   */
  public async requireVisibleDocument(
    documentId: string,
    viewer: Viewer,
  ): Promise<DocumentRow> {
    const db = this.db();
    const document = await this.visibleDocument(db, documentId, viewer);
    await this.identity(
      document,
      await this.runsOf(db, documentId),
      viewer,
      db,
    );
    return document;
  }

  private async visibleDocument(
    db: DatabaseConnection,
    documentId: string,
    viewer: Viewer,
  ): Promise<DocumentRow> {
    try {
      return await this.options.engine.documentRow(db, documentId);
    } catch (error) {
      if (
        error instanceof ApprovalFlowsError &&
        error.code === 'DOCUMENT_NOT_FOUND' &&
        viewer.canView !== true &&
        viewer.canManage !== true
      )
        fail('NOT_PARTICIPANT', 'You do not take part in this document.');
      throw error;
    }
  }

  private async identity(
    document: DocumentRow,
    runs: readonly RunRow[],
    viewer: Viewer,
    db: DatabaseConnection,
  ): Promise<Identity> {
    const applicant =
      document.applicantId === viewer.id ||
      runs.some((run) => run.initiatorId === viewer.id);
    const tasks = runs.length
      ? await this.tasksOf(
          db,
          runs.map((run) => run.id),
          viewer.id,
          true,
        )
      : [];
    const admin = viewer.canView === true || viewer.canManage === true;
    if (!applicant && tasks.length === 0 && !admin)
      fail('NOT_PARTICIPANT', 'You do not take part in this document.');
    return { applicant, tasks, admin };
  }

  /** The fields `identity` sees, and those it may write now (section 2.4). */
  private access(
    model: FlowModel,
    status: DocumentState,
    identity: Identity,
    myOpen: readonly TaskRow[],
  ): Map<string, VisibleAccess> {
    const read: string[] = [];
    let write: string | undefined;
    const pending = myOpen.find(
      (task) =>
        task.status === 'pending' &&
        (task.kind === 'main' || task.completionMode === 'decision'),
    );
    if (pending && status === 'running') write = pending.nodeKey;
    else if (identity.applicant && status === 'draft') write = 'start';
    else if (identity.applicant && status === 'returned') write = 'resubmit';
    if (identity.applicant) read.push(...applicantColumns(model, status));
    for (const task of identity.tasks)
      if (model.places.has(task.nodeKey)) read.push(task.nodeKey);
    if (identity.admin) read.push(...allColumns(model));
    return fieldAccess(model, read, write);
  }

  private async actions(
    tasks: readonly TaskRow[],
    db: DatabaseConnection,
    status: DocumentState,
    run: RunRow | undefined,
    model: FlowModel | undefined,
    identity: Identity,
    viewer: Viewer,
  ): Promise<ApprovalDocumentActions> {
    const applicant = identity.applicant;
    let withdraw: { allowed: boolean; reason?: string } = { allowed: false };

    if (run && model && status === 'running') {
      if (applicant) {
        const reason = await this.options.engine.withdrawBlocker(
          db,
          run,
          model,
        );
        withdraw = reason ? { allowed: false, reason } : { allowed: true };
      }
    }
    return {
      ...(run && model
        ? {
            extensions: await this.options.engine.availableActions(
              db,
              run,
              model,
              { id: viewer.id, admin: viewer.canManage === true },
              tasks,
            ),
          }
        : {}),
      submit: applicant && status === 'draft',
      resubmit: applicant && status === 'returned',
      edit: applicant && (status === 'draft' || status === 'returned'),
      delete: applicant && status === 'draft',
      cancel: applicant && status === 'returned',
      comment:
        run !== undefined &&
        (applicant ||
          identity.tasks.some((task) => task.assigneeId === viewer.id)),
      withdraw,
      terminate:
        viewer.canManage === true &&
        (status === 'running' || status === 'returned'),
      ...(await this.options.extensions?.actionViews.documentActions?.(
        this.options.engine.kernel,
        db,
        tasks,
        run,
        model,
        viewer,
        applicant,
        status,
      )),
      manage: viewer.canManage === true && status === 'running',
    };
  }

  /** My open task with what I may do on it now. */
  private async myTask(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    task: TaskRow,
    refs: ReadonlyMap<string, ApprovalUserRef>,
    locale?: string,
    canExit = false,
  ): Promise<ApprovalTaskView> {
    const view = this.taskView(model, task, refs, locale);
    const node = model.places.get(task.nodeKey)?.node;
    if (
      task.status !== 'pending' ||
      run.status !== 'running' ||
      !node ||
      (node.type !== 'approve' && node.type !== 'handle')
    )
      return { ...view, allowed: [] };
    const work: CompiledApproveNode | CompiledHandleNode = node;
    const extra = this.options.extensions?.actionViews.task?.(
      task,
      work,
      canExit,
    );
    if (extra?.exclusive) return { ...view, allowed: extra.allowed ?? [] };
    const allowed: TaskActionName[] = [];
    const needsComment: Partial<
      Record<'approve' | 'reject' | 'complete' | 'return', boolean>
    > = { return: true };
    if (work.type === 'approve') {
      allowed.push('approve');
      needsComment.approve = work.actions.approveNeedsComment;
      if (work.actions.reject) {
        allowed.push('reject');
        needsComment.reject = work.actions.rejectNeedsComment;
      }
    } else {
      allowed.push('complete');
      needsComment.complete = work.actions.doneNeedsComment;
    }
    const nodeRun = await db
      .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
      .findOne({ filter: { id: task.nodeRunId } });
    const targets = nodeRun
      ? await this.options.engine.returnTargets(db, run, model, nodeRun, work)
      : [];
    if (targets.length > 0) allowed.push('return');
    allowed.push(...(extra?.allowed ?? []));
    return {
      ...view,
      allowed,
      ...extra?.fields,
      returnTargets: targets.map((target) => ({
        target,
        name:
          target === 'applicant'
            ? 'applicant'
            : this.nodeName(model, target, locale),
      })),
      needsComment,
    };
  }

  private copyView(
    model: FlowModel | undefined,
    task: TaskRow,
    runSeq: number,
    locale?: string,
  ): ApprovalCopy | undefined {
    if (
      task.kind !== 'cc' ||
      (task.status !== 'unread' && task.status !== 'read')
    )
      return undefined;
    return {
      taskId: String(task.id),
      runSeq,
      nodeName: model
        ? this.nodeName(model, task.nodeKey, locale)
        : task.nodeKey,
      createdAt: iso(task.createdAt)!,
      status: task.status as 'read' | 'unread',
    };
  }

  private taskView(
    model: FlowModel | undefined,
    task: TaskRow,
    refs: ReadonlyMap<string, ApprovalUserRef>,
    locale?: string,
  ): ApprovalTaskView {
    const parentTaskId = idOf(task.parentTaskId);
    const fromTaskId = idOf(task.fromTaskId);
    return {
      id: String(task.id),
      kind: task.kind,
      status: task.status,
      ...(task.auto ? { auto: task.auto } : {}),
      nodeKey: task.nodeKey,
      nodeName: model
        ? this.nodeName(model, task.nodeKey, locale)
        : task.nodeKey,
      assignee: task.assigneeId
        ? (refs.get(task.assigneeId) ?? {
            id: task.assigneeId,
            nickname: task.assigneeId,
          })
        : null,
      ...this.options.extensions?.seatResolver?.taskFields?.(
        task,
        task.seat ? refs.get(task.seat.ownerId)! : null,
      ),
      comment: task.comment,
      actedAt: iso(task.actedAt),
      createdAt: iso(task.createdAt)!,
      workStartedAt: iso(
        task.workStartedAt ??
          (task.assigneeId &&
          task.kind !== 'cc' &&
          task.status !== 'waiting' &&
          task.status !== 'cancelled'
            ? task.createdAt
            : null),
      ),
      ...(parentTaskId ? { parentTaskId } : {}),

      ...(fromTaskId ? { fromTaskId } : {}),
    };
  }

  private nodeName(model: FlowModel, key: string, locale?: string): string {
    const node: CompiledNode | undefined = model.places.get(key)?.node;
    if (!node) return key;
    const name = modelText(model, node.name, locale);
    // A branch nobody named only has the key the compiler made up for it; the check warns about it instead.
    return node.type === 'branch' && name === `node.${key}` ? '' : name;
  }

  /** The timeline: every run's events in order. */
  public async events(
    documentId: string,
    viewer: Viewer,
    page: { readonly pageSize: number; readonly pageToken?: string },
  ): Promise<CursorPage<ApprovalEventView>> {
    const db = this.db();
    const document = await this.visibleDocument(db, documentId, viewer);
    const runs = await this.runsOf(db, documentId);
    const identity = await this.identity(document, runs, viewer, db);
    if (runs.length === 0) return { data: [], meta: {} };
    const after = decodeToken(page.pageToken);
    const events = this.options.extensions?.events;
    // Removed extensions may have written manager-only events. Filter before pagination.
    const visible = new Set<string>(PARTICIPANT_EVENTS);
    visible.add('resolve');
    for (const [name, policy] of events ?? []) {
      if (policy.managersOnly) visible.delete(name);
      else visible.add(name);
    }
    const rows = await db.repository<EventRow>(COLLECTIONS.events).findMany({
      filter: (f) =>
        f.and([
          f.or(runs.map((run) => f.number('runId').eq(run.id))),
          ...(viewer.canManage
            ? []
            : [
                f.or(
                  Array.from(visible, (action) =>
                    f.string('action').eq(action),
                  ),
                ),
              ]),
          // A database may still contain external effects after the plugin has been removed.
          ...(this.options.extensions?.events.has('hook_outbox')
            ? []
            : [f.string('action').ne('hook_outbox')]),
          ...(after ? [f.number('id').gt(after)] : []),
        ]),
      sort: (s) => s.field('id').asc(),
      limit: page.pageSize + 1,
    });
    const more = rows.length > page.pageSize;
    const shown = rows.slice(0, page.pageSize);
    const payloads = shown.map((row) => JSON.parse(row.data) as Row);
    const namesPeople = (action: string) =>
      action === 'transfer' || events?.get(action)?.parties;
    const signingActions = new Set([
      'approve',
      'reject',
      'done',
      'return',
      ...[...(events ?? [])].flatMap(([action, spec]) =>
        spec.signature ? [action] : [],
      ),
    ]);
    const signedRuns = [
      ...new Set(
        shown
          .filter(
            (row) =>
              row.taskId != null &&
              row.actorId &&
              signingActions.has(row.action),
          )
          .map((row) => String(row.runId)),
      ),
    ];
    const seats = signedRuns.length
      ? await this.enrichTasks(
          db,
          await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
            filter: (f) =>
              f.or(signedRuns.map((id) => f.number('runId').eq(id))),
            select: (select) => select.fields('id', 'assigneeId', 'fromTaskId'),
          }),
        )
      : [];
    const seatById = new Map(seats.map((task) => [String(task.id), task]));
    const originalByTask = new Map<string, string | null>();
    const originalOf = (taskId: Id | null): string | null => {
      const chain: string[] = [];
      let original: string | null = null;
      let current = taskId === null ? undefined : seatById.get(String(taskId));
      while (current) {
        const key = String(current.id);
        if (originalByTask.has(key)) {
          original = originalByTask.get(key) ?? null;
          break;
        }
        chain.push(key);
        original = current.seat?.ownerId ?? current.assigneeId;
        // Replacements refer to older tasks; a missing predecessor leaves the oldest known assignee.
        const previous = current.fromTaskId;
        if (previous == null || BigInt(previous) >= BigInt(current.id)) break;
        current = seatById.get(String(previous));
      }
      for (const key of chain) originalByTask.set(key, original);
      return original;
    };
    const originals = shown.map((row) =>
      row.actorId && signingActions.has(row.action)
        ? originalOf(row.taskId)
        : null,
    );
    const refs = await userRefs(
      db,
      shown.flatMap((row, index) => {
        const payload = payloads[index];
        const owner = payload['onBehalfOf'];
        return [
          row.actorId,
          originals[index],
          typeof owner === 'string' ? owner : null,
          ...(namesPeople(row.action)
            ? [payload['from'], payload['to']].filter(
                (id): id is string => typeof id === 'string',
              )
            : []),
        ];
      }),
    );
    // Only allowed events in the requested page reach the presenter.
    for (const [action, spec] of events ?? []) {
      if (!spec.present) continue;
      const page = payloads.filter(
        (_, index) => shown[index].action === action,
      );
      if (page.length)
        await spec.present(db, documentId, !!viewer.canManage, page);
    }
    const runById = new Map(runs.map((run) => [String(run.id), run]));
    const models = new Map<string, FlowModel>();
    const accessByVersion = new Map<
      string,
      ReadonlyMap<string, VisibleAccess>
    >();
    const data: ApprovalEventView[] = [];
    for (const [index, row] of shown.entries()) {
      const run = runById.get(String(row.runId))!;
      const versionId = String(run.versionId);
      let model = models.get(versionId);
      if (!model) {
        model = await this.options.definitions.model(run.versionId);
        models.set(versionId, model);
      }
      const eventData = payloads[index];
      delete eventData['templateRef'];
      const changes = eventData['changes'];
      const snapshot = row.action === 'submit' || row.action === 'resubmit';
      const diff =
        changes && typeof changes === 'object' && !Array.isArray(changes);
      if (snapshot || diff || row.action === 'resolve') {
        let access = accessByVersion.get(versionId);
        if (!access) {
          const myOpen = identity.tasks.filter(
            (task) =>
              String(task.runId) === String(document.runId) &&
              task.assigneeId === viewer.id &&
              task.status === 'pending',
          );
          access = this.access(model, document.status, identity, myOpen);
          accessByVersion.set(versionId, access);
        }
        if (row.action === 'resolve') {
          const own = viewer.canManage || viewer.id === document.applicantId;
          const hidden =
            (!own && eventData['subjectId']) ||
            Object.keys(eventData['variables'] ?? {}).some((path) =>
              path.startsWith('values.')
                ? !access.has(path.split('.')[1])
                : !own,
            );
          if (hidden)
            for (const key of Object.keys(eventData))
              if (key !== 'attempt') delete eventData[key];
        }
        if (snapshot)
          eventData['initialValues'] = visibleValues(
            JSON.parse(run.initialData) as Row,
            access,
          );
        if (diff)
          eventData['changes'] = Object.fromEntries(
            Object.entries(changes).filter(([field]) => access.has(field)),
          );
      }
      // The people a seat change names, for the timeline to show them by name.
      if (namesPeople(row.action))
        for (const party of ['from', 'to'] as const) {
          const id = eventData[party];
          if (typeof id === 'string')
            eventData[`${party}User`] = refs.get(id) ?? { id, nickname: id };
        }
      const actor = row.actorId ? (refs.get(row.actorId) ?? null) : null;
      const onBehalfOf =
        typeof eventData['onBehalfOf'] === 'string'
          ? (refs.get(eventData['onBehalfOf']) ?? null)
          : null;
      const signer = signingActions.has(row.action) ? actor : null;
      const originalId = originals[index];
      const originalAssignee = originalId
        ? (refs.get(originalId) ?? null)
        : (onBehalfOf ?? signer);
      data.push({
        id: String(row.id),
        runId: String(row.runId),
        runSeq: run.seq,
        nodeKey: row.nodeKey,
        nodeName: row.nodeKey
          ? this.nodeName(model, row.nodeKey, viewer.locale)
          : null,
        taskId: idOf(row.taskId) ?? null,
        actor,
        onBehalfOf,
        originalAssignee,
        signer,
        viaAgent: row.automated === true,
        action: row.action,
        data: eventData,
        at: iso(row.at)!,
      });
    }
    const last = shown[shown.length - 1];
    return {
      data,
      meta: more && last ? { nextPageToken: encodeToken(String(last.id)) } : {},
    };
  }

  /**
   * Documents: mine (every run I started that is the latest of its document, and my drafts), or every document for
   * an administrator. Newest first by default, by page; the whole list also orders by waiting or ending, and counts
   * the documents of each tab under the same approval, version and search (ui.md 5.15).
   */
  private async referencedDocuments(
    db: DatabaseConnection,
    refKey: string,
    includeDrafts = true,
  ): Promise<readonly (ListDraft & { model: FlowModel })[]> {
    const documents = await db
      .repository<ListDraft & Pick<DocumentFields, 'versionId' | 'data'>>(
        COLLECTIONS.documents,
      )
      .findMany({
        filter: (f) =>
          f.and([
            f.string('refKey').eq(refKey),
            ...(includeDrafts ? [] : [f.string('status').ne('draft')]),
          ]),
        sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
        select: (s) =>
          s.fields(
            'id',
            'refKey',
            'versionId',
            'data',
            'approvalKey',
            'title',
            'localizedTitles',
            'applicantId',
            'status',
            'runId',
          ),
      });
    // External record identifiers can be case-sensitive even on a case-insensitive database.
    const exact = documents.filter((document) => document.refKey === refKey);
    const ids = [
      ...new Set(
        exact.flatMap((d) => (d.versionId === null ? [] : [d.versionId])),
      ),
    ];
    const models = new Map<string, FlowModel>();
    for (const batch of chunked(ids)) {
      for (const [id, model] of await this.options.definitions.models(batch))
        models.set(id, model);
    }
    const drafts = new Map<string, FlowModel | undefined>();
    const result: (ListDraft & { model: FlowModel })[] = [];
    for (const document of exact) {
      if (document.status === 'draft' && !drafts.has(document.approvalKey))
        drafts.set(
          document.approvalKey,
          await this.options.definitions.versionFor(document.approvalKey),
        );
      const model =
        document.status === 'draft'
          ? drafts.get(document.approvalKey)
          : models.get(String(document.versionId));
      if (!model) continue;
      const stored = JSON.parse(document.data) as JsonObject;
      const draft =
        document.status === 'draft'
          ? compatibleDraft(model, stored)
          : undefined;
      if (!visibleReference(model, refKey, draft?.values ?? stored)) continue;
      result.push({
        ...document,
        model,
        title: draft
          ? this.draftTitle(document, model, draft, undefined)
          : visibleTitle(model, document, document.id),
      });
    }
    return result;
  }

  /** The business caller authorizes the external record before asking for this progress view (D21). */
  public async listSummaryByRefKey(
    refKey: string,
  ): Promise<ApprovalProgress[]> {
    const db = this.db();
    const documents = await this.referencedDocuments(db, refKey, false);
    const runs = await this.referencedRuns(db, documents, false);
    const byDocument = new Map(
      runs.map((run) => [String(run.documentId), run]),
    );
    const refs = await userRefs(
      db,
      documents.map((document) => document.applicantId),
    );
    const result: ApprovalProgress[] = [];
    for (const document of documents) {
      const run = byDocument.get(String(document.id));
      const { model } = document;
      result.push({
        id: String(document.id),
        approvalKey: document.approvalKey,
        name: modelText(model, model.approval.name),
        title: document.title,
        status: document.status,
        initiator: refs.get(document.applicantId) ?? null,
        currentNodeKey: run?.currentNodeKey ?? null,
        currentNodeName: run?.currentNodeKey
          ? this.nodeName(model, run.currentNodeKey)
          : null,
        startedAt: iso(run?.startedAt),
        endedAt: iso(run?.endedAt),
      });
    }
    return result;
  }

  private async referencedRuns(
    db: DatabaseConnection,
    documents: readonly ListDraft[],
    history: boolean,
  ): Promise<ListRun[]> {
    const ids = documents
      .filter((document) => document.runId !== null)
      .map((document) => document.id);
    const rows: ListRun[] = [];
    // Keep queries within database expression and parameter limits.
    for (let i = 0; i < ids.length; i += 250) {
      rows.push(
        ...(await db.repository<ListRun>(COLLECTIONS.runs).findMany({
          filter: (f) =>
            f.and([
              f.or(
                ids
                  .slice(i, i + 250)
                  .map((id) => f.number('documentId').eq(id)),
              ),
              ...(history ? [] : [f.boolean('latest').isTrue()]),
            ]),
          select: (s) => s.fields(...LIST_RUN_FIELDS),
        })),
      );
    }
    return rows;
  }

  private async relatedDocuments(
    db: DatabaseConnection,
    viewer: Viewer,
    query: DocumentListQuery & { refKey: string },
  ) {
    const candidates = (
      await this.referencedDocuments(db, query.refKey)
    ).filter(
      (document) =>
        (!query.approvalKey || document.approvalKey === query.approvalKey) &&
        (!query.mine || document.applicantId === viewer.id),
    );
    const participantOnly = !query.mine && !viewer.canView;
    const runs = await this.referencedRuns(db, candidates, participantOnly);
    const columns = new Map<string, Set<string>>();
    if (participantOnly) {
      const docsByRun = new Map(
        runs.map((run) => [String(run.id), String(run.documentId)]),
      );
      for (let i = 0; i < runs.length; i += 250) {
        const tasks = await this.tasksOf(
          db,
          runs.slice(i, i + 250).map((run) => run.id),
          viewer.id,
          true,
        );
        for (const task of tasks) {
          const id = docsByRun.get(String(task.runId))!;
          const visible = columns.get(id) ?? new Set<string>();
          visible.add(task.nodeKey);
          columns.set(id, visible);
        }
      }
    }
    const documents = candidates.filter(
      (row) =>
        !participantOnly ||
        row.applicantId === viewer.id ||
        columns.has(String(row.id)),
    );
    const allowed = new Set(documents.map((row) => String(row.id)));
    return {
      documents,
      runs: runs.filter(
        (run) => run.latest && allowed.has(String(run.documentId)),
      ),
      columns,
    };
  }

  public async documents(
    viewer: Viewer,
    query: DocumentListQuery,
  ): Promise<DocumentPage> {
    const db = this.db();
    if (query.refKey !== undefined)
      return this.documentsByRefKey(db, viewer, {
        ...query,
        refKey: query.refKey,
      });

    const statuses = query.status?.filter(Boolean) ?? [];
    const sort = query.mine ? 'submitted' : (query.sort ?? 'submitted');
    const trimmedQ = query.q?.trim() ?? '';
    const includeDrafts =
      query.mine &&
      query.versionNo === undefined &&
      (statuses.length === 0 || statuses.includes('draft'));
    const runStatuses =
      statuses.length === 0
        ? undefined
        : statuses.filter((status) => status !== 'draft');
    const includeRuns = runStatuses === undefined || runStatuses.length > 0;

    const versionNos = new Map<string, number>();
    let versionIds: Id[] | undefined;
    let versionSubquery = false;
    if (query.versionNo !== undefined) {
      const matchedVersions = await db
        .repository<{ id: Id; no: number }>(COLLECTIONS.versions)
        .findMany({
          filter: (f) =>
            f.and([
              f.number('no').eq(query.versionNo!),
              ...(query.approvalKey
                ? [f.string('key').eq(query.approvalKey)]
                : []),
            ]),
          select: (s) => s.fields('id', 'no'),
          limit: QUERY_BATCH_SIZE + 1,
        });
      if (matchedVersions.length === 0) return this.emptyDocumentPage(query);
      if (matchedVersions.length > QUERY_BATCH_SIZE) {
        versionSubquery = true;
      } else {
        versionIds = matchedVersions.map((row) => row.id);
        for (const row of matchedVersions)
          versionNos.set(String(row.id), row.no);
      }
    }

    const drafts: { document: ListDraft; model: FlowModel }[] = [];
    if (includeDrafts) {
      const draftRows = await db
        .repository<ListDraft>(COLLECTIONS.documents)
        .findMany({
          filter: (f) =>
            f.and([
              f.string('applicantId').eq(viewer.id),
              f.string('status').eq('draft'),
              ...(query.approvalKey
                ? [f.string('approvalKey').eq(query.approvalKey)]
                : []),
              ...(trimmedQ
                ? [
                    f
                      .string('title')
                      .includes(trimmedQ, { mode: 'insensitive' }),
                  ]
                : []),
            ]),
          sort: (s) => s.field('id').asc(),
          select: (s) =>
            s.fields(
              'id',
              'refKey',
              'approvalKey',
              'title',
              'localizedTitles',
              'applicantId',
              'status',
              'runId',
            ),
        });
      const draftModels = new Map<string, FlowModel | undefined>();
      const searchDrafts = trimmedQ
        ? await this.listDocuments(
            db,
            draftRows.map((row) => row.id),
          )
        : undefined;
      const applicants = trimmedQ ? await userRefs(db, [viewer.id]) : undefined;
      for (const document of draftRows) {
        if (!draftModels.has(document.approvalKey)) {
          draftModels.set(
            document.approvalKey,
            await this.options.definitions.versionFor(document.approvalKey),
          );
        }
        const model = draftModels.get(document.approvalKey);
        if (!model) continue;
        if (query.q) {
          const stored = searchDrafts?.get(String(document.id))?.values;
          if (
            !stored ||
            !this.draftTitle(
              document,
              model,
              compatibleDraft(model, stored as JsonObject),
              applicants?.get(viewer.id),
              viewer.locale,
            ).includes(query.q)
          )
            continue;
        }
        drafts.push({ document, model });
      }
    }

    const initiatorSearch: InitiatorSearch =
      !query.mine && trimmedQ
        ? await this.searchUsersByDisplayName(db, trimmedQ)
        : { mode: 'none' };
    const scope: RunQueryScope = {
      viewerId: viewer.id,
      mine: query.mine,
      ...(query.approvalKey ? { approvalKey: query.approvalKey } : {}),
      ...(query.versionNo !== undefined ? { versionNo: query.versionNo } : {}),
      ...(versionIds ? { versionIds } : {}),
      versionSubquery,
      hiddenTitles:
        trimmedQ && includeRuns
          ? await this.options.definitions.hiddenTitleVersions(
              query.approvalKey,
            )
          : [],
      trimmedQ,
      ...(trimmedQ
        ? { documentIdSearch: parseDocumentIdSearch(trimmedQ) }
        : {}),
      initiatorSearch,
    };

    const counts = { running: 0, returned: 0, finished: 0, all: 0 };
    let runTotal = 0;
    let liveTotal = 0;
    if (!query.mine) {
      const statusCounts = await this.countRunsByStatus(db, scope);
      for (const row of statusCounts) {
        counts.all += row.count;
        if (LIVE_RUN_STATUSES.has(row.status)) counts.running += row.count;
        else counts.finished += row.count;
        if (row.status === 'returned') counts.returned += row.count;
        if (includeRuns && (!runStatuses || runStatuses.includes(row.status))) {
          runTotal += row.count;
          if (LIVE_RUN_STATUSES.has(row.status)) liveTotal += row.count;
        }
      }
    } else if (includeRuns) {
      runTotal = await this.countRuns(db, scope, runStatuses);
    }

    const total = drafts.length + runTotal;
    const start = (query.page - 1) * query.pageSize;
    const pageDrafts = drafts.slice(start, start + query.pageSize);
    const remaining = query.pageSize - pageDrafts.length;
    const runOffset = Math.max(0, start - drafts.length);

    let pageRuns: ListRun[] = [];
    let waiting: Map<string, Date | string> | undefined;
    if (remaining > 0 && runOffset < runTotal && includeRuns) {
      if (sort === 'submitted') {
        pageRuns = await this.findRunPage(
          db,
          scope,
          runStatuses,
          'submitted',
          runOffset,
          remaining,
        );
      } else if (sort === 'ended') {
        pageRuns = await this.findEndedRunPage(
          db,
          scope,
          runStatuses,
          runOffset,
          remaining,
          runTotal,
        );
      } else {
        const result = await this.findWaitingRunPage(
          db,
          scope,
          runStatuses,
          runOffset,
          remaining,
          liveTotal,
          runTotal,
        );
        pageRuns = result.runs;
        waiting = result.waiting;
      }
    }

    if (!query.mine && waiting === undefined)
      waiting = await this.waitingSince(pageRuns);

    const page: (
      { run: ListRun } | { draft: { document: ListDraft; model: FlowModel } }
    )[] = [
      ...pageDrafts.map((draft) => ({ draft })),
      ...pageRuns.map((run) => ({ run })),
    ];
    const data = await this.buildDocumentSummaries(
      db,
      viewer,
      query,
      page,
      pageRuns,
      versionNos,
      waiting,
      undefined,
    );
    return {
      data,
      meta: {
        total,
        page: query.page,
        pageSize: query.pageSize,
        ...(query.mine ? {} : { counts }),
      },
    };
  }

  private emptyDocumentPage(query: DocumentListQuery): DocumentPage {
    return {
      data: [],
      meta: {
        total: 0,
        page: query.page,
        pageSize: query.pageSize,
        ...(query.mine
          ? {}
          : { counts: { running: 0, returned: 0, finished: 0, all: 0 } }),
      },
    };
  }

  /** Preserves participant-filtered refKey lookups (small per-reference set). */
  private async documentsByRefKey(
    db: DatabaseConnection,
    viewer: Viewer,
    query: DocumentListQuery & { refKey: string },
  ): Promise<DocumentPage> {
    const statuses = query.status?.filter(Boolean) ?? [];
    const sort = query.mine ? 'submitted' : (query.sort ?? 'submitted');
    const related = await this.relatedDocuments(db, viewer, query);
    const runs = related.runs;
    const titles = new Map(
      related.documents.map((d) => [String(d.id), d.title]),
    );
    const people = new Set<string>(runs.map((run) => run.initiatorId));
    const drafts: { document: ListDraft; model: FlowModel }[] = [];
    if (statuses.length === 0 || statuses.includes('draft')) {
      const rows = related.documents.filter(
        (document) => document.status === 'draft',
      );
      for (const document of rows) {
        const { model } = document;
        if (query.q && !document.title.includes(query.q)) continue;
        drafts.push({ document, model });
      }
    }
    const refs = await userRefs(db, [
      ...people,
      ...drafts.map(({ document }) => document.applicantId),
    ]);
    const versionNos = await this.versionNosOf(
      db,
      runs.map((run) => run.versionId),
    );
    const needle = query.q?.trim().toLocaleLowerCase();
    const matches = (run: ListRun) =>
      !needle ||
      titles
        .get(String(run.documentId))
        ?.toLocaleLowerCase()
        .includes(needle) ||
      String(run.documentId) === query.q?.trim() ||
      (!query.mine &&
        (refs.get(run.initiatorId)?.nickname ?? '')
          .toLocaleLowerCase()
          .includes(needle));
    const counts = { running: 0, returned: 0, finished: 0, all: 0 };
    const listed: ListRun[] = [];
    for (const run of runs) {
      if (!matches(run)) continue;
      if (
        query.versionNo !== undefined &&
        versionNos.get(String(run.versionId)) !== query.versionNo
      )
        continue;
      counts.all += 1;
      if (LIVE_RUN_STATUSES.has(run.status)) counts.running += 1;
      else counts.finished += 1;
      if (run.status === 'returned') counts.returned += 1;
      if (statuses.length && !statuses.includes(run.status)) continue;
      listed.push(run);
    }
    const includeManagement = !query.mine && viewer.canView === true;
    const waitingForSort =
      includeManagement && sort === 'waiting'
        ? await this.waitingSince(listed)
        : undefined;
    const items: ({ sortAt: number } & (
      { run: ListRun } | { draft: { document: ListDraft; model: FlowModel } }
    ))[] = [];
    for (const run of listed) {
      const live = LIVE_RUN_STATUSES.has(run.status);
      const since = waitingForSort?.get(String(run.id));
      items.push({
        run,
        sortAt:
          sort === 'waiting'
            ? live
              ? Number.MAX_SAFE_INTEGER -
                new Date(since ?? run.startedAt).getTime()
              : new Date(run.startedAt).getTime()
            : sort === 'ended'
              ? run.endedAt && !live
                ? Number.MAX_SAFE_INTEGER / 2 + new Date(run.endedAt).getTime()
                : new Date(run.startedAt).getTime()
              : new Date(run.startedAt).getTime(),
      });
    }
    if (query.versionNo === undefined)
      for (const draft of drafts)
        items.push({
          draft,
          sortAt: Number.MAX_SAFE_INTEGER - Number(draft.document.id),
        });
    items.sort((a, b) => b.sortAt - a.sortAt);
    const start = (query.page - 1) * query.pageSize;
    const page = items.slice(start, start + query.pageSize);
    const pageRuns = page.flatMap((item) => ('run' in item ? [item.run] : []));
    const waiting = !includeManagement
      ? undefined
      : (waitingForSort ?? (await this.waitingSince(pageRuns)));
    const data = await this.buildDocumentSummaries(
      db,
      viewer,
      query,
      page,
      pageRuns,
      versionNos,
      waiting,
      related,
      refs,
    );
    return {
      data,
      meta: {
        total: items.length,
        page: query.page,
        pageSize: query.pageSize,
        ...(query.mine ? {} : { counts }),
      },
    };
  }

  private async buildDocumentSummaries(
    db: DatabaseConnection,
    viewer: Viewer,
    query: DocumentListQuery,
    page: readonly (
      { run: ListRun } | { draft: { document: ListDraft; model: FlowModel } }
    )[],
    pageRuns: readonly ListRun[],
    versionNos: Map<string, number>,
    waiting: Map<string, Date | string> | undefined,
    related:
      | {
          readonly columns: Map<string, Set<string>>;
          readonly documents: readonly { model: FlowModel }[];
        }
      | undefined,
    existingRefs?: Map<string, ApprovalUserRef>,
  ): Promise<ApprovalDocumentSummary[]> {
    if (page.length === 0) return [];
    const [documents, refs, activity] = await Promise.all([
      this.listDocuments(
        db,
        page.map((item) =>
          'run' in item ? item.run.documentId : item.draft.document.id,
        ),
      ),
      existingRefs
        ? Promise.resolve(existingRefs)
        : userRefs(db, [
            ...pageRuns.map((run) => run.initiatorId),
            ...page.flatMap((item) =>
              'draft' in item ? [item.draft.document.applicantId] : [],
            ),
          ]),
      query.mine || (related && !viewer.canView)
        ? Promise.resolve(undefined)
        : this.activity(pageRuns.map((run) => String(run.id))),
    ]);
    await this.versionNosOf(
      db,
      pageRuns.map((run) => run.versionId),
      versionNos,
    );
    const models = new Map(
      related?.documents.map(({ model }) => [model.versionId, model]),
    );
    const data: ApprovalDocumentSummary[] = [];
    for (const item of page) {
      if ('draft' in item) {
        const { document, model } = item.draft;
        const stored = documents.get(String(document.id))?.values ?? {};
        const draft = compatibleDraft(model, stored as JsonObject);
        const fields = this.summaryFields(
          model,
          draft.values,
          ['start'],
          viewer.locale,
        );
        data.push({
          id: String(document.id),
          refKey: visibleReference(model, document.refKey, draft.values),
          approvalKey: model.key,
          name: modelText(model, model.approval.name, viewer.locale),
          icon: model.approval.icon ?? 'file-check',
          title: this.draftTitle(
            document,
            model,
            draft,
            refs.get(document.applicantId),
            viewer.locale,
          ),
          ...fields,
          status: 'draft',
          initiator: refs.get(document.applicantId) ?? null,
          versionNo: null,
          currentNodeKey: null,
          currentNodeName: null,
          startedAt: null,
          endedAt: null,
        });
        continue;
      }
      const { run } = item;
      const versionId = String(run.versionId);
      let model = models.get(versionId);
      if (!model) {
        model = await this.options.definitions.model(run.versionId);
        models.set(versionId, model);
      }
      const summary = this.summaryOf(
        run,
        documents.get(String(run.documentId)),
        model,
        refs,
        versionNos.get(versionId) ?? 0,
        query.mine || (related && !viewer.canView)
          ? [
              ...(run.initiatorId === viewer.id
                ? applicantColumns(model, run.status)
                : []),
              ...(related?.columns.get(String(run.documentId)) ?? []),
            ]
          : allColumns(model),
        viewer.locale,
      );
      const runId = String(run.id);
      const seen = activity?.get(runId);
      const since = iso(waiting?.get(runId));
      data.push({
        ...summary,
        ...(waiting ? { waitingSince: since } : {}),
        ...(seen
          ? { assignees: seen.assignees, lastActionAt: seen.lastActionAt }
          : {}),
        ...(seen && LIVE_RUN_STATUSES.has(run.status)
          ? {
              waitingSince: since ?? seen.lastActionAt ?? summary.startedAt,
              unassigned: seen.unassigned,
            }
          : {}),
      });
    }
    return data;
  }

  private async searchUsersByDisplayName(
    db: DatabaseConnection,
    trimmedQ: string,
  ): Promise<InitiatorSearch> {
    const collection = await db.collections.get(USER_COLLECTION);
    const fields = (['nickname', 'name', 'username'] as const).filter((name) =>
      collection?.fields?.some((field) => field.name === name),
    );
    if (fields.length === 0) return { mode: 'ids', ids: [] };
    const needle = trimmedQ.toLocaleLowerCase();
    const rows = await db
      .repository<{
        id: Id;
        nickname?: string | null;
        name?: string | null;
        username?: string | null;
      }>(USER_COLLECTION)
      .findMany({
        filter: (f) =>
          f.or(
            fields.map((field) =>
              f.string(field).includes(trimmedQ, { mode: 'insensitive' }),
            ),
          ),
        select: (s) => s.fields('id', ...fields),
        limit: QUERY_BATCH_SIZE + 1,
      });
    if (rows.length > QUERY_BATCH_SIZE) return { mode: 'subquery', fields };
    return {
      mode: 'ids',
      ids: rows
        .filter((row) => {
          const display =
            row.nickname || row.name || row.username || String(row.id);
          return display.toLocaleLowerCase().includes(needle);
        })
        .map((row) => String(row.id)),
    };
  }

  private usesRunSubquery(scope: RunQueryScope): boolean {
    return scope.versionSubquery || scope.initiatorSearch.mode === 'subquery';
  }

  private runFilterNodes(
    f: FilterBuilder<ListRun>,
    scope: RunQueryScope,
    statuses?: readonly string[],
    extra: readonly FilterNode[] = [],
  ): FilterNode[] {
    const nodes: FilterNode[] = [f.boolean('latest').isTrue()];
    if (scope.mine) nodes.push(f.string('initiatorId').eq(scope.viewerId));
    if (scope.approvalKey)
      nodes.push(f.string('approvalKey').eq(scope.approvalKey));
    if (scope.versionIds?.length)
      nodes.push(
        f.or(scope.versionIds.map((id) => f.number('versionId').eq(id))),
      );
    if (scope.trimmedQ) {
      const searchTerms: FilterNode[] = [
        f.and([
          f.string('title').includes(scope.trimmedQ, { mode: 'insensitive' }),
          ...scope.hiddenTitles.map((id) => f.number('versionId').ne(id)),
        ]),
      ];
      if (scope.documentIdSearch)
        searchTerms.push(f.number('documentId').eq(scope.documentIdSearch));
      if (scope.initiatorSearch.mode === 'ids') {
        for (const id of scope.initiatorSearch.ids)
          searchTerms.push(f.string('initiatorId').eq(id));
      }
      nodes.push(searchTerms.length === 1 ? searchTerms[0] : f.or(searchTerms));
    }
    if (statuses?.length)
      nodes.push(f.or(statuses.map((status) => f.string('status').eq(status))));
    nodes.push(...extra);
    return nodes;
  }

  private baseRunSubquery(
    db: DatabaseConnection,
    scope: RunQueryScope,
    statuses?: readonly string[],
  ) {
    let qb = db.query
      .selectFrom(`${COLLECTIONS.runs} as r`)
      .where('r.latest', '=', true);
    if (scope.mine) qb = qb.where('r.initiatorId', '=', scope.viewerId);
    if (scope.approvalKey)
      qb = qb.where('r.approvalKey', '=', scope.approvalKey);
    if (scope.versionSubquery && scope.versionNo !== undefined) {
      qb = qb.where((eb) =>
        eb.exists(
          eb
            .selectFrom(`${COLLECTIONS.versions} as v`)
            .select('v.id')
            .whereRef('v.id', '=', 'r.versionId')
            .where('v.no', '=', scope.versionNo!),
        ),
      );
    } else if (scope.versionIds?.length) {
      qb = qb.where(
        'r.versionId',
        'in',
        scope.versionIds.map((id) => bigIntParam(id)),
      );
    }
    if (scope.trimmedQ) {
      qb = qb.where((eb) => {
        const terms = [
          eb.and([
            eb(
              eb.fn.lower('r.title'),
              'like',
              eb.fn.lower(eb.val(`%${scope.trimmedQ}%`)),
            ),
            ...chunked(scope.hiddenTitles).map((ids) =>
              eb('r.versionId', 'not in', ids.map(bigIntParam)),
            ),
          ]),
        ];
        if (scope.documentIdSearch)
          terms.push(
            eb('r.documentId', '=', bigIntParam(scope.documentIdSearch)),
          );
        if (
          scope.initiatorSearch.mode === 'ids' &&
          scope.initiatorSearch.ids.length > 0
        ) {
          terms.push(eb('r.initiatorId', 'in', scope.initiatorSearch.ids));
        } else if (scope.initiatorSearch.mode === 'subquery') {
          const { fields } = scope.initiatorSearch;
          terms.push(
            eb.exists(
              eb
                .selectFrom(`${USER_COLLECTION} as u`)
                .select('u.id')
                .whereRef('u.id', '=', 'r.initiatorId')
                .where((ueb) =>
                  ueb.or(
                    fields.map((field, index) => {
                      const match = ueb(
                        ueb.fn.lower(`u.${field}`),
                        'like',
                        ueb.fn.lower(eb.val(`%${scope.trimmedQ}%`)),
                      );
                      if (index === 0) return match;
                      const priorEmpty = fields
                        .slice(0, index)
                        .map((prev) =>
                          ueb.or([
                            ueb(`u.${prev}`, 'is', null),
                            ueb(`u.${prev}`, '=', ''),
                          ]),
                        );
                      return ueb.and([...priorEmpty, match]);
                    }),
                  ),
                ),
            ),
          );
        }
        return eb.or(terms);
      });
    }
    if (statuses?.length) qb = qb.where('r.status', 'in', statuses);
    return qb;
  }

  private async countRunsByStatus(
    db: DatabaseConnection,
    scope: RunQueryScope,
  ): Promise<{ status: string; count: number }[]> {
    if (this.usesRunSubquery(scope)) {
      const rows = await this.baseRunSubquery(db, scope)
        .select('r.status as status')
        .select((eb) => [eb.fn.countAll<number | string>().as('count')])
        .groupBy('r.status')
        .execute<{ status: string; count: number | string }>();
      return rows.map((row) => ({
        status: row.status,
        count: Number(row.count),
      }));
    }
    const rows = await db.repository<ListRun>(COLLECTIONS.runs).groupBy({
      by: ['status'],
      filter: (f) => f.and(this.runFilterNodes(f, scope)),
      aggregate: (a) => ({ count: a.count() }),
    });
    return rows.map((row) => ({
      status: row.status,
      count: Number(row.count),
    }));
  }

  private async countRuns(
    db: DatabaseConnection,
    scope: RunQueryScope,
    statuses?: readonly string[],
    partition?: 'ended' | 'rest',
  ): Promise<number> {
    if (this.usesRunSubquery(scope)) {
      let qb = this.baseRunSubquery(db, scope, statuses);
      if (partition === 'ended') {
        qb = qb
          .where('r.status', 'not in', LIVE_RUN_STATUS_LIST)
          .where('r.endedAt', 'is not', null);
      } else if (partition === 'rest') {
        qb = qb.where((eb) =>
          eb.or([
            eb('r.status', 'in', LIVE_RUN_STATUS_LIST),
            eb('r.endedAt', 'is', null),
          ]),
        );
      }
      const row = await qb
        .select((eb) => [eb.fn.countAll<number | string>().as('count')])
        .executeTakeFirst<{ count: number | string }>();
      return Number(row?.count ?? 0);
    }
    return db.repository<ListRun>(COLLECTIONS.runs).count({
      filter: (f) =>
        f.and(
          this.runFilterNodes(
            f,
            scope,
            statuses,
            partition ? this.endedPartitionNodes(f, partition) : [],
          ),
        ),
    });
  }

  private endedPartitionNodes(
    f: FilterBuilder<ListRun>,
    partition: 'ended' | 'rest',
  ): FilterNode[] {
    if (partition === 'ended') {
      return [
        f.string('status').ne('running'),
        f.string('status').ne('returned'),
        f.date('endedAt').notEmpty(),
      ];
    }
    return [
      f.or([
        f.string('status').eq('running'),
        f.string('status').eq('returned'),
        f.date('endedAt').empty(),
      ]),
    ];
  }

  private async loadRunsByIds(
    db: DatabaseConnection,
    ids: readonly Id[],
  ): Promise<ListRun[]> {
    if (ids.length === 0) return [];
    const ordered = ids.map(String);
    const rows: ListRun[] = [];
    for (const batch of chunked(ordered)) {
      rows.push(
        ...(await db.repository<ListRun>(COLLECTIONS.runs).findMany({
          filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
          select: (s) => s.fields(...LIST_RUN_FIELDS),
        })),
      );
    }
    const byId = new Map(rows.map((row) => [String(row.id), row]));
    return ordered
      .map((id) => byId.get(id))
      .filter((row): row is ListRun => row !== undefined);
  }

  private async findRunPage(
    db: DatabaseConnection,
    scope: RunQueryScope,
    statuses: readonly string[] | undefined,
    order: 'submitted' | 'ended',
    offset: number,
    limit: number,
    partition?: 'ended' | 'rest',
  ): Promise<ListRun[]> {
    if (limit <= 0) return [];
    if (this.usesRunSubquery(scope)) {
      let qb = this.baseRunSubquery(db, scope, statuses);
      if (partition === 'ended') {
        qb = qb
          .where('r.status', 'not in', LIVE_RUN_STATUS_LIST)
          .where('r.endedAt', 'is not', null);
      } else if (partition === 'rest') {
        qb = qb.where((eb) =>
          eb.or([
            eb('r.status', 'in', LIVE_RUN_STATUS_LIST),
            eb('r.endedAt', 'is', null),
          ]),
        );
      }
      qb =
        order === 'ended'
          ? qb.orderBy('r.endedAt', 'desc').orderBy('r.id', 'desc')
          : qb.orderBy('r.startedAt', 'desc').orderBy('r.id', 'desc');
      const rows = await qb
        .select('r.id as id')
        .limit(limit)
        .offset(offset)
        .execute<{ id: Id }>();
      return this.loadRunsByIds(
        db,
        rows.map((row) => row.id),
      );
    }
    return db.repository<ListRun>(COLLECTIONS.runs).findMany({
      filter: (f) =>
        f.and(
          this.runFilterNodes(
            f,
            scope,
            statuses,
            partition ? this.endedPartitionNodes(f, partition) : [],
          ),
        ),
      sort: (s) =>
        order === 'ended'
          ? [s.field('endedAt').desc(), s.field('id').desc()]
          : [s.field('startedAt').desc(), s.field('id').desc()],
      select: (s) => s.fields(...LIST_RUN_FIELDS),
      offset,
      limit,
    });
  }

  private async findEndedRunPage(
    db: DatabaseConnection,
    scope: RunQueryScope,
    statuses: readonly string[] | undefined,
    offset: number,
    limit: number,
    total: number,
  ): Promise<ListRun[]> {
    const hasFinishedStatus =
      statuses === undefined ||
      statuses.some((status) => !LIVE_RUN_STATUSES.has(status));
    if (!hasFinishedStatus) {
      return this.findRunPage(db, scope, statuses, 'submitted', offset, limit);
    }
    const endedCount = await this.countRuns(db, scope, statuses, 'ended');
    const runs: ListRun[] = [];
    if (offset < endedCount) {
      runs.push(
        ...(await this.findRunPage(
          db,
          scope,
          statuses,
          'ended',
          offset,
          limit,
          'ended',
        )),
      );
    }
    const left = limit - runs.length;
    if (left > 0 && offset + runs.length < total) {
      runs.push(
        ...(await this.findRunPage(
          db,
          scope,
          statuses,
          'submitted',
          Math.max(0, offset - endedCount),
          left,
          'rest',
        )),
      );
    }
    return runs;
  }

  private async findWaitingRunPage(
    db: DatabaseConnection,
    scope: RunQueryScope,
    statuses: readonly string[] | undefined,
    offset: number,
    limit: number,
    liveTotal: number,
    total: number,
  ): Promise<{
    runs: ListRun[];
    waiting: Map<string, Date | string>;
  }> {
    const runs: ListRun[] = [];
    let waiting = new Map<string, Date | string>();
    const liveStatuses = statuses
      ? statuses.filter((status) => LIVE_RUN_STATUSES.has(status))
      : LIVE_RUN_STATUS_LIST;

    if (offset < liveTotal && liveStatuses.length > 0) {
      const liveStubs: Pick<ListRun, 'id' | 'status' | 'startedAt'>[] =
        this.usesRunSubquery(scope)
          ? await this.baseRunSubquery(db, scope, liveStatuses)
              .select([
                'r.id as id',
                'r.status as status',
                'r.startedAt as startedAt',
              ])
              .orderBy('r.id', 'desc')
              .execute<Pick<ListRun, 'id' | 'status' | 'startedAt'>>()
          : await db
              .repository<Pick<ListRun, 'id' | 'status' | 'startedAt'>>(
                COLLECTIONS.runs,
              )
              .findMany({
                filter: (f) =>
                  f.and(this.runFilterNodes(f, scope, liveStatuses)),
                sort: (s) => s.field('id').desc(),
                select: (s) => s.fields('id', 'status', 'startedAt'),
              });
      waiting = await this.waitingSince(liveStubs);
      liveStubs.sort((a, b) => {
        const aSince = new Date(
          waiting.get(String(a.id)) ?? a.startedAt,
        ).getTime();
        const bSince = new Date(
          waiting.get(String(b.id)) ?? b.startedAt,
        ).getTime();
        return aSince - bSince || Number(b.id) - Number(a.id);
      });
      const chosenIds = liveStubs
        .slice(offset, offset + limit)
        .map((stub) => stub.id);
      runs.push(...(await this.loadRunsByIds(db, chosenIds)));
    }

    const left = limit - runs.length;
    if (left > 0 && offset + runs.length < total) {
      const finishedStatuses = statuses?.filter(
        (status) => !LIVE_RUN_STATUSES.has(status),
      );
      if (finishedStatuses === undefined) {
        if (this.usesRunSubquery(scope)) {
          const rows = await this.baseRunSubquery(db, scope)
            .where('r.status', 'not in', LIVE_RUN_STATUS_LIST)
            .orderBy('r.startedAt', 'desc')
            .orderBy('r.id', 'desc')
            .select('r.id as id')
            .limit(left)
            .offset(Math.max(0, offset - liveTotal))
            .execute<{ id: Id }>();
          runs.push(
            ...(await this.loadRunsByIds(
              db,
              rows.map((row) => row.id),
            )),
          );
        } else {
          runs.push(
            ...(await db.repository<ListRun>(COLLECTIONS.runs).findMany({
              filter: (f) =>
                f.and(
                  this.runFilterNodes(f, scope, undefined, [
                    f.string('status').ne('running'),
                    f.string('status').ne('returned'),
                  ]),
                ),
              sort: (s) => [s.field('startedAt').desc(), s.field('id').desc()],
              select: (s) => s.fields(...LIST_RUN_FIELDS),
              offset: Math.max(0, offset - liveTotal),
              limit: left,
            })),
          );
        }
      } else if (finishedStatuses.length > 0) {
        runs.push(
          ...(await this.findRunPage(
            db,
            scope,
            finishedStatuses,
            'submitted',
            Math.max(0, offset - liveTotal),
            left,
          )),
        );
      }
    }
    return { runs, waiting };
  }

  /**
   * Since when each run in flight waits where it is: the earliest start of its active nodes. A returned run has no
   * active node and waits since it was returned, its last event.
   */
  private async waitingSince(
    runs: readonly Pick<ListRun, 'id' | 'status'>[],
  ): Promise<Map<string, Date | string>> {
    const result = new Map<string, Date | string>();
    const liveIds = [
      ...new Set(
        runs
          .filter((run) => LIVE_RUN_STATUSES.has(run.status))
          .map((run) => String(run.id)),
      ),
    ];
    if (liveIds.length === 0) return result;
    const db = this.db();
    for (const batch of chunked(liveIds)) {
      const nodes = await db
        .repository<Pick<NodeRunRow, 'id' | 'runId' | 'startedAt'>>(
          COLLECTIONS.nodeRuns,
        )
        .findMany({
          filter: (f) =>
            f.and([
              f.string('status').eq('active'),
              f.or(batch.map((id) => f.number('runId').eq(id))),
            ]),
          sort: (s) => s.field('id').asc(),
          select: (s) => s.fields('id', 'runId', 'startedAt'),
        });
      for (const node of nodes) {
        const id = String(node.runId);
        if (!result.has(id)) result.set(id, node.startedAt);
      }
    }
    const rest = liveIds.filter((id) => !result.has(id));
    for (const batch of chunked(rest)) {
      const rows = await db.repository<EventRow>(COLLECTIONS.events).groupBy({
        by: ['runId'],
        filter: (f) => f.or(batch.map((id) => f.number('runId').eq(id))),
        aggregate: (a) => ({ at: a.max('at') }),
      });
      for (const row of rows) {
        if (row.at !== null && row.at !== undefined)
          result.set(String(row.runId), row.at);
      }
    }
    return result;
  }

  /**
   * For the documents management lists (ui.md 5.15): who holds the open tasks of each run and when it last changed,
   * in two queries for the whole page.
   */
  private async activity(runIds: readonly string[]): Promise<
    Map<
      string,
      {
        assignees: ApprovalUserRef[];
        lastActionAt: string | null;
        unassigned: boolean;
      }
    >
  > {
    const result = new Map<
      string,
      {
        assignees: ApprovalUserRef[];
        lastActionAt: string | null;
        unassigned: boolean;
      }
    >();
    if (runIds.length === 0) return result;
    const db = this.db();
    const tasks: TaskRow[] = [];
    const lastAction = new Map<string, Date | string>();
    for (const batch of chunked(runIds)) {
      tasks.push(
        ...(await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
          filter: (f) =>
            f.and([
              f.or(batch.map((id) => f.number('runId').eq(id))),
              f.or(
                OPEN_TASK_STATUSES.map((status) =>
                  f.string('status').eq(status),
                ),
              ),
              f.string('kind').ne('cc'),
            ]),
          sort: (s) => s.field('id').asc(),
        })),
      );
      const eventRows = await db
        .repository<EventRow>(COLLECTIONS.events)
        .groupBy({
          by: ['runId'],
          filter: (f) => f.or(batch.map((id) => f.number('runId').eq(id))),
          aggregate: (a) => ({ at: a.max('at') }),
        });
      for (const row of eventRows) {
        if (row.at !== null && row.at !== undefined)
          lastAction.set(String(row.runId), row.at);
      }
    }
    const refs = await userRefs(
      db,
      tasks.map((task) => task.assigneeId),
    );
    for (const id of runIds) {
      const assignees: ApprovalUserRef[] = [];
      let unassigned = false;
      for (const task of tasks) {
        if (String(task.runId) !== id) continue;
        if (task.status === 'unassigned') unassigned = true;
        if (!task.assigneeId) continue;
        const ref = refs.get(task.assigneeId);
        if (ref && !assignees.some((entry) => entry.id === ref.id))
          assignees.push(ref);
      }
      const last = lastAction.get(id);
      result.set(id, {
        assignees,
        lastActionAt: last ? iso(last) : null,
        unassigned,
      });
    }
    return result;
  }

  /** Load the snapshots for the page only. Each document may contribute more than one task. */
  private async listDocuments(
    db: DatabaseConnection,
    documentIds: readonly Id[],
  ): Promise<Map<string, ListDocument>> {
    if (documentIds.length === 0) return new Map();
    const ids = [...new Set(documentIds.map(String))];
    const rows: Pick<DocumentFields, 'id' | 'refKey' | 'data'>[] = [];
    for (const batch of chunked(ids)) {
      rows.push(
        ...(await db
          .repository<Pick<DocumentFields, 'id' | 'refKey' | 'data'>>(
            COLLECTIONS.documents,
          )
          .findMany({
            filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
            select: (s) => s.fields('id', 'refKey', 'data'),
          })),
      );
    }
    return new Map(
      rows.map(({ id, refKey, data }) => [
        String(id),
        { id, refKey, values: JSON.parse(data) as Row },
      ]),
    );
  }

  /** A list item: the summary keeps the fields the `columns` show (ui.md 4.3), with their titles. */
  private summaryOf(
    run: ListRun,
    document: ListDocument | undefined,
    model: FlowModel,
    refs: ReadonlyMap<string, ApprovalUserRef>,
    versionNo: number,
    columns: readonly string[],
    locale?: string,
  ): ApprovalDocumentSummary {
    if (!document)
      fail('DOCUMENT_NOT_FOUND', 'There is no such document.', {
        documentId: String(run.documentId),
      });
    return {
      id: String(document.id),
      refKey: visibleReference(model, document.refKey, document.values),
      approvalKey: run.approvalKey,
      name: modelText(model, model.approval.name, locale),
      icon: model.approval.icon ?? 'file-check',
      title: visibleTitle(
        model,
        run,
        run.documentId,
        locale,
        this.options.defaultLocale ?? 'en-US',
      ),
      ...this.summaryFields(model, document.values, columns, locale),
      status: run.status,
      initiator: refs.get(run.initiatorId) ?? null,
      versionNo,
      currentNodeKey: run.currentNodeKey,
      currentNodeName: run.currentNodeKey
        ? this.nodeName(model, run.currentNodeKey, locale)
        : null,
      startedAt: iso(run.startedAt),
      endedAt: iso(run.endedAt),
    };
  }

  private summaryFields(
    model: FlowModel,
    values: Row,
    columns: readonly string[],
    locale: string | undefined,
  ): Pick<ApprovalDocumentSummary, 'summary' | 'summaryTitles'> {
    const visible = fieldAccess(model, columns);
    const fields = modelFields(model.documentModel);
    const display = modelDisplay(model, locale);
    const summary: Record<string, unknown> = {};
    const summaryTitles: Record<string, string> = {};
    for (const [name, value] of Object.entries(
      documentSummary(model, values),
    )) {
      if (!visible.has(name)) continue;
      const field = fields.find((item) => item.name === name);
      const shown = field ? display(field) : undefined;
      // An enum's value reads as its option text in the list.
      summary[name] =
        typeof value === 'string' && shown?.labels?.[value] !== undefined
          ? shown.labels[value]
          : value;
      summaryTitles[name] = shown?.title ?? name;
    }
    return { summary, summaryTitles };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Tasks (section 5).

  public async tasks(
    viewer: Viewer,
    query: TaskListQuery,
  ): Promise<CursorPage<ApprovalTaskListItem>> {
    const db = this.db();
    const box = this.options.extensions?.boxes.get(query.box);
    if (box) {
      let tasks = db.query.selectFrom(COLLECTIONS.tasks + ' as t');
      if (query.q) {
        const needle = query.q;
        tasks = tasks
          .innerJoin(COLLECTIONS.runs + ' as r', 'r.id', 't.runId')
          .where((eb) =>
            eb(
              eb.fn.lower('r.title'),
              'like',
              eb.fn.lower(eb.val('%' + needle + '%')),
            ),
          );
        const hidden = await this.options.definitions.hiddenTitleVersions(
          query.approvalKey,
        );
        for (const ids of chunked(hidden))
          tasks = tasks.where('r.versionId', 'not in', ids.map(bigIntParam));
      }
      const page = await box.page({ tasks }, viewer, {
        ...query,
        cursor: query.pageToken,
      });
      const data = await this.taskItems(
        db,
        await this.tasksInOrder(db, page.taskIds),
        viewer.locale,
        box.managing ?? false,
      );
      return {
        data,
        meta: page.nextCursor ? { nextPageToken: page.nextCursor } : {},
      };
    }
    if (!['pending', 'done', 'cc'].includes(query.box))
      fail('FEATURE_UNAVAILABLE', 'Task box is not registered.');
    const before = decodeToken(query.pageToken);
    const rows = query.q
      ? await this.searchTasks(db, viewer, query, before)
      : await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
          filter: (f) =>
            f.and([
              ...this.boxFilter(f, viewer, query),
              ...(query.approvalKey
                ? [f.string('approvalKey').eq(query.approvalKey)]
                : []),
              ...(before ? [f.number('id').lt(before)] : []),
            ]),
          sort: (s) => s.field('id').desc(),
          limit: query.pageSize + 1,
        });
    const more = rows.length > query.pageSize;
    const shown = rows.slice(0, query.pageSize);
    const data = await this.taskItems(db, shown, viewer.locale, false);
    const last = shown[shown.length - 1];
    return {
      data,
      meta: more && last ? { nextPageToken: encodeToken(String(last.id)) } : {},
    };
  }

  private async enrichTasks<T extends Pick<TaskRow, 'id'>>(
    db: DatabaseConnection,
    tasks: readonly T[],
  ): Promise<Array<T & Pick<TaskRow, 'seat'>>> {
    return this.options.extensions?.seats?.hydrate(db, tasks) ?? [...tasks];
  }

  private async tasksInOrder(
    db: DatabaseConnection,
    ids: readonly string[],
  ): Promise<TaskRow[]> {
    if (ids.length === 0) return [];
    const rows: TaskRow[] = [];
    for (const batch of chunked(ids)) {
      rows.push(
        ...(await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
          filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
          sort: (s) => s.field('id').desc(),
        })),
      );
    }
    const byId = new Map(rows.map((row) => [String(row.id), row]));
    return this.enrichTasks(
      db,
      ids
        .map((id) => byId.get(id))
        .filter((row): row is TaskRow => row !== undefined),
    );
  }

  private async searchTasks(
    db: DatabaseConnection,
    viewer: Viewer,
    query: TaskListQuery,
    before: string | undefined,
  ): Promise<TaskRow[]> {
    const hidden = await this.options.definitions.hiddenTitleVersions(
      query.approvalKey,
    );
    const needle = query.q ?? '';
    const lowerNeedle = needle.toLocaleLowerCase();
    const hasWildcard = /[%_]/.test(needle);
    const needed = query.pageSize + 1;
    const matchedIds: string[] = [];
    let cursor = before;
    const batchLimit = hasWildcard ? Math.max(needed * 2, 100) : needed;

    for (;;) {
      let qb = db.query
        .selectFrom(`${COLLECTIONS.tasks} as t`)
        .innerJoin(`${COLLECTIONS.runs} as r`, 'r.id', 't.runId')
        .select(['t.id as id', 'r.title as title'])
        .where((eb) =>
          eb(
            eb.fn.lower('r.title'),
            'like',
            eb.fn.lower(eb.val(`%${needle}%`)),
          ),
        );

      for (const ids of chunked(hidden))
        qb = qb.where('r.versionId', 'not in', ids.map(bigIntParam));
      switch (query.box) {
        case 'pending':
          qb = qb
            .where('t.assigneeId', '=', viewer.id)
            .where('t.status', '=', 'pending');
          break;
        case 'done':
          qb = qb
            .where('t.assigneeId', '=', viewer.id)
            .where('t.status', 'in', this.acted())
            .where('t.kind', '!=', 'cc');
          break;
        case 'cc':
          qb = qb
            .where('t.assigneeId', '=', viewer.id)
            .where('t.kind', '=', 'cc');
          if (query.read === false) qb = qb.where('t.status', '=', 'unread');
          else if (query.read === true) qb = qb.where('t.status', '=', 'read');
          break;
        default:
          fail('FEATURE_UNAVAILABLE', 'Task box is not registered.');
      }
      if (query.approvalKey)
        qb = qb.where('t.approvalKey', '=', query.approvalKey);
      if (cursor) {
        qb = qb.where('t.id', '<', bigIntParam(cursor));
      }

      const candidates = await qb
        .orderBy('t.id', 'desc')
        .limit(batchLimit)
        .execute<{ id: Id; title: string }>();
      if (candidates.length === 0) break;

      for (const candidate of candidates) {
        if (
          hasWildcard &&
          !(candidate.title ?? '').toLocaleLowerCase().includes(lowerNeedle)
        )
          continue;
        matchedIds.push(String(candidate.id));
        if (matchedIds.length >= needed) break;
      }
      if (matchedIds.length >= needed || candidates.length < batchLimit) break;
      const last = candidates[candidates.length - 1];
      cursor = String(last.id);
    }

    return this.tasksInOrder(db, matchedIds);
  }

  private boxFilter(
    f: FilterBuilder<TaskRow>,
    viewer: Viewer,
    query: TaskListQuery,
  ): FilterNode[] {
    const mine = f.string('assigneeId').eq(viewer.id);
    switch (query.box) {
      case 'pending':
        return [mine, f.string('status').eq('pending')];
      case 'done':
        return [
          mine,
          f.or(this.acted().map((status) => f.string('status').eq(status))),
          f.string('kind').ne('cc'),
        ];
      case 'cc':
        return [
          mine,
          f.string('kind').eq('cc'),
          ...(query.read === false
            ? [f.string('status').eq('unread')]
            : query.read === true
              ? [f.string('status').eq('read')]
              : []),
        ];
      default:
        return [f.number('id').eq(-1)];
    }
  }

  private async taskItems(
    db: DatabaseConnection,
    rawTasks: readonly TaskRow[],
    locale?: string,
    managing = false,
  ): Promise<ApprovalTaskListItem[]> {
    if (rawTasks.length === 0) return [];
    const tasks = await this.enrichTasks(db, rawTasks);
    const runIds = [...new Set(tasks.map((task) => String(task.runId)))];
    const runs = await db.repository<RunRow>(COLLECTIONS.runs).findMany({
      filter: (f) => f.or(runIds.map((id) => f.number('id').eq(id))),
    });
    const runById = new Map(runs.map((run) => [String(run.id), run]));
    const documents = await this.listDocuments(
      db,
      runs.map((run) => run.documentId),
    );
    // One indexed, page-bounded lookup for transfers. Preserve the original task's identity and permissions.
    const transferred = tasks.filter((task) => task.status === 'transferred');
    const recipients = new Map<string, string>();
    if (transferred.length) {
      const rows = await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
        select: (s) => s.fields('fromTaskId', 'assigneeId'),
        filter: (f) =>
          f.or(
            transferred.map((task) =>
              f.and([
                f.number('runId').eq(task.runId),
                f.number('nodeRunId').eq(task.nodeRunId),
                f.number('fromTaskId').eq(task.id),
              ]),
            ),
          ),
      });
      for (const row of rows)
        if (row.assigneeId)
          recipients.set(String(row.fromTaskId), row.assigneeId);
    }
    const refs = await userRefs(db, [
      ...recipients.values(),
      ...runs.map((run) => run.initiatorId),
      ...tasks.flatMap((task) => [task.assigneeId, task.seat?.ownerId]),
    ]);
    const models = new Map<string, FlowModel>();
    const versionNos = new Map<string, number>();
    const items: ApprovalTaskListItem[] = [];
    for (const task of tasks) {
      const run = runById.get(String(task.runId));
      if (!run) continue;
      const versionId = String(run.versionId);
      let model = models.get(versionId);
      if (!model) {
        model = await this.options.definitions.model(run.versionId);
        models.set(versionId, model);
        versionNos.set(versionId, await this.versionNo(run.versionId));
      }
      const copy = this.copyView(model, task, run.seq, locale);
      const recipient = recipients.get(String(task.id));
      const transferredTo = recipient && refs.get(recipient);
      items.push({
        ...(transferredTo ? { transferredTo } : {}),
        ...(copy ? { copy } : {}),
        task: this.taskView(model, task, refs, locale),
        document: this.summaryOf(
          run,
          documents.get(String(run.documentId)),
          model,
          refs,
          versionNos.get(versionId)!,
          managing ? allColumns(model) : [task.nodeKey],
          locale,
        ),
        ui:
          task.status === 'pending' || task.status === 'waiting'
            ? await this.page(models.get(versionId)!, task.nodeKey)
            : null,
      });
    }
    return items;
  }

  /** The header badge: my pending tasks, my unread copies, and for an administrator the tasks waiting for one. */
  public async counts(viewer: Viewer): Promise<{
    pending: number;
    ccUnread: number;
    unassigned?: number;
  }> {
    const db = this.db();
    const tasks = db.repository<TaskRow>(COLLECTIONS.tasks);
    const pending = await tasks.count({
      filter: { assigneeId: viewer.id, status: 'pending' },
    });
    const ccUnread = await tasks.count({
      filter: { assigneeId: viewer.id, kind: 'cc', status: 'unread' },
    });
    const badges: Record<string, number> = {};
    for (const provider of this.options.extensions?.boxes.values() ?? []) {
      if (provider.badges)
        Object.assign(
          badges,
          await provider.badges(
            { tasks: db.query.selectFrom(COLLECTIONS.tasks + ' as t') },
            viewer,
          ),
        );
    }
    return { pending, ccUnread, ...badges };
  }

  /**
   * The todo center's navigation: for each source, the approvals it holds, with what still needs the viewer. One
   * grouped count per source, read when the center opens.
   */
  public async taskGroups(viewer: Viewer): Promise<ApprovalTaskGroups> {
    const db = this.db();
    const tasks = db.repository<TaskRow>(COLLECTIONS.tasks);
    const byKey = async (
      filter: (f: FilterBuilder<TaskRow>) => FilterNode,
      counted?: (status: string) => boolean,
    ): Promise<Map<string, number>> => {
      const rows = await tasks.groupBy({
        by: ['approvalKey', 'status'],
        filter,
        aggregate: (a) => ({ total: a.count() }),
      });
      const counts = new Map<string, number>();
      for (const row of rows)
        counts.set(
          row.approvalKey,
          (counts.get(row.approvalKey) ?? 0) +
            (counted?.(row.status) ? Number(row.total) : 0),
        );
      return counts;
    };
    const mine = (f: FilterBuilder<TaskRow>) =>
      f.string('assigneeId').eq(viewer.id);
    const pending = await byKey(
      (f) => f.and([mine(f), f.string('status').eq('pending')]),
      () => true,
    );
    const done = await byKey((f) =>
      f.and([
        mine(f),
        f.or(this.acted().map((status) => f.string('status').eq(status))),
        f.string('kind').ne('cc'),
      ]),
    );
    const cc = await byKey(
      (f) => f.and([mine(f), f.string('kind').eq('cc')]),
      (status) => status === 'unread',
    );
    const unassigned =
      viewer.canManage && this.options.extensions?.boxes.has('unassigned')
        ? await byKey(
            (f) => f.string('status').eq('unassigned'),
            () => true,
          )
        : undefined;
    const started = new Map<string, number>();
    for (const row of await db.repository<RunRow>(COLLECTIONS.runs).groupBy({
      by: ['approvalKey'],
      filter: { initiatorId: viewer.id, latest: true },
      aggregate: (a) => ({ total: a.count() }),
    }))
      started.set(row.approvalKey, 0);
    for (const row of await db
      .repository<{ approvalKey: string; applicantId: string; status: string }>(
        COLLECTIONS.documents,
      )
      .groupBy({
        by: ['approvalKey'],
        filter: { applicantId: viewer.id, status: 'draft' },
        aggregate: (a) => ({ total: a.count() }),
      }))
      started.set(row.approvalKey, 0);

    const names = new Map<string, { name: string; icon: string }>();
    const groups = async (
      counts: ReadonlyMap<string, number>,
    ): Promise<ApprovalTaskGroup[]> => {
      const result: ApprovalTaskGroup[] = [];
      for (const [approvalKey, count] of counts) {
        let named = names.get(approvalKey);
        if (!named) {
          const model = await this.options.definitions.versionFor(approvalKey);
          named = model
            ? {
                name: modelText(model, model.approval.name, viewer.locale),
                icon: model.approval.icon ?? 'file-check',
              }
            : { name: approvalKey, icon: 'file-check' };
          names.set(approvalKey, named);
        }
        result.push({ approvalKey, ...named, count });
      }
      return result.sort((a, b) => a.name.localeCompare(b.name, viewer.locale));
    };
    return {
      pending: await groups(pending),
      done: await groups(done),
      cc: await groups(cc),
      mine: await groups(started),
      ...(unassigned ? { unassigned: await groups(unassigned) } : {}),
    };
  }

  /** Whether the viewer has a task to act on, which is what lets them pick someone to transfer or add it to. */
  public async hasOpenTask(viewer: Viewer): Promise<boolean> {
    return (
      (await this.db()
        .repository<TaskRow>(COLLECTIONS.tasks)
        .count({
          filter: (f) =>
            f.and([
              f.or([
                f.and([
                  f.string('assigneeId').eq(viewer.id),
                  f.or([
                    f.string('status').eq('pending'),
                    f.string('status').eq('waiting'),
                  ]),
                ]),
              ]),
            ]),
        })) > 0
    );
  }

  /**
   * Active people whose nickname, username or email contains `q`, for the person pickers (transfer and the
   * pickers of installed extensions). Each person whose display name another active person shares is marked `ambiguous`, so a caller
   * asks which one is meant instead of picking, and the account name comes along when it differs from the display
   * name. `detailed` always adds the account name, a masked email and the roles, which tell same-named people apart;
   * it is for those who configure approvals or manage documents.
   */
  public async people(
    q: string | undefined,
    pageSize: number,
    {
      disabled = false,
      detailed = false,
      excludeId,
      byName = false,
    }: {
      disabled?: boolean;
      detailed?: boolean;
      excludeId?: string;
      /** Matches the display name only (the account name for an account without one), never the email. */
      byName?: boolean;
    } = {},
  ): Promise<ApprovalPerson[]> {
    // People who sign in: not disabled (unless asked, for a handover), not deleted, not service accounts (which only
    // act through API keys).
    const users = this.db().repository<{
      id: Id;
      name?: string | null;
      username?: string | null;
      email?: string | null;
      disabledAt?: Date | string | null;
    }>(USER_COLLECTION);
    const rows = await users.findMany({
      filter: (f) =>
        f.and([
          ...(disabled ? [] : [f.date('disabledAt').empty()]),
          f.date('deletedAt').empty(),
          f.string('kind').eq('person'),
          ...(excludeId ? [f.string('id').ne(excludeId)] : []),
          ...(q
            ? [
                byName
                  ? f.or([
                      f.string('name').includes(q),
                      f.and([
                        f.or([
                          f.string('name').empty(),
                          f.string('name').eq(''),
                        ]),
                        f.string('username').includes(q),
                      ]),
                    ])
                  : f.or([
                      f.string('name').includes(q),
                      f.string('username').includes(q),
                      f.string('email').includes(q),
                    ]),
              ]
            : []),
        ]),
      select: (s) => s.fields('id', 'name', 'username', 'email', 'disabledAt'),
      sort: (s) => s.field('id').asc(),
      limit: pageSize,
    });
    const names = [
      ...new Set(rows.map((row) => row.name).filter((name) => !!name)),
    ] as string[];
    const namesakes = new Map<string, number>();
    for (const batch of chunked(names, QUERY_BATCH_SIZE))
      for (const row of await users.findMany({
        filter: (f) =>
          f.and([
            f.date('disabledAt').empty(),
            f.date('deletedAt').empty(),
            f.string('kind').eq('person'),
            f.or(batch.map((name) => f.string('name').eq(name))),
          ]),
        select: (s) => s.fields('name'),
      }))
        namesakes.set(row.name!, (namesakes.get(row.name!) ?? 0) + 1);
    const roles =
      detailed && this.options.rolesOf
        ? await this.options.rolesOf(rows.map((row) => String(row.id)))
        : undefined;
    const mapped: ApprovalPerson[] = rows.map((row) => {
      const id = String(row.id);
      const nickname = row.name || row.username || id;
      return {
        id,
        nickname,
        // Tells apart people who share a name; the account name is what they sign in with.
        ...(row.username && (detailed || row.username !== nickname)
          ? { username: row.username }
          : {}),
        ...(detailed && row.email ? { email: maskEmail(row.email) } : {}),
        ...(roles ? { roles: [...(roles.get(id) ?? [])] } : {}),
        ...(row.name && (namesakes.get(row.name) ?? 0) > 1
          ? { ambiguous: true as const }
          : {}),
        ...(row.disabledAt ? { disabled: true as const } : {}),
      };
    });
    if (this.options.extensions?.seatResolver?.enrich) {
      return this.options.extensions?.seatResolver?.enrich(this.db(), mapped);
    }
    return mapped;
  }

  /** The task after `taskId` in my pending list, for "handle the next one". */
  public async nextPending(
    viewer: Viewer,
    taskId: string,
  ): Promise<{ taskId: string; documentId: string } | null> {
    const db = this.db();
    const [next] = await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
      filter: (f) =>
        f.and([
          f.string('assigneeId').eq(viewer.id),
          f.string('status').eq('pending'),
          f.number('id').ne(taskId),
        ]),
      sort: (s) => s.field('id').desc(),
      limit: 1,
    });
    if (!next) return null;
    const run = await db
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: next.runId } });
    return run
      ? {
          taskId: String(next.id),
          documentId: String(run.documentId),
        }
      : null;
  }

  /** One task as its list shows it, for the result of an action on it. */
  public async task(
    taskId: string,
    locale?: string,
  ): Promise<ApprovalTaskView> {
    const db = this.db();
    const task = await db
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findOne({ filter: { id: taskId } });
    if (!task)
      fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    const run = await db
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: task.runId } });
    const model = run
      ? await this.options.definitions.model(run.versionId)
      : undefined;
    const refs = await userRefs(db, [task.assigneeId, task.seat?.ownerId]);
    return this.taskView(model, task, refs, locale);
  }

  // ---------------------------------------------------------------------------------------------------------------

  private async runsOf(
    db: DatabaseConnection,
    documentId: string,
  ): Promise<RunRow[]> {
    return [
      ...(await db.repository<RunRow>(COLLECTIONS.runs).findMany({
        filter: { documentId },
        sort: (s) => s.field('seq').asc(),
      })),
    ];
  }

  private async tasksOf(
    db: DatabaseConnection,
    runIds: readonly Id[],
    assigneeId?: string,
    includeOriginal = false,
  ): Promise<TaskRow[]> {
    if (runIds.length === 0) return [];
    const access = includeOriginal
      ? (this.options.extensions?.access ?? [])
      : [];
    let q = db.query
      .selectFrom(COLLECTIONS.tasks + ' as t')
      .where('t.runId', 'in', runIds.map(bigIntParam));
    if (assigneeId)
      q = q.where((eb) =>
        eb.or([
          eb('t.assigneeId', '=', assigneeId),
          ...access.map((a) => a.participates(assigneeId)(eb)),
        ]),
      );
    const rows = await q
      .selectAll('t')
      .orderBy('t.id', 'asc')
      .execute<TaskRow>();
    return this.enrichTasks(db, rows);
  }

  private async formPage(
    model: FlowModel,
    node: string | null,
    locale?: string,
  ) {
    const ui = await this.page(
      model,
      node,
      locale ?? this.options.defaultLocale ?? 'en-US',
    );
    return {
      ui,
      ...(!ui && node && model.files.has(`steps/${node}.tsx`)
        ? { uiUnavailable: true }
        : {}),
    };
  }

  /** A node's own page in `model`'s version, or `null` for the default form (package.md 6.3). */
  private async page(
    model: FlowModel,
    node: string | null,
    locale?: string,
  ): Promise<ApprovalPageAssets | null> {
    if (!node || !this.options.uiCode) return null;
    const assets = await this.options.uiCode.page(model.key, model.files, node);
    if (!assets || !locale) return assets;
    return {
      ...assets,
      texts: {
        ...Object.fromEntries(
          [...model.locales.values()].reverse().flatMap(Object.entries),
        ),
        ...model.locales.get(locale),
      },
    };
  }

  /**
   * Whose page a person sees on a document (api.md section 4): the node of their open task; the start form while
   * they are the applicant of a draft or a returned document; otherwise the last node they handled.
   */
  private pageNode(
    status: DocumentState,
    identity: Identity,
    myOpen: readonly TaskRow[],
    runTasks: readonly TaskRow[],
    viewer: Viewer,
  ): string | null {
    if (myOpen[0]) return myOpen[0].nodeKey;
    if (identity.applicant && (status === 'draft' || status === 'returned'))
      return 'start';
    const handled = runTasks.filter(
      (task) =>
        task.assigneeId === viewer.id && this.acted().includes(task.status),
    );
    return handled[handled.length - 1]?.nodeKey ?? null;
  }

  private async versionNo(versionId: Id): Promise<number> {
    const row = await this.db()
      .repository<{ id: Id; no: number }>(COLLECTIONS.versions)
      .findOne({ filter: { id: versionId } });
    return row?.no ?? 0;
  }

  private async versionNosOf(
    db: DatabaseConnection,
    versionIds: readonly Id[],
    existing = new Map<string, number>(),
  ): Promise<Map<string, number>> {
    const missing = [
      ...new Set(versionIds.map(String).filter((id) => !existing.has(id))),
    ];
    for (const batch of chunked(missing)) {
      const rows = await db
        .repository<{ id: Id; no: number }>(COLLECTIONS.versions)
        .findMany({
          filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
          select: (s) => s.fields('id', 'no'),
        });
      for (const row of rows) existing.set(String(row.id), row.no);
    }
    for (const id of missing) if (!existing.has(id)) existing.set(id, 0);
    return existing;
  }
}
