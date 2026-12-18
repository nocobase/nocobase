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
 * Makes the session lookups of one Better Auth request refuse inactive accounts. A stored session (database or
 * secondary storage) of a disabled or deleted user resolves to no session, without another query: the lookup already
 * reads the user. On `/get-session`, an API key plugin answers with the key's user before any later hook can look at
 * it, so the user lookup it makes refuses inactive accounts too.
 */
export function guardSessionLookups(ctx: {
  readonly path?: string;
  readonly context: Pick<AuthContext, 'internalAdapter'>;
}): void {
  const adapter = ctx.context.internalAdapter;
  const guarded: AuthContext['internalAdapter'] = {
    ...adapter,
    findSession: async (token) => {
      const found = await adapter.findSession(token);
      return found && isInactiveUser(found.user) ? null : found;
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
 * as well. `/update-user` reads the stored session instead of the cookie cache: a cached cookie of a revoked session
 * must not be renewed by it.
 */
export function accountStatePlugin(
  options: AccountStatePluginOptions,
): BetterAuthPlugin {
  return {
    id: 'nocobase-account-state',
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === '/update-user',
          handler: createAuthMiddleware(async (ctx) => ({
            context: {
              query: { ...ctx.query, disableCookieCache: true },
            },
          })),
        },
        {
          matcher: () => true,
          handler: createAuthMiddleware(async (ctx) => {
            const session = ctx.context.session;
            if (session && isInactiveUser(session.user))
              throw accountDisabledError();
            if (
              options.protectUsernameAvailability &&
              ctx.path === '/is-username-available' &&
              !(await getSessionFromCtx(ctx, { disableRefresh: true }))
            )
              throw APIError.from('UNAUTHORIZED', {
                code: 'UNAUTHORIZED',
                message: 'Sign in to check whether a username is available.',
              });
          }),
        },
      ],
    },
  };
}
