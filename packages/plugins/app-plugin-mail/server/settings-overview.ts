import { joinBasePath } from '@nocobase/app-server/support';
import { isDeepStrictEqual } from 'node:util';

import {
  DEFAULT_MAIL_CONFIG,
  DEFAULT_MAIL_OAUTH_RETURN_PATH,
  mailSectionEnvironmentMappings,
  resolveMailAutomaticSyncIntervalFromMs,
  resolveMailOAuthCallbackUrl,
  type MailConfig,
} from './config.js';
import { type MailProviderAccountCount } from './contracts/persistence.js';
import { acceptsSetting, settingValue } from './provider-settings.js';
import {
  type MailProviderServerSummary,
  type MailProviderSettingField,
  type MailProviderSettingValue,
  type MailProviderSettingsSummary,
  type MailProviderView,
  type MailSettingsConfiguration,
  type MailSettingsProviderType,
  type MailSettingSource,
  type MailSettingsOverview,
  type MailSettingValue,
} from '../shared/mail.js';

export interface MailSettingsOverviewInput {
  readonly config: MailConfig;
  /** The Providers to list, including configured ones with `enabled: false`. */
  readonly providers: readonly MailProviderView[];
  readonly accountCounts: readonly MailProviderAccountCount[];
  /** The origin OAuth redirects use, as the authorization route resolves it. */
  readonly origin: string;
  readonly publicBasePath: string;
  readonly credentialVault: 'builtin' | 'application';
  /** The process environment, to tell a value set by an `MAIL_*` variable apart. */
  readonly env?: Readonly<Record<string, string | undefined>>;
  /**
   * The configuration's layers as the application merged them (`AppConfig.layers()`): what its code declares and what
   * its configuration files and environment supply. Absent when the configuration cannot tell them apart, and every
   * value not set by an environment variable is then reported with an unknown source.
   */
  readonly layers?: {
    readonly defaults: Readonly<Record<string, unknown>>;
    readonly overrides: Readonly<Record<string, unknown>>;
  };
  /** How the settings can be changed at runtime; absent when they cannot. */
  readonly configuration?: MailSettingsConfiguration;
  /** The registered types a Provider can be added as. */
  readonly providerTypes?: readonly MailSettingsProviderType[];
  /** Whether the configuration store supplies a path below `mail`. */
  readonly isStored?: (path: string) => boolean;
  /** Whether a value saved for a path below `mail` would apply. */
  readonly isEditable?: (path: string) => boolean;
}

/**
 * The Mail settings overview, built field by field from the configuration and the account counts: nothing is spread
 * from the configuration or a Provider entry, so client secrets, passwords and the push webhook secret can never reach
 * the response, and no message, draft or submission table is read.
 */
export function buildMailSettingsOverview(
  input: MailSettingsOverviewInput,
): MailSettingsOverview {
  const { config, accountCounts } = input;
  const env = input.env ?? {};
  const overrides = mailSection(input.layers?.overrides);
  const declared = mailSection(input.layers?.defaults);
  // Decided by where the key is written, never by comparing values: `logRetentionDays: 90` in config.yml is configured
  // even though it equals the default.
  const source = (path: keyof MailConfig): MailSettingSource => {
    for (const [variable, mapping] of Object.entries(
      mailSectionEnvironmentMappings,
    ))
      if (mapping.path === path && env[variable]?.trim()) return 'environment';
    if (input.isStored?.(path)) return 'store';
    if (!input.layers) return 'unknown';
    if (overrides?.[path] !== undefined) return 'config';
    if (
      declared?.[path] !== undefined &&
      !isDeepStrictEqual(declared[path], DEFAULT_MAIL_CONFIG[path])
    )
      return 'code';
    return 'default';
  };
  const setting = <T>(
    path: keyof MailConfig,
    value: T,
  ): MailSettingValue<T> => ({
    value,
    source: source(path),
    ...(input.isEditable?.(path) ? { editable: true } : {}),
  });

  const isDeployed = (name: string): boolean =>
    settingValue(overrides?.providers, name) !== undefined;
  const countsOf = (name: string, type: string) =>
    accountCounts.filter(
      (count) => count.providerName === name && count.providerType === type,
    );
  const totalOf = (status: string) =>
    accountCounts
      .filter((count) => count.status === status)
      .reduce((sum, count) => sum + count.count, 0);

  return {
    ...(input.configuration ? { configuration: input.configuration } : {}),
    ...(input.providerTypes ? { providerTypes: input.providerTypes } : {}),
    providers: input.providers.map((provider) => {
      const counts = countsOf(provider.name, provider.type);
      const type = input.providerTypes?.find(
        (item) => item.type === provider.type,
      );
      return {
        name: provider.name,
        type: provider.type,
        ...(provider.title ? { title: provider.title } : {}),
        label: provider.label,
        ...(provider.connection ? { connection: provider.connection } : {}),
        capabilities: Object.fromEntries(
          Object.entries(provider.capabilities).filter(
            (entry): entry is [string, boolean] =>
              typeof entry[1] === 'boolean',
          ),
        ),
        source: provider.configured === false ? 'code' : 'config',
        accountCount: counts.reduce((sum, count) => sum + count.count, 0),
        // Only reauthorizationRequired: the count links to the accounts with that status, and a revoked account has its own.
        attentionCount: counts
          .filter((count) => count.status === 'reauthorizationRequired')
          .reduce((sum, count) => sum + count.count, 0),
        enabled: provider.enabled !== false,
        ...(provider.configured !== false && type ? { editable: true } : {}),
        ...(provider.configured !== false &&
        input.isStored?.(`providers.${provider.name}`) &&
        !isDeployed(provider.name)
          ? { deletable: true }
          : {}),
        settings: summarizeProviderSettings(
          provider.configured === false
            ? undefined
            : config.providers[provider.name],
          type?.fields,
        ),
      };
    }),
    accounts: {
      total: accountCounts.reduce((sum, count) => sum + count.count, 0),
      reauthorizationRequired: totalOf('reauthorizationRequired'),
      suspended: totalOf('suspended'),
      removing: totalOf('removing'),
    },
    runtime: {
      automaticSyncIntervalMinutes: setting(
        'automaticSyncIntervalMs',
        resolveMailAutomaticSyncIntervalFromMs(config.automaticSyncIntervalMs),
      ),
      syncBatchSize: setting('syncBatchSize', config.syncBatchSize),
      oauthCallbackUrl: setting(
        'oauthCallbackUrl',
        resolveMailOAuthCallbackUrl(
          config.oauthCallbackUrl,
          input.origin,
          input.publicBasePath,
        ),
      ),
      oauthReturnUrl: setting(
        'oauthReturnUrl',
        appUrl(
          config.oauthReturnUrl?.trim() || DEFAULT_MAIL_OAUTH_RETURN_PATH,
          input.publicBasePath,
        ),
      ),
      pushWebhookUrl: setting(
        'pushWebhookUrl',
        config.pushWebhookUrl?.trim() || null,
      ),
      pushWebhookSecretConfigured: setting(
        'pushWebhookSecret',
        Boolean(config.pushWebhookSecret?.trim()),
      ),
      jobs: setting('jobs', config.jobs ?? null),
      logRetentionDays: setting('logRetentionDays', config.logRetentionDays),
      credentialVault: {
        value: input.credentialVault,
        source: input.credentialVault === 'application' ? 'code' : 'default',
      },
    },
  };
}

