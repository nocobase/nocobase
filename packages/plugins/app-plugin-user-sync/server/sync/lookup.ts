import type { DatabaseConnection } from '@nocobase/db';

import type { AccountBase, PlanUser, UserBase } from '../plan/types.js';
import { batches, USER_LINK_COLUMNS, type UserLinkRow } from './rows.js';

/** Which of these accounts hold a permission set without restrictions. */
export type UnrestrictedLookup = (
  db: DatabaseConnection,
  userIds: readonly string[],
) => Promise<ReadonlySet<string>>;

export interface LookupOptions {
  readonly sourceId: string;
  /** The provider people sign in through; `null` for a source with a connection of its own. */
  readonly providerId: string | null;
  /** Whether what a source recorded about a person still belongs to the directory it points at. */
  readonly isValid: (row: UserLinkRow) => boolean;
  readonly unrestricted: UnrestrictedLookup;
}

interface AccountRow {
  readonly id: string;
  readonly name: string;
  readonly username: string | null;
  readonly email: string;
  readonly kind: string | null;
  readonly disabledAt: Date | null;
  readonly deletedAt: Date | null;
}

const ACCOUNT_COLUMNS = [
  'id',
  'name',
  'username',
  'email',
  'kind',
  'disabledAt',
  'deletedAt',
] as const;

/**
 * Finds the accounts users of a source lead to, for the plan and, with a single user on its transaction, once more
 * right before writing. The result has the order of `users`. Departments are not looked up here.
 */
export async function lookUpAccounts(
  db: DatabaseConnection,
  options: LookupOptions,
  users: readonly Pick<PlanUser, 'externalId' | 'username' | 'email'>[],
): Promise<UserBase[]> {
  const found: UserBase[] = [];
  for (const batch of batches(users))
    found.push(...(await lookUpBatch(db, options, batch)));
  return found;
}

async function lookUpBatch(
  db: DatabaseConnection,
  options: LookupOptions,
  users: readonly Pick<PlanUser, 'externalId' | 'username' | 'email'>[],
): Promise<UserBase[]> {
  const externalIds = users.map(({ externalId }) => externalId);
  const accounts = new Map<string, AccountRow>();
  const byUsername = new Map<string, string>();
  const byEmail = new Map<string, string>();
  const boundTo = new Map<string, string>();
  const mappedTo = new Map<string, string>();

  for (const row of await selectAccounts(
    db,
    'username',
    users.flatMap(({ username }) => (username ? [username.toLowerCase()] : [])),
  )) {
    accounts.set(row.id, row);
    if (row.username) byUsername.set(row.username.toLowerCase(), row.id);
  }
  for (const row of await selectAccounts(
    db,
    'email',
    users.flatMap(({ email }) => (email ? [email] : [])),
  )) {
    accounts.set(row.id, row);
    byEmail.set(row.email.toLowerCase(), row.id);
  }
  if (options.providerId !== null)
    for (const row of await db.query
      .selectFrom('account')
      .select(['accountId', 'userId'])
      .where('providerId', '=', options.providerId)
      .where('accountId', 'in', externalIds)
      .execute<{ accountId: string; userId: string }>())
      boundTo.set(row.accountId, row.userId);
  for (const row of await db.query
    .selectFrom('userSyncUsers')
    .select([...USER_LINK_COLUMNS])
    .where('sourceId', '=', options.sourceId)
    .where('externalId', 'in', externalIds)
    .execute<UserLinkRow>())
    if (options.isValid(row)) mappedTo.set(row.externalId, row.userId);

  const ids = [
    ...new Set([...accounts.keys(), ...boundTo.values(), ...mappedTo.values()]),
  ];
  for (const row of await selectAccounts(
    db,
    'id',
    ids.filter((id) => !accounts.has(id)),
  ))
    accounts.set(row.id, row);
  const links = await linksOf(db, options, ids);
  const bound = await boundIdsOf(db, options.providerId, ids);

  // Only accounts that could be linked have to be checked, not everyone who was synced before.
  const candidates = new Set<string>();
  const bases = users.map(({ externalId, username, email }) => {
    const base = {
      boundTo: boundTo.get(externalId) ?? null,
      mappedTo: mappedTo.get(externalId) ?? null,
      byUsername: byUsername.get(username?.toLowerCase() ?? '') ?? null,
      byEmail: byEmail.get(email ?? '') ?? null,
    };
    if (!base.boundTo && !base.mappedTo)
      for (const id of [base.byUsername, base.byEmail])
        if (id) candidates.add(id);
    return base;
  });
  const unrestricted = candidates.size
    ? await options.unrestricted(db, [...candidates])
    : new Set<string>();

  return bases.map((base) => ({
    ...base,
    accounts: [
      ...new Set([base.mappedTo, base.boundTo, base.byUsername, base.byEmail]),
    ].flatMap((id): AccountBase[] => {
      const row = id ? accounts.get(id) : undefined;
      if (!row) return [];
      return [
        {
          id: row.id,
          name: row.name,
          username: row.username,
          email: row.email,
          disabled: row.disabledAt !== null,
          deleted: row.deletedAt !== null,
          service: row.kind === 'service',
          unrestricted: unrestricted.has(row.id),
          boundIds: bound.get(row.id) ?? [],
          links: links.get(row.id) ?? [],
          assignments: [],
        },
      ];
    }),
  }));
}

async function selectAccounts(
  db: DatabaseConnection,
  field: 'id' | 'username' | 'email',
  values: readonly string[],
): Promise<AccountRow[]> {
  if (values.length === 0) return [];
  return db.query
    .selectFrom('user')
    .select([...ACCOUNT_COLUMNS])
    .where(field, 'in', [...new Set(values)])
    .execute<AccountRow>();
}

async function linksOf(
  db: DatabaseConnection,
  { isValid }: LookupOptions,
  userIds: readonly string[],
): Promise<Map<string, AccountBase['links'][number][]>> {
  const links = new Map<string, AccountBase['links'][number][]>();
  for (const batch of batches(userIds))
    for (const row of await db.query
      .selectFrom('userSyncUsers')
      .select([...USER_LINK_COLUMNS])
      .where('userId', 'in', batch)
      .execute<UserLinkRow>()) {
      if (!isValid(row)) continue;
      const known = links.get(row.userId) ?? [];
      known.push({
        sourceId: row.sourceId,
        externalId: row.externalId,
        linkedAt: new Date(row.linkedAt).toISOString(),
        state: row.sourceState,
        owned: row.ownedUserId !== null,
        assignmentIds: row.assignmentIds,
        primaryDepartmentId: row.primaryDepartmentId,
      });
      links.set(row.userId, known);
    }
  return links;
}

async function boundIdsOf(
  db: DatabaseConnection,
  providerId: string | null,
  userIds: readonly string[],
): Promise<Map<string, string[]>> {
  const bound = new Map<string, string[]>();
  if (providerId === null) return bound;
  for (const batch of batches(userIds))
    for (const row of await db.query
      .selectFrom('account')
      .select(['accountId', 'userId'])
      .where('providerId', '=', providerId)
      .where('userId', 'in', batch)
      .execute<{ accountId: string; userId: string }>())
      bound.set(row.userId, [...(bound.get(row.userId) ?? []), row.accountId]);
  return bound;
}
