import { useEffect, useState, type ReactElement } from 'react';
import { renderWithApp, type RenderedApp } from '@nocobase/app-testing/client';
import {
  realtimeClientToken,
  RouteSidebarContext,
  toasterToken,
  type RealtimeWatchOptions,
} from '@nocobase/app-client';
import type {
  AppClientRouteDefinition,
  AppClientRoutePageDefinition,
} from '@nocobase/app-client/plugins';
import {
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router';
import { I18nRuntime } from '@nocobase/i18n';
import { I18nProvider } from '@nocobase/i18n/client';
import locales from '../../client/locales/index.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';
import { useTranslation } from '@nocobase/i18n/client';
import { MailAccountsSettingsView } from '../../client/features/mail-accounts-settings.js';
import { useMailAccountsSettings } from '../../client/hooks/use-mail-accounts-settings.js';
import {
  MailExtensions,
  mailExtensionsToken,
  type MailMessageAsideProps,
  type MailWorkspaceActionProps,
} from '../../client/extensions.js';
import {
  act,
  fireEvent,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest';

const mail = vi.hoisted(() => ({
  cancelSubmission: vi.fn(),
  countMessages: vi.fn(),
  deleteMessage: vi.fn(),
  downloadAttachment: vi.fn(),
  getSyncRun: vi.fn(),
  getMessage: vi.fn(),
  getManagedMessage: vi.fn(),
  downloadManagedAttachment: vi.fn(),
  listAccounts: vi.fn(),
  listManagementAccounts: vi.fn(),
  listManagedFolders: vi.fn(),
  listManagedMessages: vi.fn(),
  manageMessages: vi.fn(),
  listProviders: vi.fn(),
  listConversationMessages: vi.fn(),
  listFolders: vi.fn(),
  listLabels: vi.fn(),
  listIdentities: vi.fn(),
  listSignatures: vi.fn(),
  listConversations: vi.fn(),
  listTemplates: vi.fn(),
  sendMessage: vi.fn(),
  sendBulk: vi.fn(),
  saveDraft: vi.fn(),
  startSync: vi.fn(),
  updateMessage: vi.fn(),
  updateMessageLabels: vi.fn(),
  createLabel: vi.fn(),
  moveMessage: vi.fn(),
  retryMessageContent: vi.fn(),
  uploadAttachment: vi.fn(),
}));

const toasts = vi.hoisted(() => vi.fn());

const realtime = vi.hoisted(() => ({
  watch: vi.fn((_topic: string, _options?: RealtimeWatchOptions<unknown>) => ({
    state: 'subscribed' as const,
    error: undefined,
    retry: () => {},
    close: () => {},
  })),
  onOpen: vi.fn(() => () => undefined),
}));

vi.mock('../../client/runtime.js', () => ({
  useMailClient: () => mail,
}));

import { MAIL_VIRTUAL_FOLDER_IDS } from '../../shared/mail.js';
import {
  groupMailMessageListRows,
  mailMessageListRow,
} from '../../shared/message-rows.js';
import type {
  MailClient,
  MailMessage,
  MailMessageSummary,
  MailOutboundAttachmentView,
} from '../../client/mail-client.js';
import MailWorkspacePage from '../../client/pages/mail-workspace-page.js';
import MailTeamPage from '../../client/pages/mail-team-page.js';
import { mailRoutes } from '../../client/routes.js';
import MailRouteSidebar from '../../client/components/mail-route-sidebar.js';
import { useMailComposeAction } from '../../client/hooks/use-mail-compose-action.js';
import { MailWorkspaceProvider } from '../../client/components/mail-workspace-provider.js';
import { MAIL_ROUTE_ID } from '../../client/hooks/use-mail-workspace.js';
import { MAIL_UNREAD_COUNT_CHANGED_EVENT } from '../../client/components/mail-navigation-icon.js';

/** A conversation list page as the server answers it: the messages, newest first, grouped into rows. */
function rowsPage<T extends { readonly items: readonly unknown[] }>(page: T) {
  return {
    ...page,
    items: groupMailMessageListRows(
      page.items as readonly MailMessageSummary[],
    ),
  };
}

describe('[UI][SRV] mail workspace, composer, drafts, and management', () => {
  let user: ReturnType<typeof userEvent.setup>;

  const setFormValue = async (element: HTMLElement, value: string) => {
    // A Select is chosen in as a person does: open it and pick the option shown as `value`.
    if (element.getAttribute('aria-haspopup') === 'listbox') {
      await waitFor(() => expect(element).toBeEnabled());
      await user.click(element);
      await user.click(await screen.findByRole('option', { name: value }));
      return;
    }
    // Seed form state in one change so a timeout cannot leave pending keystrokes for the next test.
    fireEvent.change(element, { target: { value } });
  };

  /** What a Select offers: opens it, reads its options and closes it again. */
  const optionsOf = async (trigger: HTMLElement) => {
    await user.click(trigger);
    const names = within(await screen.findByRole('listbox'))
      .getAllByRole('option')
      .map((option) => option.textContent);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    return names;
  };

  const seedRichTextHtml = (editor: HTMLElement, html: string) => {
    // These tests seed rich editor markup directly to verify serialization rather than keyboard editing.
    editor.innerHTML = html;
    fireEvent.input(editor);
  };

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  beforeEach(() => {
    user = userEvent.setup();
    window.localStorage.clear();
    window.sessionStorage.clear();
    for (const mock of Object.values(mail)) mock.mockReset();
    toasts.mockReset();
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'active',
      },
    ]);
    mail.listManagementAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'active',
        canSync: false,
        canMoveMessages: true,
      },
    ]);
    mail.listProviders.mockResolvedValue([
      {
        type: 'gmail',
        name: 'google',
        label: 'Gmail',
        connection: 'oauth',
        capabilities: {
          receive: true,
          send: true,
          incrementalSync: true,
          pushNotifications: true,
          folders: true,
          labels: true,
          drafts: true,
          moveMessage: true,
          aliases: true,
        },
      },
    ]);
    mail.listFolders.mockResolvedValue([]);
    mail.deleteMessage.mockResolvedValue(undefined);
    mail.listManagedFolders.mockResolvedValue([]);
    mail.listLabels.mockResolvedValue([]);
    mail.listIdentities.mockResolvedValue([
      {
        id: 'identity-1',
        accountId: 'account-1',
        address: 'user@example.com',
        isPrimary: true,
        canSend: true,
      },
    ]);
    mail.listSignatures.mockResolvedValue([]);
    mail.listConversations.mockResolvedValue(rowsPage({ items: [] }));
    mail.countMessages.mockResolvedValue(undefined);
    mail.listManagedMessages.mockResolvedValue({ items: [] });
    mail.manageMessages.mockResolvedValue({
      items: [],
      succeeded: 0,
      failed: 0,
    });
    mail.listTemplates.mockResolvedValue([]);
    mail.sendMessage.mockResolvedValue({
      id: 'submission-1',
      accountId: 'account-1',
      status: 'accepted',
    });
    mail.sendBulk.mockResolvedValue([]);
    mail.saveDraft.mockResolvedValue({ id: 'draft-1', draft: true });
    mail.uploadAttachment.mockResolvedValue({
      id: 'attachment-1',
      fileName: 'report.txt',
      contentType: 'text/plain',
      size: 6,
      expiresAt: '2026-09-08T00:00:00.000Z',
    });
    mail.startSync.mockResolvedValue({
      id: 'sync-1',
      accountId: 'account-1',
      mode: 'incremental',
      phase: 'incremental',
      status: 'pending',
      policy: { maxMessages: 10_000, batchSize: 200 },
      processedMessages: 0,
      processedPages: 0,
      createdAt: '2026-09-06T00:00:00.000Z',
      updatedAt: '2026-09-06T00:00:00.000Z',
    });
  });

  it('does not reload composer metadata on repeated focus or unchanged account responses', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(0);
    // HTTP responses produce new arrays and objects even when data is unchanged.
    const accounts = await mail.listAccounts();
    const providers = await mail.listProviders();
    mail.listAccounts
      .mockClear()
      .mockImplementation(async () => structuredClone(accounts));
    mail.listProviders
      .mockClear()
      .mockImplementation(async () => structuredClone(providers));
    await renderPage(<MailWorkspacePage />);
    const compose = await screen.findByRole('button', { name: 'Compose' });
    // The button appears before accounts and provider capabilities finish loading.
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    await waitFor(() => expect(mail.listIdentities).toHaveBeenCalled());
    await act(async () => {});
    const identities = mail.listIdentities.mock.calls.length;
    const folders = mail.listFolders.mock.calls.length;
    const initialLoads = mail.listAccounts.mock.calls.length;
    await act(async () => {
      // Window focus is a browser lifecycle event, not a user control interaction.
      fireEvent.focus(window);
      fireEvent.focus(window);
    });
    expect(mail.listAccounts).toHaveBeenCalledTimes(initialLoads);
    vi.setSystemTime(30_000);
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(mail.listAccounts).toHaveBeenCalledTimes(initialLoads + 1);
    expect(mail.listIdentities).toHaveBeenCalledTimes(identities);
    expect(mail.listFolders).toHaveBeenCalledTimes(folders);
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(mail.listAccounts).toHaveBeenCalledTimes(initialLoads + 1);
  });

  it('refreshes provider changes without focus and keeps the current reader and composer', async () => {
    const initial = { ...createUnreadMessage('current-mail'), read: true };
    const incoming = { ...createUnreadMessage('new-mail'), read: true };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [initial] }));
    mail.getMessage.mockResolvedValue(initial);
    await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: /current-mail/ }),
    );
    await screen.findByText('Body current-mail');
    await user.click(screen.getByRole('button', { name: 'Compose' }));
    const composer = await screen.findByRole('dialog', { name: 'New message' });
    await setFormValue(
      within(composer).getByLabelText('To'),
      'unfinished@example.com',
    );
    mail.listConversations.mockResolvedValue(
      rowsPage({ items: [incoming, initial] }),
    );
    const watch = realtime.watch as unknown as {
      mock: {
        calls: [string, { onEvent: (event: { payload: unknown }) => void }][];
      };
    };
    const listener = watch.mock.calls.at(-1)![1].onEvent;
    act(() => listener({ payload: { kind: 'mail.changed' } }));
    await screen.findByRole('button', { name: /new-mail/ });
    expect(screen.getByText('Body current-mail')).toBeInTheDocument();
    expect(within(composer).getByLabelText('To')).toHaveValue(
      'unfinished@example.com',
    );
  });

  it('links first-time users to the accounts page the application names', async () => {
    mail.listAccounts.mockResolvedValue([]);
    await renderPage(<MailWorkspacePage accountsHref='/mailboxes/accounts' />);
    const connect = await screen.findByRole('link', {
      name: 'Connect mail account',
    });
    expect(connect).toHaveAttribute('href', '/mailboxes/accounts');
    // Compose sits beside the mailboxes, so it waits for one to be connected.
    expect(
      screen.queryByRole('button', { name: 'Compose' }),
    ).not.toBeInTheDocument();
  });

  it('offers only connecting an account on a phone while there is no mailbox', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly report: ResizeObserverCallback) {}
        observe(): void {
          this.report(
            [{ contentRect: new DOMRect(0, 0, 358, 600) } as never],
            this as never,
          );
        }
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    try {
      mail.listAccounts.mockResolvedValue([]);
      await renderPage(
        <MailWorkspacePage accountsHref='/mailboxes/accounts' />,
      );
      await screen.findByRole('link', { name: 'Connect mail account' });
      expect(
        screen.queryByRole('button', { name: 'Compose' }),
      ).not.toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('shows no setup link when the application names no accounts page', async () => {
    mail.listAccounts.mockResolvedValue([]);
    await renderPage(<MailWorkspacePage />);
    await screen.findByText('Connect your first mailbox');
    expect(
      screen.queryByRole('link', { name: 'Connect mail account' }),
    ).not.toBeInTheDocument();
  });

  it.each(['/', '/main', '/team/crm'])(
    'links production empty workspaces under %s',
    async (basePath) => {
      vi.stubEnv('DEV', false);
      const runtimeConfig = document.getElementById('nocobase-runtime-config')!;
      const originalConfig = runtimeConfig.textContent;
      runtimeConfig.textContent = JSON.stringify({
        version: 1,
        config: { app: { basePath } },
      });
      try {
        mail.listAccounts.mockResolvedValue([]);
        await renderPage(
          <MailWorkspacePage
            accountsHref='/mailboxes/accounts?from=workspace'
            headerActions={<button type='button'>Application action</button>}
          />,
        );
        const connect = await screen.findByRole('link', {
          name: 'Connect mail account',
        });
        expect(connect).toHaveAttribute(
          'href',
          `${basePath === '/' ? '' : basePath}/mailboxes/accounts?from=workspace`,
        );
        expect(
          screen.getByRole('button', { name: 'Application action' }),
        ).toBeEnabled();
        expect(
          screen.queryByRole('button', { name: 'Compose' }),
        ).not.toBeInTheDocument();
        expect(
          screen.getByRole('button', { name: 'Sync all mailboxes' }),
        ).toBeDisabled();
        expect(
          document.querySelector('a[href*="/dev/mail/accounts"]'),
        ).toBeNull();
      } finally {
        runtimeConfig.textContent = originalConfig;
        vi.unstubAllEnvs();
      }
    },
  );

  it.each([undefined, ''])(
    'does not invent a personal account route without accountsHref %j',
    async (accountsHref) => {
      mail.listAccounts.mockResolvedValue([]);
      const { rerender } = await renderPage(
        <MailWorkspacePage
          accountsHref={accountsHref}
          headerActions={<button type='button'>Application action</button>}
        />,
      );
      await screen.findByText('Connect your first mailbox');
      expect(
        screen.queryByRole('link', { name: 'Connect mail account' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'Mail settings' }),
      ).not.toBeInTheDocument();
      expect(
        document.querySelector('a[href*="/dev/mail/accounts"]'),
      ).toBeNull();
      rerender(<MailWorkspacePage accountsHref='/mailboxes/accounts' />);
      expect(
        screen.getByRole('link', { name: 'Connect mail account' }),
      ).toHaveAttribute('href', '/mailboxes/accounts');
    },
  );

  it('does not invent account links for a populated workspace either', async () => {
    await renderPage(<MailWorkspacePage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    expect(
      screen.queryByRole('link', { name: 'Mail settings' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Connect mail account' }),
    ).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="/dev/mail/accounts"]')).toBeNull();
  });

  it('leaves its navigation to the Mail route sidebar, which shows the chosen view on the page', async () => {
    const closeMobile = vi.fn();
    const { container } = await renderPage(
      <RouteSidebarContext.Provider value={MAIL_ROUTE_ID}>
        <MailWorkspaceProvider>
          <MailRouteSidebar
            closeMobile={closeMobile}
            collapsed={false}
            routeId={MAIL_ROUTE_ID}
          />
          <MailWorkspacePage />
        </MailWorkspaceProvider>
      </RouteSidebarContext.Provider>,
      '/mailboxes',
    );
    const starred = await screen.findByRole('button', { name: 'Starred' });
    expect(
      container.querySelector('[data-slot=mail-navigation-pane]'),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Mailboxes and folders' }),
    ).not.toBeInTheDocument();
    // The sidebar and the page share one navigation.
    expect(mail.listAccounts).toHaveBeenCalledTimes(1);
    await user.click(starred);
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({ starred: true }),
      ),
    );
    expect(closeMobile).toHaveBeenCalled();
  });

  it('leaves Compose to the shell that draws the sidebar action, which opens the shared composer', async () => {
    const { result } = renderHook(() => useMailComposeAction());
    // Outside the Mail pages, and for people who may not use Mail, there is nothing to offer.
    expect(result.current).toBeUndefined();

    function Shell(): ReactElement {
      const action = useMailComposeAction();
      return (
        <>
          {action ? (
            <button
              disabled={action.disabled}
              onClick={action.onSelect}
              type='button'
            >
              Shell compose
            </button>
          ) : null}
          <MailRouteSidebar
            closeMobile={() => undefined}
            collapsed={false}
            primaryActionShown
            routeId={MAIL_ROUTE_ID}
          />
        </>
      );
    }
    await renderPage(
      <MailWorkspaceProvider>
        <Shell />
      </MailWorkspaceProvider>,
      '/mailboxes/team',
    );
    const compose = await screen.findByRole('button', {
      name: 'Shell compose',
    });
    await waitFor(() => expect(compose).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Starred' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Compose' })).toBeNull();
    await user.click(compose);
    expect(
      await screen.findByRole('dialog', { name: 'New message' }),
    ).toBeVisible();
    // One composer at a time.
    expect(compose).toBeDisabled();
  });

  it.each(['mail', 'mailTeam', 'mailAccounts'])(
    'restores the shared navigation when the %s page is retried after the Mail client could not be downloaded',
    async (name) => {
      const downloadFailure = new TypeError('Failed to fetch');
      const loadPage = routeDefinition(name).componentLoader!;
      vi.doMock('../../client/mail-client.js', () => {
        throw downloadFailure;
      });
      try {
        mail.listAccounts.mockRejectedValueOnce(downloadFailure);
        mail.listProviders.mockRejectedValueOnce(downloadFailure);
        mail.listLabels.mockRejectedValueOnce(downloadFailure);
        await renderPage(
          <MailWorkspaceProvider>
            <MailRouteSidebar
              closeMobile={() => undefined}
              collapsed={false}
              routeId={MAIL_ROUTE_ID}
            />
          </MailWorkspaceProvider>,
          '/mailboxes',
        );
        await waitFor(() => expect(mail.listAccounts).toHaveBeenCalledOnce());
        await expect(loadPage()).rejects.toThrow();
        expect(screen.queryByRole('button', { name: 'Compose' })).toBeNull();
      } finally {
        vi.doUnmock('../../client/mail-client.js');
      }
      // The page's Retry loads the page again; nothing else is pressed.
      await act(async () => {
        await loadPage();
      });
      expect(
        await screen.findByRole('button', { name: 'Compose' }),
      ).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Starred' })).toBeVisible();
      expect(mail.listAccounts).toHaveBeenCalledTimes(2);
    },
  );

  it('offers no Compose without a connected account', async () => {
    mail.listAccounts.mockResolvedValue([]);
    const seen = vi.fn();
    function Probe(): null {
      seen(useMailComposeAction());
      return null;
    }
    await renderPage(
      <MailWorkspaceProvider>
        <Probe />
      </MailWorkspaceProvider>,
      '/mailboxes',
    );
    await waitFor(() => expect(mail.listAccounts).toHaveBeenCalled());
    await act(async () => {});
    expect(seen.mock.calls.every(([action]) => action === undefined)).toBe(
      true,
    );
  });

  it('marks each row with its account only among several accounts', async () => {
    const [account] = await mail.listAccounts();
    mail.listConversations.mockResolvedValue(
      rowsPage({ items: [ACCOUNT_MARK_MESSAGE] }),
    );
    const marks = () =>
      document.querySelectorAll('[data-slot=mail-message-row-account]');
    const single = await renderPage(<MailWorkspacePage />);
    expect(await screen.findByText('Quarterly plan')).toBeVisible();
    expect(marks()).toHaveLength(0);
    await single.unmount();

    mail.listAccounts.mockResolvedValue([
      account,
      { ...account, id: 'account-2', address: 'sales@example.com' },
    ]);
    await renderPage(<MailWorkspacePage />);
    expect(await screen.findByText('Quarterly plan')).toBeVisible();
    await waitFor(() => expect(marks()).toHaveLength(1));
  });

  it('loads the shared navigation only on the Mail pages', async () => {
    vi.useFakeTimers();
    const { container } = await renderPage(
      <MailWorkspaceProvider>
        <MailRouteSidebar
          closeMobile={() => undefined}
          collapsed={false}
          routeId={MAIL_ROUTE_ID}
        />
      </MailWorkspaceProvider>,
      '/orders',
    );
    await act(async () => vi.advanceTimersByTimeAsync(50));
    expect(mail.listAccounts).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the composer and the chosen view while the phone drawer closes and Mail pages change', async () => {
    function Shell(): ReactElement {
      // The phone drawer: the route sidebar's content leaves the page while it is closed.
      const [drawer, setDrawer] = useState(true);
      const navigate = useNavigate();
      const { pathname } = useLocation();
      return (
        <>
          {drawer ? (
            <MailRouteSidebar
              closeMobile={() => setDrawer(false)}
              collapsed={false}
              routeId={MAIL_ROUTE_ID}
            />
          ) : null}
          <button onClick={() => setDrawer(true)} type='button'>
            Open drawer
          </button>
          {['/mailboxes', '/mailboxes/team', '/mailboxes/accounts'].map(
            (path) => (
              <button
                key={path}
                onClick={() => void navigate(path)}
                type='button'
              >
                {`Go to ${path}`}
              </button>
            ),
          )}
          <output data-testid='path'>{pathname}</output>
        </>
      );
    }
    await renderPage(
      <MailWorkspaceProvider>
        <Shell />
      </MailWorkspaceProvider>,
      '/mailboxes/team',
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Compose' }));
    const composer = await screen.findByRole('dialog', { name: 'New message' });
    expect(
      screen.queryByRole('button', { name: 'Starred' }),
    ).not.toBeInTheDocument();
    await setFormValue(
      within(composer).getByLabelText('To'),
      'kept@example.com',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Go to /mailboxes/accounts' }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('path')).toHaveTextContent(
        '/mailboxes/accounts',
      ),
    );
    expect(
      within(
        screen.getByRole('dialog', { name: 'New message' }),
      ).getByLabelText('To'),
    ).toHaveValue('kept@example.com');

    // A view picked from another Mail page shows on the Mail page and stays chosen across the pages.
    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Starred' }));
    await waitFor(() =>
      expect(screen.getByTestId('path')).toHaveTextContent(/^\/mailboxes$/),
    );
    expect(
      screen.queryByRole('button', { name: 'Starred' }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Go to /mailboxes/team' }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('path')).toHaveTextContent('/mailboxes/team'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go to /mailboxes' }));
    await waitFor(() =>
      expect(screen.getByTestId('path')).toHaveTextContent(/^\/mailboxes$/),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    expect(
      await screen.findByRole('button', { name: 'Starred' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(mail.listAccounts).toHaveBeenCalledTimes(1);
  });

  it('follows mail and account changes made in other windows while another Mail page is open', async () => {
    vi.useFakeTimers();
    await renderPage(
      <MailWorkspaceProvider>
        <MailRouteSidebar
          closeMobile={() => undefined}
          collapsed={false}
          routeId={MAIL_ROUTE_ID}
        />
      </MailWorkspaceProvider>,
      '/mailboxes/accounts',
    );
    await vi.waitFor(() => screen.getByRole('button', { name: 'Starred' }));
    expect(mail.listAccounts).toHaveBeenCalledTimes(1);
    const countCalls = mail.countMessages.mock.calls.length;
    const watch = realtime.watch as unknown as {
      mock: {
        calls: [
          string,
          {
            onReady?: () => void;
            onEvent: (event: { payload: unknown }) => void;
          },
        ][];
      };
    };
    const options = watch.mock.calls.at(-1)![1];
    // The subscription becoming ready right after loading changes nothing.
    act(() => options.onReady?.());
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'reauthorizationRequired',
      },
    ]);
    // A burst of changes reloads the accounts and the counts once.
    act(() => {
      options.onEvent({ payload: { kind: 'mail.changed' } });
      options.onEvent({ payload: { kind: 'mail.changed' } });
    });
    await act(async () => vi.advanceTimersByTimeAsync(100));
    expect(mail.listAccounts).toHaveBeenCalledTimes(2);
    await act(async () => vi.advanceTimersByTimeAsync(300));
    expect(mail.countMessages.mock.calls.length).toBeGreaterThan(countCalls);
    await act(async () => vi.advanceTimersByTimeAsync(400));
    vi.useRealTimers();
    expect(mail.listAccounts).toHaveBeenCalledTimes(2);
  });

  it('loads one navigation when the route sidebar is turned off and the page draws its own column', async () => {
    // Without the route sidebar, the page shows its navigation column but the provider still owns its state.
    vi.useFakeTimers();
    const earlierWatches = realtime.watch.mock.calls.length;
    const { container } = await renderPage(
      <MailWorkspaceProvider>
        <MailWorkspacePage />
      </MailWorkspaceProvider>,
      '/mailboxes',
    );
    await vi.waitFor(() =>
      expect(
        container.querySelector('[data-slot=mail-navigation-pane]'),
      ).not.toBeNull(),
    );
    await vi.waitFor(() => screen.getByRole('button', { name: 'Starred' }));
    await act(async () => vi.advanceTimersByTimeAsync(200));
    expect(mail.listAccounts).toHaveBeenCalledTimes(1);
    expect(mail.listProviders).toHaveBeenCalledTimes(1);
    expect(mail.listLabels).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(100));
    expect(mail.countMessages.mock.calls.length).toBeGreaterThan(0);
    await act(async () => vi.advanceTimersByTimeAsync(200));
    const firstCounts = mail.countMessages.mock.calls.length;
    const watch = realtime.watch as unknown as {
      mock: {
        calls: [
          string,
          {
            onReady?: () => void;
            onEvent: (event: { payload: unknown }) => void;
          },
        ][];
      };
    };
    // One change reaches every subscription the page and the provider hold; the navigation reloads once.
    act(() => {
      for (const [, options] of watch.mock.calls.slice(earlierWatches)) {
        options.onReady?.();
        options.onEvent({ payload: { kind: 'mail.changed' } });
      }
    });
    await act(async () => vi.advanceTimersByTimeAsync(100));
    expect(mail.listAccounts).toHaveBeenCalledTimes(2);
    await act(async () => vi.advanceTimersByTimeAsync(400));
    vi.useRealTimers();
    expect(mail.listAccounts).toHaveBeenCalledTimes(2);
    expect(mail.listProviders).toHaveBeenCalledTimes(2);
    expect(mail.listLabels).toHaveBeenCalledTimes(2);
    expect(mail.countMessages.mock.calls.length).toBe(firstCounts * 2);
    // Compose opens the one composer the Mail pages share.
    await user.click(screen.getByRole('button', { name: 'Compose' }));
    expect(
      await screen.findAllByRole('dialog', { name: 'New message' }),
    ).toHaveLength(1);
  });

  it('writes a message from a template with Use now on Mail settings, keeping the signature', async () => {
    mail.listTemplates.mockResolvedValue([DEMO_TEMPLATE]);
    mail.listSignatures.mockResolvedValue([DEFAULT_SIGNATURE]);
    function Settings(): ReactElement {
      const { t } = useTranslation(MAIL_PLUGIN_NS);
      const state = useMailAccountsSettings();
      return <MailAccountsSettingsView state={state} t={t} />;
    }
    await renderPage(
      <MailWorkspaceProvider>
        <Settings />
      </MailWorkspaceProvider>,
      '/mailboxes/accounts?tab=templates',
    );
    await user.click(
      await screen.findByRole('button', { name: /^Demo reply/ }),
    );
    const useNow = await screen.findByRole('button', { name: 'Use now' });
    await waitFor(() => expect(useNow).toBeEnabled());
    await user.click(useNow);
    const composer = await screen.findByRole('dialog', { name: 'New message' });
    await waitFor(() =>
      expect(within(composer).getByLabelText('Subject')).toHaveValue(
        'Demo for {{customer.name}}',
      ),
    );
    const body = within(composer).getByLabelText('Message body');
    await waitFor(() => expect(body).toHaveTextContent('Regards, Sales'));
    expect(body).toHaveTextContent('We booked your demo');
  });

  it('fills a template with the Mail page variables in the composer the Mail pages share', async () => {
    mail.listTemplates.mockResolvedValue([DEMO_TEMPLATE]);
    await renderPage(
      <RouteSidebarContext.Provider value={MAIL_ROUTE_ID}>
        <MailWorkspaceProvider>
          <MailRouteSidebar
            closeMobile={() => undefined}
            collapsed={false}
            routeId={MAIL_ROUTE_ID}
          />
          <MailWorkspacePage
            templateVariables={{ customer: { name: 'Ada' } }}
          />
        </MailWorkspaceProvider>
      </RouteSidebarContext.Provider>,
      '/mailboxes',
    );
    const [compose] = await screen.findAllByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose!);
    await user.click(await screen.findByRole('button', { name: 'Template' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Demo reply' }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Subject')).toHaveValue('Demo for Ada'),
    );
  });

  it.each([
    ['legacyMail', '/mail', '/mailboxes'],
    ['legacyMailTeam', '/mail/team', '/mailboxes/team'],
    ['legacyMailAccounts', '/mail/accounts', '/mailboxes/accounts'],
    ['mailAccountsLegacy', '/me/mail', '/mailboxes/accounts'],
  ])(
    'replaces the former address of %s, %s, with %s, keeping its query and hash',
    async (name, from, to) => {
      const { default: Redirect } =
        await routeDefinition(name).componentLoader();
      function Location(): ReactElement {
        const { pathname, search, hash } = useLocation();
        return (
          <output>{`${useNavigationType()} ${pathname}${search}${hash}`}</output>
        );
      }
      await renderPage(
        <Routes>
          <Route element={<Redirect />} path={from} />
          <Route element={<Location />} path={to} />
        </Routes>,
        `${from}?mailAuthorization=success&mailAccountId=acc_1#section`,
      );
      expect(await screen.findByRole('status')).toHaveTextContent(
        `REPLACE ${to}?mailAuthorization=success&mailAccountId=acc_1#section`,
      );
    },
  );

  it('keeps production account management and application actions beside Compose and Sync', async () => {
    const extraAction = vi.fn();
    mail.getSyncRun.mockResolvedValue({
      ...(await mail.startSync()),
      status: 'completed',
    });
    mail.startSync.mockClear();
    await renderPage(
      <MailWorkspacePage
        accountsHref='/mailboxes/accounts'
        headerActions={
          <button type='button' onClick={extraAction}>
            Application action
          </button>
        }
      />,
    );
    const compose = await screen.findByRole('button', { name: 'Compose' });
    const sync = screen.getByRole('button', { name: 'Sync all mailboxes' });
    await waitFor(() => expect(compose).toBeEnabled());
    expect(
      await screen.findByRole('link', { name: 'Mail settings' }),
    ).toHaveAttribute('href', '/mailboxes/accounts');
    expect(
      screen.queryByRole('link', { name: 'Connect mail account' }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(sync).toBeEnabled());
    await user.click(
      screen.getByRole('button', { name: 'Application action' }),
    );
    expect(extraAction).toHaveBeenCalledOnce();
    await user.click(sync);
    await waitFor(() =>
      expect(mail.startSync).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: 'account-1' }),
      ),
    );
    await user.click(compose);
    await screen.findByRole('dialog', { name: 'New message' });
  });

  it('shows registered workspace actions after Compose and Sync and a registered aside beside the open message', async () => {
    const extensions = new MailExtensions();
    const reloadSeen = vi.fn();
    extensions.slots.workspaceActions.add({
      name: 'crm-import',
      component: ({ accounts, reload }: MailWorkspaceActionProps) => (
        <button
          type='button'
          onClick={() => {
            reloadSeen(accounts.length);
            reload();
          }}
        >
          Import from CRM
        </button>
      ),
    });
    extensions.slots.messageAside.add({
      name: 'customer',
      component: ({ addresses }: MailMessageAsideProps) => (
        <p>Customer of {addresses.join(' ')}</p>
      ),
    });
    const message = createUnreadMessage('opened');
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    await renderWithApp(
      <MailWorkspacePage
        headerActions={<button type='button'>Application action</button>}
      />,
      {
        namespace: MAIL_PLUGIN_NS,
        namespaces: { [MAIL_PLUGIN_NS]: locales },
        services: (app) => {
          app.container.singleton(mailExtensionsToken, () => extensions);
        },
      },
    );
    const action = await screen.findByRole('button', {
      name: 'Import from CRM',
    });
    expect(
      screen.getByRole('button', { name: 'Application action' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Compose' }),
    ).toBeInTheDocument();
    await user.click(action);
    expect(reloadSeen).toHaveBeenCalledWith(1);
    expect(screen.queryByText(/^Customer of/u)).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /opened/ }));
    await screen.findByText('Body opened');
    expect(await screen.findByText(/^Customer of/u)).toBeInTheDocument();
  });

  it.each(['suspended', 'removing'])(
    'offers account recovery when the only mailbox is %s',
    async (status) => {
      mail.listAccounts.mockResolvedValue([
        {
          id: 'account-1',
          userId: 'user-1',
          provider: { type: 'gmail', name: 'google' },
          address: 'user@example.com',
          scopes: [],
          status,
        },
      ]);
      await renderPage(
        <MailWorkspacePage accountsHref='/mailboxes/accounts' />,
      );
      expect(
        await screen.findByRole('link', { name: 'Connect mail account' }),
      ).toHaveAttribute('href', '/mailboxes/accounts');
      expect(
        screen.queryByRole('button', { name: 'Compose' }),
      ).not.toBeInTheDocument();
    },
  );

  it('keeps composer errors and entered text when the mailbox refreshes', async () => {
    mail.listTemplates.mockRejectedValue(new Error('templates unavailable'));
    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    const editor = await screen.findByRole('dialog', { name: 'New message' });
    expect(await within(editor).findByRole('alert')).toHaveTextContent(
      'templates unavailable',
    );
    await setFormValue(
      within(editor).getByLabelText('To'),
      'draft@example.com',
    );
    await setFormValue(screen.getByLabelText('Search mail'), 'project');
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'project' }),
      ),
    );
    // A search that finds nothing is not an empty folder.
    expect(
      await screen.findByText('No messages match this mailbox view.'),
    ).toBeVisible();
    expect(within(editor).getByRole('alert')).toHaveTextContent(
      'templates unavailable',
    );
    expect(within(editor).getByLabelText('To')).toHaveValue(
      'draft@example.com',
    );
    expect(screen.getByRole('button', { name: 'Compose' })).toBeDisabled();
    expect(editor).not.toHaveAttribute('aria-modal', 'true');
  });

  it('keeps navigation and the current list visible while reading a conversation', async () => {
    const message = {
      id: 'reading-1',
      accountId: 'account-1',
      subject: 'Reading flow',
      from: { address: 'sender@example.com' },
      to: [],
      cc: [],
      bcc: [],
      folderIds: [],
      labelIds: [],
      attachments: [],
      read: true,
      starred: false,
      text: 'Message content',
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: /Reading flow/ }),
    );
    expect(await screen.findByText('Message content')).toBeInTheDocument();
    const requests = mail.listConversations.mock.calls.length;
    expect(
      screen.getByRole('button', { name: 'Back to message list' }),
    ).toHaveClass('@min-[56rem]/mail:hidden');
    expect(
      screen.getByRole('button', { name: 'Mailboxes and folders' }),
    ).toHaveClass('@min-[56rem]/mail:hidden');
    expect(screen.getByRole('combobox', { name: 'Account' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Reading flow/ }),
    ).toBeInTheDocument();
    expect(mail.listConversations).toHaveBeenCalledTimes(requests);
  });

  it('keeps the mounted list, page and scroll position when returning and ignores late details', async () => {
    const first = { ...createUnreadMessage('First mobile page'), read: true };
    const second = { ...createUnreadMessage('Second mobile page'), read: true };
    mail.listConversations.mockResolvedValueOnce(
      rowsPage({
        items: [first],
        nextCursor: 'mobile-page-2',
      }),
    );
    mail.listConversations.mockResolvedValueOnce(rowsPage({ items: [second] }));
    let resolveDetails!: (message: typeof second) => void;
    mail.getMessage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveDetails = resolve;
        }),
    );
    const { container } = await renderPage(<MailWorkspacePage />);
    await screen.findByText(first.subject);
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText(second.subject);
    const list = screen.getByRole('region', { name: 'Mailboxes' });
    list.scrollTop = 137;
    const requests = mail.listConversations.mock.calls.length;
    await user.click(
      screen.getByRole('button', { name: new RegExp(second.subject) }),
    );
    expect(container.querySelector('[data-slot=mail-list-pane]')).toHaveClass(
      'hidden',
    );
    expect(
      container.querySelector('[data-slot=mail-conversation-pane]'),
    ).toHaveClass('flex');
    expect(screen.getByRole('region', { name: 'Mailboxes' })).toBe(list);
    await user.click(
      screen.getByRole('button', { name: 'Back to message list' }),
    );
    await act(async () => {
      resolveDetails(second);
    });
    expect(container.querySelector('[data-slot=mail-list-pane]')).toHaveClass(
      'flex',
    );
    expect(
      container.querySelector('[data-slot=mail-conversation-pane]'),
    ).toHaveClass('hidden');
    expect(screen.getByRole('region', { name: 'Mailboxes' })).toBe(list);
    expect(list.scrollTop).toBe(137);
    expect(screen.getByText('Page 2')).toBeInTheDocument();
    expect(screen.queryByText(second.text)).not.toBeInTheDocument();
    expect(mail.listConversations).toHaveBeenCalledTimes(requests);
    expect(mail.updateMessage).not.toHaveBeenCalled();
  });

  it('closes mailbox navigation for the current folder and returns from the conversation', async () => {
    const message = {
      ...createUnreadMessage('Mobile drawer message'),
      read: true,
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    const { container } = await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: new RegExp(message.subject) }),
    );
    await screen.findByText(message.text);
    const requests = mail.listConversations.mock.calls.length;
    await user.click(
      screen.getByRole('button', { name: 'Mailboxes and folders' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Mailboxes and folders',
    });
    const currentFolder = drawer.querySelector<HTMLButtonElement>(
      'button[aria-current="page"]',
    );
    expect(currentFolder).not.toBeNull();
    await user.click(currentFolder!);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(container.querySelector('[data-slot=mail-list-pane]')).toHaveClass(
      'flex',
    );
    expect(
      container.querySelector('[data-slot=mail-conversation-pane]'),
    ).toHaveClass('hidden');
    expect(mail.listConversations).toHaveBeenCalledTimes(requests);
  });

  it.each(['Unread', 'Starred', 'Sent', 'Drafts'])(
    'closes the drawer and switches to %s',
    async (name) => {
      await renderPage(<MailWorkspacePage />);
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
      );
      await user.click(
        screen.getByRole('button', { name: 'Mailboxes and folders' }),
      );
      const drawer = await screen.findByRole('dialog', {
        name: 'Mailboxes and folders',
      });
      await user.click(within(drawer).getByRole('button', { name }));
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(mail.listConversations).toHaveBeenLastCalledWith(
          expect.objectContaining(
            name === 'Unread'
              ? { unread: true }
              : name === 'Starred'
                ? { starred: true }
                : {
                    folderId:
                      name === 'Sent'
                        ? MAIL_VIRTUAL_FOLDER_IDS.sent
                        : MAIL_VIRTUAL_FOLDER_IDS.drafts,
                  },
          ),
        ),
      );
    },
  );

  it('closes navigation on account and label changes', async () => {
    mail.listLabels.mockResolvedValue([
      { id: 'mobile-label', name: 'Customer', color: 'blue' },
    ]);
    await renderPage(<MailWorkspacePage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    await user.click(
      screen.getByRole('button', { name: 'Mailboxes and folders' }),
    );
    let drawer = await screen.findByRole('dialog', {
      name: 'Mailboxes and folders',
    });
    await setFormValue(
      within(drawer).getByRole('combobox', { name: 'Account' }),
      'user@example.com',
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({ accountId: 'account-1' }),
      ),
    );
    await user.click(
      screen.getByRole('button', { name: 'Mailboxes and folders' }),
    );
    drawer = await screen.findByRole('dialog', {
      name: 'Mailboxes and folders',
    });
    await user.click(within(drawer).getByRole('button', { name: 'Customer' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({
          accountId: 'account-1',
          labelId: 'mobile-label',
        }),
      ),
    );
  });

  it('focuses the narrow reader and restores its retained row without scrolling', async () => {
    const message = { ...createUnreadMessage('Keyboard reading'), read: true };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    await renderPage(<MailWorkspacePage />);
    const row = await screen.findByRole('button', {
      name: new RegExp(message.subject),
    });
    const navigation = screen.getByRole('button', {
      name: 'Mailboxes and folders',
    });
    const bounds = new DOMRect(0, 0, 160, 36);
    vi.spyOn(navigation, 'getClientRects').mockReturnValue(
      Object.assign([bounds], { item: () => bounds }),
    );
    const list = screen.getByRole('region', { name: 'Mailboxes' });
    list.scrollTop = 137;
    row.focus();
    await user.click(row);
    const back = screen.getByRole('button', { name: 'Back to message list' });
    await waitFor(() => expect(back).toHaveFocus());
    await screen.findByText(message.text);
    await user.click(back);
    await waitFor(() => expect(row).toHaveFocus());
    expect(list.scrollTop).toBe(137);
  });

  it('returns from the conversation to the list with one Back on a phone, and leaves Mail with the next', async () => {
    vi.stubGlobal('innerWidth', 390);
    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { isActive: true },
    });
    onTestFinished(() => {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(navigator, 'userActivation');
    });
    let back!: () => void;
    function Pages() {
      const navigate = useNavigate();
      useEffect(() => {
        back = () => void navigate(-1);
      });
      return (
        <Routes>
          <Route path='/mail' element={<MailWorkspacePage />} />
          <Route
            path='/'
            element={
              <button onClick={() => void navigate('/mail')}>Open Mail</button>
            }
          />
        </Routes>
      );
    }
    const first = { ...createUnreadMessage('Phone first'), read: true };
    const second = {
      ...createUnreadMessage('Phone second'),
      id: 'phone-second',
      read: true,
    };
    mail.listConversations.mockResolvedValue(
      rowsPage({ items: [first, second] }),
    );
    mail.getMessage.mockImplementation(async (_account, id) =>
      id === second.id ? second : first,
    );
    const { container } = await renderPage(<Pages />, '/');
    await user.click(screen.getByRole('button', { name: 'Open Mail' }));
    const row = (message: MailMessageSummary) =>
      screen.findByRole('button', { name: new RegExp(message.subject) });
    const reading = () =>
      !container
        .querySelector('[data-slot=mail-conversation-pane]')!
        .classList.contains('hidden');

    await user.click(await row(first));
    await waitFor(() => expect(reading()).toBe(true));
    await act(async () => back());
    await waitFor(() => expect(reading()).toBe(false));
    await waitFor(async () => expect(await row(first)).toHaveFocus());

    // Returning with the page's own button leaves no entry behind, so Back from the list still leaves at once.
    await user.click(await row(second));
    await user.click(
      screen.getByRole('button', { name: 'Back to message list' }),
    );
    await waitFor(() => expect(reading()).toBe(false));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    await act(async () => back());
    expect(
      await screen.findByRole('button', { name: 'Open Mail' }),
    ).toBeVisible();
  });

  describe('private note', () => {
    const openMessage = async (note?: string) => {
      const message = {
        ...createUnreadMessage('Note mail'),
        read: true,
        ...(note ? { note } : {}),
      };
      mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
      mail.getMessage.mockResolvedValue(message);
      return message;
    };
    const openNote = async () => {
      await user.click(
        await screen.findByRole('button', { name: 'More actions' }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: /^(Edit note|Note)$/ }),
      );
      return screen.findByRole('dialog', { name: 'Note' });
    };
    const noteDialog = () => screen.queryByRole('dialog', { name: 'Note' });
    const noteField = () => screen.getByRole('textbox', { name: 'Note' });
    const question = () =>
      screen.findByRole('alertdialog', { name: 'Discard unsaved changes?' });
    const answer = async (name: 'Keep editing' | 'Discard changes') => {
      await user.click(within(await question()).getByRole('button', { name }));
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );
    };
    const readMessage = async () => {
      await user.click(
        await screen.findByRole('button', { name: /Note mail/ }),
      );
      await screen.findByText('Body Note mail');
    };

    it.each([
      [
        'Cancel',
        () => user.click(screen.getByRole('button', { name: 'Cancel' })),
      ],
      [
        'the close button',
        () => user.click(screen.getByRole('button', { name: 'Close' })),
      ],
      ['Escape', () => user.keyboard('{Escape}')],
    ])('asks before %s drops an edited note', async (_name, leave) => {
      await openMessage('Saved note');
      await renderPage(<MailWorkspacePage />);
      await readMessage();

      await openNote();
      await leave();
      await waitFor(() => expect(noteDialog()).not.toBeInTheDocument());
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

      await openNote();
      await setFormValue(noteField(), 'Edited note');
      await leave();
      await answer('Keep editing');
      expect(noteField()).toHaveValue('Edited note');

      await leave();
      await answer('Discard changes');
      await waitFor(() => expect(noteDialog()).not.toBeInTheDocument());
      await openNote();
      expect(noteField()).toHaveValue('Saved note');
      expect(mail.updateMessage).not.toHaveBeenCalled();
    });

    /** Opens a new note from a page before Mail; `back` is the browser's Back and `tapped` whether a tap still counts. */
    const writeNoteAt = async (width: number) => {
      const activation = { isActive: true };
      vi.stubGlobal('innerWidth', width);
      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        value: activation,
      });
      onTestFinished(() => {
        vi.unstubAllGlobals();
        Reflect.deleteProperty(navigator, 'userActivation');
      });
      let goBack!: () => void;
      function Pages() {
        const navigate = useNavigate();
        useEffect(() => {
          goBack = () => void navigate(-1);
        });
        return (
          <Routes>
            <Route path='/mail' element={<MailWorkspacePage />} />
            <Route
              path='/'
              element={
                <button onClick={() => void navigate('/mail')}>
                  Open Mail
                </button>
              }
            />
          </Routes>
        );
      }
      const message = await openMessage();
      await renderPage(<Pages />, '/');
      await user.click(screen.getByRole('button', { name: 'Open Mail' }));
      await readMessage();
      await openNote();
      await setFormValue(noteField(), 'Call the finance team');
      return {
        message,
        activation,
        back: () => act(async () => goBack()),
      };
    };

    it.each([
      ['a phone', 390],
      ['a desktop', 1440],
    ])(
      'asks every time Back would drop an unsaved note on %s',
      async (_name, width) => {
        const { back } = await writeNoteAt(width);
        for (let attempt = 0; attempt < 3; attempt += 1) {
          await back();
          await answer('Keep editing');
          expect(noteField()).toHaveValue('Call the finance team');
          expect(screen.getByText('Body Note mail')).toBeInTheDocument();
        }
        await back();
        await answer('Discard changes');
        await waitFor(() => expect(noteDialog()).not.toBeInTheDocument());
        // On a phone Back only closes the note; on a desktop it was leaving the page.
        if (width === 390) {
          expect(screen.getByText('Body Note mail')).toBeInTheDocument();
          // The note left no history entry behind: the next Back returns to the list and the one after leaves Mail.
          await back();
          await waitFor(() =>
            expect(
              screen.queryByText('Body Note mail'),
            ).not.toBeInTheDocument(),
          );
          expect(
            screen.queryByRole('button', { name: 'Open Mail' }),
          ).not.toBeInTheDocument();
          await back();
        }
        expect(
          await screen.findByRole('button', { name: 'Open Mail' }),
        ).toBeVisible();
      },
    );

    it.each([
      ['repeatedly right after the tap', true, 5],
      ['once a slow save outlived the tap', false, 1],
    ])(
      'keeps the message open when a phone goes back %s while saving, and asks after a failure',
      async (_name, isActive, presses) => {
        const { activation, back } = await writeNoteAt(390);
        let fail!: (cause: Error) => void;
        mail.updateMessage.mockReturnValueOnce(
          new Promise((_resolve, reject) => {
            fail = reject;
          }),
        );
        await user.click(screen.getByRole('button', { name: 'Save note' }));
        activation.isActive = isActive;
        for (let press = 0; press < presses; press += 1) {
          await back();
          expect(screen.getByText('Body Note mail')).toBeInTheDocument();
          expect(noteDialog()).toBeInTheDocument();
          expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        }
        activation.isActive = false;
        await act(async () => fail(new Error('The mailbox is offline.')));
        await screen.findByText('The mailbox is offline.');

        await back();
        expect(await question()).toBeVisible();
        activation.isActive = true;
        await answer('Discard changes');
        await waitFor(() => expect(noteDialog()).not.toBeInTheDocument());
        expect(screen.getByText('Body Note mail')).toBeInTheDocument();
        await back();
        await waitFor(() =>
          expect(screen.queryByText('Body Note mail')).not.toBeInTheDocument(),
        );
        expect(
          screen.queryByRole('button', { name: 'Open Mail' }),
        ).not.toBeInTheDocument();
      },
    );

    it('stays open while saving and keeps the text when saving fails, until a retry succeeds', async () => {
      const message = await openMessage();
      await renderPage(<MailWorkspacePage />);
      await readMessage();
      await openNote();
      await setFormValue(noteField(), 'Call the finance team');
      let fail!: (cause: Error) => void;
      mail.updateMessage.mockReturnValueOnce(
        new Promise((_resolve, reject) => {
          fail = reject;
        }),
      );
      await user.click(screen.getByRole('button', { name: 'Save note' }));
      expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: 'Close' }));
      expect(noteDialog()).toBeInTheDocument();
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

      await act(async () => fail(new Error('The mailbox is offline.')));
      expect(within(noteDialog()!).getByRole('alert')).toHaveTextContent(
        'The mailbox is offline.',
      );
      expect(noteField()).toHaveValue('Call the finance team');
      expect(toasts).not.toHaveBeenCalled();

      mail.updateMessage.mockResolvedValueOnce({
        ...message,
        note: 'Call the finance team',
      });
      await user.click(screen.getByRole('button', { name: 'Save note' }));
      await waitFor(() => expect(noteDialog()).not.toBeInTheDocument());
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(screen.getByText('Call the finance team')).toBeVisible();
      expect(toasts).toHaveBeenCalledWith({
        type: 'success',
        title: 'Note saved',
      });
    });

    it('removes the note when it is saved empty', async () => {
      const message = await openMessage('Saved note');
      mail.updateMessage.mockResolvedValue({ ...message, note: undefined });
      await renderPage(<MailWorkspacePage />);
      await readMessage();
      await openNote();
      await setFormValue(noteField(), '');
      await user.click(screen.getByRole('button', { name: 'Save note' }));
      await waitFor(() => expect(noteDialog()).not.toBeInTheDocument());
      expect(mail.updateMessage).toHaveBeenCalledWith({
        accountId: message.accountId,
        messageId: message.id,
        note: null,
      });
      expect(screen.queryByText('Saved note')).not.toBeInTheDocument();
    });
  });

  it('closes an open drawer when CSS hides its trigger and focuses the live search control', async () => {
    await renderPage(<MailWorkspacePage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    // Compose can be enabled before the initial message-list effect has settled.
    await waitFor(() => {
      expect(mail.listConversations).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('region', { name: 'Mailboxes' })).toHaveAttribute(
        'aria-busy',
        'false',
      );
    });
    await screen.findByText('No messages in this folder.');
    const navigation = screen.getByRole('button', {
      name: 'Mailboxes and folders',
    });
    const bounds = new DOMRect(0, 0, 160, 36);
    const visibleRects = Object.assign([bounds], { item: () => bounds });
    const hiddenRects = Object.assign([], { item: () => null });
    let visible = true;
    vi.spyOn(navigation, 'getClientRects').mockImplementation(() =>
      visible ? visibleRects : hiddenRects,
    );
    let notify!: () => void;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly callback: () => void;
        constructor(callback: () => void) {
          this.callback = callback;
        }
        observe(target: Element): void {
          if (target === navigation) notify = this.callback;
        }
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    try {
      const requests = mail.listConversations.mock.calls.length;
      await user.click(navigation);
      await screen.findByRole('dialog', { name: 'Mailboxes and folders' });
      act(() => {
        visible = false;
        notify();
      });
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Search mail' }),
        ).toHaveFocus(),
      );
      expect(mail.listConversations).toHaveBeenCalledTimes(requests);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('closes navigation with its translated close control without changing the list', async () => {
    await renderPage(<MailWorkspacePage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenCalledTimes(1),
    );
    const requests = mail.listConversations.mock.calls.length;
    await user.click(
      screen.getByRole('button', { name: 'Mailboxes and folders' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Mailboxes and folders',
    });
    await user.click(
      within(drawer).getByRole('button', { name: 'Close mailbox navigation' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(mail.listConversations).toHaveBeenCalledTimes(requests);
  });
  it.each(['Reply', 'Forward'])(
    'removes and restores quoted content in %s without changing the authored body',
    async (action) => {
      const message = {
        ...createUnreadMessage('quote-removal'),
        replyTo: [],
        read: true,
        from: { address: 'sender@example.com' },
      };
      mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
      mail.getMessage.mockResolvedValue(message);
      await renderPage(<MailWorkspacePage />);
      await user.click(
        await screen.findByRole('button', { name: /quote-removal/ }),
      );
      await user.click(await screen.findByRole('button', { name: action }));
      await setFormValue(
        await screen.findByLabelText('To'),
        'recipient@example.com',
      );
      const title = action === 'Reply' ? 'Quoted message' : 'Forwarded message';
      const editor = screen.getByLabelText('Message body');
      seedRichTextHtml(editor, '<p>My own message</p>');
      await user.click(
        screen.getByRole('button', { name: 'Remove quoted content' }),
      );
      expect(screen.queryByTitle(title)).not.toBeInTheDocument();
      expect(editor).toHaveTextContent('My own message');
      await user.click(
        screen.getByRole('button', { name: 'Restore quoted content' }),
      );
      expect(screen.getByTitle(title).getAttribute('srcdoc')).toContain(
        'Body quote-removal',
      );
      await user.click(
        screen.getByRole('button', { name: 'Remove quoted content' }),
      );
      await user.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() =>
        expect(mail.sendMessage).toHaveBeenCalledWith(
          expect.objectContaining({
            text: 'My own message',
            html: '<p>My own message</p>',
            ...(action === 'Reply'
              ? { replyBodyIncluded: true }
              : { forwardBodyIncluded: true }),
          }),
        ),
      );
    },
  );

  it('shows the attachments of a body a retry downloads', async () => {
    const deferred = {
      ...createUnreadMessage('deferred-forward'),
      read: true,
      replyTo: [],
      text: undefined,
      contentStatus: 'deferred',
    };
    const loaded = {
      ...deferred,
      contentStatus: 'complete',
      text: 'Full body',
      hasAttachments: true,
      attachments: [
        {
          id: 'file',
          messageId: 'deferred-forward',
          providerAttachmentId: 'file',
          fileName: 'invoice.pdf',
          contentType: 'application/pdf',
          size: 3,
          inline: false,
        },
      ],
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [deferred] }));
    mail.getMessage.mockResolvedValue(deferred);
    mail.retryMessageContent.mockResolvedValue(loaded);
    await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: /deferred-forward/ }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Load message body' }),
    );
    expect(await screen.findByText('Full body')).toBeInTheDocument();
    expect(await screen.findByText('invoice.pdf')).toBeInTheDocument();
  });

  it('loads a deferred body before forwarding it', async () => {
    const deferred = {
      ...createUnreadMessage('deferred-forward'),
      read: true,
      replyTo: [],
      text: undefined,
      contentStatus: 'deferred',
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [deferred] }));
    mail.getMessage.mockResolvedValue(deferred);
    mail.retryMessageContent.mockResolvedValue({
      ...deferred,
      contentStatus: 'complete',
      text: 'Full body',
    });
    await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: /deferred-forward/ }),
    );
    await user.click(await screen.findByRole('button', { name: 'Forward' }));
    await waitFor(() =>
      expect(
        screen.getByTitle('Forwarded message').getAttribute('srcdoc'),
      ).toContain('Full body'),
    );
    expect(mail.retryMessageContent).toHaveBeenCalledExactlyOnceWith(
      'account-1',
      'deferred-forward',
    );
  });

  it.each([true, false])(
    'replies to Reply-To with a From fallback: %s',
    async (hasReplyTo) => {
      const message = {
        ...createUnreadMessage('reply-target'),
        read: true,
        from: { address: 'sender@example.com' },
        replyTo: hasReplyTo
          ? [{ address: 'reply@example.com' }, { address: 'team@example.com' }]
          : [],
      };
      mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
      mail.getMessage.mockResolvedValue(message);
      await renderPage(<MailWorkspacePage />);
      await user.click(
        await screen.findByRole('button', { name: /reply-target/ }),
      );
      await user.click(await screen.findByRole('button', { name: 'Reply' }));
      expect(await screen.findByLabelText('To')).toHaveValue(
        hasReplyTo
          ? 'reply@example.com, team@example.com'
          : 'sender@example.com',
      );
      expect(
        screen.getByTitle('Quoted message').getAttribute('srcdoc'),
      ).toContain('Body reply-target');
      expect(screen.getByLabelText('Message body')).toBeEmptyDOMElement();
      const editor = screen.getByLabelText('Message body');
      seedRichTextHtml(editor, '<p>My reply</p>');
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled(),
      );
      await user.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() =>
        expect(mail.sendMessage).toHaveBeenCalledWith(
          expect.objectContaining({
            inReplyToMessageId: message.id,
            replyBodyIncluded: true,
            html: expect.stringContaining('Body reply-target'),
            text: expect.stringContaining('My reply'),
          }),
        ),
      );
    },
  );

  it.each([
    ['includes', false],
    ['leaves out', true],
  ])(
    '%s copied reply images in the outgoing attachments when the quote is removed: %s',
    async (_name, removeQuote) => {
      const message = {
        ...createUnreadMessage('image-reply'),
        read: true,
        replyTo: [],
        from: { address: 'sender@example.com' },
        html: '<p>Original body</p><img src="cid:logo">',
        attachments: [
          {
            id: 'logo',
            messageId: 'image-reply',
            providerAttachmentId: 'logo',
            fileName: 'logo.png',
            contentType: 'image/png',
            size: 3,
            inline: true,
            contentId: 'logo',
          },
        ],
      };
      mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
      mail.getMessage.mockResolvedValue(message);
      mail.downloadAttachment.mockResolvedValue(new Response('png').body);
      mail.uploadAttachment.mockResolvedValue({
        id: 'reply-image',
        fileName: 'logo.png',
        contentType: 'image/png',
        size: 3,
        expiresAt: '',
      });
      await renderPage(<MailWorkspacePage />);
      await user.click(
        await screen.findByRole('button', { name: /image-reply/ }),
      );
      await user.click(await screen.findByRole('button', { name: 'Reply' }));
      const editor = await screen.findByLabelText('Message body');
      seedRichTextHtml(editor, '<p>My reply</p>');
      if (removeQuote) {
        await user.click(
          screen.getByRole('button', { name: 'Remove quoted content' }),
        );
        // The quote's image does not turn into an ordinary attachment.
        expect(
          screen.queryByRole('button', { name: 'Remove logo.png' }),
        ).not.toBeInTheDocument();
      }
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled(),
      );
      await user.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() =>
        expect(mail.sendMessage).toHaveBeenCalledWith(
          expect.objectContaining(
            removeQuote
              ? { attachmentIds: [], html: '<p>My reply</p>' }
              : {
                  attachmentIds: ['reply-image'],
                  replyBodyIncluded: true,
                  html: expect.stringContaining(
                    'cid:nocobase-reply-image@mail.inline',
                  ),
                },
          ),
        ),
      );
    },
  );

  it('marks opened unread mail as read and immediately invalidates the unread badge', async () => {
    const message = createUnreadMessage('opened');
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    let finishRead!: (value: typeof message) => void;
    mail.updateMessage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishRead = resolve;
        }),
    );
    const refresh = vi.fn();
    window.addEventListener(MAIL_UNREAD_COUNT_CHANGED_EVENT, refresh);
    try {
      await renderPage(<MailWorkspacePage />);
      await user.click(await screen.findByRole('button', { name: /opened/ }));
      await screen.findByText('Body opened');
      expect(mail.updateMessage).toHaveBeenCalledExactlyOnceWith({
        accountId: 'account-1',
        messageId: 'opened',
        read: true,
      });
      expect(refresh).not.toHaveBeenCalled();
      // Opening the same message during the write does not send a duplicate mutation.
      await user.click(screen.getByRole('button', { name: /opened/ }));
      await screen.findByText('Body opened');
      expect(mail.updateMessage).toHaveBeenCalledTimes(1);
      await act(async () => {
        finishRead({ ...message, read: true });
      });
      await user.click(screen.getByRole('button', { name: 'More actions' }));
      expect(
        await screen.findByRole('menuitem', { name: 'Mark unread' }),
      ).toBeVisible();
      await user.keyboard('{Escape}');
      expect(
        screen
          .getByRole('button', { name: /opened/ })
          .closest('[data-slot="mail-message-row"]'),
      ).not.toHaveAttribute('data-unread');
      expect(refresh).toHaveBeenCalledOnce();
    } finally {
      window.removeEventListener(MAIL_UNREAD_COUNT_CHANGED_EVENT, refresh);
    }
  });

  it('keeps the body readable and unread state intact when marking read fails', async () => {
    const message = createUnreadMessage('failed-read');
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    mail.updateMessage.mockRejectedValue(new Error('Read update failed'));
    await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: /failed-read/ }),
    );
    expect(await screen.findByText('Read update failed')).toBeVisible();
    expect(screen.getByText('Body failed-read')).toBeVisible();
    expect(mail.updateMessage).toHaveBeenCalledExactlyOnceWith({
      accountId: 'account-1',
      messageId: 'failed-read',
      read: true,
    });
    expect(
      screen
        .getByRole('button', { name: /failed-read/ })
        .closest('[data-slot="mail-message-row"]'),
    ).toHaveAttribute('data-unread', 'true');
  });

  it('marks loaded conversation messages read, including earlier pages, without writing already-read mail or drafts', async () => {
    const unread = {
      ...createUnreadMessage('thread'),
      conversationId: 'conversation-1',
    };
    const read = { ...createUnreadMessage('read'), read: true };
    const draft = { ...createUnreadMessage('draft'), draft: true };
    const older = createUnreadMessage('older');
    mail.listConversations.mockResolvedValue(rowsPage({ items: [unread] }));
    mail.listConversationMessages
      .mockResolvedValueOnce({
        items: [unread, read, draft],
        nextCursor: 'older',
      })
      .mockResolvedValueOnce({ items: [older] });
    mail.updateMessage.mockImplementation(async ({ messageId }) => ({
      ...(messageId === 'older' ? older : unread),
      read: true,
    }));
    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByRole('button', { name: /thread/ }));
    await screen.findByText('Body thread');
    await waitFor(() => expect(mail.updateMessage).toHaveBeenCalledTimes(1));
    await user.click(
      screen.getByRole('button', { name: 'Load earlier messages' }),
    );
    await screen.findByText('Body older');
    await waitFor(() => expect(mail.updateMessage).toHaveBeenCalledTimes(2));
    expect(mail.updateMessage).toHaveBeenLastCalledWith({
      accountId: 'account-1',
      messageId: 'older',
      read: true,
    });
  });

  it('does not mark an unread message read when its detail arrives after selecting another message', async () => {
    const first = createUnreadMessage('first');
    const second = { ...createUnreadMessage('second'), read: true };
    mail.listConversations.mockResolvedValue(
      rowsPage({ items: [first, second] }),
    );
    let finishFirst!: (value: typeof first) => void;
    mail.getMessage
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishFirst = resolve;
          }),
      )
      .mockResolvedValueOnce(second);
    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByRole('button', { name: /first/ }));
    await user.click(screen.getByRole('button', { name: /second/ }));
    await screen.findByText('Body second');
    await act(async () => {
      finishFirst(first);
    });
    expect(mail.updateMessage).not.toHaveBeenCalled();
    expect(screen.queryByText('Body first')).not.toBeInTheDocument();
  });

  it.each(['en-US', 'zh-CN'] as const)(
    'shows localized message ranges, partial pages, and empty filtered results in %s',
    async (locale) => {
      const runtime = new I18nRuntime({
        defaultLocale: 'en-US',
        locales: ['en-US', 'zh-CN'],
      });
      runtime.registerNamespace(MAIL_PLUGIN_NS, locales);
      await runtime.init(locale);
      const labels = (await locales[locale]()).default.workspace;
      const items = Array.from({ length: 50 }, (_, index) => ({
        ...createUnreadMessage(`message-${index}`),
        read: true,
      }));
      mail.listConversations.mockResolvedValueOnce(
        rowsPage({
          items,
          total: 2333,
          nextCursor: 'page-2',
        }),
      );
      await renderPage(
        <I18nProvider runtime={runtime}>
          <MailWorkspacePage />
        </I18nProvider>,
      );
      const range = (start: number, end: number, total: number) =>
        locale === 'zh-CN'
          ? `第 ${start}-${end} 条，共 ${total} 条`
          : `${start}-${end} of ${total}`;
      expect(await screen.findByText(range(1, 50, 2333))).toBeVisible();
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({ pageSize: 50 }),
      );
      const next = screen.getByRole('button', { name: labels.nextPage });
      mail.listConversations.mockResolvedValueOnce(
        rowsPage({
          items,
          total: 2333,
          nextCursor: 'page-3',
        }),
      );
      await user.click(next);
      expect(await screen.findByText(range(51, 100, 2333))).toBeVisible();
      mail.listConversations.mockResolvedValueOnce(
        rowsPage({
          items,
          total: 2333,
          nextCursor: 'page-4',
        }),
      );
      await user.click(next);
      expect(await screen.findByText(range(101, 150, 2333))).toBeVisible();
      mail.listConversations.mockRejectedValueOnce(
        new Error('Page unavailable'),
      );
      await user.click(next);
      await screen.findByText('Page unavailable');
      expect(screen.getByText(range(101, 150, 2333))).toBeVisible();
      mail.listConversations.mockResolvedValueOnce(
        rowsPage({
          items: items.slice(0, 3),
          total: 153,
        }),
      );
      await user.click(next);
      expect(await screen.findByText(range(151, 153, 153))).toBeVisible();
      expect(next).toBeDisabled();
      mail.listConversations.mockResolvedValueOnce(
        rowsPage({ items: [], total: 0 }),
      );
      await user.click(screen.getByRole('button', { name: labels.unreadOnly }));
      expect(await screen.findByText(labels.noResults)).toBeVisible();
      expect(screen.queryByText(range(151, 153, 153))).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: labels.previousPage }),
      ).toBeDisabled();
    },
  );

  it('pages forward and backward, preserves the page on failure, and resets filters', async () => {
    const message = (id: string) => ({
      id,
      accountId: 'account-1',
      subject: id,
      from: { address: 'sender@example.com' },
      to: [],
      cc: [],
      bcc: [],
      folderIds: [],
      labelIds: [],
      read: true,
      starred: false,
    });
    mail.listConversations.mockResolvedValueOnce(
      rowsPage({
        items: [message('First page message')],
        nextCursor: 'page-2',
      }),
    );
    await renderPage(<MailWorkspacePage />);
    await screen.findByText('First page message');
    const previous = screen.getByRole('button', { name: 'Previous page' });
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(previous).toBeDisabled();
    expect(screen.getByText('Page 1')).toBeVisible();

    let resolvePage!: (page: ReturnType<typeof rowsPage>) => void;
    mail.listConversations.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePage = resolve;
        }),
    );
    await user.click(next);
    await user.click(next);
    expect(next).toBeDisabled();
    expect(mail.listConversations).toHaveBeenCalledTimes(2);
    expect(mail.listConversations).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageToken: 'page-2', pageSize: 50 }),
    );
    await act(async () => {
      resolvePage(rowsPage({ items: [message('Second page message')] }));
    });
    expect(screen.queryByText('First page message')).not.toBeInTheDocument();
    expect(screen.getByText('Second page message')).toBeVisible();
    expect(screen.getByText('Page 2')).toBeVisible();
    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();

    mail.listConversations.mockRejectedValueOnce(new Error('Page unavailable'));
    await user.click(previous);
    await screen.findByText('Page unavailable');
    expect(screen.getByText('Second page message')).toBeVisible();
    expect(screen.getByText('Page 2')).toBeVisible();
    mail.listConversations.mockResolvedValueOnce(
      rowsPage({
        items: [message('First page message')],
        nextCursor: 'page-2',
      }),
    );
    await user.click(previous);
    await screen.findByText('First page message');
    expect(mail.listConversations).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageToken: undefined }),
    );
    expect(screen.getByText('Page 1')).toBeVisible();

    mail.listConversations.mockResolvedValueOnce(
      rowsPage({
        items: [message('Second page message')],
      }),
    );
    await user.click(next);
    await screen.findByText('Second page message');
    mail.listConversations.mockResolvedValueOnce(
      rowsPage({
        items: [message('Unread message')],
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Unread' }));
    await screen.findByText('Unread message');
    expect(screen.getByText('Page 1')).toBeVisible();
    expect(previous).toBeDisabled();
    expect(mail.listConversations).toHaveBeenLastCalledWith(
      expect.objectContaining({ unread: true }),
    );
    expect(mail.listConversations.mock.lastCall?.[0]).not.toHaveProperty(
      'pageToken',
    );
  });

  it('ignores a pending page response after switching mailbox filters', async () => {
    mail.listConversations.mockResolvedValueOnce(
      rowsPage({
        items: [],
        nextCursor: 'page-2',
      }),
    );
    await renderPage(<MailWorkspacePage />);
    const next = await screen.findByRole('button', { name: 'Next page' });
    await waitFor(() => expect(next).toBeEnabled());
    let resolvePage!: (page: { items: []; nextCursor: string }) => void;
    mail.listConversations.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePage = resolve;
        }),
    );
    await user.click(next);
    mail.listConversations.mockResolvedValueOnce(rowsPage({ items: [] }));
    await user.click(screen.getByRole('button', { name: 'Unread' }));
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenCalledTimes(3),
    );
    await act(async () => {
      resolvePage({ items: [], nextCursor: 'stale-page-3' });
    });
    expect(screen.getByText('Page 1')).toBeVisible();
    expect(next).toBeDisabled();
  });

  it.each([
    { text: 'Original message body', html: undefined },
    {
      text: undefined,
      html: '<p>Original <strong>message body</strong></p><img src="cid:logo">',
    },
  ])('prefills the forwarded message body: %j', async (body) => {
    const message = {
      ...createUnreadMessage('forward-source'),
      attachments: [
        {
          id: 'note',
          messageId: 'forward-source',
          providerAttachmentId: 'note',
          fileName: '交付说明.txt',
          contentType: 'text/plain',
          size: 12,
          inline: false,
        },
        {
          id: 'original',
          messageId: 'forward-source',
          providerAttachmentId: 'part',
          fileName: 'brief.pdf',
          contentType: 'application/pdf',
          contentId: 'brief',
          size: 12,
          inline: true,
        },
        {
          id: 'logo',
          messageId: 'forward-source',
          providerAttachmentId: 'logo',
          contentId: 'logo',
          fileName: 'logo.png',
          contentType: 'image/png',
          size: 14,
          inline: true,
        },
      ],
      ...body,
      read: true,
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    await act(async () => {
      await renderPage(<MailWorkspacePage />);
    });

    await user.click(screen.getByText('forward-source'));
    await user.click(await screen.findByRole('button', { name: 'Forward' }));

    const editor = await screen.findByLabelText('Message body');
    expect(editor).toBeEmptyDOMElement();
    expect(
      within(screen.getByRole('dialog')).getByText('交付说明.txt'),
    ).toBeVisible();
    expect(
      within(screen.getByRole('dialog')).getByText('brief.pdf'),
    ).toBeVisible();
    expect(
      within(screen.getByRole('dialog')).queryByText('logo.png'),
    ).toBeNull();
    const quote = screen.getByTitle('Forwarded message');
    const quotedDocument = new DOMParser().parseFromString(
      quote.getAttribute('srcdoc') ?? '',
      'text/html',
    );
    expect(quotedDocument.body.textContent).toContain('Original message body');
    expect(quote).not.toHaveAttribute(
      'sandbox',
      expect.stringContaining('allow-scripts'),
    );
    if (body.html)
      expect(quotedDocument.querySelector('strong')?.textContent).toBe(
        'message body',
      );
    expect(screen.getByLabelText('Subject')).toHaveValue('Fwd: forward-source');
    await setFormValue(screen.getByLabelText('To'), 'recipient@example.com');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: expect.stringContaining('Original message body'),
          forwardOfMessageId: message.id,
          forwardBodyIncluded: true,
        }),
      ),
    );
  });

  it('preserves forwarded CSS when saving, reopening and editing a draft', async () => {
    const source = {
      ...createUnreadMessage('styled-forward'),
      read: true,
      html: '<head><style>.banner { color: red; padding: 20px; }</style></head><body><table width="600"><tr><td class="banner" style="background:gold">Original styled body</td></tr></table></body>',
      text: 'Original styled body',
    };
    mail.saveDraft.mockImplementation(
      async (input: { html: string; text: string }) => ({
        ...source,
        ...input,
        id: 'styled-draft',
        draft: true,
      }),
    );
    mail.listConversations.mockResolvedValue(rowsPage({ items: [source] }));
    mail.getMessage.mockResolvedValue(source);
    const first = await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByText('styled-forward'));
    await user.click(await screen.findByRole('button', { name: 'Forward' }));
    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Please review</p>');
    await waitFor(() => expect(mail.saveDraft).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    });
    expect(editor.innerHTML).toBe('<p>Please review</p>');
    await waitFor(() => expect(mail.saveDraft).toHaveBeenCalled());
    const input = mail.saveDraft.mock.calls[0][0] as {
      html: string;
      text: string;
    };
    expect(input.html).toContain('.banner { color: red; padding: 20px; }');
    expect(input.html).toContain('style="background:gold"');
    expect(input.text).toContain('Please review');
    first.unmount();

    const draft = {
      ...source,
      ...input,
      id: 'styled-draft',
      subject: 'Saved styled forward',
      draft: true,
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [draft] }));
    mail.getMessage.mockResolvedValue(draft);
    await act(async () => {
      await renderPage(<MailWorkspacePage />);
    });
    await user.click(screen.getByText('Saved styled forward'));
    await user.click(await screen.findByRole('button', { name: 'Edit draft' }));
    const restored = await screen.findByLabelText('Message body');
    expect(restored).toHaveTextContent('Please review');
    expect(restored).not.toHaveTextContent('Original styled body');
    expect(
      screen.getByTitle('Forwarded message').getAttribute('srcdoc'),
    ).toContain('.banner');
    seedRichTextHtml(restored, '<p>Updated note</p>');
    await setFormValue(screen.getByLabelText('To'), 'recipient@example.com');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalled());
    const sent = mail.sendMessage.mock.calls[0][0] as {
      html: string;
      text: string;
    };
    expect(sent.html).toContain('<table width="600">');
    expect(sent.html).toContain('style="background:gold"');
    expect(sent.html.match(/Original styled body/gu)).toHaveLength(1);
    expect(sent.text).toBe('Updated note\n\nOriginal styled body');
  });

  it.each(['', '   '])(
    'confirms sending without a subject (%j) and preserves the composer on cancel',
    async (subject) => {
      await renderPage(<MailWorkspacePage />);
      const compose = await screen.findByRole('button', { name: 'Compose' });
      await waitFor(() => expect(compose).toBeEnabled());
      await user.click(compose);
      await setFormValue(
        await screen.findByLabelText('To'),
        'recipient@example.com',
      );
      await setFormValue(screen.getByLabelText('Subject'), subject);
      const editor = screen.getByLabelText('Message body');
      seedRichTextHtml(editor, '<p>Message content</p>');
      const send = screen.getByRole('button', { name: 'Send' });
      await waitFor(() => expect(send).toBeEnabled());
      await user.click(send);
      const question = {
        name: 'Send this message without a subject?',
      };
      await screen.findByRole('alertdialog', question);
      expect(mail.sendMessage).not.toHaveBeenCalled();
      // Escape answers the question alone; the composer behind it stays open.
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );
      expect(screen.getByRole('button', { name: 'Send' })).toHaveFocus();

      await user.click(screen.getByRole('button', { name: 'Send' }));
      let confirm = await screen.findByRole('alertdialog', question);
      await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );
      expect(screen.getByRole('button', { name: 'Send' })).toHaveFocus();
      expect(mail.sendMessage).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Message body')).toHaveTextContent(
        'Message content',
      );

      await user.click(screen.getByRole('button', { name: 'Send' }));
      confirm = await screen.findByRole('alertdialog', question);
      await user.dblClick(
        within(confirm).getByRole('button', { name: 'Send' }),
      );
      await waitFor(() =>
        expect(mail.sendMessage).toHaveBeenCalledWith(
          expect.objectContaining({ subject }),
        ),
      );
      expect(mail.sendMessage).toHaveBeenCalledTimes(1);
    },
  );

  it('sends mail from the production workspace composer', async () => {
    await renderPage(<MailWorkspacePage />);

    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    await waitFor(() => expect(mail.listIdentities).toHaveBeenCalled());
    expect(
      screen.queryByRole('combobox', { name: 'From' }),
    ).not.toBeInTheDocument();
    await setFormValue(
      await screen.findByLabelText('To'),
      'recipient@example.com',
    );
    await setFormValue(screen.getByLabelText('Subject'), 'Production message');
    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Message content</p>');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith({
        accountId: 'account-1',
        identityId: 'identity-1',
        signatureId: null,
        to: [{ address: 'recipient@example.com' }],
        cc: [],
        bcc: [],
        subject: 'Production message',
        text: 'Message content',
        html: '<p>Message content</p>',
        inReplyToMessageId: undefined,
        forwardOfMessageId: undefined,
        scheduledAt: undefined,
        draftMessageId: 'draft-1',
        attachmentIds: [],
        retainedAttachmentIds: [],
        idempotencyKey: expect.any(String),
        draftKey: expect.any(String),
        replyBodyIncluded: undefined,
      }),
    );
  });

  it.each(['unknown', 'failed'])(
    'reports a %s submission without claiming delivery was queued',
    async (status) => {
      mail.sendMessage.mockResolvedValue({
        id: 'submission-1',
        accountId: 'account-1',
        status,
        ...(status === 'failed'
          ? {
              error: {
                code: 'GMAIL_HTTP_403',
                category: 'rate_limit',
                retryable: true,
                reasonCode: 'gmailUserRateLimitExceeded',
              },
            }
          : {}),
      });
      await renderPage(<MailWorkspacePage />);
      const compose = await screen.findByRole('button', { name: 'Compose' });
      await waitFor(() => expect(compose).toBeEnabled());
      await user.click(compose);
      await waitFor(() =>
        expect(
          screen.getByRole('combobox', { name: 'From address' }),
        ).toHaveTextContent('user@example.com'),
      );
      await setFormValue(screen.getByLabelText('To'), 'recipient@example.com');
      await setFormValue(screen.getByLabelText('Subject'), 'Delivery status');
      const body = screen.getByLabelText('Message body');
      seedRichTextHtml(body, '<p>Test content</p>');
      await user.click(screen.getByRole('button', { name: 'Send' }));
      if (status === 'failed') {
        expect(
          await screen.findByText(/Gmail's per-user request limit/),
        ).toBeVisible();
        expect(screen.getByLabelText('Subject')).toHaveValue('Delivery status');
        expect(screen.getByLabelText('Message body')).toHaveTextContent(
          'Test content',
        );
        expect(toasts).not.toHaveBeenCalled();
      } else {
        await waitFor(() =>
          expect(toasts).toHaveBeenCalledWith(
            expect.objectContaining({
              type: 'warning',
              duration: 0,
              title:
                'The sending result could not be confirmed. Check your mailbox with the provider before sending again.',
            }),
          ),
        );
        expect(toasts).toHaveBeenCalledTimes(1);
        expect(screen.queryByLabelText('Subject')).not.toBeInTheDocument();
        expect(
          sessionStorage.getItem(
            'nocobase:mail:composer-recovery:v1:account-1',
          ),
        ).toBeNull();
      }
      expect(
        screen.queryByText('Message queued for delivery.'),
      ).not.toBeInTheDocument();
    },
  );

  it('keeps Cc and Bcc fields hidden until their text buttons are clicked', async () => {
    await renderPage(<MailWorkspacePage />);

    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    const ccButton = await screen.findByRole('button', { name: 'Cc' });

    expect(screen.queryByLabelText('Cc')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Bcc')).not.toBeInTheDocument();

    await user.click(ccButton);
    expect(await screen.findByLabelText('Cc')).toBeInTheDocument();
    expect(screen.queryByLabelText('Bcc')).not.toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Bcc' }));
    expect(await screen.findByLabelText('Bcc')).toBeInTheDocument();
  });

  it('shows the scheduled time only after enabling scheduled send', async () => {
    await renderPage(<MailWorkspacePage />);

    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    await waitFor(() =>
      expect(mail.listIdentities).toHaveBeenCalledWith('account-1'),
    );
    await setFormValue(screen.getByLabelText('To'), 'recipient@example.com');
    await setFormValue(screen.getByLabelText('Subject'), 'Scheduled message');
    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Message content</p>');

    expect(
      screen.queryByRole('button', { name: /^Send time/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Schedule send' }));
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    await user.click(
      screen.getByRole('button', { name: 'Send time Pick a date' }),
    );
    const calendar = await screen.findByRole('grid');
    await user.click(screen.getByRole('button', { name: /next month/i }));
    const now = new Date();
    const scheduledAt = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      15,
      10,
      30,
    );
    await user.click(
      await screen.findByRole('button', {
        name: new RegExp(
          `${scheduledAt.toLocaleString('en-US', { month: 'long' })} 15`,
        ),
      }),
    );
    await waitFor(() => expect(calendar).not.toBeInTheDocument());
    const time = screen.getByLabelText('Time');
    expect(time).toHaveValue('09:00');
    await setFormValue(time, '');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    await setFormValue(time, '10:30');
    expect(screen.getByRole('button', { name: 'Schedule send' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Schedule send' }));

    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          scheduledAt: scheduledAt.toISOString(),
        }),
      ),
    );
  });

  it('opens all accounts first', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'first@example.com',
        scopes: [],
        status: 'active',
      },
      {
        id: 'account-2',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'default@example.com',
        scopes: [],
        status: 'active',
      },
    ]);

    await renderPage(<MailWorkspacePage />);

    expect(
      await screen.findByRole('combobox', { name: 'Account' }),
    ).toHaveValue('All accounts');
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: undefined }),
      ),
    );
    const folders = screen.getAllByRole('navigation', { name: 'Folders' })[1];
    expect(
      within(folders)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Sent', 'Drafts', 'Archive', 'Spam', 'Trash']);
    // Archive lists the archive of every account.
    fireEvent.click(within(folders).getByRole('button', { name: 'Archive' }));
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({
          accountId: undefined,
          folderId: MAIL_VIRTUAL_FOLDER_IDS.archive,
        }),
      ),
    );
  });

  it('names the recipients on the rows of the Sent folder, sent from an alias as well', async () => {
    mail.listConversations.mockImplementation(
      async (query: { folderId?: string }) =>
        rowsPage({
          items:
            query.folderId === MAIL_VIRTUAL_FOLDER_IDS.sent
              ? [
                  {
                    ...createUnreadMessage('sent-row'),
                    read: true,
                    from: { address: 'alias@example.com' },
                    to: [{ name: 'Bob', address: 'bob@example.com' }],
                  },
                ]
              : [
                  {
                    ...createUnreadMessage('inbox-row'),
                    from: { name: 'Me', address: 'User@example.com' },
                    to: [{ name: 'Carol', address: 'carol@example.com' }],
                  },
                ],
        }),
    );
    await renderPage(<MailWorkspacePage />);

    // The inbox row was sent from the account's own address.
    expect(await screen.findByText('To Carol')).toBeVisible();
    expect(screen.queryByText('Me')).not.toBeInTheDocument();
    const folders = screen.getAllByRole('navigation', { name: 'Folders' })[1];
    await user.click(within(folders).getByRole('button', { name: 'Sent' }));
    expect(await screen.findByText('To Bob')).toHaveAttribute(
      'title',
      'Bob <bob@example.com>',
    );
    expect(screen.queryByText('alias@example.com')).not.toBeInTheDocument();
  });

  it('lists account-specific folders in collapsible groups without changing account scope', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'first@example.com',
        scopes: [],
        status: 'active',
      },
      {
        id: 'account-2',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'second@example.com',
        scopes: [],
        status: 'active',
      },
    ]);
    mail.listFolders.mockImplementation(async (accountId: string) => [
      {
        id: `${accountId}-folder`,
        accountId,
        providerFolderId: accountId === 'account-1' ? 'Projects' : 'Receipts',
        type: 'custom',
        name: accountId === 'account-1' ? 'Projects' : 'Receipts',
        kind: 'folder',
      },
    ]);

    mail.listConversations.mockResolvedValue(
      rowsPage({
        items: [
          createUnreadMessage('first-row'),
          { ...createUnreadMessage('second-row'), accountId: 'account-2' },
        ],
      }),
    );

    await renderPage(<MailWorkspacePage />);

    const accountTree = await screen.findByRole('navigation', {
      name: 'Accounts',
    });
    // Each row marks its account with the color the account tree shows beside it, and the part before its @.
    const colorOf = (element: Element | null | undefined) =>
      element
        ?.querySelector('[data-slot="mail-account-dot"]')
        ?.className.match(/\bbg-chart-\d\b/)?.[0];
    const pillOf = async (subject: string) =>
      (await screen.findByRole('button', { name: subject }))
        .closest('[data-slot="mail-message-row"]')
        ?.querySelector('[data-slot="mail-message-row-account"]');
    const firstPill = await pillOf('first-row');
    const secondPill = await pillOf('second-row');
    expect(firstPill).toHaveAttribute('title', 'first@example.com');
    expect(within(firstPill as HTMLElement).getByText('first')).toBeVisible();
    expect(secondPill).toHaveAttribute('title', 'second@example.com');
    expect(colorOf(firstPill)).toBe(
      colorOf(
        within(accountTree).getByRole('button', { name: 'first@example.com' }),
      ),
    );
    expect(colorOf(secondPill)).toBe(
      colorOf(
        within(accountTree).getByRole('button', {
          name: 'second@example.com',
        }),
      ),
    );
    expect(colorOf(firstPill)).not.toBe(colorOf(secondPill));
    const projects = await within(accountTree).findByRole('button', {
      name: /Projects.*first@example\.com/,
    });
    const receipts = within(accountTree).getByRole('button', {
      name: /Receipts.*second@example\.com/,
    });
    expect(
      within(accountTree).getByRole('button', { name: 'first@example.com' }),
    ).toHaveAttribute('aria-expanded', 'true');
    expect(projects.querySelector('svg')).toBeInTheDocument();
    expect(receipts.querySelector('svg')).toBeInTheDocument();

    await user.click(projects);

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Account' })).toHaveValue(
        'All accounts',
      ),
    );
    expect(projects).toHaveAttribute('aria-current', 'page');
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'account-1',
          folderId: 'Projects',
        }),
      ),
    );
  });

  it('keeps connected accounts visible when optional labels loading fails', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'first@example.com',
        scopes: [],
        status: 'active',
      },
      {
        id: 'account-2',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'second@example.com',
        scopes: [],
        status: 'active',
      },
    ]);
    mail.listLabels.mockRejectedValueOnce(new Error('labels unavailable'));

    await renderPage(<MailWorkspacePage />);

    const accountSelect = await screen.findByRole('combobox', {
      name: 'Account',
    });
    expect(await optionsOf(accountSelect)).toEqual(
      expect.arrayContaining(['first@example.com', 'second@example.com']),
    );
  });

  it('keeps the loaded Providers and labels when a later refresh cannot load them, and applies only the latest refresh', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(0);
    mail.listLabels.mockResolvedValue([
      { id: 'label-1', name: 'Customer', color: 'blue' },
    ]);
    await renderPage(<MailWorkspacePage />);
    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    expect(screen.getAllByText('Customer').length).toBeGreaterThan(0);

    // A slow refresh is overtaken by a later one that fails to load Providers and labels.
    let finishSlow!: (value: unknown) => void;
    mail.listAccounts.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishSlow = resolve;
        }),
    );
    mail.listProviders.mockRejectedValue(new Error('providers unavailable'));
    mail.listLabels.mockRejectedValue(new Error('labels unavailable'));
    vi.setSystemTime(30_000);
    await act(async () => {
      fireEvent.focus(window);
    });
    vi.setSystemTime(60_000);
    await act(async () => {
      fireEvent.focus(window);
    });
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('labels unavailable'),
    );
    await act(async () => finishSlow([]));
    expect(compose).toBeEnabled();
    expect(screen.getAllByText('Customer').length).toBeGreaterThan(0);
  });

  it('shows the standard folders and custom folders for a selected account', async () => {
    mail.listFolders.mockResolvedValue([
      {
        id: 'folder-custom',
        accountId: 'account-1',
        providerFolderId: 'Projects',
        type: 'custom',
        name: 'Projects',
        kind: 'folder',
      },
    ]);

    await renderPage(<MailWorkspacePage />);
    await setFormValue(
      await screen.findByRole('combobox', { name: 'Account' }),
      'user@example.com',
    );

    await waitFor(() => {
      const folders = screen.getAllByRole('navigation', { name: 'Folders' })[1];
      expect(
        within(folders)
          .getAllByRole('button')
          .slice(0, 6)
          .map((button) => button.textContent),
      ).toEqual(['Sent', 'Drafts', 'Archive', 'Spam', 'Trash', 'Projects']);
      const projects = within(folders).getByRole('button', {
        name: /Projects.*user@example\.com/,
      });
      expect(projects.querySelector('svg')).toBeInTheDocument();
    });
  });

  it('disables ordinary deletion when the Provider cannot move messages', async () => {
    const providers = await mail.listProviders();
    mail.listProviders.mockResolvedValue(
      providers.map((provider: { capabilities: object }) => ({
        ...provider,
        capabilities: { ...provider.capabilities, moveMessage: false },
      })),
    );
    const message = {
      id: 'imap-1',
      accountId: 'account-1',
      providerMessageId: 'imap:message',
      folderIds: ['INBOX'],
      from: { address: 'sender@example.com' },
      to: [],
      cc: [],
      bcc: [],
      subject: 'IMAP message',
      read: true,
      starred: false,
      draft: false,
      hasAttachments: false,
      attachments: [],
      todo: false,
      labelIds: [],
      replyTo: [],
      references: [],
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    await renderPage(<MailWorkspacePage />);
    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(await screen.findByText('IMAP message'));
    await screen.findByRole('heading', { name: 'IMAP message' });
    await user.click(
      await screen.findByRole('button', { name: 'More actions' }),
    );
    const menu = await screen.findByRole('menu');
    expect(
      await within(menu).findByRole('menuitem', { name: 'Delete' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(within(menu).getByRole('status')).toHaveTextContent(
      'This account does not support deletion. Use your mail client.',
    );
    expect(mail.deleteMessage).not.toHaveBeenCalled();
  });

  it.each(['aggregate', 'inbox-and-trash', 'no-trash'] as const)(
    'uses the actual IMAP source and explains deletion eligibility: %s',
    async (scenario) => {
      mail.listAccounts.mockResolvedValue([
        {
          id: 'account-1',
          provider: { type: 'imap-smtp', name: 'imap' },
          address: 'user@example.com',
          status: 'active',
        },
      ]);
      mail.listProviders.mockResolvedValue([
        {
          type: 'imap-smtp',
          name: 'imap',
          label: 'IMAP',
          connection: 'credentials',
          capabilities: {
            receive: true,
            send: true,
            folders: true,
            moveMessage: true,
          },
        },
      ]);
      mail.listFolders.mockResolvedValue([
        {
          id: 'inbox',
          accountId: 'account-1',
          providerFolderId: 'INBOX',
          name: 'Inbox',
          type: 'inbox',
        },
        ...(scenario === 'no-trash'
          ? []
          : [
              {
                id: 'trash',
                accountId: 'account-1',
                providerFolderId: 'Trash',
                name: 'Trash',
                type: 'trash',
              },
            ]),
      ]);
      const message = {
        id: 'imap-selection',
        accountId: 'account-1',
        providerMessageId: 'imap:message',
        folderIds: ['INBOX', 'Trash'],
        from: { address: 'sender@example.com' },
        to: [],
        cc: [],
        bcc: [],
        subject: 'Selected IMAP copy',
        read: true,
        starred: false,
        draft: false,
        attachments: [],
        todo: false,
        labelIds: [],
        replyTo: [],
        references: [],
      };
      mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
      mail.getMessage.mockResolvedValue(message);
      await renderPage(<MailWorkspacePage />);
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
      );
      if (scenario !== 'aggregate') {
        await user.click(
          await screen.findByRole('button', {
            name: /Inbox.*user@example\.com/,
          }),
        );
      }
      await user.click(await screen.findByText('Selected IMAP copy'));
      await screen.findByRole('heading', { name: 'Selected IMAP copy' });
      await user.click(
        await screen.findByRole('button', { name: 'More actions' }),
      );
      const menu = await screen.findByRole('menu');
      const deletion = within(menu).getByRole('menuitem', { name: 'Delete' });
      if (scenario === 'inbox-and-trash') {
        await user.click(deletion);
        await waitFor(() =>
          expect(mail.deleteMessage).toHaveBeenCalledWith(
            'account-1',
            'imap-selection',
            false,
            { sourceProviderFolderId: 'INBOX' },
          ),
        );
      } else {
        expect(deletion).toHaveAttribute('aria-disabled', 'true');
        expect(deletion).toHaveAttribute(
          'aria-describedby',
          within(menu).getByRole('status').id,
        );
        expect(within(menu).getByRole('status')).toHaveTextContent(
          scenario === 'aggregate'
            ? 'Open the source folder'
            : 'no Trash folder',
        );
      }
    },
  );

  it('permanently deletes a message from Trash only after confirmation', async () => {
    const message = {
      id: 'message-trash',
      accountId: 'account-1',
      providerMessageId: 'provider-trash',
      folderIds: ['TRASH'],
      labelIds: [],
      from: { address: 'sender@example.com' },
      to: [{ address: 'user@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Trash message',
      preview: 'Remove permanently',
      read: true,
      starred: false,
      draft: false,
      hasAttachments: false,
      attachments: [],
      todo: false,
    };
    mail.listFolders.mockResolvedValue([
      {
        id: 'folder-trash',
        accountId: 'account-1',
        providerFolderId: 'TRASH',
        type: 'trash',
        name: 'Trash',
        kind: 'folder',
      },
    ]);
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);
    await renderPage(<MailWorkspacePage />);
    await setFormValue(
      await screen.findByRole('combobox', { name: 'Account' }),
      'user@example.com',
    );
    await waitFor(() => {
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({ accountId: 'account-1' }),
      );
      expect(screen.getByRole('region', { name: 'Mailboxes' })).toHaveAttribute(
        'aria-busy',
        'false',
      );
    });
    // The message counts as in Trash once the account's folders are loaded.
    await screen.findByRole('button', { name: 'Trash' });
    await user.click(
      await screen.findByRole('button', { name: 'Trash message' }),
    );
    await screen.findByRole('heading', { name: 'Trash message' });
    const askToDelete = async (): Promise<HTMLElement> => {
      await user.click(
        await screen.findByRole('button', { name: 'More actions' }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Permanently delete' }),
      );
      return screen.findByRole('alertdialog', {
        name: 'Permanently delete this message?',
      });
    };

    let confirm = await askToDelete();
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(mail.deleteMessage).not.toHaveBeenCalled();

    confirm = await askToDelete();
    expect(mail.deleteMessage).not.toHaveBeenCalled();
    await user.dblClick(
      within(confirm).getByRole('button', { name: 'Permanently delete' }),
    );
    expect(mail.deleteMessage).toHaveBeenCalledExactlyOnceWith(
      'account-1',
      'message-trash',
      true,
    );
  });

  it('shows the server rows, counts and selects them by row, and acts on every message of a row', async () => {
    const thread = (id: string, read: boolean) => ({
      ...createUnreadMessage(id),
      conversationId: 'conversation-1',
      subject: 'Project update',
      subjectCount: 3,
      read,
    });
    // The conversation's oldest message is one that a page of messages would have left for the next page.
    mail.listConversations.mockResolvedValue({
      items: [
        mailMessageListRow([
          thread('latest', false),
          thread('middle', true),
          thread('oldest', false),
        ]),
        mailMessageListRow([createUnreadMessage('standalone')]),
      ],
      total: 2,
    });
    mail.updateMessage.mockImplementation(
      async ({ messageId }: { messageId: string }) => ({
        ...createUnreadMessage(messageId),
        read: true,
      }),
    );
    await renderPage(<MailWorkspacePage />);

    expect(await screen.findByText('Project update')).toBeInTheDocument();
    expect(screen.getAllByText('Project update')).toHaveLength(1);
    expect(screen.getByText('3', { exact: true })).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Conversation pages' }),
    ).toHaveTextContent('1-2 of 2');
    await user.click(
      screen.getByRole('checkbox', { name: 'Select all on this page' }),
    );
    const toolbar = screen.getByRole('toolbar', {
      name: 'Actions for selected messages',
    });
    expect(toolbar).toHaveTextContent('2 selected');
    await user.click(
      within(toolbar).getByRole('button', { name: 'Mark read' }),
    );
    await waitFor(() =>
      expect(toasts).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Succeeded: 3. Failed: 0.' }),
      ),
    );
    expect(
      mail.updateMessage.mock.calls.map(([input]) => input.messageId).sort(),
    ).toEqual(['latest', 'oldest', 'standalone']);
  });

  it('hides suspended accounts and does not load their mail or folders', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'suspended',
      },
    ]);

    await renderPage(<MailWorkspacePage accountsHref='/mailboxes/accounts' />);

    await screen.findByText('Connect your first mailbox');
    expect(
      screen.queryByRole('button', { name: 'Compose' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Sync all mailboxes' }),
    ).toBeDisabled();
    expect(
      screen.queryByRole('option', { name: 'user@example.com' }),
    ).toBeNull();
    expect(mail.listConversations).not.toHaveBeenCalled();
    expect(mail.listFolders).not.toHaveBeenCalled();
  });

  it('excludes suspended accounts from the account selector with active accounts present', async () => {
    const active = (await mail.listAccounts())[0];
    mail.listAccounts.mockResolvedValue([
      active,
      {
        ...active,
        id: 'suspended',
        address: 'paused@example.com',
        status: 'suspended',
      },
    ]);
    await renderPage(<MailWorkspacePage />);
    const selector = await screen.findByRole('combobox', { name: 'Account' });
    await waitFor(() =>
      expect(mail.listFolders).toHaveBeenCalledWith('account-1'),
    );
    const offered = await optionsOf(selector);
    expect(offered).toContain('user@example.com');
    expect(offered).not.toContain('paused@example.com');
    expect(mail.listFolders).not.toHaveBeenCalledWith('suspended');
  });

  it('clears previously loaded mail when the last account is suspended while away', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(0);
    const active = (await mail.listAccounts())[0];
    mail.listConversations.mockResolvedValue(
      rowsPage({
        items: [
          {
            ...createUnreadMessage('old-mail'),
            subject: 'Previously visible mail',
          },
        ],
      }),
    );
    await renderPage(<MailWorkspacePage accountsHref='/mailboxes/accounts' />);
    expect(await screen.findByText('Previously visible mail')).toBeVisible();
    mail.listAccounts.mockResolvedValue([{ ...active, status: 'suspended' }]);
    vi.setSystemTime(30_000);
    // Trigger the browser focus lifecycle event directly; it has no user-facing control.
    fireEvent.focus(window);
    await screen.findByText('Connect your first mailbox');
    expect(screen.queryByText('Previously visible mail')).toBeNull();
    expect(
      screen.queryByRole('option', { name: 'user@example.com' }),
    ).toBeNull();
  });

  it('keeps the selected signature when sending to multiple recipients', async () => {
    mail.listSignatures.mockResolvedValue([
      {
        id: 'signature-1',
        accountId: 'account-1',
        name: 'Support signature',
        text: 'Regards, Support',
        isDefault: false,
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
    ]);
    await renderPage(<MailWorkspacePage />);

    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    await user.click(await screen.findByRole('button', { name: 'Signature' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Support signature' }),
    );
    await setFormValue(
      screen.getByLabelText('To'),
      'first@example.com, second@example.com',
    );
    await setFormValue(screen.getByLabelText('Subject'), 'Team update');
    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Message content</p>');
    expect(
      screen.queryByRole('checkbox', {
        name: 'Send one private message per recipient (up to 100)',
      }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          signatureId: null,
          to: [
            { address: 'first@example.com' },
            { address: 'second@example.com' },
          ],
        }),
      ),
    );
    expect(mail.sendBulk).not.toHaveBeenCalled();
  });

  it('inserts the default signature and replaces it when another signature is selected', async () => {
    mail.listSignatures.mockResolvedValue([
      {
        id: 'signature-default',
        accountId: 'account-1',
        name: 'Default',
        text: 'Regards, Sales',
        html: '<p>Regards, Sales</p>',
        isDefault: true,
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
      {
        id: 'signature-support',
        accountId: 'account-1',
        name: 'Support',
        text: 'Support team',
        html: '<p>Support team</p>',
        isDefault: false,
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
    ]);

    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    const editor = await screen.findByLabelText('Message body');
    await waitFor(() => expect(editor).toHaveTextContent('Regards, Sales'));
    await user.click(screen.getByRole('button', { name: 'Signature' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Support' }));
    expect(editor).toHaveTextContent('Support team');
    expect(editor).not.toHaveTextContent('Regards, Sales');
    await user.click(screen.getByRole('button', { name: 'Signature' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'No signature' }),
    );
    expect(editor).not.toHaveTextContent('Support team');
  });

  it('sends the images of the default and a chosen signature as inline attachments', async () => {
    let uploads = 0;
    mail.uploadAttachment.mockImplementation(async (file: File) => ({
      id: `image-${++uploads}`,
      fileName: file.name,
      contentType: file.type,
      size: file.size,
      expiresAt: '2026-09-08T00:00:00.000Z',
    }));
    mail.listSignatures.mockResolvedValue([
      {
        id: 'signature-default',
        accountId: 'account-1',
        name: 'Default',
        text: 'Regards, Sales',
        html: '<p>Regards, Sales</p><img src="data:image/png;base64,iVBORw0KGgo=" alt="Sales logo">',
        isDefault: true,
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
      {
        id: 'signature-support',
        accountId: 'account-1',
        name: 'Support',
        text: 'Support team',
        html: '<p>Support team</p><img src="data:image/gif;base64,R0lGODlh" alt="Support logo">',
        isDefault: false,
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
    ]);
    await renderPage(<MailWorkspacePage />);
    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    expect(await screen.findByAltText('Sales logo')).toHaveAttribute(
      'src',
      '/api/mail/attachments/image-1',
    );
    await user.click(screen.getByRole('button', { name: 'Signature' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Support' }));
    expect(await screen.findByAltText('Support logo')).toHaveAttribute(
      'src',
      '/api/mail/attachments/image-2',
    );
    expect(screen.queryByAltText('Sales logo')).not.toBeInTheDocument();
    await setFormValue(screen.getByLabelText('To'), 'first@example.com');
    await setFormValue(screen.getByLabelText('Subject'), 'Logo');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(mail.sendMessage).toHaveBeenCalled());
    const input = mail.sendMessage.mock.calls[0]![0] as {
      html: string;
      attachmentIds: string[];
    };
    expect(input.html).toContain('src="cid:nocobase-image-2@mail.inline"');
    expect(input.html).not.toContain('data:');
    expect(input.html).not.toContain('Regards, Sales');
    expect(input.attachmentIds).toEqual(['image-2']);
  });

  it('keeps a template image that cannot be uploaded embedded and still sends', async () => {
    mail.uploadAttachment.mockRejectedValue(new Error('storage unavailable'));
    mail.listTemplates.mockResolvedValue([
      {
        id: 'template-1',
        name: 'Launch',
        subject: 'Launch',
        text: 'Launch day',
        html: '<p>Launch day</p><img src="data:image/png;base64,iVBORw0KGgo=" alt="Banner">',
        scope: 'private',
      },
    ]);
    await renderPage(<MailWorkspacePage />);
    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    await user.click(await screen.findByRole('button', { name: 'Template' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Launch' }));
    expect(
      await screen.findByText(
        'Some images could not be attached and stay embedded in the message, where some mail apps do not show them.',
      ),
    ).toBeInTheDocument();
    await setFormValue(screen.getByLabelText('To'), 'first@example.com');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Launch',
          html: expect.stringContaining(
            'src="data:image/png;base64,iVBORw0KGgo="',
          ),
          attachmentIds: [],
        }),
      ),
    );
  });

  it('does not allow sending without a subject and message body', async () => {
    const user = userEvent.setup();
    await renderPage(<MailWorkspacePage />);

    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    await setFormValue(
      await screen.findByLabelText('To'),
      'recipient@example.com',
    );
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();

    await setFormValue(screen.getByLabelText('Subject'), 'Subject');
    expect(send).toBeDisabled();

    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Message content</p>');
    await waitFor(() => expect(send).toBeEnabled());
  });

  it('keeps local labels available even when IMAP has no Provider label support', async () => {
    const user = userEvent.setup();
    const message = {
      id: 'message-1',
      accountId: 'account-1',
      providerMessageId: 'imap-message-1',
      folderIds: ['INBOX'],
      labelIds: ['local-label-1'],
      from: { address: 'sender@example.com' },
      to: [{ address: 'user@example.com' }],
      cc: [],
      bcc: [],
      replyTo: [],
      references: [],
      subject: 'IMAP message',
      text: 'Message content',
      read: true,
      starred: false,
      draft: false,
      hasAttachments: false,
      attachments: [],
    };
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'imap-smtp', name: 'personal' },
        address: 'user@example.com',
        scopes: [],
        status: 'active',
      },
    ]);
    mail.listProviders.mockResolvedValue([
      {
        type: 'imap-smtp',
        name: 'personal',
        label: 'IMAP / SMTP',
        connection: 'credentials',
        capabilities: {
          receive: true,
          send: true,
          incrementalSync: true,
          pushNotifications: false,
          folders: true,
          labels: false,
          drafts: false,
          moveMessage: false,
          aliases: false,
        },
      },
    ]);
    mail.listFolders.mockResolvedValue([
      {
        id: 'archive',
        accountId: 'account-1',
        providerFolderId: 'Archive',
        type: 'archive',
        name: 'Archive',
        kind: 'folder',
      },
    ]);
    mail.listLabels.mockResolvedValue([
      {
        id: 'local-label-1',
        name: 'Local label',
        color: 'green',
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
    ]);
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.getMessage.mockResolvedValue(message);

    await renderPage(<MailWorkspacePage />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    expect(screen.queryByRole('button', { name: 'New label' })).toBeNull();
    const messageRow = await screen.findByRole('button', {
      name: /IMAP message/,
    });
    expect(messageRow).not.toHaveAttribute('aria-current');
    const rowContent = messageRow.closest<HTMLElement>(
      '[data-slot="mail-message-row"]',
    );
    if (!rowContent) throw new Error('Missing message row');
    expect(within(rowContent).getByText('Local label')).toBeInTheDocument();
    await user.click(await screen.findByText('IMAP message'));
    await screen.findByRole('heading', { name: 'IMAP message' });
    expect(within(rowContent).getByText('Local label')).toBeInTheDocument();
    const conversation = screen
      .getByRole('heading', { name: 'IMAP message' })
      .closest('section');
    if (!conversation) throw new Error('Missing conversation view');
    await user.click(
      within(conversation).getByRole('button', { name: 'More actions' }),
    );
    const menu = await screen.findByRole('menu', {}, { timeout: 3000 });
    expect(
      within(menu).queryByRole('menuitem', { name: 'Archive' }),
    ).toBeNull();
    await user.click(within(menu).getByRole('menuitem', { name: /^Labels/ }));
    const labelsDialog = await screen.findByRole('dialog');
    expect(
      within(labelsDialog).getByRole('checkbox', {
        name: 'Local label',
      }),
    ).toBeInTheDocument();
    await user.click(
      within(labelsDialog).getByRole('button', { name: 'Close' }),
    );
    const compose = screen.getByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    expect(
      screen.getByRole('button', { name: 'Save draft' }),
    ).toBeInTheDocument();
  });

  it('auto-saves rich text after two seconds and updates the same local draft', async () => {
    await renderPage(<MailWorkspacePage />);
    await vi.waitFor(() => expect(mail.listAccounts).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Compose' }));
    await vi.waitFor(() => expect(mail.listIdentities).toHaveBeenCalled());
    vi.useFakeTimers();
    try {
      const subject = screen.getByLabelText('Subject');
      // Direct change events make autosave boundaries deterministic while fake timers are advanced below.
      fireEvent.change(subject, { target: { value: 'Auto-saved message' } });
      const editor = screen.getByLabelText('Message body');
      seedRichTextHtml(editor, '<p>Hello <strong>team</strong></p>');
      await vi.advanceTimersByTimeAsync(2_000);
      await vi.waitFor(() => expect(mail.saveDraft).toHaveBeenCalledTimes(1));
      expect(mail.saveDraft).toHaveBeenLastCalledWith(
        expect.objectContaining({
          draftMessageId: undefined,
          subject: 'Auto-saved message',
          text: 'Hello team',
          html: '<p>Hello <strong>team</strong></p>',
        }),
      );

      fireEvent.change(subject, { target: { value: 'Updated message' } });
      await vi.advanceTimersByTimeAsync(2_000);
      await vi.waitFor(() => expect(mail.saveDraft).toHaveBeenCalledTimes(2));
      expect(mail.saveDraft).toHaveBeenLastCalledWith(
        expect.objectContaining({
          draftMessageId: 'draft-1',
          subject: 'Updated message',
        }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('restores an unfinished composer snapshot on demand', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(
      'nocobase:mail:composer-recovery:v1:account-1',
      JSON.stringify({
        version: 1,
        accountId: 'account-1',
        identityId: 'identity-1',
        composer: {
          mode: 'new',
          to: 'customer@example.com',
          cc: '',
          bcc: '',
          subject: 'Recovered subject',
          text: 'Recovered body',
          html: '<p>Recovered body</p>',
          scheduledAt: '',
        },
        composeAttachments: [],
        retainedAttachments: [],
      }),
    );
    await renderPage(<MailWorkspacePage />);

    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    expect(
      await screen.findByText('An unfinished message can be restored.'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(screen.getByLabelText('Subject')).toHaveValue('Recovered subject');
    expect(screen.getByLabelText('Message body')).toHaveTextContent(
      'Recovered body',
    );
  });

  it.each([
    ['its sender is known', false],
    ['its senders are still loading', true],
  ])(
    'closes immediately and flushes the draft in the background without a confirmation when %s',
    async (_name, sendersPending) => {
      const user = userEvent.setup();
      let releaseSenders = (): void => {};
      if (sendersPending) {
        const identities = mail.listIdentities.getMockImplementation()!;
        const released = new Promise<void>((resolve) => {
          releaseSenders = resolve;
        });
        mail.listIdentities.mockImplementation(async (accountId: string) => {
          await released;
          return identities(accountId);
        });
      }
      await renderPage(<MailWorkspacePage />);
      const compose = await screen.findByRole('button', { name: 'Compose' });
      await waitFor(() => expect(compose).toBeEnabled());
      await user.click(compose);
      await setFormValue(
        await screen.findByLabelText('To'),
        'draft@example.com',
      );
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('dialog', { name: 'Close this message?' }),
      ).not.toBeInTheDocument();
      releaseSenders();
      await waitFor(() =>
        expect(mail.saveDraft).toHaveBeenCalledWith(
          expect.objectContaining({
            identityId: 'identity-1',
            to: [{ address: 'draft@example.com' }],
          }),
        ),
      );
      expect(mail.saveDraft).toHaveBeenCalledTimes(1);
    },
  );

  it('binds current record values when applying a template', async () => {
    mail.listTemplates.mockResolvedValue([
      {
        id: 'template-1',
        name: 'Order update',
        subject: 'Order {{record.number}}',
        text: 'Hello {{record.customer.name}}',
        html: '<p>Hello <strong>{{record.customer.name}}</strong></p>',
        scope: 'private',
      },
    ]);
    await renderPage(
      <MailWorkspacePage
        templateVariables={{
          record: { number: 'SO-1001', customer: { name: 'Ada' } },
        }}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    await user.click(await screen.findByRole('button', { name: 'Template' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Order update' }),
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText('Subject')).toHaveValue('Order SO-1001'),
    );
    expect(screen.getByLabelText('Message body')).toHaveTextContent(
      'Hello Ada',
    );

    // Over what is already written it asks first.
    await setFormValue(screen.getByLabelText('Subject'), 'My own subject');
    const askToReplace = async (): Promise<HTMLElement> => {
      await user.click(screen.getByRole('button', { name: 'Template' }));
      await user.click(
        await screen.findByRole('menuitem', { name: 'Order update' }),
      );
      return screen.findByRole('alertdialog', {
        name: 'Replace the existing subject and message body?',
      });
    };
    let confirm = await askToReplace();
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText('Subject')).toHaveValue('My own subject');
    confirm = await askToReplace();
    await user.click(
      within(confirm).getByRole('button', { name: 'Apply template' }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Subject')).toHaveValue('Order SO-1001'),
    );
  });

  it.each([
    ['drops', false],
    ['keeps', true],
  ])(
    '%s the inline attachment of an image deleted from the body, when undo restores it: %s',
    async (_name, undo) => {
      await renderPage(<MailWorkspacePage />);
      const compose = await screen.findByRole('button', { name: 'Compose' });
      // Compose is rendered before account and provider metadata enables it.
      await waitFor(() => expect(compose).toBeEnabled());
      await user.click(compose);
      await setFormValue(
        await screen.findByLabelText('To'),
        'recipient@example.com',
      );
      await setFormValue(screen.getByLabelText('Subject'), 'Inline image');
      const file = new File(['image'], 'inline.png', { type: 'image/png' });
      const input = await waitFor(() => {
        const candidate = document.querySelector(
          'input[accept="image/png,image/jpeg,image/gif,image/webp"]',
        );
        expect(candidate).toBeInstanceOf(HTMLInputElement);
        return candidate as HTMLInputElement;
      });
      await user.upload(input, file);
      await waitFor(() =>
        expect(screen.getByAltText('inline.png')).toHaveAttribute(
          'src',
          '/api/mail/attachments/attachment-1',
        ),
      );
      expect(
        screen.queryByRole('button', { name: 'Remove report.txt' }),
      ).not.toBeInTheDocument();
      const editor = screen.getByLabelText('Message body');
      const withImage = editor.innerHTML;
      seedRichTextHtml(editor, '<p>Remaining text</p>');
      expect(
        screen.queryByRole('button', { name: 'Remove report.txt' }),
      ).not.toBeInTheDocument();
      // Undo puts the image back as it was in the editor.
      if (undo) seedRichTextHtml(editor, withImage);
      await user.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() =>
        expect(mail.sendMessage).toHaveBeenCalledWith(
          expect.objectContaining({
            attachmentIds: undo ? ['attachment-1'] : [],
            html: undo
              ? expect.stringContaining('cid:')
              : '<p>Remaining text</p>',
          }),
        ),
      );
    },
  );

  it('previews an uploaded inline image and sends image-only HTML with its attachment', async () => {
    await renderPage(<MailWorkspacePage />);
    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    await setFormValue(
      await screen.findByLabelText('To'),
      'recipient@example.com',
    );
    await setFormValue(screen.getByLabelText('Subject'), 'Inline image');
    const file = new File(['image'], 'inline.png', { type: 'image/png' });
    const input = document.querySelector(
      'input[accept="image/png,image/jpeg,image/gif,image/webp"]',
    );
    await user.upload(input!, file);
    await waitFor(() =>
      expect(screen.getByAltText('inline.png')).toHaveAttribute(
        'src',
        '/api/mail/attachments/attachment-1',
      ),
    );
    expect(
      screen.queryByRole('button', { name: 'Remove report.txt' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          attachmentIds: ['attachment-1'],
          html: expect.stringContaining(
            'src="cid:nocobase-attachment-1@mail.inline"',
          ),
        }),
      ),
    );
  });

  it('uploads and submits composer attachments', async () => {
    await renderPage(<MailWorkspacePage />);

    const compose = await screen.findByRole('button', { name: 'Compose' });
    await waitFor(() => expect(compose).toBeEnabled());
    await user.click(compose);
    const input = await waitFor(() => {
      const candidate = document.querySelector('input[type="file"][multiple]');
      expect(candidate).toBeInstanceOf(HTMLInputElement);
      return candidate as HTMLInputElement;
    });
    const file = new File(['report'], 'report.txt', { type: 'text/plain' });
    await user.upload(input, file);
    expect(await screen.findByText('report.txt')).toBeInTheDocument();
    await setFormValue(screen.getByLabelText('To'), 'recipient@example.com');
    await setFormValue(screen.getByLabelText('Subject'), 'Attachment message');
    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Message with attachment</p>');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({ attachmentIds: ['attachment-1'] }),
      ),
    );
    expect(mail.uploadAttachment).toHaveBeenCalledWith(file);
  });

  it('keeps uploaded attachment references stable across autosaves', async () => {
    mail.saveDraft.mockResolvedValue({
      id: 'draft-1',
      draft: true,
      attachments: [
        {
          id: 'draft-1:provider-attachment-1',
          messageId: 'draft-1',
          providerAttachmentId: 'provider-attachment-1',
          fileName: 'report.txt',
          contentType: 'text/plain',
          size: 6,
          inline: false,
        },
      ],
    });
    await renderPage(<MailWorkspacePage />);
    await vi.waitFor(() => expect(mail.listAccounts).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Compose' })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Compose' }));
    const input = await vi.waitFor(() => {
      const candidate = document.querySelector('input[type="file"][multiple]');
      expect(candidate).toBeInstanceOf(HTMLInputElement);
      return candidate as HTMLInputElement;
    });
    await user.upload(
      input,
      new File(['report'], 'report.txt', { type: 'text/plain' }),
    );
    await vi.waitFor(() => expect(mail.uploadAttachment).toHaveBeenCalled());
    await screen.findByRole('button', { name: 'Remove report.txt' });
    vi.useFakeTimers();
    try {
      const subject = screen.getByLabelText('Subject');
      // Direct change events make autosave boundaries deterministic while fake timers are advanced below.
      fireEvent.change(subject, { target: { value: 'First save' } });
      await vi.advanceTimersByTimeAsync(2_000);
      await vi.waitFor(() => expect(mail.saveDraft).toHaveBeenCalledTimes(1));

      fireEvent.change(subject, { target: { value: 'Second save' } });
      await vi.advanceTimersByTimeAsync(2_000);
      await vi.waitFor(() => expect(mail.saveDraft).toHaveBeenCalledTimes(2));
      expect(mail.saveDraft).toHaveBeenLastCalledWith(
        expect.objectContaining({
          attachmentIds: ['attachment-1'],
          retainedAttachmentIds: [],
        }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('retries sync progress from the error action after automatic retries are exhausted', async () => {
    mail.getSyncRun.mockRejectedValue(new Error('Temporary status outage'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = await renderPage(<MailWorkspacePage />);
    const sync = await screen.findByRole('button', {
      name: 'Sync all mailboxes',
    });
    await waitFor(() => expect(sync).toBeEnabled());
    await user.click(sync);
    await waitFor(() => expect(mail.startSync).toHaveBeenCalledTimes(1));
    const subscription = realtime.watch.mock.calls.at(-1)![1]!;
    vi.useFakeTimers();
    try {
      act(() => subscription.onReady?.());
      await act(async () => vi.advanceTimersByTimeAsync(30_000));
      expect(mail.getSyncRun).toHaveBeenCalledTimes(4);
      expect(sync).toBeDisabled();
      expect(screen.getByText('Temporary status outage')).toBeVisible();

      mail.getSyncRun.mockResolvedValue({
        ...(await mail.startSync.mock.results[0]!.value),
        status: 'completed',
      });
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      await act(async () => vi.advanceTimersByTimeAsync(1_000));
      expect(sync).toBeEnabled();
      expect(screen.queryByText('Temporary status outage')).toBeNull();
      expect(mail.startSync).toHaveBeenCalledTimes(1);
    } finally {
      await app.unmount();
      vi.useRealTimers();
      log.mockRestore();
    }
  });

  it('syncs the current all-account scope by default', async () => {
    await renderPage(<MailWorkspacePage />);

    const sync = await screen.findByRole('button', {
      name: 'Sync all mailboxes',
    });
    await waitFor(() => expect(sync).toBeEnabled());
    await user.click(sync);

    await waitFor(() =>
      expect(mail.startSync).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'account-1',
          receivedAfter: expect.any(String),
        }),
      ),
    );
  });

  it('syncs every active account when the workspace is in all-account scope', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'first@example.com',
        scopes: [],
        status: 'active',
      },
      {
        id: 'account-2',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'second@example.com',
        scopes: [],
        status: 'active',
      },
    ]);
    mail.startSync.mockImplementation(async ({ accountId }) => ({
      id: `sync-${accountId}`,
      accountId,
      mode: 'incremental',
      phase: 'incremental',
      status: 'pending',
      policy: { maxMessages: 10_000, batchSize: 200 },
      processedMessages: 0,
      processedPages: 0,
      createdAt: '2026-09-06T00:00:00.000Z',
      updatedAt: '2026-09-06T00:00:00.000Z',
    }));

    await renderPage(<MailWorkspacePage />);

    const sync = await screen.findByRole('button', {
      name: 'Sync all mailboxes',
    });
    await waitFor(() => expect(sync).toBeEnabled());
    await user.click(sync);

    await waitFor(() => expect(mail.startSync).toHaveBeenCalledTimes(2));
    expect(mail.startSync).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        accountId: 'account-1',
        receivedAfter: expect.any(String),
      }),
    );
    expect(mail.startSync).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        accountId: 'account-2',
        receivedAfter: expect.any(String),
      }),
    );
  });

  it('offers all three accounts and keeps each sender draft and attachments when switching', async () => {
    mail.listAccounts.mockResolvedValue(
      [1, 2, 3].map((number) => ({
        id: `account-${number}`,
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: `sender${number}@example.com`,
        scopes: [],
        status: 'active',
      })),
    );
    mail.listIdentities.mockImplementation(async (accountId: string) => [
      {
        id: `identity-${accountId}`,
        accountId,
        address: `${accountId}@example.com`,
        isPrimary: true,
        canSend: true,
      },
      {
        id: `blocked-${accountId}`,
        accountId,
        address: `blocked-${accountId}@example.com`,
        canSend: false,
      },
    ]);
    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    const first = await screen.findByRole('dialog', { name: 'New message' });
    await waitFor(async () =>
      expect(
        await optionsOf(
          within(first).getByRole('combobox', { name: 'From address' }),
        ),
      ).toHaveLength(3),
    );
    await setFormValue(
      within(first).getByLabelText('To'),
      'first-recipient@example.com',
    );
    await setFormValue(within(first).getByLabelText('Subject'), 'First draft');
    const body = within(first).getByLabelText('Message body');
    seedRichTextHtml(body, '<p>First message body</p>');
    const attachmentInput = await waitFor(() => {
      const candidate = first.querySelector('input[type=file][multiple]');
      expect(candidate).toBeInstanceOf(HTMLInputElement);
      return candidate as HTMLInputElement;
    });
    await user.upload(
      attachmentInput,
      new File(['report'], 'report.txt', { type: 'text/plain' }),
    );
    await within(first).findByText('report.txt');
    await setFormValue(
      within(first).getByLabelText('From address'),
      'account-2@example.com',
    );
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'New message' })).not.toBe(
        first,
      ),
    );
    const second = screen.getByRole('dialog', { name: 'New message' });
    expect(within(second).getByLabelText('Subject')).toHaveValue('');
    expect(within(second).queryByText('report.txt')).not.toBeInTheDocument();
    await setFormValue(
      within(second).getByLabelText('Subject'),
      'Second draft',
    );
    await setFormValue(
      within(second).getByLabelText('From address'),
      'account-1@example.com',
    );
    await waitFor(() =>
      expect(
        screen
          .getByRole('dialog', { name: 'New message' })
          .querySelector('input[value="First draft"]'),
      ).not.toBeNull(),
    );
    const restored = screen.getByRole('dialog', { name: 'New message' });
    expect(within(restored).getByLabelText('To')).toHaveValue(
      'first-recipient@example.com',
    );
    expect(within(restored).getByLabelText('Message body')).toHaveTextContent(
      'First message body',
    );
    expect(within(restored).getByText('report.txt')).toBeVisible();
    await setFormValue(
      within(restored).getByLabelText('From address'),
      'account-3@example.com',
    );
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'New message' })).not.toBe(
        restored,
      ),
    );
    const third = screen.getByRole('dialog', { name: 'New message' });
    await setFormValue(
      within(third).getByLabelText('To'),
      'third-recipient@example.com',
    );
    await setFormValue(
      within(third).getByLabelText('Subject'),
      'Third message',
    );
    const thirdBody = within(third).getByLabelText('Message body');
    seedRichTextHtml(thirdBody, '<p>Third body</p>');
    await waitFor(() =>
      expect(within(third).getByRole('button', { name: 'Send' })).toBeEnabled(),
    );
    await user.click(within(third).getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'account-3',
          identityId: 'identity-account-3',
          subject: 'Third message',
          attachmentIds: [],
          retainedAttachmentIds: [],
        }),
      ),
    );
    expect(
      window.localStorage.getItem(
        'nocobase:mail:last-compose-account:v1:user-1',
      ),
    ).toBe('account-3');
    // The messages left behind the other senders keep their edits as drafts.
    await waitFor(() =>
      expect(mail.saveDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'account-1',
          subject: 'First draft',
          attachmentIds: ['attachment-1'],
        }),
      ),
    );
    expect(mail.saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'account-2',
        subject: 'Second draft',
      }),
    );
  });

  it('keeps available senders when another account fails and excludes inactive or receive-only accounts', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        provider: { type: 'gmail', name: 'google' },
        status: 'active',
      },
      {
        id: 'unavailable',
        provider: { type: 'gmail', name: 'google' },
        status: 'active',
      },
      {
        id: 'suspended',
        provider: { type: 'gmail', name: 'google' },
        status: 'suspended',
      },
      {
        id: 'receive-only',
        provider: { type: 'imap', name: 'imap' },
        status: 'active',
      },
    ]);
    mail.listProviders.mockResolvedValue([
      {
        type: 'gmail',
        name: 'google',
        capabilities: { send: true, receive: true },
      },
      {
        type: 'imap',
        name: 'imap',
        capabilities: { send: false, receive: true },
      },
    ]);
    mail.listIdentities.mockImplementation(async (accountId: string) => {
      if (accountId === 'unavailable')
        throw new Error('Account identities unavailable');
      return [
        {
          id: 'primary',
          accountId,
          address: 'primary@example.com',
          isPrimary: true,
          canSend: true,
        },
        { id: 'alias', accountId, address: 'alias@example.com', canSend: true },
        {
          id: 'blocked',
          accountId,
          address: 'blocked@example.com',
          canSend: false,
        },
      ];
    });
    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    await screen.findByText('Account identities unavailable');
    const from = screen.getByRole('combobox', { name: 'From address' });
    expect(await optionsOf(from)).toHaveLength(2);
    expect(mail.listIdentities).not.toHaveBeenCalledWith('suspended');
    expect(mail.listIdentities).not.toHaveBeenCalledWith('receive-only');
    await setFormValue(
      screen.getByLabelText('Subject'),
      'Keep same-account content',
    );
    await setFormValue(from, 'alias@example.com');
    expect(from).toHaveTextContent('alias@example.com');
    expect(screen.getByLabelText('Subject')).toHaveValue(
      'Keep same-account content',
    );
  });

  it('uses the browser-cached account when opening a new composer', async () => {
    mail.listAccounts.mockResolvedValue([
      {
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'first@example.com',
        scopes: [],
        status: 'active',
      },
      {
        id: 'account-2',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'second@example.com',
        scopes: [],
        status: 'active',
      },
    ]);
    mail.listIdentities.mockImplementation(async (accountId) => [
      {
        id: `identity-${accountId}`,
        accountId,
        address:
          accountId === 'account-2'
            ? 'second@example.com'
            : 'first@example.com',
        isPrimary: true,
        canSend: true,
      },
    ]);
    window.localStorage.setItem(
      'nocobase:mail:last-compose-account:v1:user-1',
      'account-2',
    );

    await renderPage(<MailWorkspacePage />);

    await user.click(await screen.findByRole('button', { name: 'Compose' }));
    await waitFor(() =>
      expect(mail.listIdentities).toHaveBeenCalledWith('account-2'),
    );
    await setFormValue(
      await screen.findByLabelText('To'),
      'recipient@example.com',
    );
    await setFormValue(
      screen.getByLabelText('Subject'),
      'Cached account message',
    );
    const editor = screen.getByLabelText('Message body');
    seedRichTextHtml(editor, '<p>Message content</p>');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(mail.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'account-2',
          identityId: 'identity-account-2',
        }),
      ),
    );
  });

  it('shows scheduled time and waits for cancellation before reopening the draft', async () => {
    const draft = {
      ...createUnreadMessage('scheduled-draft'),
      read: true,
      draft: true,
      scheduledSend: {
        id: 'scheduled-1',
        accountId: 'account-1',
        status: 'pending',
        scheduledAt: '2099-01-01T10:00:00Z',
      },
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [draft] }));
    mail.getMessage.mockResolvedValue(draft);
    let finishCancel!: () => void;
    mail.cancelSubmission.mockImplementation(
      () =>
        new Promise<{ status: string }>((resolve) => {
          finishCancel = () => resolve({ status: 'cancelled' });
        }),
    );
    const { container } = await renderPage(<MailWorkspacePage />);
    await user.click(
      await screen.findByRole('button', { name: /scheduled-draft/ }),
    );
    const edit = await screen.findByRole('button', {
      name: 'Cancel schedule and edit',
    });
    expect(
      container.querySelector('time[datetime="2099-01-01T10:00:00Z"]'),
    ).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Cancel scheduled send' }),
    ).toBeInTheDocument();
    await user.click(edit);
    await user.click(edit);
    await waitFor(() => expect(mail.cancelSubmission).toHaveBeenCalledTimes(1));
    expect(mail.cancelSubmission).toHaveBeenCalledWith('scheduled-1', 'draft');
    expect(screen.queryByLabelText('Message body')).not.toBeInTheDocument();
    await act(async () => {
      finishCancel();
    });
    expect(await screen.findByLabelText('Message body')).toHaveTextContent(
      'Body scheduled-draft',
    );
    expect(
      screen.getByRole('checkbox', { name: 'Schedule send' }),
    ).not.toBeChecked();
  });

  it('keeps the scheduled draft closed when cancellation loses the send race', async () => {
    const draft = {
      ...createUnreadMessage('scheduled-draft'),
      read: true,
      draft: true,
      scheduledSend: {
        id: 'scheduled-1',
        accountId: 'account-1',
        status: 'pending',
        scheduledAt: '2099-01-01T10:00:00Z',
      },
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [draft] }));
    mail.getMessage.mockResolvedValue(draft);
    mail.cancelSubmission.mockRejectedValue(new Error('Already submitting'));
    await renderPage(<MailWorkspacePage />);
    // PM-351 tracks the error cleared after cancellation fails; retain low-level clicks here and do not claim this test verifies real user interaction.
    fireEvent.click(
      await screen.findByRole('button', { name: /scheduled-draft/ }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Cancel schedule and edit' }),
    );
    await screen.findByText(
      'Sending has started or the status has changed. Refresh to check the sending status.',
    );
    expect(screen.queryByLabelText('Message body')).not.toBeInTheDocument();
  });

  it('reloads an existing draft revision before editing and persists the new content', async () => {
    const stale = {
      ...createUnreadMessage('reopened-draft'),
      draft: true,
      read: true,
      draftRevision: 1,
    };
    const latest = { ...stale, draftRevision: 7, text: 'Latest stored body' };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [stale] }));
    mail.getMessage.mockResolvedValueOnce(stale).mockResolvedValue(latest);
    mail.saveDraft.mockImplementation(
      async (input: { draftRevision: number; text: string }) =>
        input.draftRevision > latest.draftRevision
          ? { ...latest, ...input }
          : latest,
    );
    await renderPage(<MailWorkspacePage />);
    await user.click(await screen.findByText('reopened-draft'));
    await user.click(await screen.findByRole('button', { name: 'Edit draft' }));
    const editor = await screen.findByLabelText('Message body');
    expect(editor).toHaveTextContent('Latest stored body');
    seedRichTextHtml(editor, '<p>Edited after reopening</p>');
    await waitFor(
      () =>
        expect(mail.saveDraft).toHaveBeenCalledWith(
          expect.objectContaining({
            draftRevision: 8,
            text: 'Edited after reopening',
          }),
        ),
      { timeout: 3000 },
    );
    expect((await mail.saveDraft.mock.results[0].value).text).toBe(
      'Edited after reopening',
    );
  });

  it.each([true, false])(
    'closes the compose dialog only after manual save succeeds (%s)',
    async (succeeds) => {
      let resolveSave!: (value: { id: string; attachments: [] }) => void;
      let rejectSave!: (error: Error) => void;
      mail.saveDraft.mockImplementationOnce(
        () =>
          new Promise((resolve, reject) => {
            resolveSave = resolve;
            rejectSave = reject;
          }),
      );
      await renderPage(<MailWorkspacePage />);
      await user.click(await screen.findByRole('button', { name: 'Compose' }));
      await setFormValue(
        await screen.findByLabelText('Subject'),
        'Saved manually',
      );
      await user.click(screen.getByRole('button', { name: 'Save draft' }));
      await waitFor(() => expect(mail.saveDraft).toHaveBeenCalledTimes(1));
      expect(screen.getByLabelText('Subject')).toHaveValue('Saved manually');
      await act(async () => {
        if (succeeds) resolveSave({ id: 'manual-draft', attachments: [] });
        else rejectSave(new Error('Offline'));
      });
      if (succeeds) {
        await waitFor(() =>
          expect(screen.queryByLabelText('Subject')).not.toBeInTheDocument(),
        );
        expect(
          sessionStorage.getItem(
            'nocobase:mail:composer-recovery:v1:account-1',
          ),
        ).toBeNull();
      } else {
        expect(screen.getByLabelText('Subject')).toHaveValue('Saved manually');
        expect(await screen.findByText('Draft not saved')).toBeVisible();
      }
    },
  );

  it('edits an existing draft and can remove its retained attachment', async () => {
    const draft = {
      id: 'draft-1',
      accountId: 'account-1',
      providerMessageId: 'provider-draft-1',
      providerDraftId: 'provider-draft-resource-1',
      folderIds: ['DRAFT'],
      labelIds: [],
      from: { address: 'user@example.com' },
      to: [{ address: 'recipient@example.com' }],
      cc: [],
      bcc: [],
      replyTo: [],
      references: [],
      subject: 'Existing draft',
      text: 'Draft content',
      read: true,
      starred: false,
      draft: true,
      hasAttachments: true,
      attachments: [
        {
          id: 'draft-1:provider-attachment-1',
          messageId: 'draft-1',
          providerAttachmentId: 'provider-attachment-1',
          fileName: 'old.txt',
          contentType: 'text/plain',
          size: 3,
          inline: false,
        },
      ],
    };
    mail.listConversations.mockResolvedValue(rowsPage({ items: [draft] }));
    mail.getMessage.mockResolvedValue(draft);
    await renderPage(<MailWorkspacePage />);

    await user.click(await screen.findByText('Existing draft'));
    await user.click(await screen.findByRole('button', { name: 'Edit draft' }));
    expect((await screen.findAllByText('old.txt')).length).toBeGreaterThan(0);
    await user.click(
      await screen.findByRole('button', { name: 'Remove old.txt' }),
    );
    await waitFor(
      () =>
        expect(mail.saveDraft).toHaveBeenCalledWith(
          expect.objectContaining({
            draftMessageId: 'draft-1',
            retainedAttachmentIds: [],
          }),
        ),
      { timeout: 3000 },
    );
  });

  it.each([false, true])(
    'omits inline images from draft attachment lists while preserving real files (%s)',
    async (withFile) => {
      const draft = {
        ...createUnreadMessage('inline-draft'),
        draft: true,
        read: true,
        html: '<p>Draft body</p><img src="cid:logo">',
        attachments: [
          {
            id: 'image-1',
            messageId: 'inline-draft',
            providerAttachmentId: 'image-1',
            fileName: 'logo.png',
            contentType: 'image/png',
            size: 3,
            inline: true,
            contentId: 'logo',
          },
          ...(withFile
            ? [
                {
                  id: 'document-1',
                  messageId: 'inline-draft',
                  providerAttachmentId: 'document-1',
                  fileName: 'report.pdf',
                  contentType: 'application/pdf',
                  size: 5,
                  inline: false,
                },
              ]
            : []),
        ],
      };
      mail.listConversations.mockResolvedValue(rowsPage({ items: [draft] }));
      mail.getMessage.mockResolvedValue(draft);
      await renderPage(<MailWorkspacePage />);
      await user.click(await screen.findByText('inline-draft'));
      const frame = await screen.findByTitle('inline-draft');
      expect(frame.getAttribute('srcdoc')).toContain('/attachments/image-1');
      expect(
        screen.queryByRole('button', { name: 'Download logo.png' }),
      ).not.toBeInTheDocument();
      if (withFile)
        expect(
          screen.getByRole('button', { name: 'Download report.pdf' }),
        ).toBeVisible();
      else expect(screen.queryByText(/1 attachment/)).not.toBeInTheDocument();
    },
  );
  it.each([false, true])(
    'prepares reply images only once and preserves another composer opened while preparation is pending: %s',
    async (openAnotherComposer) => {
      const message: MailMessage = {
        ...createUnreadMessage('pending-reply'),
        read: true,
        replyTo: [{ address: 'reply@example.com' }],
        references: [],
        html: '<p>Pending original</p><img src="cid:logo"><img src="cid:logo">',
        hasAttachments: true,
        attachments: [
          {
            id: 'logo',
            messageId: 'pending-reply',
            providerAttachmentId: 'remote-logo',
            fileName: 'logo.png',
            contentType: 'image/png',
            size: 3,
            inline: true,
            contentId: 'logo',
          },
        ],
      };
      let finishUpload!: (value: MailOutboundAttachmentView) => void;
      const pendingUpload = new Promise<MailOutboundAttachmentView>(
        (resolve) => {
          finishUpload = resolve;
        },
      );
      const download = vi
        .fn<MailClient['downloadAttachment']>()
        .mockImplementation(async () => new Response('png').body!);
      const upload = vi
        .fn<MailClient['uploadAttachment']>()
        .mockReturnValue(pendingUpload);
      mail.downloadAttachment.mockImplementation(download);
      mail.uploadAttachment.mockImplementation(upload);
      mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
      mail.getMessage.mockResolvedValue(message);
      await renderPage(<MailWorkspacePage />);
      await user.click(
        await screen.findByRole('button', { name: /pending-reply/ }),
      );
      const reply = await screen.findByRole('button', { name: 'Reply' });
      await user.click(reply);
      await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
      await user.click(reply);
      await user.click(reply);
      await act(async () => {});
      expect(download).toHaveBeenCalledExactlyOnceWith(
        'account-1',
        'pending-reply',
        'logo',
      );
      expect(upload).toHaveBeenCalledTimes(1);
      expect(
        screen.queryByRole('dialog', { name: 'New message' }),
      ).not.toBeInTheDocument();
      if (openAnotherComposer) {
        await user.click(screen.getByRole('button', { name: 'Compose' }));
        await setFormValue(
          await screen.findByLabelText('Subject'),
          'Do not overwrite this composer',
        );
      }
      await act(async () =>
        finishUpload({
          id: 'pending-reply-image',
          fileName: 'logo.png',
          contentType: 'image/png',
          size: 3,
          expiresAt: '',
        }),
      );
      expect(await screen.findByLabelText('Subject')).toHaveValue(
        openAnotherComposer
          ? 'Do not overwrite this composer'
          : 'Re: pending-reply',
      );
      if (openAnotherComposer) {
        expect(screen.getByLabelText('To')).toHaveValue('');
        expect(screen.queryByTitle('Quoted message')).not.toBeInTheDocument();
      } else {
        expect(screen.getByLabelText('To')).toHaveValue('reply@example.com');
        expect(
          screen.getByTitle('Quoted message').getAttribute('srcdoc'),
        ).toContain('Pending original');
        const editor = screen.getByLabelText('Message body');
        seedRichTextHtml(editor, '<p>Prepared reply</p>');
        await waitFor(() =>
          expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled(),
        );
        await user.click(screen.getByRole('button', { name: 'Send' }));
        await waitFor(() =>
          expect(mail.sendMessage).toHaveBeenCalledWith(
            expect.objectContaining({
              accountId: 'account-1',
              inReplyToMessageId: 'pending-reply',
              replyBodyIncluded: true,
              attachmentIds: ['pending-reply-image'],
              retainedAttachmentIds: [],
              html: expect.stringContaining(
                'cid:nocobase-pending-reply-image@mail.inline',
              ),
            }),
          ),
        );
      }
      expect(download).toHaveBeenCalledTimes(1);
      expect(upload).toHaveBeenCalledTimes(1);
    },
  );
  it('applies batch actions to the checked conversations and summarizes what succeeded', async () => {
    const first = createUnreadMessage('first');
    const second = createUnreadMessage('second');
    mail.listConversations.mockResolvedValue(
      rowsPage({ items: [first, second] }),
    );
    mail.listLabels.mockResolvedValue([
      {
        id: 'label-1',
        name: 'Customers',
        color: 'blue',
        createdAt: '2026-09-08T00:00:00.000Z',
        updatedAt: '2026-09-08T00:00:00.000Z',
      },
    ]);
    let releaseBatch!: () => void;
    const batchGate = new Promise<void>((resolve) => {
      releaseBatch = resolve;
    });
    mail.updateMessage.mockImplementation(
      async ({ messageId }: { messageId: string }) => {
        await batchGate;
        if (messageId === 'second') throw new Error('Provider refused');
        return { ...first, read: true };
      },
    );
    mail.updateMessageLabels.mockImplementation(
      async ({ messageId }: { messageId: string }) => ({
        ...(messageId === 'first' ? first : second),
        labelIds: ['label-1'],
      }),
    );
    await renderPage(<MailWorkspacePage />);

    await user.click(
      await screen.findByRole('checkbox', { name: 'Select first' }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Select second' }));
    const toolbar = screen.getByRole('toolbar', {
      name: 'Actions for selected messages',
    });
    expect(toolbar).toHaveTextContent('2 selected');
    await user.click(
      within(toolbar).getByRole('button', { name: 'Mark read' }),
    );
    // The rows keep their checkboxes while the batch runs, so the list does not shift.
    await waitFor(() =>
      expect(
        screen.getByRole('checkbox', { name: 'Select first' }),
      ).toHaveAttribute('aria-disabled', 'true'),
    );
    expect(
      screen.getByRole('checkbox', { name: 'Select second' }),
    ).toBeChecked();
    releaseBatch();
    await waitFor(() =>
      expect(toasts).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'warning',
          title: 'Succeeded: 1. Failed: 1.',
        }),
      ),
    );
    expect(
      screen.getByRole('checkbox', { name: 'Select first' }),
    ).not.toHaveAttribute('aria-disabled');
    expect(mail.updateMessage).toHaveBeenCalledTimes(2);
    expect(mail.updateMessage).toHaveBeenCalledWith({
      accountId: 'account-1',
      messageId: 'first',
      read: true,
    });
    expect(
      screen.queryByRole('toolbar', { name: 'Actions for selected messages' }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('checkbox', { name: 'Select all on this page' }),
    );
    await user.click(screen.getByRole('button', { name: 'Add label' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Customers' }),
    );
    await waitFor(() =>
      expect(toasts).toHaveBeenLastCalledWith(
        expect.objectContaining({
          type: 'success',
          title: 'Succeeded: 2. Failed: 0.',
        }),
      ),
    );
    expect(mail.updateMessageLabels).toHaveBeenCalledWith({
      accountId: 'account-1',
      messageId: 'second',
      addLabelIds: ['label-1'],
      removeLabelIds: [],
    });

    await user.click(screen.getByRole('checkbox', { name: 'Select second' }));
    await user.click(
      within(
        screen.getByRole('toolbar', { name: 'Actions for selected messages' }),
      ).getByRole('button', { name: 'Delete' }),
    );
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Delete 1 selected conversation?',
    });
    expect(mail.deleteMessage).not.toHaveBeenCalled();
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(mail.deleteMessage).toHaveBeenCalledWith(
        'account-1',
        'second',
        false,
      ),
    );
  });

  it('stars, reads and deletes a conversation from its row without opening it', async () => {
    const message = createUnreadMessage('quick');
    mail.listConversations.mockResolvedValue(rowsPage({ items: [message] }));
    mail.updateMessage.mockImplementation(
      async (input: { starred?: boolean; read?: boolean }) => ({
        ...message,
        ...input,
      }),
    );
    await renderPage(<MailWorkspacePage />);
    const row = (
      await screen.findByRole('button', { name: /quick/ })
    ).closest<HTMLElement>('[data-slot="mail-message-row"]')!;

    await user.click(within(row).getByRole('button', { name: 'Star' }));
    await waitFor(() =>
      expect(mail.updateMessage).toHaveBeenCalledWith({
        accountId: 'account-1',
        messageId: 'quick',
        starred: true,
      }),
    );
    await user.click(within(row).getByRole('button', { name: 'Mark read' }));
    await waitFor(() =>
      expect(mail.updateMessage).toHaveBeenCalledWith({
        accountId: 'account-1',
        messageId: 'quick',
        read: true,
      }),
    );
    expect(mail.getMessage).not.toHaveBeenCalled();
    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(mail.deleteMessage).toHaveBeenCalledWith(
        'account-1',
        'quick',
        false,
      ),
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('deletes a row on the current page without leaving the page or closing another open conversation', async () => {
    const open = { ...createUnreadMessage('open-mail'), read: true };
    const other = { ...createUnreadMessage('other-mail'), read: true };
    mail.listConversations
      .mockResolvedValueOnce(
        rowsPage({
          items: [createUnreadMessage('first-page')],
          nextCursor: 'page-2',
        }),
      )
      .mockResolvedValue(rowsPage({ items: [open, other] }));
    mail.getMessage.mockResolvedValue(open);
    await renderPage(<MailWorkspacePage />);
    await screen.findByRole('button', { name: /first-page/ });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await user.click(await screen.findByRole('button', { name: /open-mail/ }));
    await screen.findByText('Body open-mail');
    mail.listConversations.mockResolvedValue(rowsPage({ items: [open] }));
    const row = screen
      .getByRole('button', { name: /other-mail/ })
      .closest<HTMLElement>('[data-slot="mail-message-row"]')!;
    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /other-mail/ }),
      ).not.toBeInTheDocument(),
    );
    // The page itself is read again, beside a one-row first page for the new total.
    expect(mail.listConversations.mock.calls.slice(-2)).toEqual([
      [expect.objectContaining({ pageToken: 'page-2' })],
      [expect.not.objectContaining({ pageToken: expect.anything() })],
    ]);
    expect(screen.getByText('Page 2')).toBeVisible();
    expect(screen.getByText('Body open-mail')).toBeInTheDocument();
  });

  it('keeps the page and the conversation opened, even still loading, while a delete of the previously open one was pending', async () => {
    const first = { ...createUnreadMessage('first-open'), read: true };
    const second = { ...createUnreadMessage('second-open'), read: true };
    mail.listConversations
      .mockResolvedValueOnce(
        rowsPage({
          items: [createUnreadMessage('first-page')],
          nextCursor: 'page-2',
        }),
      )
      .mockResolvedValue(rowsPage({ items: [first, second] }));
    let finishSecond!: () => void;
    const secondLoaded = new Promise<void>((resolve) => {
      finishSecond = resolve;
    });
    mail.getMessage.mockImplementation(async (_accountId, id) => {
      if (id === first.id) return first;
      await secondLoaded;
      return second;
    });
    let finishDelete!: () => void;
    mail.deleteMessage.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishDelete = resolve;
        }),
    );
    await renderPage(<MailWorkspacePage />);
    await screen.findByRole('button', { name: /first-page/ });
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await user.click(await screen.findByRole('button', { name: /first-open/ }));
    await screen.findByText('Body first-open');
    const row = screen
      .getByRole('button', { name: /first-open/ })
      .closest<HTMLElement>('[data-slot="mail-message-row"]')!;
    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(mail.deleteMessage).toHaveBeenCalled());

    // Another conversation is opened, and is still loading, when the delete answers.
    await user.click(screen.getByRole('button', { name: /second-open/ }));
    mail.listConversations.mockResolvedValue(rowsPage({ items: [second] }));
    await act(async () => finishDelete());
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /first-open/ }),
      ).not.toBeInTheDocument(),
    );
    await act(async () => finishSecond());
    expect(await screen.findByText('Body second-open')).toBeInTheDocument();
    expect(screen.getByText('Page 2')).toBeVisible();
    // The page itself is read again, beside a one-row first page for the new total.
    expect(mail.listConversations.mock.calls.slice(-2)).toEqual([
      [expect.objectContaining({ pageToken: 'page-2' })],
      [expect.not.objectContaining({ pageToken: expect.anything() })],
    ]);
  });

  it('filters by participant from the Filter popover, shows it as a removable chip and clears the search', async () => {
    await renderPage(<MailWorkspacePage />);
    const search = await screen.findByRole('textbox', { name: 'Search mail' });
    await user.type(search, 'renewal');
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await user.type(
      await screen.findByLabelText('Participant'),
      'alice@example.com',
    );
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.objectContaining({ participant: 'alice@example.com' }),
      ),
    );
    await user.keyboard('{Escape}');
    await user.click(
      screen.getByRole('button', {
        name: 'Remove participant filter alice@example.com',
      }),
    );
    await waitFor(() =>
      expect(mail.listConversations).toHaveBeenLastCalledWith(
        expect.not.objectContaining({ participant: expect.anything() }),
      ),
    );
  });

  it('counts unread inbox mail, drafts and unread mail beside their views', async () => {
    mail.countMessages.mockImplementation(
      async (query: { folderId?: string; unread?: boolean }) => {
        if (query.folderId === MAIL_VIRTUAL_FOLDER_IDS.inbox) return 3;
        if (query.folderId === MAIL_VIRTUAL_FOLDER_IDS.drafts) return 2;
        return query.unread ? 1200 : 0;
      },
    );
    await renderPage(<MailWorkspacePage />);
    const navigation = await screen.findAllByRole('navigation', {
      name: 'Folders',
    });
    await waitFor(() =>
      expect(
        within(navigation[0]).getByRole('button', { name: /Inbox/ }),
      ).toHaveTextContent('Inbox3'),
    );
    expect(
      screen.getAllByRole('button', { name: /Unread/ })[0],
    ).toHaveTextContent('999+');
  });

  describe('Team mailboxes', () => {
    const member = (
      id: string,
      overrides: Partial<MailMessage> = {},
    ): MailMessage =>
      ({
        ...createUnreadMessage(id),
        ...overrides,
      }) as MailMessage;

    beforeEach(() => {
      mail.listManagementAccounts.mockResolvedValue([
        {
          id: 'account-1',
          userId: 'user-1',
          ownerName: 'Ada',
          address: 'user@example.com',
          provider: { type: 'gmail', name: 'google' },
          status: 'active',
        },
      ]);
      mail.listManagedMessages.mockResolvedValue({
        items: [member('one'), member('two')],
        total: 2,
      });
    });

    it('tells no synchronized mail from filters without a match, and clears them from the message', async () => {
      const user = userEvent.setup();
      mail.listManagedMessages.mockResolvedValue({ items: [], total: 0 });
      await renderPage(<MailTeamPage />);
      expect(await screen.findByText('No data yet')).toBeInTheDocument();
      await user.click(screen.getByRole('checkbox', { name: 'Starred only' }));
      expect(
        await screen.findByText('No matching results'),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Reset filters' }),
      ).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Clear filters' }));
      expect(await screen.findByText('No data yet')).toBeInTheDocument();
      expect(
        screen.getByRole('checkbox', { name: 'Starred only' }),
      ).not.toBeChecked();
    });

    it('filters by read status, folder and star, validates the participant and resets', async () => {
      await renderPage(<MailTeamPage />);
      await screen.findAllByRole('button', { name: 'one' });
      await setFormValue(
        screen.getByRole('combobox', { name: 'Read status' }),
        'Unread',
      );
      await setFormValue(
        screen.getByRole('combobox', { name: 'Folder' }),
        'Sent',
      );
      await user.click(screen.getByRole('checkbox', { name: 'Starred only' }));
      await waitFor(() =>
        expect(mail.listManagedMessages).toHaveBeenLastCalledWith(
          expect.objectContaining({
            unread: true,
            starred: true,
            folderId: MAIL_VIRTUAL_FOLDER_IDS.sent,
          }),
        ),
      );
      const calls = mail.listManagedMessages.mock.calls.length;
      vi.useFakeTimers();
      fireEvent.change(
        screen.getByRole('textbox', { name: 'Address or @domain' }),
        {
          target: { value: 'alice' },
        },
      );
      expect(
        screen.getByText(
          'Enter a full email address or @domain. The list is not filtered until it is valid.',
        ),
      ).toBeInTheDocument();
      await act(async () => vi.advanceTimersByTimeAsync(350));
      expect(mail.listManagedMessages).toHaveBeenCalledTimes(calls);
      // The subject search still applies while the participant waits to be corrected.
      fireEvent.change(
        screen.getByRole('textbox', { name: 'Subject keyword' }),
        {
          target: { value: 'renewal' },
        },
      );
      await act(async () => vi.advanceTimersByTimeAsync(300));
      vi.useRealTimers();
      await waitFor(() =>
        expect(mail.listManagedMessages).toHaveBeenLastCalledWith(
          expect.objectContaining({ q: 'renewal' }),
        ),
      );
      expect(mail.listManagedMessages.mock.lastCall![0]).not.toHaveProperty(
        'participant',
      );
      // A list that fails to load shows no rows from before.
      mail.listManagedMessages.mockRejectedValueOnce(
        new Error('Team mail down'),
      );
      await user.click(screen.getByRole('checkbox', { name: 'Starred only' }));
      expect(await screen.findByText('Team mail down')).toBeInTheDocument();
      expect(screen.queryAllByRole('button', { name: 'one' })).toEqual([]);

      await user.click(screen.getByRole('button', { name: 'Reset filters' }));
      await waitFor(() =>
        expect(mail.listManagedMessages).toHaveBeenLastCalledWith({
          page: 1,
          pageSize: 20,
        }),
      );
      expect(
        screen.queryByRole('button', { name: 'Reset filters' }),
      ).not.toBeInTheDocument();
    });

    it('offers the filters in a sheet behind a Filter button that counts those in use', async () => {
      await renderPage(<MailTeamPage />);
      await screen.findAllByRole('button', { name: 'one' });
      await user.click(screen.getByRole('button', { name: 'Filter' }));
      let sheet = await screen.findByRole('dialog', { name: 'Filter' });
      await user.click(
        within(sheet).getByRole('checkbox', { name: 'Starred only' }),
      );
      await setFormValue(
        within(sheet).getByRole('combobox', { name: 'Read status' }),
        'Unread',
      );
      await waitFor(() =>
        expect(mail.listManagedMessages).toHaveBeenLastCalledWith(
          expect.objectContaining({ starred: true, unread: true }),
        ),
      );
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );

      await user.click(screen.getByRole('button', { name: 'Filter · 2' }));
      sheet = await screen.findByRole('dialog', { name: 'Filter' });
      await user.click(
        within(sheet).getByRole('button', { name: 'Reset filters' }),
      );
      await waitFor(() =>
        expect(mail.listManagedMessages).toHaveBeenLastCalledWith({
          page: 1,
          pageSize: 20,
        }),
      );
      await user.keyboard('{Escape}');
      expect(
        await screen.findByRole('button', { name: 'Filter' }),
      ).toBeInTheDocument();
    });

    it('clears the selection when the filters or the page size change', async () => {
      mail.listManagedMessages.mockResolvedValue({
        items: [member('one'), member('two')],
        total: 30,
      });
      await renderPage(<MailTeamPage />);
      await user.click(
        (await screen.findAllByRole('checkbox', { name: 'one' }))[0]!,
      );
      expect(
        screen.getByRole('toolbar', { name: 'Actions for selected messages' }),
      ).toHaveTextContent('1 selected');
      await setFormValue(
        screen.getByRole('combobox', { name: 'Read status' }),
        'Read',
      );
      await waitFor(() =>
        expect(
          screen.queryByRole('toolbar', {
            name: 'Actions for selected messages',
          }),
        ).not.toBeInTheDocument(),
      );

      await user.click(
        (await screen.findAllByRole('checkbox', { name: 'two' }))[0]!,
      );
      expect(
        screen.getByRole('toolbar', { name: 'Actions for selected messages' }),
      ).toHaveTextContent('1 selected');
      await setFormValue(
        screen.getByRole('combobox', { name: 'Rows per page' }),
        '50',
      );
      await waitFor(() =>
        expect(
          screen.queryByRole('toolbar', {
            name: 'Actions for selected messages',
          }),
        ).not.toBeInTheDocument(),
      );
    });

    it('confirms marking read and archiving, and applies the reverse actions at once', async () => {
      mail.manageMessages.mockResolvedValue({
        items: [],
        succeeded: 1,
        failed: 0,
      });
      await renderPage(<MailTeamPage />);
      const [checkbox] = await screen.findAllByRole('checkbox', {
        name: 'one',
      });
      await user.click(checkbox!);
      const toolbar = screen.getByRole('toolbar', {
        name: 'Actions for selected messages',
      });
      expect(toolbar).toHaveTextContent('1 selected');
      await user.click(
        within(toolbar).getByRole('button', { name: 'Mark read' }),
      );
      const confirm = await screen.findByRole('alertdialog', {
        name: 'Mark 1 message as read?',
      });
      expect(mail.manageMessages).not.toHaveBeenCalled();
      await user.click(
        within(confirm).getByRole('button', { name: 'Mark read' }),
      );
      await waitFor(() =>
        expect(mail.manageMessages).toHaveBeenCalledWith({
          action: 'markRead',
          items: [{ accountId: 'account-1', messageId: 'one' }],
        }),
      );

      await user.click(
        (await screen.findAllByRole('checkbox', { name: 'two' }))[0]!,
      );
      await user.click(screen.getByRole('button', { name: 'Mark unread' }));
      await waitFor(() =>
        expect(mail.manageMessages).toHaveBeenLastCalledWith({
          action: 'markUnread',
          items: [{ accountId: 'account-1', messageId: 'two' }],
        }),
      );
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('opens a row with its recipients, folder and attachments, and moves to the next message', async () => {
      mail.getManagedMessage.mockImplementation(
        async (_accountId: string, id: string) =>
          member(id, {
            to: [{ name: 'Bob', address: 'bob@example.com' }],
            cc: [{ address: 'carol@example.com' }],
            folderIds: ['INBOX'],
            contentStatus: id === 'two' ? 'deferred' : 'complete',
            html:
              id === 'one'
                ? '<p>Body one</p><img src="cid:logo" alt="Logo">'
                : undefined,
            attachments: [
              {
                id: `${id}-file`,
                messageId: id,
                providerAttachmentId: 'provider-file',
                fileName: 'quote.pdf',
                contentType: 'application/pdf',
                size: 2048,
                inline: false,
              },
              {
                id: `${id}-logo`,
                messageId: id,
                providerAttachmentId: 'provider-logo',
                fileName: 'logo.png',
                contentType: 'image/png',
                size: 64,
                inline: true,
                contentId: 'logo',
              },
              {
                id: `${id}-terms`,
                messageId: id,
                providerAttachmentId: 'provider-terms',
                fileName: 'terms.pdf',
                contentType: 'application/pdf',
                size: 1024,
                inline: true,
              },
            ],
          }),
      );
      mail.listManagedFolders.mockResolvedValue([
        {
          id: 'folder-inbox',
          accountId: 'account-1',
          providerFolderId: 'INBOX',
          type: 'inbox',
          name: 'INBOX',
          kind: 'folder',
        },
      ]);
      mail.downloadManagedAttachment.mockResolvedValue(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('pdf'));
            controller.close();
          },
        }),
      );
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:quote');
      vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
      const clicked: boolean[] = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
        function (this: HTMLAnchorElement) {
          clicked.push(this.isConnected);
        },
      );
      await renderPage(<MailTeamPage />);
      const [row] = await screen.findAllByRole('button', { name: 'one' });
      await user.click(row!);

      const sheet = await screen.findByRole('dialog', { name: 'one' });
      // Another member's inline images load through the management API, and an inline PDF stays downloadable.
      const body = await within(sheet).findByTitle<HTMLIFrameElement>('one');
      expect(body.srcdoc).toContain(
        '/api/mail/management/accounts/account-1/messages/one/attachments/one-logo',
      );
      expect(
        within(sheet).getByRole('button', { name: 'Download terms.pdf' }),
      ).toBeInTheDocument();
      expect(
        within(sheet).queryByRole('button', { name: 'Download logo.png' }),
      ).not.toBeInTheDocument();
      expect(
        within(sheet).getByText('Bob <bob@example.com>'),
      ).toBeInTheDocument();
      expect(within(sheet).getByText('carol@example.com')).toBeInTheDocument();
      expect(await within(sheet).findByText('Inbox')).toBeInTheDocument();
      expect(within(sheet).getByText('1 of 2')).toBeInTheDocument();
      expect(
        within(sheet).getByRole('button', { name: 'Previous message' }),
      ).toBeDisabled();
      await user.click(
        within(sheet).getByRole('button', { name: 'Download quote.pdf' }),
      );
      await waitFor(() =>
        expect(mail.downloadManagedAttachment).toHaveBeenCalledWith(
          'account-1',
          'one',
          'one-file',
        ),
      );
      // Safari needs the anchor in the document and the file's address after the click returns.
      await waitFor(() => expect(clicked).toEqual([true]));
      expect(URL.revokeObjectURL).not.toHaveBeenCalled();

      await user.click(
        within(sheet).getByRole('button', { name: 'Next message' }),
      );
      const next = await screen.findByRole('dialog', { name: 'two' });
      expect(
        await within(next).findByText(
          'The body has not finished downloading. It can be read after the member’s next synchronization.',
        ),
      ).toBeInTheDocument();
      expect(
        within(next).queryByRole('button', { name: 'Load message body' }),
      ).not.toBeInTheDocument();
      expect(
        within(next).getByRole('button', { name: 'Next message' }),
      ).toBeDisabled();
    });
  });
});

