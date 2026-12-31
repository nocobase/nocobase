/** Writes the departments of a sync and who belongs to them, all in one transaction of the department plugin. */
import { randomUUID } from 'node:crypto';

import type { DirectoryChange } from '@nocobase/app-plugin-department/server/tokens';
import type { DatabaseConnection } from '@nocobase/db';

import type { ItemChange, ItemNote, NoteCode } from '../../shared/runs.js';
import { leaderVacant } from '../plan/build.js';
import {
  DepartmentNameTakenError,
  DepartmentPlacementError,
  placeKey,
} from '../plan/departments.js';
import type { AccountAssignment, DepartmentPlacement } from '../plan/types.js';
import type { DepartmentDirectory } from '../sources/departments.js';
import { requireWriting, SyncStoppedError } from './account-writer.js';
import { checkpoint } from './checkpoint.js';
import {
  accountAssignment,
  applyPlan,
  containerId,
  departmentRows,
  DirectoryChangedError,
  hasDepartmentWrites,
  type AppliedPlan,
  type Move,
} from './directory.js';
import {
  batches,
  insertAll,
  readItems,
  replaceAll,
  type DepartmentItem,
  type ItemRow,
  type ReviewBase,
  type RunRow,
  type UserItem,
  type UserLinkRow,
} from './rows.js';

export type DepartmentOutcome =
  /** `written` tells whether anything had to be written. */
  | { readonly ok: true; readonly written: boolean }
  | {
      readonly ok: false;
      readonly note: ItemNote;
      /** Why, unless it is the note itself. */
      readonly error?: unknown;
    };

/** The people of a sync whose departments are known, with their accounts. Whoever could not be written is left out. */
export async function movesOf(
  db: DatabaseConnection,
  sourceId: string,
  users: readonly UserItem[],
): Promise<Move[]> {
  const planned = users.filter(
    ({ data, result }) => result !== 'error' && data?.plan.membership,
  );
  const created = new Map<string, string>();
  for (const batch of batches(
    planned.filter(({ data }) => !data!.plan.accountId),
  ))
    for (const row of await db.query
      .selectFrom('userSyncUsers')
      .select(['externalId', 'userId'])
      .where('sourceId', '=', sourceId)
      .where(
        'externalId',
        'in',
        batch.map(({ externalId }) => externalId),
      )
      .execute<{ externalId: string; userId: string }>())
      created.set(row.externalId, row.userId);
  return planned.flatMap((item) => {
    const { accountId, membership } = item.data!.plan;
    const userId = accountId ?? created.get(item.externalId);
    return userId ? [{ item, userId, membership: membership! }] : [];
  });
}

export async function writeDepartments(
  db: DatabaseConnection,
  directory: DepartmentDirectory,
  run: RunRow & { readonly reviewBase: ReviewBase },
): Promise<DepartmentOutcome> {
  const departments = await readItems(db, run.id, 'department');
  const users = await readItems(db, run.id, 'user');
  if (!hasDepartmentWrites(departments, users))
    return { ok: true, written: false };
  const { directory: base, cycle } = run.reviewBase;
  const placement = run.settings.plan.departments;
  if (!base || !placement) throw new Error('A sync has no departments.');
  if (cycle !== null) return failed(db, run.id, reportingCycle(cycle));
  const moves = await movesOf(db, run.sourceId, users);
  let applied: AppliedPlan | undefined;
  try {
    await directory.write(
      run.actorId,
      async (draft, transaction) => {
        const userIds = moves.map(({ userId }) => userId);
        applied = applyPlan(draft, {
          base,
          placement,
          departments,
          moves,
          current: await currentAssignments(directory, transaction, userIds),
          eligible: await eligibleUsers(transaction, userIds),
        });
      },
      async (change, transaction) => {
        // Before the items and the links: ending an interrupted sync locks them in that order too.
        await requireWriting(transaction, run.id);
        await record(transaction, directory, run, applied!, change);
        await recordPaths(transaction, run.sourceId, departments);
        await checkpoint('write:departmentsSaved');
        await requireWriting(transaction, run.id);
      },
      'userSync',
    );
    return { ok: true, written: true };
  } catch (error) {
    if (error instanceof SyncStoppedError) throw error;
    return failed(db, run.id, noteOf(error), error);
  }
}

