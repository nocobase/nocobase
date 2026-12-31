import {
  defaultNoticeRule,
  deliveryChannels,
  isNodeEvent,
  type NoticeExtension,
} from '../../shared/notifications/templates.js';
import { noticePerson } from '../notifications/people.js';

import type {
  DatabaseConnection,
  DatabaseDriverRuntimeContext,
} from '@nocobase/db';
import {
  type JsonObject,
  type LifecycleTransaction,
} from '@nocobase/lifecycle';

import { COLLECTIONS, lifecycleDefinitionName } from '../../shared/names.js';
import { HOOK_OPERATION_BUDGET_MS } from '../code/sandbox.js';
import type { FlowModel } from '../compiler/index.js';
import type { DocumentRow } from '../documents/lifecycle.js';

import { pathOf } from './flow.js';
import {
  type NodeRunRow,
  type RequestRow,
  type RunRow,
  type TaskRow,
} from './rows.js';

import { fail, reused, translate } from './errors.js';
import {
  type ApprovalNoticeType,
  type Conclusion,
  type EngineActor,
  type EngineResult,
  type Operation,
  type Prepared,
} from './types.js';

import type { EngineContext } from './context.js';
const CONCLUSION_NOTICES: Readonly<Record<Conclusion, ApprovalNoticeType>> = {
  cancel: 'terminated',
  approve: 'approved',
  reject: 'rejected',
  return: 'returned',
};

export class Transitions {
  public documentChanged(
    tx: LifecycleTransaction,
    event: import('../spi.js').ApprovalDocumentEvent,
  ): void {
    if (this.ctx.options.simulateNodes) return;
    for (const listener of this.ctx.options.extensions?.onDocumentEnd ?? [])
      tx.afterCommit(async () => {
        try {
          await listener(event);
        } catch (error) {
          this.ctx.options.logger?.error('Approval document listener failed.', {
            documentId: event.documentId,
            error,
          });
        }
      });
  }

  public constructor(private readonly ctx: EngineContext) {}
  public transaction<T>(
    work: (tx: LifecycleTransaction) => Promise<T>,
  ): Promise<T> {
    return this.ctx.hookBudget.run(
      this.ctx.options.hookRuntime?.createBudget() ?? {
        remainingMs: HOOK_OPERATION_BUDGET_MS,
      },
      () => this.ctx.options.runtime.transaction(work),
    );
  }

  /** Runs a fire whose entry into `running` takes `prepared` (enterRunning reads it). */
  public async firing<T>(
    documentId: string,
    prepared: Prepared,
    fire: () => Promise<T>,
  ): Promise<T> {
    return this.ctx.prepared.run({ documentId, data: prepared }, fire);
  }

