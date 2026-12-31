import type { MailProviderError } from '../../shared/mail.js';

export function parseRetryAfter(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) {
    return seconds > 0 ? seconds * 1000 : undefined;
  }
  const retryAt = Date.parse(value);
  const delay = retryAt - Date.now();
  return Number.isFinite(retryAt) && delay > 0 ? delay : undefined;
}

export function splitScopes(
  value: string | undefined,
  fallback: readonly string[],
): readonly string[] {
  return value?.split(/\s+/).filter(Boolean) ?? fallback;
}

export function expiry(seconds: number | undefined): string {
  return new Date(Date.now() + (seconds ?? 3600) * 1000).toISOString();
}

export function required(value: string | undefined, label: string): string {
  if (!value) throw new Error(`${label} is missing.`);
  return value;
}

/**
 * Classify a failed OAuth token request. A refused grant, such as `invalid_grant` for a refresh token that was revoked
 * or has expired, means the account has to be reauthorized; a throttled request or a failure on the authorization
 * server's side does not, and is retried like any other Provider request.
 */
export function tokenEndpointError(
  prefix: string,
  response: Response,
  value: { readonly error?: string; readonly error_description?: string },
  fallbackMessage: string,
): MailProviderError {
  const code = `${prefix}_OAUTH_${value.error ?? response.status}`;
  const message = value.error_description ?? fallbackMessage;
  const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
  if (response.status === 429 || value.error === 'slow_down')
    return {
      code,
      message,
      category: 'rate_limit',
      retryable: true,
      ...(retryAfterMs === undefined ? {} : { retryAfterMs }),
    };
  if (response.status >= 500 || value.error === 'temporarily_unavailable')
    return {
      code,
      message,
      category: 'provider',
      retryable: true,
      ...(retryAfterMs === undefined ? {} : { retryAfterMs }),
    };
  return { code, message, category: 'authentication', retryable: false };
}
