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
  return requestError(error, code, 'Microsoft request failed.');
}

export function errorResult(error: unknown, code: string): MailProviderError {
  return error instanceof ProviderRequestError
    ? error.providerError
    : unknownError(error, code);
}

export function invalidPushNotification<T>(): MailProviderResult<T> {
  return failure(
    'MICROSOFT_PUSH_NOTIFICATION_INVALID',
    'Microsoft Graph push notification payload is invalid.',
    'provider',
    false,
  );
}
