import { ApiClientError } from '@nocobase/app-client';
import { renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MailSettingsView,
  useMailSettings,
} from '@nocobase/app-plugin-mail/client/mail-settings';
import { mailProviderNotes } from '../../client/features/settings/model.js';
import {
  choosePreset,
  providerFormErrors,
  providerFormValues,
  updateProviderInput,
} from '../../client/features/settings/provider-form.js';
import { runtimeForm } from '../../client/features/settings/runtime-form.js';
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

// The failure banner remembers what was dismissed per signed-in person.
vi.mock(
  import('@nocobase/app-plugin-authentication/client'),
  async (original) => ({
    ...(await original()),
    useAuthentication: () =>
      ({ session: { user: { id: 'admin' } } }) as ReturnType<
        Awaited<ReturnType<typeof original>>['useAuthentication']
      >,
  }),
);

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
    gmailPushTokenVerified: setting(false),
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
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findAllByText('lina@example.com')).not.toHaveLength(0);
    expect(mail.getSettingsOverview).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('tab', { name: /Runtime configuration/ }));
    expect(await screen.findByText('Automatic sync interval')).toBeVisible();
    expect(screen.getByText(/MAIL_SYNC_BATCH_SIZE/u)).toBeVisible();
    expect(screen.getByText(`${window.location.origin}/me/mail`)).toBeVisible();
  });

  it('keeps Refresh busy until the page the tab shows arrives, and refreshes again after it fails', async () => {
    await render('/?tab=accounts');
    expect(await screen.findAllByText('lina@example.com')).not.toHaveLength(0);
    const refresh = screen.getByRole('button', { name: 'Refresh' });
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));

    // The overview, accounts and failures answer at once; the page of accounts only when the test fails it.
    let fail: ((cause: Error) => void) | undefined;
    mail.listManagedAccountsPage.mockImplementationOnce(
      () => new Promise((_, reject) => (fail = reject)),
    );
    fireEvent.click(refresh);
    await waitFor(() =>
      expect(mail.getSettingsOverview).toHaveBeenCalledTimes(2),
    );
    await waitFor(() => expect(fail).toBeDefined());
    expect(refresh).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(refresh);
    expect(mail.getSettingsOverview).toHaveBeenCalledTimes(2);
    expect(mail.listManagedAccountsPage).toHaveBeenCalledTimes(2);

    fail!(new Error('accounts down'));
    expect(await screen.findByRole('alert')).toHaveTextContent('accounts down');
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
    fireEvent.click(refresh);
    await waitFor(() =>
      expect(mail.listManagedAccountsPage).toHaveBeenCalledTimes(3),
    );
    expect(mail.getSettingsOverview).toHaveBeenCalledTimes(3);
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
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
      await within(await rowOf(name)).findByRole('button', {
        name: `Actions for ${name}`,
        expanded: false,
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

  it('shows an editor the configuration key and capabilities read only beside the form', async () => {
    const user = userEvent.setup();
    manage([
      provider({
        name: 'gmail-sales',
        title: 'Sales',
        type: 'gmail',
        connection: 'oauth',
        editable: true,
        settings: { clientId: 'id', secrets: { clientSecret: false } },
      }),
    ]);
    await render();
    await openMenu(user, 'Sales');
    await user.click(await screen.findByRole('menuitem', { name: 'View' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Provider configuration',
    });
    expect(within(dialog).getByText('Configuration key')).toBeVisible();
    expect(within(dialog).getByText('gmail-sales')).toBeVisible();
    expect(
      within(dialog).getByRole('button', {
        name: 'Copy the configuration key',
      }),
    ).toBeVisible();
    expect(within(dialog).getByText('Receive')).toBeVisible();
    // A missing secret is named as the form names it.
    expect(dialog).toHaveTextContent(
      'Client Secret is not set, so members cannot connect.',
    );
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
      revision: '7',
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

  it.each([
    ['its own key and no title', [], undefined, { name: 'qq-mail' }],
    ['the typed name', [], 'Support', { name: 'qq-mail', title: 'Support' }],
    [
      'a numbered key and name while the preset is in use',
      [provider({ name: 'qq-mail' })],
      undefined,
      { name: 'qq-mail-2', title: 'QQ Mail 2' },
    ],
    [
      'a numbered key while another Provider is called like the key',
      [provider({ name: 'other', title: 'QQ-mail' })],
      undefined,
      { name: 'qq-mail-2', title: 'QQ Mail' },
    ],
  ])('saves a preset under %s', async (_, providers, typed, expected) => {
    const user = userEvent.setup();
    manage(providers);
    mail.createSettingsProvider.mockResolvedValue({
      ...provider({ name: 'qq-mail' }),
      ...applied,
    });
    await render();
    await user.click(
      (await screen.findAllByRole('button', { name: 'Add Provider' }))[0]!,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Add Provider' });
    const note = within(dialog).getByRole('note');
    expect(note).toHaveTextContent('Outlook.com');
    expect(note).toHaveTextContent('Microsoft 365 (OAuth)');
    await user.click(within(dialog).getByRole('combobox', { name: 'Preset' }));
    expect(
      (await screen.findAllByRole('option')).map((item) => item.textContent),
    ).toEqual([
      'Gmail (IMAP)',
      'Yahoo Mail',
      'iCloud Mail',
      'Zoho Mail',
      'Fastmail',
      'Tencent Exmail',
      'Alibaba Mail',
      'QQ Mail',
      'Custom',
    ]);
    await user.click(screen.getByRole('option', { name: 'QQ Mail' }));
    expect(note).toHaveTextContent('authorization code');
    expect(note).not.toHaveTextContent('Outlook.com');
    if (typed) {
      const name = within(dialog).getByRole('textbox', { name: /^Name/ });
      await user.clear(name);
      await user.type(name, typed);
    }
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.createSettingsProvider).toHaveBeenCalledWith({
        revision: '7',
        type: 'imap-smtp',
        ...expected,
        imap: {
          host: 'imap.qq.com',
          port: 993,
          secure: true,
          rejectUnauthorized: true,
        },
        smtp: {
          host: 'smtp.qq.com',
          port: 465,
          secure: true,
          rejectUnauthorized: true,
        },
        sentCopyMode: 'server',
        sentFolder: null,
      }),
    );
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

  it('keeps the form when someone else changed the configuration first, and saves it over theirs', async () => {
    const user = userEvent.setup();
    const sales = provider({
      name: 'gmail',
      title: 'Sales',
      type: 'gmail',
      connection: 'oauth',
      editable: true,
      settings: { clientId: 'id', secrets: { clientSecret: true } },
    });
    manage([sales]);
    mail.updateSettingsProvider
      .mockRejectedValueOnce(
        new ApiClientError('conflict', {
          status: 409,
          method: 'PATCH',
          url: '/api/mail/settings/providers/gmail',
          reason: 'CONFIG_REVISION_CONFLICT',
        }),
      )
      .mockResolvedValue({ ...sales, ...applied });
    await render();
    await openMenu(user, 'Sales');
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Provider' });
    const clientId = within(dialog).getByRole('textbox', {
      name: /^Client ID/,
    });
    await user.type(clientId, '-2');
    const data = await mail.getSettingsOverview();
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      configuration: { ...data.configuration, revision: '8' },
      // A reload answers new objects; the Provider being edited still does not take its own name.
      providers: [{ ...sales }],
    });
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Someone else changed the configuration first.',
    );
    await waitFor(() =>
      expect(mail.getSettingsOverview).toHaveBeenCalledTimes(3),
    );
    expect(clientId).toHaveValue('id-2');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mail.updateSettingsProvider).toHaveBeenLastCalledWith('gmail', {
        revision: '8',
        clientId: 'id-2',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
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
    const imap = within(dialog).getByRole('textbox', { name: /^IMAP server/ });
    expect(imap).toBeDisabled();
    expect(imap.closest('[data-slot="field"]')).toHaveTextContent(
      'Set by the deployment, so it can only be changed in its configuration.',
    );
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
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

  const runtimePage = async (
    runtime: Partial<MailSettingsOverview['runtime']> = {},
  ) => {
    manage();
    const data = await mail.getSettingsOverview();
    mail.getSettingsOverview.mockReset();
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      runtime: { ...data.runtime, ...runtime },
    });
    mail.updateRuntimeSettings.mockResolvedValue({
      ...data.runtime,
      ...runtime,
      ...applied,
    });
    const page = await render('/?tab=runtime');
    await screen.findByRole('textbox', { name: 'Automatic sync interval' });
    return { ...page, user: userEvent.setup(), data };
  };
  const field = (name: string) => screen.getByRole('textbox', { name });
  const pushSwitch = () =>
    screen.getByRole('switch', { name: 'Receive new mail instantly' });
  const pushAddress = () => field('Address that receives the notifications');
  const gmailAddress = () =>
    screen.queryByText(/\/gmail\/gmail\/[0-9a-f]{48}$/u);
  const save = () => screen.getByRole('button', { name: 'Save' });
  const unsaved = () => screen.queryByText('Unsaved changes');

  it('saves the changed runtime settings of every group at once, after the wrong ones are corrected', async () => {
    const { user } = await runtimePage();
    expect(unsaved()).toBe(null);
    const batch = field('Messages per sync batch');
    expect(batch).toBeDisabled();
    expect(batch.closest('dd')).toHaveTextContent('MAIL_SYNC_BATCH_SIZE');

    const interval = field('Automatic sync interval');
    const retention = field('Log retention');
    const page = field('Page after connecting');
    await user.clear(interval);
    await user.clear(retention);
    await user.type(retention, '0');
    expect(retention.closest('dd')).toHaveTextContent('Kept forever');
    await user.clear(page);
    await user.type(page, 'inbox');
    await user.click(save());
    expect(interval).toHaveFocus();
    expect(interval).toBeInvalid();
    expect(interval.closest('dd')).toHaveTextContent(
      'Enter a whole number from 1 to 10080.',
    );
    expect(page.closest('dd')).toHaveTextContent('Enter a path');
    expect(mail.updateRuntimeSettings).not.toHaveBeenCalled();

    await user.type(interval, '15');
    await user.clear(page);
    await user.type(page, '/main/inbox{Enter}');
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        automaticSyncIntervalMinutes: 15,
        logRetentionDays: 0,
        oauthReturnUrl: '/main/inbox',
      }),
    );
    // What the server answered is shown, not what was typed.
    await waitFor(() => expect(unsaved()).toBe(null));
    expect(field('Automatic sync interval')).toHaveValue('5');
  });

  it('turns push on with a generated secret and shows the address Gmail needs while it is valid and not saved', async () => {
    const { user } = await runtimePage();
    expect(pushSwitch()).not.toBeChecked();
    await user.click(pushSwitch());
    expect(unsaved()).toBeVisible();
    expect(pushAddress()).toHaveValue('https://app.example.com/mail/webhooks');
    const discarded = gmailAddress()!.textContent;
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(pushSwitch()).not.toBeChecked();
    expect(gmailAddress()).toBe(null);
    expect(unsaved()).toBe(null);

    await user.click(pushSwitch());
    expect(gmailAddress()!.textContent).not.toBe(discarded);
    await user.clear(pushAddress());
    await user.type(pushAddress(), 'http://app.example.com');
    // Nothing to copy until the address is one Gmail can reach.
    expect(gmailAddress()).toBe(null);
    await user.click(save());
    expect(pushAddress()).toHaveFocus();
    expect(pushAddress().closest('dd')).toHaveTextContent(
      'Enter a public address starting with https://.',
    );
    await user.clear(pushAddress());
    await user.type(pushAddress(), 'https://mail.acme.com/hooks');
    const endpoint = gmailAddress()!.textContent!;
    expect(endpoint).toContain('https://mail.acme.com/hooks/gmail/gmail/');
    const push = { value: true, source: 'store' as const, editable: true };
    mail.updateRuntimeSettings.mockResolvedValue({
      ...overview.runtime,
      pushEnabled: push,
      pushWebhookUrl: { ...push, value: 'https://mail.acme.com/hooks' },
      pushWebhookSecretConfigured: push,
      ...applied,
    });
    mail.getSettingsOverview.mockReturnValue(new Promise(() => {}));
    await user.click(save());
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushEnabled: true,
        pushWebhookUrl: 'https://mail.acme.com/hooks',
        pushWebhookSecret: endpoint.split('/').at(-1),
      }),
    );
    await waitFor(() => expect(gmailAddress()).toBe(null));
    expect(pushSwitch()).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Generate a new address' }),
    ).toBeEnabled();
  });

  it('copies the Gmail address without the secret while Pub/Sub tokens verify Gmail push', async () => {
    await runtimePage({
      pushEnabled: { value: true, source: 'environment' },
      pushWebhookUrl: {
        value: 'https://mail.acme.com/hooks',
        source: 'config',
      },
      pushWebhookSecretConfigured: { value: true, source: 'config' },
      gmailPushTokenVerified: { value: true, source: 'config' },
    });
    expect(
      await screen.findByText('https://mail.acme.com/hooks/gmail/gmail'),
    ).toBeVisible();
    expect(gmailAddress()).toBe(null);
    expect(
      screen.getByText(
        'Use it as the endpoint of an authenticated Pub/Sub push subscription that signs as the configured service account.',
      ),
    ).toBeVisible();
  });

  it('generates and saves the first secret while the deployment keeps push on and tokens verify Gmail push', async () => {
    const { user } = await runtimePage({
      pushEnabled: { value: true, source: 'environment' },
      pushWebhookUrl: {
        value: 'https://mail.acme.com/hooks',
        source: 'config',
      },
      pushWebhookSecretConfigured: { ...setting(false), editable: true },
      gmailPushTokenVerified: { value: true, source: 'config' },
    });
    await user.click(
      await screen.findByRole('button', { name: 'Generate a new address' }),
    );
    // The copied address still carries no secret.
    expect(
      screen.getByText('https://mail.acme.com/hooks/gmail/gmail'),
    ).toBeVisible();
    expect(screen.queryByText(/[0-9a-f]{48}/u)).toBe(null);
    await user.click(save());
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushWebhookSecret: expect.stringMatching(/^[0-9a-f]{48}$/u),
      }),
    );
  });

  it.each([
    // Set by the deployment, which does not keep the switch from working.
    [true, 'https://mail.acme.com/hooks'],
    // An address nobody touched stays as the deployment wrote it.
    [false, 'https://mail.acme.com/hooks/'],
  ])(
    'switches push from %j without sending its address and secret',
    async (on, address) => {
      const { user } = await runtimePage({
        pushEnabled: { value: on, source: 'store', editable: true },
        pushWebhookUrl: { value: address, source: 'environment' },
        pushWebhookSecretConfigured: { value: true, source: 'environment' },
      });
      await user.click(pushSwitch());
      await user.click(save());
      await waitFor(() =>
        expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
          revision: '7',
          pushEnabled: !on,
        }),
      );
    },
  );

  it('changes the push address while the environment keeps push on', async () => {
    const { user } = await runtimePage({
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
    });
    expect(pushSwitch()).toBeChecked();
    expect(pushSwitch()).toHaveAttribute('aria-disabled', 'true');
    await user.clear(pushAddress());
    await user.type(pushAddress(), 'https://new.acme.com/hooks');
    await user.click(save());
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushWebhookUrl: 'https://new.acme.com/hooks',
      }),
    );
  });

  it.each([
    // The suggested address is saved without being typed.
    [true, { pushWebhookUrl: 'https://app.example.com/mail/webhooks' }],
    // One the deployment locks is never sent.
    [false, {}],
  ])(
    'completes push the environment keeps on, with its address editable: %j',
    async (editable, sent) => {
      const { user } = await runtimePage({
        pushEnabled: { value: true, source: 'environment' },
        pushWebhookUrl: { ...setting(null), editable },
      });
      // A suggested address is one to save already; a locked one leaves nothing to save.
      expect(Boolean(unsaved())).toBe(editable);
      await user.click(
        screen.getByRole('button', { name: 'Generate a new address' }),
      );
      await user.click(save());
      await waitFor(() =>
        expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
          revision: '7',
          pushWebhookSecret: expect.stringMatching(/^[0-9a-f]{48}$/u),
          ...sent,
        }),
      );
    },
  );

  it('saves the suggested push address while the environment keeps push on and the secret is set', async () => {
    const { user } = await runtimePage({
      pushEnabled: { value: true, source: 'environment' },
      pushWebhookUrl: { ...setting(null), editable: true },
      pushWebhookSecretConfigured: { value: true, source: 'environment' },
    });
    expect(pushAddress()).toHaveValue('https://app.example.com/mail/webhooks');
    await user.click(save());
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
        revision: '7',
        pushWebhookUrl: 'https://app.example.com/mail/webhooks',
      }),
    );
  });

  it('names the Pub/Sub address of each Gmail Provider and keeps the row while the address is missing', async () => {
    manage([
      provider({ name: 'gmail', title: 'Sales', type: 'gmail' }),
      provider({ name: 'gmail-support', title: 'Support', type: 'gmail' }),
    ]);
    const data = await mail.getSettingsOverview();
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      runtime: {
        ...data.runtime,
        oauthCallbackUrl: setting('http://localhost/mail/oauth/callback'),
      },
    });
    await render('/?tab=runtime');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('switch'));
    // Without an HTTPS address there is nothing to copy yet, but the row says what is missing.
    expect(
      screen.getByText(
        'Enter a valid address above to get the address for Google Cloud.',
      ),
    ).toBeVisible();
    await user.type(pushAddress(), 'https://mail.acme.com/hooks');
    expect(
      screen.getByRole('button', { name: 'Copy the address for Sales' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Copy the address for Support' }),
    ).toBeVisible();
    expect(
      screen.getByText(/\/gmail\/gmail-support\/[0-9a-f]{48}$/u),
    ).toBeVisible();
  });

  it('says when the emptied page after connecting returns to config.yml', async () => {
    const { user, toasts, data } = await runtimePage();
    mail.updateRuntimeSettings.mockResolvedValue({
      ...data.runtime,
      oauthReturnUrl: { value: '/main/from-file', source: 'config' },
      ...applied,
    });
    await user.clear(field('Page after connecting'));
    await user.click(save());
    await waitFor(() =>
      expect(toasts()).toMatchObject([
        {
          type: 'info',
          description: 'Emptied fields use the value set by the deployment.',
        },
      ]),
    );
    expect(mail.updateRuntimeSettings).toHaveBeenCalledWith({
      revision: '7',
      oauthReturnUrl: null,
    });
  });

  it('keeps the changes when someone else saved first, and saves them again over the newest settings', async () => {
    const { user, data } = await runtimePage();
    const interval = field('Automatic sync interval');
    await user.clear(interval);
    await user.type(interval, '15');
    mail.updateRuntimeSettings.mockRejectedValueOnce(
      new ApiClientError('conflict', {
        status: 409,
        method: 'PATCH',
        url: '/api/mail/settings/runtime',
        payload: {
          error: { localizedMessage: { message: 'Changed by someone else.' } },
        },
      }),
    );
    mail.getSettingsOverview.mockResolvedValue({
      ...data,
      configuration: { ...data.configuration, revision: '8' },
      runtime: {
        ...data.runtime,
        logRetentionDays: { ...setting(30), editable: true },
      },
    });
    await user.click(save());
    await waitFor(() => expect(field('Log retention')).toHaveValue('30'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Changed by someone else.',
    );
    expect(interval).toHaveValue('15');
    await user.click(save());
    await waitFor(() =>
      expect(mail.updateRuntimeSettings).toHaveBeenLastCalledWith({
        revision: '8',
        automaticSyncIntervalMinutes: 15,
      }),
    );
  });

  it('asks before another tab drops unsaved runtime settings', async () => {
    const { user } = await runtimePage();
    const interval = field('Automatic sync interval');
    await user.type(interval, '0');
    const accounts = () => screen.getByRole('tab', { name: /^Accounts/ });
    await user.click(accounts());
    const question = await screen.findByRole('alertdialog');
    await user.click(
      within(question).getByRole('button', { name: 'Keep editing' }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBe(null));
    expect(interval).toHaveValue('50');

    await user.click(accounts());
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Discard changes',
      }),
    );
    await waitFor(() =>
      expect(accounts()).toHaveAttribute('aria-selected', 'true'),
    );
    expect(screen.queryByRole('alertdialog')).toBe(null);
  });

  it('shows the runtime settings as text where they cannot be changed', async () => {
    mail.getSettingsOverview.mockResolvedValue({
      ...overview,
      runtime: {
        ...overview.runtime,
        pushWebhookUrl: setting('https://mail.acme.com/hooks'),
        pushWebhookSecretConfigured: setting(true),
      },
    });
    await render('/?tab=runtime');
    expect(await screen.findByText('5 minutes')).toBeVisible();
    expect(screen.getByText('https://mail.acme.com/hooks')).toBeVisible();
    expect(screen.queryByRole('textbox')).toBe(null);
    expect(screen.queryByRole('switch')).toBe(null);
    expect(
      screen.getAllByRole('button', { name: 'How to change' }),
    ).not.toHaveLength(0);
  });

  it('shows the account status filter only while there is a status to choose, and keeps a chosen one that drops to 0', async () => {
    mail.listManagedAccountsPage.mockResolvedValue({
      items: [],
      total: 0,
      statusCounts: {},
    });
    await render('/?tab=accounts');
    await waitFor(() =>
      expect(mail.listManagedAccountsPage).toHaveBeenCalled(),
    );
    expect(
      await screen.findAllByText('No member has connected an account yet'),
    ).not.toHaveLength(0);
    expect(screen.queryByRole('tablist', { name: 'Status' })).toBe(null);

    mail.listManagedAccountsPage.mockResolvedValue({
      items: [lina],
      total: 1,
      statusCounts: { active: 1 },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    const statuses = await screen.findByRole('tablist', { name: 'Status' });
    fireEvent.click(within(statuses).getByRole('tab', { name: /^Active/ }));
    await waitFor(() =>
      expect(mail.listManagedAccountsPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ statuses: ['active'] }),
      ),
    );

    // Another filter leaves no account in the chosen status: it stays, at 0, so it can be cleared.
    mail.listManagedAccountsPage.mockResolvedValue({
      items: [],
      total: 0,
      statusCounts: {},
    });
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Member or address' }),
      {
        target: { value: 'nobody' },
      },
    );
    await waitFor(() =>
      expect(mail.listManagedAccountsPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'nobody', statuses: ['active'] }),
      ),
    );
    const kept = await screen.findByRole('tab', { name: /^Active\s*0$/ });
    // Only the message in place of the list clears the filters then.
    expect(
      screen.getAllByRole('button', { name: 'Clear filters' }),
    ).toHaveLength(1);
    fireEvent.click(
      within(screen.getByRole('tablist', { name: 'Status' })).getByRole('tab', {
        name: /^All/,
      }),
    );
    await waitFor(() => expect(kept).not.toBeInTheDocument());
    expect(screen.queryByRole('tablist', { name: 'Status' })).toBe(null);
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
    expect(await screen.findAllByText('lina@example.com')).not.toHaveLength(0);
    // Every member's accounts are loaded only for the logs, which name them.
    expect(mail.listManagedAccounts).not.toHaveBeenCalled();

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
    expect(mail.listManagedAccounts).toHaveBeenCalledTimes(1);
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

  it('keeps each dismissed kind of failure out of the banner on every tab and visit until it fails again', async () => {
    localStorage.clear();
    const failures = (total: number, latestUpdatedAt: string) =>
      ({ items: [], total, latestUpdatedAt }) as const;
    mail.listManagedSyncRunsPage.mockResolvedValue(
      failures(2, '2026-12-01T08:00:00.000Z'),
    );
    mail.listManagedSubmissionsPage.mockResolvedValue(
      failures(1, '2026-12-01T08:00:00.000Z'),
    );
    const banner = async () =>
      (await screen.findByRole('tab', { name: /^Providers/ })) &&
      document.querySelector('[data-slot="mail-settings-alert"]');
    const sends = '1 send failed in the last 24 hours';
    const syncs = '2 synchronizations failed in the last 24 hours';
    await render();
    await waitFor(async () => expect(await banner()).toHaveTextContent(sends));
    expect(await banner()).toHaveTextContent(syncs);

    // Following one kind dismisses that kind only, on every tab.
    fireEvent.click(screen.getByRole('button', { name: 'View failed sends' }));
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /^Send logs/ })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    expect(await banner()).not.toHaveTextContent(sends);
    expect(await banner()).toHaveTextContent(syncs);
    fireEvent.click(screen.getByRole('tab', { name: /^Providers/ }));
    expect(await banner()).not.toHaveTextContent(sends);

    // The close button dismisses the failures left; accounts to reconnect stay until they are.
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss failures' }));
    await waitFor(async () =>
      expect(await banner()).not.toHaveTextContent(syncs),
    );
    expect(await banner()).toHaveTextContent('2 accounts need reauthorization');
    expect(screen.queryByRole('button', { name: 'Dismiss failures' })).toBe(
      null,
    );

    // Nor on the next visit.
    cleanup();
    await render();
    await waitFor(() =>
      expect(mail.listManagedSubmissionsPage).toHaveBeenCalled(),
    );
    expect(await banner()).toHaveTextContent('2 accounts need reauthorization');
    expect(await banner()).not.toHaveTextContent(/failed/u);

    // A send failing after the dismissal brings that kind back.
    mail.listManagedSubmissionsPage.mockResolvedValue(
      failures(2, '2026-12-01T09:00:00.000Z'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(async () =>
      expect(await banner()).toHaveTextContent(
        '2 sends failed in the last 24 hours',
      ),
    );
    expect(await banner()).not.toHaveTextContent(syncs);
  });

  it('shows the synchronization a retry starts, after the time the tab opened', async () => {
    mail.listManagedSyncRunsPage.mockResolvedValue({
      items: [
        {
          id: 'run-1',
          accountId: 'account-lina',
          status: 'failed',
          mode: 'incremental',
          canRetry: true,
          processedMessages: 0,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      total: 1,
    });
    mail.retryManagedSyncRun.mockResolvedValue({});
    await render('/?tab=syncRuns');
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Retry' }))[0]!,
    );
    // The banner counts failures without an end; the log's window ends at `to`.
    const ends = () =>
      mail.listManagedSyncRunsPage.mock.calls
        .map(([request]) => request.to)
        .filter(Boolean);
    const before = ends().at(-1);
    await new Promise((resolve) => setTimeout(resolve, 5));
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Retry',
      }),
    );
    await waitFor(() =>
      expect(mail.retryManagedSyncRun).toHaveBeenCalledWith('run-1'),
    );
    await waitFor(() => expect(ends().at(-1) > before).toBe(true));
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
    [{ name: 'qq-mail', type: 'imap-smtp' }, 'Gmail · QQ 邮箱'],
    [{ name: 'qq-mail', type: 'imap-smtp', title: 'Sales' }, 'Gmail · Sales'],
    // Another type's Provider may happen to have a preset's key.
    [{ name: 'qq-mail', type: 'gmail' }, 'Gmail · qq-mail'],
  ])('names a Provider by its type and name', (item, label) => {
    const t = (key: string) =>
      key === 'pages.settings.providerPresets.qq-mail' ? 'QQ 邮箱' : key;
    expect(mailProviderLabel(item, 'Gmail', t)).toBe(label);
  });

  it('starts from a preset, and clears what it filled in unless it was changed', () => {
    const custom = providerFormValues(
      undefined,
      [{ type: 'imap-smtp', label: 'IMAP / SMTP' }],
      () => '',
      (key) => key,
    );
    const choose = (values: typeof custom, preset: string) => ({
      ...values,
      ...choosePreset(values, preset),
    });
    const icloud = choose(custom, 'icloud-mail');
    expect(icloud).toMatchObject({
      imap: { host: 'imap.mail.me.com', port: '993', security: 'tls' },
      smtp: { host: 'smtp.mail.me.com', port: '587', security: 'starttls' },
      sentCopyMode: 'client',
    });
    expect(choose(icloud, 'custom')).toEqual(custom);

    const zoho = choose(icloud, 'zoho-mail');
    expect(zoho).toMatchObject({
      smtp: { host: 'smtp.zoho.com', port: '465', security: 'tls' },
      sentCopyMode: 'server',
    });
    const europe = { ...zoho, imap: { ...zoho.imap, host: 'imap.zoho.eu' } };
    expect(choose(europe, 'custom')).toEqual({ ...europe, preset: 'custom' });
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

describe('Settings forms', () => {
  const runtime: MailSettingsOverview['runtime'] = {
    ...overview.runtime,
    pushEnabled: { ...setting(false), editable: true },
    pushWebhookUrl: { ...setting(null), editable: true },
    pushWebhookSecretConfigured: { ...setting(true), editable: true },
    oauthReturnUrl: { ...setting('/main/me/mail'), editable: true },
  };

  it.each([
    ['https://mail.acme.com/hooks', true],
    ['https://user:secret@mail.acme.com/hooks', false],
    ['https://user@mail.acme.com/hooks', false],
    [`https://mail.acme.com/${'a'.repeat(2048)}`, false],
  ])('accepts %s as the push address: %j', (address, valid) => {
    const form = runtimeForm(runtime, {
      pushEnabled: true,
      pushWebhookUrl: address,
    });
    expect(form.invalid.has('pushWebhookUrl')).toBe(!valid);
  });

  it.each([
    ['/main/inbox', true],
    ['https://mail.acme.com/inbox', true],
    ['//evil.example.com', false],
    ['/\\evil.example.com', false],
    ['/main\\inbox', false],
    ['https://', false],
    ['https:///inbox', false],
    ['javascript:alert(1)', false],
    ['/main/inbox#top', false],
    [`/${'a'.repeat(2048)}`, false],
  ])('accepts %s as the page after connecting: %j', (page, valid) => {
    const form = runtimeForm(runtime, { oauthReturnUrl: page });
    expect(form.invalid.has('oauthReturnUrl')).toBe(!valid);
  });

  const gmail = (secrets: Record<string, boolean>, readonlyFields?: string[]) =>
    provider({
      name: 'gmail',
      type: 'gmail',
      connection: 'oauth',
      editable: true,
      settings: { clientId: 'id', secrets },
      ...(readonlyFields ? { readonlyFields } : {}),
    });
  const types = [{ type: 'gmail', label: 'Gmail' }];
  const errorsOf = (
    saved: Provider,
    changes: Partial<ReturnType<typeof providerFormValues>>,
  ) =>
    providerFormErrors(
      {
        ...providerFormValues(
          saved,
          types,
          () => '',
          (key) => key,
        ),
        ...changes,
      },
      { provider: saved, names: [] },
    );

  it.each([
    [
      'a name over 64 characters',
      {},
      { title: 'a'.repeat(65) },
      'title',
      'tooLong',
    ],
    [
      'a Client ID over 2048 characters',
      {},
      { clientId: 'a'.repeat(2049) },
      'clientId',
      'tooLong',
    ],
    [
      'a new secret of spaces only',
      {},
      { clientSecret: '   ' },
      'clientSecret',
      'required',
    ],
    [
      'no secret where none is saved',
      { clientSecret: false },
      {},
      'clientSecret',
      'secretMissing',
    ],
  ] as const)('refuses %s', (_case, secrets, changes, field, error) => {
    expect(
      errorsOf(gmail({ clientSecret: true, ...secrets }), changes)[field],
    ).toBe(error);
  });

  it('asks for no secret the deployment sets', () => {
    expect(
      errorsOf(gmail({ clientSecret: false }, ['clientSecret']), {}),
    ).toEqual({});
  });

  it('never sends a Sent folder the deployment locks when who saves sent copies changes', () => {
    const saved = provider({
      editable: true,
      readonlyFields: ['sentFolder'],
      settings: {
        imap: { host: 'imap.acme.com', port: 993, secure: true },
        smtp: { host: 'smtp.acme.com', port: 465, secure: true },
        sentCopyMode: 'client',
        sentFolder: 'Sent',
        secrets: {},
      },
    });
    const initial = providerFormValues(
      saved,
      [],
      () => '',
      (key) => key,
    );
    expect(
      updateProviderInput(
        { ...initial, sentCopyMode: 'server' },
        initial,
        '7',
        saved.readonlyFields,
      ),
    ).toEqual({ revision: '7', sentCopyMode: 'server' });
  });
});
