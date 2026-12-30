import { isDeepStrictEqual } from 'node:util';
import {
  flowCondition,
  userConditions,
  scopeValues,
} from '../../shared/user-scope.js';
import {
  checkPersonFields,
  compatibleDraft,
  stampDraftRelations,
} from '../documents/relations.js';
import { markWriteBackRows } from '../documents/write-back.js';
import type { ApprovalExtensionRegistry } from '../spi.js';
import { applicant } from './assignees.js';
import { resolveApprovalScope } from './people.js';
import type { DatabaseConnection } from '@nocobase/db';
import { type JsonObject } from '@nocobase/lifecycle';
import { COLLECTIONS } from '../../shared/names.js';
import type { FlowModel } from '../compiler/index.js';
import { DocumentAccess } from '../documents/views/context.js';
import type { EngineActor } from './types.js';
import { bindAttachments } from '../documents/attachments.js';
import {
  checkValues,
  checkWritable,
  storedDocumentValues,
} from '../documents/fields.js';
import {
  isPluginDraft,
  type DocumentFields,
  type DocumentRow,
} from '../documents/lifecycle.js';
import { activePeople, peopleOnConnection } from './people.js';
import { fail } from './errors.js';
import { titleSnapshots } from './titles.js';
import {
  type Operation,
  type WorkNode,
  type PeopleSnapshot,
  type PlanItem,
} from './types.js';
import type { EngineContext } from './context.js';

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

const omit = (values: JsonObject, names: readonly string[]): JsonObject =>
  Object.fromEntries(
    Object.entries(values).filter(([name]) => !names.includes(name)),
  );

