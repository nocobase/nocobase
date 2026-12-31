/** Turns what was read, or chosen, into the items of a draft. Everything here only reads the database. */
import { randomUUID } from 'node:crypto';

import type { DatabaseConnection } from '@nocobase/db';

import { buildPlan } from '../plan/build.js';
import {
  planDepartments,
  type DepartmentsReviewed,
} from '../plan/departments.js';
import {
  NEW_CONTAINER,
  type Choice,
  type DepartmentChoice,
  type DepartmentEntry,
  type DirectoryBase,
  type PlanDepartment,
  type PlanEntry,
  type PlannedDepartment,
  type PlannedItem,
} from '../plan/types.js';
import type { DepartmentDirectory } from '../sources/departments.js';
import {
  currentAssignments,
  cycleText,
  eligibleUsers,
  movesOf,
  reportingCycle,
  withoutDepartments,
} from './department-writer.js';
import { applyPlan, DirectoryChangedError } from './directory.js';
import {
  batches,
  type DepartmentItem,
  type ItemRow,
  type ReviewBase,
  type RunRow,
  type UserItem,
} from './rows.js';

/** What a plan is made for. */
export type PlannedRun = Pick<
  RunRow,
  'id' | 'sourceId' | 'sourceName' | 'settings' | 'complete' | 'startedAt'
>;

export interface Draft {
  readonly users: readonly UserItem[];
  readonly departments: readonly DepartmentItem[];
  readonly root: ReviewBase['root'];
  readonly cycle: string | null;
  /** The positions of the departments whose new name for the existing one cannot be used. */
  readonly invalidNames: readonly number[];
}

export function plannedDepartments(
  run: PlannedRun,
  directory: DirectoryBase | null,
  entries: readonly DepartmentEntry[],
): DepartmentsReviewed | null {
  const placement = run.settings.plan.departments;
  return directory && placement
    ? planDepartments({
        placement,
        complete: run.complete,
        base: directory,
        departments: entries,
      })
    : null;
}

export const plannedUsers = (
  run: PlannedRun,
  sources: ReviewBase['sources'],
  departments: DepartmentsReviewed | null,
  users: readonly PlanEntry[],
): PlannedItem[] =>
  buildPlan({
    sourceId: run.sourceId,
    sourceName: run.sourceName,
    providerId: run.settings.providerId,
    settings: run.settings.plan,
    complete: run.complete,
    sources,
    now: new Date(run.startedAt).toISOString(),
    users,
    departments,
  });

export const rootOf = (plan: DepartmentsReviewed | null): ReviewBase['root'] =>
  plan && plan.root !== null
    ? {
        path: plan.names.path(plan.root),
        created: plan.container !== null,
      }
    : null;

/** Plans a draft again, with these choices. */
export function planAgain(
  run: PlannedRun,
  base: Pick<ReviewBase, 'sources' | 'directory'>,
  items: {
    readonly users: readonly UserItem[];
    readonly departments: readonly DepartmentItem[];
  },
  choices: {
    readonly users: ReadonlyMap<number, Choice>;
    readonly departments: ReadonlyMap<number, DepartmentChoice>;
  },
): Omit<Draft, 'cycle'> & { readonly plan: DepartmentsReviewed | null } {
  const plan = plannedDepartments(
    run,
    base.directory,
    items.departments.map(({ externalId, position, data }) => ({
      ...requireData(data),
      externalId,
      choice: choices.departments.get(position) ?? null,
    })),
  );
  const users = plannedUsers(
    run,
    base.sources,
    plan,
    items.users.map(({ externalId, position, data }) => ({
      ...requireData(data),
      externalId,
      choice: choices.users.get(position) ?? null,
    })),
  );
  return {
    plan,
    root: rootOf(plan),
    invalidNames: (plan?.invalidNames ?? []).map(
      (index) => items.departments[index].position,
    ),
    departments: items.departments.map((item, index) => {
      const planned = plan!.items[index];
      return {
        ...item,
        ...shownDepartment(planned),
        data: {
          ...requireData(item.data),
          choice: choices.departments.get(item.position) ?? null,
          plan: planned.plan,
          review: planned.review,
        },
      };
    }),
    users: items.users.map((item, index) => {
      const planned = users[index];
      return {
        ...item,
        ...shownPlan(planned),
        data: {
          ...requireData(item.data),
          choice: choices.users.get(item.position) ?? null,
          plan: planned.plan,
          review: planned.review,
        },
      };
    }),
  };
}

