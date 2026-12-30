import type { ItemChange, ItemNote } from '../../shared/runs.js';
import type {
  AccountAssignment,
  AccountBase,
  DepartmentKey,
  MembershipPlan,
  PlanInput,
  PlanUser,
} from './types.js';

export interface PlannedMembership {
  readonly plan: MembershipPlan;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[];
  /** The primary department is the one this source names. */
  readonly isPrimarySource: boolean;
}

/** Who names the primary department first; `keep` leaves the current one as long as the membership lasts. */
export type PrimaryOrder = 'own' | 'other' | 'keep';

/**
 * What a sync does with the departments of one account. Memberships somebody else created stay. Returns `null` when
 * nothing is known about the departments of the user, which is not the same as having none.
 */
export function planMembership(
  input: Pick<PlanInput, 'sourceId' | 'sources' | 'departments'>,
  user: PlanUser,
  account: AccountBase | null,
  order: PrimaryOrder,
): PlannedMembership | null {
  const { departments } = input;
  if (!departments || !user.departments) return null;
  const wanted = user.departments.flatMap(
    (id) => departments.targets.get(id) ?? [],
  );
  if (wanted.length < user.departments.length) return null;

  const current = account?.assignments ?? [];
  const links = (account?.links ?? []).filter(
    ({ sourceId }) =>
      Object.hasOwn(input.sources, sourceId) &&
      input.sources[sourceId].syncDepartments,
  );
  const own = links.find(({ sourceId }) => sourceId === input.sourceId);
  const removed = current.filter(
    ({ id, departmentId }) =>
      own?.assignmentIds.includes(id) && !wanted.includes(departmentId),
  );
  const kept = current.filter((assignment) => !removed.includes(assignment));
  const add = wanted.filter(
    (key) => !kept.some(({ departmentId }) => departmentId === key),
  );
  const synced = new Set(links.flatMap(({ assignmentIds }) => assignmentIds));
  const manual = kept.filter(({ id }) => !synced.has(id));

  const named =
    user.primaryDepartmentId === null
      ? null
      : (departments.targets.get(user.primaryDepartmentId) ?? null);
  const before = current.find(({ primary }) => primary);
  const stays = before && kept.includes(before) ? before.departmentId : null;
  const holds = (key: DepartmentKey): boolean =>
    wanted.includes(key) ||
    kept.some(({ departmentId }) => departmentId === key);
  const providers = links
    .filter(
      ({ sourceId, state }) =>
        sourceId !== input.sourceId &&
        input.sources[sourceId].syncUsers &&
        state !== 'missing',
    )
    .map(({ owned, linkedAt, primaryDepartmentId }) => ({
      first: owned && order !== 'own',
      linkedAt,
      key: primaryDepartmentId,
    }))
    .concat({
      first: order === 'own',
      // Linked by this very sync, so after all others.
      linkedAt: own?.linkedAt ?? '~',
      key: named,
    })
    .sort(
      (left, right) =>
        Number(right.first) - Number(left.first) ||
        (left.linkedAt < right.linkedAt ? -1 : 1),
    );
  const primary: DepartmentKey | null =
    (order === 'keep' ? stays : null) ??
    providers.find(({ key }) => key !== null && holds(key))?.key ??
    earliest(manual) ??
    // Left by a source that no longer syncs users: somebody with departments has to have a primary one.
    earliest(kept);
  const changes = changesOf(input, {
    before: before?.departmentId ?? null,
    primary,
    add,
    removed,
  });
  const keptPrimary =
    before &&
    before.departmentId !== primary &&
    manual.includes(before) &&
    departments.names.to(before.departmentId);
  return {
    plan: {
      changes: changes.length > 0,
      add,
      remove: removed.map(({ id }) => id),
      leaves: removed.map(({ departmentId }) => departmentId),
      primary,
      marker: { departmentId: named },
    },
    notes: keptPrimary
      ? [
          {
            code: 'MEMBERSHIP_KEPT',
            params: { departments: keptPrimary },
          },
        ]
      : [],
    changes,
    isPrimarySource: named !== null && primary === named,
  };
}

/** The names of the departments of a user that are not synced, so that the account keeps what it has. */
export function skippedDepartments(
  { departments }: Pick<PlanInput, 'departments'>,
  user: PlanUser,
): string[] {
  return departments
    ? (user.departments ?? [])
        .filter((id) => !departments.targets.has(id))
        .map((id) => departments.sourceNames.get(id) ?? id)
    : [];
}

function earliest(assignments: readonly AccountAssignment[]): string | null {
  return (
    [...assignments].sort((left, right) =>
      left.startedAt === right.startedAt
        ? left.id < right.id
          ? -1
          : 1
        : left.startedAt < right.startedAt
          ? -1
          : 1,
    )[0]?.departmentId ?? null
  );
}

function changesOf(
  { departments }: Pick<PlanInput, 'departments'>,
  {
    before,
    primary,
    add,
    removed,
  }: {
    readonly before: string | null;
    readonly primary: DepartmentKey | null;
    readonly add: readonly DepartmentKey[];
    readonly removed: readonly AccountAssignment[];
  },
): ItemChange[] {
  // As the departments are called after the sync: one may have given its name away.
  const { to } = departments!.names;
  const changes: ItemChange[] = [];
  if (before !== primary)
    changes.push({
      field: 'primaryDepartment',
      from: to(before),
      to: to(primary),
    });
  for (const { departmentId } of removed)
    if (departmentId !== before)
      changes.push({
        field: 'department',
        from: to(departmentId),
        to: null,
      });
  for (const key of add)
    if (key !== primary)
      changes.push({ field: 'department', from: null, to: to(key) });
  return changes;
}
