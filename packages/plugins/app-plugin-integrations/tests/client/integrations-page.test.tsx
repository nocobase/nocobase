import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { type ReactElement, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ClientApplication } from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import connections, {
  INTEGRATIONS_NS,
  IntegrationActionLink,
  IntegrationSecretInput,
  integrationsPageToken,
  integrationTabsToken,
  type IntegrationActionProps,
  type IntegrationFormActions,
  type IntegrationFormProps,
  type ConnectionView,
} from '../../client/index.js';
import IntegrationsPage from '../../client/pages/integrations-page.js';
import {
  IntegrationConnectPage,
  IntegrationDetailPage,
} from '../../client/pages/integration-page.js';

// The authorization plugin's client answers from the session's permission snapshot; here the test decides.
const grants = vi.hoisted(() => ({ manage: false }));
// How many runs the connection has; more than the two below makes the answer that many test runs, up to the limit asked.
let runCount = 2;
// Whether the connection's webhook inbox has had a delivery.
let received = true;
// What the integration declares its connections can be switched on for; none unless a test says.
let declared: { id: string; default: boolean }[] = [];
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: grants.manage,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

const saved: ConnectionView = {
  id: 'c1',
  integration: 'fake',
  name: 'Community bot',
  enabled: true,
  settings: { team: 'support' },
  identity: { name: 'Helper', teamName: 'Support team' },
  state: 'error',
  lastError: 'Token revoked',
  checkedAt: '2026-12-01T00:00:00.000Z',
  failures: 2,
  pausedUntil: null,
  capabilities: [],
  capabilityChecks: null,
  secretsSet: ['token'],
  integrationRegistered: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};
// The connection the server answers; a test may change it.
let connection: ConnectionView = saved;

afterEach(() => {
  declared = [];
  connection = saved;
});

// Drawn with the page's own pieces (`ui`), as a plugin that does not import this one draws its form.
function FakeForm(props: IntegrationFormProps): ReactElement {
  return (
    <props.ui.SecretInput
      field='token'
      label='Bot token'
      secrets={props.secrets}
      secretsSet={props.secretsSet}
      onSecretsChange={props.onSecretsChange}
      disabled={props.disabled}
      required
    />
  );
}

// Every connection is a card in one list, at every width.
const cards = async () => within(await screen.findByRole('list'));
// The page that covers the list: a connection's own page, or an integration's connect page.
const childPage = async () => within(await screen.findByTestId('child'));
/** Opens one of a connection page's tabs, and answers its panel. */
const openTab = async (
  page: Awaited<ReturnType<typeof childPage>>,
  name: string,
) => {
  // A tab with failures counts them after its name.
  const named = new RegExp(`^${name}`, 'u');
  fireEvent.click(await page.findByRole('tab', { name: named }));
  return page.findByRole('tabpanel', { name: named });
};

/** The address's query, where a page keeps its open tab. */
function Search(): ReactElement {
  return <output aria-label='Search'>{useLocation().search}</output>;
}

// The list with its two pages below it, as the plugin routes them.
const pages = (
  <Routes>
    <Route
      path='/integrations'
      element={
        <>
          <IntegrationsPage />
          <Search />
        </>
      }
    >
      <Route
        path='connect/:integration'
        element={
          <div data-testid='child'>
            <IntegrationConnectPage />
          </div>
        }
      />
      <Route
        path=':integration'
        element={
          <div data-testid='child'>
            <IntegrationDetailPage />
          </div>
        }
      />
    </Route>
  </Routes>
);

// What the integration's form says it is for, as a connections platform's form names what it can be switched on for.
const PURPOSES = ['messaging', 'pullRequests', 'code', 'reports'];

