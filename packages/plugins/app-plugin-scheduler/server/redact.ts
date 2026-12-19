/**
 * What a firing leaves in the run history is shown to every reader of the administration page, so a failure reason
 * and a job's result summary are redacted and bounded before they are stored.
 */

/** The longest failure reason kept, in characters. */
export const MAX_REASON_LENGTH = 255;
/** The largest result summary kept, in UTF-8 bytes of its JSON. */
export const MAX_SUMMARY_BYTES = 16_384;

const REDACTED = '[redacted]';
const SENSITIVE_WORDS = new Set([
  'password',
  'passwd',
  'secret',
  'token',
  'key',
  'authorization',
  'cookie',
]);
const MAX_DEPTH = 8;

/**
 * Whether a summary key names a credential: one of its words (`apiKey` → api, key; `x-auth-token` → x, auth, token) is
 * a sensitive one. `keysDisabled` or `monkey` are not.
 */
export function isSensitiveKey(key: string): boolean {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[\s_.-]+/)
    .some((word) => SENSITIVE_WORDS.has(word.toLowerCase()));
}

/**
 * Secrets a message may carry inline: `password=…`, `token: …`, `Bearer …`, and credentials in a URL. The value is
 * replaced and the name kept, so the reason still says what failed.
 */
const INLINE_SECRETS: readonly [RegExp, string][] = [
  [/(bearer|basic)\s+[\w.~+/=-]+/gi, `$1 ${REDACTED}`],
  [
    /((?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|authorization|cookie)\s*[=:]\s*)("[^"]*"|'[^']*'|[^\s,;&]+)/gi,
    `$1${REDACTED}`,
  ],
  [/(\/\/)[^/\s:@]+:[^/\s@]+@/g, `$1${REDACTED}@`],
];

function scrub(text: string): string {
  for (const [pattern, replacement] of INLINE_SECRETS)
    text = text.replace(pattern, replacement);
  return text;
}

/** A failure reason, redacted, on one line and at most {@link MAX_REASON_LENGTH} characters. */
export function redactReason(reason: string | undefined): string | null {
  if (reason === undefined) return null;
  const text = scrub(reason.replace(/\s+/g, ' ').trim());
  if (!text) return null;
  return text.length > MAX_REASON_LENGTH
    ? `${text.slice(0, MAX_REASON_LENGTH - 1)}…`
    : text;
}

function redactValue(value: unknown, depth: number): unknown {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'string') return scrub(value);
    if (typeof value === 'bigint') return value.toString();
    if (typeof value === 'function' || typeof value === 'symbol')
      return undefined;
    return value;
  }
  if (value instanceof Date) return value.toISOString();
  if (depth >= MAX_DEPTH) return '[truncated]';
  if (Array.isArray(value))
    return value.slice(0, 100).map((item) => redactValue(item, depth + 1));
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (isSensitiveKey(key)) {
      result[key] = REDACTED;
      continue;
    }
    const redacted = redactValue(child, depth + 1);
    if (redacted !== undefined) result[key] = redacted;
  }
  return result;
}

/**
 * A job's result summary as stored: every value under a key naming a password, secret, token, key, authorization or
 * cookie replaced, at any depth, and the whole at most {@link MAX_SUMMARY_BYTES}. A larger summary keeps only a note
 * that it was dropped.
 */
export function redactSummary(
  summary: Readonly<Record<string, unknown>> | undefined,
): string | null {
  if (summary === undefined || summary === null) return null;
  const serialized = JSON.stringify(redactValue(summary, 0));
  if (Buffer.byteLength(serialized, 'utf8') <= MAX_SUMMARY_BYTES)
    return serialized;
  return JSON.stringify({
    truncated: true,
    bytes: Buffer.byteLength(serialized, 'utf8'),
    limit: MAX_SUMMARY_BYTES,
  });
}
