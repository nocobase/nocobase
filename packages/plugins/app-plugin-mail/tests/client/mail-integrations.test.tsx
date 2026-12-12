import integrations, {
  IntegrationDetailPage,
  IntegrationsPage,
} from '@nocobase/app-plugin-integrations/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { useMailIntegrationsLinks } from '../../client/hooks/use-mail-integrations-links.js';
import mail from '../../client/plugin.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';
import packageJson from '../../package.json' with { type: 'json' };

vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: true,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

const kind = (
  id: string,
  family: string,
  type: string,
  defaultName: string,
  staticEntries: readonly unknown[] = [],
) => ({
  id,
  family,
  secretFields: type === 'imap-smtp' ? [] : ['clientSecret'],
  capabilities: [],
  webhook: false,
  longLived: false,
  testable: false,
  context:
    type === 'imap-smtp'
      ? {}
      : {
          oauthCallbackUrl: 'https://mail.example.com/main/mail/oauth/callback',
        },
  config: {
    path: 'mail.providers',
    entries: 'named',
    defaultName,
    applied: true,
    staticEntries,
    environmentLocks: [],
  },
});

// The cards as the catalog reads them from this plugin's manifest.
const catalog = packageJson.nocobase.integrations.map((entry) => ({
  ...entry,
  packageName: '@nocobase/app-plugin-mail',
  description: null,
  icon: null,
  enabled: true,
  registrationUnknown: false,
  register: [],
  prompt: null,
}));

// The Gmail service saved on the page, with the accounts connected through it.
const gmail = {
  id: 'c-google',
  integration: 'mail-gmail',
  name: 'google',
  enabled: true,
  settings: { clientId: 'client' },
  identity: null,
  capabilities: [],
  capabilityChecks: null,
  state: 'off',
  lastError: null,
  checkedAt: null,
  failures: 0,
  pausedUntil: null,
  secretsSet: ['clientSecret'],
  integrationRegistered: true,
  usage: 2,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

function render(route: string, connections: readonly unknown[] = [gmail]) {
  return renderWithApp(
    <Routes>
      <Route path='/integrations' element={<IntegrationsPage />} />
      <Route
        path='/integrations/:integration'
        element={<IntegrationDetailPage />}
      />
    </Routes>,
    {
      route,
      namespace: MAIL_PLUGIN_NS,
      plugins: [integrations(), mail()],
      fetch: answerApi((call) => {
        if (call.path === 'integrations')
          return {
            data: [
              kind('mail-gmail', 'google', 'gmail', 'google'),
              kind(
                'mail-microsoft',
                'microsoft',
                'microsoft',
                'microsoft-365',
                [
                  {
                    name: 'microsoft-365',
                    source: 'config',
                    enabled: true,
                    settings: { clientId: 'from-the-file' },
                    secretsSet: ['clientSecret'],
                    usage: 0,
                  },
                ],
              ),
              kind('mail-imap-smtp', 'imap-smtp', 'imap-smtp', 'imap-smtp'),
            ],
            meta: { total: 3 },
          };
        if (call.path === 'integrations/connections')
          return { data: connections, meta: { total: connections.length } };
        if (call.path === 'integrations/catalog')
          return {
            data: catalog,
            meta: {
              total: catalog.length,
              deployed: false,
              publicOrigin: null,
              publicBasePath: '/main',
            },
          };
        return new Response(null, { status: 404 });
      }),
    },
  );
}

describe('Mail services on the Integrations page', () => {
  it('puts each kind of mail service on the card of the service its credentials come from, with what it holds', async () => {
    await render('/integrations');
    const items = await within(await screen.findByRole('list')).findAllByRole(
      'listitem',
    );
    const lines = (title: string) => {
      const card = items.find((item) => within(item).queryByText(title))!;
      return [...card.querySelectorAll('dt')].map(
        (term) =>
          `${term.textContent}: ${term.nextElementSibling?.textContent}`,
      );
    };
    // Every card is for mail, so there is nothing to narrow the page to.
    expect(
      screen.queryByRole('group', { name: 'Filter by purpose' }),
    ).toBeNull();
    expect(lines('Google')).toEqual([
      'State: Configured',
      'Services: 1 service',
      'Accounts: 2 connected',
    ]);
    expect(lines('Microsoft')).toEqual([
      'State: Configured',
      'Services: 1 service',
      'Accounts: 0 connected',
    ]);
    expect(lines('IMAP / SMTP')).toEqual(['State: Not connected']);
    for (const item of items)
      expect(within(item).getByText('Mail')).toBeInTheDocument();
  });

  it('opens a card used only for mail on its Mail tab, the OAuth ones showing the redirect address', async () => {
    await render('/integrations/google');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Google' }),
    ).toBeInTheDocument();
    // Mail is a tab even alone, as sign-in will be beside it; the tab says what the form is for, so the form does not.
    expect(
      (await screen.findAllByRole('tab')).map((tab) => tab.textContent),
    ).toEqual(['Mail']);
    // The saved service, its form under its name.
    expect(await screen.findByLabelText(/^Client ID/u)).toHaveValue('client');
    expect(screen.queryByRole('region', { name: 'Capabilities' })).toBeNull();
    expect(
      screen.getByText('https://mail.example.com/main/mail/oauth/callback'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add another' }));
    // Its name is taken, so a new one is offered none.
    expect(await screen.findByLabelText(/^Name/u)).toHaveValue('');
  });

  it.each([
    {
      card: 'google',
      connections: [gmail],
      href: '/me/mail?connect=gmail%3Agoogle',
    },
    // A service config.yml holds, enabled, reads the same.
    {
      card: 'microsoft',
      connections: [gmail],
      href: '/me/mail?connect=microsoft%3Amicrosoft-365',
    },
    { card: 'google', connections: [{ ...gmail, enabled: false }], href: null },
  ])(
    'ends the $card card with Connect my mailbox while its service is saved and enabled: $href',
    async ({ card, connections, href }) => {
      await render(`/integrations/${card}`, connections);
      await screen.findByLabelText(/^Client ID/u);
      if (href)
        expect(
          await screen.findByRole('link', { name: 'Connect my mailbox' }),
        ).toHaveAttribute('href', href);
      else
        expect(
          screen.queryByRole('link', { name: 'Connect my mailbox' }),
        ).toBeNull();
    },
  );

  it('starts an IMAP / SMTP service on the usual ports', async () => {
    await render('/integrations/imap-smtp');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'IMAP / SMTP' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/u)).toHaveValue('imap-smtp');
    expect(
      (await screen.findAllByLabelText(/^Port/u)).map(
        (input) => (input as HTMLInputElement).value,
      ),
    ).toEqual(['993', '465']);
  });
});

