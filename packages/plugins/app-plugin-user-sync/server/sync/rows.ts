/** The rows of the tables a sync works on, and small helpers for reading and writing many of them. */
import type { DatabaseConnection } from '@nocobase/db';

import type { ConnectionMode } from '../../shared/contracts.js';
import type {
  ItemChange,
  ItemNote,
  ItemResult,
  RunCounts,
  RunIssue,
  RunItemListMeta,
  RunPhase,
  RunStatus,
} from '../../shared/runs.js';
import type { Values } from '../../shared/values.js';
import type {
  Choice,
  DepartmentChoice,
  DepartmentPlan,
  DepartmentReview,
  DirectoryBase,
  PlanDepartment,
  PlanSettings,
  PlanSource,
  PlanUser,
  SourceState,
  UserBase,
  UserPlan,
  UserReview,
} from '../plan/types.js';
import type { UserSyncText } from '../source-types.js';

/** The settings of the source when the sync started, without anything secret. */
export interface RunSettings {
  readonly sourceTypeLabel: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticator: string | null;
  readonly identity: Values;
  readonly identityKey: string;
  readonly providerId: string;
  readonly syncUsers: boolean;
  readonly syncDepartments: boolean;
  readonly plan: PlanSettings;
}

/** What the preview is worked out from again whenever choices change. Cleared once the sync is finished. */
export interface ReviewBase {
  readonly sources: Readonly<Record<string, PlanSource>>;
  readonly reviewCount: number;
  readonly departmentReviewCount: number;
  readonly hasWrites: boolean;
  /** `null` while departments are not synced. */
  readonly directory: DirectoryBase | null;
  /** The department everything goes below, for the preview. */
  readonly root: RunItemListMeta['root'];
  /** The people who would report to each other, by name. No department can be written then. */
  readonly cycle: string | null;
}

export interface RunRow {
  readonly id: string;
  readonly sourceId: string;
  readonly sourceName: string;
  readonly status: RunStatus;
  readonly phase: RunPhase | null;
  readonly result: string | null;
  readonly error: {
    readonly code: string;
    readonly text: UserSyncText | string;
  } | null;
  readonly invalidReason: 'sourceChanged' | null;
  readonly actorId: string;
  readonly actorName: string;
  readonly settings: RunSettings;
  readonly reviewBase: ReviewBase | null;
  readonly planVersion: string | null;
  readonly usersRead: number;
  readonly departmentsRead: number;
  readonly complete: boolean;
  readonly issues: readonly RunIssue[] | null;
  readonly createdCount: number;
  readonly linkedCount: number;
  readonly updatedCount: number;
  readonly errorCount: number;
  readonly ignoredCount: number;
  readonly reminderCount: number;
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly deadlineAt: Date | null;
}

/** The part of an item only its draft needs. */
export interface ItemData {
  readonly user: PlanUser | null;
  readonly base: UserBase;
  readonly alwaysIgnored: boolean;
  /** Chosen before without success, so it is offered again. */
  readonly preset: Choice | null;
  readonly choice: Choice | null;
  readonly plan: UserPlan;
  readonly review: UserReview | null;
}

export interface DepartmentData {
  readonly department: PlanDepartment | null;
  readonly alwaysIgnored: boolean;
  readonly preset: DepartmentChoice | null;
  readonly choice: DepartmentChoice | null;
  readonly plan: DepartmentPlan;
  readonly review: DepartmentReview | null;
}

interface ItemColumns {
  readonly id: string;
  readonly runId: string;
  readonly externalId: string;
  readonly position: number;
  readonly name: string | null;
  readonly username: string | null;
  readonly email: string | null;
  readonly path: readonly string[] | null;
  readonly result: ItemResult | null;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[] | null;
  readonly accountWritten: boolean;
  readonly departmentWritten: boolean;
}

export interface UserItem extends ItemColumns {
  readonly kind: 'user';
  readonly data: ItemData | null;
}

export interface DepartmentItem extends ItemColumns {
  readonly kind: 'department';
  readonly data: DepartmentData | null;
}

export type ItemRow = UserItem | DepartmentItem;

export interface UserLinkRow {
  readonly id: string;
  readonly sourceId: string;
  readonly externalId: string;
  readonly userId: string;
  readonly ownedUserId: string | null;
  readonly linkedAt: Date;
  readonly identityKey: string;
  readonly sourceState: SourceState;
  readonly assignmentIds: readonly string[];
  readonly primaryDepartmentId: string | null;
}

export const USER_LINK_COLUMNS = [
  'id',
  'sourceId',
  'externalId',
  'userId',
  'ownedUserId',
  'linkedAt',
  'identityKey',
  'sourceState',
  'assignmentIds',
  'primaryDepartmentId',
] as const;

/** How many values one statement names. Every supported database accepts that many. */
export const LOOKUP_BATCH = 500;
export const WRITE_BATCH = 200;

export function* batches<T>(
  values: readonly T[],
  size: number = LOOKUP_BATCH,
): Generator<readonly T[]> {
  for (let start = 0; start < values.length; start += size)
    yield values.slice(start, start + size);
}

export async function readRun(
  db: DatabaseConnection,
  id: string,
): Promise<RunRow | undefined> {
  return db.query
    .selectFrom('userSyncRuns')
    .selectAll()
    .where('id', '=', id)
    .executeTakeFirst<RunRow>();
}

/** Every user or department of a draft, in order, with what it was compared with. */
export async function readItems<K extends ItemRow['kind']>(
  db: DatabaseConnection,
  runId: string,
  kind: K,
): Promise<Extract<ItemRow, { kind: K }>[]> {
  const items: Extract<ItemRow, { kind: K }>[] = [];
  for (;;) {
    const page = await db.query
      .selectFrom('userSyncRunItems')
      .selectAll()
      .where('runId', '=', runId)
      .where('kind', '=', kind)
      .where('position', '>', items.at(-1)?.position ?? -1)
      .orderBy('position')
      .limit(1000)
      .execute<Extract<ItemRow, { kind: K }>>();
    items.push(...page);
    if (page.length < 1000) return items;
  }
}

/** Much faster than updating row by row, which would take minutes for a large source. */
export async function replaceAll(
  db: DatabaseConnection,
  table: string,
  rows: readonly { readonly id: string }[],
): Promise<void> {
  for (const batch of batches(rows))
    await db.query
      .deleteFrom(table)
      .where(
        'id',
        'in',
        batch.map(({ id }) => id),
      )
      .execute();
  await insertAll(db, table, rows);
}

export async function insertAll(
  db: DatabaseConnection,
  table: string,
  rows: readonly object[],
): Promise<void> {
  for (const batch of batches(rows, WRITE_BATCH))
    await db.query
      .insertInto(table)
      .values(batch as readonly Record<string, unknown>[])
      .execute();
}

/** Whether an update that names one row by its state found it. */
export async function updateOne(query: {
  execute(): Promise<{ readonly updatedCount?: number }>;
}): Promise<boolean> {
  return ((await query.execute()).updatedCount ?? 0) > 0;
}

export function countsOf(row: RunRow): RunCounts {
  return {
    created: row.createdCount,
    linked: row.linkedCount,
    updated: row.updatedCount,
    errors: row.errorCount,
    ignored: row.ignoredCount,
    reminders: row.reminderCount,
  };
}

export function countColumns(
  counts: Record<ItemResult, number>,
): Record<string, number> {
  return {
    createdCount: counts.create,
    linkedCount: counts.link,
    updatedCount: counts.update,
    errorCount: counts.error,
    ignoredCount: counts.ignore,
    reminderCount: counts.reminder,
  };
}
