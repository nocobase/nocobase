import { prepareRelationValues } from '../documents/relations.js';
import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';
import { COLLECTIONS } from '../../shared/names.js';
import type { HookViolation } from '../code/hook-runtime.js';
import { ApprovalFlowsError } from '../errors.js';
import { type TaskRow } from './rows.js';
import { fail } from './errors.js';
import { jsonObject } from './titles.js';
import {
  type ApprovalPrecheckInput,
  type ApprovalPrecheckResult,
  type EngineActor,
} from './types.js';
import type { EngineContext } from './context.js';

export class PrecheckRollback extends Error {
  public constructor(public readonly set: JsonObject) {
    super('Precheck rollback');
  }
}

export class Precheck {
  public constructor(private readonly ctx: EngineContext) {}
  /** D24: preview only the same interceptors and validation the real write uses. */
  public async precheck(
    documentId: string,
    actor: EngineActor,
    input: ApprovalPrecheckInput,
  ): Promise<ApprovalPrecheckResult> {
    if (input.event === 'extension') {
      try {
        await this.ctx.taskActions.executeAction(documentId, actor, input);
      } catch (error) {
        if (error instanceof PrecheckRollback)
          return { ok: true, fieldViolations: [], set: {} };
        throw error;
      }
      throw new Error('Precheck must roll back.');
    }
    const db = this.ctx.options.database.connection();
    const document = await this.ctx.data.documentRow(db, documentId);
    const run =
      document.runId === null
        ? undefined
        : await this.ctx.store.run(db, String(document.runId));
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
      const tasks = await this.ctx.store.hydrateTasks(db, rawTasks);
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
      ? await this.ctx.options.definitions.model(run.versionId)
      : await this.ctx.data.startable(
          document.approvalKey,
          actor.id,
          document.ext?.pluginStart,
        );
    const named =
      input.event === 'act'
        ? this.ctx.taskActions.named(input.action, input)
        : [];
    const prepared = await this.ctx.transitions.prepare(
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
      this.ctx.options.extensions?.reservedHookCollections,
      column,
      actor,
      jsonObject(input.values),
      JSON.parse(document.data) as JsonObject,
      document.status === 'draft',
    );
    try {
      await this.ctx.transitions.transaction(async (tx) => {
        const currentDb = tx.handle as DatabaseConnection;
        const current = await this.ctx.data.documentRow(currentDb, documentId);
        if (
          current.status !== document.status ||
          current.lifecycleVersion !== document.lifecycleVersion
        )
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        this.ctx.data.checkPreparedDocument(current, document);
        if (input.event === 'start')
          throw new PrecheckRollback(
            await this.ctx.hooks.startValues(
              tx,
              prepared,
              current,
              values,
              run,
              true,
            ),
          );

        const currentRun = await this.ctx.store.run(currentDb, String(run!.id));
        if (
          !currentRun.latest ||
          (input.revision !== undefined &&
            input.revision !== currentRun.revision)
        )
          fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
        const task = await this.ctx.store.task(
          currentDb,
          String(candidate!.id),
        );
        const op = this.ctx.transitions.operation(
          currentDb,
          tx,
          currentRun,
          actor,
          this.ctx.clock(),
          prepared,
        );
        op.document = current;
        const set = await this.ctx.taskActions.perform(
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
}
