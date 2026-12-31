import type { MailResult, MailSendView } from '@nocobase/app-server/mailers';
import type {
  NotificationService,
  NotificationTemplateChannel,
} from '@nocobase/notification';
import {
  escapeHtml,
  sendTemplateMail,
  type TemplateMailRoute,
} from './template-mail.js';
import type { EmailMessage } from '@nocobase/mailer';

import locales from './locales/index.js';
import type { AccountEmailTexts } from './locales/en-US.js';

/** The language used when the request's own has no email text. */
const BASE_EMAIL_LOCALE = 'en-US';

/** The built-in password reset or email verification message, in one language. */
export async function accountEmail(
  kind: keyof AccountEmailTexts,
  data: { readonly user: { readonly email: string }; readonly url: string },
  appName: string,
  locale?: string,
): Promise<EmailMessage> {
  const load =
    locale && Object.hasOwn(locales, locale)
      ? locales[locale]
      : locales[BASE_EMAIL_LOCALE];
  const { default: resource } = (await load()) as {
    default: AccountEmailTexts;
  };
  const texts = resource[kind];
  const fill = (text: string): string =>
    text.replaceAll('{{app}}', () => appName);
  const intro = fill(texts.intro);
  return {
    to: data.user.email,
    subject: fill(texts.subject),
    text: `${intro}\n${data.url}\n\n${texts.ignore}`,
    html: `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(data.url)}">${escapeHtml(texts.action)}</a></p><p>${escapeHtml(texts.ignore)}</p>`,
  };
}

const templates = {
  passwordResetEmail: 'auth.password-reset',
  emailVerificationEmail: 'auth.email-verification',
} as const;

export interface AccountSender extends MailSendView {
  notificationRoute?(): TemplateMailRoute | undefined;
}

export async function sendAccountEmail(
  sender: AccountSender,
  kind: keyof AccountEmailTexts,
  data: { user: { email: string }; url: string },
  app: string,
  locale?: string,
  signal?: AbortSignal,
): Promise<MailResult> {
  const route = sender.notificationRoute?.();
  if (!route)
    return sender.send(await accountEmail(kind, data, app, locale), { signal });
  return sendTemplateMail(
    route,
    sender,
    data.user.email,
    templates[kind],
    locale ?? BASE_EMAIL_LOCALE,
    { app, url: data.url },
    signal,
  );
}

export async function registerAccountTemplates(
  notifications: NotificationService,
  channel: () => NotificationTemplateChannel,
): Promise<() => void> {
  const resources = await Promise.all(
    Object.entries(locales).map(
      async ([locale, load]) =>
        [
          locale,
          ((await load()) as { default: AccountEmailTexts }).default,
        ] as const,
    ),
  );
  const releases: Array<() => void> = [];
  const release = () => releases.splice(0).forEach((dispose) => dispose());
  const contributor = '@nocobase/app-plugin-authentication';
  const text = (key: string, defaultValue: string) => ({
    ns: contributor,
    key: 'accountMail.' + key,
    defaultValue,
  });
  try {
    for (const kind of [
      'passwordResetEmail',
      'emailVerificationEmail',
    ] as const) {
      const reset = kind === 'passwordResetEmail';
      const name = reset
        ? text('reset', 'Password reset')
        : text('verify', 'Email verification');
      releases.push(
        notifications.templates.register({
          id: templates[kind],
          contributor,
          contributorLabel: {
            ns: contributor,
            key: 'settings.title',
            defaultValue: 'Authentication',
          },
          category: text('category', 'Accounts'),
          categoryKey: 'accounts',
          name,
          trigger: reset
            ? text('request', 'A user requests a password reset.')
            : text(
                'signup',
                'A user signs up or requests a verification link.',
              ),
          recipients: text('recipient', 'Account email address'),
          businessRule: text(
            'rule',
            'Sent directly when the built-in sender is enabled.',
          ),
          languagePolicy: text(
            'language',
            'Request language, with English as the fallback.',
          ),
          deliveryMode: 'direct-only',
          channels: () => [channel()],
          variables: [
            { name: 'app', description: text('app', 'Application name') },
            { name: 'url', description: text('url', 'One-time link') },
          ],
          defaults: Object.fromEntries(
            resources.map(([locale, resource]) => {
              const { subject, intro, ignore } = resource[kind];
              return [
                locale,
                { title: subject, body: intro + '\n{{url}}\n\n' + ignore },
              ];
            }),
          ),
          sample: {
            app: 'Sample workspace',
            url: 'https://example.invalid/' + templates[kind] + '/synthetic',
          },
        }),
      );
    }
  } catch (error) {
    release();
    throw error;
  }
  return release;
}
