import { prepareRelationValues } from '../documents/relations.js';
import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';
import { COLLECTIONS, lifecycleDefinitionName } from '../../shared/names.js';
import type { FlowModel } from '../compiler/index.js';
import { type AttachmentRow } from '../documents/attachments.js';
import type { DocumentFields, DocumentRow } from '../documents/lifecycle.js';
import {
  sameId,
  type EventAction,
  type EventRow,
  type NodeRunRow,
  type RequestRow,
  type RunRow,
} from './rows.js';
import { fail, reused } from './errors.js';
import { type ApprovalKernel } from './kernel.js';
import { newDocument, requestDigest } from './store.js';
import { jsonObject } from './titles.js';
import {
  type EngineActor,
  type EngineResult,
  type RecordValues,
} from './types.js';
import type { EngineContext } from './context.js';

const PROCESSING_ACTIONS: readonly EventAction[] = [
  'approve',
  'reject',
  'done',
  'return',
  'transfer',
];

export class Documents {
  public constructor(private readonly ctx: EngineContext) {}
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
    const outside = this.ctx.options.database.connection();
    const before = await this.ctx.data.documentRow(outside, documentId);
    if (before.applicantId !== actor.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can submit this draft.');
    const digest = requestDigest({
      versionId: input.versionId,
      revision: input.revision,
      values: input.values ?? {},
    });
    const replay = (db: DatabaseConnection) =>
      this.ctx.transitions.lifecycleReplay(
        db,
        before,
        input.requestId,
        'submit',
        digest,
      );
    if (await replay(outside))
      return this.ctx.transitions.result(documentId, true);
    if (before.status !== 'draft')
      fail('INVALID_DOCUMENT_STATE', 'Only a draft can be submitted.', {
        status: before.status,
      });
    // The draft creation receipt lives outside the lifecycle. Its key cannot authorize a submit.
    const creation = await outside
      .repository<RequestRow>(COLLECTIONS.requests)
      .findOne({ filter: { runId: '0', requestId: input.requestId } });
    if (creation?.response.documentId === documentId) reused();
    const model = await this.ctx.data.startable(
      before.approvalKey,
      actor.id,
      before.ext?.pluginStart,
    );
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
    const prepared = await this.ctx.transitions.prepare(model, actor, actor.id);
    const replayed = await this.ctx.transitions.confirmAfterRollback(
      () => replay(outside),
      () =>
        this.ctx.transitions.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          if (await replay(db)) return true;
          await this.ctx.running.lockStartVersion(db, model);
          await this.ctx.data.claimDocument(db, before);
          const current = await this.ctx.data.documentRow(db, documentId);
          this.ctx.data.checkPreparedDocument(current, before);
          const changes = await this.ctx.hooks.startValues(
            tx,
            prepared,
            current,
            values,
          );
          const result = await this.ctx.transitions.firing(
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
    return this.ctx.transitions.result(documentId, replayed === true);
  }

  /**
   * Creates a document from the approval center (api.md section 3): a document with its own JSON values, submitted unless it is kept as a draft. The values are checked against the
   * `start` column before anything is written. A replay of the same `requestId` by the same person answers with the
   * document it created.
   */
  public async start(
    input: {
      readonly versionId?: string | undefined;
      readonly revision?: number | undefined;
      readonly key: string;
      readonly actor: EngineActor;
      readonly requestId: string;
      readonly submit: boolean;
      readonly values: RecordValues;
      readonly refKey?: string | undefined;
      readonly onCreated?: (
        db: DatabaseConnection,
        documentId: string,
      ) => Promise<void>;
    },
    pluginStart?: import('../node-types.js').PluginStart,
  ): Promise<EngineResult> {
    const { actor } = input;
    const operation = `start:${input.key}:${actor.id}`;
    const outside = this.ctx.options.database.connection();
    const action = input.submit ? 'submit' : 'draft';
    const digest = requestDigest({
      versionId: input.versionId,
      revision: input.revision,
      values: input.values,
      refKey: input.refKey,
      ...(pluginStart ? { pluginStart } : {}),
    });
    const receipt = async (db: DatabaseConnection) => {
      const seen = await this.ctx.transitions.request(
        db,
        '0',
        input.requestId,
        operation,
      );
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
    if (seen) return this.ctx.transitions.result(seen.documentId, true);
    const model = await this.ctx.data.startable(
      input.key,
      actor.id,
      pluginStart,
    );
    if (
      (input.versionId !== undefined && input.versionId !== model.versionId) ||
      (input.revision !== undefined && input.revision !== model.revision)
    )
      fail(
        'DOCUMENT_CHANGED',
        'The approval definition changed. Refresh the form.',
      );

    if (!input.submit && !model.start.draft && !pluginStart?.skipDraft)
      fail('ACTION_NOT_ALLOWED', 'This approval does not keep drafts.');
    const initial = jsonObject(input.values);
    const values = await prepareRelationValues(
      outside,
      model,
      'start',
      actor,
      initial,
      {},
      false,
      pluginStart?.trustedValues,
    );
    const prepared = await this.ctx.transitions.prepare(model, actor, actor.id);
    const outcome = await this.ctx.transitions.confirmAfterRollback(
      () => receipt(outside),
      () =>
        this.ctx.transitions.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          const existing = await receipt(db);
          if (existing) return existing;
          if (input.submit) await this.ctx.running.lockStartVersion(db, model);
          const now = this.ctx.clock();
          const documents = db.repository<DocumentFields>(
            COLLECTIONS.documents,
          );
          const { record: created } = await documents.createOne({
            values: {
              ...(pluginStart
                ? { ext: { pluginStart }, pluginSource: pluginStart.source }
                : {}),
              ...newDocument({
                approvalKey: input.key,
                data: '{}',
                title: input.key,
                refKey: input.refKey ?? null,
                applicantId: actor.id,
                now,
              }),
            },
          });
          const id = String(created.id);
          // Reserve the unique key before any hook, task or write-back. A losing insert rolls back the new document.
          await this.ctx.transitions.saveRequest(
            db,
            '0',
            input.requestId,
            operation,
            { documentId: id, action, digest },
            now,
          );
          const document = created as DocumentRow;
          if (input.submit) {
            const changes = await this.ctx.hooks.startValues(
              tx,
              prepared,
              document,
              values,
              undefined,
              false,
              pluginStart?.trustedValues,
            );
            await this.ctx.transitions.firing(
              id,
              { ...prepared, changes },
              () =>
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
            await this.ctx.data.saveValues(
              db,
              model,
              id,
              'start',
              actor.id,
              values,
              false,
              document,
              pluginStart?.trustedValues,
            );
            await this.ctx.data.updateTitle(
              db,
              model,
              await this.ctx.data.documentRow(db, id),
            );
          }
          if (pluginStart) await input.onCreated?.(db, id);
          return { documentId: id, replayed: false };
        }),
    );
    return this.ctx.transitions.result(outcome.documentId, outcome.replayed);
  }

  /** Changes a draft (`start` fields) or a returned document (`resubmit` fields) of its applicant (api.md section 3). */
  public async save(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly values: RecordValues;
  }): Promise<EngineResult> {
    const { documentId, actor } = input;
    const outside = this.ctx.options.database.connection();
    const before = await this.ctx.data.documentRow(outside, documentId);
    const { status } = before;
    if (before.applicantId !== actor.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can change this document.');
    if (status !== 'draft' && status !== 'returned')
      fail(
        'INVALID_DOCUMENT_STATE',
        'Only a draft or a returned document can be changed.',
        { status },
      );
    const model = await this.ctx.data.documentModel(before);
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
    await this.ctx.transitions.transaction(async (tx) => {
      const db = tx.handle as DatabaseConnection;
      await this.ctx.data.claimDocument(db, before);
      const document = await this.ctx.data.saveValues(
        db,
        model,
        documentId,
        column,
        actor.id,
        values,
        false,
      );
      if (status === 'draft')
        await this.ctx.data.updateTitle(db, model, document);
    });
    return this.ctx.transitions.result(documentId, false);
  }

  /** Deletes an applicant’s draft (api.md section 3). */
  public async removeDraft(
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
    },
    source?: string,
    onDelete?: (db: DatabaseConnection) => Promise<void>,
  ): Promise<undefined> {
    const outside = this.ctx.options.database.connection();
    const before = await this.ctx.data.documentRow(outside, input.documentId);
    if (
      source !== undefined
        ? before.ext?.pluginStart?.source !== source
        : before.applicantId !== input.actor.id
    )
      fail('NOT_PARTICIPANT', 'Only the applicant can change this document.');
    if (before.status !== 'draft')
      fail('INVALID_DOCUMENT_STATE', 'Only a draft can be deleted.', {
        status: before.status,
      });
    await this.ctx.transitions.transaction(async (tx) => {
      const db = tx.handle as DatabaseConnection;
      const { deletedCount } = await db
        .repository<DocumentFields>(COLLECTIONS.documents)
        .deleteMany({ filter: { id: before.id, status: 'draft' } });
      if (deletedCount === 0)
        fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
      if (onDelete) await onDelete(db);
      this.ctx.transitions.documentChanged(tx, {
        documentId: input.documentId,
        status: 'deleted',
        actorId: input.actor.id,
      });
      const attachments = db.repository<AttachmentRow>(COLLECTIONS.attachments);
      const filter = { documentId: before.id };
      const files = await attachments.findMany({ filter });
      if (files.length) {
        await attachments.deleteMany({ filter });
        tx.afterCommit(async () => {
          for (const file of files) {
            if (file.sourceCollection) continue;
            try {
              await this.ctx.options.deleteAttachment?.(file);
            } catch (error) {
              this.ctx.options.logger?.error(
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
    const outside = this.ctx.options.database.connection();
    const before = await this.ctx.data.documentRow(outside, documentId);
    if (before.applicantId !== actor.id)
      fail('NOT_INITIATOR', 'Only the applicant can resubmit.');
    const digest = requestDigest({ values: input.values ?? {} });
    const replay = (db: DatabaseConnection) =>
      this.ctx.transitions.lifecycleReplay(
        db,
        before,
        requestId,
        'resubmit',
        digest,
        input,
      );
    const result = async (outcome: boolean | 'legacy') => ({
      ...(await this.ctx.transitions.result(documentId, Boolean(outcome))),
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
    const outcome = await this.ctx.transitions.confirmAfterRollback(
      () => replay(outside),
      async () => {
        const runId = String(before.runId);
        const source = await this.ctx.store.run(outside, runId);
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
        const model = await this.ctx.data.documentModel(before);
        const values = await prepareRelationValues(
          outside,
          model,
          'resubmit',
          actor,
          jsonObject(input.values),
          JSON.parse(before.data) as JsonObject,
        );
        const prepared = await this.ctx.transitions.prepare(
          model,
          actor,
          actor.id,
        );
        return this.ctx.transitions.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          const prior = await replay(db);
          if (prior) return prior;
          const run = await this.ctx.store.run(db, runId);
          if (
            !run.latest ||
            run.status !== 'returned' ||
            run.revision !== revision ||
            run.initiatorId !== actor.id ||
            !sameId(run.versionId, before.versionId) ||
            !sameId(run.documentId, before.id)
          )
            fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
          if (
            await this.ctx.transitions.request(db, runId, requestId, 'resubmit')
          )
            reused();
          const claimed = await this.ctx.transitions.bump(db, run, revision);
          await this.ctx.data.claimDocument(db, before);
          const current = await this.ctx.data.documentRow(db, documentId);
          this.ctx.data.checkPreparedDocument(current, before);
          const changes = await this.ctx.hooks.startValues(
            tx,
            prepared,
            current,
            values,
            claimed,
          );
          const fired = await this.ctx.transitions.firing(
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
          await this.ctx.transitions.saveRequest(
            db,
            runId,
            requestId,
            'resubmit',
            {},
            this.ctx.clock(),
          );
          return false;
        });
      },
    );
    return result(outcome);
  }

  /**
   * `running` → `returned`, as `settings.withdraw` allows (section 2.2): the round ends and the applicant changes the
   * document and resubmits it, or cancels it. The document has not ended, so no end hook runs.
   */
  public async withdraw(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
  }): Promise<EngineResult> {
    return this.ctx.transitions.documentTransition(
      input,
      'withdraw',
      async (op) => {
        if (op.run.status !== 'running')
          fail(
            'INVALID_DOCUMENT_STATE',
            'Only a running document can be withdrawn.',
            {
              status: op.run.status,
            },
          );
        this.ctx.transitions.requireApplicant(op);
        const reason = await this.withdrawBlocker(op.db, op.run, op.model);
        if (reason)
          fail('WITHDRAW_NOT_ALLOWED', 'The document cannot be withdrawn.', {
            rule: reason,
          });
        await this.ctx.store.event(op, 'withdraw', {});
      },
    );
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
    return (await this.processedRuns(db, [run.id], model))
      ? 'beforeFirstAction'
      : undefined;
  }

  public async hasProcessed(
    db: DatabaseConnection,
    documentId: string,
  ): Promise<boolean> {
    const runs = await db.repository<RunRow>(COLLECTIONS.runs).findMany({
      filter: { documentId },
      select: (s) => s.fields('id', 'status'),
    });
    return (
      runs.some((run) => run.status === 'approved') ||
      (runs.length > 0 &&
        this.processedRuns(
          db,
          runs.map((run) => run.id),
        ))
    );
  }

  private async processedRuns(
    db: DatabaseConnection,
    runIds: (string | number)[],
    model?: FlowModel,
  ): Promise<boolean> {
    const acted = await db.repository<EventRow>(COLLECTIONS.events).exists({
      filter: (f) =>
        f.and([
          f.number('runId').in(runIds),
          f.or(
            [
              ...PROCESSING_ACTIONS,
              ...(this.ctx.options.extensions?.processingEvents ?? []),
            ].map((action) => f.string('action').eq(action)),
          ),
        ]),
    });
    if (acted) return true;
    const types = this.ctx.options.extensions?.nodeTypes;
    if (
      !this.ctx.options.simulateNodes &&
      types &&
      (model
        ? [...model.places.values()].some(
            ({ node }) =>
              node.type === 'plugin' &&
              types.get(node.pluginType)?.hasProcessed,
          )
        : [...types.values()].some((type) => type.hasProcessed))
    ) {
      const rows = await db
        .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
        .findMany({ filter: (f) => f.number('runId').in(runIds) });
      for (const row of rows)
        if (
          !row.ext?.missingAtEntry &&
          (await types.get(row.nodeType)?.hasProcessed?.(db, row))
        )
          return true;
    }
    return false;
  }

  /** `returned` → `withdrawn`: the applicant gives up a document they withdrew or got back; it ends for good. */
  public async cancel(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
    readonly requestId: string;
  }): Promise<EngineResult> {
    return this.ctx.transitions.documentTransition(
      input,
      'cancel',
      async (op) => {
        if (op.run.status !== 'returned')
          fail(
            'INVALID_DOCUMENT_STATE',
            'Only a returned document can be cancelled.',
            {
              status: op.run.status,
            },
          );
        this.ctx.transitions.requireApplicant(op);
        await this.ctx.store.event(op, 'cancel', {});
        await this.ctx.store.setRun(op, {
          status: 'withdrawn',
          endedAt: op.now,
        });
      },
      { status: 'withdrawn', reason: null },
    );
  }

  /**
   * `running` or `returned` → `terminated`: an administrator ends the document with a reason, and the applicant is
   * notified. The route checks `approvalFlows.documents/manage` and says so with `actor.admin`.
   */
  public async terminate(
    input: {
      readonly documentId: string;
      readonly actor: EngineActor;
      readonly requestId: string;
      readonly reason: string;
    },
    source?: string,
  ): Promise<EngineResult> {
    return this.ctx.transitions.documentTransition(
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
        await this.ctx.store.event(op, 'terminate', {
          reason: input.reason,
          ...(source ? { source } : {}),
        });
        if (op.run.status === 'returned')
          await this.ctx.store.setRun(op, {
            status: 'terminated',
            endedAt: op.now,
          });
      },
      {
        status: 'terminated',
        reason: input.reason,
        notify: (op) =>
          this.ctx.transitions.notice(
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
      this.ctx.options.extensions?.commands.get(name) ??
      // Terminating is this engine's own; callers that ran it as an extension command keep working.
      (name === 'terminate'
        ? (_kernel: ApprovalKernel, value: unknown) =>
            this.terminate(value as Parameters<Documents['terminate']>[0])
        : undefined);
    if (!handler)
      fail('FEATURE_UNAVAILABLE', 'Missing document action ' + name);
    return handler(this.ctx.kernel, input) as Promise<Result>;
  }
}
