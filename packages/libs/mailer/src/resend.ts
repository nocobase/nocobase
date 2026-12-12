import { mailErrorCode as providerErrorCode } from './error.js';
import {
  Resend,
  type Response as ResendResponse,
  type ErrorResponse,
} from 'resend';
import {
  MailExecutions,
  runMailExecution,
  type MailExecutionLimits,
} from './execution.js';
import { validateResendProviderConfig } from './config.js';
import type {
  EmailMessage,
  MailResult,
  MailError,
  MailSendOptions,
  MailTransport,
  ResendProviderConfig,
} from './types.js';

/**
 * The SDK's default error handler prints provider bodies in development, follows redirects and turns an error answer
 * that is not JSON, such as a proxy's 502 page, into an unknown submission.
 */
class PrivateResend extends Resend {
  public override async fetchRequest<T>(
    path: string,
    options?: RequestInit,
  ): Promise<ResendResponse<T>> {
    let response: globalThis.Response;
    try {
      // A redirect would resend the API key and the message to another address.
      response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        redirect: 'manual',
      });
    } catch {
      return {
        data: null,
        error: {
          name: 'application_error',
          statusCode: null,
          message: 'Resend request failed.',
        },
        headers: null,
      };
    }
    const headers = Object.fromEntries(response.headers.entries());
    if (!response.ok) {
      // The body is not kept: an error answer can quote the message.
      const body = await readJson(response);
      const name: unknown =
        body && typeof body === 'object'
          ? Reflect.get(body, 'name')
          : undefined;
      return {
        data: null,
        error: {
          name:
            typeof name === 'string' && RESEND_ERROR_CODES.has(name)
              ? (name as ErrorResponse['name'])
              : 'application_error',
          statusCode: response.status,
          message: 'Resend request failed.',
        },
        headers,
      };
    }
    const body = await readJson(response);
    // A success answer that is not a JSON object, such as `null`, is unreadable like one that is not JSON.
    if (!body || typeof body !== 'object')
      return {
        data: null,
        error: {
          name: 'application_error',
          statusCode: null,
          message: 'Resend request failed.',
        },
        headers,
      };
    return { data: body as T, error: null, headers };
  }
}

async function readJson(response: globalThis.Response): Promise<unknown> {
  try {
    return JSON.parse(await response.text()) as unknown;
  } catch {
    return undefined;
  }
}

export function createResendTransport(
  config: ResendProviderConfig,
  limits?: MailExecutionLimits,
): MailTransport {
  validateResendProviderConfig(config);
  const client = new PrivateResend(config.apiKey);
  const executions = MailExecutions.forTransport(limits);
  let closing: Promise<void> | undefined;
  return {
    async send(
      message: EmailMessage,
      options: MailSendOptions = {},
    ): Promise<MailResult> {
      return runMailExecution(
        executions,
        async (deadline): Promise<MailResult> => {
          const requestOptions = {
            idempotencyKey: options.idempotencyKey,
            signal: options.signal
              ? AbortSignal.any([options.signal, deadline])
              : deadline,
          };
          try {
            const envelope = {
              from: message.from ?? config.from,
              to: typeof message.to === 'string' ? message.to : [...message.to],
              subject: message.subject,
              replyTo: message.replyTo ?? config.replyTo,
            };
            // An HTML-only message has no text part rather than an empty one.
            const result = await client.emails.send(
              message.html !== undefined && !message.text
                ? { ...envelope, html: message.html }
                : {
                    ...envelope,
                    text: message.text ?? '',
                    ...(message.html === undefined
                      ? {}
                      : { html: message.html }),
                  },
              requestOptions,
            );
            if (!result.error)
              return { status: 'accepted', providerMessageId: result.data.id };
            return resendFailure(
              result.error,
              parseRetryAfter(result.headers?.['retry-after']),
            );
          } catch (error) {
            return thrownFailure(error);
          }
        },
        options,
        () => closing !== undefined,
      );
    },
    close() {
      closing ??= (async () => {
        const failures: unknown[] = [];
        try {
          executions.stop();
        } catch (error) {
          failures.push(error);
        }
        try {
          await executions.wait();
        } catch (error) {
          failures.push(error);
        }
        if (failures.length)
          throw new AggregateError(
            failures,
            'Resend transport shutdown failed.',
          );
      })();
      return closing;
    },
  };
}

