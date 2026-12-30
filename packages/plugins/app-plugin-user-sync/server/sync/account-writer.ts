/** Writes one user of a sync: the account, what it is bound to, its permission sets and who it belongs to. */
import { randomUUID } from 'node:crypto';

import type {
  Auth,
  AuthTransaction,
} from '@nocobase/app-plugin-authentication/server';
import type { PermissionSetsApi } from '@nocobase/app-plugin-authorization';
import {
  isUniqueConstraintViolation,
  type DatabaseConnection,
} from '@nocobase/db';

import type { NoteCode } from '../../shared/runs.js';
import { linkBlocked, sameName } from '../plan/build.js';
import type { AccountBase, UserBase } from '../plan/types.js';
import { checkpoint } from './checkpoint.js';
import { lookUpAccounts, type LookupOptions } from './lookup.js';
import { updateOne, type ItemData, type UserItem } from './rows.js';

export interface AccountWriterOptions {
  readonly db: DatabaseConnection;
  readonly auth: Pick<Auth, 'withTransaction'>;
  readonly permissionSets: () => PermissionSetsApi;
  readonly lookup: LookupOptions;
  readonly runId: string;
  readonly identityKey: string;
  /** Assigned to accounts this sync creates. */
  readonly newAccountSets: readonly string[];
}

/** The sync is no longer being written: it was found to be interrupted. Nothing more may be written. */
export class SyncStoppedError extends Error {
  public override readonly name: string = 'SyncStoppedError';
}

/** Why one user was not written; everything about it was rolled back. */
class UserRefusedError extends Error {
  public constructor(public readonly code: NoteCode) {
    super(code);
  }
}

export type WriteOutcome =
  | { readonly written: true }
  | {
      readonly written: false;
      readonly code: NoteCode;
      readonly error: unknown;
    };

/** Everything in one transaction, which commits only while the sync is still being written. */
export async function writeUser(
  options: AccountWriterOptions,
  item: UserItem,
): Promise<WriteOutcome> {
  try {
    await options.db.transaction((transaction) =>
      options.auth.withTransaction(transaction, async (auth) => {
        await writeAll(options, auth, item);
        await checkpoint('write:beforeCommit');
        await requireWriting(transaction, options.runId);
        await transaction.query
          .updateTable('userSyncRunItems')
          .set({ accountWritten: true })
          .where('id', '=', item.id)
          .execute();
      }),
    );
    return { written: true };
  } catch (error) {
    if (error instanceof SyncStoppedError) throw error;
    return { written: false, code: codeOf(error), error };
  }
}

/**
 * Locks the sync until the transaction ends, so that it cannot be ended as interrupted meanwhile. Always before its
 * items: ending it locks them in that order too, and the other way round both would wait for each other.
 */
export async function requireWriting(
  transaction: DatabaseConnection,
  runId: string,
): Promise<void> {
  const writing = await updateOne(
    transaction.query
      .updateTable('userSyncRuns')
      .set({ updatedAt: new Date() })
      .where('id', '=', runId)
      .where('status', '=', 'writing'),
  );
  if (!writing) throw new SyncStoppedError();
}

async function writeAll(
  options: AccountWriterOptions,
  auth: AuthTransaction,
  { externalId, data }: UserItem,
): Promise<void> {
  if (!data?.user) throw new UserRefusedError('WRITE_FAILED');
  const { plan, user } = data;
  const db = auth.connection;
  // First: whatever is read afterwards stays true until the transaction ends.
  if (plan.accountId) await auth.lockUser(plan.accountId);
  const [now] = await lookUpAccounts(db, options.lookup, [user]);
  if (!unchanged(options.lookup.sourceId, externalId, data, now))
    throw new UserRefusedError('CHANGED_SINCE_REVIEW');

  const { providerId } = options.lookup;
  let userId = plan.accountId;
  if (plan.create) {
    const sets = options.permissionSets().withTransaction(db);
    for (const key of options.newAccountSets)
      if (!(await sets.get(key)))
        throw new UserRefusedError('PERMISSION_SET_MISSING');
    userId = await createAccount(auth, plan.create, providerId, externalId);
    // Creating an account may have assigned some of them already.
    const subject = { type: 'user', id: userId };
    const held = new Set(
      options.newAccountSets.length
        ? (await sets.getEffective({ principal: subject })).map(
            ({ key }) => key,
          )
        : [],
    );
    for (const permissionSet of new Set(options.newAccountSets))
      if (!held.has(permissionSet))
        await sets.assign({ subject, permissionSet });
  }
  if (!userId) throw new UserRefusedError('WRITE_FAILED');
  if (plan.action === 'link' && providerId !== null && now.boundTo === null)
    // The account may be bound already, when it was found by its external ID.
    if (
      !(await auth.linkAccount({ providerId, accountId: externalId, userId }))
    )
      throw declined();
  if (plan.profile) {
    const updated = await auth.updateUser(userId, {
      ...plan.profile,
      ...(plan.profile.email ? { emailVerified: false } : {}),
    });
    if (!updated) throw declined();
  }
  await recordLink(options, db, data, externalId, userId);
}

