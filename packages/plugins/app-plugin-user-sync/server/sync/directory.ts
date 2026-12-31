/** What a sync knows about departments: the ones it compares with, and how its plan changes them. */
import { randomUUID } from 'node:crypto';

import type { DirectoryDraft } from '@nocobase/app-plugin-department/server/tokens';
import type { DatabaseConnection } from '@nocobase/db';

import { hasLoop, nameKey } from '../plan/departments.js';
import {
  NEW_CONTAINER,
  type AccountAssignment,
  type DepartmentKey,
  type DepartmentPlacement,
  type DirectoryBase,
  type MembershipPlan,
} from '../plan/types.js';
import type {
  DepartmentDirectory,
  DirectoryAssignment,
} from '../sources/departments.js';
import type { DepartmentItem, RunSettings, UserItem } from './rows.js';

export interface DepartmentRow {
  readonly id: string;
  readonly sourceId: string;
  readonly kind: 'source' | 'container';
  readonly externalId: string;
  readonly departmentId: string;
}

/** Names the department created for these settings. Others get another one, unless only the case of the name differs. */
export const containerId = ({
  parentId,
  containerName,
}: DepartmentPlacement): string | null =>
  containerName === null
    ? null
    : `${parentId ?? ''}/${containerName}`.toLowerCase();

export async function departmentRows(
  db: DatabaseConnection,
  sourceIds?: readonly string[],
): Promise<readonly DepartmentRow[]> {
  if (sourceIds?.length === 0) return [];
  const query = db.query
    .selectFrom('userSyncDepartments')
    .select(['id', 'sourceId', 'kind', 'externalId', 'departmentId']);
  const rows = await (
    sourceIds ? query.where('sourceId', 'in', [...sourceIds]) : query
  ).execute<DepartmentRow>();
  // Earlier rows have the name as it was entered.
  return rows.map((row) =>
    row.kind === 'container'
      ? { ...row, externalId: row.externalId.toLowerCase() }
      : row,
  );
}

/** The departments a sync is compared with. `others` are the sources that sync departments too, by ID, with their names. */
export async function readBase(
  db: DatabaseConnection,
  directory: DepartmentDirectory,
  sourceId: string,
  placement: DepartmentPlacement,
  others: ReadonlyMap<string, string>,
): Promise<{
  readonly base: DirectoryBase;
  readonly assignments: ReadonlyMap<string, readonly AccountAssignment[]>;
}> {
  const departments = await directory.list();
  const rows = await departmentRows(db, [sourceId, ...others.keys()]);
  const own = rows.filter((row) => row.sourceId === sourceId);
  const containers = new Map(
    own
      .filter(({ kind }) => kind === 'container')
      .map(({ externalId, departmentId }) => [externalId, departmentId]),
  );
  const leaders: Record<string, string[]> = {};
  const members: Record<string, number> = {};
  const assignments = new Map<string, AccountAssignment[]>();
  for (const row of await directory.assignments(db)) {
    members[row.departmentId] = (members[row.departmentId] ?? 0) + 1;
    if (row.isLeader) (leaders[row.departmentId] ??= []).push(row.userId);
    const known = assignments.get(row.userId) ?? [];
    known.push(accountAssignment(row));
    assignments.set(row.userId, known);
  }
  const last = await db.query
    .selectFrom('userSyncRuns')
    .select('settings')
    .where('sourceId', '=', sourceId)
    .where('status', '=', 'finished')
    .where('result', '=', 'success')
    .orderBy('startedAt', 'desc')
    .limit(1)
    .executeTakeFirst<{ settings: RunSettings }>();
  const before = last?.settings.plan.departments;
  const lastContainer = before && containerId(before);
  return {
    base: {
      departments: departments.map(({ id, name, ancestorIds }) => ({
        id,
        name,
        parentId: ancestorIds.at(-1) ?? null,
      })),
      mapped: Object.fromEntries(
        own
          .filter(({ kind }) => kind === 'source')
          .map(({ externalId, departmentId }) => [externalId, departmentId]),
      ),
      containerId: containers.get(containerId(placement) ?? '') ?? null,
      owners: Object.fromEntries(
        rows.flatMap((row) =>
          row.sourceId !== sourceId && row.kind === 'source'
            ? [[row.departmentId, others.get(row.sourceId)!]]
            : [],
        ),
      ),
      leaders,
      members,
      ...(before
        ? {
            lastRoot: lastContainer
              ? (containers.get(lastContainer) ?? null)
              : before.parentId,
          }
        : {}),
    },
    assignments,
  };
}

