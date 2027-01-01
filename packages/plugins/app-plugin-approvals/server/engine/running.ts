import { lockFlow } from '../definitions/service.js';

import type {
  DatabaseConnection,
  DatabaseDriverRuntimeContext,
} from '@nocobase/db';
import {
  type EnterStateHookContext,
  type JsonObject,
  type StateHookContext,
} from '@nocobase/lifecycle';

import { COLLECTIONS } from '../../shared/names.js';
import type { FlowModel } from '../compiler/index.js';
import type {
  ApprovalLifecycleTypes,
  DocumentFields,
  DocumentState,
} from '../documents/lifecycle.js';

import {
  OPEN_TASK_STATUSES,
  type EventRow,
  type NodeRunRow,
  type RunRow,
  type RunStatus,
  type TaskRow,
} from './rows.js';

import { fail } from './errors.js';
import { documentNumberKey, takeDocumentNumber } from './numbering.js';
import { templateReference, titleSnapshots } from './titles.js';
import { type EngineActor, type Prepared } from './types.js';

import type { EngineContext } from './context.js';
const RUN_STATUS: Partial<Record<DocumentState, RunStatus>> = {
  approved: 'approved',
  rejected: 'rejected',
  returned: 'returned',
  withdrawn: 'withdrawn',
  terminated: 'terminated',
};

/** A container that is being closed matches and enters nothing more. */
const closing = (): never =>
  fail('INVALID_ARGUMENT', 'The container is closing.');

export class RunningLifecycle {
  public constructor(private readonly ctx: EngineContext) {}
  // ---------------------------------------------------------------------------------------------------------------
  // Lifecycle hooks (section 6).

  public async lockStartVersion(
    db: DatabaseConnection,
    model: FlowModel,
  ): Promise<void> {
    // Submissions of an approval that numbers its documents take turns from the start. Taking the shared lock first and
    // the counter's row later would let two first submissions of a period deadlock.
    if (!model.frozen || model.approval.numbering !== undefined)
      return lockFlow(db, model.key);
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

  public async enterRunning(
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
    const inScope = this.ctx.prepared.getStore();
    const prepared: Prepared = (inScope?.documentId === documentId
      ? inScope.data
      : undefined) ?? {
      model: await this.ctx.options.definitions.model(versionId, db),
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
        !document.ext?.pluginStart?.skipEnabled &&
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
        this.ctx.options.definitions.announce?.(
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
    const applicant = await this.ctx.store.user(db, initiatorId);
    if (previous)
      await runs.updateMany({
        filter: { documentId },
        values: { latest: false },
      });
    // Only the first submission takes a number; the document keeps it through every later round.
    const documentNo =
      resubmit || model.approval.numbering === undefined
        ? (document.documentNo ?? null)
        : await takeDocumentNumber(
            db,
            approvalKey,
            model.approval.numbering,
            context.now,
            this.ctx.options.timeZone,
          );
    const titles = titleSnapshots(
      model,
      record,
      applicant,
      documentId,
      this.ctx.options.defaultLocale,
      documentNo,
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
        documentNo,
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
        ...(documentNo
          ? {
              documentNo,
              documentNoKey: documentNumberKey(approvalKey, documentNo),
            }
          : {}),
        ...titles,
        updatedAt: context.now,
      },
    });
    const actor: EngineActor = prepared.actor ?? {
      id: context.actor.id,
      viaAgent: input['viaAgent'] === true,
    };
    const op = this.ctx.transitions.operation(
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
      documentNo,
      ...titles,
      runId: String(run.id),
    };
    op.action = {
      type: resubmit ? 'resubmit' : 'submit',
      comment: null,
      actorId: op.actor.id,
    };
    op.changes = prepared.changes;
    await this.ctx.store.event(op, resubmit ? 'resubmit' : 'submit', {
      ...(document.ext?.pluginStart
        ? { source: document.ext.pluginStart.source }
        : {}),
      ...(useTemplate && refKey ? { templateRef: refKey } : {}),
      ...(op.changes && Object.keys(op.changes).length
        ? { changes: op.changes }
        : {}),
    });
    context.afterEntry(async () => {
      await this.ctx.hooks.post(op, null, 'afterStart', { resubmit });
      await this.ctx.progression.walk(op, model.nodes[0]);
      await this.ctx.transitions.finish(op);
    });
  }

  /** Withdrawing or terminating closes every active step in the order they were entered. */
  public async leaveRunning(
    context: StateHookContext<ApprovalLifecycleTypes>,
  ): Promise<void> {
    const db = context.tx.handle as DatabaseConnection;
    const runId = context.record.runId ?? context.previous?.runId;
    if (runId === null || runId === undefined) return;
    const status = RUN_STATUS[context.to];
    const withdrawn = context.transition === 'withdraw';
    if (
      (withdrawn || status === 'terminated') &&
      this.ctx.options.extensions?.nodeTypes.size
    ) {
      const rows = await db
        .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
        .findMany({
          filter: { runId, status: 'active' },
          sort: (s) => s.field('id').asc(),
        });
      // As on a return, a container leaves after its child steps closed.
      const children = rows.filter((row) => row.ext?.containerRunId);
      if (children.length)
        await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).updateMany({
          filter: (f) => f.number('id').in(children.map((row) => row.id)),
          values: { status: 'cancelled', endedAt: context.now },
        });
      for (const active of rows)
        if (!active.ext?.missingAtEntry) {
          const plugin = this.ctx.options.extensions.nodeTypes.get(
            active.nodeType,
          );
          if (!this.ctx.options.simulateNodes && plugin?.leave) {
            const model =
              this.ctx.prepared.getStore()?.data.model ??
              (await this.ctx.options.definitions.model(
                String(context.record.versionId),
                db,
              ));
            const node = model.places.get(active.nodeKey)?.node;
            if (node?.type === 'plugin')
              await plugin.leave(
                {
                  nodeRun: active,
                  values: JSON.parse(context.record.data) as JsonObject,
                  db,
                  compiled: node.compiled,
                  documentId: String(context.record.id),
                  initiatorId: context.record.applicantId,
                  afterCommit: (callback) => context.tx.afterCommit(callback),
                  ...(plugin.container && node.container
                    ? {
                        container: {
                          children: () =>
                            this.ctx.progression.children(db, active),
                          matched: closing,
                          enterChildren: closing,
                        },
                      }
                    : {}),
                },
                'cancelled',
              );
          }
        }
    }
    await db.repository<RunRow>(COLLECTIONS.runs).updateMany({
      filter: { id: runId },
      values: {
        ...(status ? { status } : {}),
        ...(status === 'returned'
          ? { revisionCause: withdrawn ? 'withdraw' : 'return' }
          : {}),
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
}
