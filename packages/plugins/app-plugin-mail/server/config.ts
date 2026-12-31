import {
  defineAppConfig,
  envBoolean,
  envInteger,
  envString,
  envStrings,
  type AppConfigFactory,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';
import { joinBasePath, normalizeBasePath } from '@nocobase/app-server/support';

import { MAIL_ACCOUNTS_PAGE_PATH } from '../shared/paths.js';
import { BUILT_IN_PROVIDER_TYPES } from './provider-settings.js';
import {
  isAllowedLiteralHost,
  isAllowedPrivateHostEntry,
} from './adapters/imap-smtp/destination.js';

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
 * The plugin's own Mail settings page in the Mail workspace (route `mailAccounts`), which reads the `mailAuthorization`
 * result. A deployment that still returns to a former address, `/mail/accounts` or `/me/mail`, keeps working: it
 * redirects here with its query. An application that removes or replaces that page sets `mail.oauthReturnUrl` to its own.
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
  /** `false` turns push off while its address and secret stay configured. */
  readonly pushEnabled?: boolean;
  readonly pushWebhookUrl?: string;
  readonly pushWebhookSecret?: string;
  /**
   * The audience of the OIDC token Gmail's Pub/Sub push subscription sends. Set, Gmail push requests must carry a
   * valid Google-signed token for it and may call the webhook address without the secret.
   */
  readonly gmailPushAudience?: string;
  /** The service account the Pub/Sub push subscription signs its tokens as; checked when set. */
  readonly gmailPushServiceAccount?: string;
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
  /** How IMAP and SMTP connections may leave the server. Set by the deployment only, never at runtime. */
  readonly imapSmtp?: MailImapSmtpConfig;
  readonly providers: Readonly<Record<string, MailProviderConfigEntry>>;
}

export interface MailImapSmtpConfig {
  /** Let a server without implicit TLS continue in plaintext when it offers no STARTTLS. Off by default. */
  readonly allowPlaintext?: boolean;
  /**
   * Host names, IP addresses and CIDR ranges a server may have although they are loopback, private or link-local,
   * such as an internal relay. Every other such address is refused.
   */
  readonly allowedPrivateHosts?: readonly string[];
}

export const DEFAULT_MAIL_CONFIG: MailConfig = Object.freeze({
  oauthCallbackUrl: DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
  oauthReturnUrl: DEFAULT_MAIL_OAUTH_RETURN_PATH,
  automaticSyncIntervalMs: DEFAULT_MAIL_AUTOMATIC_SYNC_INTERVAL_MS,
  syncBatchSize: DEFAULT_MAIL_SYNC_BATCH_SIZE,
  pushEnabled: true,
  logRetentionDays: DEFAULT_MAIL_LOG_RETENTION_DAYS,
  providers: {},
});

/** The webhook's address and secret while push is on, which takes both; `undefined` while it is off. */
export function activeMailPush({
  pushEnabled,
  pushWebhookUrl,
  pushWebhookSecret,
}: Pick<MailConfig, 'pushEnabled' | 'pushWebhookUrl' | 'pushWebhookSecret'>):
  { readonly url: string; readonly secret: string } | undefined {
  return pushEnabled !== false && pushWebhookUrl && pushWebhookSecret
    ? { url: pushWebhookUrl, secret: pushWebhookSecret }
    : undefined;
}

/**
 * The audience and service account a Gmail push token must carry, once the deployment configures both; without
 * either, Gmail push requests prove themselves with the webhook secret like every other Provider's.
 */
export function gmailPushTokenExpectation({
  gmailPushAudience,
  gmailPushServiceAccount,
}: Pick<MailConfig, 'gmailPushAudience' | 'gmailPushServiceAccount'>):
  | { readonly audience: string; readonly serviceAccountEmail: string }
  | undefined {
  const audience = gmailPushAudience?.trim();
  const serviceAccountEmail = gmailPushServiceAccount?.trim();
  return audience && serviceAccountEmail
    ? { audience, serviceAccountEmail }
    : undefined;
}