async function renderPage(
  manage: boolean,
  calls: ApiCall[],
  runs?: boolean,
  webhook = false,
  purposes: readonly string[] = PURPOSES,
  route = '/integrations',
  actions?: IntegrationFormActions,
) {
  grants.manage = manage;
  return renderWithApp(pages, {
    route,
    namespace: INTEGRATIONS_NS,
    plugins: [
      connections({
        forms: [
          {
            id: 'fake',
            title: { key: 'card.entries', ns: INTEGRATIONS_NS },
            Form: FakeForm,
            purposes,
            ...(runs === undefined ? {} : { runs }),
            ...(actions ? { actions } : {}),
          },
        ],
      }),
    ],
    fetch: answerApi((call) => {
      calls.push(call);
      if (call.method === 'GET' && call.path === 'integrations/connections')
        return { data: [connection], meta: { total: 1 } };
      if (call.method === 'GET' && call.path === 'integrations/connections/c1')
        return { data: connection };
      if (call.method === 'GET' && call.path === 'integrations')
        return {
          data: [
            {
              id: 'fake',
              secretFields: ['token'],
              family: null,
              capabilities: declared,
              webhook,
              longLived: false,
              testable: true,
              context: null,
              config: null,
            },
          ],
          meta: { total: 1 },
        };
      if (call.method === 'GET' && call.path === 'integrations/catalog')
        return {
          data: [],
          meta: {
            total: 0,
            deployed: false,
            publicOrigin: null,
            publicBasePath: '',
          },
        };
      if (
        call.method === 'GET' &&
        call.path === 'integrations/connections/c1/webhook'
      )
        return {
          data: {
            supported: true,
            path: '/main/api/integrations/connections/c1/webhook',
            lastReceivedAt: null,
            pending: received ? 2 : 0,
            failed: received ? 1 : 0,
            lastError: received ? 'Handler gave up' : null,
          },
        };
      if (
        call.method === 'POST' &&
        call.path === 'integrations/connections/c1/test'
      )
        return {
          data: { state: 'succeeded', runId: 'r1', error: null, connection },
        };
      if (
        call.method === 'PATCH' &&
        call.path === 'integrations/connections/c1'
      ) {
        // What the switch saves is what the page reads next.
        if (typeof call.json?.enabled === 'boolean')
          connection = { ...connection, enabled: call.json.enabled };
        return { data: connection };
      }
      if (
        call.method === 'DELETE' &&
        call.path === 'integrations/connections/c1'
      )
        return { data: null };
      if (
        call.method === 'GET' &&
        call.path === 'integrations/connections/c1/runs' &&
        runCount > 2
      ) {
        const page = Number(call.query?.page ?? 1);
        const pageSize = Number(call.query?.pageSize ?? 20);
        const start = (page - 1) * pageSize;
        const data = Array.from(
          { length: Math.max(Math.min(runCount - start, pageSize), 0) },
          (_, index) => ({
            id: `r${start + index}`,
            kind: 'test',
            state: 'succeeded',
            startedAt: '2026-12-01T00:00:00.000Z',
            finishedAt: '2026-12-01T00:00:01.000Z',
            error: null,
            counts: null,
          }),
        );
        return { data, meta: { page, pageSize, total: runCount } };
      }
      if (
        call.method === 'GET' &&
        call.path === 'integrations/connections/c1/runs'
      )
        return {
          data: [
            {
              id: 'r2',
              kind: 'pull',
              state: 'failed',
              startedAt: '2026-12-01T01:00:00.000Z',
              finishedAt: '2026-12-01T01:00:01.000Z',
              error: 'Token revoked by the integration',
              counts: null,
            },
            {
              id: 'r1',
              kind: 'messages',
              state: 'succeeded',
              startedAt: '2026-12-01T00:00:00.000Z',
              finishedAt: '2026-12-01T00:00:01.000Z',
              error: null,
              counts: { received: 3 },
            },
            {
              id: 'r0',
              kind: 'sync',
              state: 'succeeded',
              startedAt: '2026-11-30T00:00:00.000Z',
              finishedAt: '2026-11-30T00:00:01.000Z',
              error: null,
              counts: { read: 4, lost: 0, templates: 2 },
            },
          ],
          meta: { page: 1, pageSize: 20, total: 3 },
        };
      return new Response(null, { status: 404 });
    }),
  });
}

