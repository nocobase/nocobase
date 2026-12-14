import { renderWithApp } from '@nocobase/app-testing/client';
import {
  configFormRegistryToken,
  type ConfigEntryDialogProps,
  type ConfigFormRegistry,
  type ConfigItemView,
  type ConfigNamedEntriesCardProps,
  type ConfigNamedEntryGroupView,
  type ConfigSectionComponentProps,
  type ConfigSectionRegistration,
  type ConfigVariantRegistration,
} from '@nocobase/app-client/config';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ConfigSectionLink } from '../../client/components/config-section-link.js';
import NotificationConfigSection from '../../client/config/notification-config-section.js';
import { summarizeChannel } from '../../client/config/register.js';
import notification from '../../client/index.js';

const NAMESPACE = '@nocobase/app-plugin-notification';

const permission = vi.hoisted(() => ({ can: true }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: permission.can,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

function recordingRegistry() {
  const sections: ConfigSectionRegistration[] = [];
  const variants: ConfigVariantRegistration[] = [];
  const registry: ConfigFormRegistry = {
    categories: { register: () => () => undefined, list: () => [] },
    sections: {
      register: (entry) => (sections.push(entry), () => undefined),
      get: () => undefined,
    },
    variants: {
      register: (entry) => (variants.push(entry), () => undefined),
      get: () => undefined,
    },
  };
  return { registry, sections, variants };
}

const CHANNELS = {
  path: 'notification.channels',
  section: 'notification',
  discriminator: 'type',
  protected: ['inbox'],
  variants: { email: {}, 'feishu-webhook': {} },
} as unknown as ConfigNamedEntryGroupView;

const leaf = (path: string, value: unknown) =>
  ({ path, value }) as ConfigItemView;

describe('notification in Application configuration', () => {
  it('registers the section under Business, lazily, with every channel type the server offers', async () => {
    const { registry, sections, variants } = recordingRegistry();
    await renderWithApp(<p>app</p>, {
      plugins: [notification()],
      namespace: NAMESPACE,
      services: (app) =>
        app.container.instance(configFormRegistryToken, registry),
    });
    expect(sections).toEqual([
      expect.objectContaining({
        section: 'notification',
        category: 'business',
      }),
    ]);
    expect(typeof (await sections[0]!.lazy!()).default).toBe('function');
    expect(variants.map(({ variant }) => variant)).toEqual([
      'email',
      'smtp',
      'resend',
      'sms',
      'feishu-webhook',
      'dingtalk-webhook',
      'wecom-webhook',
    ]);
    expect(variants.every(({ hint }) => hint !== undefined)).toBe(true);
  });

  it('summarizes a channel by its sender or templates, and a webhook by nothing', () => {
    const summary = (variant: string, values: Record<string, unknown>) =>
      summarizeChannel({
        path: 'notification.channels.x',
        name: 'x',
        variant,
        values,
      });
    expect(summary('email', { mailer: 'system' })).toBe('→ mailers.system');
    expect(
      summary('sms', {
        service: 'aliyun',
        signName: 'Acme',
        'templates.verification.templateId': 'SMS_1',
        'templates.alert.templateId': 'SMS_2',
      }),
    ).toBe('aliyun · Acme · verification, alert');
    expect(summary('feishu-webhook', { webhookUrl: '[redacted]' })).toBe('');
  });

  it('lists the built-in channels apart from the others, to view only', async () => {
    const dialogs: ConfigEntryDialogProps[] = [];
    const props = {
      section: 'notification',
      items: [
        leaf('notification.channels.inbox.type', 'in-app'),
        leaf('notification.channels.webPush.type', 'web-push'),
        leaf('notification.channels.ops.type', 'feishu-webhook'),
        leaf('notification.channels.ops.webhookUrl', '[redacted]'),
      ],
      namedEntries: [CHANNELS],
      ui: {
        NamedEntriesCard: ({ entryNames }: ConfigNamedEntriesCardProps) => (
          <p>{`card ${entryNames?.join(',')}`}</p>
        ),
        EntryDialog: (dialog: ConfigEntryDialogProps) => {
          dialogs.push(dialog);
          return null;
        },
        ItemList: () => null,
      },
    } as unknown as ConfigSectionComponentProps;
    await renderWithApp(<NotificationConfigSection {...props} />, {
      plugins: [notification()],
      namespace: NAMESPACE,
    });
    const builtIn = within(
      screen.getByRole('region', { name: 'Built-in channels' }),
    );
    expect(builtIn.getByText('In-app messages')).toBeVisible();
    expect(builtIn.getByText('Built in and protected')).toBeVisible();
    expect(builtIn.getByText('Browser push')).toBeVisible();
    expect(screen.getByText('card ops')).toBeVisible();
    fireEvent.click(
      within(
        document.querySelector<HTMLElement>('[data-builtin-channel="inbox"]')!,
      ).getByRole('button', { name: 'View' }),
    );
    expect(dialogs.at(-1)).toMatchObject({
      mode: 'view',
      name: 'inbox',
      open: true,
    });
  });

  it('links to the section only when the configuration plugin is installed and its page may be opened', async () => {
    await renderWithApp(
      <ConfigSectionLink section='notification'>
        Configure channels
      </ConfigSectionLink>,
      {
        namespace: NAMESPACE,
        services: (app) =>
          app.container.instance(
            configFormRegistryToken,
            recordingRegistry().registry,
          ),
      },
    );
    expect(
      screen.getByRole('link', { name: 'Configure channels' }),
    ).toHaveAttribute('href', '/settings/config?section=notification');
  });

  it('offers no link without the configuration plugin', async () => {
    await renderWithApp(
      <ConfigSectionLink section='notification'>
        Configure channels
      </ConfigSectionLink>,
      { namespace: NAMESPACE },
    );
    expect(screen.queryByRole('link')).toBe(null);
  });
});
