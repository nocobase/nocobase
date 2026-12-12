import { providerErrorCode } from '../error.js';
import { isPreSubmissionNetworkError, readProviderJson } from '../http.js';
import {
  SmsProviderError,
  smsErrorCodeForStatus,
  type SmsErrorCode,
} from './errors.js';

export interface SmsHttpResponse {
  readonly status: number;
  readonly body: unknown;
  readonly retryAfterMs: number | undefined;
}

/**
 * One request to a provider's signed API. A transport failure or an answer without JSON is an
 * `SMS_PROVIDER_UNAVAILABLE` error whose outcome says whether the request can have reached the provider; the caller
 * reads the JSON body, which carries the provider's own error codes even on a 4xx or 5xx status.
 */
export async function postToProvider(
  url: string,
  init: {
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
    readonly signal: AbortSignal;
  },
): Promise<SmsHttpResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: init.headers,
      body: init.body,
      signal: init.signal,
      redirect: 'manual',
    });
  } catch (error) {
    if (init.signal.aborted)
      throw new SmsProviderError('SMS_ABORTED', { cause: error });
    const code = providerErrorCode(error);
    throw new SmsProviderError('SMS_PROVIDER_UNAVAILABLE', {
      providerCode: code,
      // A TLS failure, such as an expired certificate, also ends the request before anything is sent.
      outcome: isPreSubmissionNetworkError(code) ? 'retryable' : 'unknown',
      cause: error,
    });
  }
  const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
  // A redirect is not the provider's answer, whatever its body says: the endpoint is wrong.
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel().catch(() => undefined);
    throw new SmsProviderError('SMS_ENDPOINT_INVALID', {
      providerCode: `HTTP-${response.status}`,
    });
  }
  let body: unknown;
  try {
    body = await readProviderJson(response);
  } catch (error) {
    // The parse error is not kept: it can quote the start of the provider's answer.
    await response.body?.cancel().catch(() => undefined);
    // Cancelled while the answer was arriving: the provider may have acted on the request.
    if (init.signal.aborted)
      throw new SmsProviderError('SMS_ABORTED', {
        providerCode: `HTTP-${response.status}`,
        cause: error,
      });
    // An unreadable success may have been submitted, so it stays unknown. An unreadable refusal is classified by its
    // HTTP status, like a refusal without a business code.
    throw new SmsProviderError(
      response.ok
        ? 'SMS_PROVIDER_UNAVAILABLE'
        : smsErrorCodeForStatus(response.status),
      {
        providerCode: `HTTP-${response.status}`,
        retryAfterMs,
      },
    );
  }
  return { status: response.status, body, retryAfterMs };
}

export function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

/** Reads `value[key]` when `value` is an object. */
export function field(value: unknown, key: string): unknown {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

export function text(value: unknown): string | undefined {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : undefined;
}

/**
 * The stable code of a provider's refusal: its known business code first, and the HTTP status only when the answer has
 * no business code or one this package does not know.
 */
export function refusalCode(
  known: SmsErrorCode | undefined,
  status: number,
): SmsErrorCode {
  return known && known !== 'SMS_REJECTED'
    ? known
    : smsErrorCodeForStatus(status);
}
