import { isSecretPath } from '@nocobase/app-server/config';
import type { BetterAuthOptions, BetterAuthPlugin } from 'better-auth';
import type { GenericOAuthConfig } from 'better-auth/plugins';
import { socialProviders as socialProviderFactories } from 'better-auth/social-providers';

import { authenticatorConflict } from './conflicts.js';
import {
  genericOAuthConfigs,
  isGenericOAuth,
  type SocialProviders,
} from './merge.js';
import type {
  AuthenticatorBuildContext,
  AuthenticatorBuildResult,
  AuthenticatorEntry,
  AuthenticatorPublicSignInInfo,
  AuthenticatorTypeRegistry,
} from './types.js';

/** The names an entry may have, and the one Better Auth's password accounts use as their provider id. */
export const AUTHENTICATOR_NAME_PATTERN = '^[a-z][a-z0-9-]{0,31}$';
export const RESERVED_AUTHENTICATOR_NAMES: readonly string[] = ['credential'];

export interface CompiledAuthenticator {
  readonly name: string;
  readonly type: string;
  readonly status: 'active' | 'disabled' | 'error';
  /** Why the entry is left out, without any secret; `null` unless `status` is `error`. */
  readonly diagnostic: string | null;
  /**
   * The ids of the Better Auth plugins and sign-in providers the entry adds. Empty for an active entry when the
   * application's code configures the same ones, which then apply instead.
   */
  readonly pluginIds: readonly string[];
  readonly providerIds: readonly string[];
}

/**
 * What `auth.authenticators` means right now: the state of every entry and the Better Auth options of the active ones.
 * It is never changed; a changed configuration or authenticator type compiles a new one.
 */
export interface AuthenticatorCompileSnapshot {
  readonly entries: ReadonlyMap<string, CompiledAuthenticator>;
  readonly plugins: readonly BetterAuthPlugin[];
  readonly oauthConfigs: readonly GenericOAuthConfig[];
  readonly socialProviders: SocialProviders;
  /** The provider ids that active entries, rather than the application's code, configure. */
  readonly managedProviderIds: ReadonlySet<string>;
  readonly publicSignIn: readonly (AuthenticatorPublicSignInInfo & {
    readonly name: string;
    readonly type: string;
    readonly mode: 'button' | 'form';
  })[];
}

export interface CompileAuthenticatorsInput {
  readonly authenticators: unknown;
  readonly types: Pick<AuthenticatorTypeRegistry, 'get'>;
  /** What the application's code configures itself, which wins over an authenticator of the same id. */
  readonly explicit?: Pick<BetterAuthOptions, 'plugins' | 'socialProviders'>;
  readonly context: Omit<AuthenticatorBuildContext, 'name'>;
  /** Entries to leave out because Better Auth does not start with them, by name, with what it reported. */
  readonly refused?: ReadonlyMap<string, string>;
}

/**
 * Compiles `auth.authenticators`. An entry that cannot be used, because its plugin is not installed, a setting is
 * missing, it conflicts with another entry or its `build()` throws, is left out with a diagnostic; every other entry
 * and password sign-in are unaffected. Never throws.
 */
