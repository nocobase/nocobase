import { chunked } from '../../batches.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { DocumentRow, DocumentState } from '../lifecycle.js';
import type { FlowModel } from '../../compiler/index.js';
import { ApprovalFlowsError } from '../../errors.js';
import {
  PARTICIPANT_EVENTS,
  type EventRow,
  type RunRow,
  type TaskRow,
} from '../../engine/rows.js';
import { allColumns, fieldAccess, type VisibleAccess } from '../fields.js';
import {
  type Id,
  type Viewer,
  ACTED,
  applicantColumns,
  bigIntParam,
  fail,
  type ApprovalViewsOptions,
  type Identity,
} from './shared.js';

import type { ApprovalExtensionRegistry } from '../../spi.js';
import { collectAttachments } from '../attachments.js';
import { compatibleDraft } from '../relations.js';
import type { JsonObject } from '@nocobase/lifecycle';

export interface AttachmentAccess {
  model: FlowModel;
  access: ReadonlyMap<string, VisibleAccess>;
  ids: () => Promise<ReadonlySet<string>>;
}
export class DocumentAccess<
  T extends { readonly extensions?: ApprovalExtensionRegistry | undefined },
> {
  public constructor(public readonly options: T) {}

  public async visibleEvents(
    db: DatabaseConnection,
    runs: readonly RunRow[],
    viewer: Viewer,
    after?: Id,
    limit?: number,
  ): Promise<readonly EventRow[]> {
    const events = this.options.extensions?.events;
    // Removed extensions may have written manager-only events. Filter before pagination.
    const visible = new Set<string>(PARTICIPANT_EVENTS);
    visible.add('resolve');
    for (const [name, policy] of events ?? []) {
      if (policy.managersOnly) visible.delete(name);
      else visible.add(name);
    }
    return db.repository<EventRow>(COLLECTIONS.events).findMany({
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
          ...(events?.has('hook_outbox')
            ? []
            : [f.string('action').ne('hook_outbox')]),
          ...(after ? [f.number('id').gt(after)] : []),
        ]),
      sort: (s) => s.field('id').asc(),
      ...(limit ? { limit } : {}),
    });
  }

  public async attachmentAccess(
    db: DatabaseConnection,
    document: DocumentRow,
    viewer: Viewer,
    model: FlowModel | undefined,
  ): Promise<AttachmentAccess | undefined> {
    const runs = await this.runsOf(db, String(document.id));
    const identity = await this.identity(document, runs, viewer, db);
    if (!model) return;
    const pending = identity.tasks.filter(
      (task) =>
        String(task.runId) === String(document.runId) &&
        task.assigneeId === viewer.id &&
        task.status === 'pending',
    );
    const access = this.access(model, document.status, identity, pending);
    // Parallel decisions can give the same person more than one editable node.
    if (document.status === 'running' && pending.length > 1)
      for (const task of pending)
        if (task.kind === 'main' || task.completionMode === 'decision')
          for (const [name, mode] of fieldAccess(model, [], task.nodeKey))
            if (mode !== 'read') access.set(name, mode);
    return {
      model,
      access,
      ids: async () => {
        const ids = new Set<string>();
        const stored = JSON.parse(document.data) as JsonObject;
        const current =
          document.status === 'draft'
            ? compatibleDraft(model, stored).values
            : stored;
        collectAttachments(ids, model, access, current);
        for (const run of runs)
          collectAttachments(
            ids,
            model,
            access,
            JSON.parse(run.initialData) as JsonObject,
          );
        if (runs.length)
          for (const event of await this.visibleEvents(db, runs, viewer)) {
            const { changes } = JSON.parse(event.data) as {
              changes?: JsonObject;
            };
            if (changes) collectAttachments(ids, model, access, changes, true);
          }
        return ids;
      },
    };
  }

  public async identity(
    document: DocumentRow,
    runs: readonly RunRow[],
    viewer: Viewer,
    db: DatabaseConnection,
  ): Promise<Identity> {
    if (viewer.scopedKey)
      return { applicant: false, tasks: [], admin: viewer.canView === true };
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
  public access(
    model: FlowModel,
    status: DocumentState,
    identity: Identity,
    myOpen: readonly TaskRow[],
    selected?: TaskRow,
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
      if (
        (!selected || selected.nodeKey === task.nodeKey) &&
        model.places.has(task.nodeKey)
      )
        read.push(task.nodeKey);
    if (identity.admin) read.push(...allColumns(model));
    return fieldAccess(model, read, write);
  }

  public async enrichTasks<T extends Pick<TaskRow, 'id'>>(
    db: DatabaseConnection,
    tasks: readonly T[],
  ): Promise<Array<T & Pick<TaskRow, 'seat'>>> {
    return this.options.extensions?.seats?.hydrate(db, tasks) ?? [...tasks];
  }

  // ---------------------------------------------------------------------------------------------------------------

  public async runsOf(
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

  public async tasksOf(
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
}

export class ViewContext extends DocumentAccess<ApprovalViewsOptions> {
  /** The statuses of a task its assignee handled, with those an extension's actions close a task with. */
  public acted(): readonly string[] {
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

  public db(): DatabaseConnection {
    return this.options.database.connection();
  }

  /** Groups include closed flows. Only the start page requires submissions to be enabled. */
  public async currentModels(
    selection: 'enabled' | ReadonlySet<string>,
  ): Promise<Map<string, FlowModel>> {
    const result = new Map<string, FlowModel>();
    if (selection !== 'enabled' && !selection.size) return result;
    const current = this.db()
      .query.selectFrom(COLLECTIONS.flows + ' as f')
      .innerJoin(COLLECTIONS.versions + ' as v', 'v.id', 'f.currentVersionId')
      .where('v.state', '=', 'ready')
      .select(['f.key as key', 'v.id as versionId']);
    // Bound both key and version predicates on dialects with small parameter limits.
    const batches =
      selection === 'enabled' ? [undefined] : chunked([...selection]);
    for (const keys of batches) {
      const query = keys
        ? current.where('f.key', 'in', keys)
        : current
            .innerJoin(COLLECTIONS.settings + ' as s', 's.key', 'f.key')
            .where('s.enabled', '=', true)
            .orderBy('f.key', 'asc');
      const rows = await query.execute<{ key: string; versionId: Id }>();
      for (const batch of chunked(rows)) {
        const models = await this.options.definitions.models(
          batch.map((row) => row.versionId),
        );
        for (const row of batch) {
          const model = models.get(String(row.versionId));
          if (model) result.set(row.key, model);
        }
      }
    }
    return result;
  }

  public async visibleDocument(
    db: DatabaseConnection,
    documentId: string,
    viewer: Viewer,
  ): Promise<DocumentRow> {
    if (viewer.scopedKey && !viewer.canView)
      fail(
        'PERMISSION_DENIED',
        'The approvalFlows.documents/view permission is required.',
      );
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
}
