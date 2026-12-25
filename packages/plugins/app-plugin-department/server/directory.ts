import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import { setPrimaryDepartmentToken } from '@nocobase/app-plugin-users/server/tokens';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import { reportingGraph, findCycle, type NodeRow } from '../shared/rules.js';
import {
  current,
  ancestors,
  readTree,
  saveScope,
  saveAssignments,
  persons,
  group,
  fail,
  type Assignment,
  type JobTitle,
  batches,
  startDay,
} from './storage.js';
import {
  departmentExtensionsToken,
  type DirectoryDraft,
  type AssignmentInput,
  type RemovedDepartment,
} from './tokens.js';

export interface Plan extends DirectoryDraft {
  rows: Assignment[];
  tree: Map<string, NodeRow>;
  transferred: Set<string>;
  /** What each department removed in this write did with its members and records. */
  removals: Map<
    string,
    RemovedDepartment & { members: RemovedDepartment['members'][number][] }
  >;
}
type Db = DatabaseConnection;
async function snapshot(
  container: ServiceContainer,
  db: Db,
  users?: string[],
  department?: string,
): Promise<Plan> {
  const tree = await readTree(db);
  const departments: DirectoryDraft['departments'] = new Map();
  for (const [id, row] of tree)
    if (!row.deletedAt)
      departments.set(id, {
        id,
        name: row.name,
        ancestorIds: ancestors(tree, id),
      });
  const jobTitles = new Map(
    (await db.repository<JobTitle>('departmentJobTitles').findMany()).map(
      ({ id, name, enabled }) => [id, { name, enabled }],
    ),
  );
  const superiorEdges: DirectoryDraft['superiorEdges'] = new Map();
  for (const source of container
    .resolve(departmentExtensionsToken)
    .superiorEdges.list())
    superiorEdges.set(
      source.key,
      new Map(Object.entries(await source.all(db))),
    );
  let rows: Assignment[] = [];
  if (users) {
    // Only leaders and external endpoints can participate in a cycle outside the edited population.
    const selected = new Set(users);
    for (const row of await current(db, { isLeader: true }))
      selected.add(row.userId);
    if (department)
      for (const row of await current(db, { departmentId: department }))
        selected.add(row.userId);
    for (const map of superiorEdges.values())
      for (const [user, targets] of map) {
        selected.add(user);
        for (const id of targets) selected.add(id);
      }
    for (const ids of batches([...selected])) {
      const list = await db.query
        .selectFrom<
          Assignment & { endedAt: Date | null } & Record<string, unknown>
        >('departmentAssignments')
        .selectAll()
        .where('endedAt', 'is', null)
        .where('userId', 'in', ids)
        .execute<Assignment>();
      rows.push(
        ...list.map((r) => ({
          ...r,
          isPrimary: Boolean(r.isPrimary),
          isLeader: Boolean(r.isLeader),
        })),
      );
    }
  } else rows = await current(db);
  const assignments: DirectoryDraft['assignments'] = new Map();
  for (const [id, list] of group(rows))
    assignments.set(
      id,
      list.map(
        ({ departmentId, jobTitleId, isPrimary, isLeader, startedAt }) => ({
          departmentId,
          jobTitleId,
          isPrimary,
          isLeader,
          startedAt: startDay(startedAt),
        }),
      ),
    );
  return {
    tree,
    rows,
    assignments,
    departments,
    jobTitles,
    superiorEdges,
    transferred: new Set(),
    removals: new Map(),
  };
}
function normalize(plan: Plan, tree: Map<string, NodeRow>, now: Date) {
  const structure = new Set<string>();
  const siblingNames = new Set<string>();
  const sorts = new Map<string | null, number>();
  for (const r of tree.values())
    if (!r.deletedAt)
      sorts.set(r.parentId, Math.max(sorts.get(r.parentId) ?? 0, r.sort));
  for (const [id, row] of tree)
    if (!row.deletedAt && !plan.departments.has(id)) {
      if (!row.recordsDisposition) fail('INVALID_INPUT');
      row.deletedAt = now;
      structure.add(id);
    }
  for (const [id, d] of plan.departments) {
    const parentId = d.ancestorIds.at(-1) ?? null;
    if (parentId && !plan.departments.has(parentId))
      fail('REFERENCED_RESOURCE_NOT_FOUND');
    const name = d.name.trim();
    if (!name || name.length > 100 || name.includes('/'))
      fail('DEPARTMENT_NAME_INVALID');
    const key = JSON.stringify([parentId, name]);
    if (siblingNames.has(key)) fail('DEPARTMENT_NAME_TAKEN', { name });
    siblingNames.add(key);
    const old = tree.get(id);
    if (old?.deletedAt || id !== d.id) fail('INVALID_INPUT');
    let sort = old?.sort ?? 0;
    if (!old || parentId !== old.parentId) {
      sort = (sorts.get(parentId) ?? 0) + 1;
      sorts.set(parentId, sort);
      structure.add(id);
    }
    tree.set(id, {
      id,
      name,
      parentId,
      sort,
      deletedAt: null,
      recordsDisposition: null,
      recordsTransferredToId: null,
    });
  }
  for (const [id, d] of plan.departments) d.ancestorIds = ancestors(tree, id);
  return structure;
}
function validate(plan: Plan, previous: Map<string, Assignment[]>) {
  const names = new Set<string>();
  for (const p of plan.jobTitles.values()) {
    p.name = p.name.trim();
    if (!p.name || p.name.length > 50) fail('INVALID_INPUT');
    if (names.has(p.name)) fail('JOB_TITLE_NAME_TAKEN', { name: p.name });
    names.add(p.name);
  }
  for (const [user, rows] of plan.assignments) {
    const ids = new Set<string>();
    for (const r of rows) {
      if (!plan.departments.has(r.departmentId))
        fail('REFERENCED_RESOURCE_NOT_FOUND');
      if (ids.has(r.departmentId)) fail('ASSIGNMENT_DUPLICATED');
      ids.add(r.departmentId);
      if (r.jobTitleId !== null) {
        const p = plan.jobTitles.get(r.jobTitleId);
        if (!p) fail('REFERENCED_RESOURCE_NOT_FOUND');
        if (
          !p.enabled &&
          !plan.transferred.has(user) &&
          !previous
            .get(user)
            ?.some(
              (old) =>
                old.departmentId === r.departmentId &&
                old.jobTitleId === r.jobTitleId,
            )
        )
          fail('JOB_TITLE_DISABLED', { name: p.name });
      }
    }
    if (rows.length && rows.filter((r) => r.isPrimary).length !== 1)
      fail('PRIMARY_DEPARTMENT_REQUIRED');
  }
}
async function persist(
  db: Db,
  plan: Plan,
  old: Plan,
  structure: Set<string>,
  now: Date,
  actor: string,
) {
  const inserts: NodeRow[] = [];
  for (const [id, row] of plan.tree) {
    const prior = old.tree.get(id);
    if (!prior) inserts.push(row);
    else if (structure.has(id) || prior.name !== row.name) {
      const {
        name,
        parentId,
        sort,
        deletedAt,
        recordsDisposition,
        recordsTransferredToId,
      } = row;
      await db.query
        .updateTable('departments')
        .set({
          name,
          parentId,
          sort,
          deletedAt,
          deletedById: deletedAt ? actor : null,
          recordsDisposition,
          recordsTransferredToId,
          updatedAt: now,
        })
        .where('id', '=', id)
        .execute();
    }
  }
  for (const batch of batches(inserts, 90))
    await db.query
      .insertInto('departments')
      .values(batch.map((row) => ({ ...row, createdAt: now, updatedAt: now })))
      .execute();
  await saveScope(db, plan.tree, structure);
  for (const [id, p] of plan.jobTitles) {
    const prior = old.jobTitles.get(id);
    if (!prior)
      await db.query
        .insertInto('departmentJobTitles')
        .values({ id, ...p, createdAt: now, updatedAt: now })
        .execute();
    else if (prior.name !== p.name || prior.enabled !== p.enabled)
      await db.query
        .updateTable('departmentJobTitles')
        .set({ ...p, updatedAt: now })
        .where('id', '=', id)
        .execute();
  }
  for (const id of old.jobTitles.keys())
    if (!plan.jobTitles.has(id)) {
      if (
        await db.query
          .selectFrom('departmentAssignments')
          .select('id')
          .where('jobTitleId', '=', id)
          .limit(1)
          .executeTakeFirst()
      )
        fail('JOB_TITLE_IN_USE');
      await db.query
        .deleteFrom('departmentJobTitles')
        .where('id', '=', id)
        .execute();
    }
}
function primary(rows?: readonly AssignmentInput[]) {
  return rows?.find((r) => r.isPrimary)?.departmentId ?? null;
}
export async function sync(
  container: ServiceContainer,
  db: Db,
  plan: Plan,
  ids: Set<string>,
  dry = false,
  notify?: Set<string>,
): Promise<{
  updated: number;
  samples: { userId: string; from: string | null; to: string | null }[];
}> {
  const people = await persons(db, [...ids]);
  if (people.length !== ids.size) fail('USER_NOT_ELIGIBLE');
  const changes = new Map<string | null, string[]>();
  const samples: { userId: string; from: string | null; to: string | null }[] =
    [];
  let updated = 0;
  for (const p of people) {
    const to = primary(plan.assignments.get(p.id));
    if (p.departmentId === to) continue;
    updated++;
    if (!dry) notify?.add(p.id);
    if (samples.length < 20)
      samples.push({ userId: p.id, from: p.departmentId, to });
    const list = changes.get(to) ?? [];
    list.push(p.id);
    changes.set(to, list);
  }
  if (!dry)
    for (const [to, list] of changes)
      await container.resolve(setPrimaryDepartmentToken)(db, list, to);
  return { updated, samples };
}
export async function mutate<T>(
  container: ServiceContainer,
  actor: string,
  fn: (plan: Plan, db: Db) => Promise<T>,
  options: {
    users?: string[];
    department?: string;
    connection?: Db;
    removed?: string;
    notify?: Set<string>;
    /** Passed to change listeners; `extension` when omitted. */
    operation?: string;
  } = {},
): Promise<T> {
  if (!container.has(concurrencyServiceToken))
    throw new Error('Department directory mutator is unavailable');
  const manager = await container.resolve(concurrencyServiceToken).getManager();
  const lock = await manager.createSynchronous('department:directory');
  async function run(db: Db) {
    const old = await snapshot(
      container,
      db,
      options.users,
      options.department,
    );
    const plan = structuredClone(old);
    const result = await fn(plan, db);
    const now = new Date();
    const structure = normalize(plan, plan.tree, now);
    const previous = group(old.rows);
    validate(plan, previous);
    const cycle = findCycle(reportingGraph(old), reportingGraph(plan));
    if (cycle) {
      const names = new Map(
        (await persons(db, cycle)).map((p) => [p.id, p.name]),
      );
      fail('REPORTING_CYCLE', {
        chain: cycle.map((id) => names.get(id) ?? id),
      });
    }
    await persist(db, plan, old, structure, now, actor);
    const changed = await saveAssignments(db, previous, plan, now);
    if (options.removed) changed.add(options.removed);

    await sync(container, db, plan, changed);
    for (const id of options.notify ?? []) changed.add(id);
    // Moving a subtree also changes which ancestors can see its existing records.
    const affected = new Set<string>();
    for (const id of structure) {
      const paths = [old.departments.get(id), plan.departments.get(id)];
      if (!paths[0]) continue;
      // A deleted department's records can move independently of its members.
      const recipient = plan.tree.get(id)?.recordsTransferredToId;
      if (recipient) {
        affected.add(recipient);
        paths.push(plan.departments.get(recipient));
      }
      for (const d of paths)
        for (const parent of d?.ancestorIds ?? []) affected.add(parent);
    }
    for (const parents of batches([...affected])) {
      if (changed.size > 500) break;
      const users = await db.query
        .selectFrom('departmentAssignments')
        .where('departmentId', 'in', parents)
        .where('endedAt', 'is', null)
        .select('userId')
        .distinct()
        .limit(501)
        .pluck<string>('userId');
      for (const user of users) changed.add(user);
    }
    const sets = container
      .resolve(authorizationToken)
      .permissionSets.withTransaction(db);
    if (changed.size > 500)
      await sets.notifyAssignmentsChanged({ type: 'authenticated', id: '*' });
    else
      for (const id of changed)
        await sets.notifyAssignmentsChanged({ type: 'user', id });
    const listeners = container
      .resolve(departmentExtensionsToken)
      .changeListeners.list();
    if (listeners.length) {
      const change = {
        operation: options.operation ?? 'extension',
        actorId: actor,
        now,
        before: old,
        after: plan,
        removedDepartments: plan.removals,
      };
      for (const listener of listeners) await listener(change, db);
    }
    return result;
  }
  const outcome = await lock.tryRun(
    () =>
      options.connection
        ? run(options.connection)
        : container.resolve(databaseManagerToken).connection().transaction(run),
    10000,
  );
  if (!outcome.acquired) fail('LOCK_TIMEOUT');
  return outcome.value;
}
