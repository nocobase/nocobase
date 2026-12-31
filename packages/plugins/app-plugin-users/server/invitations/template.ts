import {
  notificationServiceToken,
  renderTemplateText,
} from '@nocobase/notification';
import type { UsersResource } from '../locales/en-US.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { MailersConfig } from '@nocobase/app-server/mailers';
import type { UsersConfig } from '../tokens.js';
import locales from '../locales/index.js';
import { formatInvitationDate } from './mail.js';
import { describeInvitationEmailChannel } from './channel.js';

/** Administrator-facing text, translated in the browser from this plugin's client locales. */
function text(
  key: string,
  defaultValue: string,
): { ns: string; key: string; defaultValue: string } {
  return {
    ns: '@nocobase/app-plugin-users',
    key: `notificationTemplates.invitation.${key}`,
    defaultValue,
  };
}

/** Notification remains optional for standalone Users hosts. No sender is created for this directory. */
export async function registerInvitationTemplate(
  app: AppPluginApplication,
): Promise<(() => void) | undefined> {
  if (!app.container.has(notificationServiceToken)) return;
  const sample = {
    app: 'Sample workspace',
    inviter: 'Sample administrator',
    items: '{{items}}',
    date: '{{date}}',
    url: 'https://example.invalid/invitation/synthetic',
  };
  const examples: Record<string, { items: string; date: string }> = {};
  const defaults = Object.fromEntries(
    await Promise.all(
      Object.entries(locales).map(async ([locale, load]) => {
        const { subject, intro, validity, summary } = (
          (await load()) as { default: UsersResource }
        ).default.invitationEmail;
        examples[locale] = {
          items: renderTemplateText(summary, { items: 'Sample member role' }),
          date: formatInvitationDate(new Date('2030-01-02T12:00:00Z'), locale),
        };
        return [
          locale,
          {
            title: subject,
            body: [intro, '{{items}}', validity, '{{url}}'].join('\n'),
          },
        ] as const;
      }),
    ),
  );
  return app.container.resolve(notificationServiceToken).templates.register({
    deliveryMode: 'direct-only',
    defaults,
    sample,
    content: ({ locale, data, template }) => {
      // Only the synthetic preview needs localized values. Never expand placeholders in a sender's data.
      if (data !== sample) return template!;
      return {
        title: renderTemplateText(template!.title, examples[locale]),
        body: renderTemplateText(template!.body, examples[locale]),
      };
    },
    id: 'users.invitation',
    contributor: '@nocobase/app-plugin-users',
    contributorLabel: text('contributor', 'Users'),
    // The settings list groups translated categories by namespace and key.
    category: {
      ns: '@nocobase/app-plugin-authentication',
      key: 'accountMail.category',
      defaultValue: 'Accounts',
    },
    name: text('name', 'User invitation'),
    trigger: text(
      'trigger',
      'An administrator invites someone, or resends an invitation, with email selected.',
    ),
    recipients: text(
      'recipients',
      'The person being invited, at the email address entered for them.',
    ),
    businessRule: text(
      'businessRule',
      'Sent every time an invitation is created or resent with email selected. There is no separate switch to turn it off.',
    ),

    languagePolicy: text(
      'languagePolicy',
      "Written in one language, chosen when inviting: the inviter's interface language unless another is picked. Resending keeps it. If that language has no email text, the email shows the application's default language and English.",
    ),
    variables: [
      { name: 'app', description: text('variables.app', 'Application name') },
      {
        name: 'inviter',
        description: text(
          'variables.inviter',
          'Name of the person who sent the invitation',
        ),
      },
      {
        name: 'items',
        description: text(
          'variables.items',
          'Roles or access the invitation grants',
        ),
      },
      {
        name: 'date',
        description: text(
          'variables.date',
          "When the invitation expires, in the email's language and in UTC",
        ),
      },
      {
        name: 'url',
        description: text(
          'variables.url',
          'Link for accepting the invitation; the preview uses a fake link',
        ),
      },
    ],
    channels: () => [
      {
        ...describeInvitationEmailChannel({
          invitations: app.config.get<UsersConfig>('users')?.invitations,
          mailers: app.config.get<MailersConfig>('mailers'),
          channels: app.config.get<{
            channels?: Readonly<Record<string, { enabled?: boolean }>>;
          }>('notification')?.channels,
        }),
        label: text('channel', 'Invitation email sender'),
        typeLabel: {
          ns: '@nocobase/app-plugin-notification',
          key: 'templates.channelTypes.email',
          defaultValue: 'Email',
        },
      },
    ],
  });
}
