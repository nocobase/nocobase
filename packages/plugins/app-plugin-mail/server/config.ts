import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';
import { joinBasePath, normalizeBasePath } from '@nocobase/app-server/support';

import { MAIL_ACCOUNTS_PAGE_PATH } from '../shared/paths.js';
import {
  BUILT_IN_PROVIDER_TYPES,
  withoutBlankFields,
} from './provider-settings.js';

export interface MailProviderConfigEntry {
  readonly type: string;
  /** What people see; the entry's own name when absent. */
  readonly title?: string;
  readonly enabled?: boolean;
  readonly [key: string]: unknown;
  readonly quota?: {
    readonly projectId?: string;
    readonly unitsPerUserPerMinute?: number;
    readonly unitsPerProjectPerMinute?: number;
  };
}

/** A setting, or how to read it when it can change while the application runs. */
export type MailLiveValue<T> = T | (() => T);

export function currentMailValue<T extends string | number | undefined>(
  value: MailLiveValue<T> | undefined,
): T | undefined {
  return typeof value === 'function' ? value() : value;
}

/** The webhook secret is part of the address a Provider calls. */
export const MAIL_PUSH_SECRET_PATTERN: RegExp = /^[A-Za-z0-9_-]{32,128}$/;

export const DEFAULT_MAIL_SYNC_BATCH_SIZE = 100;
export const MAX_MAIL_SYNC_BATCH_SIZE = 200;
export const DEFAULT_GMAIL_QUOTA_UNITS_PER_USER_PER_MINUTE = 6_000;
export const DEFAULT_GMAIL_QUOTA_UNITS_PER_PROJECT_PER_MINUTE = 1_200_000;
export const DEFAULT_MAIL_OAUTH_CALLBACK_PATH = '/mail/oauth/callback';
/**
 * The plugin's own Mail accounts page in personal settings (route `mailAccounts`), which reads the `mailAuthorization`
 * result. An application that removes or replaces that page sets `mail.oauthReturnUrl` to its own.
 */
export const DEFAULT_MAIL_OAUTH_RETURN_PATH: string = MAIL_ACCOUNTS_PAGE_PATH;
/** How long finished sync runs and submissions are kept; `0` keeps them forever. */
export const DEFAULT_MAIL_LOG_RETENTION_DAYS = 90;
export const DEFAULT_MAIL_AUTOMATIC_SYNC_INTERVAL_MS = 300_000;
export const DEFAULT_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES = 5;
export const MIN_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES = 1;
/** The largest values the settings page saves: a week between synchronizations and ten years of logs. */
export const MAX_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES = 10_080;
export const MAX_MAIL_LOG_RETENTION_DAYS = 3650;

const MAIL_CALLBACK_URL_BASE = 'https://mail-callback.invalid';
const MAIL_LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost']);

export interface MailConfig {
  readonly oauthCallbackUrl?: string;
  readonly oauthReturnUrl?: string;
  readonly automaticSyncIntervalMs: number;
  readonly syncBatchSize: number;
  readonly pushWebhookUrl?: string;
  readonly pushWebhookSecret?: string;
  /**
   * The `jobs` configuration synchronization and scheduled send tasks run on. Omitted, they follow `jobs.default`, like
   * every other consumer of the jobs service.
   */
  readonly jobs?: string;
  /**
   * Days a finished sync run or submission is kept before maintenance deletes it; `0` keeps every record. Pending,
   * running and scheduled ones are never deleted.
   */
  readonly logRetentionDays: number;
  readonly providers: Readonly<Record<string, MailProviderConfigEntry>>;
}

export const DEFAULT_MAIL_CONFIG: MailConfig = Object.freeze({
  oauthCallbackUrl: DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
  oauthReturnUrl: DEFAULT_MAIL_OAUTH_RETURN_PATH,
  automaticSyncIntervalMs: DEFAULT_MAIL_AUTOMATIC_SYNC_INTERVAL_MS,
  syncBatchSize: DEFAULT_MAIL_SYNC_BATCH_SIZE,
  logRetentionDays: DEFAULT_MAIL_LOG_RETENTION_DAYS,
  providers: {},
});

/** The environment variable that sets each Mail setting, as `mailConfig` maps them. */
export const mailSectionEnvironmentMappings: Readonly<
  Record<string, EnvironmentMapping>
