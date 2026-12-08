import { randomUUID } from 'node:crypto';
import {
  type DatabaseConnection,
  type FilterBuilder,
  RepositoryError,
} from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

export type ProjectInput = {
  name: string;
  /** Only when creating, and only an initial status; afterwards a transition changes it. */
  status?: string;
  owner?: string | null;
  dueDate?: string | null;
  amount?: number | null;
  description?: string | null;
  /** The uploaded files the project keeps; any other file it had is unlinked. */
  fileIds?: string[];
};

export type ProjectSettings = {
  defaultStatus: string;
  exportPrefix: string;
  /** Unset until someone saves it; the list points to the settings meanwhile. */
  defaultOwner: string | null;
};

/**
 * The project status flow, defined in code: each transition, the statuses it leaves and the one it reaches. The
 * client draws the same list (`model.ts`); keep both in step. Approvals are not a status flow: they belong to the
 * workflow plugin.
 */
export const PROJECT_TRANSITIONS = [
  { name: 'start', from: ['planning'], to: 'active' },
  { name: 'complete', from: ['active'], to: 'done' },
  { name: 'cancel', from: ['planning', 'active'], to: 'cancelled' },
  { name: 'reopen', from: ['done'], to: 'active' },
  { name: 'restore', from: ['cancelled'], to: 'planning' },
] as const;
export type ProjectTransition = (typeof PROJECT_TRANSITIONS)[number]['name'];

export interface ProjectListQuery {
  q?: string;
  status?: string;
  /** Only projects a picker may offer: cancelled ones are left out. */
  selectable?: boolean;
  /** Comma-separated project ids: only these, such as a batch edit's selection. */
  ids?: string;
  sort?: 'name' | 'dueDate' | 'amount';
  order?: 'asc' | 'desc';
}

/** The rows as the migration stores them. */
interface ProjectRow {
  id: string;
  name: string;
  status: string;
  owner: string | null;
  dueDate: string | null;
  /** A decimal: some dialects answer it as a string. */
  amount: number | string | null;
  description: string | null;
}
interface AttachmentRow {
  id: string;
  projectId: string;
  name: string;
  size: number;
  content: string;
  createdAt: string;
}
interface ExportRow {
  id: string;
  projectId: string;
  status: string;
  processed: number;
  total: number | null;
  createdAt: string;
}
type SettingsRow = ProjectSettings & { id: string };
interface StatusChangeRow {
  id: string;
  projectId: string;
  fromStatus: string | null;
  toStatus: string;
  transition: string;
  actorName: string;
  createdAt: string;
}
/** An uploaded file as its file collection stores it. */
export interface ProjectFileRow {
  id: string;
  disk: string;
  key: string;
  filename: string;
  ext: string;
  mimeType: string;
  size: number | string;
  createdAt: string | Date;
  updatedAt: string | Date;
  projectId: string | null;
}
interface BudgetLineRow {
  id: string;
  projectId: string;
  position: number;
  item: string;
  /** Decimals: some dialects answer them as strings. */
  quantity: number | string;
  unitPrice: number | string;
}
interface DraftRow {
  userId: string;
  step: number;
  values: string;
  updatedAt: string;
}

export type BudgetLineInput = {
  item: string;
  quantity: number;
  unitPrice: number;
};

/** What a project wizard has collected so far; every field may still be empty. */
export type DraftInput = {
  step: number;
  values: Record<string, unknown>;
};

export type BatchInput = {
  ids: string[];
  /** Exactly one field, the same for every selected project. Status is not one: it changes by transition. */
  values: { owner: string | null } | { dueDate: string | null };
};

/** The module has one settings row; reading before the first save answers these. */
const DEFAULT_SETTINGS: ProjectSettings = {
  defaultStatus: 'planning',
  exportPrefix: 'project',
  defaultOwner: null,
};
const SETTINGS_ID = 'default';
/** The most lines one budget holds; the route rejects more. */
export const MAX_BUDGET_LINES = 50;