export function compileAuthenticators(
  input: CompileAuthenticatorsInput,
): AuthenticatorCompileSnapshot {
  const explicitPlugins = input.explicit?.plugins ?? [];
  const explicitPluginIds = new Set(explicitPlugins.map(({ id }) => id));
  const explicitProviderIds = new Set([
    ...Object.keys(input.explicit?.socialProviders ?? {}),
    ...explicitPlugins.flatMap((plugin) =>
      genericOAuthConfigs(plugin).map(({ providerId }) => providerId),
    ),
  ]);

  const entries = new Map<string, CompiledAuthenticator>();
  const accepted = new Map<string, Map<string, AuthenticatorEntry>>();
  const plugins = new Map<string, BetterAuthPlugin>();
  const oauthConfigs = new Map<string, GenericOAuthConfig>();
  const social: Record<string, unknown> = {};
  const managedProviderIds = new Set<string>();
  const publicSignIn: AuthenticatorCompileSnapshot['publicSignIn'][number][] =
    [];

  for (const [name, value] of Object.entries(record(input.authenticators))) {
    const entry = record(value);
    const type = typeof entry.type === 'string' ? entry.type : '';
    const report = (
      status: CompiledAuthenticator['status'],
      diagnostic: string | null = null,
      pluginIds: readonly string[] = [],
      providerIds: readonly string[] = [],
    ): void => {
      entries.set(
        name,
        Object.freeze({
          name,
          type,
          status,
          diagnostic,
          pluginIds: Object.freeze([...pluginIds]),
          providerIds: Object.freeze([...providerIds]),
        }),
      );
    };
    if (entry.enabled === false) {
      report('disabled');
      continue;
    }
    try {
      const problem = shapeProblem(name, entry);
      if (problem) throw new Error(problem);
      const refusal = input.refused?.get(name);
      if (refusal !== undefined) throw new Error(refusal);
      const authenticator = entry as AuthenticatorEntry;
      const definition = input.types.get(type);
      if (!definition)
        throw new Error(
          `No plugin of this application provides the authenticator type "${type}". Install and register the plugin that does.`,
        );
      const siblings =
        accepted.get(type) ?? new Map<string, AuthenticatorEntry>();
      const conflict = authenticatorConflict(
        definition,
        siblings,
        name,
        authenticator,
      );
      if (conflict) throw new Error(conflict);
      const result = definition.build(authenticator, {
        ...input.context,
        name,
      });
      const built = normalizeResult(result);
      // Checked completely before anything is taken over, so a refused entry leaves nothing behind.
      const newPlugins = built.plugins.filter(
        ({ id }) => !explicitPluginIds.has(id),
      );
      const newOauth = built.oauth.filter(
        ({ providerId }) => !explicitProviderIds.has(providerId),
      );
      const newSocial =
        built.social && !explicitProviderIds.has(built.social.id)
          ? built.social
          : undefined;
      const providerIds = [
        ...newOauth.map(({ providerId }) => providerId),
        ...(newSocial ? [newSocial.id] : []),
      ];
      for (const { id } of newPlugins)
        if (plugins.has(id))
          throw new Error(
            `Another authenticator already provides the Better Auth plugin "${id}".`,
          );
      for (const id of providerIds) {
        if (RESERVED_AUTHENTICATOR_NAMES.includes(id))
          throw new Error(`The provider id "${id}" is reserved.`);
        if (managedProviderIds.has(id))
          throw new Error(
            `Another authenticator already provides the sign-in provider "${id}".`,
          );
      }
      if (newSocial) checkSocialProvider(newSocial.id, newSocial.options);

      for (const plugin of newPlugins)
        plugins.set(plugin.id, isolateInit(plugin, name, input.context.logger));
      for (const config of newOauth)
        oauthConfigs.set(config.providerId, config);
      if (newSocial) social[newSocial.id] = newSocial.options;
      for (const id of providerIds) managedProviderIds.add(id);
      siblings.set(name, authenticator);
      accepted.set(type, siblings);
      const contributed =
        built.plugins.length + built.oauth.length + (built.social ? 1 : 0);
      const overridden =
        contributed > 0 && newPlugins.length + providerIds.length === 0;
      if (built.publicSignIn && !overridden)
        publicSignIn.push(
          Object.freeze({
            mode: 'button' as const,
            ...built.publicSignIn,
            name,
            type,
          }),
        );
      report(
        'active',
        null,
        newPlugins.map(({ id }) => id),
        providerIds,
      );
    } catch (error) {
      report('error', describeFailure(error, entry));
    }
  }

  return Object.freeze({
    entries,
    plugins: Object.freeze([...plugins.values()]),
    oauthConfigs: Object.freeze([...oauthConfigs.values()]),
    socialProviders: Object.freeze(social) as SocialProviders,
    managedProviderIds,
    publicSignIn: Object.freeze(publicSignIn),
  });
}

function record(value: unknown): Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : {};
}