function resendFailure(
  error: ErrorResponse,
  retryAfterMs: number | undefined,
): MailResult {
  if (error.name === 'application_error' && error.statusCode === null) {
    return {
      status: 'submission_unknown',
      error: {
        code: safeErrorCode(error.name),
        category: 'network',
        message: 'Resend request failed.',
      },
    };
  }
  const category = resendErrorCategory(error);
  const disposition = resendDisposition(error);
  return {
    status: 'failed',
    disposition,
    error: {
      code: safeErrorCode(error.name),
      category,
      message: 'Resend request failed.',
    },
    ...(disposition === 'same_provider' && retryAfterMs !== undefined
      ? { retryAfterMs }
      : {}),
  };
}

/** `Retry-After` in seconds or as an HTTP date. */
function parseRetryAfter(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

function resendErrorCategory(error: ErrorResponse): MailError['category'] {
  // An answer without a Resend error body, such as a proxy's page, is classified by its status.
  if (error.name === 'application_error' && error.statusCode !== null) {
    if (error.statusCode === 401 || error.statusCode === 403)
      return 'authentication';
    if (error.statusCode === 429) return 'rate_limit';
    if (error.statusCode >= 300 && error.statusCode < 400)
      return 'configuration';
  }
  if (
    error.name === 'rate_limit_exceeded' ||
    error.name === 'monthly_quota_exceeded' ||
    error.name === 'daily_quota_exceeded'
  )
    return 'rate_limit';
  if (
    error.name === 'missing_api_key' ||
    error.name === 'restricted_api_key' ||
    error.name === 'invalid_api_key' ||
    error.name === 'invalid_access' ||
    error.name === 'security_error'
  )
    return 'authentication';
  if (error.name === 'invalid_from_address' || error.name === 'invalid_region')
    return 'configuration';
  if (
    error.name === 'application_error' ||
    error.name === 'internal_server_error'
  )
    return 'provider';
  if (
    error.name === 'validation_error' ||
    error.name === 'invalid_parameter' ||
    error.name === 'missing_required_field' ||
    error.name === 'invalid_attachment' ||
    error.name === 'invalid_idempotency_key' ||
    error.name === 'invalid_idempotent_request'
  )
    return 'content';
  return 'provider';
}

function resendDisposition(error: ErrorResponse): 'never' | 'same_provider' {
  if (error.statusCode === 429 || (error.statusCode ?? 0) >= 500)
    return 'same_provider';
  if (error.name === 'concurrent_idempotent_requests') return 'same_provider';
  return 'never';
}

function thrownFailure(error: unknown): MailResult {
  const message = 'Resend request failed.';
  const code = providerErrorCode(error);
  if (code === 'ETIMEDOUT' || code === 'ECONNRESET' || code === 'EPIPE') {
    return {
      status: 'submission_unknown',
      error: { code, category: 'timeout', message },
    };
  }
  return {
    status: 'failed',
    disposition: 'same_provider',
    error: { code, category: 'network', message },
  };
}

const RESEND_ERROR_CODES = new Set<string>([
  'invalid_idempotency_key',
  'validation_error',
  'missing_api_key',
  'restricted_api_key',
  'invalid_api_key',
  'not_found',
  'method_not_allowed',
  'invalid_idempotent_request',
  'concurrent_idempotent_requests',
  'invalid_attachment',
  'invalid_from_address',
  'invalid_access',
  'invalid_parameter',
  'invalid_region',
  'missing_required_field',
  'monthly_quota_exceeded',
  'daily_quota_exceeded',
  'rate_limit_exceeded',
  'security_error',
  'application_error',
  'internal_server_error',
]);

function safeErrorCode(name: string): string | undefined {
  return RESEND_ERROR_CODES.has(name) ? name : undefined;
}
