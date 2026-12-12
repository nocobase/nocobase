import type { NotificationErrorRecord } from './store.js';

/** The longest error message the store keeps; providers can echo whole responses. */
export const MAX_STORED_ERROR_MESSAGE_LENGTH = 1_000;
/** How much of a message is examined at all: the patterns below never run over a whole provider response. */
const MAX_EXAMINED_LENGTH = 4_000;
/** The longest error code the store keeps, the width of its column. */
const MAX_ERROR_CODE_LENGTH = 191;

// Any address the email channel accepts, `alice@corp` included: a domain needs no dot.
const EMAIL = /^([^\s@]+)@([^\s@]+)$/u;
// E.164 only: user ids are digit strings too, and must stay readable.
const PHONE = /^\+[1-9]\d{6,14}$/u;
const URL_PATTERN = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>]+/giu;
const EMAIL_IN_TEXT = /[^\s@"'<>(),;:[\]]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*/giu;
const PHONE_IN_TEXT = /(?<![\w+])\+[1-9]\d{6,14}(?!\d)/gu;
/**
 * A credential written as `name: value` or `name=value`, in text or JSON: any name containing pass, secret, token, a
 * key of an API, access or private key, signature, credential or authorization, such as `password`, `auth.pass`,
 * `accessKeySecret`, `secretKey` or `client_secret`, and the bare names `key`, `sig` and `pwd`. A quoted value is
 * replaced whole, spaces included. When its closing quote is missing — the provider cut its message, or the message was
 * cut here — where the credential ends is unknown, so everything from its start to the end of the message is replaced;
 * the text before it stays for diagnosis.
 */
const SECRET_PAIR =
  /(["']?)\b((?:[\w.-]*(?:pass|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|signature|credential|authorization)[\w.-]*)|key|sig|pwd)\1(\s*[:=]\s*)(?:"(?:[^"\\]|\\[\s\S]?)*(?:"|$)|'(?:[^'\\]|\\[\s\S]?)*(?:'|$)|(?:(?:Bearer|Basic|Token)\s+)?[^\s"',;&}]+)/giu;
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
 * An error message as the store keeps it and the delivery log shows it: URLs reduced to their scheme and host,
 * credentials in `name=value` pairs and authorization headers replaced, email addresses and phone numbers masked, and
 * the result cut to {@link MAX_STORED_ERROR_MESSAGE_LENGTH} characters. A provider or a failing transport may put a
 * webhook URL with its token, an SMTP password or a recipient address in an exception. Applying it twice changes
 * nothing, so the log runs it again over errors stored before it existed.
 */
export function sanitizeErrorMessage(message: string): string {
  const sanitized = message
    .slice(0, MAX_EXAMINED_LENGTH)
    // Credentials first, on the text as it came: a URL rule running first would drop a key such as `?token=` and leave
    // its value, unclosed quote and all, where nothing recognizes it any more.
    .replace(
      SECRET_PAIR,
      (_match, quote: string, key: string, separator: string) =>
        `${quote}${key}${quote}${separator}[redacted]`,
    )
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
    .replace(AUTH_SCHEME, (_match, scheme: string) => `${scheme} [redacted]`)
    .replace(EMAIL_IN_TEXT, (address) => maskRecipientKey(address))
    .replace(PHONE_IN_TEXT, (phone) => maskRecipientKey(phone));
  return sanitized.length > MAX_STORED_ERROR_MESSAGE_LENGTH
    ? `${sanitized.slice(0, MAX_STORED_ERROR_MESSAGE_LENGTH - 1)}…`
    : sanitized;
}

/**
 * The error as the store keeps it: only its code, category and sanitized message. Anything else a provider attached,
 * such as a raw response, is dropped. `undefined` stays `undefined`.
 */
export function sanitizeError<T extends NotificationErrorRecord | undefined>(
  error: T,
): T {
  if (!error) return error;
  const { code, category, message } = error;
  return {
    ...(typeof code === 'string' && code
      ? { code: code.slice(0, MAX_ERROR_CODE_LENGTH) }
      : {}),
    ...(category ? { category } : {}),
    message: sanitizeErrorMessage(String(message ?? '')),
  } as T;
}
