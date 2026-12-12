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
import type { ReactElement } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import type { ClientApplication } from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import integrations, {
  INTEGRATIONS_NS,
  IntegrationsPageCard,
  integrationsPageToken,
  integrationTabsToken,
  type ConnectionView,
  type IntegrationActionProps,
  type IntegrationFormActions,
  type IntegrationCatalogEntryView,
  type IntegrationFormProps,
  type IntegrationView,
} from '../../client/index.js';
import IntegrationsPage from '../../client/pages/integrations-page.js';
import { IntegrationDetailPage } from '../../client/pages/integration-page.js';

const grants = vi.hoisted(() => ({ manage: true }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: grants.manage,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

// A kind's form: one setting, and the environment variables that lock it.
function HostForm(props: IntegrationFormProps): ReactElement {
  return (
    <label>
      Host
      <input
        value={String(props.settings.host ?? '')}
        disabled={props.disabled || Boolean(props.lockedFields?.host)}
        onChange={(event) =>
          props.onSettingsChange({
            ...props.settings,
            host: event.target.value,
          })
        }
      />
      {props.errors['settings.host'] ? (
        <span role='alert'>{props.errors['settings.host']}</span>
      ) : null}
    </label>
  );
}

const t = (key: string) => ({ key, ns: INTEGRATIONS_NS });

/**
 * An external service used for two things, as Google is for mail and for sign-in: two kinds keeping named entries under
 * one key, neither with a test.
 */
const definitions: IntegrationView[] = ['svc-oauth', 'svc-server'].map(
  (id) => ({
    id,
    family: 'svc',
    secretFields: [],
    capabilities: [],
    webhook: false,
    longLived: false,
    testable: false,
    context: null,
    config: {
      path: 'mail.providers',
      entries: 'named',
      defaultName: id === 'svc-oauth' ? 'google' : 'imap-smtp',
      applied: true,
      staticEntries:
        id === 'svc-oauth'
          ? [
              {
                name: 'from-file',
                source: 'config',
                enabled: true,
                settings: { host: 'file.example.com' },
                secretsSet: [],
                usage: 1,
              },
            ]
          : [],
      environmentLocks:
        id === 'svc-server'
          ? [{ variable: 'SALES_HOST', path: 'imap-sales.host' }]
          : [],
    },
  }),
);

const connection = (
  id: string,
  name: string,
  changes: Partial<ConnectionView> = {},
): ConnectionView => ({
  id,
  integration: 'svc-server',
  name,
  enabled: true,
  settings: { host: `${name}.example.com` },
  identity: null,
  capabilities: [],
  capabilityChecks: null,
  state: 'off',
  lastError: null,
  checkedAt: null,
  failures: 0,
  pausedUntil: null,
  secretsSet: [],
  integrationRegistered: true,
  usage: 4,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...changes,
});

const ICON = '<svg xmlns="http://www.w3.org/2000/svg"/>';

const catalogEntry = (
  changes: Partial<IntegrationCatalogEntryView>,
): IntegrationCatalogEntryView => ({
  id: 'svc',
  packageName: '@acme/app-plugin-svc',
  title: { 'en-US': 'Service', 'zh-CN': '服务' },
  description: 'Where the mail comes from',
  icon: ICON,
  purposes: [],
  enabled: true,
  registrationUnknown: false,
  register: [],
  prompt: null,
  ...changes,
});

// The application's own tab and card, as it adds them from its client ServiceProvider.
class ApplicationExtensions extends ServiceProvider<ClientApplication> {
  public override boot(): Promise<void> {
    this.app.container.resolve(integrationTabsToken).register({
      id: 'app.replies',
      title: t('page.otherGroup'),
      integrations: ['svc'],
      Component: ({ connections }) => (
        <p>Replies for {connections.length} connections</p>
      ),
    });
    const page = this.app.container.resolve(integrationsPageToken);
    page.addCard({
      id: 'app.portal',
      Component: ({ ui }) => <ui.PageCard icon='P' title='Customer portal' />,
    });
    page.addCard({
      id: 'app.inbox-rules',
      purposes: ['mail'],
      Component: () => <IntegrationsPageCard icon='R' title='Inbox rules' />,
    });
    return Promise.resolve();
  }
}

/** The address's query, where the page keeps what it is narrowed to. */
function Search(): ReactElement {
  return <output aria-label='Search'>{useLocation().search}</output>;
}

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

async function render(options: {
  readonly route?: string;
  readonly connections?: ConnectionView[];
  readonly catalog?: IntegrationCatalogEntryView[];
  readonly calls?: ApiCall[];
  readonly answer?: (call: ApiCall) => unknown;
  readonly actions?: IntegrationFormActions;
}) {
  const list = [...(options.connections ?? [])];
  return renderWithApp(pages, {
    route: options.route ?? '/integrations',
    namespace: INTEGRATIONS_NS,
    plugins: [
      integrations({
        forms: definitions.map((definition) => ({
          id: definition.id,
          title: t(
            definition.id === 'svc-oauth' ? 'form.name' : 'columns.state',
          ),
          purposes: [definition.id === 'svc-oauth' ? 'mail' : 'notifications'],
          Form: HostForm,
          ...(options.actions ? { actions: options.actions } : {}),
          usage: {
            title: t('columns.account'),
            count: t('detail.tabFailures'),
            warning: t('delete.description'),
          },
        })),
      }),
      defineClientPlugin({
        packageName: 'app',
        serviceProviders: [ApplicationExtensions],
      })(),
    ],
    fetch: answerApi((call) => {
      options.calls?.push(call);
      const answered = options.answer?.(call);
      if (answered !== undefined) return answered;
      if (call.method === 'GET' && call.path === 'integrations')
        return { data: definitions, meta: { total: definitions.length } };
      if (call.method === 'GET' && call.path === 'integrations/connections')
        return { data: list, meta: { total: list.length } };
      if (call.method === 'GET' && call.path === 'integrations/catalog')
        return {
          data: options.catalog ?? [catalogEntry({})],
          meta: {
            total: 1,
            deployed: false,
            publicOrigin: 'https://crm.example.com',
            publicBasePath: '/main',
          },
        };
      if (
        call.method === 'PATCH' &&
        call.path.startsWith('integrations/connections/')
      ) {
        const index = list.findIndex(
          (item) => call.path === `integrations/connections/${item.id}`,
        );
        if (index < 0) return new Response(null, { status: 404 });
        list[index] = { ...list[index]!, ...call.json } as ConnectionView;
        return { data: list[index] };
      }
      if (call.method === 'POST' && call.path === 'integrations/connections') {
        const created = connection('c9', String(call.json?.name), {
          usage: 0,
        });
        list.push(created);
        return { data: created };
      }
      return new Response(null, { status: 404 });
    }),
  });
}

const cards = async () => within(await screen.findByRole('list'));

/** A card's lines, each term with what it says. */
const lines = (card: HTMLElement) =>
  Object.fromEntries(
    [...card.querySelectorAll('dt')].map((term) => [
      term.textContent,
      [...(term.nextElementSibling?.children ?? [])]
        .map((part) => part.textContent)
        .join(' '),
    ]),
  );
const childPage = async () => within(await screen.findByTestId('child'));

describe('integrations kept in the application configuration', () => {
  it('shows a service used for two things as one card titled by its manifest, a line for each with its state and counts', async () => {
    await render({
      connections: [
        connection('c1', 'imap-sales'),
        connection('c2', 'imap-support'),
      ],
    });
    const list = await cards();
    const [card, own] = await list.findAllByRole('listitem');
    expect(within(card!).getByText('Service')).toBeInTheDocument();
    // A line per kind, named by what it is for. Nothing to test: saved and enabled is configured. One entry in
    // config.yml with one account on it; two saved on the page with four accounts on each.
    expect(lines(card!)).toEqual({
      Mail: 'Configured 1 connection · 1 failed',
      Notifications: 'Configured 2 connections · 8 failed',
    });
    expect(card!.querySelector('img')?.getAttribute('src')).toContain(
      'data:image/svg+xml',
    );
    // The application's own card joins the list.
    expect(within(own!).getByText('Customer portal')).toBeInTheDocument();
  });

  it('gives each kind a tab named by what it is for, switches between named entries, and adds another under a new name', async () => {
    const calls: ApiCall[] = [];
    await render({
      route: '/integrations/svc?tab=svc-server',
      connections: [
        connection('c1', 'imap-sales'),
        connection('c2', 'imap-support'),
      ],
      calls,
    });
    const page = await childPage();
    expect(
      (await page.findAllByRole('tab')).map((tab) => tab.textContent),
    ).toEqual(['Mail', 'Notifications', 'Other']);
    const panel = page.getByRole('tabpanel', { name: 'Notifications' });
    const switcher = within(panel).getByRole('group', { name: 'Entries' });
    expect(
      within(switcher)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['imap-sales', 'imap-support', 'Add another']);
    // The first entry is open, saved on the page, its host locked by the environment.
    expect(
      within(panel).getByText('Source: saved on this page'),
    ).toBeInTheDocument();
    expect(within(panel).getByLabelText('Host')).toBeDisabled();
    expect(
      within(panel).getByText(
        /Set by environment variables.*host \(SALES_HOST\)/u,
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      within(switcher).getByRole('button', { name: 'imap-support' }),
    );
    expect(within(panel).getByLabelText('Host')).toHaveValue(
      'imap-support.example.com',
    );

    fireEvent.click(
      within(switcher).getByRole('button', { name: 'Add another' }),
    );
    const name = await within(panel).findByLabelText(/^Name/u);
    // The default name is offered while no entry has it.
    expect(name).toHaveValue('imap-smtp');
    fireEvent.change(name, { target: { value: 'imap-billing' } });
    // A new entry's switch is part of its form: switched off, nothing is sent until its first save, which carries it.
    fireEvent.click(within(panel).getByRole('switch', { name: 'Enabled' }));
    expect(calls.some((call) => call.method !== 'GET')).toBe(false);
    await act(async () => {
      fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
    });
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toMatchObject({
        integration: 'svc-server',
        name: 'imap-billing',
        enabled: false,
      }),
    );
    // Nothing to test, so nothing is tested.
    expect(calls.some((call) => call.path.endsWith('/test'))).toBe(false);
    // The extra tab the application registers for the family.
    fireEvent.click(page.getByRole('tab', { name: 'Other' }));
    expect(
      await page.findByText(/Replies for \d connections/u),
    ).toBeInTheDocument();
  });

  it.each([
    { reader: false, manage: true },
    { reader: true, manage: false },
  ])(
    'leaves what an entry is for to its tab and its Enabled switch, reader $reader',
    async ({ manage }) => {
      grants.manage = manage;
      try {
        await render({
          route: '/integrations/svc?tab=svc-server',
          connections: [connection('c1', 'imap-sales')],
        });
        const page = await childPage();
        const panel = await page.findByRole('tabpanel', {
          name: 'Notifications',
        });
        expect(
          await within(panel).findByText('Source: saved on this page'),
        ).toBeInTheDocument();
        // No Capabilities section naming the tab's own purpose again with a switch locked on: an editor's one switch
        // is Enabled.
        expect(
          within(panel).queryByRole('region', { name: 'Capabilities' }),
        ).toBeNull();
        expect(within(panel).queryAllByRole('switch')).toEqual(
          manage
            ? [within(panel).getByRole('switch', { name: 'Enabled' })]
            : [],
        );
      } finally {
        grants.manage = true;
      }
    },
  );

  it('shows the file’s entry read-only with its source, and says on the name field when a name is taken', async () => {
    await render({
      route: '/integrations/svc',
      answer: (call) =>
        call.method === 'POST'
          ? new Response(
              JSON.stringify({
                error: {
                  code: 409,
                  status: 'ALREADY_EXISTS',
                  reason: 'NAME_TAKEN',
                  domain: 'integrations',
                  message: 'Taken',
                },
              }),
              { status: 409, headers: { 'content-type': 'application/json' } },
            )
          : undefined,
    });
    const page = await childPage();
    const panel = await page.findByRole('tabpanel', { name: 'Mail' });
    expect(
      within(panel).getByText('Source: configuration file'),
    ).toBeInTheDocument();
    expect(within(panel).getByLabelText('Host')).toHaveValue(
      'file.example.com',
    );
    expect(within(panel).queryByRole('button', { name: 'Save' })).toBeNull();

    fireEvent.click(within(panel).getByRole('button', { name: 'Add another' }));
    const name = await within(panel).findByLabelText(/^Name/u);
    fireEvent.change(name, { target: { value: 'from-file' } });
    await act(async () => {
      fireEvent.click(within(panel).getByRole('button', { name: 'Save' }));
    });
    expect(
      await within(panel).findByText(
        'Another entry is already named "from-file".',
      ),
    ).toBeInTheDocument();
  });

  it('shows a file’s entry switched off there as disabled, on its card and its tab, with no switch to change it', async () => {
    const switchedOff = definitions.map((definition) =>
      definition.config?.staticEntries.length
        ? {
            ...definition,
            config: {
              ...definition.config,
              staticEntries: definition.config.staticEntries.map((entry) => ({
                ...entry,
                enabled: false,
              })),
            },
          }
        : definition,
    );
    await render({
      route: '/integrations/svc',
      answer: (call) =>
        call.method === 'GET' && call.path === 'integrations'
          ? { data: switchedOff, meta: { total: switchedOff.length } }
          : undefined,
    });
    const page = await childPage();
    const panel = await page.findByRole('tabpanel', { name: 'Mail' });
    expect(
      await within(panel).findByText('Source: configuration file'),
    ).toBeInTheDocument();
    expect(within(panel).getByText('Disabled')).toBeInTheDocument();
    expect(within(panel).queryByText('Configured')).toBeNull();
    expect(within(panel).queryByRole('switch')).toBeNull();
    const [card] = await (await cards()).findAllByRole('listitem');
    expect(lines(card!).Mail).toMatch(/^Disabled /u);
  });

  it('names a configuration entry’s buttons Save and Delete, and says deleting removes it from the configuration', async () => {
    await render({
      route: '/integrations/svc?tab=svc-server',
      connections: [connection('c1', 'imap-support')],
    });
    const page = await childPage();
    const panel = await page.findByRole('tabpanel', { name: 'Notifications' });
    expect(
      within(panel).getByRole('button', { name: 'Save' }),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole('button', { name: /Disconnect/u }),
    ).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('dialog', {
      name: 'Delete State · imap-support?',
    });
    expect(
      within(confirm).getByText(/removed from the application configuration/u),
    ).toBeInTheDocument();
    expect(
      within(confirm).getByRole('button', { name: 'Delete' }),
    ).toBeInTheDocument();
  });

  // An action a form adds that shows only for an entry saved and enabled, saying what it was told.
  const told = {
    extra: [
      (props: IntegrationActionProps) =>
        props.saved && props.enabled ? (
          <props.ui.ActionLink to={`/told/${props.name}`}>
            {`Told ${props.mode} ${props.name} ${props.editable ? 'editable' : 'read-only'}`}
          </props.ui.ActionLink>
        ) : null,
    ],
  };

  it('draws a form’s own actions after the buttons, on a saved entry, a file’s entry and not on a new one', async () => {
    await render({
      route: '/integrations/svc',
      connections: [connection('c1', 'imap-support')],
      actions: told,
    });
    const page = await childPage();
    // The file's entry, read-only even to an editor.
    let panel = await page.findByRole('tabpanel', { name: 'Mail' });
    // Drawn with the page's own link (`ui.ActionLink`).
    expect(
      await within(panel).findByRole('link', {
        name: 'Told view from-file read-only',
      }),
    ).toHaveAttribute('href', '/told/from-file');
    fireEvent.click(within(panel).getByRole('button', { name: 'Add another' }));
    await within(panel).findByLabelText(/^Name/u);
    expect(within(panel).queryByText(/^Told/u)).toBeNull();

    fireEvent.click(page.getByRole('tab', { name: 'Notifications' }));
    panel = await page.findByRole('tabpanel', { name: 'Notifications' });
    const action = await within(panel).findByText(
      'Told edit imap-support editable',
    );
    // After the page's own buttons.
    expect(
      within(panel)
        .getByRole('button', { name: 'Delete' })
        .compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('draws a form’s own actions for a reader too', async () => {
    grants.manage = false;
    try {
      await render({
        route: '/integrations/svc?tab=svc-server',
        connections: [connection('c1', 'imap-support')],
        actions: told,
      });
      const page = await childPage();
      const panel = await page.findByRole('tabpanel', {
        name: 'Notifications',
      });
      expect(
        await within(panel).findByText('Told view imap-support read-only'),
      ).toBeInTheDocument();
      expect(within(panel).queryByRole('button', { name: 'Save' })).toBeNull();
    } finally {
      grants.manage = true;
    }
  });

  it('switches an entry off on its own once asked, as accounts depend on it, leaving what is typed unsaved', async () => {
    const calls: ApiCall[] = [];
    const view = await render({
      route: '/integrations/svc?tab=svc-server',
      connections: [connection('c1', 'imap-support')],
      calls,
    });
    const page = await childPage();
    const panel = await page.findByRole('tabpanel', { name: 'Notifications' });
    const host = within(panel).getByLabelText('Host');
    fireEvent.change(host, { target: { value: 'typed.example.com' } });
    const enabled = within(panel).getByRole('switch', { name: 'Enabled' });
    const patches = () =>
      calls.filter((call) => call.method === 'PATCH').map((call) => call.json);

    // Cancelled, nothing is sent and the switch stays on.
    fireEvent.click(enabled);
    let confirm = await screen.findByRole('dialog', { name: 'Disable it?' });
    expect(
      within(confirm).getByText(/This cannot be undone/u),
    ).toBeInTheDocument();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(enabled).toBeChecked();
    expect(patches()).toEqual([]);

    fireEvent.click(enabled);
    confirm = await screen.findByRole('dialog', { name: 'Disable it?' });
    await act(async () => {
      fireEvent.click(within(confirm).getByRole('button', { name: 'Disable' }));
    });
    // The switch alone: the host typed above is neither sent nor lost.
    await waitFor(() => expect(patches()).toEqual([{ enabled: false }]));
    await waitFor(() =>
      expect(view.toasts().map((toast) => toast.title)).toContain('Disabled.'),
    );
    expect(host).toHaveValue('typed.example.com');
  });

  it('cannot be switched again while it saves, and is put back with the reason when the switch is refused', async () => {
    let refuse: (response: Response) => void = () => undefined;
    const view = await render({
      route: '/integrations/svc?tab=svc-server',
      // Nothing depends on it, so nothing is asked.
      connections: [connection('c1', 'imap-support', { usage: 0 })],
      answer: (call) =>
        call.method === 'PATCH'
          ? new Promise<Response>((resolve) => {
              refuse = resolve;
            })
          : undefined,
    });
    const page = await childPage();
    const panel = await page.findByRole('tabpanel', { name: 'Notifications' });
    const enabled = within(panel).getByRole('switch', { name: 'Enabled' });
    fireEvent.click(enabled);
    await waitFor(() =>
      expect(enabled).toHaveAttribute('aria-disabled', 'true'),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    await act(async () => {
      refuse(
        Response.json(
          {
            error: {
              code: 400,
              status: 'INVALID_ARGUMENT',
              reason: 'INVALID_CONFIG',
              domain: 'integrations',
              message: 'Refused',
            },
          },
          { status: 400 },
        ),
      );
    });
    await waitFor(() => expect(enabled).toBeChecked());
    expect(enabled).not.toHaveAttribute('aria-disabled', 'true');
    expect(view.toasts()).toContainEqual(
      expect.objectContaining({
        type: 'error',
        title: 'It could not be disabled.',
        description: 'Some settings are not valid.',
      }),
    );
  });
});

describe('integrations whose plugin is not enabled', () => {
  it('draws a dashed card that gives the register command with what it needs first', async () => {
    await render({
      catalog: [
        catalogEntry({
          id: 'chat',
          title: 'Chat',
          enabled: false,
          register: ['@nocobase/app-plugin-messaging', '@acme/app-plugin-chat'],
        }),
      ],
    });
    const list = await cards();
    const card = (await list.findByText('Chat')).closest('li')!;
    expect(card).toHaveClass('border-dashed');
    expect(within(card).getByText('Not enabled')).toBeInTheDocument();
    fireEvent.click(
      within(card).getByRole('button', { name: 'How to enable Chat' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Enable Chat' });
    expect(
      within(dialog).getByText(
        'pnpm nocobase plugin register messaging @acme/app-plugin-chat',
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        /Chat depends on @nocobase\/app-plugin-messaging/u,
      ),
    ).toBeInTheDocument();
  });

  it('gives the prompt its manifest names instead, with the command and the application filled in', async () => {
    await render({
      catalog: [
        catalogEntry({
          id: 'chat',
          title: 'Chat',
          enabled: false,
          register: ['@acme/app-plugin-chat'],
          prompt: {
            'en-US':
              'Run {{registerCommand}} for {{appName}} at {{origin}}{{basePath}}. Keep {{unknown}}.',
          },
        }),
      ],
    });
    fireEvent.click(
      await (
        await cards()
      ).findByRole('button', { name: 'How to enable Chat' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Enable Chat' });
    const prompt = within(dialog).getByRole('textbox', { name: 'Prompt' });
    expect(prompt).toHaveValue(
      `Run pnpm nocobase plugin register @acme/app-plugin-chat for ${document.title.trim() || 'NocoBase'} at https://crm.example.com/main. Keep {{unknown}}.`,
    );
    // It can be edited before it is copied.
    fireEvent.change(prompt, { target: { value: 'Edited' } });
    expect(prompt).toHaveValue('Edited');
  });
});

describe('a service several plugins declare', () => {
  // The service's own plugin is registered; a sign-in plugin that declares the same card is installed but not.
  const declarations = [
    catalogEntry({
      packageName: '@acme/app-plugin-svc-sign-in',
      title: 'Sign-in service',
      description: null,
      icon: null,
      purposes: ['signIn'],
      enabled: false,
      register: ['@acme/app-plugin-svc-sign-in'],
    }),
    catalogEntry({ purposes: ['mail', 'notifications'] }),
  ];

  it('mutes on the card what the plugin not registered brings, and gives it a Not enabled tab saying how to enable it', async () => {
    await render({ catalog: declarations });
    const list = await cards();
    const [card] = await list.findAllByRole('listitem');
    // Titled by the first declaration by package name, its tags all of theirs.
    expect(within(card!).getByText('Service')).toBeInTheDocument();
    expect(
      within(card!)
        .getAllByText(/\(Not enabled\)/u)
        .map((tag) => tag.parentElement?.textContent),
    ).toEqual(['signIn (Not enabled)']);

    fireEvent.click(
      within(card!).getByRole('button', { name: 'Manage Service' }),
    );
    const page = await childPage();
    expect(
      (await page.findAllByRole('tab')).map((tab) => tab.textContent),
    ).toEqual(['Mail', 'Notifications', 'signInNot enabled', 'Other']);
    fireEvent.click(page.getByRole('tab', { name: /^signIn/u }));
    const panel = await page.findByRole('tabpanel', { name: /^signIn/u });
    expect(within(panel).getByText('Not enabled')).toBeInTheDocument();
    expect(
      within(panel).getByText(
        'pnpm nocobase plugin register @acme/app-plugin-svc-sign-in',
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole('button', { name: 'Copy command' }),
    ).toBeInTheDocument();
  });

  it('is one Not enabled card while none of its plugins is registered, saying how to enable each', async () => {
    await render({
      catalog: [
        ...declarations,
        catalogEntry({
          id: 'chat',
          packageName: '@acme/app-plugin-chat-notify',
          title: 'Chat',
          purposes: ['notifications'],
          enabled: false,
          register: ['@acme/app-plugin-chat-notify'],
        }),
        catalogEntry({
          id: 'chat',
          packageName: '@acme/app-plugin-chat',
          title: 'Chat',
          purposes: ['messaging'],
          enabled: false,
          register: ['@acme/app-plugin-chat'],
        }),
      ],
    });
    const list = await cards();
    const chat = (await list.findAllByText('Chat'))
      .map((title) => title.closest('li')!)
      .filter((item, index, all) => all.indexOf(item) === index);
    expect(chat).toHaveLength(1);
    expect(chat[0]).toHaveClass('border-dashed');
    // Its tags are not singled out: the whole card is not enabled.
    expect(within(chat[0]!).queryByText(/\(Not enabled\)/u)).toBeNull();
    fireEvent.click(
      within(chat[0]!).getByRole('button', { name: 'How to enable Chat' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Enable Chat' });
    // One section per plugin, by package name, each named by what it brings.
    expect(
      within(dialog)
        .getAllByRole('region')
        .map((section) => section.getAttribute('aria-label')),
    ).toEqual(['Chat', 'Notifications']);
    expect(
      within(dialog).getByText(
        'pnpm nocobase plugin register @acme/app-plugin-chat',
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'pnpm nocobase plugin register @acme/app-plugin-chat-notify',
      ),
    ).toBeInTheDocument();
  });
});

describe('narrowing the page to one purpose', () => {
  const catalog = [
    catalogEntry({ purposes: ['mail', 'notifications'] }),
    catalogEntry({
      id: 'chat',
      packageName: '@acme/app-plugin-chat',
      title: 'Chat',
      purposes: ['messaging'],
      enabled: false,
      register: ['@acme/app-plugin-chat'],
    }),
  ];
  const names = ['Service', 'Chat', 'Customer portal', 'Inbox rules'];
  const titles = async () =>
    (await (await cards()).findAllByRole('listitem')).map((item) =>
      names.find((name) => item.textContent?.includes(name)),
    );

  it('offers every purpose its cards show, keeps the one chosen in the address, and shows the application’s cards that name it', async () => {
    await render({ catalog, route: '/integrations?purpose=mail' });
    const filter = await screen.findByRole('group', {
      name: 'Filter by purpose',
    });
    expect(
      within(filter)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['All', 'Mail', 'Notifications', 'Chat']);
    expect(
      within(filter).getByRole('button', { name: 'Mail' }),
    ).toHaveAttribute('aria-pressed', 'true');
    // The application's card that names no purpose shows only under All.
    expect(await titles()).toEqual(['Service', 'Inbox rules']);

    fireEvent.click(within(filter).getByRole('button', { name: 'Chat' }));
    await waitFor(() =>
      expect(screen.getByRole('status', { name: 'Search' })).toHaveTextContent(
        '?purpose=messaging',
      ),
    );
    expect(await titles()).toEqual(['Chat']);

    fireEvent.click(within(filter).getByRole('button', { name: 'All' }));
    await waitFor(() =>
      expect(
        screen.getByRole('status', { name: 'Search' }),
      ).toBeEmptyDOMElement(),
    );
    // Enabled first, then by title; the application's cards after them.
    expect(await titles()).toEqual([
      'Service',
      'Chat',
      'Customer portal',
      'Inbox rules',
    ]);
  });

  it('offers no filter with one purpose to choose, and shows every card whatever the address asks', async () => {
    await render({
      catalog: [catalogEntry({ purposes: ['mail'] })],
      route: '/integrations?purpose=messaging',
      answer: (call) =>
        call.method === 'GET' && call.path === 'integrations'
          ? { data: [definitions[0]], meta: { total: 1 } }
          : undefined,
    });
    expect(await titles()).toEqual([
      'Service',
      'Customer portal',
      'Inbox rules',
    ]);
    expect(
      screen.queryByRole('group', { name: 'Filter by purpose' }),
    ).toBeNull();
  });
});