async function createAccount(
  auth: AuthTransaction,
  { name, email, username }: NonNullable<ItemData['plan']['create']>,
  providerId: string | null,
  externalId: string,
): Promise<string> {
  const profile = {
    name,
    email,
    emailVerified: false,
    ...(username ? { username } : {}),
  };
  if (providerId !== null) {
    const created = await auth.createUserWithAccount(profile, {
      providerId,
      accountId: externalId,
    });
    if (!created) throw declined();
    return created.user.id;
  }
  // Nobody signs in through a source with a connection of its own, so there is nothing to bind.
  const created = (await auth.betterAuth(({ internalAdapter }) =>
    internalAdapter.createUser(profile, { method: 'admin' }),
  )) as { readonly id: string } | null;
  if (!created) throw declined();
  return created.id;
}

/** Remembers which person of the source the account is, and which source updates it. */
async function recordLink(
  { lookup, identityKey }: AccountWriterOptions,
  db: DatabaseConnection,
  { plan, base, user }: ItemData,
  externalId: string,
  userId: string,
): Promise<void> {
  if (plan.owns)
    await db.query
      .updateTable('userSyncUsers')
      .set({ ownedUserId: null })
      .where('ownedUserId', '=', userId)
      .where('sourceId', '!=', lookup.sourceId)
      .execute();
  const now = new Date();
  const seen = {
    ownedUserId: plan.owns ? userId : null,
    identityKey,
    sourceState: user?.disabled ? 'disabled' : 'active',
    lastSeenAt: now,
  };
  if (base.mappedTo) {
    await db.query
      .updateTable('userSyncUsers')
      .set(seen)
      .where('sourceId', '=', lookup.sourceId)
      .where('externalId', '=', externalId)
      .execute();
    return;
  }
  await db.query
    .insertInto('userSyncUsers')
    .values({
      id: randomUUID(),
      sourceId: lookup.sourceId,
      externalId,
      userId,
      createdBySync: plan.action === 'create',
      linkedAt: now,
      assignmentIds: [],
      primaryDepartmentId: null,
      ...seen,
    })
    .execute();
}

/** Whether what the plan relied on is still so. Whatever else changed about the account does not matter. */
function unchanged(
  sourceId: string,
  externalId: string,
  { base, plan, user }: ItemData,
  now: UserBase,
): boolean {
  if (now.boundTo !== base.boundTo || now.mappedTo !== base.mappedTo)
    return false;
  if (
    plan.action !== 'update' &&
    // Someone else may have got the username or the email since, and somebody may have given it up.
    (now.byUsername !== base.byUsername || now.byEmail !== base.byEmail)
  )
    return false;
  if (!plan.accountId) return true;

  const before = accountOf(base, plan.accountId);
  const after = accountOf(now, plan.accountId);
  if (
    !before ||
    !after ||
    before.disabled !== after.disabled ||
    before.deleted !== after.deleted ||
    before.service !== after.service ||
    ownerOf(before) !== ownerOf(after)
  )
    return false;
  if (
    plan.action === 'link' &&
    (linkBlocked(after, sourceId, externalId) ||
      (plan.auto && !(user && sameName(user, after))))
  )
    return false;
  const { profile } = plan;
  if (profile?.name !== undefined && before.name !== after.name) return false;
  return (
    profile?.email === undefined ||
    (before.email === after.email &&
      (now.byEmail === null || now.byEmail === after.id))
  );
}

function accountOf(base: UserBase, id: string): AccountBase | undefined {
  return base.accounts.find((account) => account.id === id);
}

function ownerOf(account: AccountBase): string | undefined {
  return account.links.find(({ owned }) => owned)?.sourceId;
}

/** A hook of the application refused the write without an error; leaving out only that step would be half a user. */
const declined = (): Error => new UserRefusedError('WRITE_FAILED');

/** Better Auth's answers for a unique value another write took first. */
const TAKEN = new Set([
  'USERNAME_IS_ALREADY_TAKEN',
  'USER_ALREADY_EXISTS',
  'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
]);

function codeOf(error: unknown): NoteCode {
  if (error instanceof UserRefusedError) return error.code;
  if (isUniqueConstraintViolation(error)) return 'CHANGED_SINCE_REVIEW';
  const body: unknown =
    error instanceof Error && 'body' in error ? error.body : undefined;
  return typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    TAKEN.has(String(body.code))
    ? 'CHANGED_SINCE_REVIEW'
    : 'WRITE_FAILED';
}
