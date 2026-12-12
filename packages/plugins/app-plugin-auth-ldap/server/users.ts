/**
 * Turns a directory user into a NocoBase user: the user already linked to the directory identifier, an existing user
 * the configuration allows matching, or a new one. Runs inside the sign-in endpoint, on Better Auth's own adapters, so
 * every write goes through the authentication plugin's hooks.
 *
 * Everything that can refuse the sign-in is decided before anything is written: the local user's state (deleted,
 * disabled, a service account), conflicting matches, the application's `beforeSignIn` checks and the permission sets to
 * assign. A refused sign-in therefore changes nothing. The writes that follow are a new link (verified afterwards, so
 * two directory identities never stay linked to one user), the permission sets, then the profile.
 */
import { createHash } from 'node:crypto';

import type { AuthContext, User } from 'better-auth';
import { APIError } from 'better-auth/api';

import type { LdapSettings } from './config.js';
import type { DirectoryUser } from './directory/client.js';
import { logText, type LdapLogger } from './logger.js';

export type LocalUser = User & Record<string, unknown>;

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

/** What resolving a user asks of the application around its writes. */
export interface LdapUserHooks {
  /** Runs before anything is written; a throw refuses the sign-in. */
  beforeWrite(decision: LdapSignInDecision): Promise<void>;
  /** Gives an existing user exactly the permission sets of their groups. */
  syncPermissionSets(
    userId: string,
    directoryUser: DirectoryUser,
  ): Promise<void>;
  /** Runs the creation of a user, so that its permission sets are assigned in the same transaction. */
  creating<T>(directoryUser: DirectoryUser, work: () => Promise<T>): Promise<T>;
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
  context: AuthContext,
  settings: LdapSettings,
  directoryUser: DirectoryUser,
  log: LdapLogger,
  hooks: LdapUserHooks,
): Promise<ResolvedLdapUser> {
  const internal = context.internalAdapter;
  const key = { providerId: settings.providerId, accountId: directoryUser.id };
  const email = directoryUser.email?.toLowerCase();
  const name =
    directoryUser.name ?? directoryUser.username ?? directoryUser.login;
  const logged = {
    providerId: settings.providerId,
    accountId: logText(directoryUser.id),
  };

  const linkedUser = async (): Promise<LocalUser | undefined> => {
    const account = await internal.findAccountByKey(key);
    if (!account) return undefined;
    const user = await internal.findUserById(account.userId);
    if (!user) {
      log.warn(
        logged,
        'LDAP sign-in refused: the linked user no longer exists.',
      );
      throw accountDisabled();
    }
    return user;
  };

  const signInLinked = async (user: LocalUser): Promise<ResolvedLdapUser> => {
    requireUsable(user);
    await hooks.beforeWrite({
      providerId: settings.providerId,
      directoryUser,
      action: 'signIn',
      user,
    });
    await hooks.syncPermissionSets(user.id, directoryUser);
    return {
      user: await updateProfile(context, settings, user, { name, email }, log),
      created: false,
      linked: false,
    };
  };

  const existing = await linkedUser();
  if (existing) return signInLinked(existing);

  const matched = await matchExistingUser(
    context,
    settings,
    directoryUser,
    log,
  );
  if (matched) {
    requireUsable(matched);
    if (
      await linkedElsewhere(context, settings, matched.id, directoryUser.id)
    ) {
      log.warn(
        { ...logged, userId: matched.id },
        'LDAP sign-in refused: the matching user is already linked to another directory entry.',
      );
      throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
    }
    await hooks.beforeWrite({
      providerId: settings.providerId,
      directoryUser,
      action: 'link',
      user: matched,
    });
    let account: { readonly id: string } | undefined;
    try {
      account = await internal.linkAccount({ ...key, userId: matched.id });
    } catch (error) {
      // The same directory user signing in twice at once: the loser reads the winner's link.
      const winner = await linkedUser();
      if (winner?.id !== matched.id) throw error;
    }
    if (account) {
      // Two different directory users linking the same local user at once both pass the check above. Each verifies
      // after its own write and withdraws when it is not alone, so at most one link survives.
      if (
        await linkedElsewhere(context, settings, matched.id, directoryUser.id)
      ) {
        await internal.deleteAccount(account.id);
        log.warn(
          { ...logged, userId: matched.id },
          'LDAP sign-in refused: another directory entry linked the same user at the same time.',
        );
        throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
      }
      try {
        await hooks.syncPermissionSets(matched.id, directoryUser);
      } catch (error) {
        await internal.deleteAccount(account.id).catch(() => undefined);
        throw error;
      }
    } else await hooks.syncPermissionSets(matched.id, directoryUser);
    log.info(
      { ...logged, userId: matched.id },
      'LDAP sign-in linked an existing user.',
    );
    return {
      user: await updateProfile(
        context,
        settings,
        matched,
        { name, email },
        log,
      ),
      created: false,
      linked: true,
    };
  }

  if (!settings.users.autoCreate) {
    log.info(
      logged,
      'LDAP sign-in refused: the directory user has no linked user and users.autoCreate is off.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_USER_NOT_PROVISIONED');
  }

  if (email && (await internal.findUserByEmail(email))) {
    // A concurrent first sign-in of the same directory user may have created that user meanwhile.
    const winner = await linkedUser();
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
  const username = usernameCandidate(directoryUser);
  const usernameFree =
    username !== undefined &&
    !(await context.adapter.findOne({
      model: 'user',
      where: [{ field: 'username', value: username }],
    }));
  try {
    const { user } = await hooks.creating(directoryUser, () =>
      internal.createOAuthUser(
        {
          email: email ?? placeholderEmail(settings.providerId, directoryUser),
          emailVerified: false,
          name,
          ...(usernameFree ? { username } : {}),
        },
        key,
      ),
    );
    log.info({ ...logged, userId: user.id }, 'LDAP sign-in created a user.');
    return { user: user, created: true, linked: true };
  } catch (error) {
    // Two first sign-ins at once: the unique email or account index refuses the loser, which reads the winner's user.
    const winner = await linkedUser();
    if (winner) return signInLinked(winner);
    throw error;
  }
}

/** Whether a local user is linked to a directory entry other than `accountId` under the same provider. */
async function linkedElsewhere(
  context: AuthContext,
  settings: LdapSettings,
  userId: string,
  accountId: string,
): Promise<boolean> {
  return (await context.internalAdapter.findAccounts(userId)).some(
    (account) =>
      account.providerId === settings.providerId &&
      account.accountId !== accountId,
  );
}

/**
 * The existing user every configured matcher agrees on. A username match needs the username the directory returned,
 * never the name that was typed; an email match needs the directory's email. Matchers naming different users refuse
 * the sign-in.
 */
async function matchExistingUser(
  context: AuthContext,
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
      user =
        (await context.adapter.findOne<LocalUser>({
          model: 'user',
          where: [{ field: 'username', value: username }],
        })) ?? undefined;
    } else {
      const email = directoryUser.email?.toLowerCase();
      if (!email) continue;
      user = (await context.internalAdapter.findUserByEmail(email))?.user;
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
  context: AuthContext,
  settings: LdapSettings,
  user: LocalUser,
  profile: { name: string; email: string | undefined },
  log: LdapLogger,
): Promise<LocalUser> {
  const changes: Record<string, unknown> = {};
  if (settings.users.syncName && profile.name && profile.name !== user.name)
    changes.name = profile.name;
  if (
    settings.users.syncEmail &&
    profile.email &&
    profile.email !== user.email.toLowerCase()
  ) {
    const owner = await context.internalAdapter.findUserByEmail(profile.email);
    if (owner && owner.user.id !== user.id)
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
  return context.internalAdapter.updateUser<Record<string, unknown>>(
    user.id,
    changes,
  );
}
