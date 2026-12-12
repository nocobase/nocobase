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
/** Where an unquoted value ends. */
const UNQUOTED_END = /[\s,;&)\]}]/;
const REDACTED = '[redacted]';

/**
 * Replaces every credential value in full. A quoted value runs to its matching unescaped quote, whatever it contains;
 * an unquoted value runs to whitespace or punctuation. When the end cannot be told, such as an unclosed quote or a
 * quote inside an unquoted value, everything from the value to the end of the message is hidden instead.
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
      if (end >= text.length) return `${output}${REDACTED}`;
      output += `${quote}${REDACTED}${quote}`;
      position = end + 1;
    } else {
      let end = start;
      while (end < text.length && !UNQUOTED_END.test(text[end])) end += 1;
      if (end === start) {
        position = start;
        continue;
      }
      if (/["'\\]/.test(text.slice(start, end))) return `${output}${REDACTED}`;
      output += REDACTED;
      position = end;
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
  const sanitized = redactCredentialValues(message.replace(/[\r\n\t]+/g, ' '))
    .replace(
      /(https?:\/\/[^\s/?#]+)(\/[^\s?#]*)?([?#]\S*)?/gi,
      (_url, origin: string, path: string | undefined, rest?: string) =>
        `${origin}${redactUrlPath(path ?? '')}${rest ? '?[redacted]' : ''}`,
    )
    // A path without a host, such as the request line `POST /open-apis/bot/v2/hook/<token>`.
    .replace(
      /(^|[\s"'(=:])(\/(?!\/)[^\s?#"')]+)/g,
      (_match, before: string, path: string) =>
        `${before}${redactUrlPath(path)}`,
    )
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted-email]')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!sanitized) return fallback;
  return sanitized.length <= MAX_PROVIDER_ERROR_MESSAGE_LENGTH
    ? sanitized
    : `${sanitized.slice(0, MAX_PROVIDER_ERROR_MESSAGE_LENGTH - 1)}…`;
}