/** The environment variable that sets each Mail setting, as `mailConfig` maps them. */
export const mailSectionEnvironmentMappings: Readonly<
  Record<string, EnvironmentMapping>
> = {
  MAIL_OAUTH_CALLBACK_URL: envString('oauthCallbackUrl'),
  MAIL_OAUTH_RETURN_URL: envString('oauthReturnUrl'),
  MAIL_AUTOMATIC_SYNC_INTERVAL_MS: envInteger('automaticSyncIntervalMs'),
  MAIL_SYNC_BATCH_SIZE: envInteger('syncBatchSize'),
  MAIL_PUSH_ENABLED: envBoolean('pushEnabled'),
  MAIL_PUSH_WEBHOOK_URL: envString('pushWebhookUrl', { required: false }),
  MAIL_PUSH_WEBHOOK_SECRET: envString('pushWebhookSecret', {
    required: false,
    secret: true,
  }),
  MAIL_GMAIL_PUSH_AUDIENCE: envString('gmailPushAudience', { required: false }),
  MAIL_GMAIL_PUSH_SERVICE_ACCOUNT: envString('gmailPushServiceAccount', {
    required: false,
  }),
  MAIL_JOBS: envString('jobs', { required: false }),
  MAIL_LOG_RETENTION_DAYS: envInteger('logRetentionDays'),
  MAIL_IMAP_SMTP_ALLOW_PLAINTEXT: envBoolean('imapSmtp.allowPlaintext', {
    required: false,
  }),
  MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS: envStrings(
    'imapSmtp.allowedPrivateHosts',
    ',',
    { required: false },
  ),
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

/** One thing wrong with a Provider: the field below its entry, absent for the entry itself, and why, never the value. */
interface MailProviderProblem {
  readonly field?: string;
  readonly message: string;
  /** Only holds for a saved value: one the deployment wrote was accepted before these rules existed. */
  readonly savedOnly?: boolean;
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim();

/** What no Provider may be configured with, whichever source it comes from. */
function providerProblems(provider: unknown): readonly MailProviderProblem[] {
  if (!isRecord(provider) || typeof provider.type !== 'string')
    return [{ message: 'must include a string "type".' }];
  const problems: MailProviderProblem[] = [];
  if (provider.enabled !== undefined && typeof provider.enabled !== 'boolean')
    problems.push({ field: 'enabled', message: 'must be a boolean.' });
  const { quota } = provider;
  if (quota === undefined) return problems;
  if (provider.type !== 'gmail' || !isRecord(quota)) {
    problems.push({
      field: 'quota',
      message: 'is only valid for Gmail and must be an object.',
    });
    return problems;
  }
  if (quota.projectId !== undefined && !isText(quota.projectId))
    problems.push({
      field: 'quota.projectId',
      message: 'must be a non-empty Google Cloud project ID.',
    });
  for (const key of [
    'unitsPerUserPerMinute',
    'unitsPerProjectPerMinute',
  ] as const) {
    const units = quota[key];
    if (
      units !== undefined &&
      (typeof units !== 'number' || !Number.isSafeInteger(units) || units <= 0)
    )
      problems.push({
        field: `quota.${key}`,
        message: 'must be a positive safe integer.',
      });
  }
  return problems;
}

const PROVIDER_API_HOSTS = new Set([
  'accounts.google.com',
  'oauth2.googleapis.com',
  'gmail.googleapis.com',
  'www.googleapis.com',
  'login.microsoftonline.com',
  'graph.microsoft.com',
]);

function isProviderApiUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    !url.port &&
    !url.search &&
    !url.hash &&
    PROVIDER_API_HOSTS.has(url.hostname)
  );
}