> = {
  MAIL_OAUTH_CALLBACK_URL: envString('oauthCallbackUrl'),
  MAIL_OAUTH_RETURN_URL: envString('oauthReturnUrl'),
  MAIL_AUTOMATIC_SYNC_INTERVAL_MS: envInteger('automaticSyncIntervalMs'),
  MAIL_SYNC_BATCH_SIZE: envInteger('syncBatchSize'),
  MAIL_PUSH_WEBHOOK_URL: envString('pushWebhookUrl', { required: false }),
  MAIL_PUSH_WEBHOOK_SECRET: envString('pushWebhookSecret', {
    required: false,
    secret: true,
  }),
  MAIL_JOBS: envString('jobs', { required: false }),
  MAIL_LOG_RETENTION_DAYS: envInteger('logRetentionDays'),
};

/** Fully prefixed mappings for legacy application-level providers; current apps compose mailConfig. */
export const mailEnvironmentMappings: Readonly<
  Record<string, EnvironmentMapping>
> = Object.fromEntries(
  Object.entries(mailSectionEnvironmentMappings).map(([variable, mapping]) => [
    variable,
    { ...mapping, path: `mail.${mapping.path}` },
  ]),
);

function validateStoredProvider(provider: MailProviderConfigEntry): void {
  const text = (value: unknown) => typeof value === 'string' && !!value.trim();
  for (const key of ['scopes', 'pushLabelIds']) {
    const list = provider[key];
    if (list !== undefined && (!Array.isArray(list) || !list.every(text)))
      throw new TypeError('Invalid list.');
  }
  for (const key of [
    'title',
    'tenant',
    'pushTopicName',
    'sentFolder',
    'trashFolder',
    'draftsFolder',
    'password',
  ]) {
    if (provider[key] !== undefined && !text(provider[key]))
      throw new TypeError('Invalid provider field.');
  }
  for (const key of [
    'authorizationEndpoint',
    'tokenEndpoint',
    'apiBaseUrl',
    'authorityBaseUrl',
    'graphBaseUrl',
  ]) {
    const value = provider[key];
    if (value === undefined) continue;
    if (typeof value !== 'string') throw new TypeError('Invalid URL.');
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      ![
        'accounts.google.com',
        'oauth2.googleapis.com',
        'gmail.googleapis.com',
        'www.googleapis.com',
        'login.microsoftonline.com',
        'graph.microsoft.com',
      ].includes(url.hostname)
    )
      throw new TypeError('Invalid provider URL.');
  }
  if (provider.type === 'imap-smtp') {
    for (const endpoint of [provider.imap, provider.smtp]) {
      if (
        !isRecord(endpoint) ||
        !text(endpoint.host) ||
        typeof endpoint.port !== 'number' ||
        !Number.isInteger(endpoint.port) ||
        endpoint.port < 1 ||
        endpoint.port > 65535 ||
        typeof endpoint.secure !== 'boolean' ||
        (endpoint.rejectUnauthorized !== undefined &&
          typeof endpoint.rejectUnauthorized !== 'boolean')
      )
        throw new TypeError('Invalid mail endpoint.');
    }
    if (
      provider.sentCopyMode !== undefined &&
      provider.sentCopyMode !== 'server' &&
      provider.sentCopyMode !== 'client'
    )
      throw new TypeError('Invalid sent copy mode.');
  } else if (!text(provider.clientId) || !text(provider.clientSecret)) {
    throw new TypeError('OAuth client credentials are required.');
  }
}

/** Application-owned default configuration factory for the Mail module. */
/** The name of an entry, which accounts refer to: an id nobody is shown. People see its `title`. */
export const MAIL_PROVIDER_NAME_PATTERN: RegExp = /^[A-Za-z][A-Za-z0-9_-]*$/;

