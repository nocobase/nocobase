import type { MailSender, MailSendOptions } from '@nocobase/app-server/mailers';
import { notificationProviderText } from '../i18n.js';
import type {
  ChannelCapabilities,
  ChannelContext,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelInstance,
  ChannelIssue,
  NotificationContent,
  ChannelPreparationInput,
  ChannelSendInput,
  ProviderSendResult,
  ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification';
import { composeEmail, resolveAccountAddresses } from './audience.js';
import {
  resolveNotificationTargetUrl,
  notificationPublicOrigin,
} from '@nocobase/app-plugin-notification';
import {
  emailMailbox,
  prepareEmailMessage,
  validateEmailMessage,
} from './channel.js';
import { describeEmailError } from './guidance.js';
import type {
  EmailMessage,
  EmailRecipient,
  PreparedEmailMessage,
} from './types.js';

/**
 * How long before the delivery's deadline a message still waiting for a free connection gives up. The notification
 * engine records an unknown result at the deadline itself; giving up earlier lets a message that was never submitted
 * come back as retryable instead.
 */
export const MAIL_START_MARGIN_MS = 1_000;

/** The send options of one delivery attempt. */
export function mailSendOptions(input: {
  readonly deliveryId: string;
  readonly signal: AbortSignal;
  readonly deadline?: string;
}): MailSendOptions {
  const deadline = input.deadline ? Date.parse(input.deadline) : Number.NaN;
  // With less time left than twice the margin, half of what is left keeps a free slot usable.
  const margin = Math.min(
    MAIL_START_MARGIN_MS,
    Math.max(0, (deadline - Date.now()) / 2),
  );
  return {
    idempotencyKey: input.deliveryId,
    signal: input.signal,
    ...(Number.isFinite(deadline) ? { startBy: deadline - margin } : {}),
  };
}

/** Resend keeps a submission's idempotency key for 24 hours; SMTP has no server-side equivalent. */
export const RESEND_CAPABILITIES: ChannelCapabilities = {
  idempotency: { supported: true, retentionMs: 24 * 60 * 60 * 1000 },
};

/**
 * Email message handling over an injected exclusive sender. The channel owns that sender and closes it with itself;
 * channel classes choose and create it in their constructors, the assembly boundary of registerChannelType().
 */
export class MailSenderChannel implements ChannelInstance<
  EmailMessage,
  EmailRecipient,
  PreparedEmailMessage
> {
  static describeError(
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return describeEmailError(error);
  }
  public readonly capabilities?: ChannelCapabilities;
  public constructor(
    private readonly sender: MailSender,
    capabilities: ChannelCapabilities | undefined,
    private readonly context: ChannelContext,
  ) {
    if (capabilities) this.capabilities = capabilities;
  }
  resolveExternalRecipients(
    addresses: readonly string[],
  ): readonly EmailRecipient[] {
    if (!addresses.length) return [];
    return validateEmailMessage({
      to: [...addresses],
      subject: 'Validation',
      text: 'Validation',
    }).recipients;
  }
  /** Each enabled person's account email address. */
  resolveUsers(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly EmailRecipient[]>> {
    return resolveAccountAddresses(this.context.container, userIds);
  }
  compose(
    content: NotificationContent,
    recipients: readonly EmailRecipient[],
  ): EmailMessage {
    const message = composeEmail(content, recipients);
    if (content.html) return message;
    const url = resolveNotificationTargetUrl(content.target, this.context);
    const link = url
      ? '<p><a href="' +
        escapeHtml(url) +
        '">' +
        escapeHtml(content.title) +
        '</a></p>'
      : '';
    return {
      ...message,
      text:
        content.body + (url && !content.body.includes(url) ? '\n\n' + url : ''),
      html:
        '<h1>' +
        escapeHtml(content.title) +
        '</h1><p>' +
        escapeHtml(content.body).replaceAll('\n', '<br>') +
        '</p>' +
        link,
    };
  }
  diagnose(): readonly ChannelIssue[] {
    return notificationPublicOrigin(this.context.publicOrigin)
      ? []
      : [
          {
            message: notificationProviderText(
              'issues.emailOrigin',
              'Set app.publicOrigin or APP_PUBLIC_ORIGIN to include links to this app in emails.',
            ),
          },
        ];
  }
  /** The bare mailbox, so the delivery log searches and masks it without the display name; sending keeps both. */
  recipientKey(recipient: EmailRecipient): string {
    return emailMailbox(recipient.address);
  }
  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<EmailMessage, EmailRecipient> {
    return validateEmailMessage(input);
  }
  prepare(
    input: ChannelPreparationInput<EmailMessage, EmailRecipient>,
  ): Promise<PreparedEmailMessage> {
    return prepareEmailMessage(input);
  }
  send(
    input: ChannelSendInput<PreparedEmailMessage>,
  ): Promise<ProviderSendResult> {
    return this.sender.send(
      { ...input.message.content, to: input.message.to },
      mailSendOptions(input),
    );
  }
  close(): Promise<void> {
    return this.sender.close();
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
