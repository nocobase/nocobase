import type { MailResult, MailSendView } from '@nocobase/app-server/mailers';
import type { NotificationService } from '@nocobase/notification';

/** Only reference channels can share a named mailer. An omitted reference follows the current default. */
export function matchingEmailChannel(
  channels: Readonly<Record<string, unknown>> | undefined,
  mailer: string | undefined,
  defaultMailer: string | undefined,
): string | undefined {
  if (!mailer) return;
  return Object.entries(channels ?? {}).find(([, value]) => {
    if (!value || typeof value !== 'object') return false;
    const {
      type,
      provider,
      enabled,
      mailer: reference,
    } = value as Record<string, unknown>;
    return (
      (enabled === undefined || enabled === true) &&
      (type ?? provider) === 'email' &&
      (provider === undefined || provider === 'email') &&
      (reference ?? defaultMailer) === mailer
    );
  })?.[0];
}

export interface TemplateMailRoute {
  readonly notifications: NotificationService;
  readonly channel?: string;
}

/** Account and invitation links are never queued. Do not retry a failed direct submission on another transport. */
export async function sendTemplateMail(
  { notifications, channel }: TemplateMailRoute,
  sender: MailSendView | undefined,
  email: string,
  template: string,
  locale: string,
  data: Readonly<Record<string, string>> & { url: string },
  signal?: AbortSignal,
): Promise<MailResult> {
  if (channel) {
    const { results } = await notifications.sendDirect({
      ...(signal && { signal }),
      to: { channel, recipients: [email], locale },
      template,
      data,
      target: { type: 'url', url: data.url },
    });
    if (results.length === 1 && results[0].status === 'accepted')
      return { status: 'accepted' };
    const error = {
      category: 'provider' as const,
      message: 'Email submission was not confirmed.',
    };
    return results.some((result) => result.status === 'submission_unknown')
      ? { status: 'submission_unknown', error }
      : { status: 'failed', disposition: 'never', error };
  }
  if (!sender) throw new Error('No mail sender is configured.');
  const { title, body } = await notifications.templates.render({
    template,
    locale,
    data,
    channelType: 'email',
  });
  return sender.send(
    {
      to: email,
      subject: title,
      text: body.includes(data.url) ? body : body + '\n\n' + data.url,
      html:
        '<p>' +
        escapeHtml(body).replaceAll('\n', '<br>') +
        '</p><p><a href="' +
        escapeHtml(data.url) +
        '">' +
        escapeHtml(title) +
        '</a></p>',
    },
    { signal },
  );
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
