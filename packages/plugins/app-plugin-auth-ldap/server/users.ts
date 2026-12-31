/**
 * Turns a directory user into a NocoBase user: the user already linked to the directory identifier, an existing user
 * the configuration allows matching, or a new one. Writes go through Better Auth's adapters, so the authentication
 * plugin's hooks apply to them.
 *
 * Everything the application decides is decided before anything is written: the local user's state (deleted,
 * disabled, a service account), conflicting matches, the application's `beforeSignIn` checks and whether the
 * permission sets exist. For an existing user, linking, the permission sets and the profile are then written in one
 * transaction that first locks the user's row and checks again, under the lock, that no other directory entry of the
 * provider owns it: of two directory users linking one local user at once, exactly one commits. A new user is created
 * with its link and its permission sets in the transaction that inserts it. Session creation follows the commit.
 *
 * Reads and writes go through the authentication plugin's `Auth.withTransaction()`, on a transaction of their own.
 */
import { createHash } from 'node:crypto';

import type {
  AuthTransaction,
  AuthUserChanges,
  AuthUserRecord,
} from '@nocobase/app-plugin-authentication/server';
import { APIError } from 'better-auth/api';

import { isUniqueConstraintViolation } from '@nocobase/db';

import type { LdapSettings } from './config.js';
import type { DirectoryUser } from './directory/client.js';
import { logText, type LdapLogger } from './logger.js';

export type LocalUser = AuthUserRecord;

/** The lookups a sign-in makes before it decides what to write. */
export type LdapUserLookup = Pick<
  AuthTransaction,
  'findUserById' | 'findUserByEmail' | 'findUserByUsername' | 'findAccount'
>;

export interface ResolvedLdapUser {
  readonly user: LocalUser;
  /** Created by this sign-in. */
  readonly created: boolean;
  /** Linked to the directory by this sign-in: created, or matched to an existing user. */
  readonly linked: boolean;
}

/** What a sign-in is about to do, before anything is written. */
export interface LdapSignInDecision {
  readonly providerId: string;
  readonly directoryUser: DirectoryUser;
  /** `signIn` an already linked user, `link` an existing user to the directory, or `create` a new user. */
  readonly action: 'signIn' | 'link' | 'create';
  /** The local user, unless one is about to be created. */
  readonly user: LocalUser | null;
}

/** The writes of one sign-in to an existing user, all on one transaction. */
export interface LdapWriteScope {
  /** The authentication plugin's user and account operations on the transaction, `lockUser()` among them. */
  readonly auth: AuthTransaction;
  /** Gives the user exactly the permission sets of their groups, in the transaction. */
  syncPermissionSets(
    userId: string,
    directoryUser: DirectoryUser,
  ): Promise<void>;
}

/** What resolving a user asks of the application around its writes. */
export interface LdapUserHooks {
  /** Runs lookups on a transaction of their own. */
  read<T>(work: (auth: LdapUserLookup) => Promise<T>): Promise<T>;
  /** Runs before anything is written; a throw refuses the sign-in. */
  beforeWrite(decision: LdapSignInDecision): Promise<void>;
  /** Runs the writes to an existing user in one transaction. */
  atomically<T>(work: (scope: LdapWriteScope) => Promise<T>): Promise<T>;
  /**
   * Runs the creation of a user in one transaction, so that the user, its link and its permission sets are committed
   * together or not at all.
   */
  creating<T>(
    directoryUser: DirectoryUser,
    work: (auth: AuthTransaction) => Promise<T>,
  ): Promise<T>;
}

/** The username rules of Better Auth's username plugin with NocoBase's defaults. */
const USERNAME = /^[a-z0-9_.]{3,30}$/u;

