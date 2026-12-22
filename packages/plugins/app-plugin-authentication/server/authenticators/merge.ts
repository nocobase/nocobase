import type { BetterAuthOptions, BetterAuthPlugin } from 'better-auth';
import {
  genericOAuth,
  type GenericOAuthConfig,
  type GenericOAuthOptions,
} from 'better-auth/plugins';

import type { AuthenticatorCompileSnapshot } from './compile.js';

export type SocialProviders = NonNullable<BetterAuthOptions['socialProviders']>;
type AuthInitContext = Parameters<ReturnType<typeof genericOAuth>['init']>[0];

export function isGenericOAuth(plugin: BetterAuthPlugin): boolean {
  return plugin.id === 'generic-oauth';
}

export function genericOAuthConfigs(
  plugin: BetterAuthPlugin,
): readonly GenericOAuthConfig[] {
  if (!isGenericOAuth(plugin)) return [];
  const config: unknown = (plugin.options as GenericOAuthOptions | undefined)
    ?.config;
  return Array.isArray(config) ? (config as GenericOAuthConfig[]) : [];
}

/**
 * Adds the authenticators to what the application's code configures itself, which wins: its plugins come first, and a
 * plugin or provider with the same id is not added again.
 */
export function mergeAuthenticators(
  explicit: Pick<BetterAuthOptions, 'plugins' | 'socialProviders'>,
  snapshot: Pick<
    AuthenticatorCompileSnapshot,
    'plugins' | 'oauthConfigs' | 'socialProviders'
  >,
): Pick<BetterAuthOptions, 'plugins' | 'socialProviders'> {
  const own = explicit.plugins ?? [];
  const ownIds = new Set(own.map(({ id }) => id));
  const plugins = mergeGenericOAuth(
    [...own, ...snapshot.plugins.filter(({ id }) => !ownIds.has(id))],
    snapshot.oauthConfigs,
  );
  const managedSocial = Object.keys(snapshot.socialProviders).length > 0;
  return {
    ...(explicit.plugins || plugins.length ? { plugins } : {}),
    ...(explicit.socialProviders || managedSocial
      ? {
          socialProviders: {
            ...snapshot.socialProviders,
            ...explicit.socialProviders,
          },
        }
      : {}),
  };
}

/**
 * Better Auth takes one `genericOAuth()` plugin: with several, one's providers waiting for discovery replace the
 * other's. Every source is merged into one, in the place of the first.
 */
function mergeGenericOAuth(
  plugins: readonly BetterAuthPlugin[],
  managed: readonly GenericOAuthConfig[],
): BetterAuthPlugin[] {
  const sources = plugins.filter(isGenericOAuth);
  if (sources.length < 2 && !managed.length) return [...plugins];
  const configs = new Map<string, GenericOAuthConfig>();
  // As with separate plugins, a provider a later plugin configures replaces an earlier plugin's.
  for (const source of [...sources].reverse())
    for (const config of genericOAuthConfigs(source))
      if (!configs.has(config.providerId))
        configs.set(config.providerId, config);
  const own = [...configs.values()];
  const added = managed.filter(({ providerId }) => !configs.has(providerId));
  const base = genericOAuth({ config: [...own, ...added] });
  const merged: BetterAuthPlugin = {
    ...base,
    init: async (context: AuthInitContext) => {
      const result = await genericOAuth({ config: own }).init(context);
      return {
        context: await addManagedProviders(result.context, added, context),
      };
    },
  };
  const first = plugins.findIndex(isGenericOAuth);
  const rest = plugins.filter((plugin) => !isGenericOAuth(plugin));
  if (first < 0) return [...rest, merged];
  return [...rest.slice(0, first), merged, ...rest.slice(first)];
}

/**
 * Better Auth awaits this before it serves any request, password sign-in included, and its discovery at that point has
 * no timeout. A provider that needs discovery is therefore left pending: Better Auth discovers it, within ten seconds,
 * at the first request that names it. A provider Better Auth refuses is left pending too, so only its own requests fail.
 */
async function addManagedProviders(
  own: Awaited<ReturnType<ReturnType<typeof genericOAuth>['init']>>['context'],
  configs: readonly GenericOAuthConfig[],
  context: AuthInitContext,
): Promise<typeof own> {
  const pending = new Map(own.genericOAuthPendingDiscovery);
  const providers = [];
  for (const config of configs) {
    pending.set(config.providerId, config);
    if (config.discoveryUrl) continue;
    try {
      const { context: built } = await genericOAuth({ config: [config] }).init({
        ...context,
        socialProviders: [],
      });
      if (!built.socialProviders.length) continue;
      providers.push(...built.socialProviders);
      pending.delete(config.providerId);
    } catch {
      context.logger.error(
        `Better Auth refused the provider "${config.providerId}"; the other sign-in methods are not affected.`,
      );
    }
  }
  return {
    socialProviders: [...providers, ...own.socialProviders],
    genericOAuthPendingDiscovery: pending,
  };
}
