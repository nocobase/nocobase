import type { ValidatedChannelMessage } from '@nocobase/app-plugin-notification';
import { type NotificationChannelDefinition } from '@nocobase/app-plugin-notification';

import type {
  EmailChannelConfig,
  EmailMessage,
  EmailRecipient,
  PreparedEmailMessage,
} from './types.js';

/**
 * Checks an email message. Every address names exactly one mailbox; `bareOnly` also refuses a display name, for the
 * legacy handler, whose deliveries the log files under the whole address.
 */
export function validateEmailMessage(
  value: unknown,
  bareOnly = false,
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
      (address: unknown) =>
        typeof address !== 'string' || !isEmail(address, bareOnly),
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
      (typeof message[key] !== 'string' || !isEmail(message[key], bareOnly))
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
        // The notification core files a legacy delivery under its whole address, so a display name would reach the
        // delivery log unmasked; only bare addresses are accepted here, as before display names were supported.
        validateMessage: (value: unknown) => validateEmailMessage(value, true),
        prepare: prepareEmailMessage,
      };
    },
  };
}

/** One mailbox: no list, group, comment, quote or route characters a parser could split on. */
const ADDRESS = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+$/;
/**
 * One mailbox with a display name: either quoted, as in `"Doe, Jane" <jane@example.com>`, or plain words without any
 * character that starts another address, a group or a comment, as in `Jane Doe <jane@example.com>`.
 */
const NAMED_ADDRESS =
  /^(?:"(?:[^"\\\r\n]|\\[^\r\n])*"|[^",;:@<>()[\]\\\r\n]*)\s*<([^<>]+)>$/;

/**
 * Exactly one address, bare or with a display name, as SMTP and Resend both accept. A value an address-list parser
 * would read as several recipients, such as `a@example.com, Team <b@example.com>`, is refused.
 */
function isEmail(value: string, bareOnly: boolean): boolean {
  if (value.length > 320 || value.trim() !== value) return false;
  return ADDRESS.test(bareOnly ? value : emailMailbox(value));
}

/**
 * The bare mailbox of an address: `jane@example.com` for `Jane Doe <jane@example.com>` and for
 * `"Doe, Jane" <jane@example.com>`, and a bare address as it is. The delivery log files and masks a delivery under it,
 * so a display name never reaches the log; sending keeps the whole address.
 */
export function emailMailbox(address: string): string {
  const named = NAMED_ADDRESS.exec(address);
  return named ? named[1] : address;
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