export const mailConfig: AppConfigFactory<MailConfig> = defineAppConfig({
  defaults: DEFAULT_MAIL_CONFIG,
  env: mailSectionEnvironmentMappings,
  dynamicEntries: {
    'providers.*': { keyPattern: MAIL_PROVIDER_NAME_PATTERN.source },
  },
  variants: {
    'providers.*': {
      by: 'type',
      fields: {
        gmail: [
          'title',
          'enabled',
          'clientId',
          'clientSecret',
          'scopes',
          'pushTopicName',
          'pushLabelIds',
          'quota',
          'authorizationEndpoint',
          'tokenEndpoint',
          'apiBaseUrl',
        ],
        microsoft: [
          'title',
          'enabled',
          'clientId',
          'clientSecret',
          'tenant',
          'scopes',
          'authorityBaseUrl',
          'graphBaseUrl',
        ],
        'imap-smtp': [
          'title',
          'enabled',
          'imap',
          'smtp',
          'sentCopyMode',
          'sentFolder',
          'trashFolder',
          'draftsFolder',
          'password',
        ],
      },
    },
  },
  writable: [
    'automaticSyncIntervalMs',
    'syncBatchSize',
    'logRetentionDays',
    'oauthReturnUrl',
    'pushWebhookUrl',
    'pushWebhookSecret',
    ...[
      'type',
      'title',
      'enabled',
      'clientId',
      'clientSecret',
      'scopes',
      'pushTopicName',
      'pushLabelIds',
      'tenant',
      'authorizationEndpoint',
      'tokenEndpoint',
      'apiBaseUrl',
      'authorityBaseUrl',
      'graphBaseUrl',
      'quota.projectId',
      'quota.unitsPerUserPerMinute',
      'quota.unitsPerProjectPerMinute',
      'sentCopyMode',
      'sentFolder',
      'trashFolder',
      'draftsFolder',
      'password',
      ...['imap', 'smtp'].flatMap((protocol) =>
        ['host', 'port', 'secure', 'rejectUnauthorized'].map(
          (field) => protocol + '.' + field,
        ),
      ),
    ].map((field) => 'providers.*.' + field),
  ],
  secret: [
    'providers.*.clientSecret',
    'providers.*.password',
    'providers.*.apiKey',
    'providers.*.secret',
  ],
  // Providers and these settings are read on every use; the rest are read once, while the application starts.
  apply: {
    '*': 'restart',
    'providers.**': 'live',
    automaticSyncIntervalMs: 'live',
    syncBatchSize: 'live',
    logRetentionDays: 'live',
    oauthReturnUrl: 'live',
    pushWebhookUrl: 'live',
    pushWebhookSecret: 'live',
  },
  liveMode: 'read-on-use',
  validate(value, context) {
    for (const [name, provider] of Object.entries(value.providers ?? {})) {
      const path = 'providers.' + name;
      if (!context.isStored?.(path)) continue;
      try {
        resolveMailConfig({ providers: { [name]: provider } });
        // A registered type brings its own validator.
        if (BUILT_IN_PROVIDER_TYPES.has(provider.type))
          validateStoredProvider(withoutBlankFields(provider));
      } catch {
        context.error(
          path,
          'Supply valid credentials, provider settings and quota limits for the selected mail provider.',
        );
      }
    }
    // An empty text saved over a value from config.yml turns the setting off.
    for (const [path, accepts] of [
      ['oauthReturnUrl', isMailReturnUrl],
      ['pushWebhookUrl', isMailWebhookUrl],
      [
        'pushWebhookSecret',
        (text: string) => MAIL_PUSH_SECRET_PATTERN.test(text),
      ],
    ] as const) {
      const text = value[path];
      if (context.isStored?.(path) && text && !accepts(text))
        context.error(path, 'This value is not allowed.');
    }
    for (const [path, resolve] of [
      ['automaticSyncIntervalMs', resolveMailAutomaticSyncIntervalFromMs],
      ['syncBatchSize', resolveMailSyncBatchSize],
      ['logRetentionDays', resolveLogRetentionDays],
    ] as const) {
      try {
        if (typeof value[path] !== 'number') {
          context.error(path, 'must be a number.');
          continue;
        }
        resolve(value[path]);
      } catch (error) {
        context.error(
          path,
          error instanceof Error ? error.message : 'Invalid integer.',
        );
      }
    }
  },
});

/**
 * Resolves the Mail namespace at the plugin boundary.
 *
 * An application may register Mail before adding an application config factory.
 * In that case Mail remains usable with no configured providers and its built-in
 * defaults. Once the namespace exists, malformed values are rejected with a
 * path-specific error instead of becoming an unrelated startup exception.
 */
