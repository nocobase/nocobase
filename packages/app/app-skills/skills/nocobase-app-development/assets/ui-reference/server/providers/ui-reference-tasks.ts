import { randomUUID } from 'node:crypto';
import {
  type DatabaseConnection,
  type FilterBuilder,
  RepositoryError,
} from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

export type TaskInput = {
  title: string;
  projectId: string;
  status?: string;
  assignee?: string | null;
  dueDate?: string | null;
  notes?: string | null;
};

export interface TaskListQuery {
  q?: string;
  status?: string;
}

interface TaskRow {
  id: string;
  projectId: string;
  title: string;
  status: string;
  assignee: string | null;
  dueDate: string | null;
  notes: string | null;
  updatedAt: string;
}

/** The tasks of the UI reference's projects: the queue page works them, the relation picker links them to a project. */
export class UiReferenceTaskService {
  constructor(private readonly connection: DatabaseConnection) {}

  private tasks() {
    return this.connection.repository<TaskRow>('uiReferenceTasks');
  }

  /** At most 100 tasks, most recently changed first, each with its project's name for the queue. */
  async list(query: TaskListQuery = {}) {
    const filter =
      query.q || query.status
        ? {
            filter: (f: FilterBuilder) =>
              f.and([
                ...(query.q ? [f.string('title').includes(query.q)] : []),
                ...(query.status ? [f.string('status').eq(query.status)] : []),
              ]),
          }
        : {};
    const [rows, total] = await Promise.all([
      this.tasks().findMany({
        ...filter,
        limit: 100,
        sort: (sort) => [
          sort.field('updatedAt').desc(),
          sort.field('id').asc(),
        ],
      }),
      this.tasks().count(filter),
    ]);
    const names = await this.projectNames(rows.map((row) => row.projectId));
    return {
      data: rows.map((row) => task(row, names.get(row.projectId))),
      meta: { total },
    };
  }

  async get(id: string) {
    const row = await this.tasks().findOne({ filter: { id } });
    if (!row) throw missingTask();
    const names = await this.projectNames([row.projectId]);
    return task(row, names.get(row.projectId));
  }

  async save(input: TaskInput, id?: string) {
    // The project is chosen in a picker; one removed meanwhile rejects the save instead of leaving an orphan.
    if (!(await this.projectNames([input.projectId])).size)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'PROJECT_NOT_FOUND',
        domain: 'examples',
        message: 'The chosen project no longer exists.',
      });
    const values = { ...input, updatedAt: new Date().toISOString() };
    try {
      const saved = id
        ? await this.tasks().updateOne({ filter: { id }, values })
        : await this.tasks().createOne({
            values: { id: randomUUID(), status: 'open', ...values },
          });
      return this.get(saved.record.id);
    } catch (error) {
      if (error instanceof RepositoryError && error.code === 'RECORD_NOT_FOUND')
        throw missingTask();
      throw error;
    }
  }

  /** Moves a task to another status from the queue's detail pane. */
  async setStatus(id: string, status: string) {
    try {
      await this.tasks().updateOne({
        filter: { id },
        values: { status, updatedAt: new Date().toISOString() },
      });
    } catch (error) {
      if (error instanceof RepositoryError && error.code === 'RECORD_NOT_FOUND')
        throw missingTask();
      throw error;
    }
    return this.get(id);
  }

  /** The names of the given projects in one query; a removed project is simply absent. */
  private async projectNames(ids: readonly string[]) {
    const unique = [...new Set(ids)];
    if (!unique.length) return new Map<string, string>();
    const rows = await this.connection
      .repository<{ id: string; name: string }>('uiReferenceProjects')
      .findMany({
        filter: (f) => f.or(unique.map((id) => f.string('id').eq(id))),
        limit: unique.length,
      });
    return new Map(rows.map((row) => [row.id, row.name]));
  }
}

function task(row: TaskRow, projectName: string | undefined) {
  return {
    id: row.id,
    projectId: row.projectId,
    projectName: projectName ?? null,
    title: row.title,
    status: row.status,
    assignee: row.assignee,
    dueDate: row.dueDate,
    notes: row.notes,
    updatedAt: row.updatedAt,
  };
}

function missingTask(): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'TASK_NOT_FOUND',
    domain: 'examples',
    message: 'This task no longer exists.',
  });
}
