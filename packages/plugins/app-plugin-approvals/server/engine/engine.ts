import type { AvailableAction, ExtensionInput } from '../../shared/actions.js';
import { flowCondition, userConditions } from '../../shared/user-scope.js';
import {
  checkPersonFields,
  compatibleDraft,
  prepareRelationValues,
  stampDraftRelations,
} from '../documents/relations.js';
import { markWriteBackRows } from '../documents/write-back.js';
import type { ApprovalExtensionRegistry } from '../spi.js';
import { matchActions } from './actions.js';
import { applicant } from './assignees.js';
import { resolveApprovalScope } from './people.js';

import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';

import type { NodeContext } from '../../shared/hooks.js';
import { COLLECTIONS, lifecycleDefinitionName } from '../../shared/names.js';
import type { HookViolation } from '../code/hook-runtime.js';
import { actionAllowsSet } from '../code/hook-set.js';
import type { CompiledNode, FlowModel } from '../compiler/index.js';
import {
  bindAttachments,
  type AttachmentRow,
} from '../documents/attachments.js';
import { fieldChanges } from '../documents/changes.js';
import {
  checkValues,
  checkWritable,
  storedDocumentValues,
} from '../documents/fields.js';
import type {
  ApprovalLifecycleHooks,
  DocumentFields,
  DocumentRow,
} from '../documents/lifecycle.js';
import { ApprovalFlowsError } from '../errors.js';

import { activePeople } from './people.js';
import {
  sameId,
  type EventAction,
  type EventRow,
  type NodeRunRow,
  type RequestRow,
  type RunRow,
  type TaskRow,
} from './rows.js';

import { fail, reused } from './errors.js';
import { type ApprovalKernel } from './kernel.js';
import { newDocument, requestDigest } from './store.js';
import { jsonObject, titleSnapshots } from './titles.js';
import {
  type ApprovalPrecheckInput,
  type ApprovalPrecheckResult,
  type EngineActor,
  type EngineOptions,
  type EngineResult,
  type HookAction,
  type Operation,
  type PathStep,
  type PeopleSnapshot,
  type PlanItem,
  type RecordValues,
  type TaskAction,
  type TaskActionInput,
  type WorkNode,
} from './types.js';

