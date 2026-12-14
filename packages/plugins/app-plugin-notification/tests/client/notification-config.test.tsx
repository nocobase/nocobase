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
import { actionAccess, pageAccess } from '@nocobase/app-client/plugins';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ConfigSectionLink } from '../../client/components/config-section-link.js';
import NotificationConfigSection from '../../client/config/notification-config-section.js';
import { summarizeChannel } from '../../client/config/register.js';
import notification from '../../client/index.js';

const NAMESPACE = '@nocobase/app-plugin-notification';

// The grants the caller holds, each a check as `pageAccess` / `actionAccess` build it.
const permission = vi.hoisted(() => ({ grants: [] as unknown[] }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: (check: unknown) => ({
    can: permission.grants.some(
      (grant) => JSON.stringify(grant) === JSON.stringify(check),
    ),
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
  reserved: [],
  protected: ['inbox'],
  variants: { email: {}, 'feishu-webhook': {} },
} as unknown as ConfigNamedEntryGroupView;

const leaf = (path: string, value: unknown, pendingValue?: unknown) =>
  ({
    path,
    value,
    ...(pendingValue !== undefined ? { pendingValue } : {}),
  }) as ConfigItemView;

const PAGE = pageAccess('settings.config');
const READ = actionAccess('config.application', 'read');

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
    expect(variants.every(({ icon }) => icon !== undefined)).toBe(true);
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
    expect(summary('feishu-webhook', { webhookUrl: '[redacted]' })).toBe(
      'Webhook',
    );
    expect(
      summary('dingtalk-webhook', {
        webhookUrl: '[redacted]',
        secret: '[redacted]',
        enabled: false,
      }),
    ).toBe('Webhook · HMAC-SHA256 · enabled: false');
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
        // Removed and waiting for a restart: still the email channel it runs as.
        leaf('notification.channels.old.type', 'email', null),
        leaf('notification.channels.old.mailer', 'system', null),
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
    expect(screen.getByText('card ops,old')).toBeVisible();
    expect(builtIn.queryByText('old')).toBe(null);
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

  it('takes a channel from the first segment only, skipping reserved names and inherited variant keys', async () => {
    const props = {
      section: 'notification',
      items: [
        leaf('notification.channels.inbox.type', 'in-app'),
        // A nested field named like the discriminator belongs to `ops`, not to a channel `ops.nested`.
        leaf('notification.channels.ops.type', 'feishu-webhook'),
        leaf('notification.channels.ops.nested.type', 'email'),
        leaf('notification.channels.default', 'inbox'),
        // A type named like an Object.prototype key has no form.
        leaf('notification.channels.odd.type', 'constructor'),
      ],
      namedEntries: [{ ...CHANNELS, reserved: ['default'] }],
      ui: {
        NamedEntriesCard: ({ entryNames }: ConfigNamedEntriesCardProps) => (
          <p>{`card ${entryNames?.join(',')}`}</p>
        ),
        EntryDialog: () => null,
        ItemList: () => null,
      },
    } as unknown as ConfigSectionComponentProps;
    await renderWithApp(<NotificationConfigSection {...props} />, {
      plugins: [notification()],
      namespace: NAMESPACE,
      // `constructor` has no label of its own and is shown by its id.
      strictTranslations: false,
    });
    expect(screen.getByText('card ops')).toBeVisible();
    const names = [
      ...document.querySelectorAll<HTMLElement>('[data-builtin-channel]'),
    ].map((element) => element.dataset.builtinChannel);
    expect(names).toEqual(['inbox', 'odd']);
  });

  it('links to the section only when the configuration plugin is installed and its page and settings may be read', async () => {
    permission.grants = [PAGE, READ];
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

  it.each([
    ['the page alone', [PAGE]],
    ['reading the settings alone', [READ]],
  ])('offers no link to a caller with %s', async (_, grants) => {
    permission.grants = grants;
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
    expect(screen.queryByRole('link')).toBe(null);
  });

  it('offers no link without the configuration plugin', async () => {
    permission.grants = [PAGE, READ];
    await renderWithApp(
      <ConfigSectionLink section='notification'>
        Configure channels
      </ConfigSectionLink>,
      { namespace: NAMESPACE },
    );
    expect(screen.queryByRole('link')).toBe(null);
  });
});