function createUnreadMessage(id: string) {
  return {
    id,
    accountId: 'account-1',
    providerMessageId: `provider-${id}`,
    subject: id,
    text: `Body ${id}`,
    from: { address: 'sender@example.com' },
    to: [],
    cc: [],
    bcc: [],
    folderIds: [],
    labelIds: [],
    attachments: [],
    read: false,
    starred: false,
    draft: false,
    hasAttachments: false,
  };
}

/** A page definition of the plugin's routes by name, for rendering its component on its own. */
function routeDefinition(name: string): AppClientRoutePageDefinition {
  const visit = (
    routes: readonly AppClientRouteDefinition[],
  ): AppClientRoutePageDefinition | undefined => {
    for (const route of routes) {
      if (route.name === name && route.componentLoader) return route;
      const child = route.children && visit(route.children);
      if (child) return child;
    }
    return undefined;
  };
  const route = mailRoutes()
    .map((contribution) => visit(contribution.routes))
    .find(Boolean);
  if (!route) throw new Error(`No Mail page named ${name}.`);
  return route;
}

async function renderPage(
  ui: ReactElement,
  route?: string,
): Promise<RenderedApp> {
  return renderWithApp(ui, {
    route,
    namespace: MAIL_PLUGIN_NS,
    namespaces: { [MAIL_PLUGIN_NS]: locales },
    services: (app) => {
      app.container.singleton(toasterToken, () => ({
        show: (options) => {
          toasts(options);
          return 'toast';
        },
        close: () => undefined,
      }));
      vi.spyOn(
        app.container.resolve(realtimeClientToken),
        'watch',
      ).mockImplementation((topic, options) =>
        realtime.watch(topic, options as RealtimeWatchOptions<unknown>),
      );
    },
  });
}

vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({ can: true }),
}));

const ACCOUNT_MARK_MESSAGE = {
  id: 'message-plan',
  accountId: 'account-1',
  providerMessageId: 'provider-plan',
  folderIds: ['INBOX'],
  labelIds: [],
  from: { address: 'ada@example.com', name: 'Ada' },
  to: [{ address: 'user@example.com' }],
  cc: [],
  subject: 'Quarterly plan',
  snippet: 'The plan',
  receivedAt: '2026-09-06T00:00:00.000Z',
  read: true,
  starred: false,
  draft: false,
  hasAttachments: false,
};

const DEMO_TEMPLATE = {
  id: 'template-demo',
  name: 'Demo reply',
  subject: 'Demo for {{customer.name}}',
  text: 'We booked your demo',
  html: '<p>We booked your demo</p>',
};

const DEFAULT_SIGNATURE = {
  id: 'signature-default',
  accountId: 'account-1',
  name: 'Default',
  text: 'Regards, Sales',
  html: '<p>Regards, Sales</p>',
  isDefault: true,
  createdAt: '2026-09-08T00:00:00.000Z',
  updatedAt: '2026-09-08T00:00:00.000Z',
};
