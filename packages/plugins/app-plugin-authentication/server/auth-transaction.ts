/**
 * Trusted user and account writes on a transaction the caller owns: `Auth.withTransaction(transaction, work)`. The
 * operations go through Better Auth's adapters, so the configured database hooks and user initializers run, and they
 * write through the caller's transaction, so their database writes commit or roll back with the caller's own. Binding
 * Better Auth's adapter to the transaction stays here, in the plugin that owns Better Auth.
 */
import { getCurrentDBAdapterAsyncLocalStorage } from '@better-auth/core/context';
import type { DatabaseConnection } from '@nocobase/db';
import type {
  Account,
  AuthContext,
  DBTransactionAdapter,
  User,
} from 'better-auth';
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
 * valid only while it runs: do not keep the object or call it afterwards. They authorize nothing: the caller has
 * decided that the operation is allowed. Reads return rows whatever their state; check `deletedAt`, `disabledAt` and
 * `kind` where it matters.
 *
 * Database hooks that run before or during a write (`before` hooks, user initializers) run inside the transaction and
 * fail the operation when they throw. Hooks Better Auth runs after a commit (`after` database hooks, refreshing the
 * cached sessions of an updated user) wait for the caller's outermost commit and are dropped when it rolls back; their
 * failures are reported to the connection's transaction-callback handler, never to the caller, and do not stop the
 * hooks after them. Effects a hook has
 * outside the database, such as a notification it sends from a `before` hook, are not rolled back.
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
   * Creates a user linked to a provider account, both or neither, in a savepoint of its own: `null` when an account
   * hook declines the link, with the user rolled back. A user hook that declines the user, or a `before` hook or user
   * initializer that throws, rejects the call after rolling the savepoint back; the caller's transaction goes on only if
   * the caller catches that. `after` hooks run once the caller's transaction commits, and a throw there rejects nothing.
   * Only the profile fields of `user` are written.
   */
  createUserWithAccount(
    user: NewAuthUser,
    account: AuthAccountKey,
  ): Promise<{ user: AuthUserRecord; account: AuthAccountRecord } | null>;
  /** Links an existing user to a provider account; `null` when an account hook declines it. */
  linkAccount(
    account: AuthAccountKey & { readonly userId: string },
  ): Promise<AuthAccountRecord | null>;
  /**
   * Changes a user's profile fields (nothing else `changes` holds) and, once the caller's transaction commits, the
   * user's cached sessions; `null` for an unknown user or a change a user hook declines.
   */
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
   * Runs `call` with Better Auth's whole context bound to the transaction, for an operation the methods above do not
   * cover. It is Better Auth's full internal API, without the field filtering and refusal handling of the methods
   * above: use it only from trusted server code, and only inside `call`, which must finish before `work` does. Writes
   * made through it join the caller's transaction, and the hooks they queue for after a commit wait for the caller's.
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

/** The profile fields the operations write; anything else a caller passes is left out. */
const PROFILE_FIELDS = [
  'name',
  'email',
  'emailVerified',
  'image',
  'username',
] as const satisfies readonly (keyof NewAuthUser)[];

function profileOf(input: AuthUserChanges): AuthUserChanges {
  const profile: Record<string, unknown> = {};
  for (const field of PROFILE_FIELDS)
    if (input[field] !== undefined) profile[field] = input[field];
  return profile;
}

type PendingHooks = (() => Promise<void>)[];

/**
 * Runs `work` with Better Auth's `context`, built on `connection`, as Better Auth's current adapter, inside a
 * transaction Better Auth regards as active: its own transactions join the caller's, and the hooks it queues for after
 * a commit (`after` database hooks, refreshing cached sessions) wait for the caller's commit and are dropped on
 * rollback.
 */
export async function runAuthTransaction<T>(
  context: AuthContext,
  connection: DatabaseConnection,
  work: (auth: AuthTransaction) => Promise<T>,
): Promise<T> {
  const storage = await getCurrentDBAdapterAsyncLocalStorage();
  const { adapter, internalAdapter } = context;
  const pending: PendingHooks = [];
  const bound = <R>(
    call: () => Promise<R>,
    current: DBTransactionAdapter = adapter,
    hooks: PendingHooks = pending,
  ): Promise<R> =>
    storage.run(
      { adapter: current, pendingHooks: hooks, isTransactionActive: true },
      call,
    );
  connection.afterCommit(async () => {
    const failures: unknown[] = [];
    for (const hook of pending.splice(0))
      try {
        await hook();
      } catch (error) {
        failures.push(error);
      }
    if (failures.length)
      throw new AggregateError(
        failures,
        'An authentication hook failed after the commit.',
      );
  });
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
    createUserWithAccount: async (user, account) => {
      // In a savepoint of its own, so that a declined link takes the new user with it; its after-commit hooks join
      // the caller's only when the savepoint is kept.
      const hooks: PendingHooks = [];
      try {
        const created = await adapter.transaction((savepoint) =>
          bound(
            async () => {
              const result = await internalAdapter.createOAuthUser(
                {
                  ...profileOf(user),
                  name: user.name,
                  email: user.email,
                  emailVerified: user.emailVerified ?? false,
                },
                {
                  providerId: account.providerId,
                  accountId: account.accountId,
                },
              );
              // An account hook that declines the write returns no account instead of throwing.
              if (!(result.account as AuthAccountRecord | null))
                throw new DeclinedLink();
              return result;
            },
            savepoint,
            hooks,
          ),
        );
        pending.push(...hooks);
        return created;
      } catch (error) {
        if (error instanceof DeclinedLink) return null;
        throw error;
      }
    },
    linkAccount: (account) =>
      bound(
        async () =>
          ((await internalAdapter.linkAccount({
            providerId: account.providerId,
            accountId: account.accountId,
            userId: account.userId,
          })) as AuthAccountRecord | null) ?? null,
      ),
    updateUser: async (userId, changes) => {
      // Its own queue: a declined change still queues the refresh of the user's cached sessions, for no user, which
      // must not run; what other operations queue meanwhile is theirs.
      const hooks: PendingHooks = [];
      const updated = (await bound(
        () =>
          internalAdapter.updateUser<Record<string, unknown>>(
            userId,
            profileOf(changes),
          ),
        adapter,
        hooks,
      )) as AuthUserRecord | null;
      if (updated) pending.push(...hooks);
      return updated ?? null;
    },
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
