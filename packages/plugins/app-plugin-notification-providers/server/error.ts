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

/** A credential key and its separator, or an authorization scheme, after which a credential value starts. */
const CREDENTIAL_START = new RegExp(
  `\\b(?:(?:${SECRET_KEYS})["']?\\s*[:=]\\s*|(?:Bearer|Basic)\\s+)`,
  'gi',
);
const SCHEME = /^(?:Bearer|Basic|Token)\s+/i;
/** What may follow a closing quote or end an unquoted value at the end of a word, so the next text is not the value's. */
const VALUE_END = /^(?:$|[\s,;)\]}])/;
/** Characters a token carries. Any other character inside an unquoted value leaves its end unknown. */
const TOKEN_TEXT = /^[A-Za-z0-9._~+/=:%-]+$/;
const REDACTED = '[redacted]';

/**
 * Replaces every credential value in full, and keeps the text after it only when the value's end is certain: a quoted
 * value closed by an unescaped quote that a separator follows, or an unquoted value of token characters ended by
 * whitespace. Anything else, such as `password=first&second`, an unclosed quote or text right after a closing quote,
 * hides everything from the value to the end of the message; what came before it, such as an error code, stays.
 */
function redactCredentialValues(text: string): string {
  let output = '';
  let position = 0;
  CREDENTIAL_START.lastIndex = 0;
  for (
    let match = CREDENTIAL_START.exec(text);
    match;
    match = CREDENTIAL_START.exec(text)
  ) {
    if (match.index < position) continue;
    let start = match.index + match[0].length;
    output += text.slice(position, start);
    const scheme = SCHEME.exec(text.slice(start));
    if (scheme) start += scheme[0].length;
    const quote = text[start];
    if (quote === '"' || quote === "'") {
      let end = start + 1;
      while (end < text.length && text[end] !== quote)
        end += text[end] === '\\' ? 2 : 1;
      if (end >= text.length || !VALUE_END.test(text.slice(end + 1)))
        return `${output}${REDACTED}`;
      output += `${quote}${REDACTED}${quote}`;
      position = end + 1;
    } else {
      let end = start;
      while (end < text.length && !/\s/.test(text[end])) end += 1;
      // A comma or semicolon closing the word separates it from what follows.
      const value = text.slice(start, end).replace(/[,;]$/, '');
      if (!value) {
        position = start;
        continue;
      }
      if (!TOKEN_TEXT.test(value)) return `${output}${REDACTED}`;
      output += REDACTED;
      position = start + value.length;
    }
    CREDENTIAL_START.lastIndex = position;
  }
  return output + text.slice(position);
}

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
  const sanitized = redactCredentialValues(urls)
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted-email]')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!sanitized) return fallback;
  return sanitized.length <= MAX_PROVIDER_ERROR_MESSAGE_LENGTH
    ? sanitized
    : `${sanitized.slice(0, MAX_PROVIDER_ERROR_MESSAGE_LENGTH - 1)}…`;
}
