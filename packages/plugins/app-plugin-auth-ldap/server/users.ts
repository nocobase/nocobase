/**
 * Turns a directory user into a NocoBase user: the user already linked to the directory identifier, an existing user
 * the configuration allows matching, or a new one. Runs inside the sign-in endpoint, on Better Auth's own adapters, so
 * every write goes through the authentication plugin's hooks and its transaction.
 */
import { createHash } from 'node:crypto';

import type { AuthContext, User } from 'better-auth';
import { APIError } from 'better-auth/api';

import type { LdapSettings } from './config.js';
import type { DirectoryUser } from './directory/client.js';
import type { LdapLogger } from './logger.js';

export interface ResolvedLdapUser {
  readonly user: User & Record<string, unknown>;
  /** Created by this sign-in. */
  readonly created: boolean;
  /** Linked to the directory by this sign-in: created, or matched to an existing user. */
  readonly linked: boolean;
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

/** The username a new user gets: the directory's, lower-cased, when it fits NocoBase's username rules. */
export function usernameCandidate(
  directoryUser: DirectoryUser,
): string | undefined {
  const candidate = directoryUser.username.trim().toLowerCase();
  return USERNAME.test(candidate) ? candidate : undefined;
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
    directoryUser.username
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

function isServiceAccount(user: unknown): boolean {
  return (
    typeof user === 'object' &&
    user !== null &&
    Reflect.get(user, 'kind') === 'service'
  );
}

function isDeleted(user: unknown): boolean {
  return (
    typeof user === 'object' &&
    user !== null &&
    Reflect.get(user, 'deletedAt') != null
  );
}

export async function resolveLdapUser(
  context: AuthContext,
  settings: LdapSettings,
  directoryUser: DirectoryUser,
  log: LdapLogger,
): Promise<ResolvedLdapUser> {
  const internal = context.internalAdapter;
  const key = { providerId: settings.providerId, accountId: directoryUser.id };
  const email = directoryUser.email?.toLowerCase();
  const name = directoryUser.name ?? directoryUser.username;

  const linkedUser = async (): Promise<
    (User & Record<string, unknown>) | undefined
  > => {
    const account = await internal.findAccountByKey(key);
    if (!account) return undefined;
    const user = await internal.findUserById(account.userId);
    if (!user || isDeleted(user)) {
      log.warn(
        { providerId: settings.providerId, accountId: directoryUser.id },
        'LDAP sign-in refused: the linked user no longer exists.',
      );
      throw APIError.from('FORBIDDEN', {
        code: 'ACCOUNT_DISABLED',
        message: 'This account is disabled.',
      });
    }
    return user;
  };

  const existing = await linkedUser();
  if (existing) {
    refuseServiceAccount(existing);
    return {
      user: settings.users.updateOnSignIn
        ? await updateProfile(context, existing, { name, email }, log)
        : existing,
      created: false,
      linked: false,
    };
  }

  const matched = await matchExistingUser(context, settings, directoryUser);
  if (matched) {
    refuseServiceAccount(matched);
    const otherLink = (await internal.findAccounts(matched.id)).find(
      (account) =>
        account.providerId === settings.providerId &&
        account.accountId !== directoryUser.id,
    );
    if (otherLink) {
      log.warn(
        { userId: matched.id, dn: directoryUser.dn },
        'LDAP sign-in refused: the matching user is already linked to another directory entry.',
      );
      throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
    }
    try {
      await internal.linkAccount({ ...key, userId: matched.id });
    } catch (error) {
      // Two first sign-ins at once: the loser reads the winner's link.
      const winner = await linkedUser();
      if (winner?.id !== matched.id) throw error;
    }
    log.info(
      { userId: matched.id, dn: directoryUser.dn },
      'LDAP sign-in linked an existing user.',
    );
    return {
      user: settings.users.updateOnSignIn
        ? await updateProfile(context, matched, { name, email }, log)
        : matched,
      created: false,
      linked: true,
    };
  }

  if (!settings.users.autoCreate) {
    log.info(
      { dn: directoryUser.dn },
      'LDAP sign-in refused: the directory user has no linked user and users.autoCreate is off.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_USER_NOT_PROVISIONED');
  }

  if (email && (await internal.findUserByEmail(email))) {
    log.warn(
      { dn: directoryUser.dn, email },
      'LDAP sign-in refused: a user with the same email exists and is not linked. Link it by allowing users.linkExistingBy: [email], or change one of the emails.',
    );
    throw ldapError('FORBIDDEN', 'LDAP_ACCOUNT_CONFLICT');
  }
  const username = usernameCandidate(directoryUser);
  const usernameFree =
    username !== undefined &&
    !(await context.adapter.findOne({
      model: 'user',
      where: [{ field: 'username', value: username }],
    }));
  try {
    const { user } = await internal.createOAuthUser(
      {
        email: email ?? placeholderEmail(settings.providerId, directoryUser),
        emailVerified: false,
        name,
        ...(usernameFree ? { username } : {}),
      },
      key,
    );
    log.info(
      { userId: user.id, dn: directoryUser.dn },
      'LDAP sign-in created a user.',
    );
    return {
      user,
      created: true,
      linked: true,
    };
  } catch (error) {
    // Two first sign-ins at once: the unique email or account index refuses the loser, which reads the winner's user.
    const winner = await linkedUser();
    if (winner) return { user: winner, created: false, linked: false };
    throw error;
  }
}

function refuseServiceAccount(user: unknown): void {
  if (isServiceAccount(user))
    throw APIError.from('FORBIDDEN', {
      code: 'SERVICE_ACCOUNT_NO_LOGIN',
      message:
        'A service account cannot sign in; it acts only through API keys.',
    });
}

async function matchExistingUser(
  context: AuthContext,
  settings: LdapSettings,
  directoryUser: DirectoryUser,
): Promise<(User & Record<string, unknown>) | undefined> {
  for (const attribute of settings.users.linkExistingBy) {
    if (attribute === 'username') {
      const username = directoryUser.username.trim().toLowerCase();
      if (!username) continue;
      const user = await context.adapter.findOne<
        User & Record<string, unknown>
      >({ model: 'user', where: [{ field: 'username', value: username }] });
      if (user && !isDeleted(user)) return user;
    } else {
      const email = directoryUser.email?.toLowerCase();
      if (!email) continue;
      const found = await context.internalAdapter.findUserByEmail(email);
      if (found && !isDeleted(found.user)) return found.user;
    }
  }
  return undefined;
}

async function updateProfile(
  context: AuthContext,
  user: User & Record<string, unknown>,
  profile: { name: string; email: string | undefined },
  log: LdapLogger,
): Promise<User & Record<string, unknown>> {
  const changes: Record<string, unknown> = {};
  if (profile.name && profile.name !== user.name) changes.name = profile.name;
  if (profile.email && profile.email !== user.email.toLowerCase()) {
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
