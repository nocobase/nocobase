/**
 * What a model service said when it refused or broke off an answer, for the failure card of the conversation: one
 * line of at most `FAILURE_DETAIL_MAX` characters, with its HTTP status when it gave one, and anything that looks like
 * a secret (an API key, a bearer token, a long opaque string) or a URL's query replaced, since the provider's text can
 * echo what was sent. Only an error with an HTTP status, which the model service answered, is said: anything else may
 * be the application's own and stays in its log. Null otherwise.
 */
export const FAILURE_DETAIL_MAX = 300;

const SECRET_PATTERNS: readonly RegExp[] = [
  /\b(?:bearer|basic)\s+[\w.~+/=-]+/giu,
  /\b(?:sk|pk|rk|ak|key|api[_-]?key|token|secret)[-_][\w-]{6,}/giu,
  /\b[\w-]{32,}\b/gu,
];

function messageOf(error: unknown): string | null {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const value = error as { readonly message?: unknown };
    if (typeof value.message === 'string') return value.message;
  }
  return null;
}

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const value = (error as { readonly statusCode?: unknown }).statusCode;
  return typeof value === 'number' && Number.isInteger(value) ? value : null;
}

export function redactFailureText(text: string): string {
  let line = text.replace(/\s+/gu, ' ').trim();
  line = line.replace(/(https?:\/\/[^\s?#]+)[?#]\S*/giu, '$1');
  for (const pattern of SECRET_PATTERNS)
    line = line.replace(pattern, '[redacted]');
  return line.length > FAILURE_DETAIL_MAX
    ? `${line.slice(0, FAILURE_DETAIL_MAX - 1)}…`
    : line;
}

export function providerFailureDetail(error: unknown): string | null {
  const status = statusOf(error);
  const message = messageOf(error)?.trim();
  if (status === null || !message) return null;
  return redactFailureText(
    !message.startsWith(String(status)) ? `${status} ${message}` : message,
  );
}
