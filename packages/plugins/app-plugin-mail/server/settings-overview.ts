import {
  matchesConfigPath,
  type AppConfigItem,
  type ConfigNamedEntryGroup,
} from '@nocobase/app-server/config';
import { joinBasePath } from '@nocobase/app-server/support';
import { isDeepStrictEqual } from 'node:util';

import {
  DEFAULT_MAIL_CONFIG,
  DEFAULT_MAIL_OAUTH_RETURN_PATH,
  resolveMailAutomaticSyncIntervalFromMs,
  resolveMailOAuthCallbackUrl,
  type MailConfig,
} from './config.js';
import { type MailProviderAccountCount } from './contracts/persistence.js';
import { BUILT_IN_PROVIDER_TYPES } from './provider-settings.js';
import {
  type MailProviderServerSummary,
  type MailProviderSettingsSummary,
  type MailProviderView,
  type MailSettingsConfiguration,
  type MailSettingsProviderType,
  type MailSettingsProviderView,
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
  /**
   * Every configuration leaf as the configuration itself reports it (`AppConfig.items()`): where its value comes from
   * and whether a saved one would apply. Absent when the configuration cannot tell, and every source is then unknown.
   */
  readonly items?: readonly AppConfigItem[];
  /** What `mail.providers` takes, by Provider type (`AppConfig.namedEntries()`). */
  readonly providerGroup?: ConfigNamedEntryGroup;
  /** The paths `config.locked` keeps from being changed at runtime. */
  readonly locked?: readonly string[];
  /** How the settings can be changed at runtime; absent when they cannot. */
  readonly configuration?: MailSettingsConfiguration;
  /** The types a Provider can be added as; empty while the deployment locks adding one. */
  readonly providerTypes?: readonly MailSettingsProviderType[];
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
  const items = new Map(input.items?.map((item) => [item.path, item]));
  const setting = <T>(
    path: keyof MailConfig,
    value: T,
  ): MailSettingValue<T> => {
    const item = items.get(`mail.${path}`);
    return {
      value,
      source: !input.items
        ? 'unknown'
        : // A value the code gives is only the default while it is Mail's own.
          !item || item.source === 'defaults'
          ? isDeepStrictEqual(config[path], DEFAULT_MAIL_CONFIG[path])
            ? 'default'
            : 'code'
          : ITEM_SOURCES[item.source],
      ...(item?.source === 'env' && item.variable
        ? { variable: item.variable }
        : {}),
      ...(item?.editable ? { editable: true } : {}),
    };
  };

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
        ...(provider.configured === false
          ? {}
          : providerChanges(provider, input)),
        settings: summarizeProviderSettings(
          provider.configured === false
            ? undefined
            : config.providers[provider.name],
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
      pushEnabled: setting('pushEnabled', config.pushEnabled !== false),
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

const ITEM_SOURCES: Readonly<
  Record<Exclude<AppConfigItem['source'], 'defaults'>, MailSettingSource>
> = {
  env: 'environment',
  store: 'store',
  deployment: 'config',
  runtime: 'code',
};

/** The leaves of one `mail.providers` entry. */
export function mailProviderItems(
  items: readonly AppConfigItem[],
  name: string,
): readonly AppConfigItem[] {
  const entry = `mail.providers.${name}`;
  return items.filter(({ path }) => path.startsWith(`${entry}.`));
}

/** Whether a Provider exists only in the configuration store, so that removing what is saved removes all of it. */
export function isRuntimeProvider(items: readonly AppConfigItem[]): boolean {
  return (
    items.length > 0 &&
    items.every(
      (item) => item.source === 'store' && item.baseValue === undefined,
    )
  );
}

/**
 * What may be changed about a Provider. The deployment can lock all of it or only some fields, including ones it does
 * not set, which have no item of their own.
 */
function providerChanges(
  { name, type }: MailProviderView,
  {
    items = [],
    providerGroup,
    locked = [],
    configuration,
  }: MailSettingsOverviewInput,
): Pick<MailSettingsProviderView, 'editable' | 'deletable' | 'readonlyFields'> {
  if (!configuration?.storeEnabled) return {};
  const own = mailProviderItems(items, name);
  const entry = `mail.providers.${name}`;
  const byPath = new Map(own.map((item) => [item.path, item]));
  const isLocked = (path: string) =>
    locked.some(
      (pattern) =>
        matchesConfigPath(pattern, path) ||
        matchesConfigPath(`${pattern}.**`, path),
    );
  const fields = BUILT_IN_PROVIDER_TYPES.has(type)
    ? (providerGroup?.variants[type]?.fields ?? []).map(({ path }) => path)
    : [];
  const readonlyFields = fields.filter((field) => {
    const path = `${entry}.${field}`;
    const item = byPath.get(path);
    return item ? !item.editable : isLocked(path);
  });
  return {
    ...(readonlyFields.length < fields.length
      ? { editable: true, ...(readonlyFields.length ? { readonlyFields } : {}) }
      : {}),
    ...(isRuntimeProvider(own) && !own.some(({ path }) => isLocked(path))
      ? { deletable: true }
      : {}),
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
  const quota = record(entry.quota);
  const quotaSummary = quota
    ? defined({
        projectId:
          typeof quota.projectId === 'string' && quota.projectId.trim()
            ? quota.projectId
            : undefined,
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

/** An app-local path below the public base path; an absolute URL as it is. */
function appUrl(value: string, publicBasePath: string): string {
  const trimmed = value.trim() || '/';
  return /^[a-z][a-z\d+.-]*:/iu.test(trimmed)
    ? trimmed
    : joinBasePath(publicBasePath, trimmed);
}
