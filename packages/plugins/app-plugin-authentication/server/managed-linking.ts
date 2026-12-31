import type { BetterAuthPlugin } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';

/**
 * How accounts of the providers `auth.authenticators` configures are linked. A signed-in person may link one whatever
 * its email address, because they asked for it; signing in never links by email, so an address somebody claims at the
 * provider does not open another person's account. Providers the application's code configures keep the application's
 * own `account.accountLinking`.
 */
export function managedLinkingPlugin(
  providerIds: ReadonlySet<string>,
): BetterAuthPlugin {
  const providerOf = (context: {
    readonly path?: string;
    readonly params?: unknown;
    readonly body?: unknown;
  }): string | undefined => {
    const id: unknown =
      context.path === '/callback/:id' || context.path === '/in-app/sign-in/:id'
        ? read(context.params, 'id')
        : context.path === '/link-social' || context.path === '/sign-in/social'
          ? read(context.body, 'provider')
          : context.path === '/oauth2/callback/:providerId'
            ? read(context.params, 'providerId')
            : context.path === '/sign-in/oauth2' ||
                context.path === '/oauth2/link'
              ? read(context.body, 'providerId')
              : undefined;
    return typeof id === 'string' && providerIds.has(id) ? id : undefined;
  };
  return {
    id: 'nocobase-managed-linking',
    hooks: {
      before: [
        {
          matcher: (context) => providerOf(context) !== undefined,
          handler: createAuthMiddleware(async (context) => {
            const id = providerOf(context)!;
            const auth = context.context;
            // Better Auth copies the context for each request, but not what it holds: everything changed is replaced.
            auth.options = {
              ...auth.options,
              account: {
                ...auth.options.account,
                accountLinking: {
                  ...auth.options.account?.accountLinking,
                  enabled: true,
                  allowDifferentEmails: true,
                  disableImplicitLinking: true,
                },
              },
            };
            // Without this, a provider that does not vouch for the email address could not be linked at all. Signing
            // in directly, with an id token, links nothing.
            if (
              context.path !== '/sign-in/social' &&
              context.path !== '/sign-in/oauth2'
            )
              auth.trustedProviders = [...auth.trustedProviders, id];
          }),
        },
      ],
    },
  };
}

function read(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null
    ? Reflect.get(value, key)
    : undefined;
}
