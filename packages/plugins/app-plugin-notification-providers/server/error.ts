export function providerErrorCode(error: unknown): string | undefined {
  let current = error;
  const seen = new Set<object>();
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current);
    if (
      'code' in current &&
      (typeof current.code === 'string' || typeof current.code === 'number')
    )
      return String(current.code);
    current = 'cause' in current ? current.cause : undefined;
  }
  return undefined;
}

const MAX_PROVIDER_ERROR_MESSAGE_LENGTH = 512;

/** Path segments that come right before a credential, such as Feishu's `/open-apis/bot/v2/hook/<token>`. */
const TOKEN_PREFIXES = new Set([
  'hook',
  'hooks',
  'webhook',
  'webhooks',
  'token',
]);
/** A segment long and opaque enough to be a token rather than a route name. */
const OPAQUE_SEGMENT = /^(?=.*\d)[A-Za-z0-9._~%-]{16,}$/;

/** Keys whose value is a credential, in `key=value`, `key: value` and JSON forms. */
const SECRET_KEYS = [
  'authorization',
  'api[-_ ]?key',
  'access[-_ ]?token',
  'access[-_ ]?key(?:[-_ ]?(?:id|secret))?',
  'secret(?:[-_ ]?(?:id|key))?',
  'password',
  'sign(?:ature)?',
  'token',
].join('|');

/**
 * A credential key followed by its separator, in `key=value`, `key: value` and JSON forms, or an authorization scheme.
 * A message that contains one is dropped whole: where a credential ends cannot be told reliably, so none of its text
 * is kept, and the result's error code says what went wrong.
 */
// Not preceded by a letter or digit, so a key with a prefix such as `app_secret=` or `bot_token=` is found too.
const SUSPICIOUS_CREDENTIAL = new RegExp(
  `(?<![a-z0-9])(?:(?:${SECRET_KEYS})["']?\\s*[:=]|(?:Bearer|Basic)\\s+\\S)`,
  'i',
);

/** A URL path without the segments that can carry a webhook token. */
function redactUrlPath(path: string): string {
  const segments = path.split('/');
  return segments
    .map((segment, index) =>
      segment &&
      (TOKEN_PREFIXES.has(segments[index - 1]?.toLowerCase() ?? '') ||
        OPAQUE_SEGMENT.test(segment))
        ? '[redacted]'
        : segment,
    )
    .join('/');
}

export function sanitizeProviderErrorMessage(
  value: unknown,
  fallback: string,
): string {
  const message =
    value instanceof Error
      ? value.message
      : typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean' ||
          typeof value === 'bigint'
        ? String(value)
        : '';
  // Checked on the original text before any URL is rewritten, so a rewrite cannot hide the key or scheme in front of
  // a credential. A URL with a credential in its query, such as DingTalk's `?access_token=…&sign=…`, is dropped too.
  if (SUSPICIOUS_CREDENTIAL.test(message)) return fallback;
  const urls = message
    .replace(/[\r\n\t]+/g, ' ')
    // With or without a scheme: `//open.feishu.cn/open-apis/bot/v2/hook/<token>` names a host just the same. A scheme
    // is at most 16 characters, so a long run of letters is not scanned again from every position. A path, query or
    // fragment ends at a quote, bracket, comma or JSON delimiter, and credentials embedded as `user:pass@` are removed.
    .replace(
      /((?:\b[a-z][a-z0-9+.-]{0,15}:)?\/\/[^\s/?#"'`<>]+)(\/[^\s?#"'`<>)}\],]*)?([?#][^\s"'`<>)}\]]*)?/gi,
      (_url, origin: string, path: string | undefined, rest?: string) =>
        `${origin.replace(/(\/\/).*@/, '$1')}${redactUrlPath(path ?? '')}${rest ? '?[redacted]' : ''}`,
    )
    // A path without a host, such as the request line `POST /open-apis/bot/v2/hook/<token>`.
    .replace(
      /(^|[\s"'(=:])(\/(?!\/)[^\s?#"'`<>)}\],]+)/g,
      (_match, before: string, path: string) =>
        `${before}${redactUrlPath(path)}`,
    );
  const sanitized = urls
    // A mailbox's local part is at most 64 characters, which also keeps a long run of words from being rescanned.
    .replace(
      /\b[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      '[redacted-email]',
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!sanitized) return fallback;
  return sanitized.length <= MAX_PROVIDER_ERROR_MESSAGE_LENGTH
    ? sanitized
    : `${sanitized.slice(0, MAX_PROVIDER_ERROR_MESSAGE_LENGTH - 1)}…`;
}