/** Secrets a Provider type always uses, reported as unset when they are missing. */
const REQUIRED_SECRETS: Readonly<Record<string, readonly string[]>> = {
  gmail: ['clientSecret'],
  microsoft: ['clientSecret'],
};
/** Every configuration key treated as a secret, matching `mailConfig`'s `secret` paths. */
const SECRET_KEYS = ['clientSecret', 'password', 'apiKey', 'secret'] as const;

/**
 * The configuration of one Provider without its secrets. Each value is copied by name and only when it has the
 * expected type, so neither a secret nor an unexpected nested object can reach the response.
 */
export function summarizeProviderSettings(
  entry: Readonly<Record<string, unknown>> | undefined,
  fields: readonly MailProviderSettingField[] = [],
): MailProviderSettingsSummary {
  if (!entry) return { secrets: {} };
  const text = (key: string): string | undefined => {
    const value = entry[key];
    return typeof value === 'string' && value.trim() ? value : undefined;
  };
  const secrets: Record<string, boolean> = {};
  for (const key of REQUIRED_SECRETS[String(entry.type)] ?? [])
    secrets[key] = false;
  for (const key of SECRET_KEYS)
    if (entry[key] !== undefined || key in secrets)
      secrets[key] = Boolean(text(key));
  const values: Record<string, MailProviderSettingValue> = {};
  for (const field of fields) {
    const value = settingValue(entry, field.name);
    if (field.type === 'secret')
      secrets[field.name] = typeof value === 'string' && Boolean(value.trim());
    else if (value !== undefined && acceptsSetting(field, value))
      values[field.name] = value;
  }
  const quota = record(entry.quota);
  const quotaSummary = quota
    ? defined({
        projectId:
          typeof quota.projectId === 'string' ? quota.projectId : undefined,
        unitsPerUserPerMinute: number(quota.unitsPerUserPerMinute),
        unitsPerProjectPerMinute: number(quota.unitsPerProjectPerMinute),
      })
    : undefined;
  return {
    ...defined({
      imap: server(entry.imap),
      smtp: server(entry.smtp),
      sentCopyMode: text('sentCopyMode'),
      sentFolder: text('sentFolder'),
      clientId: text('clientId'),
      tenant: text('tenant'),
      pushTopicName: text('pushTopicName'),
      quota:
        quotaSummary && Object.keys(quotaSummary).length
          ? quotaSummary
          : undefined,
    }),
    ...(fields.length ? { values } : {}),
    secrets,
  };
}

function server(value: unknown): MailProviderServerSummary | undefined {
  const entry = record(value);
  if (!entry) return undefined;
  const summary = defined({
    host:
      typeof entry.host === 'string' && entry.host.trim()
        ? entry.host
        : undefined,
    port: number(entry.port),
    secure: typeof entry.secure === 'boolean' ? entry.secure : undefined,
    rejectUnauthorized:
      typeof entry.rejectUnauthorized === 'boolean'
        ? entry.rejectUnauthorized
        : undefined,
  });
  return Object.keys(summary).length ? summary : undefined;
}

function record(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : undefined;
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/** The object without its undefined values. */
function defined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined),
  ) as Partial<T>;
}

/** The `mail` section of one configuration layer, when it has one. */
function mailSection(
  layer: Readonly<Record<string, unknown>> | undefined,
): Readonly<Record<string, unknown>> | undefined {
  const section = layer?.mail;
  return typeof section === 'object' &&
    section !== null &&
    !Array.isArray(section)
    ? (section as Readonly<Record<string, unknown>>)
    : undefined;
}

/** An app-local path below the public base path; an absolute URL as it is. */
function appUrl(value: string, publicBasePath: string): string {
  const trimmed = value.trim() || '/';
  return /^[a-z][a-z\d+.-]*:/iu.test(trimmed)
    ? trimmed
    : joinBasePath(publicBasePath, trimmed);
}