export class UiReferenceService {
  constructor(private readonly connection: DatabaseConnection) {}

  private projects() {
    return this.connection.repository<ProjectRow>('uiReferenceProjects');
  }

  async list(query: ProjectListQuery = {}) {
    const filter =
      query.q || query.status || query.selectable || query.ids
        ? {
            filter: (f: FilterBuilder) =>
              f.and([
                ...(query.q ? [f.string('name').includes(query.q)] : []),
                ...(query.status ? [f.string('status').eq(query.status)] : []),
                ...(query.selectable
                  ? [f.string('status').ne('cancelled')]
                  : []),
                ...(query.ids
                  ? [
                      f.or(
                        query.ids.split(',').map((id) => f.string('id').eq(id)),
                      ),
                    ]
                  : []),
              ]),
          }
        : {};
    const [rows, total] = await Promise.all([
      this.projects().findMany({
        ...filter,
        limit: 100,
        sort: (sort) =>
          query.sort
            ? [
                query.order === 'desc'
                  ? sort.field(query.sort).desc()
                  : sort.field(query.sort).asc(),
                sort.field('id').asc(),
              ]
            : [sort.field('id').asc()],
      }),
      this.projects().count(filter),
    ]);
    return { data: rows.map(project), meta: { total } };
  }

  async get(id: string) {
    const row = await this.projects().findOne({ filter: { id } });
    if (!row) throw missingProject();
    return project(row);
  }

  /**
   * Creates or updates a project and links its uploaded files. A new project starts at the settings' default status
   * and owner unless the input names them, and its history starts with that status.
   */
  async save({ fileIds, ...input }: ProjectInput, id?: string, actorName = '') {
    try {
      let saved;
      if (id)
        saved = await this.projects().updateOne({
          filter: { id },
          values: input,
        });
      else {
        const settings = await this.settings();
        saved = await this.projects().createOne({
          values: {
            id: randomUUID(),
            ...input,
            owner: input.owner ?? settings.defaultOwner,
            status: input.status ?? settings.defaultStatus,
          },
        });
        await this.recordChange(
          saved.record.id,
          null,
          saved.record.status,
          'create',
          actorName,
        );
      }
      if (fileIds) await this.linkFiles(saved.record.id, fileIds);
      return project(saved.record);
    } catch (error) {
      if (error instanceof RepositoryError && error.code === 'RECORD_NOT_FOUND')
        throw missingProject();
      throw error;
    }
  }

  async settings(): Promise<ProjectSettings> {
    const row = await this.connection
      .repository<SettingsRow>('uiReferenceSettings')
      .findOne({ filter: { id: SETTINGS_ID } });
    return row
      ? {
          defaultStatus: row.defaultStatus,
          exportPrefix: row.exportPrefix,
          defaultOwner: row.defaultOwner ?? null,
        }
      : DEFAULT_SETTINGS;
  }

  /** Saves the fields one settings card sends; the others keep their values. */
  async saveSettings(input: Partial<ProjectSettings>) {
    const repository = this.connection.repository<SettingsRow>(
      'uiReferenceSettings',
    );
    const values = { ...(await this.settings()), ...input };
    if (await repository.findOne({ filter: { id: SETTINGS_ID } }))
      await repository.updateOne({ filter: { id: SETTINGS_ID }, values });
    else await repository.createOne({ values: { id: SETTINGS_ID, ...values } });
    return values;
  }

