import type {
  AppConfigAccessor,
  AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { MailSenderFactory } from '@nocobase/app-server/mailers';
import type { MailersConfig } from '@nocobase/app-server/mailers/config';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { Auth } from './auth.js';
import type { AuthConfig } from './config.js';
import type {
  AuthenticationProviderSummary,
  AuthenticationSettings,
  PasswordResetSenderDescription,
} from '../shared/settings.js';
import {
  collectAuthenticationSettings,
  configuredProviders,
} from './settings.js';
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
  readonly config: AppConfigAccessor;
  readonly authentication: () => Auth;
  readonly methods: SignInMethodRegistry;
  /** The sender password reset uses, or what reads it: the settings page can choose another mailer. */
  readonly resetSender:
    PasswordResetSenderDescription | (() => PasswordResetSenderDescription);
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
        resetSender:
          typeof options.resetSender === 'function'
            ? options.resetSender()
            : options.resetSender,
        secretsReady: options.secretsReady(),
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
      // Id and name only: how a provider is linked is the client's concern.
      return (
        await configuredProviders(
          options.authentication(),
          options.methods.hiddenProviders(),
        )
      ).map(({ id, name }) => ({ id, name }));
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

/** Which sender password reset uses, by name only, in the precedence `createPasswordResetSender` applies. */
export function describeResetSender(
  snapshot: Pick<AuthConfig, 'email' | 'passwordReset'> | undefined,
  factory: Pick<MailSenderFactory, 'defaultMailer'>,
): PasswordResetSenderDescription {
  if (snapshot?.passwordReset?.mailer !== undefined)
    return { kind: 'mailer', mailer: snapshot.passwordReset.mailer };
  if (snapshot?.email)
    return {
      kind: 'inline',
      ...(typeof snapshot.email.provider === 'string'
        ? { provider: snapshot.email.provider }
        : {}),
    };
  if (snapshot?.passwordReset?.emailChannel !== undefined)
    return { kind: 'legacyChannel' };
  if (factory.defaultMailer)
    return { kind: 'mailer', mailer: factory.defaultMailer };
  return { kind: 'legacyChannel' };
}
