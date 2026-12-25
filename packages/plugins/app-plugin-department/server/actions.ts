import { departmentOperations as ops } from './directory-operations/index.js';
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
        ops.createDepartment(plan, id, input);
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
        ops.updateDepartment(plan, id, input);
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
        ops.addMembers(plan, id, input);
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
        ops.replaceAssignments(plan, id, input);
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
        return { data: ops.createJobTitle(plan, randomUUID(), input) };
      },
      { users: [] },
    ),
  UpdateJobTitle: (c, actor, id, input) =>
    mutate(
      c,
      actor,
      async (plan) => {
        return { data: ops.updateJobTitle(plan, id, input) };
      },
      { users: [] },
    ),
  DeleteJobTitle: (c, actor, id) =>
    mutate(
      c,
      actor,
      async (plan, db) => {
        await ops.deleteJobTitle(plan, id, async (key) =>
          db.query
            .selectFrom('departmentAssignments')
            .where('jobTitleId', '=', key)
            .exists(),
        );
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
