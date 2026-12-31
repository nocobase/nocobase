import type {
  MailProviderError,
  MailProviderResult,
} from '../../shared/mail.js';

export function requestError(
  error: unknown,
  code: string,
  fallback: string,
): MailProviderError {
  if (
    error instanceof SyntaxError ||
    (error instanceof Error &&
      error.message.includes('response exceeded the size limit'))
  )
    return {
      code: 'MAIL_CONTENT_INVALID',
      message: 'Mail content could not be decoded within the size limit.',
      category: 'content',
      retryable: false,
    };
  return {
    code,
    message: error instanceof Error ? error.message : fallback,
    category: 'network',
    retryable: true,
  };
}

export function contentPreparationError(
  error: unknown,
  code: string,
): MailProviderError {
  return {
    code,
    message:
      error instanceof Error
        ? error.message
        : 'Mail content preparation failed.',
    category: 'content',
    retryable: false,
  };
}

export class ProviderRequestError extends Error {
  public constructor(public readonly providerError: MailProviderError) {
    super(providerError.message);
  }
}

export function failure<T>(
  code: string,
  message: string,
  category: MailProviderError['category'],
  retryable: boolean,
): MailProviderResult<T> {
  return { ok: false, error: { code, message, category, retryable } };
}

export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}
