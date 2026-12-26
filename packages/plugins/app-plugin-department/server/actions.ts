import { randomUUID } from 'node:crypto';
import type { ServiceContainer } from '@nocobase/service-provider';
import { databaseManagerToken } from '@nocobase/db';
import { departmentExtensionsToken } from './tokens.js';
import { mutate, sync } from './directory.js';
import { fail, persons } from './storage.js';
import {
  department,
  directory,
  editor,
  jobTitles,
  search,
  list,
} from './reads.js';
import { remove } from './removal.js';
import type { Operation, Input } from './routes/schemas.js';

export type Actions = {
  [K in Operation]: (
    container: ServiceContainer,
    actor: string,
    id: string,
    input: Input<K>,
    /** The request's language, which decides how names sort. */
    locale?: string,
  ) => Promise<unknown>;
};
function connection(c: ServiceContainer) {
  return c.resolve(databaseManagerToken).connection();
}
export const actions: Actions = {
  GetTree: (c) => directory(connection(c)),
  GetDepartment: (c, _, id) => department(connection(c), id),
  GetMember: (c, _, id) =>
    editor(connection(c), id, c.resolve(departmentExtensionsToken)),
  ListPeople: (c, _, _id, q) => list(connection(c), q, true),
  ListMembers: (c, _, _id, q, locale) => list(connection(c), q, false, locale),
  SearchDirectory: (c, _, _id, q) => search(connection(c), q),
  ListJobTitles: (c, _, _id, q, locale) => jobTitles(connection(c), q, locale),
  async CreateDepartment(c, actor, _, input) {
    const id = randomUUID();
    await mutate(
      c,
      actor,
      async (plan) => {
        plan.departments.set(id, {
          id,
          name: input.name,
          ancestorIds: input.parentId ? [input.parentId] : [],
        });
      },
      { users: [] },
    );
    return department(connection(c), id);
  },
  async UpdateDepartment(c, actor, id, input) {
    await mutate(
      c,
      actor,
      async (plan) => {
        const d = plan.departments.get(id);
        if (!d) fail('NOT_FOUND');
        if (input.parentId !== undefined)
          d.ancestorIds = input.parentId ? [input.parentId] : [];
        if (input.name) d.name = input.name;
        if (input.leaderIds) {
          const leaders = new Set(input.leaderIds);
          for (const [user, rows] of plan.assignments) {
            const assignment = rows.find((r) => r.departmentId === id);
            if (assignment) assignment.isLeader = leaders.delete(user);
          }
          for (const user of leaders) {
            const rows = plan.assignments.get(user) ?? [];
            plan.assignments.set(user, [
              ...rows,
              {
                departmentId: id,
                jobTitleId: null,
                isPrimary: !rows.length,
                isLeader: true,
              },
            ]);
          }
        }
      },
      { users: input.leaderIds ?? [] },
    );
    return department(connection(c), id);
  },
  RemoveDepartment: (c, actor, id, input) =>
    mutate(c, actor, async (plan) => remove(plan, id, input), {
      users: [],
      department: id,
    }),
  AddMembers: (c, actor, id, input) =>
    mutate(
      c,
      actor,
      async (plan) => {
        if (!plan.departments.has(id)) fail('NOT_FOUND');
        for (const { userId, jobTitleId, isLeader } of input.members) {
          const rows = plan.assignments.get(userId) ?? [];
          plan.assignments.set(userId, [
            ...rows,
            { departmentId: id, jobTitleId, isLeader, isPrimary: !rows.length },
          ]);
        }
        return { data: { added: input.members.length } };
      },
      { users: input.members.map((r) => r.userId) },
    ),
  async ReplaceAssignments(c, actor, id, input) {
    const ext = c.resolve(departmentExtensionsToken);
    await mutate(
      c,
      actor,
      async (plan, db) => {
        if (!(await persons(db, [id])).length) fail('NOT_FOUND');
        plan.assignments.set(id, input.assignments);
        for (const [key, value] of Object.entries(input.extensions ?? {})) {
          const entry = ext.memberEditor.list().find((e) => e.key === key);
          if (!entry) fail('INVALID_INPUT');
          const parsed = entry.schema.safeParse(value);
          if (!parsed.success) fail('INVALID_INPUT');
          await entry.apply(id, parsed.data, plan, db);
        }
      },
      { users: [id] },
    );
    return editor(connection(c), id, ext);
  },
  CreateJobTitle: (c, actor, _, input) =>
    mutate(
      c,
      actor,
      async (plan) => {
        const id = randomUUID(),
          p = { name: input.name, enabled: true };
        plan.jobTitles.set(id, p);
        return { data: { id, ...p } };
      },
      { users: [] },
    ),
  UpdateJobTitle: (c, actor, id, input) =>
    mutate(
      c,
      actor,
      async (plan) => {
        const p = plan.jobTitles.get(id);
        if (!p) fail('NOT_FOUND');
        Object.assign(p, input);
        return { data: { id, ...p } };
      },
      { users: [] },
    ),
  DeleteJobTitle: (c, actor, id) =>
    mutate(
      c,
      actor,
      async (plan, db) => {
        if (!plan.jobTitles.has(id)) fail('NOT_FOUND');
        if (
          await db.query
            .selectFrom('departmentAssignments')
            .where('jobTitleId', '=', id)
            .exists()
        )
          fail('JOB_TITLE_IN_USE');
        plan.jobTitles.delete(id);
      },
      { users: [] },
    ),
  SyncPrimaryDepartments: (c, actor, _, input) => {
    const notify = new Set<string>();
    return mutate(
      c,
      actor,
      async (plan, db) => {
        const ids = await db.query
          .selectFrom('user')
          .where('kind', '=', 'person')
          .where('deletedAt', 'is', null)
          .pluck<string>('id');
        return {
          data: await sync(c, db, plan, new Set(ids), input.dryRun, notify),
        };
      },
      { notify },
    );
  },
};