export function resolveMailConfig(value: unknown): MailConfig {
  if (value === undefined) return DEFAULT_MAIL_CONFIG;
  if (!isRecord(value)) {
    throw new TypeError('Mail configuration at "mail" must be an object.');
  }

  const configuredProviders = value.providers;
  if (configuredProviders !== undefined && !isRecord(configuredProviders)) {
    throw new TypeError(
      'Mail configuration at "mail.providers" must be an object.',
    );
  }
  const providers = Object.fromEntries(
    Object.entries(configuredProviders ?? DEFAULT_MAIL_CONFIG.providers).map(
      ([name, provider]) => [
        name,
        isRecord(provider) ? withoutBlankFields(provider) : provider,
      ],
    ),
  );
  for (const [name, provider] of Object.entries(providers)) {
    if (!isRecord(provider) || typeof provider.type !== 'string') {
      throw new TypeError(
        `Mail provider configuration at "mail.providers.${name}" must include a string "type".`,
      );
    }
    if (
      provider.enabled !== undefined &&
      typeof provider.enabled !== 'boolean'
    ) {
      throw new TypeError(
        `Mail provider configuration at "mail.providers.${name}.enabled" must be a boolean.`,
      );
    }
    if (provider.quota !== undefined) {
      if (provider.type !== 'gmail' || !isRecord(provider.quota)) {
        throw new TypeError(
          `Mail configuration at "mail.providers.${name}.quota" is only valid for Gmail and must be an object.`,
        );
      }
      if (
        provider.quota.projectId !== undefined &&
        (typeof provider.quota.projectId !== 'string' ||
          provider.quota.projectId.trim().length === 0)
      ) {
        throw new TypeError(
          `Mail configuration at "mail.providers.${name}.quota.projectId" must be a non-empty Google Cloud project ID.`,
        );
      }
      for (const key of [
        'unitsPerUserPerMinute',
        'unitsPerProjectPerMinute',
      ] as const) {
        const quota = provider.quota[key];
        if (
          quota !== undefined &&
          (typeof quota !== 'number' ||
            !Number.isSafeInteger(quota) ||
            quota <= 0)
        ) {
          throw new TypeError(
            `Mail configuration at "mail.providers.${name}.quota.${key}" must be a positive safe integer.`,
          );
        }
      }
    }
  }

  const configuredOAuthCallbackUrl = value.oauthCallbackUrl;
  if (
    configuredOAuthCallbackUrl !== undefined &&
    typeof configuredOAuthCallbackUrl !== 'string'
  ) {
    throw new TypeError(
      'Mail configuration at "mail.oauthCallbackUrl" must be a string.',
    );
  }
  const oauthCallbackUrl =
    configuredOAuthCallbackUrl ?? DEFAULT_MAIL_CONFIG.oauthCallbackUrl;

  const configuredOAuthReturnUrl = value.oauthReturnUrl;
  if (
    configuredOAuthReturnUrl !== undefined &&
    typeof configuredOAuthReturnUrl !== 'string'
  ) {
    throw new TypeError(
      'Mail configuration at "mail.oauthReturnUrl" must be a string.',
    );
  }
  const oauthReturnUrl =
    configuredOAuthReturnUrl ?? DEFAULT_MAIL_CONFIG.oauthReturnUrl;

  const pushWebhookUrl = value.pushWebhookUrl;
  if (pushWebhookUrl !== undefined && typeof pushWebhookUrl !== 'string') {
    throw new TypeError(
      'Mail configuration at "mail.pushWebhookUrl" must be a string.',
    );
  }

  const pushWebhookSecret = value.pushWebhookSecret;
  if (
    pushWebhookSecret !== undefined &&
    typeof pushWebhookSecret !== 'string'
  ) {
    throw new TypeError(
      'Mail configuration at "mail.pushWebhookSecret" must be a string.',
    );
  }

  const jobs = value.jobs;
  if (jobs !== undefined && (typeof jobs !== 'string' || jobs.length === 0)) {
    throw new TypeError(
      'Mail configuration at "mail.jobs" must be a non-empty string.',
    );
  }

  const configuredAutomaticSyncIntervalMs = value.automaticSyncIntervalMs;
  if (
    configuredAutomaticSyncIntervalMs !== undefined &&
    typeof configuredAutomaticSyncIntervalMs !== 'number'
  ) {
    throw new TypeError(
      'Mail configuration at "mail.automaticSyncIntervalMs" must be a number.',
    );
  }
  const automaticSyncIntervalMs =
    configuredAutomaticSyncIntervalMs ??
    DEFAULT_MAIL_CONFIG.automaticSyncIntervalMs;
  resolveMailAutomaticSyncIntervalFromMs(automaticSyncIntervalMs);

  const configuredSyncBatchSize = value.syncBatchSize;
  if (
    configuredSyncBatchSize !== undefined &&
    typeof configuredSyncBatchSize !== 'number'
  ) {
    throw new TypeError(
      'Mail configuration at "mail.syncBatchSize" must be a number.',
    );
  }
  const syncBatchSize =
    configuredSyncBatchSize ?? DEFAULT_MAIL_CONFIG.syncBatchSize;
  resolveMailSyncBatchSize(syncBatchSize);

  const logRetentionDays = resolveLogRetentionDays(value.logRetentionDays);

  return {
    oauthCallbackUrl,
    oauthReturnUrl,
    automaticSyncIntervalMs,
    syncBatchSize,
    logRetentionDays,
    ...(pushWebhookUrl === undefined ? {} : { pushWebhookUrl }),
    ...(pushWebhookSecret === undefined ? {} : { pushWebhookSecret }),
    ...(jobs === undefined ? {} : { jobs }),
    providers: providers as MailConfig['providers'],
  };
}

