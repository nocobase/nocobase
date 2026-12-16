import { type MailSettingsOverview } from '../../mail-client.js';

export type MailSettingsProvider = MailSettingsOverview['providers'][number];

/** The built-in Provider types, in the order the page lists them. */
export const BUILT_IN_PROVIDER_TYPES = [
  'imap-smtp',
  'gmail',
  'microsoft',
] as const;

/** The environment variable behind each runtime setting, as `mailConfig` maps them; an application may map its own. */
export const RUNTIME_ENVIRONMENT_VARIABLES = {
  automaticSyncIntervalMinutes: 'MAIL_AUTOMATIC_SYNC_INTERVAL_MS',
  syncBatchSize: 'MAIL_SYNC_BATCH_SIZE',
  logRetentionDays: 'MAIL_LOG_RETENTION_DAYS',
  oauthCallbackUrl: 'MAIL_OAUTH_CALLBACK_URL',
  oauthReturnUrl: 'MAIL_OAUTH_RETURN_URL',
  pushEnabled: 'MAIL_PUSH_ENABLED',
  pushWebhookUrl: 'MAIL_PUSH_WEBHOOK_URL',
  pushWebhookSecretConfigured: 'MAIL_PUSH_WEBHOOK_SECRET',
  jobs: 'MAIL_JOBS',
} as const;

/** The runtime settings the page edits, with the label of each input and the bounds the server accepts. */
export const RUNTIME_FORM_FIELDS = [
  {
    key: 'automaticSyncIntervalMinutes',
    label: 'automaticSyncIntervalInput',
    min: 1,
    max: 10_080,
  },
  { key: 'syncBatchSize', label: 'syncBatchSize', min: 1, max: 200 },
  { key: 'logRetentionDays', label: 'logRetentionInput', min: 0, max: 3650 },
] as const;

/** The groups the page shows the runtime settings in, each with its own form. */
export type RuntimeGroup = 'sync' | 'push' | 'oauth';

/** Whether any setting of the group can be changed here. */
export function runtimeGroupEditable(
  runtime: MailSettingsOverview['runtime'],
  group: RuntimeGroup,
): boolean {
  if (group === 'sync')
    return RUNTIME_FORM_FIELDS.some(({ key }) => runtime[key].editable);
  if (group === 'oauth') return runtime.oauthReturnUrl.editable === true;
  // Kept on by the deployment, its address and secret may still be changed here.
  if (!runtime.pushEnabled.editable)
    return (
      runtime.pushEnabled.value &&
      (runtime.pushWebhookUrl.editable === true ||
        runtime.pushWebhookSecretConfigured.editable === true)
    );
  // The switch takes an address and a secret, which have to be set or editable.
  return (
    (runtime.pushWebhookUrl.value !== null ||
      runtime.pushWebhookUrl.editable === true) &&
    (runtime.pushWebhookSecretConfigured.value ||
      runtime.pushWebhookSecretConfigured.editable === true)
  );
}

/** Whether push works: it is turned on and has its address and secret. */
export function isPushOn(runtime: MailSettingsOverview['runtime']): boolean {
  return (
    runtime.pushEnabled.value &&
    runtime.pushWebhookUrl.value !== null &&
    runtime.pushWebhookSecretConfigured.value
  );
}

/**
 * The address a browser lands on: the server answers a configured absolute URL as is and a path under the
 * application's base path, which this resolves against the page's own origin.
 */
export function absoluteUrl(value: string): string {
  try {
    return new URL(value, window.location.origin).href;
  } catch {
    return value;
  }
}

/** The tab the guide opens on: a Provider type or the runtime configuration. */
export type MailGuideTab = string;
export const RUNTIME_GUIDE_TAB = 'runtime';

/** The guide's tabs: every Provider type the server registers, built-ins first, then the runtime configuration. */
export function guideTabs(types: readonly string[]): readonly string[] {
  const unique = [...new Set(types)];
  return [
    ...BUILT_IN_PROVIDER_TYPES.filter((type) => unique.includes(type)),
    ...unique.filter(
      (type) => !(BUILT_IN_PROVIDER_TYPES as readonly string[]).includes(type),
    ),
    RUNTIME_GUIDE_TAB,
  ];
}

/** Every account status the filter offers, in the order it lists them. */
export const MAIL_ADMIN_ACCOUNT_STATUSES = [
  'active',
  'reauthorizationRequired',
  'connecting',
  'suspended',
  'revoked',
  'removing',
  'removalFailed',
] as const;

/** Something about a Provider worth a line under its name: a problem to fix, or a fact to know. */
export interface MailProviderNote {
  /** `attention` marks the Provider "Needs attention"; `info` is a grey line only. */
  readonly level: 'attention' | 'info';
  readonly key:
    | 'certificateCheckOff'
    | 'reauthorization'
    | 'disabledWithAccounts'
    | 'secretMissing'
    | 'noPushTopic';
  readonly count?: number;
  readonly secret?: string;
}

/**
 * What the page says about a Provider's configuration and accounts. A Provider without notes is fine and shows no
 * extra line.
 */
export function mailProviderNotes(
  provider: MailSettingsProvider,
): readonly MailProviderNote[] {
  const notes: MailProviderNote[] = [];
  const { settings } = provider;
  if (
    settings.imap?.rejectUnauthorized === false ||
    settings.smtp?.rejectUnauthorized === false
  )
    notes.push({ level: 'attention', key: 'certificateCheckOff' });
  for (const [secret, set] of Object.entries(settings.secrets))
    if (!set && provider.connection === 'oauth')
      notes.push({ level: 'attention', key: 'secretMissing', secret });
  if (!provider.enabled && provider.accountCount > 0)
    notes.push({
      level: 'attention',
      key: 'disabledWithAccounts',
      count: provider.accountCount,
    });
  if (provider.enabled && provider.attentionCount > 0)
    notes.push({
      level: 'attention',
      key: 'reauthorization',
      count: provider.attentionCount,
    });
  if (provider.type === 'gmail' && provider.enabled && !settings.pushTopicName)
    notes.push({ level: 'info', key: 'noPushTopic' });
  return notes;
}
