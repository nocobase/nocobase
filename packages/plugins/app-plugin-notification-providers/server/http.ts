import type {
  NotificationProviderErrorCategory,
  NotificationProviderSendError,
  ProviderSendResult,
} from '@nocobase/app-plugin-notification';

import { providerErrorCode } from './error.js';

// Fixed texts, as in `sms/http.ts`: an underlying error or parse failure can quote the request URL or the provider's
// answer, so none of its text is kept and the error code says what went wrong.
const INVALID_RESPONSE_MESSAGE = 'Provider returned an invalid response.';
const NETWORK_FAILURE_MESSAGE = 'Provider network request failed.';

export async function postJson(
  url: string,
  body: object,
  input: { readonly signal: AbortSignal },
  options: {
    readonly headers?: Readonly<Record<string, string>>;
    readonly evaluateSuccess?: (
      response: Response,
    ) => Promise<ProviderSendResult>;
  } = {},
): Promise<ProviderSendResult> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...options.headers },
      body: JSON.stringify(body),
      signal: input.signal,
      redirect: 'manual',
    });
    if (response.ok) {
      if (!options.evaluateSuccess) return { status: 'accepted' };
      try {
        return await options.evaluateSuccess(response);
      } catch {
        // Cancelled while its answer was read: the provider may have accepted the message.
        if (input.signal.aborted)
          return {
            status: 'submission_unknown',
            error: {
              code: 'HTTP_ABORTED',
              category: 'timeout',
              message: NETWORK_FAILURE_MESSAGE,
            },
          };
        return {
          status: 'failed',
          disposition: 'never',
          error: {
            code: 'INVALID_PROVIDER_RESPONSE',
            category: 'provider',
            message: INVALID_RESPONSE_MESSAGE,
          },
        };
      }
    }
    await response.body?.cancel().catch(() => undefined);
    const error: NotificationProviderSendError = {
      code: String(response.status),
      category: httpCategory(response.status),
      message: `Provider request failed with HTTP ${response.status}.`,
    };
    if (response.status === 429)
      return {
        status: 'failed',
        error,
        disposition: 'same_provider',
        retryAfterMs: parseRetryAfter(response.headers.get('retry-after')),
      };
    if (response.status >= 500)
      return {
        status: 'submission_unknown',
        error,
      };
    return { status: 'failed', error, disposition: 'never' };
  } catch (error) {
    const message = NETWORK_FAILURE_MESSAGE;
    if (input.signal.aborted)
      return {
        status: 'submission_unknown',
        error: { code: 'HTTP_ABORTED', category: 'timeout', message },
      };
    const code = providerErrorCode(error);
    if (isPreSubmissionNetworkError(code))
      return {
        status: 'failed',
        disposition: 'same_provider',
        error: { code, category: 'network', message },
      };
    return {
      status: 'submission_unknown',
      error: { code, category: 'network', message },
    };
  }
}

/** The most of a provider's answer this package reads; a longer one is not a provider's API answer. */
export const MAX_PROVIDER_RESPONSE_BYTES: number = 64 * 1024;

/** Reads a provider's JSON answer, refusing one longer than `maxBytes` without reading the rest of it. */
export async function readProviderJson(
  response: Response,
  maxBytes: number = MAX_PROVIDER_RESPONSE_BYTES,
): Promise<unknown> {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error('Provider response is too large.');
  }
  if (!response.body) return JSON.parse('') as unknown;
  const reader: ReadableStreamDefaultReader<Uint8Array> =
    response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new Error('Provider response is too large.');
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

const HOST_NAME =
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

/**
 * A provider API host exactly as configured, checked before any URL is built from it: a host name under
 * `allowedHost` and nothing else, because a port, path, query or dot segment would be normalized away by URL parsing
 * while the raw value is still used to sign the request.
 */
export function endpointHost(
  value: unknown,
  field: string,
  allowedHost: string,
): string {
  if (typeof value !== 'string' || !HOST_NAME.test(value))
    throw new Error(
      `${field} must be a host name only, without a scheme, port, path or query.`,
    );
  const host = value.toLowerCase();
  if (host !== allowedHost && !host.endsWith(`.${allowedHost}`))
    throw new Error(`Provider URL host "${host}" is not allowed.`);
  return value;
}

export function validateHttpUrl(
  url: string,
  options: {
    readonly allowedHosts?: readonly string[];
  } = {},
): void {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:')
    throw new Error('Provider URL must use HTTPS.');
  if (parsed.username || parsed.password)
    throw new Error('Provider URL must not contain embedded credentials.');
  if (parsed.port) throw new Error('Provider URL must not set a port.');
  if (parsed.hash) throw new Error('Provider URL must not contain a fragment.');
  if (
    options.allowedHosts &&
    !options.allowedHosts.some(
      (host) =>
        parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
    )
  )
    throw new Error(`Provider URL host "${parsed.hostname}" is not allowed.`);
}

function httpCategory(status: number): NotificationProviderErrorCategory {
  // A webhook that redirects is not the provider's address: the configured URL is wrong.
  if (status >= 300 && status < 400) return 'configuration';
  if (status === 401 || status === 403) return 'authentication';
  if (status === 404) return 'configuration';
  if (status === 429) return 'rate_limit';
  if (status >= 500) return 'provider';
  return 'content';
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

const PRE_SUBMISSION_NETWORK_ERROR_CODES = new Set([
  'EAI_AGAIN',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
  'UND_ERR_CONNECT_TIMEOUT',
  'CERT_HAS_EXPIRED',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
]);

/** A network or TLS failure before the request left this machine: nothing was submitted. */
export function isPreSubmissionNetworkError(code: string | undefined): boolean {
  return Boolean(
    code &&
    (PRE_SUBMISSION_NETWORK_ERROR_CODES.has(code) ||
      code.startsWith('ERR_TLS_') ||
      code.startsWith('ERR_SSL_')),
  );
}
