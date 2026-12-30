/** The rows of the tables a sync works on, and small helpers for reading and writing many of them. */
import type { DatabaseConnection } from '@nocobase/db';

import type { ConnectionMode } from '../../shared/contracts.js';
import type {
  ItemChange,
  ItemNote,
  ItemResult,
  RunCounts,
  RunIssue,
  RunPhase,
  RunStatus,
} from '../../shared/runs.js';
import type { Values } from '../../shared/values.js';
import type {
  Choice,
  PlanSettings,
  PlanSource,
  PlanUser,
  SourceState,
  UserBase,
  UserPlan,
  UserReview,
} from '../plan/types.js';
import type { SettingReads } from '../sources/reads.js';
import type { Hold } from '../sources/runs.js';
import type { UserSyncText } from '../source-types.js';

/** The settings of the source when the sync started, without anything secret. */
export interface RunSettings {
  readonly sourceTypeLabel: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticator: string | null;
  readonly identity: Values;
  readonly identityKey: string;
  readonly providerId: string;
  /**
   * A fingerprint of everything the draft depends on, secrets included. When it does not match the source any more, the
   * draft is over. `null` once the sync writes.
   */
  readonly sourceKey: string | null;
  /** The revision of the configuration store the source was opened with. */
  readonly configRevision?: string;
  /** Which settings of the authenticator the source depends on. Paths only. */
  readonly authenticatorReads?: SettingReads;
  /** The changes being saved that keep the draft from going on. */
  readonly holds?: readonly Hold[];
  readonly syncUsers: boolean;
  readonly syncDepartments: boolean;
  readonly plan: PlanSettings;
}

/** What the preview is worked out from again whenever choices change. Cleared once the sync is finished. */
export interface ReviewBase {
  readonly sources: Readonly<Record<string, PlanSource>>;
  readonly reviewCount: number;
  readonly hasWrites: boolean;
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
  /** `sourceChanged`, or a hold while a change of the source is being saved. */
  readonly invalidReason: string | null;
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

export interface ItemRow {
  readonly id: string;
  readonly runId: string;
  readonly kind: 'user';
  readonly externalId: string;
  readonly position: number;
  readonly name: string | null;
  readonly username: string | null;
  readonly email: string | null;
  readonly result: ItemResult | null;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[] | null;
  readonly accountWritten: boolean;
  readonly departmentWritten: boolean;
  readonly data: ItemData | null;
}

export interface UserLinkRow {
  readonly id: string;
  readonly sourceId: string;
  readonly externalId: string;
  readonly userId: string;
  readonly ownedUserId: string | null;
  readonly linkedAt: Date;
  readonly identityKey: string;
  readonly sourceState: SourceState;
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

/** Every item of a draft, in order, with what it was compared with. */
export async function readItems(
  db: DatabaseConnection,
  runId: string,
): Promise<ItemRow[]> {
  const items: ItemRow[] = [];
  for (;;) {
    const page = await db.query
      .selectFrom('userSyncRunItems')
      .selectAll()
      .where('runId', '=', runId)
      .where('kind', '=', 'user')
      .where('position', '>', items.at(-1)?.position ?? -1)
      .orderBy('position')
      .limit(1000)
      .execute<ItemRow>();
    items.push(...page);
    if (page.length < 1000) return items;
  }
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
