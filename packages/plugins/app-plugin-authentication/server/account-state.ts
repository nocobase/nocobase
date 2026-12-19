import { APIError, type AuthContext, type BetterAuthPlugin } from 'better-auth';
import { createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';

/** Whether a user record is missing, disabled or deleted: such an account authenticates nothing. */
export function isInactiveUser(user: unknown): boolean {
  return (
    typeof user !== 'object' ||
    user === null ||
    Reflect.get(user, 'disabledAt') != null ||
    Reflect.get(user, 'deletedAt') != null
  );
}

export function accountDisabledError(): APIError {
  return APIError.from('FORBIDDEN', {
    code: 'ACCOUNT_DISABLED',
    message: 'This account is disabled.',
  });
}

/**
 * Makes the session lookups of one Better Auth request refuse inactive accounts. A stored session of a disabled or
 * deleted user resolves to no session. With the database as the session store the lookup returns the current user,
 * which costs nothing more; a session kept in secondary storage carries a copy of the user taken at sign-in, so the
 * account itself is read as well. On `/get-session`, an API key plugin answers with the key's user before any later
 * hook can look at it, so the user lookup it makes refuses inactive accounts too.
 */
export function guardSessionLookups(ctx: {
  readonly path?: string;
  readonly context: Pick<AuthContext, 'internalAdapter' | 'options'>;
}): void {
  const adapter = ctx.context.internalAdapter;
  const copiedUser = ctx.context.options.secondaryStorage !== undefined;
  const guarded: AuthContext['internalAdapter'] = {
    ...adapter,
    findSession: async (token) => {
      const found = await adapter.findSession(token);
      if (!found || isInactiveUser(found.user)) return null;
      if (
        copiedUser &&
        isInactiveUser(await adapter.findUserById(found.user.id))
      )
        return null;
      return found;
    },
  };
  if (ctx.path === '/get-session')
    guarded.findUserById = async (userId) => {
      const user = await adapter.findUserById(userId);
      return isInactiveUser(user) ? null : user;
    };
  ctx.context.internalAdapter = guarded;
}

export interface AccountStatePluginOptions {
  /** Refuse anonymous `/is-username-available` checks, which would let anyone enumerate usernames. */
  readonly protectUsernameAvailability: boolean;
}

/**
 * Runs after every other plugin's `before` hooks, so a session another plugin resolved (an API key's) is checked
 * as well. No endpoint answers from the session cookie cache: a cached cookie outlives revocation, disabling and
 * deletion, so every session is read from the store, through the lookups `guardSessionLookups` guards. A session an
 * earlier hook already took from the cache is checked against the store the same way.
 */
export function accountStatePlugin(
  options: AccountStatePluginOptions,
): BetterAuthPlugin {
  return {
    id: 'nocobase-account-state',
    hooks: {
      before: [
        {
          matcher: () => true,
          handler: createAuthMiddleware(async (ctx) => {
            const session = ctx.context.session;
            if (session && isInactiveUser(session.user))
              throw accountDisabledError();
            if (session && (await isCookieSession(ctx, session.session.token)))
              if (
                !(await ctx.context.internalAdapter.findSession(
                  session.session.token,
                ))
              )
                throw APIError.from('UNAUTHORIZED', {
                  code: 'UNAUTHORIZED',
                  message: 'Unauthorized',
                });
            if (
              options.protectUsernameAvailability &&
              ctx.path === '/is-username-available' &&
              !(await getSessionFromCtx(ctx, {
                disableRefresh: true,
                disableCookieCache: true,
              }))
            )
              throw APIError.from('UNAUTHORIZED', {
                code: 'UNAUTHORIZED',
                message: 'Sign in to check whether a username is available.',
              });
            return {
              context: { query: { ...ctx.query, disableCookieCache: true } },
            };
          }),
        },
      ],
    },
  };
}

/** Whether `token` is the request's own session cookie, rather than a session another plugin made (an API key's). */
async function isCookieSession(
  ctx: Parameters<Parameters<typeof createAuthMiddleware>[0]>[0],
  token: string,
): Promise<boolean> {
  const cookie = await ctx.getSignedCookie(
    ctx.context.authCookies.sessionToken.name,
    ctx.context.secret,
  );
  return cookie === token;
}
