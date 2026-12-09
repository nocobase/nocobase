import integrations from '@nocobase/app-plugin-integrations/client';
import { IntegrationDetailPage } from '@nocobase/app-plugin-integrations/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import mail from '../../client/plugin.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';

vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: true,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

const kind = (id: string, type: string, defaultName: string) => ({
  id,
  family: 'mail',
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
    staticEntries: [],
    environmentLocks: [],
  },
});

describe('Mail services on the Integrations page', () => {
  it('registers a form for each kind of mail service, the OAuth ones showing the redirect address', async () => {
    await renderWithApp(
      <Routes>
        <Route
          path='/integrations/:integration'
          element={<IntegrationDetailPage />}
        />
      </Routes>,
      {
        route: '/integrations/mail',
        namespace: MAIL_PLUGIN_NS,
        plugins: [integrations(), mail()],
        fetch: answerApi((call) => {
          if (call.path === 'integrations')
            return {
              data: [
                kind('mail-gmail', 'gmail', 'google'),
                kind('mail-microsoft', 'microsoft', 'microsoft-365'),
                kind('mail-imap-smtp', 'imap-smtp', 'imap-smtp'),
              ],
              meta: { total: 3 },
            };
          if (call.path === 'integrations/connections')
            return { data: [], meta: { total: 0 } };
          if (call.path === 'integrations/catalog')
            return {
              data: [
                {
                  id: 'mail',
                  packageName: '@nocobase/app-plugin-mail',
                  title: { 'en-US': 'Mail', 'zh-CN': '邮箱' },
                  description: null,
                  icon: null,
                  purposes: ['mail'],
                  enabled: true,
                  registrationUnknown: false,
                  register: [],
                  prompt: null,
                },
              ],
              meta: {
                total: 1,
                deployed: false,
                publicOrigin: null,
                publicBasePath: '/main',
              },
            };
          return new Response(null, { status: 404 });
        }),
      },
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mail' }),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByRole('tab')).map((tab) => tab.textContent),
    ).toEqual(['Gmail', 'Microsoft 365', 'IMAP / SMTP']);
    const gmail = screen.getByRole('tabpanel', { name: 'Gmail' });
    expect(
      await within(gmail).findByLabelText(/^Client ID/u),
    ).toBeInTheDocument();
    expect(within(gmail).getByLabelText(/^Name/u)).toHaveValue('google');
    expect(
      within(gmail).getByText(
        'https://mail.example.com/main/mail/oauth/callback',
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'IMAP / SMTP' }));
    const imap = await screen.findByRole('tabpanel', { name: 'IMAP / SMTP' });
    expect(
      (await within(imap).findAllByLabelText(/^Port/u)).map(
        (input) => (input as HTMLInputElement).value,
      ),
    ).toEqual(['993', '465']);
  });
});
