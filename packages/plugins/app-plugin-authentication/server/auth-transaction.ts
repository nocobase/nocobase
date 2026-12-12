/**
 * Trusted user and account writes on a transaction the caller owns: `Auth.withTransaction(transaction, work)`. The
 * operations go through Better Auth's adapters, so the configured database hooks and user initializers run as they do
 * for a sign-in, and they write through the caller's transaction, so they commit or roll back with the caller's own
 * writes. Binding Better Auth's adapter to the transaction stays here, in the plugin that owns Better Auth.
 */
import { runWithAdapter, runWithTransaction } from '@better-auth/core/context';
import type { DatabaseConnection } from '@nocobase/db';
import type { Account, AuthContext, User } from 'better-auth';
import type { Knex } from 'knex';

import { bindAuthTransactionConnection } from './better-auth/transaction-connection.js';
import { lockUserForAdministration } from './user-administration.js';

/** A user row as Better Auth reads it, with the fields NocoBase adds (`kind`, `disabledAt`, `deletedAt`, …). */
export type AuthUserRecord = User & Record<string, unknown>;

/** An account row: a user's link to a sign-in provider, or the credential account that holds a password. */
export type AuthAccountRecord = Account;

/** What identifies a linked account: the provider and the provider's stable id for the person (`issuer + subject`). */
export interface AuthAccountKey {
  readonly providerId: string;
  readonly accountId: string;
}

/** The profile of a user `createUserWithAccount()` creates. */
export interface NewAuthUser {
  readonly name: string;
  /** Stored lowercase. Required and unique; use an address under a reserved domain such as `.invalid` when there is none. */
  readonly email: string;
  /** `false` unless the caller has verified the address itself. */
  readonly emailVerified?: boolean;
  readonly image?: string | null;
  /** Stored lowercase. Must satisfy the username rules and be free; leave it out otherwise. */
  readonly username?: string;
}

/** The profile fields `updateUser()` changes. */
export type AuthUserChanges = Partial<NewAuthUser>;

/**
 * Trusted user and account operations on the caller's transaction, given to the work of `Auth.withTransaction()` and
 * valid only while it runs. They authorize nothing: the caller has decided that the operation is allowed. Reads return
 * rows whatever their state; check `deletedAt`, `disabledAt` and `kind` where it matters.
 */
export interface AuthTransaction {
  /** The caller's transaction, for its own writes that must commit with these. */
  readonly connection: DatabaseConnection;
  findUserById(userId: string): Promise<AuthUserRecord | null>;
  /** Compared case-insensitively. */
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  /** Compared with the stored, lowercase username. */
  findUserByUsername(username: string): Promise<AuthUserRecord | null>;
  findAccount(key: AuthAccountKey): Promise<AuthAccountRecord | null>;
  /** Every account of the user: its links to providers and its credential account. */
  listAccounts(userId: string): Promise<AuthAccountRecord[]>;
  /**
   * Creates a user linked to a provider account, both or neither: `null` when an account hook declines the link, with
   * the user rolled back. A user hook that declines the user fails it with Better Auth's `APIError`. User initializers
   * run in the transaction.
   */
  createUserWithAccount(
    user: NewAuthUser,
    account: AuthAccountKey,
  ): Promise<{ user: AuthUserRecord; account: AuthAccountRecord } | null>;
  /** Links an existing user to a provider account; `null` when an account hook declines it. */
  linkAccount(
    account: AuthAccountKey & { readonly userId: string },
  ): Promise<AuthAccountRecord | null>;
  /** Changes a user's profile and refreshes the user's cached sessions; `null` for an unknown user or a declined change. */
  updateUser(
    userId: string,
    changes: AuthUserChanges,
  ): Promise<AuthUserRecord | null>;
  /**
   * Locks the user's row until the transaction ends (`FOR UPDATE`; SQLite's write lock), as user deletion and other
   * administration of the account do. Two transactions that lock the same user run one after the other, so a decision
   * read after the lock stays true until commit.
   */
  lockUser(userId: string): Promise<void>;
  /**
   * Runs `call` with Better Auth's context bound to the transaction, for an operation the methods above do not cover.
   * Its adapters, and Better Auth calls made through it, write through the transaction.
   */
  betterAuth<T>(call: (context: AuthContext) => Promise<T>): Promise<T>;
}

/** Ends a creation whose link was declined, so that its user rolls back with it. */
class DeclinedLink extends Error {}

/** Whether `connection` is a transaction: the operations need one to commit or roll back together and to lock. */
export async function isTransactionConnection(
  connection: DatabaseConnection,
): Promise<boolean> {
  const client = await connection.client<Knex | Knex.Transaction>();
  return 'isTransaction' in client && client.isTransaction === true;
}

/** Runs `work` with Better Auth's `context`, built on `connection`, as Better Auth's current one. */
export async function runAuthTransaction<T>(
  context: AuthContext,
  connection: DatabaseConnection,
  work: (auth: AuthTransaction) => Promise<T>,
): Promise<T> {
  const bound = async <R>(call: () => Promise<R>): Promise<R> =>
    await runWithAdapter(context.adapter, call);
  const { adapter, internalAdapter } = context;
  const operations: AuthTransaction = {
    connection,
    findUserById: (userId) =>
      bound(async () => (await internalAdapter.findUserById(userId)) ?? null),
    findUserByEmail: (email) =>
      bound(
        async () =>
          (await internalAdapter.findUserByEmail(email))?.user ?? null,
      ),
    findUserByUsername: (username) =>
      bound(() =>
        adapter.findOne<AuthUserRecord>({
          model: 'user',
          where: [{ field: 'username', value: username.trim().toLowerCase() }],
        }),
      ),
    findAccount: (key) =>
      bound(async () => (await internalAdapter.findAccountByKey(key)) ?? null),
    listAccounts: (userId) => bound(() => internalAdapter.findAccounts(userId)),
    createUserWithAccount: (user, account) =>
      bound(async () => {
        try {
          // In a savepoint, so that a declined link takes the new user with it.
          return await runWithTransaction(adapter, async () => {
            const created = await internalAdapter.createOAuthUser(
              { ...user, emailVerified: user.emailVerified ?? false },
              { providerId: account.providerId, accountId: account.accountId },
            );
            // An account hook that declines the write returns no account instead of throwing.
            if (!(created.account as AuthAccountRecord | null))
              throw new DeclinedLink();
            return created;
          });
        } catch (error) {
          if (error instanceof DeclinedLink) return null;
          throw error;
        }
      }),
    linkAccount: (account) =>
      bound(
        async () =>
          ((await internalAdapter.linkAccount({
            providerId: account.providerId,
            accountId: account.accountId,
            userId: account.userId,
          })) as AuthAccountRecord | null) ?? null,
      ),
    updateUser: (userId, changes) =>
      bound(
        async () =>
          ((await internalAdapter.updateUser<Record<string, unknown>>(
            userId,
            changes,
          )) as AuthUserRecord | null) ?? null,
      ),
    lockUser: (userId) => lockUserForAdministration(connection, userId),
    betterAuth: (call) => bound(() => call(context)),
  };
  const unbind = bindAuthTransactionConnection(adapter, connection);
  try {
    return await bound(() => work(operations));
  } finally {
    unbind();
  }
}
