import { randomUUID } from 'node:crypto';
import {
  type DatabaseConnection,
  type FilterBuilder,
  RepositoryError,
} from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

export type ProjectInput = {
  name: string;
  status?: string;
  owner?: string | null;
  dueDate?: string | null;
  amount?: number | null;
  description?: string | null;
};

export type ProjectSettings = {
  defaultStatus: string;
  exportPrefix: string;
};

export interface ProjectListQuery {
  q?: string;
  status?: string;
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

/** The module has one settings row; reading before the first save answers these. */
const DEFAULT_SETTINGS: ProjectSettings = {
  defaultStatus: 'planning',
  exportPrefix: 'project',
};
const SETTINGS_ID = 'default';

export class UiReferenceService {
  constructor(private readonly connection: DatabaseConnection) {}

  private projects() {
    return this.connection.repository<ProjectRow>('uiReferenceProjects');
  }

  async list(query: ProjectListQuery = {}) {
    const filter =
      query.q || query.status
        ? {
            filter: (f: FilterBuilder) =>
              f.and([
                ...(query.q ? [f.string('name').includes(query.q)] : []),
                ...(query.status ? [f.string('status').eq(query.status)] : []),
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

  async save(input: ProjectInput, id?: string) {
    try {
      // A create without a status starts at the settings' default; an update without one keeps it.
      const saved = id
        ? await this.projects().updateOne({ filter: { id }, values: input })
        : await this.projects().createOne({
            values: {
              id: randomUUID(),
              ...input,
              status: input.status ?? (await this.settings()).defaultStatus,
            },
          });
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
      ? { defaultStatus: row.defaultStatus, exportPrefix: row.exportPrefix }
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