/**
 * Whether the department the settings of a source ask for still has to be created or recorded. It is named by the
 * settings, so it stays the same one after it was renamed, moved or deleted. `existingId` is one created for earlier
 * settings of this source that is in this place by now; any other department there is in the way.
 */
export async function missingContainer(
  db: DatabaseConnection,
  sourceId: string,
  placement: DepartmentPlacement,
  departments: () => Promise<
    Iterable<{
      readonly id: string;
      readonly name: string;
      readonly ancestorIds: readonly string[];
    }>
  >,
): Promise<{ readonly existingId?: string } | undefined> {
  const { parentId, containerName } = placement;
  if (containerName === null) return undefined;
  const own = (await departmentRows(db, [sourceId])).filter(
    ({ kind }) => kind === 'container',
  );
  const key = containerId(placement);
  if (own.some(({ externalId }) => externalId === key)) return undefined;
  const wanted = placeKey(parentId, containerName);
  const there = [...(await departments())].filter(
    ({ name, ancestorIds }) =>
      placeKey(ancestorIds.at(-1) ?? null, name) === wanted,
  );
  if (there.length === 0) return {};
  const existing = there.find(({ id }) =>
    own.some(({ departmentId }) => departmentId === id),
  );
  if (!existing) throw new DepartmentNameTakenError();
  return { existingId: existing.id };
}

/** Creates the department the saved settings of a source ask for, together with the record that it is the one. */
export async function createContainer(
  directory: DepartmentDirectory,
  sourceId: string,
  placement: DepartmentPlacement,
  actorId: string,
): Promise<void> {
  const { parentId, containerName } = placement;
  let departmentId: string | undefined;
  await directory.write(
    actorId,
    async (draft, db) => {
      if (parentId !== null && !draft.departments.has(parentId))
        throw new DepartmentPlacementError();
      const missing = await missingContainer(db, sourceId, placement, () =>
        Promise.resolve(draft.departments.values()),
      );
      if (!missing) return;
      departmentId = missing.existingId ?? randomUUID();
      if (missing.existingId === undefined)
        draft.departments.set(departmentId, {
          id: departmentId,
          name: containerName!,
          ancestorIds: parentId === null ? [] : [parentId],
        });
    },
    async (_change, db) => {
      if (departmentId === undefined) return;
      await insertAll(db, 'userSyncDepartments', [
        {
          id: randomUUID(),
          sourceId,
          kind: 'container',
          externalId: containerId(placement)!,
          departmentId,
          path: null,
          lastSeenAt: new Date(),
        },
      ]);
    },
  );
}

export const reportingCycle = (people: string): ItemNote => ({
  code: 'REPORTING_CYCLE',
  params: { people },
});

/** One after the other; the department plugin ends the chain where it began. */
export const cycleText = (names: readonly string[]): string =>
  names.join(' → ');

