import { renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MailSettingsView,
  useMailSettings,
} from '@nocobase/app-plugin-mail/client/mail-settings';
import { mailProviderNotes } from '../../client/features/settings/model.js';
import { mailProviderLabel } from '../../client/lib/mail-provider-label.js';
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
  createSettingsProvider: vi.fn(),
  updateSettingsProvider: vi.fn(),
  deleteSettingsProvider: vi.fn(),
  updateRuntimeSettings: vi.fn(),
}));

vi.mock('../../client/runtime.js', () => ({ useMailClient: () => mail }));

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

/** What a change answers once it is in use. */
const applied = { takesEffect: 'now', hint: '', shadowed: [] };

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
    pushEnabled: setting(true),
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

const render = (route = '/') =>
  renderWithApp(<SettingsPage />, {
    route,
    namespace: MAIL_PLUGIN_NS,
    namespaces: { [MAIL_PLUGIN_NS]: locales },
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
    expect(screen.getByText(/MAIL_SYNC_BATCH_SIZE/u)).toBeVisible();
    expect(screen.getByText(`${window.location.origin}/me/mail`)).toBeVisible();
  });

  const rowOf = async (name: string): Promise<HTMLElement> =>
    // Each Provider is also a phone card, which jsdom shows beside the table.
    (await screen.findAllByRole('button', { name }))
      .map((button) => button.closest('tr'))
      .find((row) => row !== null)!;
  const manage = (providers = overview.providers) =>
    mail.getSettingsOverview.mockResolvedValue({
      ...overview,
      providers,
      configuration: { revision: '7', storeEnabled: true, canManage: true },
      providerTypes: [
        { type: 'imap-smtp', label: 'IMAP / SMTP' },
        { type: 'gmail', label: 'Gmail' },
      ],
      runtime: {
        ...overview.runtime,
        automaticSyncIntervalMinutes: { ...setting(5), editable: true },
        logRetentionDays: { ...setting(90), editable: true },
        pushEnabled: { ...setting(true), editable: true },
        pushWebhookUrl: { ...setting(null), editable: true },
        pushWebhookSecretConfigured: { ...setting(false), editable: true },
        oauthReturnUrl: { ...setting('/main/me/mail'), editable: true },
      },
    });
  const openMenu = async (
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) =>
    user.click(
      within(await rowOf(name)).getByRole('button', {
        name: `Actions for ${name}`,
      }),
    );

  it('lists the configured Providers in a table and narrows them by type, status and search', async () => {
    const user = userEvent.setup();
    await render();

    expect(await rowOf('intranet-imap')).toHaveTextContent(
      'TLS certificate verification is turned off',
    );
    expect(await rowOf('gmail')).toHaveTextContent(
      '2 accounts need their members to reauthorize.',
    );
    expect(await rowOf('legacy')).toHaveTextContent(
      /Disabled.*2 connected accounts have stopped syncing and sending/,
    );

    await user.type(
      screen.getByRole('textbox', { name: 'Search Providers' }),
      'GMAIL',
    );
    expect(screen.queryByRole('button', { name: 'company-imap' })).toBe(null);
    expect(await rowOf('gmail')).toBeVisible();
  });

  it('opens Providers read only for people who may not change them', async () => {
    await render();
    fireEvent.click(
      within(await rowOf('gmail')).getByRole('button', { name: 'gmail' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Client Secret');
    expect(within(dialog).getByText('Set')).toBeVisible();
    expect(within(dialog).queryByRole('textbox')).toBe(null);
    expect(screen.queryByRole('button', { name: 'Add Provider' })).toBe(null);
  });

  it('adds a Provider once its fields are valid and shows why the server refused it', async () => {
    const user = userEvent.setup();
    manage();
    mail.createSettingsProvider
      .mockRejectedValueOnce(new Error('refused'))
      .mockResolvedValue({ ...provider({ name: 'imap' }), ...applied });
    await render();

    await user.click(
      await screen.findByRole('button', { name: 'Add Provider' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Add Provider' });
    const save = within(dialog).getByRole('button', { name: 'Save' });
    const name = within(dialog).getByRole('textbox', { name: /^Name/ });
    await user.clear(name);
    await user.type(name, 'gmail');
    await user.click(save);
    expect(dialog).toHaveTextContent('This name is already in use.');
    expect(mail.createSettingsProvider).not.toHaveBeenCalled();

    await user.clear(name);
    await user.type(name, '公司邮箱');
    await user.type(
      within(dialog).getByRole('textbox', { name: /^IMAP server/ }),
      'imap.acme.com',
    );
    await user.type(
      within(dialog).getByRole('textbox', { name: /^SMTP server/ }),
      'smtp.acme.com',
    );
    await user.click(save);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'refused',
    );
    await user.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
    expect(mail.createSettingsProvider).toHaveBeenLastCalledWith({
      title: '公司邮箱',
      type: 'imap-smtp',
      imap: {
        host: 'imap.acme.com',
        port: 993,
        secure: true,
        rejectUnauthorized: true,
      },
      smtp: {
        host: 'smtp.acme.com',
        port: 465,
        secure: true,
        rejectUnauthorized: true,
      },
      sentCopyMode: 'server',
      sentFolder: null,
    });
    expect(mail.getSettingsOverview).toHaveBeenCalledTimes(2);
  });

  it('keeps the saved secret when a Provider is edited without typing a new one', async () => {
    const user = userEvent.setup();
    manage([
      provider({
        name: 'gmail',
        title: 'Sales',
        type: 'gmail',
        connection: 'oauth',
        editable: true,
        settings: { clientId: 'id', secrets: { clientSecret: true } },
      }),
    ]);
    mail.updateSettingsProvider.mockResolvedValue({
      ...provider({}),
      ...applied,
    });
    await render();
    await openMenu(user, 'Sales');
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Provider' });
    const clientId = within(dialog).getByRole('textbox', {
      name: /^Client ID/,
    });
    await user.clear(clientId);
    await user.type(clientId, 'id-2');
    const name = within(dialog).getByRole('textbox', { name: /^Name/ });
    expect(name).toHaveValue('Sales');
    await user.type(name, ' team');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateSettingsProvider).toHaveBeenCalledWith('gmail', {
        revision: '7',
        title: 'Sales team',
        clientId: 'id-2',
      }),
    );
  });

  it('keeps the fields the deployment sets and says when a change is not in use', async () => {
    const user = userEvent.setup();
    manage([
      provider({
        editable: true,
        readonlyFields: ['imap.host', 'enabled'],
        settings: {
          imap: { host: 'imap.acme.com', port: 993, secure: true },
          smtp: { host: 'smtp.acme.com', port: 465, secure: true },
          secrets: {},
        },
      }),
    ]);
    mail.updateSettingsProvider.mockResolvedValue({
      ...provider({}),
      takesEffect: 'shadowed',
      hint: '',
      shadowed: [
        {
          path: 'mail.providers.company-imap.smtp.host',
          variable: 'ACME_SMTP_HOST',
        },
      ],
    });
    const { toasts } = await render();
    await openMenu(user, 'company-imap');
    expect(
      await screen.findByRole('menuitem', { name: 'Disable' }),
    ).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Provider' });
    expect(
      within(dialog).getByRole('textbox', { name: /^IMAP server/ }),
    ).toBeDisabled();
    const smtp = within(dialog).getByRole('textbox', { name: /^SMTP server/ });
    await user.clear(smtp);
    await user.type(smtp, 'smtp.new.com');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    // Only the changed server is sent, so nothing else is saved over config.yml.
    await waitFor(() =>
      expect(mail.updateSettingsProvider).toHaveBeenCalledWith('company-imap', {
        revision: '7',
        smtp: { host: 'smtp.new.com', port: 465, secure: true },
      }),
    );
    await waitFor(() =>
      expect(toasts()).toMatchObject([
        {
          type: 'warning',
          description:
            'Not in use yet: the environment variable ACME_SMTP_HOST still sets it.',
        },
      ]),
    );
  });

  it('says when an emptied field returns to the value of the deployment', async () => {
    const user = userEvent.setup();
    const tenant = provider({
      name: 'ms',
      type: 'microsoft',
      connection: 'oauth',
      editable: true,
      settings: {
        clientId: 'id',
        tenant: 'acme',
        secrets: { clientSecret: true },
      },
    });
    manage([tenant]);
    mail.updateSettingsProvider.mockResolvedValue({ ...tenant, ...applied });
    const { toasts } = await render();
    await openMenu(user, 'ms');
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Provider' });
    await user.clear(within(dialog).getByRole('textbox', { name: /^Tenant/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(toasts()).toMatchObject([
        {
          type: 'info',
          description: 'Emptied fields use the value set by the deployment.',
        },
      ]),
    );
    expect(mail.updateSettingsProvider).toHaveBeenCalledWith('ms', {
      revision: '7',
      tenant: null,
    });
  });

  it('asks before disabling a Provider in use and never deletes it', async () => {
    const user = userEvent.setup();
    manage([
      provider({ editable: true, deletable: true }),
      provider({ name: 'deployed', editable: true }),
    ]);
    mail.updateSettingsProvider.mockResolvedValue({
      ...provider({}),
      ...applied,
    });
    await render();

    await openMenu(user, 'company-imap');
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    const inUse = await screen.findByRole('alertdialog');
    expect(inUse).toHaveTextContent('2 accounts are still connected.');
    expect(within(inUse).queryByRole('button', { name: 'Delete' })).toBe(null);
    await user.click(within(inUse).getByRole('button', { name: 'Cancel' }));

    await openMenu(user, 'company-imap');
    await user.click(await screen.findByRole('menuitem', { name: 'Disable' }));
    const disable = await screen.findByRole('alertdialog', {
      name: 'Disable company-imap?',
    });
    expect(mail.updateSettingsProvider).not.toHaveBeenCalled();
    await user.click(within(disable).getByRole('button', { name: 'Disable' }));
    await waitFor(() =>
      expect(mail.updateSettingsProvider).toHaveBeenCalledWith('company-imap', {
        revision: '7',
        enabled: false,
      }),
    );

    await openMenu(user, 'deployed');
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
  });

  const editGroup = async (
    user: ReturnType<typeof userEvent.setup>,
    title: string,
  ) =>
    user.click(
      within(
        (await screen.findByRole('heading', { name: title })).parentElement!,
      ).getByRole('button', { name: 'Edit' }),
    );

  it('turns push on with a generated secret and shows the address Gmail needs', async () => {
    const user = userEvent.setup();
    manage();
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      ...applied,
    });
    await render('/?tab=runtime');
    expect(await screen.findAllByText('Off')).not.toHaveLength(0);
    expect(screen.queryByText(/jobs/u)).toBe(null);
    await editGroup(user, 'Instant new mail');
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('checkbox'));
    const address = within(dialog).getByRole('textbox');
    expect(address).toHaveValue('https://app.example.com/mail/webhooks');

    await user.clear(address);
    await user.type(address, 'http://app.example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(dialog).toHaveTextContent(
      'Enter a public address starting with https://.',
    );
    await user.clear(address);
    await user.type(address, 'https://mail.acme.com/hooks');
    const endpoint = within(dialog).getByText(
      /^https:\/\/mail\.acme\.com\/hooks\/gmail\/gmail\//u,
    ).textContent!;
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushEnabled: true,
        pushWebhookUrl: 'https://mail.acme.com/hooks',
        pushWebhookSecret: endpoint.split('/').at(-1),
      }),
    );
    expect(endpoint.split('/').at(-1)).toMatch(/^[0-9a-f]{48}$/u);
  });

  it('turns push off with its switch, keeping the address and secret', async () => {
    const user = userEvent.setup();
    manage();
    const data = await mail.getSettingsOverview();
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      runtime: {
        ...data.runtime,
        // Set by the deployment, which does not keep the switch from working.
        pushWebhookUrl: {
          value: 'https://mail.acme.com/hooks',
          source: 'environment',
        },
        pushWebhookSecretConfigured: { value: true, source: 'environment' },
      },
    });
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      ...applied,
    });
    await render('/?tab=runtime');
    expect(await screen.findByText('On')).toBeVisible();
    await editGroup(user, 'Instant new mail');
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushEnabled: false,
      }),
    );
  });

  it('leaves an untouched push address as the deployment wrote it', async () => {
    const user = userEvent.setup();
    manage();
    const data = await mail.getSettingsOverview();
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      runtime: {
        ...data.runtime,
        pushEnabled: { value: false, source: 'store', editable: true },
        pushWebhookUrl: {
          value: 'https://mail.acme.com/hooks/',
          source: 'config',
        },
        pushWebhookSecretConfigured: { value: true, source: 'config' },
      },
    });
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      ...applied,
    });
    await render('/?tab=runtime');
    await editGroup(user, 'Instant new mail');
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushEnabled: true,
      }),
    );
  });

  it('changes the push address while the environment keeps push on', async () => {
    const user = userEvent.setup();
    manage();
    const data = await mail.getSettingsOverview();
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      runtime: {
        ...data.runtime,
        pushEnabled: { value: true, source: 'environment' },
        pushWebhookUrl: {
          value: 'https://mail.acme.com/hooks',
          source: 'store',
          editable: true,
        },
        pushWebhookSecretConfigured: {
          value: true,
          source: 'store',
          editable: true,
        },
      },
    });
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      ...applied,
    });
    await render('/?tab=runtime');
    await editGroup(user, 'Instant new mail');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    const address = within(dialog).getByRole('textbox');
    await user.clear(address);
    await user.type(address, 'https://new.acme.com/hooks');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushWebhookUrl: 'https://new.acme.com/hooks',
      }),
    );
  });

  it.each([
    // The address the form suggests is saved without being typed.
    [true, { pushWebhookUrl: 'https://app.example.com/mail/webhooks' }],
    // One the deployment locks is never sent.
    [false, {}],
  ])(
    'completes push the environment keeps on, with its address editable: %j',
    async (editable, sent) => {
      const user = userEvent.setup();
      manage();
      const data = await mail.getSettingsOverview();
      mail.getSettingsOverview.mockResolvedValue({
        ...data,
        runtime: {
          ...data.runtime,
          pushEnabled: { value: true, source: 'environment' },
          pushWebhookUrl: { ...setting(null), editable },
          pushWebhookSecretConfigured: { ...setting(false), editable: true },
        },
      });
      mail.updateRuntimeSettings.mockResolvedValue({
        ...overview.runtime,
        ...applied,
      });
      await render('/?tab=runtime');
      // Nothing was typed, so Cancel asks nothing.
      await editGroup(user, 'Instant new mail');
      await user.click(await screen.findByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
      await editGroup(user, 'Instant new mail');
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Save' }));
      await waitFor(() =>
        expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
          revision: '7',
          pushWebhookSecret: expect.stringMatching(/^[0-9a-f]{48}$/u),
          ...sent,
        }),
      );
    },
  );

  it('says when the emptied page after connecting returns to config.yml', async () => {
    const user = userEvent.setup();
    manage();
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      oauthReturnUrl: { value: '/main/from-file', source: 'config' },
      ...applied,
    });
    const { toasts } = await render('/?tab=runtime');
    await editGroup(user, 'Connecting Gmail and Microsoft 365');
    const dialog = await screen.findByRole('dialog');
    await user.clear(within(dialog).getByRole('textbox'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(toasts()).toMatchObject([
        {
          type: 'info',
          description: 'Emptied fields use the value set by the deployment.',
        },
      ]),
    );
  });

  it('edits the runtime settings the environment does not set', async () => {
    const user = userEvent.setup();
    manage();
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      ...applied,
    });
    await render('/?tab=runtime');
    await editGroup(user, 'Synchronization and logs');
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('textbox', { name: 'Messages per sync batch' }),
    ).toBeDisabled();
    const interval = within(dialog).getByRole('textbox', {
      name: 'Automatic synchronization interval (minutes)',
    });
    await user.clear(interval);
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(dialog).toHaveTextContent('Enter a whole number from 1 to 10080.');
    await user.type(interval, '15');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        automaticSyncIntervalMinutes: 15,
      }),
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

describe('Provider notes and dates', () => {
  it.each([
    [{ name: 'gmail', type: 'gmail' }, 'Gmail'],
    [{ name: 'google', type: 'gmail' }, 'Gmail · google'],
    [{ name: 'gmail', type: 'gmail', title: '公司邮箱' }, 'Gmail · 公司邮箱'],
    [{ name: 'gmail-2', type: 'gmail', title: 'Gmail 2' }, 'Gmail 2'],
  ])('names a Provider by its type and name', (item, label) => {
    expect(mailProviderLabel(item, 'Gmail')).toBe(label);
  });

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
