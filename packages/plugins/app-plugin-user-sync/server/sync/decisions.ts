/** The choices made while reviewing: each is kept, and the latest one about a person counts. */
import { randomUUID } from 'node:crypto';

import type { DatabaseConnection } from '@nocobase/db';

import type { IgnoredItem, ItemKind, ReviewAction } from '../../shared/runs.js';
import {
  batches,
  insertAll,
  type ItemRow,
  type RunRow,
  type RunSettings,
} from './rows.js';

export interface DecisionRow {
  readonly id: string;
  readonly runId: string;
  readonly kind: ItemKind;
  readonly externalId: string;
  readonly name: string | null;
  readonly action: ReviewAction;
  readonly targetId: string | null;
  readonly actorName: string;
  readonly createdAt: Date;
  readonly restoredAt: Date | null;
}

/**
 * The latest choice about each person, made while the source pointed at the same directory: in another one the same
 * external ID may be someone else. Without a key it cannot be told, and every choice counts.
 */
export async function latestDecisions(
  db: DatabaseConnection,
  sourceId: string,
  identityKey: string | undefined,
): Promise<ReadonlyMap<string, DecisionRow>> {
  const runs = await db.query
    .selectFrom('userSyncRuns')
    .select(['id', 'settings'])
    .where('sourceId', '=', sourceId)
    .where('status', '!=', 'draft')
    .execute<{ id: string; settings: Partial<RunSettings> }>();
  const valid = new Set(
    runs
      .filter(
        ({ settings }) =>
          identityKey === undefined || settings.identityKey === identityKey,
      )
      .map(({ id }) => id),
  );
  const latest = new Map<string, DecisionRow>();
  if (valid.size === 0) return latest;
  const rows = await db.query
    .selectFrom('userSyncDecisions')
    .select([
      'id',
      'runId',
      'kind',
      'externalId',
      'name',
      'action',
      'targetId',
      'actorName',
      'createdAt',
      'restoredAt',
    ])
    .where('sourceId', '=', sourceId)
    .orderBy('createdAt')
    .execute<DecisionRow>();
  for (const row of rows)
    if (valid.has(row.runId)) latest.set(keyOf(row.kind, row.externalId), row);
  return latest;
}

export const keyOf = (kind: ItemKind, externalId: string): string =>
  `${kind}:${externalId}`;

export function isAlwaysIgnored(decision: DecisionRow | undefined): boolean {
  return decision?.action === 'ignoreAlways' && decision.restoredAt === null;
}

export function ignoredItem(row: DecisionRow): IgnoredItem {
  return {
    kind: row.kind,
    externalId: row.externalId,
    name: row.name,
    actorName: row.actorName,
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

/** Keeps one row for every user that had to be reviewed, also where nothing was chosen. */
export async function saveDecisions(
  db: DatabaseConnection,
  run: Pick<RunRow, 'id' | 'sourceId' | 'actorId' | 'actorName'>,
  items: readonly ItemRow[],
): Promise<void> {
  const createdAt = new Date();
  await insertAll(
    db,
    'userSyncDecisions',
    items.flatMap(({ kind, externalId, name, username, email, data }) => {
      if (!data?.review) return [];
      const { review, choice, base } = data;
      return [
        {
          id: randomUUID(),
          runId: run.id,
          sourceId: run.sourceId,
          kind,
          externalId,
          name: name ?? username ?? email,
          matches: review.candidates.map(({ accountId, match }) => {
            const account = base.accounts.find(({ id }) => id === accountId);
            return { id: accountId, name: account?.name ?? null, match };
          }),
          reason: reasonOf(review),
          action: choice?.action ?? 'ignoreOnce',
          targetId: choice?.action === 'link' ? choice.targetId : null,
          newName: null,
          actorId: run.actorId,
          actorName: run.actorName,
          createdAt,
          restoredById: null,
          restoredByName: null,
          restoredAt: null,
        },
      ];
    }),
  );
}

export async function restoreDecisions(
  db: DatabaseConnection,
  ids: readonly string[],
  actor: { readonly id: string; readonly name: string },
): Promise<void> {
  for (const batch of batches(ids))
    await db.query
      .updateTable('userSyncDecisions')
      .set({
        restoredById: actor.id,
        restoredByName: actor.name,
        restoredAt: new Date(),
      })
      .where('id', 'in', batch)
      .where('restoredAt', 'is', null)
      .execute();
}

function reasonOf({
  candidates,
  shared,
  noName,
  nameDiffers,
}: NonNullable<NonNullable<ItemRow['data']>['review']>): string {
  if (candidates.length > 1) return 'twoAccounts';
  const blocked = candidates.find(({ blocked: reason }) => reason)?.blocked;
  if (blocked) return blocked;
  if (shared) return 'shared';
  if (noName) return 'noName';
  if (nameDiffers) return 'nameDiffers';
  return 'confirm';
}