/** The error codes the sign-in endpoint answers with besides Better Auth's own. */
export const LDAP_ERROR_CODES = {
  LDAP_SIGN_IN_DISABLED: {
    code: 'LDAP_SIGN_IN_DISABLED',
    message: 'Directory sign-in is not enabled.',
  },
  LDAP_UNAVAILABLE: {
    code: 'LDAP_UNAVAILABLE',
    message: 'The directory cannot be reached. Try again later.',
  },
  LDAP_USER_NOT_PROVISIONED: {
    code: 'LDAP_USER_NOT_PROVISIONED',
    message:
      'Your directory account has no account in this application. Ask an administrator for access.',
  },
  LDAP_ACCOUNT_CONFLICT: {
    code: 'LDAP_ACCOUNT_CONFLICT',
    message:
      'An account with the same email already exists. Ask an administrator to link it.',
  },
  LDAP_SIGN_IN_REFUSED: {
    code: 'LDAP_SIGN_IN_REFUSED',
    message: 'The application refused this sign-in. Ask an administrator.',
  },
} as const;

type LdapErrorCode = keyof typeof LDAP_ERROR_CODES;

export function ldapError(
  status: 'FORBIDDEN' | 'NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'CONFLICT',
  code: LdapErrorCode,
): APIError {
  return APIError.from(status, LDAP_ERROR_CODES[code]);
}

const accountDisabled = (): APIError =>
  APIError.from('FORBIDDEN', {
    code: 'ACCOUNT_DISABLED',
    message: 'This account is disabled.',
  });

/** The username a new user gets: the directory's own, lower-cased, when it fits NocoBase's username rules. */
export function usernameCandidate(
  directoryUser: DirectoryUser,
): string | undefined {
  const candidate = directoryUser.username?.trim().toLowerCase();
  return candidate && USERNAME.test(candidate) ? candidate : undefined;
}

/**
 * An email for a directory user without one. The user table requires a unique email, so it is made from the directory
 * identifier under the reserved `.invalid` top-level domain (RFC 2606), which never receives mail.
 */
export function placeholderEmail(
  providerId: string,
  directoryUser: DirectoryUser,
): string {
  const local =
    (directoryUser.username ?? directoryUser.login)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/gu, '-')
      .replace(/^[-.]+|[-.]+$/gu, '')
      .slice(0, 40) || 'user';
  const digest = createHash('sha256')
    .update(`${providerId}\0${directoryUser.id}`)
    .digest('hex')
    .slice(0, 10);
  return `${local}.${digest}@${providerId}.invalid`;
}

const field = (user: unknown, name: string): unknown =>
  typeof user === 'object' && user !== null
    ? Reflect.get(user, name)
    : undefined;

/** Better Auth's answers for a unique value another write took first, checked before its insert. */
const UNIQUENESS_CODES = new Set([
  'USERNAME_IS_ALREADY_TAKEN',
  'USER_ALREADY_EXISTS',
  'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
]);

/** Whether a write failed only because a concurrent write took a unique value first. */
export function isUniquenessConflict(error: unknown): boolean {
  if (isUniqueConstraintViolation(error)) return true;
  if (!(error instanceof APIError)) return false;
  const code: unknown = Reflect.get(error.body ?? {}, 'code');
  return typeof code === 'string' && UNIQUENESS_CODES.has(code);
}

/** Refuses a local user who may not sign in: deleted, disabled, or a service account. */
function requireUsable(user: LocalUser): void {
  if (field(user, 'deletedAt') != null || field(user, 'disabledAt') != null)
    throw accountDisabled();
  if (field(user, 'kind') === 'service')
    throw APIError.from('FORBIDDEN', {
      code: 'SERVICE_ACCOUNT_NO_LOGIN',
      message:
        'A service account cannot sign in; it acts only through API keys.',
    });
}

