import type { NotificationErrorRecord } from './store.js';

/** The longest error message the store keeps; providers can echo whole responses. */
export const MAX_STORED_ERROR_MESSAGE_LENGTH = 1_000;

const EMAIL = /^([^\s@]+)@([^\s@]+\.[^\s@]+)$/u;
// E.164 only: user ids are digit strings too, and must stay readable.
const PHONE = /^\+[1-9]\d{6,14}$/u;
const URL_PATTERN = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]+/giu;
const EMAIL_IN_TEXT = /[^\s@"'<>(),;:]+@[^\s@"'<>(),;:]+\.[a-z]{2,}/giu;
const SECRET_PAIR =
  /\b(password|passwd|pwd|secret|client[_-]?secret|token|access[_-]?token|refresh[_-]?token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|signature|sig|authorization)(\s*["']?\s*[:=]\s*["']?)(?:(?:Bearer|Basic|Token)\s+)?[^\s"',;&}]+/giu;
const AUTH_SCHEME = /\b(Bearer|Basic|Token)\s+[A-Za-z0-9._~+/=-]{6,}/gu;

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

/**
 * An error message as the store keeps it: URLs reduced to their scheme and host, credentials in `key=value` pairs and
 * authorization headers replaced, email addresses masked, and the result cut to
 * {@link MAX_STORED_ERROR_MESSAGE_LENGTH} characters. A provider or a failing transport may put a webhook URL with
 * its token, an SMTP password or a recipient address in an exception, and the delivery log shows what the store keeps.
 */
export function sanitizeErrorMessage(message: string): string {
  const sanitized = message
    .replace(URL_PATTERN, (url) => {
      try {
        const parsed = new URL(url);
        return parsed.pathname === '/' && !parsed.search && !parsed.hash
          ? `${parsed.protocol}//${parsed.host}`
          : `${parsed.protocol}//${parsed.host}/[redacted]`;
      } catch {
        return '[redacted-url]';
      }
    })
    .replace(SECRET_PAIR, (_match, key: string, separator: string) => {
      return `${key}${separator}[redacted]`;
    })
    .replace(AUTH_SCHEME, (_match, scheme: string) => `${scheme} [redacted]`)
    .replace(EMAIL_IN_TEXT, (address) => maskRecipientKey(address));
  return sanitized.length > MAX_STORED_ERROR_MESSAGE_LENGTH
    ? `${sanitized.slice(0, MAX_STORED_ERROR_MESSAGE_LENGTH - 1)}…`
    : sanitized;
}

/** The error with its message sanitized for storage; `undefined` stays `undefined`. */
export function sanitizeError<T extends NotificationErrorRecord | undefined>(
  error: T,
): T {
  if (!error) return error;
  return { ...error, message: sanitizeErrorMessage(error.message) };
}