describe('Connections settings page', () => {
  it('switches capabilities with the form, shows what the last test found and tags the card with what is on', async () => {
    declared = [
      { id: 'pullRequests', default: true },
      { id: 'code', default: true },
    ];
    connection = {
      ...saved,
      capabilities: ['code'],
      capabilityChecks: { code: { state: 'missing', missing: ['Contents'] } },
    };
    const calls: ApiCall[] = [];
    const view = await renderPage(true, calls);
    const list = await cards();
    // The card is tagged with what is switched on, marked where a permission is missing.
    expect(await list.findByText('Code')).toBeInTheDocument();
    expect(list.queryByText('Pull requests')).toBeNull();
    expect(list.queryByText('Chat')).toBeNull();
    expect(list.getByText('Lacks permissions')).toBeInTheDocument();
    fireEvent.click(list.getByRole('button', { name: 'Manage Connections' }));
    const page = await childPage();
    const code = await page.findByRole('switch', { name: 'Code' });
    expect(code).toBeChecked();
    expect(page.getByText('Missing permissions: Contents')).toBeInTheDocument();
    const pulls = page.getByRole('switch', { name: 'Pull requests' });
    expect(pulls).not.toBeChecked();
    fireEvent.click(pulls);
    // A switched capability is an unsaved change: a test checks what is saved.
    expect(
      page.getByRole('button', { name: 'Test connection' }),
    ).toBeDisabled();
    await act(async () => {
      fireEvent.click(page.getByRole('button', { name: 'Save connection' }));
    });
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toMatchObject(
        { capabilities: ['pullRequests', 'code'] },
      ),
    );
    // The test that follows a save found a permission missing, and says so.
    await waitFor(() =>
      expect(view.toasts().map((toast) => toast.title)).toContain(
        'Saved and connected, but some capabilities lack permissions.',
      ),
    );
  });

  it('lists connections with their state and last error, and tests one from its page', async () => {
    const calls: ApiCall[] = [];
    const view = await renderPage(true, calls);
    const list = await cards();
    expect(await list.findByText('Helper · Support team')).toBeInTheDocument();
    expect(list.getByText('Error')).toBeInTheDocument();
    expect(list.getByText('Token revoked')).toBeInTheDocument();
    expect(list.getByText('Failed 2 times in a row')).toBeInTheDocument();
    // What the integration's connection is for: a purpose this plugin names, and one shown as the integration wrote it.
    expect(list.getByText('Chat')).toBeInTheDocument();
    expect(list.getByText('Pull requests')).toBeInTheDocument();
    expect(list.getByText('Code')).toBeInTheDocument();
    expect(list.getByText('reports')).toBeInTheDocument();
    // The card has one way in: Manage opens the connection's page, where it is tested.
    expect(list.queryByRole('button', { name: 'Test' })).toBeNull();
    fireEvent.click(list.getByRole('button', { name: 'Manage Connections' }));
    const page = await childPage();
    fireEvent.click(
      await page.findByRole('button', { name: 'Test connection' }),
    );
    await waitFor(() =>
      expect(view.toasts().map((toast) => toast.title)).toContain(
        'The connection works.',
      ),
    );
    expect(
      calls.some((call) => call.path === 'integrations/connections/c1/test'),
    ).toBe(true);
  });

  it('edits on its page through the integration form and sends only typed secrets', async () => {
    const calls: ApiCall[] = [];
    await renderPage(true, calls);
    // Manage opens the connection's page, where it is edited.
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    // The page is the form itself, with Test connection in its header.
    expect(
      await page.findByRole('button', { name: 'Test connection' }),
    ).toBeInTheDocument();
    expect(
      await page.findByPlaceholderText('Saved. Leave empty to keep it.'),
    ).toBeInTheDocument();
    const token = screen.getByLabelText(/Bot token/u);
    // A saved required secret is replaced, never cleared.
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    expect(token).toHaveValue('');
    expect(page.getByRole('button', { name: 'Test connection' })).toBeEnabled();
    fireEvent.change(token, { target: { value: 'new-token' } });
    // A test checks what is saved, so it waits for the change to be saved.
    expect(
      page.getByRole('button', { name: 'Test connection' }),
    ).toBeDisabled();
    expect(
      page.getByText('Unsaved changes. Save to test them.'),
    ).toBeInTheDocument();
    // A saved form says so, so a host's leave guard does not take it for unsaved input.
    const saved = vi.fn();
    // And says when the save starts and ends, so the navigation a save makes is not taken for leaving unsaved input.
    const phases: string[] = [];
    const submit = (event: Event) =>
      phases.push((event as CustomEvent<{ phase: string }>).detail.phase);
    document.addEventListener('nocobase:form-saved', saved);
    document.addEventListener('nocobase:form-submit', submit);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save connection' }));
    });
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    // From the form holding the fields, which a leave guard then takes as saved until the next change.
    expect((saved.mock.calls[0]![0] as Event).target).toBe(
      token.closest('form'),
    );
    await waitFor(() => expect(phases).toEqual(['start', 'end']));
    document.removeEventListener('nocobase:form-saved', saved);
    document.removeEventListener('nocobase:form-submit', submit);
    await waitFor(() =>
      expect(
        page.getByRole('button', { name: 'Test connection' }),
      ).toBeEnabled(),
    );
    expect(page.queryByText('Unsaved changes. Save to test them.')).toBeNull();
    await waitFor(() =>
      // Whether it is enabled is the switch's to save, not the form's.
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        settings: { team: 'support' },
        secrets: { token: 'new-token' },
      }),
    );
    // Saving checks the connection at once, so it does not stay "not checked".
    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.method === 'POST' &&
            call.path === 'integrations/connections/c1/test',
        ),
      ).toBe(true),
    );
  });

  it('saves the Enabled switch on its own as soon as it is switched, leaving what is typed unsaved and unsent', async () => {
    const calls: ApiCall[] = [];
    const view = await renderPage(true, calls);
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    const enabled = await page.findByRole('switch', { name: 'Enabled' });
    // Not part of the form, so neither the form nor a host's leave guard takes switching it for unsaved input.
    expect(enabled.closest('form')).toBeNull();
    const patches = () =>
      calls.filter((call) => call.method === 'PATCH').map((call) => call.json);

    fireEvent.click(enabled);
    await waitFor(() => expect(patches()).toEqual([{ enabled: false }]));
    await waitFor(() =>
      expect(view.toasts().map((toast) => toast.title)).toContain('Disabled.'),
    );
    await waitFor(() => expect(enabled).not.toBeChecked());
    expect(page.queryByText('Unsaved changes. Save to test them.')).toBeNull();

    // With a secret typed and not saved, switching sends the switch alone and keeps what is typed.
    const token = page.getByLabelText(/Bot token/u);
    fireEvent.change(token, { target: { value: 'typed-token' } });
    fireEvent.click(enabled);
    await waitFor(() =>
      expect(patches()).toEqual([{ enabled: false }, { enabled: true }]),
    );
    // Enabled again, it is checked at once, as a save that enables it is.
    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.method === 'POST' &&
            call.path === 'integrations/connections/c1/test',
        ),
      ).toBe(true),
    );
    await waitFor(() => expect(enabled).toBeChecked());
    expect(token).toHaveValue('typed-token');
    expect(
      page.getByText('Unsaved changes. Save to test them.'),
    ).toBeInTheDocument();
  });

  it.each([
    {
      actions: undefined,
      save: 'Save connection',
      remove: 'Disconnect',
    },
    {
      actions: {
        save: { label: { key: 'actions.retry', ns: INTEGRATIONS_NS } },
        remove: { label: { key: 'actions.howToEnable', ns: INTEGRATIONS_NS } },
      },
      save: 'Retry',
      remove: 'How to enable',
    },
    {
      actions: { remove: false as const },
      save: 'Save connection',
      remove: null,
    },
  ])(
    'names a connection’s Save and Delete as its form says: $save and $remove',
    async ({ actions, save, remove }) => {
      await renderPage(
        true,
        [],
        undefined,
        false,
        PURPOSES,
        '/integrations/fake',
        actions,
      );
      const page = await childPage();
      expect(await page.findByRole('button', { name: save })).toHaveAttribute(
        'type',
        'submit',
      );
      if (remove) {
        fireEvent.click(page.getByRole('button', { name: remove }));
        // The question is a connection's, its confirming button named as the button that asked it.
        const confirm = await screen.findByRole('dialog', {
          name: /^Disconnect /u,
        });
        expect(
          within(confirm).getByRole('button', { name: remove }),
        ).toBeInTheDocument();
      } else
        expect(page.queryByRole('button', { name: 'Disconnect' })).toBeNull();
    },
  );

  it('hands a form’s own Save and Delete the page’s state and its save and delete', async () => {
    const calls: ApiCall[] = [];
    const seen: IntegrationActionProps[] = [];
    await renderPage(
      true,
      calls,
      undefined,
      false,
      PURPOSES,
      '/integrations/fake',
      {
        save: {
          Component: (props) => {
            seen.push(props);
            return (
              <button type='button' onClick={props.save ?? undefined}>
                Keep it
              </button>
            );
          },
        },
        remove: {
          Component: (props) => (
            <button type='button' onClick={props.remove ?? undefined}>
              Drop it
            </button>
          ),
        },
      },
    );
    const page = await childPage();
    await page.findByRole('button', { name: 'Keep it' });
    expect(page.queryByRole('button', { name: 'Save connection' })).toBeNull();
    expect(seen.at(-1)).toMatchObject({
      mode: 'edit',
      integration: 'fake',
      connection: expect.objectContaining({ id: 'c1' }),
      entry: null,
      name: 'Community bot',
      saved: true,
      enabled: true,
      editable: true,
      unsaved: false,
      busy: false,
    });
    fireEvent.change(page.getByLabelText(/Bot token/u), {
      target: { value: 'typed' },
    });
    expect(seen.at(-1)).toMatchObject({ unsaved: true });
    // Its save is the page's: the form's checks, then what is typed.
    await act(async () => {
      fireEvent.click(page.getByRole('button', { name: 'Keep it' }));
    });
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        settings: { team: 'support' },
        secrets: { token: 'typed' },
      }),
    );
    // Its delete asks the page's question first.
    fireEvent.click(page.getByRole('button', { name: 'Drop it' }));
    expect(
      await screen.findByRole('dialog', { name: /^Disconnect / }),
    ).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);
  });

  it('shows a reader View, and a page with no test, form or disconnect', async () => {
    await renderPage(false, []);
    const list = await cards();
    expect(await list.findByText('Helper · Support team')).toBeInTheDocument();
    expect(
      list.queryByRole('button', { name: 'Manage Connections' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add connection' })).toBeNull();
    fireEvent.click(list.getByRole('button', { name: 'View Connections' }));
    const page = await childPage();
    expect(page.queryByRole('button', { name: 'Test connection' })).toBeNull();
    expect(page.queryByRole('button', { name: 'Disconnect' })).toBeNull();
    expect(page.queryByRole('button', { name: 'Save connection' })).toBeNull();
  });

  it("opens a connection's page with its runs, an integration kind as named", async () => {
    await renderPage(true, []);
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    // The page is titled by the integration alone; the account is in the connection's status line.
    expect(
      await page.findByRole('heading', { level: 1, name: 'Connections' }),
    ).toBeInTheDocument();
    expect(
      page.getByText('Account: Helper · Support team'),
    ).toBeInTheDocument();
    // What it is for is the page's tab, even alone; the form and the runs are tabs a level down inside it, not a second
    // bar alike, the form's open first. The runs' tab counts the connection's consecutive failures.
    const [kinds, own] = page.getAllByRole('tablist');
    expect(
      within(kinds!)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['Chat · Pull requests · Code · reports']);
    expect(
      within(own!)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['Connection', 'Runs2']);
    expect(own).not.toHaveAttribute('data-variant', 'line');
    expect(
      page.getByRole('tabpanel', {
        name: 'Chat · Pull requests · Code · reports',
      }),
    ).toContainElement(own!);
    expect(
      page.getByRole('tab', { name: 'Runs, 2 failed' }),
    ).toBeInTheDocument();
    expect(page.getByRole('tab', { name: 'Connection' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    // An integration that declares no capabilities shows what it is for as fixed ones, each switch on and locked.
    const fixed = page.getByRole('region', { name: 'Capabilities' });
    expect(
      within(fixed)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Chat', 'Pull requests', 'Code', 'reports']);
    for (const toggle of within(fixed).getAllByRole('switch')) {
      expect(toggle).toBeChecked();
      expect(toggle).toHaveAttribute('aria-disabled', 'true');
    }
    const runs = await openTab(page, 'Runs');
    // The address names the open one as its section, the page's tab being the first.
    expect(screen.getByRole('status', { name: 'Search' })).toHaveTextContent(
      /^\?section=runs$/u,
    );
    expect(await within(runs).findByText('Pull')).toBeInTheDocument();
    expect(
      page.getByText('Token revoked by the integration'),
    ).toBeInTheDocument();
    expect(page.getByText('messages')).toBeInTheDocument();
    expect(page.getByText('received: 3')).toBeInTheDocument();
    // Counts the plugin knows are named; a lost count of zero says nothing and is left out.
    expect(page.getByText('Links read: 4, Templates: 2')).toBeInTheDocument();
  });

  it.each([
    { purposes: PURPOSES, param: 'section', bars: 2 },
    { purposes: [], param: 'tab', bars: 1 },
  ])(
    "opens a connection's own tab from the address's $param, and leaves the first out of it",
    async ({ purposes, param, bars }) => {
      await renderPage(
        true,
        [],
        undefined,
        false,
        purposes,
        `/integrations/fake?${param}=runs`,
      );
      const page = await childPage();
      expect(
        await page.findByRole('tab', {
          name: 'Runs, 2 failed',
          selected: true,
        }),
      ).toBeInTheDocument();
      // Without a purpose the connection's own tabs are the page's.
      expect(page.getAllByRole('tablist')).toHaveLength(bars);
      fireEvent.click(page.getByRole('tab', { name: 'Connection' }));
      await waitFor(() =>
        expect(
          screen.getByRole('status', { name: 'Search' }),
        ).toBeEmptyDOMElement(),
      );
    },
  );

  it("shows a webhook's address on the form and what its inbox holds with the runs", async () => {
    await renderPage(true, [], undefined, true);
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    expect(
      await page.findByText(
        /\/main\/api\/integrations\/connections\/c1\/webhook$/u,
      ),
    ).toBeInTheDocument();
    await openTab(page, 'Runs');
    const receipts = within(
      await page.findByRole('region', { name: 'Webhook' }),
    );
    expect(receipts.getByText('2')).toBeInTheDocument();
    expect(receipts.getByText('Handler gave up')).toBeInTheDocument();
    expect(await page.findByText('Pull')).toBeInTheDocument();
  });

  it('shows no webhook summary with the runs before a delivery has arrived', async () => {
    received = false;
    try {
      const calls: ApiCall[] = [];
      await renderPage(true, calls, undefined, true);
      fireEvent.click(
        await (
          await cards()
        ).findByRole('button', { name: 'Manage Connections' }),
      );
      const page = await childPage();
      expect(await page.findByText('Pull')).toBeInTheDocument();
      expect(page.queryByRole('region', { name: 'Webhook' })).toBeNull();
    } finally {
      received = true;
    }
  });

  it("titles the connection's card, and shows a plugin's card only while its capability is switched on", async () => {
    declared = [
      { id: 'messaging', default: true },
      { id: 'code', default: true },
    ];
    connection = { ...saved, capabilities: ['code'] };
    const view = await renderPage(true, []);
    const sections = view.app.container.resolve(integrationTabsToken);
    sections.register({
      id: 'test.chats',
      title: { key: 'card.entries', ns: INTEGRATIONS_NS },
      purposes: ['messaging'],
      Component: () => <p>chats section</p>,
    });
    sections.register({
      id: 'test.code',
      title: { key: 'card.entries', ns: INTEGRATIONS_NS },
      purposes: ['code'],
      Component: () => <p>code section</p>,
    });
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    // Chat is off, so its tab is left out; code is on, between the connection and its runs.
    await waitFor(() =>
      expect(
        within(page.getAllByRole('tablist')[1]!)
          .getAllByRole('tab')
          .map((tab) => tab.textContent),
      ).toEqual(['Connection', 'Connections', 'Runs2']),
    );
    expect(await page.findByText('code section')).toBeInTheDocument();
    expect(page.queryByText('chats section')).toBeNull();
  });

  it('has no Runs card, and no tab bar, for an integration with nothing scheduled and no purpose', async () => {
    const calls: ApiCall[] = [];
    await renderPage(true, calls, false, false, []);
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    expect(
      await page.findByRole('button', { name: 'Save connection' }),
    ).toBeInTheDocument();
    // The connection alone, for nothing it names: no tabs to choose between, and none to say what it is for.
    expect(page.queryByRole('tab')).toBeNull();
    expect(
      calls.some((call) => call.path === 'integrations/connections/c1/runs'),
    ).toBe(false);
  });

  it('disconnects from its page after confirming, and returns to the list', async () => {
    const calls: ApiCall[] = [];
    await renderPage(true, calls);
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'Manage Connections' }),
    );
    const page = await childPage();
    fireEvent.click(await page.findByRole('button', { name: 'Disconnect' }));
    const confirm = await screen.findByRole('dialog', {
      name: 'Disconnect Connections · Helper · Support team?',
    });
    await act(async () => {
      fireEvent.click(
        within(confirm).getByRole('button', { name: 'Disconnect' }),
      );
    });
    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.method === 'DELETE' &&
            call.path === 'integrations/connections/c1',
        ),
      ).toBe(true),
    );
    await waitFor(() => expect(screen.queryByTestId('child')).toBeNull());
  });

  it('pages through runs, ten to a page', async () => {
    runCount = 25;
    try {
      const calls: ApiCall[] = [];
      await renderPage(true, calls);
      fireEvent.click(
        await (
          await cards()
        ).findByRole('button', { name: 'Manage Connections' }),
      );
      const page = await childPage();
      await openTab(page, 'Runs');
      await waitFor(() =>
        expect(page.getAllByText('Succeeded')).toHaveLength(10),
      );
      expect(page.getByText('25 runs')).toBeInTheDocument();
      expect(page.getByText('Page 1 of 3')).toBeInTheDocument();
      expect(
        page.getByRole('button', { name: 'Previous page' }),
      ).toBeDisabled();
      fireEvent.click(page.getByRole('button', { name: 'Next page' }));
      await waitFor(() =>
        expect(page.getByText('Page 2 of 3')).toBeInTheDocument(),
      );
      fireEvent.click(page.getByRole('button', { name: 'Next page' }));
      await waitFor(() =>
        expect(page.getAllByText('Succeeded')).toHaveLength(5),
      );
      expect(page.getByText('Page 3 of 3')).toBeInTheDocument();
      expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
      expect(
        calls.some(
          (call) =>
            call.path === 'integrations/connections/c1/runs' &&
            call.query?.page === '3' &&
            call.query?.pageSize === '10',
        ),
      ).toBe(true);
    } finally {
      runCount = 2;
    }
  });

  it('calls a connection never checked not checked, not working', async () => {
    grants.manage = true;
    await renderWithApp(<IntegrationsPage />, {
      namespace: INTEGRATIONS_NS,
      plugins: [connections()],
      fetch: answerApi((call) =>
        call.path === 'integrations/connections'
          ? {
              data: [
                {
                  ...connection,
                  state: 'ok',
                  lastError: null,
                  checkedAt: null,
                  failures: 0,
                },
              ],
              meta: { total: 1 },
            }
          : call.path === 'integrations'
            ? {
                data: [
                  {
                    id: 'fake',
                    family: null,
                    secretFields: ['token'],
                    capabilities: [],
                    webhook: false,
                    longLived: false,
                    testable: true,
                    context: null,
                    config: null,
                  },
                ],
                meta: { total: 1 },
              }
            : new Response(null, { status: 404 }),
      ),
    });
    expect(await (await cards()).findByText('Not checked')).toBeInTheDocument();
  });

  it('shows an integration with no connection yet, connects it on its page and opens the new connection', async () => {
    grants.manage = true;
    const calls: ApiCall[] = [];
    let created = false;
    await renderWithApp(pages, {
      route: '/integrations',
      namespace: INTEGRATIONS_NS,
      plugins: [
        connections({
          forms: [
            {
              id: 'fake',
              title: { key: 'card.entries', ns: INTEGRATIONS_NS },
              Form: FakeForm,
              // The integration names what its connections sign in as.
              account: { key: 'detail.connection', ns: INTEGRATIONS_NS },
            },
          ],
        }),
      ],
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.method === 'GET' && call.path === 'integrations/connections')
          return created
            ? { data: [{ ...connection, id: 'c2' }], meta: { total: 1 } }
            : { data: [], meta: { total: 0 } };
        if (call.path === 'integrations')
          return {
            data: [
              {
                id: 'fake',
                family: null,
                secretFields: ['token'],
                capabilities: [],
                webhook: false,
                longLived: false,
                testable: true,
                context: null,
                config: null,
              },
            ],
            meta: { total: 1 },
          };
        if (
          call.method === 'POST' &&
          call.path === 'integrations/connections'
        ) {
          created = true;
          return { data: { ...connection, id: 'c2' } };
        }
        if (
          call.method === 'GET' &&
          call.path === 'integrations/connections/c2'
        )
          return { data: { ...connection, id: 'c2' } };
        return new Response(null, { status: 404 });
      }),
    });
    const list = await cards();
    expect(await list.findByText('Not connected')).toBeInTheDocument();
    // An integration is connected from its own card; the page has no separate Add button.
    expect(screen.queryByRole('button', { name: 'Add connection' })).toBeNull();
    expect(screen.queryByText(/No integrations yet/)).toBeNull();
    fireEvent.click(list.getByRole('button', { name: 'Connect Connections' }));
    const page = await childPage();
    expect(
      await page.findByRole('heading', { level: 1, name: 'Connections' }),
    ).toBeInTheDocument();
    // The token is required: saving without it asks for it and sends nothing.
    const save = await page.findByRole('button', { name: 'Save connection' });
    await act(async () => {
      fireEvent.click(save);
    });
    expect(page.getByText('Required.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
    fireEvent.change(await page.findByLabelText(/Bot token/u), {
      target: { value: 'tok-1' },
    });
    expect(page.queryByText('Required.')).toBeNull();
    await act(async () => {
      fireEvent.click(page.getByRole('button', { name: 'Save connection' }));
    });
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toMatchObject({
        integration: 'fake',
        enabled: true,
        secrets: { token: 'tok-1' },
      }),
    );
    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.method === 'POST' &&
            call.path === 'integrations/connections/c2/test',
        ),
      ).toBe(true),
    );
    // Once connected, the new connection's own page takes the connect page's place.
    expect(
      await (await childPage()).findByText('Connection: Helper · Support team'),
    ).toBeInTheDocument();
  });

  it('shows a reader an integration with no connection but no way to connect it', async () => {
    grants.manage = false;
    await renderWithApp(<IntegrationsPage />, {
      namespace: INTEGRATIONS_NS,
      plugins: [
        connections({
          forms: [
            {
              id: 'fake',
              title: { key: 'card.entries', ns: INTEGRATIONS_NS },
              Form: FakeForm,
            },
          ],
        }),
      ],
      fetch: answerApi((call) =>
        call.path === 'integrations/connections'
          ? { data: [], meta: { total: 0 } }
          : call.path === 'integrations'
            ? {
                data: [
                  {
                    id: 'fake',
                    secretFields: ['token'],
                    webhook: false,
                    longLived: false,
                  },
                ],
                meta: { total: 1 },
              }
            : new Response(null, { status: 404 }),
      ),
    });
    expect(
      await (await cards()).findByText('Not connected'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Connect/ })).toBeNull();
  });

  // Two ways of connecting one service, a bot and a hook, with the connections the server answers.
  async function renderFamily(data: ConnectionView[]): Promise<void> {
    grants.manage = true;
    const family = {
      id: 'chat-service',
      title: { key: 'navigation.integrations', ns: INTEGRATIONS_NS },
    };
    await renderWithApp(pages, {
      route: '/integrations',
      namespace: INTEGRATIONS_NS,
      plugins: [
        connections({
          forms: [
            {
              id: 'bot',
              title: { key: 'card.entries', ns: INTEGRATIONS_NS },
              purposes: ['messaging', 'notifications'],
              Form: FakeForm,
              family,
            },
            {
              id: 'hook',
              title: {
                key: 'navigation.connectIntegration',
                ns: INTEGRATIONS_NS,
              },
              purposes: ['notifications'],
              Form: FakeForm,
              family,
            },
          ],
        }),
      ],
      fetch: answerApi((call) =>
        call.path === 'integrations/connections'
          ? { data, meta: { total: data.length } }
          : call.path === 'integrations'
            ? {
                data: ['bot', 'hook'].map((id) => ({
                  id,
                  family: 'chat-service',
                  secretFields: ['token'],
                  capabilities: [],
                  webhook: false,
                  longLived: false,
                  testable: true,
                  context: null,
                  config: null,
                })),
                meta: { total: 2 },
              }
            : new Response(null, { status: 404 }),
      ),
    });
  }

  it('shows a family as one card, whose page has a tab for each of its kinds', async () => {
    await renderFamily([]);
    const list = await cards();
    // One card, named for the service, with every purpose its kinds serve.
    const items = await list.findAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]!.textContent).toMatch(/^IIntegrationsChatNotifications/u);
    fireEvent.click(list.getByRole('button', { name: 'Connect Integrations' }));
    const page = await childPage();
    expect(
      await page.findByRole('heading', { name: 'Integrations' }),
    ).toBeTruthy();
    expect(
      (await page.findAllByRole('tab')).map((tab) => tab.textContent),
    ).toEqual(['Connections', 'Connect an integration']);
    // Each kind's tab holds its own form, a new one while nothing is saved.
    expect(
      within(page.getByRole('tabpanel', { name: 'Connections' })).getByRole(
        'button',
        { name: 'Save connection' },
      ),
    ).toBeInTheDocument();
  });

  it('keeps a family on one card once a kind is connected, counting its connections', async () => {
    await renderFamily([{ ...saved, integration: 'bot' }]);
    const list = await cards();
    const items = await list.findAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]!.textContent).toMatch(/^IIntegrations/u);
    expect(within(items[0]!).getByText('Connections')).toBeInTheDocument();
    expect(
      list.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['Manage']);
  });

  it('places cards under the groups an application registers, with its own cards and the rest under Other', async () => {
    grants.manage = true;
    // An application registering its groups and a card, as it would from its client ServiceProvider.
    class PageProvider extends ServiceProvider<ClientApplication> {
      public override boot(): Promise<void> {
        const page = this.app.container.resolve(integrationsPageToken);
        page.addGroup({
          id: 'chats',
          title: { key: 'navigation.integrations', ns: INTEGRATIONS_NS },
          purposes: ['messaging'],
        });
        page.addGroup({
          id: 'mail',
          title: { key: 'navigation.connectIntegration', ns: INTEGRATIONS_NS },
          purposes: ['mail'],
        });
        page.addCard({
          id: 'app.form',
          group: 'chats',
          position: 'start',
          Component: ({ ui }) => <ui.PageCard icon='F' title='Web form' />,
        });
        // Renders nothing for this viewer, so its group is left out.
        page.addCard({
          id: 'app.mailbox',
          group: 'mail',
          Component: () => null,
        });
        return Promise.resolve();
      }
    }
    const app = defineClientPlugin({
      packageName: 'test-app',
      serviceProviders: [PageProvider],
    });
    await renderWithApp(<IntegrationsPage />, {
      namespace: INTEGRATIONS_NS,
      plugins: [
        connections({
          forms: [
            {
              id: 'fake',
              title: { key: 'card.entries', ns: INTEGRATIONS_NS },
              purposes: ['messaging'],
              Form: FakeForm,
            },
            {
              id: 'tracker',
              title: { key: 'actions.runs', ns: INTEGRATIONS_NS },
              purposes: ['issues'],
              Form: FakeForm,
            },
          ],
        }),
        app(),
      ],
      fetch: answerApi((call) =>
        call.path === 'integrations/connections'
          ? { data: [connection], meta: { total: 1 } }
          : call.path === 'integrations'
            ? {
                data: ['fake', 'tracker'].map((id) => ({
                  id,
                  secretFields: ['token'],
                  webhook: false,
                  longLived: false,
                })),
                meta: { total: 2 },
              }
            : new Response(null, { status: 404 }),
      ),
    });
    const chats = within(
      await screen.findByRole('region', { name: 'Integrations' }),
    );
    // The application's card first, then the connection whose purpose the group names.
    await waitFor(() =>
      expect(
        chats.getAllByRole('listitem').map((item) => item.textContent),
      ).toEqual(['FWeb form', expect.stringMatching(/^CConnections/u)]),
    );
    // An integration no group takes is under Other.
    const other = within(screen.getByRole('region', { name: 'Other' }));
    expect(other.getByText('Not connected')).toBeInTheDocument();
    // A group whose only card renders nothing has no card, and its styles hide it while it has none.
    const mail = document.getElementById('mail')!;
    expect(mail).toHaveClass('hidden', 'has-[li]:flex');
    expect(within(mail).queryAllByRole('listitem')).toHaveLength(0);
  });

  it('says to register an integration plugin when there is none to connect', async () => {
    grants.manage = true;
    await renderWithApp(<IntegrationsPage />, {
      namespace: INTEGRATIONS_NS,
      plugins: [connections()],
      fetch: answerApi((call) =>
        call.path === 'integrations/connections' || call.path === 'integrations'
          ? { data: [], meta: { total: 0 } }
          : new Response(null, { status: 404 }),
      ),
    });
    expect(await screen.findByText(/No integrations yet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add connection' })).toBeNull();
  });
});