function shapeProblem(
  name: string,
  entry: Readonly<Record<string, unknown>>,
): string | undefined {
  if (
    !new RegExp(AUTHENTICATOR_NAME_PATTERN, 'u').test(name) ||
    RESERVED_AUTHENTICATOR_NAMES.includes(name)
  )
    return 'The name must be at most 32 lowercase letters, digits and hyphens, start with a letter, and not be reserved.';
  if (typeof entry.type !== 'string' || !entry.type.trim())
    return 'type is required.';
  if (entry.enabled !== undefined && typeof entry.enabled !== 'boolean')
    return 'enabled must be true or false.';
  return undefined;
}

/** A `genericOAuth()` plugin a type builds itself is merged like `oauth`: Better Auth must get only one. */
function normalizeResult(result: AuthenticatorBuildResult): {
  readonly plugins: readonly BetterAuthPlugin[];
  readonly oauth: readonly GenericOAuthConfig[];
  readonly social?: AuthenticatorBuildResult['social'];
  readonly publicSignIn?: AuthenticatorPublicSignInInfo;
} {
  const plugins = result.plugins ?? [];
  return {
    plugins: plugins.filter((plugin) => !isGenericOAuth(plugin)),
    oauth: [
      ...(result.oauth ? [result.oauth] : []),
      ...plugins.flatMap(genericOAuthConfigs),
    ],
    social: result.social,
    publicSignIn: result.publicSignIn,
  };
}

/** Better Auth creates the provider while it starts, where a failure would take every sign-in method down with it. */
function checkSocialProvider(
  id: string,
  options: Readonly<Record<string, unknown>>,
): void {
  const factory: unknown = Object.hasOwn(socialProviderFactories, id)
    ? Reflect.get(socialProviderFactories, id)
    : undefined;
  if (typeof factory !== 'function')
    throw new Error(`Better Auth has no built-in social provider "${id}".`);
  (factory as (options: unknown) => unknown)(options);
}

/** Better Auth awaits every plugin's `init()` before it serves any request; a failing one must not stop sign-in. */
function isolateInit(
  plugin: BetterAuthPlugin,
  name: string,
  logger: AuthenticatorBuildContext['logger'],
): BetterAuthPlugin {
  const { init } = plugin;
  if (!init) return plugin;
  return Object.defineProperties({} as BetterAuthPlugin, {
    ...Object.getOwnPropertyDescriptors(plugin),
    init: {
      enumerable: true,
      value: async (...args: Parameters<typeof init>) => {
        try {
          return await init.apply(plugin, args);
        } catch (error) {
          logger?.error(
            {
              authenticator: name,
              error: error instanceof Error ? error.name : 'unknown',
            },
            'An authenticator plugin failed to initialize; the other sign-in methods are not affected.',
          );
          return undefined;
        }
      },
    },
  });
}

/** Why an entry failed, with its secrets and any credentials in a URL replaced. */
export function describeFailure(
  error: unknown,
  entry: Readonly<Record<string, unknown>>,
): string {
  let message = messageOf(error);
  for (const secret of secretsOf(entry).sort((a, b) => b.length - a.length))
    message = message.replaceAll(secret, '[redacted]');
  message = message
    .replace(/(\/\/)[^\s/@]+@/gu, '$1[redacted]@')
    .replace(/((?:Bearer|Basic)\s+)[^\s"',;]+/giu, '$1[redacted]');
  return message.length > 500 ? `${message.slice(0, 500)}…` : message;
}

/** A schema's error, such as Zod's, has its issues as JSON for a message; they are told as sentences instead. */
function messageOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const issues: unknown = Reflect.get(error, 'issues');
  if (!Array.isArray(issues) || !issues.length) return error.message;
  return (issues as { path?: readonly PropertyKey[]; message?: string }[])
    .map(({ path = [], message = 'is not valid.' }) =>
      path.length ? `${path.map(String).join('.')}: ${message}` : message,
    )
    .join(' ');
}

function secretsOf(value: unknown, secret = false): string[] {
  if (typeof value === 'string') return secret && value.trim() ? [value] : [];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) =>
    secretsOf(child, secret || isSecretPath(key)),
  );
}