import { EngineContext } from './context.js';
import type { Transitions } from './transitions.js';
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
  // Keep one instance entry point for both document and task run operations.
  private readonly onRun: Transitions['onRun'];
  public readonly kernel: ApprovalKernel;
  public constructor(options: EngineOptions) {
    this.ctx = new EngineContext(options, {
      snapshot: this.snapshot.bind(this),
      onRun: (...args) => this.onRun(...args),
      documentRow: this.documentRow.bind(this),
      beforeTaskAction: this.beforeTaskAction.bind(this),
      edits: this.edits.bind(this),
      storeValues: this.storeValues.bind(this),
    });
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
    const before = await this.documentRow(outside, documentId);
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
    const prepared = await this.ctx.transitions.prepare(model, actor, actor.id);
    const replayed = await this.ctx.transitions.confirmAfterRollback(
      () => replay(outside),
      () =>
        this.ctx.transitions.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          if (await replay(db)) return true;
          await this.ctx.running.lockStartVersion(db, model);
          await this.claimDocument(db, before);
          const current = await this.documentRow(db, documentId);
          this.checkPreparedDocument(current, before);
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
    const outside = this.ctx.options.database.connection();
    const action = input.submit ? 'submit' : 'draft';
    const digest = requestDigest({
      versionId: input.versionId,
      revision: input.revision,
      values: input.values,
      refKey: input.refKey,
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
    await this.ctx.transitions.transaction(async (tx) => {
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
    return this.ctx.transitions.result(documentId, false);
  }

  /** Deletes an applicant’s draft (api.md section 3). */
  public async removeDraft(input: {
    readonly documentId: string;
    readonly actor: EngineActor;
  }): Promise<undefined> {
    const outside = this.ctx.options.database.connection();
    const before = await this.documentRow(outside, input.documentId);
    if (before.applicantId !== input.actor.id)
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

  /** The version a document's fields follow: the one it is locked to, or the current one for a draft. */
  private async documentModel(document: DocumentRow): Promise<FlowModel> {
    const model =
      document.versionId !== null
        ? await this.ctx.options.definitions.model(document.versionId)
        : await this.ctx.options.definitions.versionFor(document.approvalKey);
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
        values: { updatedAt: this.ctx.clock() },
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
        values: { data, updatedAt: this.ctx.clock() },
      });
    if (updatedCount !== 1)
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
    return { ...document, data };
  }

  private async updateTitle(
    db: DatabaseConnection,
    model: FlowModel,
    document: DocumentRow,
  ): Promise<Pick<DocumentFields, 'title' | 'localizedTitles'>> {
    const applicant = await this.ctx.store.user(db, document.applicantId);
    const titles = titleSnapshots(
      model,
      JSON.parse(document.data) as JsonObject,
      applicant,
      String(document.id),
      this.ctx.options.defaultLocale,
    );
    await db.repository<DocumentFields>(COLLECTIONS.documents).updateMany({
      filter: { id: document.id },
      values: { ...titles, updatedAt: this.ctx.clock() },
    });
    return titles;
  }

  public async snapshot(
    model: FlowModel,
    initiatorId: string,
    extra: readonly string[],
  ): Promise<PeopleSnapshot> {
    const { people } = this.ctx.options;
    const users = new Set([initiatorId, ...extra]);
    const setting = unprovidedSetting(model, this.ctx.options.extensions);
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
            this.ctx.usesScope,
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
            this.ctx.progression.unavailable(node.key, plan.length, error);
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
          this.ctx.options.extensions?.assignees.get(condition.type) ??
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
    const outside = this.ctx.options.database.connection();
    const before = await this.documentRow(outside, documentId);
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
        const model = await this.documentModel(before);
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
          await this.claimDocument(db, before);
          const current = await this.documentRow(db, documentId);
          this.checkPreparedDocument(current, before);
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
    const db = this.ctx.options.database.connection();
    const document = await this.documentRow(db, documentId);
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
      : await this.startable(document.approvalKey, actor.id);
    const named = input.event === 'act' ? this.named(input.action, input) : [];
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
      column,
      actor,
      jsonObject(input.values),
      JSON.parse(document.data) as JsonObject,
      document.status === 'draft',
    );
    try {
      await this.ctx.transitions.transaction(async (tx) => {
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
    const acted = await db.repository<EventRow>(COLLECTIONS.events).exists({
      filter: (f) =>
        f.and([
          f.number('runId').eq(run.id),
          f.or(
            [
              ...PROCESSING_ACTIONS,
              ...(this.ctx.options.extensions?.processingEvents ?? []),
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
        await this.ctx.store.setRun(op, { status: 'withdrawn' });
      },
    );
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
        await this.ctx.store.event(op, 'terminate', { reason: input.reason });
        if (op.run.status === 'returned')
          await this.ctx.store.setRun(op, { status: 'terminated' });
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
      await matchActions(this.ctx.options.actions, db, run, model, actor, tasks)
    ).map((m) => m.view);
  }

  /** Omitting the receipt is reserved for the rollback-only precheck. */
  public async executeAction(
    documentId: string,
    actor: EngineActor,
    input: ExtensionInput,
    requestId?: string,
  ): Promise<EngineResult & { readonly response: JsonObject }> {
    const registry = this.ctx.options.actions;
    const action = registry?.entries.get(input.key);
    if (!registry || !action)
      fail('ACTION_NOT_ALLOWED', 'Unknown approval action.');
    const before = await this.ctx.options.database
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
        const tasks = await this.ctx.store.tasks(op.db, { runId: op.run.id });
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
          await this.ctx.store.event(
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
          await this.ctx.transitions.notice(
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
    return this.ctx.transitions.onDocument(input, 'comment', async (op) => {
      const task = input.taskId
        ? await this.ctx.store.task(op.db, input.taskId)
        : undefined;
      if (task) {
        this.ctx.transitions.requireAssignee(op, task);
        if (!sameId(task.runId, op.run.id) || task.status !== 'pending')
          fail('TASK_NOT_PENDING', 'This task is not pending on this run.');
      }
      await this.ctx.store.event(
        op,
        'comment',
        { comment: input.comment },
        task,
      );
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
      ...(this.ctx.options.extensions?.taskActions
        .get(action)
        ?.people?.(input) ?? []),
    ];
  }

  private isDecision(
    action: TaskAction,
    node: CompiledNode | undefined,
  ): boolean {
    const handler = this.ctx.options.extensions?.taskActions.get(action);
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
    const outside = this.ctx.options.database.connection();
    const rawTask = await outside
      .repository<TaskRow>(COLLECTIONS.tasks)
      .findOne({ filter: { id: taskId } });
    if (!rawTask)
      fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    const [task] = await this.ctx.store.hydrateTasks(outside, [rawTask]);
    const run = await outside
      .repository<RunRow>(COLLECTIONS.runs)
      .findOne({ filter: { id: task.runId } });
    if (!run) fail('TASK_NOT_FOUND', `There is no task ${taskId}.`, { taskId });
    // Permission comes before any receipt, revision or state, so a stranger neither probes
    // other documents' tasks nor contends for their write lock.
    const handler = this.ctx.options.extensions?.taskActions.get(action);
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
      !(await this.ctx.transitions.request(
        outside,
        String(run.id),
        input.requestId,
        action,
      ))
    ) {
      const model = await this.ctx.options.definitions.model(run.versionId);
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
        const current = await this.ctx.store.task(op.db, taskId);
        if (draft)
          this.checkPreparedDocument(
            await this.ctx.transitions.documentOf(op),
            draft.before,
          );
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
    const handler = this.ctx.options.extensions?.taskActions.get(action);
    handler?.authorize?.(task, op.actor);
    if (op.run.status !== 'running')
      fail('INVALID_DOCUMENT_STATE', 'The document is not running.', {
        status: op.run.status,
      });
    const node = op.model.places.get(task.nodeKey)?.node;
    if (node?.type !== 'approve' && node?.type !== 'handle')
      fail('ACTION_NOT_ALLOWED', `Node "${task.nodeKey}" has no such action.`);
    const nodeRun = await this.ctx.store.nodeRun(op.db, task.nodeRunId);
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
      this.ctx.transitions.requireAssignee(op, task);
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
    this.ctx.options.extensions?.taskGuard?.(task, action, op.actor);

    this.ctx.transitions.requireAssignee(op, task);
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
        await this.ctx.store.closeTask(
          op,
          task,
          action === 'approve' ? 'approved' : 'done',
          comment,
        );
        await this.ctx.store.event(
          op,
          hookAction === 'done' ? 'done' : 'approve',
          { comment, ...diff },
          task,
        );
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        return this.ctx.progression.settleNode(op, nodeRun, node);
      case 'reject':
        await this.ctx.store.closeTask(op, task, 'rejected', comment);
        await this.ctx.store.event(op, 'reject', { comment, ...diff }, task);
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        return this.ctx.progression.settleNode(op, nodeRun, node, comment);
      case 'return': {
        const target = input.target!;
        await this.ctx.store.closeTask(op, task, 'returned', comment);
        await this.ctx.store.cancelOpen(op, nodeRun);
        await this.ctx.store.event(
          op,
          'return',
          { comment, target, ...diff },
          task,
        );
        await this.ctx.hooks.afterAct(
          op,
          node,
          nodeRun,
          task,
          hookAction,
          comment,
          input,
        );
        await this.ctx.store.finishNodeRun(op, nodeRun, 'cancelled', null);
        await this.ctx.hooks.afterLeave(op, node, nodeRun, 'returned', target);
        if (target === 'applicant') {
          op.conclusion = 'return';
          return;
        }
        return this.ctx.progression.walk(op, op.model.places.get(target)!.node);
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
    const enabled = await this.ctx.hooks.hasNodeHook(
      op.model,
      node.key,
      'beforeAct',
    );
    const values = (input.values ?? {}) as JsonObject;
    if (!enabled && !decision) return {};
    const document = await this.ctx.transitions.documentOf(op);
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
      ? await this.ctx.hooks.intercept(op.tx, op, document, {
          key: node.key,
          moment: 'beforeAct',
          column: node.key,
          previous,
          edited,
          initialValues: JSON.parse(op.run.initialData) as JsonObject,
          run: op.run.seq,
          now: op.now,
          extra: await this.ctx.hooks.actContext(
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
    if (precheck) return this.ctx.hooks.visibleSet(op.model, node.key, set);
    const after = { ...edited, ...set };
    await checkPersonFields(op.db, op.model, after);
    op.changes = fieldChanges(previous, edited, after);
    op.document = await this.storeValues(op.db, document, after);
    if (op.document.data !== document.data) {
      const titles = await this.updateTitle(op.db, op.model, op.document);
      await this.ctx.store.setRun(op, titles);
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
      const current = await this.ctx.store.task(db, taskId);
      check(current);
      const seen = await this.ctx.transitions.request(
        db,
        runId,
        requestId,
        'markRead',
      );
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
    const lock = await this.ctx.transitions.runLock(runId);
    const result = await this.ctx.transitions.confirmAfterRollback(
      async () =>
        (await replay(this.ctx.options.database.connection())).seen
          ? { replayed: true }
          : undefined,
      () =>
        this.ctx.transitions.transaction(async (tx) => {
          const db = tx.handle as DatabaseConnection;
          await lock(db);
          const { current, seen } = await replay(db);
          if (seen) return { replayed: true };
          const now = this.ctx.clock();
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
            await this.ctx.store.event(
              { db, run, actor, now },
              status,
              {},
              current,
            );
          }
          await this.ctx.transitions.saveRequest(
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
      ...(await this.ctx.transitions.result(
        String(run.documentId),
        result.replayed,
      )),
      taskId,
    };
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
  ): Promise<PathStep[]> {
    return this.ctx.preview.previewPath(
      model,
      record,
      initiatorId,
      from,
      history,
      simulate,
    );
  }
  // ---------------------------------------------------------------------------------------------------------------
  // Checks.

  /** The model a new document of `key` starts on, when `userId` may start it (api.md section 2.3). */
  public async startable(key: string, userId: string): Promise<FlowModel> {
    const db = this.ctx.options.database.connection();
    const settings = await db
      .repository<{ key: string; enabled: boolean }>(COLLECTIONS.settings)
      .findOne({ filter: { key } });
    const model =
      settings?.enabled === true
        ? await this.ctx.options.definitions.versionFor(key, userId)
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
    if (!(await this.ctx.options.people.isActive(userId))) return false;
    if (model.start.allUsers) return true;
    const conditions = userConditions(
      model.start.initiators,
      model.start.users,
      model.start.scope,
      this.ctx.usesScope,
    );
    return (
      await resolveApprovalScope(
        this.ctx.options.people,
        conditions,
        userId,
        'start',
      )
    ).includes(userId);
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