export class DocumentData {
  public constructor(private readonly ctx: EngineContext) {}
  /** The version a document's fields follow: the one it is locked to, or the current one for a draft. */
  public async documentModel(document: DocumentRow): Promise<FlowModel> {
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
  public async claimDocument(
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

  public checkPreparedDocument(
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

  /**
   * All document values are stored in the approval transaction (D21). `document` is given for one just created: an
   * ordinary draft starts with every value its model requires, and can lose them only in later saves.
   */
  public async saveValues(
    db: DatabaseConnection,
    model: FlowModel,
    documentId: string,
    column: string,
    actor: EngineActor,
    values: JsonObject,
    required: boolean,
    document?: DocumentRow,
    trusted = false,
  ): Promise<DocumentRow> {
    const stored = document === undefined;
    document ??= await this.documentRow(db, documentId);
    const { edited, snapshots } = await this.edits(
      db,
      model,
      document,
      column,
      actor,
      values,
      required,
      trusted,
      stored,
    );
    await checkPersonFields(db, model, edited, snapshots);
    return this.storeValues(
      db,
      document,
      document.status === 'draft'
        ? stampDraftRelations(model, edited, snapshots)
        : edited,
      model,
      snapshots,
    );
  }

  /** Retain only the server-supplied person snapshots that have not been replaced. */
  public trustedPeople(
    document: DocumentRow,
    previous: JsonObject,
  ): JsonObject {
    return Object.fromEntries(
      (document.ext?.trustedPeople ?? []).map((key) => [key, previous[key]]),
    );
  }

  public async edits(
    db: DatabaseConnection,
    model: FlowModel,
    document: DocumentRow,
    column: string,
    actor: EngineActor,
    values: JsonObject,
    required: boolean,
    trusted = false,
    stored = false,
  ): Promise<{
    previous: JsonObject;
    edited: JsonObject;
    snapshots: JsonObject | undefined;
  }> {
    const data = JSON.parse(document.data) as JsonObject;
    const draft =
      document.status === 'draft' ? compatibleDraft(model, data) : undefined;
    const current = draft?.values ?? data;
    // The start paths check applicant input in prepareRelationValues before
    // adding server-owned defaults, including values hidden from the applicant.
    if (!trusted && column !== 'start') checkWritable(model, column, values);
    const patch = await bindAttachments(
      db,
      model,
      String(document.id),
      actor.id,
      values,
      async () => {
        const context = await new DocumentAccess(
          this.ctx.options,
        ).attachmentAccess(db, document, actor, model);
        return context ? context.ids() : new Set<string>();
      },
      trusted,
    );
    // A draft keeps null for a required field the applicant emptied; for the checks that field is missing.
    const merged = { ...current, ...patch };
    const cleared = draft
      ? (model.documentModel.required ?? []).filter(
          (name) => merged[name] === null,
        )
      : [];
    checkValues(model, column, omit(patch, cleared), {
      current: omit(current, cleared),
      required,
      partial: !!draft && (stored || isPluginDraft(document)),
    });
    const normalized = storedDocumentValues(model, patch);
    markWriteBackRows(model, normalized);
    return {
      snapshots: {
        ...this.trustedPeople(document, current),
        ...(trusted ? values : draft?.snapshots),
      },
      previous: current,
      edited: { ...current, ...normalized },
    };
  }

  public async storeEdits(
    op: Operation,
    document: DocumentRow,
    after: JsonObject,
    snapshots?: JsonObject,
  ): Promise<void> {
    op.document = await this.storeValues(
      op.db,
      document,
      after,
      op.model,
      snapshots,
    );
    if (op.document.data !== document.data) {
      const titles = await this.updateTitle(op.db, op.model, op.document);
      await this.ctx.store.setRun(op, titles);
      op.document = { ...op.document, ...titles };
    }
  }

  public async storeValues(
    db: DatabaseConnection,
    document: DocumentRow,
    values: JsonObject,
    model: FlowModel,
    snapshots?: JsonObject,
  ): Promise<DocumentRow> {
    const data = JSON.stringify(values);
    const trustedPeople = Object.keys(snapshots ?? {})
      .filter(
        (key) =>
          model.documentModel.properties[key]?.source?.target === 'users' &&
          values[key] != null &&
          isDeepStrictEqual(values[key], snapshots?.[key]),
      )
      .sort();
    const trustChanged = !isDeepStrictEqual(
      trustedPeople,
      [...(document.ext?.trustedPeople ?? [])].sort(),
    );
    if (data === document.data && !trustChanged) return document;
    const extra = trustChanged
      ? { ext: { ...document.ext, trustedPeople } }
      : {};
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
        values: { data, ...extra, updatedAt: this.ctx.clock() },
      });
    if (updatedCount !== 1)
      fail('DOCUMENT_CHANGED', 'The document changed; refresh it.');
    return { ...document, ...extra, data };
  }

  public async updateTitle(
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
      document.documentNo,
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
    only?: WorkNode,
    db?: DatabaseConnection,
  ): Promise<PeopleSnapshot> {
    const people = db
      ? peopleOnConnection(this.ctx.options.people, db)
      : this.ctx.options.people;
    const users = new Set([initiatorId, ...extra]);
    const setting = unprovidedSetting(model, this.ctx.options.extensions);
    if (setting)
      fail('FEATURE_UNAVAILABLE', 'Missing provider for setting ' + setting);
    const plans = new Map<string, PlanItem[]>();
    const scopes = new Map<string, readonly string[]>();
    const cache = new Map<string, readonly string[]>();
    const enabled = new Set<string>();
    for (const { node } of only ? [{ node: only }] : model.places.values()) {
      if (node.type === 'branch' || node.type === 'plugin') continue;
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
              ...(db ? { db } : {}),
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

  // ---------------------------------------------------------------------------------------------------------------
  // Checks.

  /** The model a new document of `key` starts on, when `userId` may start it (api.md section 2.3). */
  public async startable(
    key: string,
    userId: string,
    plugin?: import('../node-types.js').PluginStart,
  ): Promise<FlowModel> {
    const db = this.ctx.options.database.connection();
    const settings = await db
      .repository<{ key: string; enabled: boolean }>(COLLECTIONS.settings)
      .findOne({ filter: { key } });
    const model =
      plugin?.skipEnabled || settings?.enabled === true
        ? await this.ctx.options.definitions.versionFor(key, userId)
        : undefined;
    if (!model && plugin && (plugin.skipEnabled || settings?.enabled))
      fail(
        'NO_CURRENT_VERSION',
        'This approval requires a validated current version.',
        { key },
      );
    if (!model)
      fail(
        'APPROVAL_DISABLED',
        `Approval "${key}" is disabled or has no current version.`,
        { key },
      );
    for (const { node } of model.places.values())
      if (
        node.type === 'plugin' &&
        !this.ctx.options.extensions?.nodeTypes.has(node.pluginType)
      )
        fail(
          'FEATURE_UNAVAILABLE',
          'Missing approval node type: ' + node.pluginType,
        );
    if (
      !(plugin?.skipInitiator
        ? await this.ctx.options.people.isActive(userId)
        : await this.isInitiator(model, userId))
    )
      fail('NOT_INITIATOR', `You cannot start approval "${key}".`, { key });
    return model;
  }

  /** The active account and its direct role assignments belong to one start-page request. */
  public async initiatorCheck(
    userId: string,
  ): Promise<(model: FlowModel) => Promise<boolean>> {
    const { people, roleScopes, database } = this.ctx.options;
    if (!(await people.isActive(userId))) return async () => false;
    const roles = new Map<string, Set<string>>();
    return async (model) => {
      if (model.start.allUsers) return true;
      const conditions = this.initiatorConditions(model);
      if (
        !people.scopes ||
        !roleScopes ||
        conditions.some((c) => c.type !== 'role' && c.type !== 'users')
      ) {
        return (
          await resolveApprovalScope(people, conditions, userId, 'start')
        ).includes(userId);
      }
      people.scopes.validate(conditions, { subject: true });
      let allowed = scopeValues(conditions, 'users').includes(userId);
      for (const condition of conditions) {
        if (condition.type !== 'role') continue;
        const { scope } = condition.params as { scope: string };
        const source = roleScopes.get(scope);
        if (!source)
          return (
            await resolveApprovalScope(people, conditions, userId, 'start')
          ).includes(userId);
        let held = roles.get(scope);
        if (!held) {
          const value = await source.get(userId, database.connection());
          held = new Set(typeof value === 'string' ? [value] : value);
          roles.set(scope, held);
        }
        if (scopeValues([condition], 'role').some((role) => held.has(role)))
          allowed = true;
      }
      return allowed;
    };
  }

  private initiatorConditions(model: FlowModel) {
    return userConditions(
      model.start.initiators,
      model.start.users,
      model.start.scope,
      this.ctx.usesScope,
    );
  }

  public async isInitiator(model: FlowModel, userId: string): Promise<boolean> {
    if (!(await this.ctx.options.people.isActive(userId))) return false;
    if (model.start.allUsers) return true;
    const conditions = this.initiatorConditions(model);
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
