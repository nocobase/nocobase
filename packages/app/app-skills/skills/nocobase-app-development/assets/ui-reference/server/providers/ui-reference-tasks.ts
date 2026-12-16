import { randomUUID } from 'node:crypto';
import {
  type DatabaseConnection,
  type FilterBuilder,
  RepositoryError,
} from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

/**
 * The role people need to be assigned a task: a Permission Set in the application's `app` role scope, created by
 * the installation seed. The task dialog's setup hint checks the same scope and key.
 */
export const ASSIGNEE_ROLE = { scope: 'app', key: 'ui-reference-member' };

export type TaskInput = {
  title: string;
  projectId: string;
  /** The other projects the task also affects. */
  relatedProjectIds?: string[];
  status?: string;
  assigneeId?: string | null;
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
  assigneeId: string | null;
  assignee: string | null;
  dueDate: string | null;
  notes: string | null;
  updatedAt: string;
}
interface LinkRow {
  id: string;
  taskId: string;
  projectId: string;
}
interface ProjectNameRow {
  id: string;
  name: string;
  status: string;
}

/** The tasks of the UI reference's projects: the queue page works them, the relation pickers link them. */
export class UiReferenceTaskService {
  constructor(private readonly connection: DatabaseConnection) {}

  private tasks() {
    return this.connection.repository<TaskRow>('uiReferenceTasks');
  }

  private links() {
    return this.connection.repository<LinkRow>('uiReferenceTaskLinks');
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
      data: rows.map((row) => ({
        ...task(row, names.get(row.projectId)),
        // The queue shows no linked projects; the detail reads them.
        relatedProjects: [],
      })),
      meta: { total },
    };
  }

  async get(id: string) {
    const row = await this.tasks().findOne({ filter: { id } });
    if (!row) throw missingTask();
    const links = await this.links().findMany({
      filter: { taskId: id },
      limit: 20,
    });
    const names = await this.projectNames([
      row.projectId,
      ...links.map((link) => link.projectId),
    ]);
    return {
      ...task(row, names.get(row.projectId)),
      // A linked project removed meanwhile drops out of the list.
      relatedProjects: links.flatMap((link) => {
        const name = names.get(link.projectId);
        return name ? [{ id: link.projectId, name }] : [];
      }),
    };
  }

  async save(
    { relatedProjectIds, assigneeId, ...input }: TaskInput,
    id?: string,
  ) {
    const related = [...new Set(relatedProjectIds ?? [])].filter(
      (projectId) => projectId !== input.projectId,
    );
    // Chosen in pickers that offer no cancelled project; one cancelled or removed meanwhile rejects the save.
    const projects = await this.projectNames([input.projectId, ...related], {
      selectable: true,
    });
    if (
      [input.projectId, ...related].some(
        (projectId) => !projects.has(projectId),
      )
    )
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'PROJECT_NOT_AVAILABLE',
        domain: 'examples',
        message: 'A chosen project no longer exists or was cancelled.',
      });
    // The assignee must still hold the role; their current name is kept with the task.
    const assignee = assigneeId
      ? (await this.assignees({ id: assigneeId }))[0]
      : undefined;
    if (assigneeId && !assignee)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'ASSIGNEE_NOT_AVAILABLE',
        domain: 'examples',
        message: 'The chosen person can no longer be assigned tasks.',
      });
    const values = {
      ...input,
      assigneeId: assignee?.id ?? null,
      assignee: assignee?.name ?? null,
      updatedAt: new Date().toISOString(),
    };
    let taskId: string;
    try {
      const saved = id
        ? await this.tasks().updateOne({ filter: { id }, values })
        : await this.tasks().createOne({
            values: { id: randomUUID(), status: 'open', ...values },
          });
      taskId = saved.record.id;
    } catch (error) {
      if (error instanceof RepositoryError && error.code === 'RECORD_NOT_FOUND')
        throw missingTask();
      throw error;
    }
    await this.links().deleteMany({ filter: { taskId } });
    for (const projectId of related)
      await this.links().createOne({
        values: { id: randomUUID(), taskId, projectId },
      });
    return this.get(taskId);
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

  /**
   * The people a task can be assigned to: enabled users holding the assignee role, whose name contains `q`, at most
   * 20. The role is the server's filter; the picker shows no control for it.
   */
  async assignees({ q, id }: { q?: string; id?: string } = {}) {
    const assignments = await this.connection
      .repository<{
        permissionSetKey: string;
        subjectType: string;
        subjectId: string;
      }>('authorizationPermissionSetAssignments')
      .findMany({
        filter: {
          permissionSetKey: ASSIGNEE_ROLE.key,
          subjectType: 'user',
          ...(id ? { subjectId: id } : {}),
        },
        limit: 1000,
      });
    const ids = [...new Set(assignments.map((row) => row.subjectId))];
    if (!ids.length) return [];
    const users = await this.connection
      .repository<{ id: string; name: string; email: string }>('user')
      .findMany({
        filter: (f) =>
          f.and([
            f.or(ids.map((userId) => f.string('id').eq(userId))),
            f.date('disabledAt').empty(),
            f.date('deletedAt').empty(),
            ...(q ? [f.string('name').includes(q)] : []),
          ]),
        limit: 20,
        sort: (sort) => [sort.field('name').asc(), sort.field('id').asc()],
      });
    return users.map(({ id: userId, name }) => ({ id: userId, name }));
  }

  /** The names of the given projects in one query; `selectable` leaves cancelled ones out, as the pickers do. */
  private async projectNames(
    ids: readonly string[],
    { selectable = false }: { selectable?: boolean } = {},
  ) {
    const unique = [...new Set(ids)];
    if (!unique.length) return new Map<string, string>();
    const rows = await this.connection
      .repository<ProjectNameRow>('uiReferenceProjects')
      .findMany({
        filter: (f) =>
          f.and([
            f.or(unique.map((projectId) => f.string('id').eq(projectId))),
            ...(selectable ? [f.string('status').ne('cancelled')] : []),
          ]),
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
    assigneeId: row.assigneeId,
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