/** A path of the application or an absolute http(s) address. */
export function isMailReturnUrl(value: string): boolean {
  if (!/^(?:\/(?!\/)|https?:\/\/)/iu.test(value)) return false;
  try {
    resolveMailOAuthReturnUrl(value, MAIL_CALLBACK_URL_BASE, '', 'success');
    return true;
  } catch {
    return false;
  }
}

/** Google and Microsoft call HTTPS addresses only. */
export function isMailWebhookUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function resolveMailOAuthOrigin(
  configuredOrigin: string | undefined,
  requestOrigin: string,
): string {
  const configured = configuredOrigin?.trim();
  if (!configured) return requestOrigin;

  try {
    const configuredUrl = new URL(configured);
    const requestUrl = new URL(requestOrigin);
    if (
      configuredUrl.protocol === requestUrl.protocol &&
      configuredUrl.port === requestUrl.port &&
      isMailLoopbackHost(configuredUrl.hostname) &&
      isMailLoopbackHost(requestUrl.hostname)
    ) {
      return requestUrl.origin;
    }
  } catch {
    // Keep the configured origin. Its validation belongs to the app config.
  }

  return configured;
}

export function resolveMailOAuthCallbackUrl(
  configuredUrl: string | undefined,
  origin: string,
  publicBasePath: string,
): string {
  const value = configuredUrl?.trim() || DEFAULT_MAIL_OAUTH_CALLBACK_PATH;
  const absolute = parseAbsoluteMailUrl(value);
  if (absolute) {
    resolveMailOAuthCallbackPath(value, publicBasePath);
    return absolute.toString();
  }

  const relative = parseRelativeMailUrl(value);
  const resolved = new URL(
    joinBasePath(publicBasePath, relative.pathname),
    origin,
  );
  resolved.search = relative.search;
  return resolved.toString();
}

export function resolveMailOAuthCallbackPath(
  configuredUrl: string | undefined,
  publicBasePath: string,
): string {
  const value = configuredUrl?.trim() || DEFAULT_MAIL_OAUTH_CALLBACK_PATH;
  const absolute = parseAbsoluteMailUrl(value);
  if (!absolute) {
    return normalizeBasePath(parseRelativeMailUrl(value).pathname) || '/';
  }

  const pathname = normalizeBasePath(absolute.pathname) || '/';
  const basePath = normalizeBasePath(publicBasePath);
  if (
    basePath &&
    pathname !== basePath &&
    !pathname.startsWith(`${basePath}/`)
  ) {
    throw new TypeError(
      `Mail OAuth callback URL must include application public base path "${basePath}".`,
    );
  }
  return (
    normalizeBasePath(basePath ? pathname.slice(basePath.length) : pathname) ||
    '/'
  );
}