describe('IntegrationSecretInput', () => {
  // The form's draft of typed secrets, as the page keeps it.
  function SecretHarness({
    saved = [],
  }: {
    readonly saved?: readonly string[];
  }): ReactElement {
    const [secrets, setSecrets] = useState<Record<string, string | null>>({});
    return (
      <IntegrationSecretInput
        field='webhookSecret'
        label='Webhook secret'
        description='Signs each delivery.'
        secrets={secrets}
        secretsSet={saved}
        onSecretsChange={setSecrets}
        generate
      />
    );
  }

  it('generates a random value, shown with Copy until it is changed', async () => {
    await renderWithApp(<SecretHarness saved={['webhookSecret']} />, {
      namespace: INTEGRATIONS_NS,
      plugins: [connections()],
    });
    const input = await screen.findByLabelText('Webhook secret');
    expect(input).toHaveAttribute('type', 'password');
    expect(screen.queryByRole('button', { name: /Copy/u })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    // 32 random bytes as hex, readable so it can be copied to the integration.
    expect((input as HTMLInputElement).value).toMatch(/^[0-9a-f]{64}$/u);
    expect(input).toHaveAttribute('type', 'text');
    expect(
      screen.getByRole('button', { name: 'Copy Webhook secret' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Copy it to the integration before saving: once saved it is never shown again.',
      ),
    ).toBeInTheDocument();
    // Typing over it makes it an ordinary secret again: masked, with no Copy.
    fireEvent.change(input, { target: { value: 'typed' } });
    expect(input).toHaveAttribute('type', 'password');
    expect(screen.queryByRole('button', { name: /Copy/u })).toBeNull();
    expect(screen.getByText('Signs each delivery.')).toBeInTheDocument();
  });
});

describe('IntegrationActionLink', () => {
  it('routes within the application with to, and opens an outside address in a new window', async () => {
    await renderWithApp(
      <>
        <IntegrationActionLink to='/me/mail?connect=gmail%3Agoogle'>
          Connect my mailbox
        </IntegrationActionLink>
        <IntegrationActionLink href='https://console.cloud.google.com/'>
          Open the console
        </IntegrationActionLink>
      </>,
      { namespace: INTEGRATIONS_NS, plugins: [connections()] },
    );
    const inside = await screen.findByRole('link', {
      name: 'Connect my mailbox',
    });
    expect(inside).toHaveAttribute('href', '/me/mail?connect=gmail%3Agoogle');
    expect(inside).not.toHaveAttribute('target');
    const outside = screen.getByRole('link', { name: 'Open the console' });
    expect(outside).toHaveAttribute('target', '_blank');
    expect(outside.getAttribute('rel')).toContain('noopener');
  });
});