describe('links from Mail’s settings to the Integrations page', () => {
  function Links() {
    const links = useMailIntegrationsLinks();
    return (
      <ul>
        {links
          ? [
              links.page,
              ...['gmail', 'microsoft', 'imap-smtp', 'custom'].map(
                (type) => links.card(type) ?? `${type}: none`,
              ),
            ].map((href) => <li key={href}>{href}</li>)
          : null}
      </ul>
    );
  }

  it('leads to the page narrowed to mail, and each service to its card', async () => {
    await renderWithApp(<Links />, {
      namespace: MAIL_PLUGIN_NS,
      plugins: [integrations(), mail()],
      fetch: answerApi(() => new Response(null, { status: 404 })),
    });
    expect(
      (await screen.findAllByRole('listitem')).map((item) => item.textContent),
    ).toEqual([
      expect.stringMatching(/\/settings\/integrations\?purpose=mail$/u),
      expect.stringMatching(/\/settings\/integrations\/google$/u),
      expect.stringMatching(/\/settings\/integrations\/microsoft$/u),
      expect.stringMatching(/\/settings\/integrations\/imap-smtp$/u),
      'custom: none',
    ]);
  });

  it('offers none without the Integrations plugin', async () => {
    await renderWithApp(<Links />, {
      namespace: MAIL_PLUGIN_NS,
      plugins: [mail()],
      fetch: answerApi(() => new Response(null, { status: 404 })),
    });
    expect(screen.queryAllByRole('listitem')).toEqual([]);
  });
});
