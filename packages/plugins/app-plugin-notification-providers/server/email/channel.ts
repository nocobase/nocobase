import type { ValidatedChannelMessage } from '@nocobase/app-plugin-notification';
import { type NotificationChannelDefinition } from '@nocobase/app-plugin-notification';

import type {
  EmailChannelConfig,
  EmailMessage,
  EmailRecipient,
  PreparedEmailMessage,
} from './types.js';

export function validateEmailMessage(
  value: unknown,
): ValidatedChannelMessage<EmailMessage, EmailRecipient> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Email message is required.');
  for (const key of Object.keys(value)) {
    if (
      ![
        'to',
        'subject',
        'text',
        'html',
        'from',
        'replyTo',
        'actionUrl',
      ].includes(key)
    )
      throw new Error(`Unsupported Email message field "${key}".`);
  }
  const message = value as EmailMessage;
  const addresses = typeof message.to === 'string' ? [message.to] : message.to;
  if (
    !Array.isArray(addresses) ||
    !addresses.length ||
    addresses.some(
      (address: unknown) => typeof address !== 'string' || !isEmail(address),
    )
  )
    throw new Error('Email to must contain valid email addresses.');
  if (
    typeof message.subject !== 'string' ||
    !message.subject.trim() ||
    (message.text !== undefined && typeof message.text !== 'string') ||
    (message.html !== undefined && typeof message.html !== 'string') ||
    (!message.text?.trim() && !message.html?.trim())
  )
    throw new Error('Email subject and text or html are required.');
  for (const key of ['from', 'replyTo'] as const)
    if (
      message[key] !== undefined &&
      (typeof message[key] !== 'string' || !isEmail(message[key]))
    )
      throw new Error(`Email ${key} must be an email address.`);
  return {
    message: {
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      from: message.from,
      replyTo: message.replyTo,
    },
    recipients: addresses.map((address: string) => ({ address })),
  };
}

export async function prepareEmailMessage(input: {
  readonly deliveryId: string;
  readonly notificationId: string;
  readonly recipient: EmailRecipient;
  readonly message: EmailMessage;
  readonly signal: AbortSignal;
}): Promise<PreparedEmailMessage> {
  return { to: input.recipient.address, content: input.message };
}

/** @deprecated Use registerChannelType(SmtpChannel) or registerChannelType(ResendChannel) instead. */
export function createEmailChannelDefinition(): NotificationChannelDefinition<
  EmailChannelConfig,
  EmailRecipient,
  EmailMessage,
  PreparedEmailMessage
> {
  return {
    type: 'email',
    async createChannel() {
      return {
        type: 'email',
        validateMessage: validateEmailMessage,
        prepare: prepareEmailMessage,
      };
    },
  };
}

const ADDRESS = /^[^\s@<>]+@[^\s@<>]+$/;
/** A display name followed by an address in angle brackets, such as `Jane Doe <jane@example.com>`. */
const NAMED_ADDRESS = /^[^<>\r\n]*<([^<>]+)>$/;

/** A bare address or one with a display name, as SMTP and Resend both accept. */
function isEmail(value: string): boolean {
  if (value.length > 320) return false;
  const trimmed = value.trim();
  if (trimmed !== value) return false;
  return ADDRESS.test(NAMED_ADDRESS.exec(trimmed)?.[1] ?? trimmed);
}

/** Recipient and message of every email channel; the sending provider comes from configuration. */
export interface EmailNotificationSchema {
  readonly recipient: EmailRecipient;
  readonly message: EmailMessage;
}

declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    email: EmailNotificationSchema;
    smtp: EmailNotificationSchema;
    resend: EmailNotificationSchema;
  }
}