export async function currentAssignments(
  directory: DepartmentDirectory,
  db: DatabaseConnection,
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly AccountAssignment[]>> {
  const found = new Map<string, AccountAssignment[]>();
  for (const row of await directory.assignments(db, userIds)) {
    const known = found.get(row.userId) ?? [];
    known.push(accountAssignment(row));
    found.set(row.userId, known);
  }
  return found;
}

/** The department plugin refuses everything because of a single user it cannot have. */
export async function eligibleUsers(
  db: DatabaseConnection,
  userIds: readonly string[],
): Promise<(userId: string) => boolean> {
  const eligible = new Set<string>();
  for (const batch of batches(userIds))
    for (const { id } of await db.query
      .selectFrom('user')
      .select('id')
      .where('id', 'in', batch)
      .where('kind', '=', 'person')
      .where('disabledAt', 'is', null)
      .where('deletedAt', 'is', null)
      .execute<{ id: string }>())
      eligible.add(id);
  return (userId) => eligible.has(userId);
}

async function record(
  db: DatabaseConnection,
  directory: DepartmentDirectory,
  run: RunRow,
  applied: AppliedPlan,
  change: DirectoryChange,
): Promise<void> {
  await recordDepartments(db, run, applied);
  await recordMemberships(db, directory, run, applied);

  const changed: ItemRow[] = [
    ...applied.changedDepartments.map((item) =>
      withoutDepartments(item, { code: 'CHANGED_SINCE_REVIEW' }),
    ),
    ...applied.changedMoves
      .filter(({ membership }) => membership.changes)
      .map(({ item }) =>
        withoutDepartments(item, { code: 'CHANGED_SINCE_REVIEW' }),
      ),
  ];
  const vacant = vacantDepartments(change);
  const written: string[] = applied.departments.map(({ id }) => id);
  for (const { item, userId, membership } of applied.moves) {
    if (!membership.changes) continue;
    const names = vacant.get(userId) ?? [];
    const notes = [
      ...item.notes.filter(({ code }) => code !== 'LEADER_VACANT'),
      ...(names.length ? [leaderVacant(names)] : []),
    ];
    if (names.length || item.notes.some(({ code }) => code === 'LEADER_VACANT'))
      changed.push({ ...item, notes, departmentWritten: true });
    else written.push(item.id);
  }
  for (const ids of batches(written))
    await db.query
      .updateTable('userSyncRunItems')
      .set({ departmentWritten: true })
      .where('id', 'in', ids)
      .execute();
  await replaceAll(db, 'userSyncRunItems', changed);
}

/** Which department is which one of the source, for those that did not exist or were created again. */
async function recordDepartments(
  db: DatabaseConnection,
  { sourceId, settings }: RunRow,
  { ids, departments }: AppliedPlan,
): Promise<void> {
  const rows = departments
    .filter(({ data }) => data!.plan.action === 'create')
    .map(({ externalId, data }) => ({
      kind: 'source',
      externalId,
      departmentId: ids.get(data!.plan.key!)!,
      path: data!.department?.path ?? null,
    }));
  const placement = settings.plan.departments;
  const container = placement && containerId(placement);
  // It may also have been there already, below which the others were created.
  const root = departments
    .filter(({ data }) => data!.department?.parentId === null)
    .map(({ data }) => data!.plan.parentKey)
    .find((key) => key !== null);
  if (container && root)
    rows.push({
      kind: 'container',
      externalId: container,
      departmentId: ids.get(root)!,
      path: null,
    });
  for (const batch of batches(rows.filter(({ kind }) => kind === 'source')))
    await db.query
      .deleteFrom('userSyncDepartments')
      .where('sourceId', '=', sourceId)
      .where('kind', '=', 'source')
      .where(
        'externalId',
        'in',
        batch.map(({ externalId }) => externalId),
      )
      .execute();
  if (container && root)
    // Not by the external ID, which an earlier row may have in another case.
    for (const row of await departmentRows(db, [sourceId]))
      if (row.kind === 'container' && row.externalId === container)
        await db.query
          .deleteFrom('userSyncDepartments')
          .where('id', '=', row.id)
          .execute();
  const lastSeenAt = new Date();
  await insertAll(
    db,
    'userSyncDepartments',
    rows.map((row) => ({ id: randomUUID(), sourceId, ...row, lastSeenAt })),
  );
}

/**
 * Keeps where the source has each department now. Also of those that stay as they are here: whatever is below a
 * department that was renamed or moved in the source has another path there too.
 */
export async function recordPaths(
  db: DatabaseConnection,
  sourceId: string,
  items: readonly DepartmentItem[],
): Promise<void> {
  const paths = new Map(
    items.flatMap(({ externalId, data }) =>
      data?.department ? [[externalId, data.department.path] as const] : [],
    ),
  );
  const changed: { readonly id: string; readonly path: string | null }[] = [];
  for (const batch of batches([...paths.keys()]))
    for (const row of await db.query
      .selectFrom('userSyncDepartments')
      .selectAll()
      .where('sourceId', '=', sourceId)
      .where('kind', '=', 'source')
      .where('externalId', 'in', batch)
      .execute<{ id: string; externalId: string; path: string | null }>()) {
      const path = paths.get(row.externalId) ?? null;
      if (row.path !== path) changed.push({ ...row, path });
    }
  await replaceAll(db, 'userSyncDepartments', changed);
}

/** Which memberships this source created, and which department it calls the primary one. */
async function recordMemberships(
  db: DatabaseConnection,
  directory: DepartmentDirectory,
  run: RunRow,
  { ids, moves }: AppliedPlan,
): Promise<void> {
  const links = new Map<string, UserLinkRow>();
  for (const batch of batches(moves))
    for (const row of await db.query
      .selectFrom('userSyncUsers')
      .selectAll()
      .where('sourceId', '=', run.sourceId)
      .where(
        'externalId',
        'in',
        batch.map(({ item }) => item.externalId),
      )
      .execute<UserLinkRow>())
      links.set(row.externalId, row);
  const current = await currentAssignments(
    directory,
    db,
    moves
      .filter(({ membership }) => membership.changes)
      .map(({ userId }) => userId),
  );
  const changed: object[] = [];
  const added: SeenUser[] = [];
  for (const { item, userId, membership } of moves) {
    const link = links.get(item.externalId);
    const primaryDepartmentId = markerOf(membership, ids);
    const own = link?.assignmentIds ?? [];
    let assignmentIds = own;
    if (membership.changes) {
      const now = current.get(userId) ?? [];
      const created = new Set(membership.add.map((key) => ids.get(key)));
      assignmentIds = now
        .filter(
          ({ id, departmentId }) =>
            own.includes(id) || created.has(departmentId),
        )
        .map(({ id }) => id);
    }
    if (!link)
      added.push({
        externalId: item.externalId,
        userId,
        disabled: item.data!.user?.disabled === true,
        owns: item.data!.plan.owns,
        assignmentIds,
        primaryDepartmentId,
      });
    else if (
      membership.changes ||
      link.primaryDepartmentId !== primaryDepartmentId
    )
      changed.push({ ...link, assignmentIds, primaryDepartmentId });
  }
  await replaceAll(
    db,
    'userSyncUsers',
    changed as readonly { readonly id: string }[],
  );
  await insertSeen(db, run, added);
}

const markerOf = (
  { marker }: Move['membership'],
  ids: ReadonlyMap<string, string>,
): string | null =>
  marker.departmentId === null ? null : (ids.get(marker.departmentId) ?? null);

/** A user who has an account and nothing to write for it, such as somebody who only ever signed in. */
export interface SeenUser {
  readonly externalId: string;
  readonly userId: string;
  readonly disabled: boolean;
  readonly owns: boolean;
  readonly assignmentIds: readonly string[];
  readonly primaryDepartmentId: string | null;
}

export async function insertSeen(
  db: DatabaseConnection,
  { sourceId, settings }: Pick<RunRow, 'sourceId' | 'settings'>,
  users: readonly SeenUser[],
): Promise<void> {
  const owned = new Set<string>();
  const taken = new Set<string>();
  for (const batch of batches(users)) {
    // One account is one person of a source.
    for (const { userId } of await db.query
      .selectFrom('userSyncUsers')
      .select('userId')
      .where('sourceId', '=', sourceId)
      .where(
        'userId',
        'in',
        batch.map((user) => user.userId),
      )
      .execute<{ userId: string }>())
      taken.add(userId);
    for (const { ownedUserId } of await db.query
      .selectFrom('userSyncUsers')
      .select('ownedUserId')
      .where(
        'ownedUserId',
        'in',
        batch.map(({ userId }) => userId),
      )
      .execute<{ ownedUserId: string }>())
      owned.add(ownedUserId);
  }
  const added = users.filter(({ userId }) => {
    if (taken.has(userId)) return false;
    taken.add(userId);
    return true;
  });
  const at = new Date();
  await insertAll(
    db,
    'userSyncUsers',
    added.map(
      ({
        externalId,
        userId,
        disabled,
        owns,
        assignmentIds,
        primaryDepartmentId,
      }) => ({
        id: randomUUID(),
        sourceId,
        externalId,
        userId,
        ownedUserId: owns && !owned.has(userId) ? userId : null,
        createdBySync: false,
        linkedAt: at,
        assignmentIds,
        primaryDepartmentId,
        identityKey: settings.identityKey,
        sourceState: disabled ? 'disabled' : 'active',
        lastSeenAt: at,
      }),
    ),
  );
}

/** The departments each former leader left without any. */
function vacantDepartments({
  before,
  after,
}: DirectoryChange): Map<string, string[]> {
  const leadersOf = (
    assignments: DirectoryChange['before']['assignments'],
  ): Map<string, string[]> => {
    const leaders = new Map<string, string[]>();
    for (const [userId, rows] of assignments)
      for (const { departmentId, isLeader } of rows)
        if (isLeader)
          leaders.set(departmentId, [
            ...(leaders.get(departmentId) ?? []),
            userId,
          ]);
    return leaders;
  };
  const now = leadersOf(after.assignments);
  const vacant = new Map<string, string[]>();
  for (const [id, userIds] of leadersOf(before.assignments)) {
    const department = after.departments.get(id);
    if (now.has(id) || !department) continue;
    for (const userId of userIds)
      vacant.set(userId, [...(vacant.get(userId) ?? []), department.name]);
  }
  return vacant;
}

/** Nothing about departments was written, so whoever has nothing else is an error. */
async function failed(
  db: DatabaseConnection,
  runId: string,
  note: ItemNote,
  error?: unknown,
): Promise<DepartmentOutcome> {
  await db.transaction(async (transaction) => {
    await requireWriting(transaction, runId);
    const affected: ItemRow[] = [
      ...(await readItems(transaction, runId, 'department')).filter(
        ({ data }) => data?.plan.action !== 'none',
      ),
      ...(await readItems(transaction, runId, 'user')).filter(
        ({ data, result }) =>
          result !== 'error' && data?.plan.membership?.changes,
      ),
    ];
    await replaceAll(
      transaction,
      'userSyncRunItems',
      affected.map((item) => withoutDepartments(item, note)),
    );
  });
  return { ok: false, note, ...(error === undefined ? {} : { error }) };
}

const DEPARTMENT_FIELDS: readonly ItemChange['field'][] = [
  'primaryDepartment',
  'department',
];
const DEPARTMENT_NOTES: readonly NoteCode[] = [
  'MEMBERSHIP_KEPT',
  'LEADER_VACANT',
  'REPORTING_CYCLE',
];

/**
 * What an item says when its account was written and its departments were not, or neither was. Who reports to each other
 * is said with every account, because there may be no other item that names them.
 */
export function withoutDepartments<T extends ItemRow>(
  item: T,
  note: ItemNote,
): T {
  if (!item.accountWritten)
    return { ...item, result: 'error', notes: [note], changes: null };
  const changes = (item.changes ?? []).filter(
    ({ field }) => !DEPARTMENT_FIELDS.includes(field),
  );
  return {
    ...item,
    notes: [
      ...item.notes.filter(({ code }) => !DEPARTMENT_NOTES.includes(code)),
      ...(note.code === 'REPORTING_CYCLE' ? [note] : []),
      { code: 'MEMBERSHIP_NOT_WRITTEN' },
    ],
    changes: changes.length ? changes : null,
  };
}

function noteOf(error: unknown): ItemNote {
  if (error instanceof DirectoryChangedError)
    return { code: 'CHANGED_SINCE_REVIEW' };
  if (error instanceof Error && 'reason' in error) {
    const metadata = 'metadata' in error ? error.metadata : undefined;
    if (
      error.reason === 'REPORTING_CYCLE' &&
      typeof metadata === 'object' &&
      metadata !== null &&
      'chain' in metadata &&
      Array.isArray(metadata.chain)
    )
      return reportingCycle(cycleText(metadata.chain.map(String)));
  }
  return { code: 'WRITE_FAILED' };
}