  /** The project's files, newest first, without their contents. */
  async listAttachments(projectId: string) {
    await this.get(projectId);
    const rows = await this.connection
      .repository<AttachmentRow>('uiReferenceAttachments')
      .findMany({
        filter: { projectId },
        limit: 50,
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').asc(),
        ],
      });
    return rows.map(({ id, name, size, createdAt }) => ({
      id,
      name,
      size,
      createdAt,
    }));
  }

  async attachmentFile(projectId: string, attachmentId: string) {
    const row = await this.connection
      .repository<AttachmentRow>('uiReferenceAttachments')
      .findOne({ filter: { id: attachmentId, projectId } });
    if (!row)
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'ATTACHMENT_NOT_FOUND',
        domain: 'examples',
        message: 'This file no longer exists.',
      });
    return row;
  }

  /** Records a queued export of an existing project; the job fills it in. */
  async createExport(projectId: string) {
    await this.get(projectId);
    const saved = await this.connection
      .repository<ExportRow>('uiReferenceExports')
      .createOne({
        values: {
          id: randomUUID(),
          projectId,
          status: 'queued',
          processed: 0,
          total: null,
          createdAt: new Date().toISOString(),
        },
      });
    return saved.record;
  }

  /** The project's latest exports, newest first. */
  async listExports(projectId: string) {
    await this.get(projectId);
    return this.connection
      .repository<ExportRow>('uiReferenceExports')
      .findMany({
        filter: { projectId },
        limit: 5,
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').asc(),
        ],
      });
  }

  /**
   * The export job's work: one section of the project at a time, each recorded as processed so the page shows real
   * progress, then the CSV file attached to the project. A project removed meanwhile fails the export.
   */
  async runExport(
    exportId: string,
    reportProgress: (percent: number) => Promise<void>,
  ) {
    const exports = this.connection.repository<ExportRow>('uiReferenceExports');
    const record = await exports.findOne({ filter: { id: exportId } });
    if (!record) return;
    const row = await this.projects().findOne({
      filter: { id: record.projectId },
    });
    if (!row) {
      await exports.updateOne({
        filter: { id: exportId },
        values: { status: 'failed' },
      });
      return;
    }
    const value = project(row);
    const sections = [
      ['Name', value.name],
      ['Status', value.status],
      ['Owner', value.owner ?? ''],
      ['Due date', value.dueDate ?? ''],
      ['Amount', value.amount === null ? '' : value.amount.toFixed(2)],
      ['Description', value.description ?? ''],
    ];
    await exports.updateOne({
      filter: { id: exportId },
      values: { status: 'running', processed: 0, total: sections.length },
    });
    for (let index = 0; index < sections.length; index += 1) {
      await exports.updateOne({
        filter: { id: exportId },
        values: { processed: index + 1 },
      });
      await reportProgress(((index + 1) / sections.length) * 100);
    }
    const { exportPrefix } = await this.settings();
    const content = sections
      .map((cells) => cells.map(csvCell).join(','))
      .join('\n');
    await this.connection
      .repository<AttachmentRow>('uiReferenceAttachments')
      .createOne({
        values: {
          id: randomUUID(),
          projectId: value.id,
          name: `${exportPrefix}-${value.id.slice(0, 8)}.csv`,
          size: Buffer.byteLength(content),
          content,
          createdAt: new Date().toISOString(),
        },
      });
    await exports.updateOne({
      filter: { id: exportId },
      values: { status: 'completed' },
    });
  }

  /** A project's budget lines in their order, with the total the project's amount is set to on save. */
  async budget(projectId: string) {
    const owner = await this.get(projectId);
    const rows = await this.connection
      .repository<BudgetLineRow>('uiReferenceBudgetLines')
      .findMany({
        filter: { projectId },
        limit: MAX_BUDGET_LINES,
        sort: (sort) => [sort.field('position').asc()],
      });
    const lines = rows.map(budgetLine);
    return { project: owner, lines, total: budgetTotal(lines) };
  }

  /**
   * Replaces every line of the project's budget and sets the project's amount to their total, in one transaction
   * (the route runs the service on it), so the header and the lines never disagree.
   */
  async saveBudget(projectId: string, input: BudgetLineInput[]) {
    await this.get(projectId);
    const lines = this.connection.repository<BudgetLineRow>(
      'uiReferenceBudgetLines',
    );
    await lines.deleteMany({ filter: { projectId } });
    for (const [position, line] of input.entries())
      await lines.createOne({
        values: { id: randomUUID(), projectId, position, ...line },
      });
    const total = budgetTotal(input);
    await this.projects().updateOne({
      filter: { id: projectId },
      values: { amount: input.length ? total : null },
    });
    return this.budget(projectId);
  }

  /**
   * Sets one field on every selected project that still exists. A project removed meanwhile is reported back by id
   * rather than failing the others.
   */
  async batchUpdate(input: BatchInput) {
    const ids = [...new Set(input.ids)];
    const found = await this.projects().findMany({
      filter: (f) => f.or(ids.map((id) => f.string('id').eq(id))),
      limit: ids.length,
    });
    const existing = new Set(found.map((row) => row.id));
    if (existing.size)
      await this.projects().updateMany({
        filter: (f) => f.or([...existing].map((id) => f.string('id').eq(id))),
        values: input.values,
      });
    return {
      updated: existing.size,
      missing: ids.filter((id) => !existing.has(id)),
    };
  }

  /**
   * The overview page's numbers in a fixed number of queries, whatever the data size: projects and their amounts per
   * status, tasks per status, and the five open projects due next.
   */
  async overview() {
    const [projectGroups, taskGroups, dueNext] = await Promise.all([
      this.projects().groupBy({
        by: ['status'] as const,
        aggregate: (a) => ({ count: a.count(), amount: a.sum('amount') }),
      }),
      this.connection
        .repository<{ id: string; status: string }>('uiReferenceTasks')
        .groupBy({
          by: ['status'] as const,
          aggregate: (a) => ({ count: a.count() }),
        }),
      this.projects().findMany({
        filter: (f) =>
          f.and([
            f.string('status').ne('done'),
            f.string('status').ne('cancelled'),
            f.string('dueDate').notEmpty(),
          ]),
        limit: 5,
        sort: (sort) => [sort.field('dueDate').asc(), sort.field('id').asc()],
      }),
    ]);
    return {
      projects: projectGroups.map((group) => ({
        status: String(group.status),
        count: Number(group.count),
        amount: group.amount === null ? 0 : Number(group.amount),
      })),
      tasks: taskGroups.map((group) => ({
        status: String(group.status),
        count: Number(group.count),
      })),
      dueNext: dueNext.map(project),
    };
  }

  private drafts() {
    return this.connection.repository<DraftRow>('uiReferenceDrafts');
  }

  /** The person's unfinished project wizard, or null. */
  async draft(userId: string) {
    const row = await this.drafts().findOne({ filter: { userId } });
    return row
      ? {
          step: row.step,
          values: JSON.parse(row.values) as Record<string, unknown>,
          updatedAt: row.updatedAt,
        }
      : null;
  }

  async saveDraft(userId: string, input: DraftInput) {
    const values = {
      step: input.step,
      values: JSON.stringify(input.values),
      updatedAt: new Date().toISOString(),
    };
    if (await this.drafts().findOne({ filter: { userId } }))
      await this.drafts().updateOne({ filter: { userId }, values });
    else await this.drafts().createOne({ values: { userId, ...values } });
    return this.draft(userId);
  }

  async deleteDraft(userId: string) {
    await this.drafts().deleteMany({ filter: { userId } });
  }

  /** Creates the project the wizard collected and removes the draft in the same transaction. */
  async completeDraft(userId: string, input: ProjectInput, actorName: string) {
    const created = await this.save(input, undefined, actorName);
    await this.deleteDraft(userId);
    return created;
  }

  /**
   * Moves a project along the status flow. A transition that does not start from the current status is refused, so
   * two people acting on the same project cannot both move it; every move is added to the history.
   */
  async transition(id: string, name: ProjectTransition, actorName: string) {
    const current = await this.get(id);
    const transition = PROJECT_TRANSITIONS.find((item) => item.name === name)!;
    if (!(transition.from as readonly string[]).includes(current.status))
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'TRANSITION_NOT_ALLOWED',
        domain: 'examples',
        message: 'This project has moved on; reload it to see its status.',
      });
    // The current status is part of the filter: a concurrent move leaves nothing to update.
    const result = await this.projects().updateMany({
      filter: { id, status: current.status },
      values: { status: transition.to },
    });
    if (result.updatedCount !== 1)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'TRANSITION_NOT_ALLOWED',
        domain: 'examples',
        message: 'This project has moved on; reload it to see its status.',
      });
    await this.recordChange(id, current.status, transition.to, name, actorName);
    return this.get(id);
  }

  /** The project's status changes, newest first. */
  async history(projectId: string) {
    await this.get(projectId);
    const rows = await this.connection
      .repository<StatusChangeRow>('uiReferenceStatusChanges')
      .findMany({
        filter: { projectId },
        limit: 50,
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').desc(),
        ],
      });
    return rows.map(({ projectId: _project, ...change }) => change);
  }

  private async recordChange(
    projectId: string,
    fromStatus: string | null,
    toStatus: string,
    transition: string,
    actorName: string,
  ) {
    await this.connection
      .repository<StatusChangeRow>('uiReferenceStatusChanges')
      .createOne({
        values: {
          id: randomUUID(),
          projectId,
          fromStatus,
          toStatus,
          transition,
          actorName,
          createdAt: new Date().toISOString(),
        },
      });
  }

  private files() {
    return this.connection.repository<ProjectFileRow>(
      'uiReferenceProjectFiles',
    );
  }

  /** The files uploaded to the project, oldest first; the route adds each file's content URL. */
  async projectFiles(projectId: string) {
    await this.get(projectId);
    return this.files().findMany({
      filter: { projectId },
      limit: 20,
      sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
    });
  }

  /**
   * Links the given uploads to the project and unlinks the project's other files. Only a file no project owns yet,
   * or one this project already owns, can be linked, so a known file id cannot move another project's file.
   */
  private async linkFiles(projectId: string, fileIds: readonly string[]) {
    const keep = [...new Set(fileIds)];
    const owned = await this.files().findMany({
      filter: { projectId },
      limit: 100,
    });
    const drop = owned.filter((file) => !keep.includes(file.id));
    if (drop.length)
      await this.files().updateMany({
        filter: (f) => f.or(drop.map((file) => f.string('id').eq(file.id))),
        values: { projectId: null },
      });
    if (keep.length)
      await this.files().updateMany({
        filter: (f) =>
          f.and([
            f.or(keep.map((id) => f.string('id').eq(id))),
            f.or([
              f.string('projectId').empty(),
              f.string('projectId').eq(projectId),
            ]),
          ]),
        values: { projectId },
      });
  }
}

/** A project as the API answers it: the amount as a number. */
function project(row: ProjectRow) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    owner: row.owner,
    dueDate: row.dueDate,
    amount: row.amount === null ? null : Number(row.amount),
    description: row.description,
  };
}

function budgetLine(row: BudgetLineRow) {
  return {
    id: row.id,
    item: row.item,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unitPrice),
  };
}

/** The sum of quantity × unit price, counted in cents so no floating point noise reaches the amount. */
export function budgetTotal(lines: readonly BudgetLineInput[]): number {
  const cents = lines.reduce(
    (sum, line) =>
      sum +
      Math.round(
        (Math.round(line.quantity * 100) * Math.round(line.unitPrice * 100)) /
          100,
      ),
    0,
  );
  return cents / 100;
}

/** One CSV cell, quoted, with a leading formula character neutralized for spreadsheet programs. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/u.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

function missingProject(): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'PROJECT_NOT_FOUND',
    domain: 'examples',
    message: 'This project no longer exists.',
  });
}
