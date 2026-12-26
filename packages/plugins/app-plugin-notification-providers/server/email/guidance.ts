import type {
  ChannelErrorGuidance,
  ChannelErrorInput,
} from '@nocobase/app-plugin-notification';

import {
  errorGuidance,
  errorGuidanceKey,
  type ErrorGuidanceMap,
} from '../error-guidance.js';

/** SMTP and Resend codes do not overlap, so an email channel explains whichever its mailer uses. */
const guidance: ErrorGuidanceMap = {
  codes: {
    // SMTP
    EAUTH: 'email.authFailed',
    ESOCKET: 'email.connectionFailed',
    ECONNECTION: 'email.connectionFailed',
    ECONNREFUSED: 'email.connectionFailed',
    ECONNRESET: 'email.connectionFailed',
    EPIPE: 'email.connectionFailed',
    ETIMEDOUT: 'email.timeout',
    EABORT: 'email.timeout',
    MAIL_ABORTED: 'email.timeout',
    ETLS: 'email.tlsFailed',
    EDNS: 'email.hostNotFound',
    ENOTFOUND: 'email.hostNotFound',
    EAI_AGAIN: 'email.hostNotFound',
    EENVELOPE: 'email.addressRefused',
    EMESSAGE: 'email.contentRefused',
    // The mailer's own queue
    MAIL_QUEUE_FULL: 'email.rateLimited',
    MAIL_QUEUE_TIMEOUT: 'email.rateLimited',
    MAIL_QUEUE_ABORTED: 'email.rateLimited',
    // Resend
    missing_api_key: 'email.resendKeyInvalid',
    invalid_api_key: 'email.resendKeyInvalid',
    restricted_api_key: 'email.resendKeyInvalid',
    invalid_access: 'email.resendKeyInvalid',
    security_error: 'email.resendKeyInvalid',
    validation_error: 'email.resendDomain',
    invalid_from_address: 'email.resendDomain',
    daily_quota_exceeded: 'email.quotaExceeded',
    monthly_quota_exceeded: 'email.quotaExceeded',
    rate_limit_exceeded: 'email.rateLimited',
  },
  categories: {
    authentication: 'email.authFailed',
    network: 'email.connectionFailed',
    timeout: 'email.timeout',
    recipient: 'email.addressRefused',
    content: 'email.contentRefused',
    rate_limit: 'email.rateLimited',
    provider: 'email.unavailable',
  },
};

export function describeEmailError(
  error: ChannelErrorInput,
): ChannelErrorGuidance | undefined {
  // Resend's general code, for a refused key as well as for a request that never reached it.
  if (error.code === 'application_error') {
    if (error.category === 'authentication')
      return errorGuidance('email.resendKeyInvalid');
    if (error.category === 'network' || error.category === 'timeout')
      return errorGuidance('email.resendUnreachable');
  }
  return errorGuidance(errorGuidanceKey(error, guidance));
}
