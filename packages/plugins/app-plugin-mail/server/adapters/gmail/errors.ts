import type {
  MailProviderError,
  MailProviderResult,
} from '../../../shared/mail.js';
import {
  failure,
  requestError,
  ProviderRequestError as BaseRequestError,
} from '../provider-errors.js';
export {
  contentPreparationError,
  failure,
  record,
} from '../provider-errors.js';

export class ProviderRequestError extends BaseRequestError {}

export function unknownError(error: unknown, code: string): MailProviderError {
  if (error instanceof Error && error.name === 'TimeoutError')
    return {
      code,
      message: error.message,
      category: 'timeout',
      retryable: true,
    };
  return requestError(error, code, 'Gmail request failed.');
}

export function errorResult(error: unknown, code: string): MailProviderError {
  return error instanceof ProviderRequestError
    ? error.providerError
    : unknownError(error, code);
}

export function invalidPushNotification<T>(): MailProviderResult<T> {
  return failure(
    'GMAIL_PUSH_NOTIFICATION_INVALID',
    'Gmail push notification payload is invalid.',
    'provider',
    false,
  );
}