  /** The people `model` may involve for a run of `initiatorId`, and `extra` people an operation names. */
  public async prepare(
    model: FlowModel,
    actor: EngineActor,
    initiator: string,
    people: readonly string[] = [],
  ): Promise<Prepared> {
    return {
      model,
      people: await this.ctx.data.snapshot(model, initiator, people),
      actor,
    };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Transactions, idempotency and concurrency (section 6).

  /** A document operation that fires a transition people fire: withdraw, cancel, terminate. */
  public async documentTransition(
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
    },
    transition: 'withdraw' | 'cancel' | 'terminate',
    check: (op: Operation) => Promise<void>,
    /** How the document ends; left out when it goes back to the applicant instead (`withdraw`). */
    end?: {
      skipHooks?: boolean;
      status: 'terminated' | 'withdrawn';
      reason: string | null;
      notify?: (op: Operation) => Promise<void>;
    },
  ): Promise<EngineResult> {
    return this.onDocument(input, transition, async (op) => {
      await check(op);
      const runHooks =
        !(transition === 'terminate' && end?.skipHooks) &&
        this.ctx.hooks.hooksEnabled(op.model);
      const rows = runHooks
        ? await op.db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
            filter: { runId: op.run.id, status: 'active' },
            sort: (s) => s.field('id').asc(),
          })
        : [];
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
      if (runHooks) {
        op.document = await this.ctx.data.documentRow(
          op.db,
          String(op.run.documentId),
        );
        // As on a return, a container leaves after its child steps.
        const held = rows.filter((row) => row.ext?.containerRunId);
        for (const active of [
          ...held,
          ...rows.filter((row) => !row.ext?.containerRunId),
        ]) {
          const activeNode = op.model.places.get(active.nodeKey)?.node;
          if (
            activeNode &&
            activeNode.type !== 'branch' &&
            !active.ext?.missingAtEntry
          )
            await this.ctx.hooks.afterLeave(
              op,
              activeNode,
              active,
              'cancelled',
            );
        }
        if (end) await this.ctx.hooks.endHooks(op, end.status, end.reason);
      }
      if (end)
        this.documentChanged(op.tx, {
          documentId: input.documentId,
          actorId: op.actor.id,
          status: end.status,
        });
      await end?.notify?.(op);
      return {};
    });
  }

  /** An operation on the last run of a document. */
  public async onDocument(
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
    },
    operation: string,
    work: (op: Operation) => Promise<JsonObject>,
    effect?: 'timeline',
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    const outside = this.ctx.options.database.connection();
    const run = await outside.repository<RunRow>(COLLECTIONS.runs).findOne({
      filter: { documentId: input.documentId, latest: true },
    });
    if (!run) {
      await this.ctx.data.documentRow(outside, input.documentId);
      fail('INVALID_DOCUMENT_STATE', 'The document has not been submitted.', {
        status: 'draft',
      });
    }
    // Keep the revision selected with the latest run across model and people loading.
    return this.ctx.onRun(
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
  public async onRun(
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
    const model = await this.ctx.options.definitions.model(before.versionId);
    const prepared = await this.prepare(
      model,
      actor,
      before.initiatorId,
      named,
    );
    const timelineOnly = extension ? !extension.bump : operation === 'comment';
    const lock =
      timelineOnly || extension ? await this.runLock(runId) : undefined;
    const outcome = await this.confirmAfterRollback(
      async () => {
        if (lock) return undefined;
        const seen = await this.request(
          this.ctx.options.database.connection(),
          runId,
          requestId,
          operation,
        );
        return seen && { response: seen.response, replayed: true };
      },
      () =>
        this.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          await lock?.(db);
          const run = await this.ctx.store.run(db, runId);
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
          const now = this.ctx.clock();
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
          await this.saveRequest(
            db,
            runId,
            requestId,
            operation,
            response,
            now,
          );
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
  public async finish(op: Operation): Promise<void> {
    if (op.conclusion) {
      // Tasks opened and closed within this operation were never actionable.
      for (let i = op.notices.length - 1; i >= 0; i--)
        if (op.notices[i]?.type === 'todo') op.notices.splice(i, 1);
      await op.tx.fire(
        lifecycleDefinitionName(),
        String(op.run.documentId),
        op.conclusion === 'cancel' ? 'cancelByNode' : op.conclusion,
        {
          actor: { id: op.actor.id },
          expect: { version: op.run.recordVersion },
        },
      );
      if (op.leaving && this.ctx.hooks.hooksEnabled(op.model)) {
        op.document = await this.ctx.data.documentRow(
          op.db,
          String(op.run.documentId),
        );
        await this.ctx.hooks.afterLeave(
          op,
          op.leaving.node,
          op.leaving.run,
          op.leaving.outcome,
          op.leaving.target,
        );
      }
      if (op.conclusion !== 'return') {
        const status =
          op.conclusion === 'cancel'
            ? 'withdrawn'
            : op.conclusion === 'approve'
              ? 'approved'
              : 'rejected';
        this.documentChanged(op.tx, {
          documentId: String(op.run.documentId),
          actorId: op.actor.id,
          status,
        });
        await this.ctx.hooks.endHooks(op, status, op.conclusionComment ?? null);
      }
      await this.notice(
        op,
        CONCLUSION_NOTICES[op.conclusion],
        [op.run.initiatorId],
        String(op.run.revision),
      );
      return;
    }
    if (op.position && op.position !== op.run.currentNodeKey)
      await this.ctx.store.setRun(op, {
        cursor: pathOf(op.model, op.position),
        currentNodeKey: op.position,
      });
  }

  /** Resolve metadata outside the transaction, then serialize non-decision writes before reading receipts. */
  public async runLock(
    runId: string,
  ): Promise<(db: DatabaseConnection) => Promise<void>> {
    const table = await this.ctx.options.database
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
  public async bump(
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

  public async request(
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

  public async saveRequest(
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

  /** A competing transaction may have committed while this one lost its claim. Never repeat its work. */
  public async confirmAfterRollback<T>(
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

  public async lifecycleReplay(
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

  public async result(
    documentId: string,
    replayed: boolean,
  ): Promise<EngineResult> {
    const db = this.ctx.options.database.connection();
    const document = await this.ctx.data.documentRow(db, documentId);
    return {
      documentId,
      runId: document.runId === null ? null : String(document.runId),
      status: document.status,
      replayed,
    };
  }

  public requireApplicant(op: Operation): void {
    if (op.actor.id !== op.run.initiatorId)
      fail('NOT_INITIATOR', 'Only the applicant can do this.');
  }

  public requireAssignee(op: Operation, task: TaskRow): void {
    if (task.assigneeId !== op.actor.id)
      fail('NOT_ASSIGNEE', 'The task is not yours.');
  }

  /** A person an operation names, checked against the snapshot taken before its transaction. */
  public person(op: Operation, userId: string | undefined): string {
    if (!userId || !op.people.active.has(userId))
      fail('INVALID_ASSIGNEE', 'The person does not exist or is disabled.', {
        userId: userId ?? null,
      });
    return userId;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Rows.

  public operation(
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
    const notifier = this.ctx.options.notifier?.();
    if (notifier) {
      op.notify = notifier;
      tx.afterCommit(async () => {
        if (op.notices.length === 0) return;
        // A notice that cannot be sent never undoes the operation that committed.
        try {
          await notifier.send(op.notices);
        } catch {
          for (const { key, userIds } of op.notices)
            this.ctx.options.logger?.error(
              'Approval notification delivery failed.',
              { key, userIds },
            );
        }
      });
    }
    return op;
  }

  public async seatRules(
    db: DatabaseConnection,
    owners: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, unknown>> {
    const lookup = this.ctx.options.extensions?.seatResolver?.rules;
    if (!lookup || owners.length === 0) return new Map();
    return lookup(db, owners, now);
  }

  /** Plans a notice; the key names the fact, so a retried send is deduplicated by the notification service. */
  public async notice(
    op: Operation,
    type: ApprovalNoticeType,
    userIds: readonly string[],
    fact: string,
    task?: Pick<TaskRow, 'id' | 'nodeKey' | 'seat'>,
    extension?: NoticeExtension,
  ): Promise<void> {
    if (!op.notify || (type !== 'unassigned' && !userIds.length)) return;
    const nodeKey = task?.nodeKey ?? (extension ? op.run.currentNodeKey : null);
    const resolve = this.ctx.options.extensions?.noticeResolver;
    const available = op.notify.channelTypes;
    const rule = resolve
      ? resolve(
          op.model.notifications ?? {},
          extension?.event ?? type,
          nodeKey
            ? op.model.places.get(nodeKey)?.node.notifications
            : undefined,
          type,
          available,
        )
      : defaultNoticeRule(type, available);
    const channels = deliveryChannels(rule, available);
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
    const { id, title, localizedTitles, refKey, documentNo, data } =
      await this.documentOf(op);
    const owner =
      !extension && type === 'todo'
        ? await person(task?.seat?.ownerId)
        : undefined;
    op.notices.push({
      rule,
      ...(extension ? { extension, direct: true } : {}),
      type,
      ...this.ctx.options.extensions?.seatNotice?.(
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
        documentNo,
        data,
      },
      status:
        op.conclusion === 'cancel'
          ? 'withdrawn'
          : extension
            ? op.run.status
            : isNodeEvent(type)
              ? 'running'
              : type,
      action: op.action ?? {
        type: 'auto_approve',
        comment: null,
        actorId: null,
      },
      ...(op.describeConclusion ? { describe: op.describeConclusion } : {}),
      nodeKey,
      taskId: task ? String(task.id) : null,
    });
  }

  /** The document of the operation's run. */
  public async documentOf(op: Operation): Promise<DocumentRow> {
    op.document ??= await this.ctx.data.documentRow(
      op.db,
      String(op.run.documentId),
    );
    return op.document;
  }
}