export async function resolveLdapUser(
  settings: LdapSettings,
  directoryUser: DirectoryUser,
  log: LdapLogger,
  hooks: LdapUserHooks,
): Promise<ResolvedLdapUser> {
  const key = { providerId: settings.providerId, accountId: directoryUser.id };
  const email = directoryUser.email?.toLowerCase();
  const name =
    directoryUser.name ?? directoryUser.username ?? directoryUser.login;
  const logged = {
    providerId: settings.providerId,
    accountId: logText(directoryUser.id),
  };

  const linkedUser = async (
    auth: LdapUserLookup,
  ): Promise<LocalUser | undefined> => {
    const account = await auth.findAccount(key);
    if (!account) return undefined;
    const user = await auth.findUserById(account.userId);
    if (!user) {
      log.warn(
        logged,
        'LDAP sign-in refused: the linked user no longer exists.',
      );
      throw accountDisabled();
    }
    return user;
  };

  /**
   * Links (when `link`), assigns the permission sets and updates the profile of an existing user, in one transaction
   * that holds the user's row and checks its state and its links again under that lock.
   */
  const writeExisting = (
    userId: string,
    link: boolean,
  ): Promise<ResolvedLdapUser> =>
    hooks.atomically(async (scope) => {
      await scope.auth.lockUser(userId);
      const user = await scope.auth.findUserById(userId);
      if (!user) throw accountDisabled();
      requireUsable(user);
      const accounts = (await scope.auth.listAccounts(userId)).filter(
        (account) => account.providerId === settings.providerId,
      );
      if (accounts.some((account) => account.accountId !== directoryUser.id)) {
        log.warn(
          { ...logged, userId },
          'LDAP sign-in refused: the user is linked to another directory entry.',
        );
        throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
      }
      const owned = accounts.length > 0;
      if (!owned) {
        // The link was removed since it was read: nothing ties this directory user to the local user any more.
        if (!link) throw accountDisabled();
        // The match was made before the lock; the local username or email may have changed since. Match again on the
        // transaction: it must still find this user, and no matcher may name another one.
        const rematched = await matchExistingUser(
          scope.auth,
          settings,
          directoryUser,
          log,
        );
        if (rematched?.id !== userId) {
          log.warn(
            { ...logged, userId },
            'LDAP sign-in refused: the local user no longer matches the directory user.',
          );
          throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
        }
        const account = await scope.auth.linkAccount({ ...key, userId });
        // An account hook may decline the write without throwing.
        if (!account) throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
      }
      await scope.syncPermissionSets(userId, directoryUser);
      const updated = await updateProfile(
        scope.auth,
        settings,
        user,
        { name, email },
        log,
      );
      if (!owned)
        log.info(
          { ...logged, userId },
          'LDAP sign-in linked an existing user.',
        );
      return { user: updated, created: false, linked: !owned };
    });

  const signInLinked = async (user: LocalUser): Promise<ResolvedLdapUser> => {
    requireUsable(user);
    await hooks.beforeWrite({
      providerId: settings.providerId,
      directoryUser,
      action: 'signIn',
      user,
    });
    return writeExisting(user.id, false);
  };

  /**
   * After a write failed: when it lost a unique key to a concurrent sign-in of the same directory user, which has
   * committed by now, continue as that user's sign-in. Any other failure is a real one and propagates.
   */
  const afterConflict = async (error: unknown): Promise<ResolvedLdapUser> => {
    if (!isUniquenessConflict(error)) throw error;
    const winner = await hooks.read(linkedUser);
    if (!winner) throw error;
    return signInLinked(winner);
  };

  // What decides the sign-in, read at once: the linked user, else the user the matchers name, else whether the email
  // and username a new user would get are free.
  const found = await hooks.read(
    async (
      auth,
    ): Promise<{
      existing?: LocalUser;
      matched?: LocalUser;
      emailTaken?: boolean;
      username?: string;
    }> => {
      const existing = await linkedUser(auth);
      if (existing) return { existing };
      const matched = await matchExistingUser(
        auth,
        settings,
        directoryUser,
        log,
      );
      if (matched || !settings.users.autoCreate) return { matched };
      const username = usernameCandidate(directoryUser);
      return {
        emailTaken:
          email !== undefined && (await auth.findUserByEmail(email)) !== null,
        username:
          username !== undefined && !(await auth.findUserByUsername(username))
            ? username
            : undefined,
      };
    },
  );
  if (found.existing) return signInLinked(found.existing);

  const matched = found.matched;
  if (matched) {
    requireUsable(matched);
    await hooks.beforeWrite({
      providerId: settings.providerId,
      directoryUser,
      action: 'link',
      user: matched,
    });
    try {
      return await writeExisting(matched.id, true);
    } catch (error) {
      return afterConflict(error);
    }
  }

  if (!settings.users.autoCreate) {
    log.info(
      logged,
      'LDAP sign-in refused: the directory user has no linked user and users.autoCreate is off.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_USER_NOT_PROVISIONED');
  }

  if (found.emailTaken) {
    // A concurrent first sign-in of the same directory user may have created that user meanwhile.
    const winner = await hooks.read(linkedUser);
    if (winner) return signInLinked(winner);
    log.warn(
      logged,
      'LDAP sign-in refused: a user with the same email exists and is not linked. Link it by allowing users.linkExistingBy: [email], or change one of the emails.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
  }
  await hooks.beforeWrite({
    providerId: settings.providerId,
    directoryUser,
    action: 'create',
    user: null,
  });
  let created: LocalUser;
  try {
    created = await hooks.creating(directoryUser, async (auth) => {
      const result = await auth.createUserWithAccount(
        {
          email: email ?? placeholderEmail(settings.providerId, directoryUser),
          emailVerified: false,
          name,
          ...(found.username ? { username: found.username } : {}),
        },
        key,
      );
      // An account hook may decline the link without throwing; the user is then not created either.
      if (!result) {
        log.warn(
          logged,
          'LDAP sign-in refused: the link of the new user was not created.',
        );
        throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
      }
      return result.user;
    });
  } catch (error) {
    // Two first sign-ins at once: the unique email or account key refuses the loser, which signs in as the winner's user.
    return afterConflict(error);
  }
  log.info({ ...logged, userId: created.id }, 'LDAP sign-in created a user.');
  return { user: created, created: true, linked: true };
}

/**
 * The existing user every configured matcher agrees on. A username match needs the username the directory returned,
 * never the name that was typed; an email match needs the directory's email. Matchers naming different users refuse
 * the sign-in.
 */
async function matchExistingUser(
  auth: LdapUserLookup,
  settings: LdapSettings,
  directoryUser: DirectoryUser,
  log: LdapLogger,
): Promise<LocalUser | undefined> {
  const found = new Map<string, LocalUser>();
  for (const attribute of settings.users.linkExistingBy) {
    let user: LocalUser | undefined;
    if (attribute === 'username') {
      const username = directoryUser.username?.trim().toLowerCase();
      if (!username) continue;
      user = (await auth.findUserByUsername(username)) ?? undefined;
    } else {
      const email = directoryUser.email?.toLowerCase();
      if (!email) continue;
      user = (await auth.findUserByEmail(email)) ?? undefined;
    }
    if (user && field(user, 'deletedAt') == null) found.set(user.id, user);
  }
  if (found.size > 1) {
    log.warn(
      { providerId: settings.providerId, userIds: [...found.keys()] },
      'LDAP sign-in refused: users.linkExistingBy matched different users.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
  }
  return found.values().next().value;
}

async function updateProfile(
  auth: Pick<AuthTransaction, 'findUserByEmail' | 'updateUser'>,
  settings: LdapSettings,
  user: LocalUser,
  profile: { name: string; email: string | undefined },
  log: LdapLogger,
): Promise<LocalUser> {
  const changes: {
    -readonly [K in keyof AuthUserChanges]: AuthUserChanges[K];
  } = {};
  if (settings.users.syncName && profile.name && profile.name !== user.name)
    changes.name = profile.name;
  if (
    settings.users.syncEmail &&
    profile.email &&
    profile.email !== user.email.toLowerCase()
  ) {
    const owner = await auth.findUserByEmail(profile.email);
    if (owner && owner.id !== user.id)
      log.warn(
        { userId: user.id },
        'LDAP sign-in kept the user’s email: the directory email belongs to another user.',
      );
    else {
      changes.email = profile.email;
      changes.emailVerified = false;
    }
  }
  if (Object.keys(changes).length === 0) return user;
  const updated = await auth.updateUser(user.id, changes);
  // A user hook may decline the change without throwing.
  if (!updated) throw ldapError('FORBIDDEN', 'LDAP_SIGN_IN_REFUSED');
  return updated;
}
