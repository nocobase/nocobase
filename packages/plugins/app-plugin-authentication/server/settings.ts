import type {
  AppConfigItem,
  AppConfigLayers,
} from '@nocobase/app-server/config';
import type { MailersConfig } from '@nocobase/app-server/mailers/config';
import type { AuthContext, BetterAuthOptions } from 'better-auth';

import type { Auth } from './auth.js';
import {
  hasVerificationEmailSender,
  registrationFeedbackWarning,
  type AuthConfig,
} from './config.js';
import type {
  AuthenticationMailerOption,
  AuthenticationSettings,
  AuthenticationSettingsIssue,
  InvitationSenderDescription,
  AuthenticationSignInMethod,
  ConfigOrigin,
  PasswordResetSenderDescription,
  SettingValue,
  SignInMethodText,
} from '../shared/settings.js';
import type {
  AuthenticatorCompileSnapshot,
  CompiledAuthenticator,
} from './authenticators/compile.js';
import type { SignInMethodRegistry } from './sign-in-methods.js';

/** What the collector reads. Every value it returns is picked field by field; nothing is spread from configuration. */
export interface AuthenticationSettingsInput {
  /** The application's `auth` section, as configured. */
  readonly auth: AuthConfig;
  readonly publicOrigin: string | undefined;
  /** Better Auth's public path, such as `/main/api/auth`. */
  readonly authBasePath: string;
  /** Configuration layers, when the application's configuration can tell them apart. */
  readonly layers?: AppConfigLayers;
  /** Every declared environment variable and the configuration path it sets. */
  readonly environmentVariables: Readonly<Record<string, string>>;
  /** The environment the configuration was loaded from, to tell which declared variables are set; values are not read. */
  readonly environment: Readonly<Record<string, string | undefined>>;
  readonly authentication: Auth;
  readonly methods: SignInMethodRegistry;
  /** The authenticators the running Better Auth was built with, to tell which entry turned a method on. */
  readonly authenticators?: AuthenticatorCompileSnapshot;
  readonly resetSender: PasswordResetSenderDescription;
  /** What sends reset and verification emails while `auth.passwordReset.mailer` is not set. */
  readonly fallbackSender?: PasswordResetSenderDescription;
  /** What sends invitation emails now and while no mailer is chosen; `null` without user invitations. */
  readonly invitations?: {
    readonly mailer: string | null;
    readonly sender: InvitationSenderDescription;
    readonly fallback: InvitationSenderDescription;
  } | null;
  /** Accounts that cannot sign in, counted; absent when they could not be. */
  readonly blockedAccounts?: AuthenticationSettings['security']['blockedAccounts'];
  /** Whether the application's secrets service holds keys, which Better Auth's keys are then derived from. */
  readonly secretsReady: boolean;
  /**
   * Every configuration leaf as the configuration reports it (`AppConfig.items()`), to tell which settings a value saved
   * from the settings page would change. Absent when the configuration cannot tell; nothing is then editable.
   */
  readonly items?: readonly AppConfigItem[];
  /** The application's `mailers` section; only names and providers are read. */
  readonly mailers?: MailersConfig;
}

const NAMESPACE = '@nocobase/app-plugin-authentication';
const text = (key: string, defaultValue: string): SignInMethodText => ({
  key: `settings.methods.${key}`,
  ns: NAMESPACE,
  defaultValue,
});

/** Tells where a configuration path's value comes from: an environment variable, `config.yml`, code, or a default. */
export function createOriginResolver(
  input: Pick<
    AuthenticationSettingsInput,
    'layers' | 'environmentVariables' | 'environment'
  > & { readonly current?: Readonly<Record<string, unknown>> },
): (path: string) => ConfigOrigin {
  const setVariables = Object.entries(input.environmentVariables).filter(
    ([variable]) => {
      const value = input.environment[variable];
      return value !== undefined && value !== '';
    },
  );
  return (path) => {
    const variable =
      setVariables.find(([, target]) => target === path) ??
      setVariables.find(
        ([, target]) =>
          target.startsWith(`${path}.`) || path.startsWith(`${target}.`),
      );
    if (variable) return { path, source: 'env', env: variable[0] };
    if (input.layers) {
      if (hasValue(input.layers.store, path)) return { path, source: 'store' };
      if (hasValue(input.layers.overrides, path))
        return { path, source: 'file' };
      if (hasValue(input.layers.defaults, path))
        return { path, source: 'code' };
      return { path, source: 'default' };
    }
    return {
      path,
      source: hasValue(input.current, path) ? 'code' : 'default',
    };
  };
}

