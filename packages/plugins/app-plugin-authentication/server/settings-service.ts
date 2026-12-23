import type {
  AppConfigAccessor,
  AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { MailSenderFactory } from '@nocobase/app-server/mailers';
import {
  assertMailerReference,
  type MailersConfig,
} from '@nocobase/app-server/mailers/config';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { DatabaseConnection } from '@nocobase/db';
import type { Auth } from './auth.js';
import type { AuthConfig } from './config.js';
import type {
  AuthenticationProviderSummary,
  AuthenticationSettings,
  InvitationSenderDescription,
  PasswordResetSenderDescription,
} from '../shared/settings.js';
import {
  collectAuthenticationSettings,
  configuredProviders,
} from './settings.js';
import type { AuthenticatorCompileSnapshot } from './authenticators/compile.js';
import type { SignInMethodRegistry } from './sign-in-methods.js';

/** What `GET /api/authentication/settings` and `GET /api/authentication/providers` answer. */
export interface AuthenticationSettingsService {
  /** The settings; `canConfigure` tells whether the reader may change them, which `configuration` then reports. */
  read(options?: {
    readonly canConfigure?: boolean;
  }): Promise<AuthenticationSettings>;
  providers(): Promise<readonly AuthenticationProviderSummary[]>;
}

export const authenticationSettingsServiceToken: ServiceToken<AuthenticationSettingsService> =
  createServiceToken<AuthenticationSettingsService>(
    '@nocobase/app/authentication/settings',
  );

export interface AuthenticationSettingsServiceOptions {
  /** The authenticators the running Better Auth was built with. */
  readonly authenticators?: () => AuthenticatorCompileSnapshot | undefined;
  readonly config: AppConfigAccessor;
  readonly authentication: () => Auth;
  readonly methods: SignInMethodRegistry;
  /** The sender password reset uses, or what reads it: the settings page can choose another mailer. */
  readonly resetSender:
    PasswordResetSenderDescription | (() => PasswordResetSenderDescription);
  /** What sends reset and verification emails while `auth.passwordReset.mailer` is not set. */
  readonly fallbackSender?: () => PasswordResetSenderDescription;
  /** Counts the accounts that cannot sign in; a failure leaves the count out rather than the settings. */
  readonly blockedAccounts?: () => Promise<
    AuthenticationSettings['security']['blockedAccounts']
  >;
  readonly secretsReady: () => boolean;
  /** Better Auth's public path, such as `/main/api/auth`. */
  readonly authBasePath: string;
  /** Defaults to the variables the configuration was loaded with (`loadedEnvironmentVariables()`). */
  readonly environment?: Readonly<Record<string, string | undefined>>;
}

export function createAuthenticationSettingsService(
  options: AuthenticationSettingsServiceOptions,
): AuthenticationSettingsService {
  return {
    async read({ canConfigure = false } = {}) {
      const { config } = options;
      const app = config.get<AppIdentityConfig>('app');
      const writable =
        'update' in config && 'revisions' in config && 'status' in config;
      const settings = await collectAuthenticationSettings({
        auth: config.get<AuthConfig>('auth') ?? {},
        publicOrigin: app?.publicOrigin || undefined,
        authBasePath: options.authBasePath,
        layers: options.config.layers?.(),
        ...settingsEnvironment(options.config, options.environment),
        authentication: options.authentication(),
        methods: options.methods,
        authenticators: options.authenticators?.(),
        resetSender:
          typeof options.resetSender === 'function'
            ? options.resetSender()
            : options.resetSender,
        secretsReady: options.secretsReady(),
        ...(options.fallbackSender
          ? { fallbackSender: options.fallbackSender() }
          : {}),
        invitations: describeInvitations(config),
        blockedAccounts: await options.blockedAccounts?.().catch(() => null),
        ...(writable ? { items: config.items?.() } : {}),
        mailers: config.get<MailersConfig>('mailers'),
      });
      return writable
        ? {
            configuration: {
              revision: config.revisions!().store,
              storeEnabled: config.status!().store.name !== 'none',
              canConfigure,
            },
            ...settings,
          }
        : settings;
    },
    async providers() {
      return (
        await configuredProviders(
          options.authentication(),
          options.methods.hiddenProviders(),
        )
      )
        .filter((provider) => provider.missing.length === 0)
        .map(({ id, name, type }) => ({ id, name, type }));
    },
  };
}

/**
 * The declared section variables with the paths they set, and which of them the environment the configuration was
 * loaded from set: the application's own environment, which a host may give each application separately, rather than
 * the host process's. Only whether each is set matters; no value is read. An accessor that does not report the loaded
 * variables falls back to the process environment.
 */
export function settingsEnvironment(
  config: Pick<
    AppConfigAccessor,
    'environmentVariableMappings' | 'loadedEnvironmentVariables'
  >,
  environment?: Readonly<Record<string, string | undefined>>,
): {
  readonly environmentVariables: Readonly<Record<string, string>>;
  readonly environment: Readonly<Record<string, string | undefined>>;
} {
  const loaded = config.loadedEnvironmentVariables?.();
  return {
    environmentVariables: Object.fromEntries(
      Object.entries(config.environmentVariableMappings?.() ?? {}).map(
        ([variable, mapping]) => [variable, mapping.path],
      ),
    ),
    environment:
      environment ??
      (loaded
        ? Object.fromEntries(loaded.map((variable) => [variable, 'set']))
        : process.env),
  };
}

/**
 * Which sender password reset and email verification use, by name only, in the precedence `createPasswordResetSender`
 * applies. A legacy channel that is missing or turned off is `none`.
 */
export function describeResetSender(
  sources:
    | (Pick<AuthConfig, 'email' | 'passwordReset'> & {
        readonly legacyChannels?: Readonly<Record<string, unknown>>;
      })
    | undefined,
  factory: Pick<MailSenderFactory, 'defaultMailer'>,
): PasswordResetSenderDescription {
  const legacy = (name: string): PasswordResetSenderDescription => {
    const channel = sources?.legacyChannels?.[name];
    return channel &&
      typeof channel === 'object' &&
      Reflect.get(channel, 'enabled') !== false
      ? { kind: 'legacyChannel' }
      : { kind: 'none' };
  };
  if (sources?.passwordReset?.mailer !== undefined)
    return { kind: 'mailer', mailer: sources.passwordReset.mailer };
  if (sources?.email)
    return {
      kind: 'inline',
      ...(typeof sources.email.provider === 'string'
        ? { provider: sources.email.provider }
        : {}),
    };
  if (sources?.passwordReset?.emailChannel !== undefined)
    return legacy(sources.passwordReset.emailChannel);
  if (factory.defaultMailer)
    return { kind: 'mailer', mailer: factory.defaultMailer };
  return legacy('system-email');
}

/**
 * What sends invitation emails, in the precedence the users plugin applies: `users.invitations.mailer`, its legacy
 * `emailChannel`, `mailers.default`, then the `system-email` channel; with `ignoreMailer`, what sends them while no
 * mailer is chosen. `null` when the application has no `users` section, so no invitations.
 */
export function describeInvitationSender(
  config: Pick<AppConfigAccessor, 'get'>,
  { ignoreMailer = false }: { readonly ignoreMailer?: boolean } = {},
): InvitationSenderDescription | null {
  const users = config.get<{
    invitations?: { mailer?: string; emailChannel?: string };
  }>('users');
  if (users === undefined) return null;
  const mailers = config.get<MailersConfig>('mailers') ?? {};
  const ready = (name: string): boolean => {
    try {
      assertMailerReference(mailers, name, 'mailer');
      return true;
    } catch {
      return false;
    }
  };
  const channel = (name: string): InvitationSenderDescription => {
    const value = config.get<{
      channels?: Readonly<Record<string, { enabled?: boolean }>>;
    }>('notification')?.channels?.[name];
    return value && typeof value === 'object' && value.enabled !== false
      ? { kind: 'legacyChannel' }
      : { kind: 'none' };
  };
  const invitations = users.invitations;
  if (!ignoreMailer && invitations?.mailer !== undefined)
    return ready(invitations.mailer)
      ? { kind: 'mailer', mailer: invitations.mailer, followsDefault: false }
      : { kind: 'none' };
  if (invitations?.emailChannel !== undefined)
    return channel(invitations.emailChannel);
  if (mailers.default !== undefined)
    return ready(mailers.default)
      ? { kind: 'mailer', mailer: mailers.default, followsDefault: true }
      : { kind: 'none' };
  return channel('system-email');
}

/**
 * The accounts that cannot sign in, as Auth refuses them: people whose account is disabled (`disabledAt` set) and
 * service accounts (`kind: service`), which act only through API keys. Deleted accounts are left out, as the user list
 * leaves them out; a disabled service account counts once, as a service account.
 */
export async function countBlockedAccounts(
  connection: DatabaseConnection,
): Promise<{
  readonly disabledUsers: number;
  readonly serviceAccounts: number;
}> {
  const count = async (kind: 'person' | 'service'): Promise<number> => {
    let query = connection.query
      .selectFrom('user')
      .where('deletedAt', 'is', null)
      .where('kind', '=', kind);
    if (kind === 'person') query = query.where('disabledAt', 'is not', null);
    const row = await query
      .select(({ fn }) => [fn.countAll().as('count')])
      .executeTakeFirst<{ count: number | string }>();
    return Number(row?.count ?? 0);
  };
  const [disabledUsers, serviceAccounts] = await Promise.all([
    count('person'),
    count('service'),
  ]);
  return { disabledUsers, serviceAccounts };
}

/** How many accounts are linked under each provider id, in one query. */
export async function countLinkedAccounts(
  connection: DatabaseConnection,
  providerIds: readonly string[],
): Promise<ReadonlyMap<string, number>> {
  if (!providerIds.length) return new Map();
  const rows = await connection.query
    .selectFrom('account')
    .where('providerId', 'in', [...providerIds])
    .groupBy('providerId')
    .select(({ fn }) => ['providerId', fn.countAll().as('count')])
    .execute<{ providerId: string; count: number | string }>();
  return new Map(
    rows.map(({ providerId, count }) => [providerId, Number(count)]),
  );
}

/** Invitation emails as the settings page shows them: the chosen mailer, and what sends them now and without it. */
function describeInvitations(config: Pick<AppConfigAccessor, 'get'>) {
  const sender = describeInvitationSender(config);
  const fallback = describeInvitationSender(config, { ignoreMailer: true });
  if (!sender || !fallback) return null;
  return {
    mailer:
      config.get<{ invitations?: { mailer?: string } }>('users')?.invitations
        ?.mailer ?? null,
    sender,
    fallback,
  };
}