/** What a Provider of a built-in type cannot be saved with at runtime, one problem per field. */
function storedProviderProblems(
  provider: MailProviderConfigEntry,
  allowedPrivateHosts?: readonly string[],
): readonly MailProviderProblem[] {
  const problems: MailProviderProblem[] = [];
  const check = (field: string, valid: boolean, message: string) => {
    if (!valid) problems.push({ field, message });
  };
  const checkSaved = (field: string, valid: boolean, message: string) => {
    if (!valid) problems.push({ field, message, savedOnly: true });
  };
  for (const key of ['scopes', 'pushLabelIds']) {
    const list = provider[key];
    checkSaved(
      key,
      list === undefined || (Array.isArray(list) && list.every(isText)),
      'must be a list of non-empty texts.',
    );
  }
  for (const key of [
    'title',
    'tenant',
    'pushTopicName',
    'sentFolder',
    'trashFolder',
    'draftsFolder',
    'password',
  ])
    checkSaved(
      key,
      provider[key] === undefined || isText(provider[key]),
      'must be a non-empty text.',
    );
  for (const key of [
    'authorizationEndpoint',
    'tokenEndpoint',
    'apiBaseUrl',
    'authorityBaseUrl',
    'graphBaseUrl',
  ])
    checkSaved(
      key,
      provider[key] === undefined || isProviderApiUrl(provider[key]),
      'must be an HTTPS address of the Google or Microsoft API.',
    );
  if (provider.type !== 'imap-smtp') {
    for (const key of ['clientId', 'clientSecret'])
      check(key, isText(provider[key]), 'is required.');
    return problems;
  }
  for (const protocol of ['imap', 'smtp']) {
    const server = provider[protocol];
    if (!isRecord(server)) {
      check(protocol, false, 'is required.');
      continue;
    }
    const { host, port, secure, rejectUnauthorized } = server;
    check(`${protocol}.host`, isText(host), 'is required.');
    // Connecting checks every resolved address; this only refuses an obvious literal early.
    checkSaved(
      `${protocol}.host`,
      !isText(host) || isAllowedLiteralHost(host, allowedPrivateHosts),
      'must not be a loopback, private or link-local address unless the deployment allows it.',
    );
    check(
      `${protocol}.port`,
      typeof port === 'number' &&
        Number.isInteger(port) &&
        port >= 1 &&
        port <= 65_535,
      'must be a whole number from 1 to 65535.',
    );
    check(
      `${protocol}.secure`,
      typeof secure === 'boolean',
      'must be a boolean.',
    );
    check(
      `${protocol}.rejectUnauthorized`,
      rejectUnauthorized === undefined ||
        typeof rejectUnauthorized === 'boolean',
      'must be a boolean.',
    );
  }
  check(
    'sentCopyMode',
    provider.sentCopyMode === undefined ||
      provider.sentCopyMode === 'server' ||
      provider.sentCopyMode === 'client',
    'must be "server" or "client".',
  );
  return problems;
}

