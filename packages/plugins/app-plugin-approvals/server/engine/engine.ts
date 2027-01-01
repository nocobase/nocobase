import { COLLECTIONS } from '../../shared/names.js';
import type { AvailableAction, ExtensionInput } from '../../shared/actions.js';
import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';
import type { NodeContext } from '../../shared/hooks.js';
import type { CompiledNode, FlowModel } from '../compiler/index.js';
import type {
  ApprovalLifecycleHooks,
  DocumentRow,
} from '../documents/lifecycle.js';
import { type NodeRunRow, type RunRow, type TaskRow } from './rows.js';
import { type ApprovalKernel } from './kernel.js';
import {
  type ApprovalPrecheckInput,
  type ApprovalPrecheckResult,
  type EngineActor,
  type EngineOptions,
  type EngineResult,
  type PathStep,
  type PeopleSnapshot,
  type RecordValues,
  type TaskAction,
  type TaskActionInput,
  type WorkNode,
} from './types.js';
import { EngineContext } from './context.js';
import type { Transitions } from './transitions.js';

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
export class ApprovalEngine {
  private readonly ctx: EngineContext;
  // Pro concurrency tests spy on this instance property to interleave document and task operations.
  private readonly onRun: Transitions['onRun'];
  public readonly kernel: ApprovalKernel;
  public constructor(options: EngineOptions) {
    this.ctx = new EngineContext(options, (...args) => this.onRun(...args));
    this.onRun = this.ctx.transitions.onRun.bind(this.ctx.transitions);
    this.kernel = this.ctx.kernel;
  }
  public hooks(): ApprovalLifecycleHooks {
    return {
      enterRunning: (context) => this.ctx.running.enterRunning(context),
      leaveRunning: (context) => this.ctx.running.leaveRunning(context),
    };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Document operations (section 2.1).

  /** `draft` → `running` on the current version (api.md section 4). */
  public submit(input: {
    readonly versionId?: string | undefined;
    readonly revision?: number | undefined;
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly values?: RecordValues;
  }): Promise<EngineResult> {
    return this.ctx.documents.submit(input);
  }

  /**
   * Creates a document from the approval center (api.md section 3): a document with its own JSON values, submitted unless it is kept as a draft. The values are checked against the
   * `start` column before anything is written. A replay of the same `requestId` by the same person answers with the
   * document it created.
   */
  public start(input: {
    readonly versionId?: string | undefined;
    readonly revision?: number | undefined;
    readonly key: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly submit: boolean;
    readonly values: RecordValues;
    readonly refKey?: string | undefined;
  }): Promise<EngineResult> {
    return this.ctx.documents.start(input);
  }

  /** Changes a draft (`start` fields) or a returned document (`resubmit` fields) of its applicant (api.md section 3). */
  public save(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly values: RecordValues;
  }): Promise<EngineResult> {
    return this.ctx.documents.save(input);
  }