export const accountAssignment = ({
  id,
  departmentId,
  isPrimary,
  isLeader,
  startedAt,
}: DirectoryAssignment): AccountAssignment => ({
  id,
  departmentId,
  primary: isPrimary,
  leader: isLeader,
  startedAt,
});

/** A user whose departments change. */
export interface Move {
  readonly item: UserItem;
  readonly userId: string;
  readonly membership: MembershipPlan;
}

export interface AppliedPlan {
  /** The department every key stands for, of those that exist now. */
  readonly ids: ReadonlyMap<DepartmentKey, string>;
  readonly departments: readonly DepartmentItem[];
  readonly moves: readonly Move[];
  /** Not applied: something about them is not as it was when the plan was made. */
  readonly changedDepartments: readonly DepartmentItem[];
  readonly changedMoves: readonly Move[];
}

/** Parents that go round in a circle, which one department cannot be blamed for. */
export class DirectoryChangedError extends Error {
  public override readonly name: string = 'DirectoryChangedError';
}

/**
 * Changes the directory as planned, wherever it still is what the plan was made from. `current` are the memberships of
 * the people who move, read under the same lock as the draft; whoever is not in `eligible` keeps theirs.
 */
export function applyPlan(
  draft: DirectoryDraft,
  options: {
    readonly base: DirectoryBase;
    readonly placement: DepartmentPlacement;
    readonly departments: readonly DepartmentItem[];
    readonly moves: readonly Move[];
    readonly current: ReadonlyMap<string, readonly AccountAssignment[]>;
    readonly eligible: (userId: string) => boolean;
  },
): AppliedPlan {
  const { base, placement, departments, moves } = options;
  const before = new Map(base.departments.map((item) => [item.id, item]));
  const parentOf = (id: string): string | null =>
    draft.departments.get(id)?.ancestorIds.at(-1) ?? null;
  const same = (id: string): boolean => {
    const planned = before.get(id);
    const now = draft.departments.get(id);
    return (
      !!planned &&
      !!now &&
      planned.name === now.name &&
      planned.parentId === parentOf(id)
    );
  };
  const written = departments.filter(
    ({ data }) => data?.plan.action !== 'none',
  );
  const ids = new Map<DepartmentKey, string>();
  // Created only together with something to put into it.
  const needsContainer = written.some(
    ({ data }) => data?.plan.parentKey === NEW_CONTAINER,
  );
  if (needsContainer) ids.set(NEW_CONTAINER, randomUUID());
  for (const id of draft.departments.keys()) ids.set(id, id);
  for (const { data } of written)
    if (data?.plan.action === 'create') ids.set(data.plan.key!, randomUUID());

  const refused = new Set<DepartmentItem>(
    written.filter(({ data }) => {
      const { action, key, rename } = data!.plan;
      return (
        (action === 'update' && !same(key!)) || (rename && !same(rename.id))
      );
    }),
  );
  let containerRefused =
    needsContainer &&
    placement.parentId !== null &&
    !draft.departments.has(placement.parentId);

  type Place = { name: string; parentId: string | null };
  let tree: Map<string, Place>;
  for (;;) {
    // Whatever goes below a department that is left out is left out with it.
    const missing = new Set([...refused].map(({ data }) => data!.plan.key!));
    if (containerRefused) missing.add(NEW_CONTAINER);
    const orphan = written.find(
      (item) =>
        !refused.has(item) &&
        item.data!.plan.parentKey !== null &&
        (missing.has(item.data!.plan.parentKey) ||
          !ids.has(item.data!.plan.parentKey)),
    );
    if (orphan) {
      refused.add(orphan);
      continue;
    }
    tree = new Map(
      [...draft.departments].map(([id, { name }]) => [
        id,
        { name, parentId: parentOf(id) },
      ]),
    );
    if (needsContainer && !containerRefused)
      tree.set(ids.get(NEW_CONTAINER)!, {
        name: placement.containerName!,
        parentId: placement.parentId,
      });
    const byId = new Map<string, DepartmentItem>();
    for (const item of written) {
      if (refused.has(item)) continue;
      const { key, name, parentKey, rename } = item.data!.plan;
      const id = ids.get(key!)!;
      byId.set(id, item);
      tree.set(id, {
        name,
        parentId: parentKey === null ? null : ids.get(parentKey)!,
      });
      if (rename) {
        byId.set(rename.id, item);
        tree.set(rename.id, {
          name: rename.newName,
          parentId: tree.get(rename.id)!.parentId,
        });
      }
    }
    // Somebody may have created a department with the same name since.
    const places = new Map<string, string>();
    let found = false;
    for (const [id, { name, parentId }] of tree) {
      const place = `${parentId ?? ''}/${nameKey(name)}`;
      const other = places.get(place);
      places.set(place, id);
      if (other === undefined) continue;
      for (const taken of [id, other]) {
        const item = byId.get(taken);
        if (item) {
          refused.add(item);
          found = true;
        } else if (taken === ids.get(NEW_CONTAINER)) {
          containerRefused = true;
          found = true;
        }
      }
    }
    if (!found) break;
  }
  if (hasLoop(tree)) throw new DirectoryChangedError();

  for (const [id, { name, parentId }] of tree) {
    const now = draft.departments.get(id);
    if (now && now.name === name && parentOf(id) === parentId) continue;
    draft.departments.set(id, {
      id,
      name,
      ancestorIds: parentId === null ? [] : [parentId],
    });
  }
  for (const key of [...ids.keys()])
    if (!tree.has(ids.get(key)!)) ids.delete(key);

  const applied: Move[] = [];
  const changedMoves: Move[] = [];
  for (const move of moves) {
    const { userId, membership } = move;
    const was = move.item.data!.base.accounts.find(({ id }) => id === userId);
    const keys = [...membership.add, membership.primary].filter(
      (key) => key !== null,
    );
    if (
      !options.eligible(userId) ||
      !sameAssignments(was?.assignments ?? [], options.current.get(userId)) ||
      keys.some((key) => !ids.has(key))
    ) {
      changedMoves.push(move);
      continue;
    }
    applied.push(move);
    if (!membership.changes) continue;
    const primary =
      membership.primary === null ? null : ids.get(membership.primary)!;
    const kept = (draft.assignments.get(userId) ?? []).filter(
      ({ departmentId }) => !membership.leaves.includes(departmentId),
    );
    draft.assignments.set(userId, [
      ...kept.map((row) => ({
        ...row,
        isPrimary: row.departmentId === primary,
      })),
      ...membership.add.map((key) => ({
        departmentId: ids.get(key)!,
        jobTitleId: null,
        isLeader: false,
        isPrimary: ids.get(key) === primary,
      })),
    ]);
  }
  return {
    ids,
    departments: written.filter((item) => !refused.has(item)),
    moves: applied,
    changedDepartments: [...refused],
    changedMoves,
  };
}

/** Leaders may have changed: they only decide which department has none left. */
function sameAssignments(
  before: readonly AccountAssignment[],
  now: readonly AccountAssignment[] = [],
): boolean {
  return (
    before.length === now.length &&
    before.every(({ id, primary }) =>
      now.some((other) => other.id === id && other.primary === primary),
    )
  );
}

/** Whether the plan changes anything about departments that has to be written under their lock. */
export const hasDepartmentWrites = (
  departments: readonly DepartmentItem[],
  users: readonly UserItem[],
): boolean =>
  departments.some(({ data }) => data && data.plan.action !== 'none') ||
  users.some(
    ({ data, result }) =>
      result !== 'error' && data?.plan.membership?.changes === true,
  );
