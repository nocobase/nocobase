import type {
  MailSettingsOverview,
  MailUpdateRuntimeSettingsInput,
} from '../../mail-client.js';
import { isPushOn, RUNTIME_NUMBER_FIELDS } from './model.js';
import { wholeNumber } from './provider-form.js';

const CALLBACK_PATH = '/mail/oauth/callback';

/** The longest address the server accepts. */
export const MAX_URL_LENGTH = 2048;

type Runtime = MailSettingsOverview['runtime'];
type RuntimeNumberKey = (typeof RUNTIME_NUMBER_FIELDS)[number]['key'];

/** What somebody changed and has not saved; every other setting shows what the server has. */
export interface RuntimeDraft extends Partial<
  Readonly<Record<RuntimeNumberKey, string>>
> {
  readonly pushEnabled?: boolean;
  readonly pushWebhookUrl?: string;
  /** A generated secret. It is never read back once saved. */
  readonly pushWebhookSecret?: string;
  readonly oauthReturnUrl?: string;
}

/** The inputs that can be wrong, in the order the page shows them. */
export const RUNTIME_INPUTS = [
  'automaticSyncIntervalMinutes',
  'syncBatchSize',
  'logRetentionDays',
  'pushWebhookUrl',
  'oauthReturnUrl',
] as const;
export type RuntimeInput = (typeof RUNTIME_INPUTS)[number];

/** What the form shows for the draft over the saved settings, and what saving it sends. */
export interface RuntimeForm {
  readonly numbers: Readonly<Record<RuntimeNumberKey, string>>;
  readonly pushEnabled: boolean;
  readonly pushAddress: string;
  /** The address as it is saved, without the slashes at its end; empty until it is a valid one. */
  readonly pushUrl: string;
  readonly pushSecret: string;
  readonly returnPage: string;
  readonly dirty: boolean;
  readonly invalid: ReadonlySet<RuntimeInput>;
  /** Only what changed. */
  readonly changes: Omit<MailUpdateRuntimeSettingsInput, 'revision'>;
}

/** The settings as the form shows them before anybody changes one. */
export function savedRuntimeValues(
  runtime: Runtime,
): Required<Omit<RuntimeDraft, 'pushWebhookSecret'>> {
  return {
    automaticSyncIntervalMinutes: String(
      runtime.automaticSyncIntervalMinutes.value,
    ),
    syncBatchSize: String(runtime.syncBatchSize.value),
    logRetentionDays: String(runtime.logRetentionDays.value),
    pushEnabled: runtime.pushEnabled.editable
      ? isPushOn(runtime)
      : runtime.pushEnabled.value,
    pushWebhookUrl:
      runtime.pushWebhookUrl.value ??
      (runtime.pushWebhookUrl.editable
        ? suggestedWebhookAddress(runtime.oauthCallbackUrl.value)
        : ''),
    oauthReturnUrl: runtime.oauthReturnUrl.value,
  };
}

export function runtimeForm(
  runtime: Runtime,
  draft: RuntimeDraft,
): RuntimeForm {
  const saved = savedRuntimeValues(runtime);
  const values = { ...saved, ...draft };
  const invalid = new Set<RuntimeInput>();
  const changes: {
    -readonly [K in keyof RuntimeForm['changes']]: RuntimeForm['changes'][K];
  } = {};

  for (const { key, min, max } of RUNTIME_NUMBER_FIELDS) {
    if (values[key] === saved[key]) continue;
    const value = wholeNumber(values[key], min, max);
    if (value === undefined) invalid.add(key);
    else changes[key] = value;
  }

  const switched = values.pushEnabled !== saved.pushEnabled;
  const secret = draft.pushWebhookSecret ?? '';
  const pushUrl = values.pushWebhookUrl.trim().replace(/\/+$/u, '');
  if (switched) changes.pushEnabled = values.pushEnabled;
  // Push kept on without a saved address, such as by MAIL_PUSH_ENABLED, saves the suggested one without anything typed.
  const addressMissing =
    runtime.pushWebhookUrl.editable === true &&
    runtime.pushWebhookUrl.value === null &&
    Boolean(pushUrl);
  if (
    values.pushEnabled &&
    (switched ||
      secret ||
      addressMissing ||
      values.pushWebhookUrl !== saved.pushWebhookUrl)
  ) {
    // An address nobody touched stays as it is written, whoever set it; a suggested one is saved without being typed.
    if (
      runtime.pushWebhookUrl.editable &&
      (runtime.pushWebhookUrl.value === null ||
        values.pushWebhookUrl !== saved.pushWebhookUrl)
    ) {
      if (isWebhookAddress(pushUrl)) changes.pushWebhookUrl = pushUrl;
      else invalid.add('pushWebhookUrl');
    }
    if (secret) changes.pushWebhookSecret = secret;
  }

  const returnPage = values.oauthReturnUrl.trim();
  if (returnPage !== saved.oauthReturnUrl) {
    if (!returnPage || isReturnPage(returnPage))
      changes.oauthReturnUrl = returnPage || null;
    else invalid.add('oauthReturnUrl');
  }

  return {
    numbers: values,
    pushEnabled: values.pushEnabled,
    pushAddress: values.pushWebhookUrl,
    pushUrl: isWebhookAddress(pushUrl) ? pushUrl : '',
    pushSecret: secret,
    returnPage: values.oauthReturnUrl,
    dirty: invalid.size > 0 || Object.keys(changes).length > 0,
    invalid,
    changes,
  };
}

/** 48 random hexadecimal digits. `getRandomValues` also works where the page is not served over HTTPS. */
export function generatePushSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** This application's webhook address, told from its OAuth redirect URL; empty unless it is reached over HTTPS. */
function suggestedWebhookAddress(callbackUrl: string): string {
  return callbackUrl.startsWith('https://') &&
    callbackUrl.endsWith(CALLBACK_PATH)
    ? `${callbackUrl.slice(0, -CALLBACK_PATH.length)}/mail/webhooks`
    : '';
}

function isWebhookAddress(value: string): boolean {
  if (value.length > MAX_URL_LENGTH) return false;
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

/** A path of the application or an absolute http(s) address, as the server accepts it. */
function isReturnPage(value: string): boolean {
  // A browser reads a backslash as a slash, so `/\host` would leave the application.
  if (
    value.length > MAX_URL_LENGTH ||
    value.includes('#') ||
    value.includes('\\')
  )
    return false;
  const base = 'http://application.invalid';
  try {
    if (value.startsWith('/'))
      return !value.startsWith('//') && new URL(value, base).origin === base;
    const url = new URL(value);
    return (
      /^https?:\/\/[^/]/iu.test(value) &&
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}