  /** Deletes an applicant’s draft (api.md section 3). */
  public removeDraft(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
  }): Promise<undefined> {
    return this.ctx.documents.removeDraft(input);
  }

  public snapshot(
    model: FlowModel,
    initiatorId: string,
    extra: readonly string[],
  ): Promise<PeopleSnapshot> {
    return this.ctx.data.snapshot(model, initiatorId, extra);
  }

  /** `returned` → `running`: a new run on the version the document is locked to (section 3.6). */
  public resubmit(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly runId?: string | undefined;
    readonly revision?: number | undefined;
    readonly values?: RecordValues;
  }): Promise<EngineResult> {
    return this.ctx.documents.resubmit(input);
  }

  /** D24: preview only the same interceptors and validation the real write uses. */
  public precheck(
    documentId: string,
    actor: EngineActor,
    input: ApprovalPrecheckInput,
  ): Promise<ApprovalPrecheckResult> {
    return this.ctx.precheck.precheck(documentId, actor, input);
  }

  /** `running` → `returned`, as `settings.withdraw` allows (section 2.2): back to the applicant, not ended. */
  public withdraw(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
  }): Promise<EngineResult> {
    return this.ctx.documents.withdraw(input);
  }

  /** Why the applicant cannot withdraw now: the rule that stops it, or undefined. */
  public withdrawBlocker(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
  ): Promise<'never' | 'beforeFirstAction' | undefined> {
    return this.ctx.documents.withdrawBlocker(db, run, model);
  }

  /** `returned` → `withdrawn`: the applicant gives up a document they withdrew or got back; it ends for good. */
  public cancel(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
  }): Promise<EngineResult> {
    return this.ctx.documents.cancel(input);
  }

  /**
   * `running` or `returned` → `terminated`: an administrator ends the document with a reason, and the applicant is
   * notified. The route checks `approvalFlows.documents/manage` and says so with `actor.admin`.
   */
  public terminate(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly skipHooks?: boolean;
    readonly reason: string;
  }): Promise<EngineResult> {
    return this.ctx.documents.terminate(input);
  }

  public execute<Result = unknown>(
    name: string,
    input: unknown,
  ): Promise<Result> {
    return this.ctx.documents.execute(name, input);
  }

  public availableActions(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    actor: EngineActor,
    tasks: readonly TaskRow[],
  ): Promise<AvailableAction[]> {
    return this.ctx.taskActions.availableActions(db, run, model, actor, tasks);
  }

  /** Omitting the receipt is reserved for the rollback-only precheck. */
  public executeAction(
    documentId: string,
    actor: EngineActor,
    input: ExtensionInput,
    requestId?: string,
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    return this.ctx.taskActions.executeAction(
      documentId,
      actor,
      input,
      requestId,
    );
  }

  /** Writes a comment on the document's last run. Who may comment is the route's call (api.md section 4). */
  public comment(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
    readonly comment: string;
    readonly taskId?: string;
  }): Promise<EngineResult> {
    return this.ctx.taskActions.comment(input);
  }

  public act(
    taskId: string,
    action: TaskAction,
    actor: EngineActor,
    input: TaskActionInput,
  ): Promise<EngineResult> {
    return this.ctx.taskActions.act(taskId, action, actor, input);
  }

  /** The return targets of a task on `node`: `applicant` and node keys (section 3.5). */
  public returnTargets(
    db: DatabaseConnection,
    run: RunRow,
    model: FlowModel,
    nodeRun: NodeRunRow,
    node: WorkNode,
  ): Promise<string[]> {
    return this.ctx.taskActions.returnTargets(db, run, model, nodeRun, node);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Checks.

  /** The model a new document of `key` starts on, when `userId` may start it (api.md section 2.3). */
  public async startable(
    key: string,
    userId: string,
    draftId?: string,
  ): Promise<FlowModel> {
    const draft = draftId
      ? await this.ctx.options.database
          .connection()
          .repository<DocumentRow>(COLLECTIONS.documents)
          .findOne({
            filter: {
              id: draftId,
              applicantId: userId,
              approvalKey: key,
              status: 'draft',
            },
            select: (s) => s.fields('ext'),
          })
      : undefined;
    return this.ctx.data.startable(key, userId, draft?.ext?.pluginStart);
  }

  public initiatorCheck(
    userId: string,
  ): Promise<(model: FlowModel) => Promise<boolean>> {
    return this.ctx.data.initiatorCheck(userId);
  }

  public isInitiator(model: FlowModel, userId: string): Promise<boolean> {
    return this.ctx.data.isInitiator(model, userId);
  }

  /** The document `documentId`, or `DOCUMENT_NOT_FOUND`. */
  public documentRow(
    db: DatabaseConnection,
    documentId: string,
  ): Promise<DocumentRow> {
    return this.ctx.data.documentRow(db, documentId);
  }
  public completion(
    node: CompiledNode | undefined,
    tasks: readonly TaskRow[],
  ): Pick<NodeContext<object>['node'], 'policy' | 'verdict'> {
    return this.ctx.progression.completion(node, tasks);
  }
  /**
   * The path a document of `initiatorId` with `record` would take from `from` (the first node when left out):
   * branches chosen on the values as they are, the people each node would get now (api.md section 3, `previewPath`).
   * Nothing is written. A node whose people cannot be resolved has none.
   */
  public previewPath(
    model: FlowModel,
    record: Readonly<Record<string, unknown>>,
    initiatorId: string,
    from?: CompiledNode,
    history: readonly NodeRunRow[] = [],
    simulate = false,
    pluginResults?: import('../node-types.js').PluginPreviewResults,
  ): Promise<PathStep[]> {
    return this.ctx.preview.previewPath(
      model,
      record,
      initiatorId,
      from,
      history,
      simulate,
      pluginResults,
    );
  }
}

export type { AssigneeResolver } from './assignees.js';
export { fail } from './errors.js';
export {
  type ActionViews,
  type ApprovalKernel,
  type AutoDecisionProvider,
  type EmptyAssigneePolicy,
  type SeatOperations,
  type TaskActionHandler,
  type TaskExecutor,
} from './kernel.js';
export { requestDigest } from './store.js';
export {
  documentSummary,
  defaultTitle,
  documentTitle,
  jsonValue,
  localizedNodeName,
  modelText,
  visibleReference,
  visibleTitle,
} from './titles.js';
export {
  type ApprovalNotice,
  type ApprovalNoticeType,
  type ApprovalNotifier,
  type ApprovalPrecheckInput,
  type ApprovalPrecheckResult,
  type EngineActor,
  type EngineOptions,
  type EngineResult,
  type PathStep,
  type PeopleSnapshot,
  type RecordValues,
  type TaskAction,
  type TaskActionInput,
} from './types.js';