function hasValue(
  map: Readonly<Record<string, unknown>> | undefined,
  path: string,
): boolean {
  let value: unknown = map;
  for (const segment of path.split('.')) {
    if (typeof value !== 'object' || value === null) return false;
    value = (value as Record<string, unknown>)[segment];
  }
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null && value !== '';
}

function pluginOptions(
  options: BetterAuthOptions,
  id: string,
): Record<string, unknown> | undefined {
  const plugin = options.plugins?.find(
    (candidate) => Reflect.get(candidate, 'id') === id,
  );
  if (!plugin) return undefined;
  const value: unknown = Reflect.get(plugin, 'options');
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

/** A configured single sign-on or social provider, with the required settings it lacks. */
export interface ConfiguredProvider {
  readonly id: string;
  readonly name: string;
  readonly type: 'oidc' | 'social';
  /** The required settings the provider's configuration leaves empty, such as `clientSecret`; empty when complete. */
  readonly missing: readonly string[];
}

function filled(config: object, key: string): boolean {
  const value: unknown = Reflect.get(config, key);
  const present = (item: unknown): boolean =>
    typeof item === 'string' ? item.trim() !== '' : item != null;
  return Array.isArray(value) ? value.some(present) : present(value);
}

/**
 * The required settings a provider's configuration leaves empty. Every provider needs a client id (TikTok calls it
 * `clientKey`) and a client secret, unless its token endpoint authentication sends none (`none`, `private_key_jwt`).
 * A `genericOAuth()` provider also needs where to sign in: a `discoveryUrl`, or an `authorizationUrl` with a
 * `tokenUrl` or its own `getToken`. Only presence is checked; no value is read into the result.
 */
export function missingProviderSettings(
  config: unknown,
  type: 'oidc' | 'social',
  id: string,
): string[] {
  if (!config || typeof config !== 'object') return [];
  const missing: string[] = [];
  const clientId = id === 'tiktok' ? 'clientKey' : 'clientId';
  if (!filled(config, clientId)) missing.push(clientId);
  const tokenAuth: unknown = Reflect.get(config, 'tokenEndpointAuth');
  const method: unknown =
    tokenAuth && typeof tokenAuth === 'object'
      ? Reflect.get(tokenAuth, 'method')
      : Reflect.get(config, 'tokenEndpointAuthMethod');
  const customToken =
    type === 'oidc' && typeof Reflect.get(config, 'getToken') === 'function';
  if (method === 'private_key_jwt') {
    if (
      !tokenAuth ||
      typeof tokenAuth !== 'object' ||
      typeof Reflect.get(tokenAuth, 'getClientAssertion') !== 'function'
    )
      missing.push('tokenEndpointAuth.getClientAssertion');
  } else if (
    method !== 'none' &&
    !customToken &&
    !(
      id === 'microsoft' &&
      typeof Reflect.get(config, 'clientAssertion') === 'function'
    ) &&
    !filled(config, 'clientSecret')
  )
    missing.push('clientSecret');
  if (type === 'oidc' && !filled(config, 'discoveryUrl')) {
    if (!filled(config, 'authorizationUrl')) missing.push('discoveryUrl');
    else if (!filled(config, 'tokenUrl') && !customToken)
      missing.push('tokenUrl');
  }
  return missing;
}

/**
 * The single sign-on (`genericOAuth()`) and social providers the application configures, by id, without the ones a
 * plugin marked internal with `hideProvider()`, each with the required settings it lacks.
 */
export async function configuredProviders(
  authentication: Auth,
  hidden: ReadonlySet<string> = new Set(),
): Promise<readonly ConfiguredProvider[]> {
  const context =
    (await authentication.administrationContext()) as unknown as AuthContext;
  const providers = new Map<string, ConfiguredProvider>();
  for (const plugin of context.options.plugins ?? []) {
    if (plugin?.id !== 'generic-oauth') continue;
    const generic: unknown = plugin.options?.config;
    if (!Array.isArray(generic)) continue;
    for (const entry of generic) {
      if (!entry || typeof entry !== 'object') continue;
      const id: unknown = Reflect.get(entry, 'providerId');
      const name: unknown = Reflect.get(entry, 'name');
      if (typeof id === 'string' && id.trim())
        providers.set(id, {
          id,
          name: typeof name === 'string' && name.trim() ? name.trim() : id,
          type: 'oidc',
          missing: missingProviderSettings(entry, 'oidc', id),
        });
    }
  }
  for (const provider of context.socialProviders ?? [])
    if (!providers.has(provider.id))
      providers.set(provider.id, {
        id: provider.id,
        name: provider.name || provider.id,
        type: 'social',
        missing: missingProviderSettings(
          Reflect.get(provider, 'options'),
          'social',
          provider.id,
        ),
      });
  return [...providers.values()].filter((provider) => !hidden.has(provider.id));
}

/** A provider-backed method's status: on while one provider is complete, `incomplete` while every one lacks a setting. */
export function providersStatus(
  providers: readonly ConfiguredProvider[],
): AuthenticationSignInMethod['status'] {
  if (!providers.length) return 'notConfigured';
  return providers.some((provider) => !provider.missing.length)
    ? 'enabled'
    : 'incomplete';
}

/** The providers the application's code configures, which only the code can change. */
function codeProviders(
  providers: readonly ConfiguredProvider[],
  managed: ReadonlySet<string> | undefined,
): Pick<AuthenticationSignInMethod, 'codeProviders'> {
  const own = providers
    .filter(({ id }) => !managed?.has(id))
    .map(({ id, name }) => ({ id, name }));
  return own.length ? { codeProviders: own } : {};
}

function incompleteProviders(
  providers: readonly ConfiguredProvider[],
): Pick<AuthenticationSignInMethod, 'incompleteProviders'> {
  const incomplete = providers
    .filter((provider) => provider.missing.length)
    .map((provider) => ({ id: provider.id, missing: provider.missing }));
  return incomplete.length ? { incompleteProviders: incomplete } : {};
}

/** A method that is not running, told apart by its authenticators: left out, or all turned off. */
function statusWith(
  status: AuthenticationSignInMethod['status'],
  authenticators: readonly CompiledAuthenticator[],
): AuthenticationSignInMethod['status'] {
  if (status !== 'notConfigured' || !authenticators.length) return status;
  if (authenticators.some((entry) => entry.status === 'error')) return 'error';
  return authenticators.every((entry) => entry.status === 'disabled')
    ? 'disabled'
    : status;
}

function editedAuthenticator(
  entry: CompiledAuthenticator | undefined,
): Pick<AuthenticationSignInMethod, 'authenticator'> {
  return entry ? { authenticator: entry.name } : {};
}

function failedAuthenticators(
  authenticators: readonly CompiledAuthenticator[],
): Pick<AuthenticationSignInMethod, 'failedAuthenticators'> {
  const failed = authenticators
    .filter(({ status }) => status === 'error')
    .map(({ name, diagnostic }) => ({ name, message: diagnostic ?? '' }));
  return failed.length ? { failedAuthenticators: failed } : {};
}

/** The configuration paths a method is set with, each once. */
function configList(...paths: readonly (string | false | undefined)[]): string {
  return [...new Set(paths.filter(Boolean))].join(' · ');
}

/**
 * The effective sign-in and authentication settings, their origins and the problems to fix. Values come from Better
 * Auth's resolved context where it holds them, so defaults are Better Auth's own. No secret, signing key, client
 * secret or mail credential is read into the result.
 */
export async function collectAuthenticationSettings(
  input: AuthenticationSettingsInput,
): Promise<AuthenticationSettings> {
  const originOf = createOriginResolver({
    ...input,
    current: { auth: input.auth },
  });
  const items = new Map(input.items?.map((item) => [item.path, item]));
  const value = <TValue>(
    path: string,
    effective: TValue,
  ): SettingValue<TValue> => {
    const item = items.get(path);
    return {
      value: effective,
      origin: originOf(path),
      ...(item && (item.storeWritable || item.editable)
        ? { editable: item.editable }
        : {}),
    };
  };
  const context =
    (await input.authentication.administrationContext()) as unknown as AuthContext;
  const options = context.options;
  const diagnosis = input.authentication.passwordResetDiagnosis();
  const providers = await configuredProviders(
    input.authentication,
    input.methods.hiddenProviders(),
  );
  const oidcProviders = providers.filter(
    (provider) => provider.type === 'oidc',
  );
  const socialProviders = providers.filter(
    (provider) => provider.type === 'social',
  );

  const passwordSignIn = options.emailAndPassword?.enabled !== false;
  const username = pluginOptions(options, 'username');
  const plugin = (id: string): boolean =>
    options.plugins?.some((entry) => Reflect.get(entry, 'id') === id) ?? false;

  /** Where a method is turned on: the authenticator that provides it, or else the `auth` setting code uses. */
  const originFrom = (
    path: string,
    provides: (entry: CompiledAuthenticator) => boolean,
  ): ConfigOrigin => {
    const entry = [...(input.authenticators?.entries.values() ?? [])].find(
      provides,
    );
    return originOf(entry ? `auth.authenticators.${entry.name}` : path);
  };
  const pluginOrigin = (id: string): ConfigOrigin =>
    originFrom('auth.plugins', ({ pluginIds }) => pluginIds.includes(id));
  const providersOrigin = (
    path: string,
    configured: readonly ConfiguredProvider[],
  ): ConfigOrigin =>
    originFrom(path, ({ providerIds }) =>
      configured.some(({ id }) => providerIds.includes(id)),
    );

  const authenticatorsOf = (type: string): readonly CompiledAuthenticator[] =>
    [...(input.authenticators?.entries.values() ?? [])].filter(
      (entry) => entry.type === type,
    );
  /** The entry of a type that allows one: the one in use, or else the first. */
  const authenticatorOf = (type: string): CompiledAuthenticator | undefined => {
    const entries = authenticatorsOf(type);
    return entries.find(({ status }) => status === 'active') ?? entries[0];
  };
  /** Where a method's plugin is configured: `auth.plugins` in code, which wins, or its authenticator. */
  const pluginConfig = (type: string, name: string, pluginId = type): string =>
    input.auth.plugins?.some(({ id }) => id === pluginId)
      ? 'auth.plugins'
      : `auth.authenticators.${authenticatorOf(type)?.name ?? name}`;
  /** Where providers are configured: `codePath`, authenticators of `type`, or both. */
  const providersConfig = (
    type: 'oidc' | 'social',
    codePath: string,
    configured: readonly ConfiguredProvider[],
  ): string => {
    const managed = input.authenticators?.managedProviderIds;
    const inCode = configured.some(({ id }) => !managed?.has(id));
    return configList(
      inCode && codePath,
      (!inCode ||
        authenticatorsOf(type).length > 0 ||
        configured.some(({ id }) => managed?.has(id))) &&
        `auth.authenticators.* (${type})`,
    );
  };

  const methods: AuthenticationSignInMethod[] = [
    {
      id: 'password',
      title: text('password.title', 'Password'),
      description: username
        ? text('password.description', 'Email or username and a password')
        : text('password.descriptionEmail', 'Email and a password'),
      config: configList(
        'auth.emailAndPassword',
        (!!username || !!authenticatorOf('username')) &&
          pluginConfig('username', 'username'),
      ),
      // On unless `auth.emailAndPassword.enabled` turns it off; the username authenticator only adds user names.
      status: passwordSignIn ? 'enabled' : 'disabled',
      ...editedAuthenticator(authenticatorOf('username')),
      ...failedAuthenticators(authenticatorsOf('username')),
      origin: originOf('auth.emailAndPassword.enabled'),
      signInEntry: true,
      providers: [],
    },
    {
      id: 'device',
      title: text('device.title', 'Command line sign-in'),
      description: text(
        'device.description',
        'Approve a command-line tool’s sign-in in the browser (/device)',
      ),
      config: configList(
        pluginConfig('device-authorization', 'device'),
        (plugin('bearer') || !!authenticatorOf('bearer')) &&
          pluginConfig('bearer', 'bearer'),
      ),
      status: statusWith(
        plugin('device-authorization') ? 'enabled' : 'notConfigured',
        authenticatorsOf('device-authorization'),
      ),
      ...editedAuthenticator(authenticatorOf('device-authorization')),
      // A command-line tool calls the API with the bearer token, so either one left out breaks it.
      ...failedAuthenticators([
        ...authenticatorsOf('device-authorization'),
        ...authenticatorsOf('bearer'),
      ]),
      ...(plugin('device-authorization')
        ? { origin: pluginOrigin('device-authorization') }
        : {}),
      signInEntry: false,
      providers: [],
    },
    ...input.methods.list().map((method): AuthenticationSignInMethod => {
      const state = method.describe();
      const entries = method.authenticatorType
        ? authenticatorsOf(method.authenticatorType)
        : [];
      const entry = method.authenticatorType
        ? authenticatorOf(method.authenticatorType)
        : undefined;
      return {
        id: method.id,
        title: method.title,
        ...(method.description ? { description: method.description } : {}),
        ...(method.authenticatorType
          ? { config: pluginConfig(method.authenticatorType, method.id) }
          : method.config
            ? { config: method.config }
            : {}),
        status: statusWith(state.status, entries),
        ...editedAuthenticator(entry),
        ...failedAuthenticators(entries),
        ...(state.configPath
          ? {
              origin:
                state.configPath === 'auth.authenticators'
                  ? pluginOrigin(method.id)
                  : originOf(state.configPath),
            }
          : {}),
        signInEntry: method.signInEntry ?? false,
        ...(state.entryLabel ? { entryLabel: state.entryLabel } : {}),
        ...(method.entryTitle ? { entryTitle: method.entryTitle } : {}),
        ...(method.detailsPath ? { detailsPath: method.detailsPath } : {}),
        providers: [],
      };
    }),
    {
      id: 'sso',
      title: text('sso.title', 'Single sign-on (OIDC)'),
      description: text(
        'sso.description',
        'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID and more',
      ),
      config: providersConfig('oidc', 'auth.plugins', oidcProviders),
      status: statusWith(
        providersStatus(oidcProviders),
        authenticatorsOf('oidc'),
      ),
      ...failedAuthenticators(authenticatorsOf('oidc')),
      ...(oidcProviders.length
        ? { origin: providersOrigin('auth.plugins', oidcProviders) }
        : {}),
      signInEntry: true,
      providers: oidcProviders.map((provider) => provider.id),
      ...incompleteProviders(oidcProviders),
      ...codeProviders(oidcProviders, input.authenticators?.managedProviderIds),
    },
    {
      id: 'social',
      title: text('social.title', 'Social accounts'),
      description: text(
        'social.description',
        'Google, GitHub, Microsoft and more',
      ),
      config: providersConfig(
        'social',
        'auth.socialProviders',
        socialProviders,
      ),
      status: statusWith(
        providersStatus(socialProviders),
        authenticatorsOf('social'),
      ),
      ...failedAuthenticators(authenticatorsOf('social')),
      ...(socialProviders.length
        ? { origin: providersOrigin('auth.socialProviders', socialProviders) }
        : {}),
      signInEntry: true,
      providers: socialProviders.map((provider) => provider.id),
      ...incompleteProviders(socialProviders),
      ...codeProviders(
        socialProviders,
        input.authenticators?.managedProviderIds,
      ),
    },
    {
      id: 'twoFactor',
      title: text('twoFactor.title', 'Two-factor authentication'),
      description: text(
        'twoFactor.description',
        'Enter a one-time code after the password',
      ),
      config: pluginConfig('two-factor', 'two-factor'),
      status: statusWith(
        plugin('two-factor') ? 'enabled' : 'notConfigured',
        authenticatorsOf('two-factor'),
      ),
      ...editedAuthenticator(authenticatorOf('two-factor')),
      ...failedAuthenticators(authenticatorsOf('two-factor')),
      ...(plugin('two-factor') ? { origin: pluginOrigin('two-factor') } : {}),
      signInEntry: false,
      providers: [],
    },
    {
      id: 'passkey',
      title: text('passkey.title', 'Passkeys'),
      description: text(
        'passkey.description',
        'Sign in with a fingerprint, face or security key',
      ),
      config: pluginConfig('passkey', 'passkey'),
      status: statusWith(
        plugin('passkey') ? 'enabled' : 'notConfigured',
        authenticatorsOf('passkey'),
      ),
      ...editedAuthenticator(authenticatorOf('passkey')),
      ...failedAuthenticators(authenticatorsOf('passkey')),
      ...(plugin('passkey') ? { origin: pluginOrigin('passkey') } : {}),
      signInEntry: true,
      providers: [],
    },
  ];

  const issues: AuthenticationSettingsIssue[] = [];
  if (passwordSignIn && !diagnosis.available)
    issues.push({
      code: 'passwordResetUnavailable',
      path: 'auth.passwordReset.enabled',
    });
  if (!input.publicOrigin)
    issues.push({ code: 'publicOriginMissing', path: 'app.publicOrigin' });
  if (registrationFeedbackWarning(input.auth))
    issues.push({
      code: 'registrationFeedback',
      path: 'auth.emailAndPassword.autoSignIn',
    });

  const sessionCookie = context.authCookies.sessionToken.attributes;
  const secretConfig = context.secretConfig;
  const versions =
    typeof secretConfig === 'object' ? [...secretConfig.keys.keys()] : [];
  const signingKind = input.auth.secrets?.length
    ? 'authSecrets'
    : input.secretsReady
      ? 'secretsKeys'
      : 'authSecret';

  return {
    issues,
    app: {
      publicOrigin: value('app.publicOrigin', input.publicOrigin ?? null),
      authBasePath: input.authBasePath,
      authBaseUrl: input.publicOrigin
        ? `${input.publicOrigin.replace(/\/+$/u, '')}${input.authBasePath}`
        : null,
    },
    methods,
    signInPage: {
      password: passwordSignIn,
      signUp:
        passwordSignIn && options.emailAndPassword?.disableSignUp !== true,
      forgotPassword: diagnosis.available,
    },
    registration: {
      selfSignUp: value(
        'auth.emailAndPassword.disableSignUp',
        // As configured, so it reads the same while password sign-in, which `signInPage.signUp` counts in, is off.
        options.emailAndPassword?.disableSignUp !== true,
      ),
      autoSignIn: value(
        'auth.emailAndPassword.autoSignIn',
        options.emailAndPassword?.autoSignIn !== false,
      ),
      requireEmailVerification: value(
        'auth.emailAndPassword.requireEmailVerification',
        options.emailAndPassword?.requireEmailVerification === true,
      ),
      // The mailer password reset selects sends verification emails too, with the same public origin for its link.
      verificationSender: hasVerificationEmailSender(
        input.auth,
        diagnosis.sender && diagnosis.publicOrigin,
      ),
      invitations: input.invitations
        ? {
            mailer: value('users.invitations.mailer', input.invitations.mailer),
            sender: input.invitations.sender,
            fallback: input.invitations.fallback,
          }
        : null,
    },
    password: {
      enabled: value('auth.emailAndPassword.enabled', passwordSignIn),
      minLength: value(
        'auth.emailAndPassword.minPasswordLength',
        context.password.config.minPasswordLength,
      ),
      maxLength: value(
        'auth.emailAndPassword.maxPasswordLength',
        context.password.config.maxPasswordLength,
      ),
      username: username
        ? {
            minLength: numberOr(username.minUsernameLength, 3),
            maxLength: numberOr(username.maxUsernameLength, 30),
            origin: pluginOrigin('username'),
          }
        : null,
    },
    passwordReset: {
      available: diagnosis.available,
      passwordSignIn: diagnosis.passwordSignIn,
      enabled: value(
        'auth.passwordReset.enabled',
        diagnosis.enabled ? true : diagnosis.disabled ? false : null,
      ),
      mailer: value(
        'auth.passwordReset.mailer',
        input.auth.passwordReset?.mailer ?? null,
      ),
      mailers: mailerOptions(input.mailers),
      fallback: input.fallbackSender ?? input.resetSender,
      customSender: diagnosis.customSender,
      sender: {
        ...(diagnosis.customSender
          ? { kind: 'custom' as const }
          : diagnosis.sender
            ? input.resetSender
            : { kind: 'none' as const }),
        configured: diagnosis.customSender || diagnosis.sender,
        origin: originOf(
          diagnosis.customSender
            ? 'auth.emailAndPassword.sendResetPassword'
            : input.resetSender.kind === 'inline'
              ? 'auth.email'
              : input.auth.passwordReset?.mailer !== undefined
                ? 'auth.passwordReset.mailer'
                : 'mailers.default',
        ),
      },
      publicOrigin: diagnosis.publicOrigin,
    },
    session: {
      expiresIn: value(
        'auth.session.expiresIn',
        context.sessionConfig.expiresIn,
      ),
      updateAge: value(
        'auth.session.updateAge',
        context.sessionConfig.updateAge,
      ),
      storage: value(
        'auth.session.storeSessionInDatabase',
        options.session?.storeSessionInDatabase || !context.secondaryStorage
          ? 'database'
          : 'cache',
      ),
      cookieCache: value(
        'auth.session.cookieCache.enabled',
        options.session?.cookieCache?.enabled === true,
      ),
      cookie: {
        secure: sessionCookie.secure === true,
        sameSite: String(sessionCookie.sameSite ?? 'lax').toLowerCase(),
        httpOnly: sessionCookie.httpOnly !== false,
        origin: originOf('auth.advanced.defaultCookieAttributes'),
      },
    },
    security: {
      signingKeys: {
        kind: signingKind,
        origin: originOf(
          signingKind === 'authSecrets'
            ? 'auth.secrets'
            : signingKind === 'secretsKeys'
              ? 'secrets.keys'
              : 'auth.secret',
        ),
        versions,
        currentVersion:
          typeof secretConfig === 'object' ? secretConfig.currentVersion : null,
        legacySecret:
          typeof secretConfig === 'object'
            ? Boolean(secretConfig.legacySecret)
            : true,
      },
      encryptOAuthTokens: value(
        'auth.account.encryptOAuthTokens',
        options.account?.encryptOAuthTokens === true,
      ),
      rateLimit: {
        enabled: value('auth.rateLimit.enabled', context.rateLimit.enabled),
        window: value('auth.rateLimit.window', context.rateLimit.window),
        max: value('auth.rateLimit.max', context.rateLimit.max),
      },
      blockedAccounts: input.blockedAccounts ?? null,
    },
  };
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The mailers `auth.passwordReset.mailer` may name: each configured one, by name and provider only. */
function mailerOptions(
  mailers: MailersConfig | undefined,
): AuthenticationMailerOption[] {
  return Object.entries(mailers ?? {})
    .filter(
      (entry): entry is [string, Exclude<MailersConfig[string], string>] =>
        entry[0] !== 'default' &&
        typeof entry[1] === 'object' &&
        entry[1] !== null,
    )
    .map(([name, mailer]) => ({
      name,
      provider: typeof mailer?.provider === 'string' ? mailer.provider : '',
      isDefault: mailers?.default === name,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}
