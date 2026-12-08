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
  dueDate?: string | null;
  description?: string | null;
};

export type ProjectSettings = {
  defaultStatus: string;
  exportPrefix: string;
};

/** The module has one settings row; reading before the first save answers these. */
const DEFAULT_SETTINGS: ProjectSettings = {
  defaultStatus: 'planning',
  exportPrefix: 'project',
};
const SETTINGS_ID = 'default';

/** The rows as the migrations store them. */
interface ProjectRow {
  id: string;
  name: string;
  status: string;
  dueDate: string | null;
  description: string | null;
}
type SettingsRow = ProjectSettings & { id: string };
interface ExportRow {
  id: string;
  projectId: string;
  status: string;
  processed: number;
  total: number | null;
  fileName: string | null;
  content: string | null;
  createdAt: string;
}

export class SkillProjectsService {
  constructor(private readonly connection: DatabaseConnection) {}
  async list(
    query: {
      q?: string;
      status?: string;
      sort?: 'name' | 'dueDate';
      order?: 'asc' | 'desc';
    } = {},
  ) {
    const repository = this.connection.repository('skillProjects');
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
    const [data, total] = await Promise.all([
      repository.findMany({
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
      repository.count(filter),
    ]);
    return { data, meta: { total } };
  }
  /** Counts for the page's metric; independent of the list's search. */
  async summary() {
    return {
      total: await this.connection.repository('skillProjects').count(),
    };
  }
  async remove(id: string) {
    try {
      await this.connection
        .repository('skillProjects')
        .deleteOne({ filter: { id } });
    } catch (error) {
      if (error instanceof RepositoryError && error.code === 'RECORD_NOT_FOUND')
        throw missingProject();
      throw error;
    }
    // A project's exports go with it, in the same transaction.
    await this.connection
      .repository<ExportRow>('skillProjectExports')
      .deleteMany({ filter: { projectId: id } });
    return { id };
  }
  async get(id: string) {
    const record = await this.connection
      .repository('skillProjects')
      .findOne({ filter: { id } });
    if (!record) throw missingProject();
    return record;
  }
  async save(input: ProjectInput, id?: string) {
    const repository = this.connection.repository('skillProjects');
    try {
      // A create without a status starts at the settings' default; an update without one keeps it.
      const saved = id
        ? await repository.updateOne({ filter: { id }, values: input })
        : await repository.createOne({
            values: {
              id: randomUUID(),
              ...input,
              status: input.status ?? (await this.settings()).defaultStatus,
            },
          });
      return saved.record;
    } catch (error) {
      if (error instanceof RepositoryError && error.code === 'RECORD_NOT_FOUND')
        throw missingProject();
      throw error;
    }
  }
  async settings(): Promise<ProjectSettings> {
    const row = await this.connection
      .repository<SettingsRow>('skillProjectSettings')
      .findOne({ filter: { id: SETTINGS_ID } });
    return row
      ? { defaultStatus: row.defaultStatus, exportPrefix: row.exportPrefix }
      : DEFAULT_SETTINGS;
  }
  /** Saves the fields one settings card sends; the others keep their values. */
  async saveSettings(
    input: Partial<ProjectSettings>,
  ): Promise<ProjectSettings> {
    const repository = this.connection.repository<SettingsRow>(
      'skillProjectSettings',
    );
    const values = { ...(await this.settings()), ...input };
    const existing = await repository.findOne({ filter: { id: SETTINGS_ID } });
    if (existing)
      await repository.updateOne({ filter: { id: SETTINGS_ID }, values });
    else await repository.createOne({ values: { id: SETTINGS_ID, ...values } });
    return values;
  }
  /** Records a queued export of an existing project; the job fills it in. */
  async createExport(projectId: string) {
    await this.get(projectId);
    const saved = await this.connection
      .repository<ExportRow>('skillProjectExports')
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
    return exportSummary(saved.record);
  }
  /** The project's latest exports, newest first, without their file contents. */
  async listExports(projectId: string) {
    await this.get(projectId);
    const rows = await this.connection
      .repository<ExportRow>('skillProjectExports')
      .findMany({
        filter: { projectId },
        limit: 5,
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('id').asc(),
        ],
      });
    return rows.map(exportSummary);
  }
  async exportFile(projectId: string, exportId: string) {
    const row = await this.connection
      .repository<ExportRow>('skillProjectExports')
      .findOne({ filter: { id: exportId, projectId } });
    if (!row?.fileName || row.status !== 'completed')
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'PROJECT_EXPORT_NOT_FOUND',
        domain: 'examples',
        message: 'This export has no file.',
      });
    return { fileName: row.fileName, content: row.content ?? '' };
  }
  /**
   * The export job's work: four sections of the project, each recorded as processed so the page shows real
   * progress, then the CSV file. A project removed meanwhile fails the export.
   */
  async runExport(
    exportId: string,
    reportProgress: (percent: number) => Promise<void>,
  ) {
    const exports = this.connection.repository<ExportRow>(
      'skillProjectExports',
    );
    const record = await exports.findOne({ filter: { id: exportId } });
    if (!record) return;
    const project = await this.connection
      .repository<ProjectRow>('skillProjects')
      .findOne({ filter: { id: record.projectId } });
    if (!project) {
      await exports.updateOne({
        filter: { id: exportId },
        values: { status: 'failed' },
      });
      return;
    }
    const sections = [
      ['Name', project.name],
      ['Status', project.status],
      ['Due date', project.dueDate ?? ''],
      ['Description', project.description ?? ''],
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
    await exports.updateOne({
      filter: { id: exportId },
      values: {
        status: 'completed',
        fileName: `${exportPrefix}-${project.id.slice(0, 8)}.csv`,
        content: sections.map((row) => row.map(csvCell).join(',')).join('\n'),
      },
    });
  }
}

/** One CSV cell, quoted, with a leading formula character neutralized for spreadsheet programs. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/u.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** An export as the API answers it, without its file contents. */
function exportSummary(row: ExportRow) {
  return {
    id: row.id,
    status: row.status,
    processed: row.processed,
    total: row.total,
    fileName: row.fileName,
    createdAt: row.createdAt,
  };
}

function missingProject(): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'PROJECT_NOT_FOUND',
    domain: 'examples',
    message: 'This project no longer exists.',
  });
}
