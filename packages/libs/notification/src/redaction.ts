import type { NotificationErrorRecord } from './store.js';
import {
  isNotificationProviderErrorCategory,
  type NotificationProviderErrorCategory,
} from './types.js';

// Any address the email channel accepts, `alice@corp` included: a domain needs no dot.
const EMAIL = /^([^\s@]+)@([^\s@]+)$/u;
// E.164 only: user ids are digit strings too, and must stay readable.
const PHONE = /^\+[1-9]\d{6,14}$/u;

/**
 * A recipient key as the delivery log shows it: an email address keeps the first two characters of its local part and
 * its domain (`ch***@nocobase.com`), a phone number its first six and last four characters (`+86138****8000`). Other
 * keys, such as user ids, device ids and channel names, identify nobody outside the application and stay as they are.
 */
export function maskRecipientKey(key: string): string {
  const email = EMAIL.exec(key);
  if (email) return `${email[1].slice(0, 2)}***@${email[2]}`;
  if (PHONE.test(key)) {
    const kept = key.length > 10 ? 6 : 3;
    const tail = key.length > 10 ? 4 : 2;
    return `${key.slice(0, kept)}****${key.slice(-tail)}`;
  }
  return key;
}

/** The error code given to an error whose own code is not a safe identifier. */
export const GENERIC_ERROR_CODE = 'DELIVERY_FAILED';

// An identifier, never a sentence: no spaces, quotes, `=`, `/`, `?` or `&`, so neither a URL nor a `name=value` pair fits.
const SAFE_ERROR_CODE = /^[A-Za-z0-9_.:-]{1,64}$/u;

/**
 * The text shown for a stored error, chosen by its category. A provider's or a transport's own message may carry a
 * webhook URL with its token, an SMTP password or a recipient address in any shape, so none of it is stored or shown.
 */
const CATEGORY_MESSAGES: Readonly<
  Record<NotificationProviderErrorCategory, string>
> = {
  authentication: 'Authentication failed',
  channel: 'Channel unavailable',
  configuration: 'Channel configuration is invalid',
  content: 'Message content was rejected',
  network: 'Network error',
  provider: 'Provider unavailable',
  rate_limit: 'Rate limited by the provider',
  recipient: 'Recipient was rejected',
  storage: 'Storage error',
  timeout: 'Request timed out',
  unknown: 'Delivery failed',
};

/** Codes the notification service sets itself, with a text more precise than their category's. */
const CODE_MESSAGES: Readonly<Record<string, string>> = {
  LEASE_EXPIRED: 'Provider result is unknown after worker interruption',
  PROVIDER_TIMEOUT: 'Provider result is unknown after timeout',
  PROVIDER_UNAVAILABLE: 'Provider unavailable',
};

/** Whether the notification service set the code itself, so no channel type is asked what it means. */
export function isServiceErrorCode(code: string | undefined): boolean {
  return code !== undefined && Object.hasOwn(CODE_MESSAGES, code);
}

/**
 * The error as the store keeps it and the delivery log shows it, new or stored by an earlier release: a code only when
 * it is a safe identifier ({@link GENERIC_ERROR_CODE} otherwise), a category only from the known list (`unknown`
 * otherwise), and a fixed message looked up from them. Nothing of the original message is kept, nor anything else a
 * provider attached, such as a raw response. Applying it twice changes nothing. `undefined` stays `undefined`.
 */
export function sanitizeError<T extends NotificationErrorRecord | undefined>(
  error: T,
): T {
  if (!error) return error;
  const code = sanitizeErrorCode(error.code);
  const category: NotificationProviderErrorCategory | undefined =
    error.category === undefined || error.category === null
      ? undefined
      : isNotificationProviderErrorCategory(error.category)
        ? error.category
        : 'unknown';
  return {
    ...(code ? { code } : {}),
    ...(category ? { category } : {}),
    message:
      (code !== undefined && Object.hasOwn(CODE_MESSAGES, code)
        ? CODE_MESSAGES[code]
        : undefined) ?? CATEGORY_MESSAGES[category ?? 'unknown'],
  } as T;
}

/**
 * A stored error code: kept when it is a safe identifier, {@link GENERIC_ERROR_CODE} when it is anything else, such as
 * a sentence, a URL or a value too long for one, and `undefined` when there is none.
 */
export function sanitizeErrorCode(code: unknown): string | undefined {
  if (code === undefined || code === null || code === '') return undefined;
  return typeof code === 'string' && SAFE_ERROR_CODE.test(code)
    ? code
    : GENERIC_ERROR_CODE;
}

/** Never forward third-party messages, stack traces or request data to a logger. */
export function safeLogError(error: unknown): {
  code: string;
  errorClass?: string;
} {
  const name = error instanceof Error ? error.constructor?.name : undefined;
  return {
    ...(name && /^[A-Za-z]{0,60}Error$/u.test(name) && { errorClass: name }),
    code:
      (error instanceof Error
        ? sanitizeErrorCode(Reflect.get(error, 'code'))
        : undefined) ?? GENERIC_ERROR_CODE,
  };
}
