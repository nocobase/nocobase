import type { EmailChannelConfig, MailTransport } from './types.js';
import type { MailExecutionLimits } from './execution.js';
import { createSmtpTransport } from './smtp.js';
import { createResendTransport } from './resend.js';

export * from './types.js';
export * from './config.js';
export * from './execution.js';
export { createSmtpTransport, createResendTransport };

export function createMailTransport(
  config: EmailChannelConfig,
  limits?: MailExecutionLimits,
): MailTransport {
  return config.provider === 'smtp'
    ? createSmtpTransport(config, limits)
    : createResendTransport(config, limits);
}