export function resolveMailOAuthReturnUrl(
  configuredUrl: string | undefined,
  origin: string,
  publicBasePath: string,
  result: 'success' | 'failure',
  /** The connected account, so the page continues with that account's folder selection. */
  accountId?: string,
): string {
  const value = configuredUrl?.trim() || DEFAULT_MAIL_OAUTH_RETURN_PATH;
  const absolute = parseAbsoluteMailUrl(value, 'Mail OAuth return URL');
  const relative = absolute
    ? undefined
    : parseRelativeMailUrl(value, 'Mail OAuth return URL');
  const resolved =
    absolute ??
    new URL(joinBasePath(publicBasePath, relative!.pathname), origin);
  if (relative) resolved.search = relative.search;
  resolved.searchParams.set('mailAuthorization', result);
  if (accountId) resolved.searchParams.set('mailAccountId', accountId);
  return absolute
    ? resolved.toString()
    : `${resolved.pathname}${resolved.search}`;
}

function parseAbsoluteMailUrl(
  value: string,
  label = 'Mail OAuth callback URL',
): URL | undefined {
  if (!/^[a-z][a-z\d+.-]*:/iu.test(value)) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TypeError(`${label} must use the http or https protocol.`);
  }
  assertNoMailUrlFragment(url, label);
  return url;
}

function parseRelativeMailUrl(
  value: string,
  label = 'Mail OAuth callback URL',
): URL {
  const url = new URL(value, MAIL_CALLBACK_URL_BASE);
  if (url.origin !== MAIL_CALLBACK_URL_BASE) {
    throw new TypeError(
      `${label} must be an app-local path or an absolute http(s) URL.`,
    );
  }
  assertNoMailUrlFragment(url, label);
  return url;
}

function assertNoMailUrlFragment(url: URL, label: string): void {
  if (url.hash) {
    throw new TypeError(`${label} must not contain a URL fragment.`);
  }
}

function isMailLoopbackHost(hostname: string): boolean {
  return MAIL_LOOPBACK_HOSTS.has(
    hostname.replace(/^\[|\]$/g, '').toLowerCase(),
  );
}

function resolveLogRetentionDays(configuredLogRetentionDays: unknown): number {
  if (
    configuredLogRetentionDays !== undefined &&
    (typeof configuredLogRetentionDays !== 'number' ||
      !Number.isSafeInteger(configuredLogRetentionDays) ||
      configuredLogRetentionDays < 0)
  ) {
    throw new TypeError(
      'Mail configuration at "mail.logRetentionDays" must be a non-negative integer.',
    );
  }
  return configuredLogRetentionDays ?? DEFAULT_MAIL_CONFIG.logRetentionDays;
}

export function resolveMailSyncBatchSize(value?: number): number {
  const resolved = value ?? DEFAULT_MAIL_SYNC_BATCH_SIZE;
  if (
    !Number.isSafeInteger(resolved) ||
    resolved < 1 ||
    resolved > MAX_MAIL_SYNC_BATCH_SIZE
  ) {
    throw new TypeError(
      `Mail syncBatchSize must be an integer from 1 through ${MAX_MAIL_SYNC_BATCH_SIZE}.`,
    );
  }
  return resolved;
}

export function resolveMailAutomaticSyncIntervalMinutes(
  value?: number,
): number {
  const resolved = value ?? DEFAULT_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES;
  if (
    !Number.isSafeInteger(resolved) ||
    resolved < MIN_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES
  ) {
    throw new TypeError(
      `Mail automatic sync interval must be a safe integer of at least ${MIN_MAIL_AUTOMATIC_SYNC_INTERVAL_MINUTES} minute.`,
    );
  }
  return resolved;
}

export function resolveMailAutomaticSyncIntervalFromMs(value?: number): number {
  const resolved = value ?? DEFAULT_MAIL_AUTOMATIC_SYNC_INTERVAL_MS;
  if (!Number.isSafeInteger(resolved) || resolved < 60_000) {
    throw new TypeError(
      'Mail automaticSyncIntervalMs must be a safe integer of at least 60000 milliseconds.',
    );
  }
  return resolveMailAutomaticSyncIntervalMinutes(Math.ceil(resolved / 60_000));
}