export function departmentItem(
  runId: string,
  position: number,
  department: PlanDepartment | null,
  entry: DepartmentEntry,
  planned: PlannedDepartment,
  preset: DepartmentChoice | null,
): DepartmentItem {
  return {
    id: randomUUID(),
    runId,
    kind: 'department',
    externalId: entry.externalId,
    position,
    username: null,
    email: null,
    ...shownDepartment(planned),
    accountWritten: false,
    departmentWritten: false,
    data: {
      department,
      alwaysIgnored: entry.alwaysIgnored,
      preset: planned.review ? preset : null,
      choice: null,
      plan: planned.plan,
      review: planned.review,
    },
  };
}

const NAME_COLUMN = 255;

function shownDepartment({
  plan,
  path,
  ...planned
}: PlannedDepartment): Pick<
  DepartmentItem,
  'name' | 'path' | 'result' | 'notes' | 'changes'
> {
  return {
    ...shownPlan(planned),
    name: plan.name.slice(0, NAME_COLUMN),
    path,
  };
}

/** What the pages show of a plan. */
export function shownPlan({
  result,
  notes,
  changes,
}: Pick<PlannedItem, 'result' | 'notes' | 'changes'>): Pick<
  ItemRow,
  'result' | 'notes' | 'changes'
> {
  return { result, notes, changes: changes.length ? changes : null };
}

/**
 * Tells already in the preview when people would report to each other: nothing about departments can be written then.
 * New accounts cannot be part of such a circle, since nobody reports to them.
 */
export async function withCycleChecked(
  db: DatabaseConnection,
  directory: DepartmentDirectory | undefined,
  run: PlannedRun,
  base: DirectoryBase | null,
  draft: Omit<Draft, 'cycle'>,
): Promise<Draft> {
  const placement = run.settings.plan.departments;
  if (!directory || !base || !placement) return { ...draft, cycle: null };
  const moves = await movesOf(
    db,
    run.sourceId,
    draft.users.filter(
      ({ data }) => data?.plan.accountId && data.plan.membership?.changes,
    ),
  );
  // A department only takes its leader with it when it moves.
  const moved = draft.departments.some(
    ({ data }) => data?.plan.action === 'update',
  );
  if (moves.length === 0 && !moved) return { ...draft, cycle: null };
  const userIds = moves.map(({ userId }) => userId);
  const current = await currentAssignments(directory, db, userIds);
  const eligible = await eligibleUsers(db, userIds);
  let ids: readonly string[] | undefined;
  try {
    ids = await directory.findCycle(db, (after) => {
      const { parentId, containerName } = placement;
      // Writing creates it first.
      if (
        containerName !== null &&
        (parentId === null || after.departments.has(parentId)) &&
        draft.departments.some(
          ({ data }) => data?.plan.parentKey === NEW_CONTAINER,
        )
      )
        after.departments.set(NEW_CONTAINER, {
          id: NEW_CONTAINER,
          name: containerName,
          ancestorIds: parentId === null ? [] : [parentId],
        });
      applyPlan(after, {
        base,
        container: NEW_CONTAINER,
        departments: draft.departments,
        moves,
        current,
        eligible,
      });
    });
  } catch (error) {
    // Something changed since the source was read, which writing finds out about.
    if (error instanceof DirectoryChangedError)
      return { ...draft, cycle: null };
    throw error;
  }
  if (!ids) return { ...draft, cycle: null };
  const names = new Map<string, string>();
  for (const batch of batches([...new Set(ids)]))
    for (const { id, name } of await db.query
      .selectFrom('user')
      .select(['id', 'name'])
      .where('id', 'in', batch)
      .execute<{ id: string; name: string }>())
      names.set(id, name);
  const cycle = cycleText(ids.map((id) => names.get(id) ?? id));
  const note = reportingCycle(cycle);
  return {
    ...draft,
    cycle,
    departments: draft.departments.map((item) =>
      item.data?.plan.action === 'none' ? item : withoutDepartments(item, note),
    ),
    users: draft.users.map((item) => {
      if (!item.data?.plan.membership?.changes) return item;
      if (item.data.plan.action === 'none')
        return withoutDepartments(item, note);
      // The account can be written nevertheless.
      const { notes, changes } = withoutDepartments(
        { ...item, accountWritten: true },
        note,
      );
      return {
        ...item,
        changes,
        notes: notes.filter(({ code }) => code !== 'MEMBERSHIP_NOT_WRITTEN'),
      };
    }),
  };
}

export function requireData<T>(data: T | null): T {
  if (!data) throw new Error('A draft item has no data.');
  return data;
}
