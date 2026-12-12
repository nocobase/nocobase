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
const SUSPICIOUS_CREDENTIAL = new RegExp(
  `\\b(?:(?:${SECRET_KEYS})["']?\\s*[:=]|(?:Bearer|Basic)\\s+\\S)`,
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
  // URLs come first, so a query such as `?access_token=…&sign=…` is hidden whole rather than ending a value unclearly.
  const urls = message
    .replace(/[\r\n\t]+/g, ' ')
    // With or without a scheme: `//open.feishu.cn/open-apis/bot/v2/hook/<token>` names a host just the same.
    .replace(
      /((?:\b[a-z][a-z0-9+.-]*:)?\/\/[^\s/?#]+)(\/[^\s?#]*)?([?#]\S*)?/gi,
      (_url, origin: string, path: string | undefined, rest?: string) =>
        `${origin}${redactUrlPath(path ?? '')}${rest ? '?[redacted]' : ''}`,
    )
    // A path without a host, such as the request line `POST /open-apis/bot/v2/hook/<token>`.
    .replace(
      /(^|[\s"'(=:])(\/(?!\/)[^\s?#"')]+)/g,
      (_match, before: string, path: string) =>
        `${before}${redactUrlPath(path)}`,
    );
  // Checked after URLs are redacted, so a token in a URL's query or path does not cost the rest of the message.
  if (SUSPICIOUS_CREDENTIAL.test(urls)) return fallback;
  const sanitized = urls
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted-email]')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!sanitized) return fallback;
  return sanitized.length <= MAX_PROVIDER_ERROR_MESSAGE_LENGTH
    ? sanitized
    : `${sanitized.slice(0, MAX_PROVIDER_ERROR_MESSAGE_LENGTH - 1)}…`;
}