/** The name of an entry, which accounts refer to: an id nobody is shown. People see its `title`. */
export const MAIL_PROVIDER_NAME_PATTERN: RegExp = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** Application-owned default configuration factory for the Mail module. */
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
  // Settings without a default, whose type nothing else tells, plus provider field metadata.
  fields: {
    pushWebhookUrl: { type: 'string' },
    pushWebhookSecret: { type: 'string' },
    'imapSmtp.allowPlaintext': { type: 'boolean' },
    'imapSmtp.allowedPrivateHosts': { type: 'array' },
    gmailPushAudience: { type: 'string' },
    gmailPushServiceAccount: { type: 'string' },
    jobs: { references: 'jobs.backends' },
    'providers.*.enabled': { type: 'boolean', default: true },
    'providers.*.clientId': { required: true },
    'providers.*.clientSecret': { required: true },
    'providers.*.scopes': { type: 'array', advanced: true },
    'providers.*.tenant': { default: 'common' },
    'providers.*.pushTopicName': { advanced: true },
    'providers.*.pushLabelIds': { type: 'array', advanced: true },
    'providers.*.quota.projectId': { advanced: true },
    'providers.*.quota.unitsPerUserPerMinute': {
      type: 'number',
      advanced: true,
    },
    'providers.*.quota.unitsPerProjectPerMinute': {
      type: 'number',
      advanced: true,
    },
    'providers.*.authorizationEndpoint': { advanced: true },
    'providers.*.tokenEndpoint': { advanced: true },
    'providers.*.apiBaseUrl': { advanced: true },
    'providers.*.authorityBaseUrl': { advanced: true },
    'providers.*.graphBaseUrl': { advanced: true },
    'providers.*.imap.host': { required: true },
    'providers.*.imap.port': {
      type: 'number',
      required: true,
      default: 993,
    },
    'providers.*.imap.secure': {
      type: 'boolean',
      required: true,
      default: true,
    },
    'providers.*.imap.rejectUnauthorized': {
      type: 'boolean',
      default: true,
      advanced: true,
    },
    'providers.*.smtp.host': { required: true },
    'providers.*.smtp.port': {
      type: 'number',
      required: true,
      default: 465,
    },
    'providers.*.smtp.secure': {
      type: 'boolean',
      required: true,
      default: true,
    },
    'providers.*.smtp.rejectUnauthorized': {
      type: 'boolean',
      default: true,
      advanced: true,
    },
    'providers.*.sentCopyMode': {
      enum: ['server', 'client'],
      advanced: true,
    },
    'providers.*.sentFolder': { advanced: true },
    'providers.*.trashFolder': { advanced: true },
    'providers.*.draftsFolder': { advanced: true },
    'providers.*.password': { advanced: true },
  },
  writable: [
    'automaticSyncIntervalMs',
    'syncBatchSize',
    'logRetentionDays',
    'oauthReturnUrl',
    'pushEnabled',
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
    pushEnabled: 'live',
    pushWebhookUrl: 'live',
    pushWebhookSecret: 'live',
  },
  liveMode: 'read-on-use',
  validate(value, context) {
    for (const [name, provider] of Object.entries(value.providers ?? {})) {
      const path = 'providers.' + name;
      if (!context.isStored?.(path)) continue;
      for (const { field, message, savedOnly } of [
        ...providerProblems(provider),
        ...(BUILT_IN_PROVIDER_TYPES.has(provider?.type)
          ? storedProviderProblems(
              provider,
              imapSmtpProblem(value.imapSmtp)
                ? undefined
                : value.imapSmtp?.allowedPrivateHosts,
            )
          : []),
      ])
        if (!savedOnly || context.isStored(`${path}.${field}`))
          context.error(field ? `${path}.${field}` : path, message);
    }
    if (
      value.pushEnabled !== undefined &&
      typeof value.pushEnabled !== 'boolean'
    )
      context.error('pushEnabled', 'must be a boolean.');
    const imapSmtp = imapSmtpProblem(value.imapSmtp);
    if (imapSmtp)
      context.error(
        imapSmtp.field ? `imapSmtp.${imapSmtp.field}` : 'imapSmtp',
        imapSmtp.message,
      );
    for (const [path, accepts, expected] of [
      [
        'oauthReturnUrl',
        isMailReturnUrl,
        'must be a path of the application or an http(s) address.',
      ],
      ['pushWebhookUrl', isMailWebhookUrl, 'must be an HTTPS address.'],
      [
        'pushWebhookSecret',
        (text: string) => MAIL_PUSH_SECRET_PATTERN.test(text),
        'must be 32 to 128 letters, digits, _ or -.',
      ],
    ] as const) {
      const text: unknown = value[path];
      if (text === undefined) continue;
      if (typeof text !== 'string') context.error(path, 'must be a string.');
      // A deployment's own value is used as it was written before these rules existed.
      else if (context.isStored?.(path) && !accepts(text))
        context.error(path, expected);
    }
    // Microsoft sends the deployment's secret to this address, so one saved at runtime stays on the application.
    if (
      typeof value.pushWebhookUrl === 'string' &&
      context.isStored?.('pushWebhookUrl') &&
      !isOnPublicOrigin(value.pushWebhookUrl, context.get?.('app.publicOrigin'))
    )
      context.error(
        'pushWebhookUrl',
        "must be on the application's public origin (app.publicOrigin).",
      );
    for (const path of [
      'gmailPushAudience',
      'gmailPushServiceAccount',
    ] as const)
      if (value[path] !== undefined && !isText(value[path]))
        context.error(path, 'must be a non-empty text.');
    // Either alone would verify too little: any service account's token, or tokens for any audience.
    if (
      isText(value.gmailPushAudience) !== isText(value.gmailPushServiceAccount)
    )
      context.error(
        isText(value.gmailPushAudience)
          ? 'gmailPushServiceAccount'
          : 'gmailPushAudience',
        'must be set together with mail.gmailPushAudience and mail.gmailPushServiceAccount.',
      );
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
  const providers = configuredProviders ?? DEFAULT_MAIL_CONFIG.providers;
  for (const [name, provider] of Object.entries(providers)) {
    const [problem] = providerProblems(provider);
    if (problem)
      throw new TypeError(
        `Mail provider configuration at "mail.providers.${name}${problem.field ? `.${problem.field}` : ''}" ${problem.message}`,
      );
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

  const pushEnabled = value.pushEnabled ?? DEFAULT_MAIL_CONFIG.pushEnabled;
  if (typeof pushEnabled !== 'boolean') {
    throw new TypeError(
      'Mail configuration at "mail.pushEnabled" must be a boolean.',
    );
  }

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

  for (const path of ['gmailPushAudience', 'gmailPushServiceAccount']) {
    if (value[path] !== undefined && typeof value[path] !== 'string') {
      throw new TypeError(
        `Mail configuration at "mail.${path}" must be a string.`,
      );
    }
  }
  const gmailPushAudience = (
    value.gmailPushAudience as string | undefined
  )?.trim();
  const gmailPushServiceAccount = (
    value.gmailPushServiceAccount as string | undefined
  )?.trim();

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

  const imapSmtpIssue = imapSmtpProblem(value.imapSmtp);
  if (imapSmtpIssue)
    throw new TypeError(
      `Mail configuration at "mail.imapSmtp${imapSmtpIssue.field ? `.${imapSmtpIssue.field}` : ''}" ${imapSmtpIssue.message}`,
    );
  const imapSmtp = value.imapSmtp as MailImapSmtpConfig | undefined;

  return {
    oauthCallbackUrl,
    oauthReturnUrl,
    automaticSyncIntervalMs,
    syncBatchSize,
    logRetentionDays,
    pushEnabled,
    ...(pushWebhookUrl === undefined ? {} : { pushWebhookUrl }),
    ...(pushWebhookSecret === undefined ? {} : { pushWebhookSecret }),
    ...(gmailPushAudience ? { gmailPushAudience } : {}),
    ...(gmailPushServiceAccount ? { gmailPushServiceAccount } : {}),
    ...(jobs === undefined ? {} : { jobs }),
    ...(imapSmtp === undefined ? {} : { imapSmtp }),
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

/** Whether `value` is an address on the application's public origin; never without one configured. */
function isOnPublicOrigin(value: string, publicOrigin: unknown): boolean {
  if (typeof publicOrigin !== 'string' || !publicOrigin.trim()) return false;
  try {
    return new URL(value).origin === new URL(publicOrigin.trim()).origin;
  } catch {
    return false;
  }
}

/** What is wrong with the deployment's `imapSmtp` settings, if anything. */
function imapSmtpProblem(value: unknown): MailProviderProblem | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) return { message: 'must be an object.' };
  if (
    value.allowPlaintext !== undefined &&
    typeof value.allowPlaintext !== 'boolean'
  )
    return { field: 'allowPlaintext', message: 'must be a boolean.' };
  const hosts = value.allowedPrivateHosts;
  if (
    hosts !== undefined &&
    !(
      Array.isArray(hosts) &&
      hosts.every(
        (entry) =>
          typeof entry === 'string' && isAllowedPrivateHostEntry(entry),
      )
    )
  )
    return {
      field: 'allowedPrivateHosts',
      message: 'must be a list of host names, IP addresses or CIDR ranges.',
    };
  return undefined;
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
