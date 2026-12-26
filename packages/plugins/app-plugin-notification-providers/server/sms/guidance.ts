import type {
  ChannelErrorGuidance,
  ChannelErrorInput,
} from '@nocobase/app-plugin-notification';

import {
  errorGuidance,
  errorGuidanceKey,
  type ErrorGuidanceKey,
} from '../error-guidance.js';
import type { SmsErrorCode } from './errors.js';

const codes: Readonly<Record<SmsErrorCode, ErrorGuidanceKey>> = {
  SMS_SIGNATURE_INVALID: 'sms.signatureInvalid',
  SMS_TEMPLATE_INVALID: 'sms.templateInvalid',
  SMS_PARAMS_INVALID: 'sms.paramsInvalid',
  SMS_INVALID_PHONE: 'sms.invalidPhone',
  SMS_AUTH_FAILED: 'sms.authFailed',
  SMS_REGION_NOT_ALLOWED: 'sms.regionNotAllowed',
  SMS_ENDPOINT_INVALID: 'sms.endpointInvalid',
  SMS_INSUFFICIENT_BALANCE: 'sms.insufficientBalance',
  SMS_RATE_LIMITED: 'sms.rateLimited',
  SMS_PROVIDER_UNAVAILABLE: 'sms.providerUnavailable',
  SMS_ABORTED: 'sms.aborted',
  SMS_REJECTED: 'sms.rejected',
};

/** Every provider reports `SMS_ERROR_CODES`, so a code outside them has no guidance here. */
export function describeSmsError(
  error: ChannelErrorInput,
): ChannelErrorGuidance | undefined {
  return errorGuidance(errorGuidanceKey(error, { codes }));
}
