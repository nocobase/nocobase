import { BASE_ERROR_CODES, type BetterAuthPlugin } from 'better-auth';
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from 'better-auth/api';

/**
 * Keeps a person's last way to sign in while password sign-in is off. Better Auth refuses to unlink the only account
 * but counts every stored one, so a password nobody can use, or an account of a provider that is turned off, would
 * let the last usable account go. The Account and security page follows the same rule (`canUnlink`).
 */
export const unlinkGuardPlugin = (
  /** The providers that are in use, by id. */
  providersInUse: () => Promise<readonly string[]>,
): BetterAuthPlugin => ({
  id: 'nocobase-unlink-guard',
  hooks: {
    before: [
      {
        matcher: ({ path }) => path === '/unlink-account',
        handler: createAuthMiddleware(async (ctx) => {
          // Without a session, or for an account that is not the person's, the endpoint itself answers.
          const session = await getSessionFromCtx(ctx, {
            disableRefresh: true,
            disableCookieCache: true,
          });
          if (!session) return;
          const accounts = await ctx.context.internalAdapter.findAccounts(
            session.user.id,
          );
          const body = ctx.body as { readonly accountId?: unknown } | undefined;
          if (!accounts.some(({ id }) => id === body?.accountId)) return;
          const providers = new Set(await providersInUse());
          if (
            !accounts.some(
              ({ id, providerId }) =>
                id !== body?.accountId && providers.has(providerId),
            )
          )
            throw APIError.from(
              'BAD_REQUEST',
              BASE_ERROR_CODES.FAILED_TO_UNLINK_LAST_ACCOUNT,
            );
        }),
      },
    ],
  },
});
