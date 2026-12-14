import { renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  configFormRegistryToken,
  type ConfigFormRegistry,
} from '@nocobase/app-client/config';
import { actionAccess, pageAccess } from '@nocobase/app-client/plugins';
import {
  MailSettingsView,
  useMailSettings,
} from '@nocobase/app-plugin-mail/client/mail-settings';
import { mailProviderNotes } from '../../client/features/settings/model.js';
import locales from '../../client/locales/index.js';
import { formatMailDateTime } from '../../client/lib/mail-format.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';
import type { MailSettingsOverview } from '../../client/mail-client.js';

const mail = vi.hoisted(() => ({
  getSettingsOverview: vi.fn(),
  listManagedAccounts: vi.fn(),
  listManagedAccountsPage: vi.fn(),
  listManagedSyncRunsPage: vi.fn(),
  listManagedSubmissionsPage: vi.fn(),
  retryManagedSyncRun: vi.fn(),
  cancelManagedSyncRun: vi.fn(),
  retryManagedSubmission: vi.fn(),
  cancelManagedSubmission: vi.fn(),
}));

vi.mock('../../client/runtime.js', () => ({ useMailClient: () => mail }));

// The grants the caller holds, each a check as `pageAccess` / `actionAccess` build it.
const configPage = vi.hoisted(() => ({ grants: [] as unknown[] }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: (check: unknown) => ({
    can: configPage.grants.some(
      (grant) => JSON.stringify(grant) === JSON.stringify(check),
    ),
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

type Provider = MailSettingsOverview['providers'][number];

const provider = (overrides: Partial<Provider>): Provider => ({
  name: 'company-imap',
  type: 'imap-smtp',
  label: 'IMAP / SMTP',
  connection: 'credentials',
  capabilities: { receive: true, send: true },
  source: 'config',
  accountCount: 2,
  attentionCount: 0,
  enabled: true,
  settings: { secrets: {} },
  ...overrides,
});

const setting = <T,>(value: T) => ({ value, source: 'default' as const });

const overview: MailSettingsOverview = {
  providers: [
    provider({}),
    provider({
      name: 'intranet-imap',
      settings: {
        imap: { host: 'mail.intra', port: 993, rejectUnauthorized: false },
        secrets: {},
      },
    }),
    provider({
      name: 'gmail',
      type: 'gmail',
      label: 'Gmail',
      connection: 'oauth',
      accountCount: 8,
      attentionCount: 2,
      settings: { clientId: 'id', secrets: { clientSecret: true } },
    }),
    provider({ name: 'legacy', enabled: false }),
  ],
  accounts: {
    total: 12,
    reauthorizationRequired: 2,
    suspended: 0,
    removing: 0,
  },
  runtime: {
    automaticSyncIntervalMinutes: setting(5),
    syncBatchSize: { value: 50, source: 'environment' },
    oauthCallbackUrl: setting('https://app.example.com/mail/oauth/callback'),
    oauthReturnUrl: setting('/me/mail'),
    pushWebhookUrl: setting(null),
    pushWebhookSecretConfigured: setting(false),
    jobs: setting(null),
    logRetentionDays: setting(90),
    credentialVault: setting('builtin'),
  },
};

const lina = {
  id: 'account-lina',
  userId: 'user-lina',
  ownerName: 'Lina',
  address: 'lina@example.com',
  provider: { type: 'imap-smtp', name: 'company-imap' },
  status: 'active',
};

function SettingsPage() {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const state = useMailSettings(t);
  return <MailSettingsView state={state} t={t} />;
}

const render = (route = '/', { configPlugin = false } = {}) =>
  renderWithApp(<SettingsPage />, {
    route,
    namespace: MAIL_PLUGIN_NS,
    namespaces: { [MAIL_PLUGIN_NS]: locales },
    // The application configuration plugin binds the registry; the page only checks that it is there.
    ...(configPlugin
      ? {
          services: (app) =>
            app.container.instance(
              configFormRegistryToken,
              {} as ConfigFormRegistry,
            ),
        }
      : {}),
  });

describe('[UI] Mail settings page', () => {
  beforeEach(() => {
    for (const mock of Object.values(mail)) mock.mockReset();
    mail.getSettingsOverview.mockResolvedValue(overview);
    mail.listManagedAccounts.mockResolvedValue([lina]);
    mail.listManagedAccountsPage.mockResolvedValue({
      items: [lina],
      total: 1,
      statusCounts: { active: 1 },
    });
    mail.listManagedSyncRunsPage.mockResolvedValue({ items: [], total: 0 });
    mail.listManagedSubmissionsPage.mockResolvedValue({ items: [], total: 0 });
  });

  it('keeps the other tabs usable when one request fails, and retries only that request', async () => {
    mail.listManagedAccountsPage
      .mockRejectedValueOnce(new Error('accounts down'))
      .mockResolvedValue({
        items: [lina],
        total: 1,
        statusCounts: { active: 1 },
      });
    await render('/?tab=accounts');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('accounts down');
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await screen.findAllByText('lina@example.com')).not.toHaveLength(0);
    expect(mail.getSettingsOverview).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('tab', { name: /Runtime configuration/ }));
    expect(await screen.findByText('Automatic sync interval')).toBeVisible();
    expect(screen.getByText('MAIL_SYNC_BATCH_SIZE')).toBeVisible();
    expect(screen.getByText(`${window.location.origin}/me/mail`)).toBeVisible();
  });

  it('lists the configured Providers with what needs attention, and their configuration read only', async () => {
    await render();

    const rows = await screen.findAllByRole('listitem');
    const row = (name: string) =>
      rows.find((item) => within(item).queryByText(name))!;
    expect(within(row('company-imap')).queryByText('Needs attention')).toBe(
      null,
    );
    expect(row('intranet-imap')).toHaveTextContent(
      /Needs attention.*TLS certificate verification is turned off/,
    );
    expect(row('gmail')).toHaveTextContent(
      '2 accounts need their members to reauthorize.',
    );
    expect(row('gmail')).toHaveTextContent('No pushTopicName');
    expect(row('legacy')).toHaveTextContent(
      /Disabled.*2 connected accounts have stopped syncing and sending/,
    );
    expect(screen.queryByRole('button', { name: /^(Add|Edit|Delete)/ })).toBe(
      null,
    );

    fireEvent.click(screen.getByRole('button', { name: 'View gmail' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Client Secret');
    expect(within(dialog).getByText('Set')).toBeVisible();
    expect(dialog).toHaveTextContent(
      'https://app.example.com/mail/oauth/callback',
    );
  });

  it('opens the sync logs of an account as a removable filter that a different member drops', async () => {
    mail.listManagedAccounts.mockResolvedValue([
      lina,
      {
        ...lina,
        id: 'account-omar',
        userId: 'user-omar',
        ownerName: 'Omar',
        address: 'omar@example.com',
      },
    ]);
    await render('/?tab=accounts');

    // The table and its phone cards are both in the document; CSS shows one of them.
    fireEvent.click(
      (
        await screen.findAllByRole('button', {
          name: 'Sync logs of lina@example.com',
        })
      )[0]!,
    );
    const chip = await screen.findByText('Account: lina@example.com');
    expect(chip).toBeVisible();
    await waitFor(() =>
      expect(mail.listManagedSyncRunsPage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          userId: 'user-lina',
          accountId: 'account-lina',
        }),
      ),
    );
    // The window ends when the tab opened and stays there while paging.
    const [request] = mail.listManagedSyncRunsPage.mock.lastCall!;
    expect(request.to).toEqual(expect.any(String));

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove the account filter' }),
    );
    await waitFor(() =>
      expect(screen.queryByText('Account: lina@example.com')).toBe(null),
    );
    await waitFor(() =>
      expect(
        mail.listManagedSyncRunsPage.mock.lastCall![0].accountId,
      ).toBeUndefined(),
    );
    expect(mail.listManagedSyncRunsPage.mock.lastCall![0].to).toBe(request.to);

    // Back with the account filter, choosing a different member drops it too.
    fireEvent.click(screen.getByRole('tab', { name: /^Accounts/ }));
    fireEvent.click(
      (
        await screen.findAllByRole('button', {
          name: 'Sync logs of lina@example.com',
        })
      )[0]!,
    );
    expect(await screen.findByText('Account: lina@example.com')).toBeVisible();
    const user = userEvent.setup();
    await user.type(screen.getByRole('combobox', { name: 'Member' }), 'Omar');
    await user.click(await screen.findByRole('option', { name: 'Omar' }));
    await waitFor(() =>
      expect(screen.queryByText('Account: lina@example.com')).toBe(null),
    );
    await waitFor(() =>
      expect(mail.listManagedSyncRunsPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ userId: 'user-omar' }),
      ),
    );
    expect(
      mail.listManagedSyncRunsPage.mock.lastCall![0].accountId,
    ).toBeUndefined();
  });

  it('asks before retrying another member’s send and warns of a duplicate when its result is unknown', async () => {
    mail.listManagedSubmissionsPage.mockResolvedValue({
      items: [
        {
          id: 'submission-1',
          accountId: 'account-lina',
          status: 'unknown',
          recipientCount: 1,
          canRetry: true,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      total: 1,
    });
    mail.retryManagedSubmission.mockResolvedValue({});
    await render('/?tab=submissions');

    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Retry' }))[0]!,
    );
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('may receive this message twice');
    expect(mail.retryManagedSubmission).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send again' }));
    await waitFor(() =>
      expect(mail.retryManagedSubmission).toHaveBeenCalledWith('submission-1'),
    );
    await waitFor(() =>
      expect(mail.listManagedSubmissionsPage.mock.calls.length).toBeGreaterThan(
        1,
      ),
    );
  });
});

const PAGE = pageAccess('settings.config');
const READ = actionAccess('config.application', 'read');
const MANAGE = actionAccess('config.application', 'manage');

describe('[UI] Mail settings and Application configuration', () => {
  beforeEach(() => {
    for (const mock of Object.values(mail)) mock.mockReset();
    mail.getSettingsOverview.mockResolvedValue({ ...overview, providers: [] });
    mail.listManagedAccounts.mockResolvedValue([]);
    configPage.grants = [];
  });

  it('links to the mail section from the header and offers to add a Provider to a caller who may change settings', async () => {
    configPage.grants = [PAGE, READ, MANAGE];
    await render('/', { configPlugin: true });
    expect(
      await screen.findByRole('link', { name: 'Add a Provider' }),
    ).toHaveAttribute('href', '/settings/config?section=mail');
    expect(
      screen.getByRole('link', { name: 'Configure Providers' }),
    ).toHaveAttribute('href', '/settings/config?section=mail');
  });

  it('only links to the section for a caller who may read but not change it', async () => {
    configPage.grants = [PAGE, READ];
    await render('/', { configPlugin: true });
    expect(
      await screen.findByRole('link', { name: 'Configure Providers' }),
    ).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Add a Provider' })).toBe(null);
  });

  it.each([
    ['the page alone', [PAGE, MANAGE]],
    ['reading the settings alone', [READ, MANAGE]],
  ])('offers no link to a caller with %s', async (_, grants) => {
    configPage.grants = grants;
    await render('/', { configPlugin: true });
    expect(await screen.findByText('No mail Providers yet')).toBeVisible();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('offers no link when the configuration plugin is not installed', async () => {
    configPage.grants = [PAGE, READ, MANAGE];
    await render('/');
    expect(await screen.findByText('No mail Providers yet')).toBeVisible();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});

describe('Provider notes and dates', () => {
  it('flags only problems as needing attention', () => {
    expect(mailProviderNotes(overview.providers[0]!)).toEqual([]);
    expect(
      mailProviderNotes(
        provider({
          type: 'gmail',
          connection: 'oauth',
          settings: { secrets: { clientSecret: false } },
        }),
      ),
    ).toEqual([
      { level: 'attention', key: 'secretMissing', secret: 'clientSecret' },
      { level: 'info', key: 'noPushTopic' },
    ]);
  });

  it('formats dates in the language the page is shown in', () => {
    document.documentElement.lang = 'zh-CN';
    try {
      expect(formatMailDateTime('2026-12-01T08:00:00.000Z')).toBe(
        formatMailDateTime('2026-12-01T08:00:00.000Z', 'zh-CN'),
      );
      expect(formatMailDateTime('2026-12-01T08:00:00.000Z')).not.toBe(
        formatMailDateTime('2026-12-01T08:00:00.000Z', 'en-US'),
      );
    } finally {
      document.documentElement.lang = '';
    }
  });
});
