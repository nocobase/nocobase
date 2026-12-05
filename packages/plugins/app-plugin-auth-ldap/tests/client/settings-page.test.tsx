import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import authLdap, {
  AUTH_LDAP_NAMESPACE,
  type LdapConnectionTestResult,
  type LdapSettingsView,
} from '../../client/index.js';
import LdapSettingsPage from '../../client/pages/ldap-settings-page.js';

const SETTINGS: LdapSettingsView = {
  enabled: true,
  label: null,
  directoryType: 'activeDirectory',
  providerId: 'ldap',
  urls: ['ldaps://dc1.example.com', 'ldaps://dc2.example.com'],
  startTls: false,
  tls: { caConfigured: true, rejectUnauthorized: true, serverName: null },
  connectTimeout: 5000,
  timeout: 10000,
  bindDn: 'CN=svc,CN=Users,DC=example,DC=com',
  bindPasswordConfigured: true,
  userSearch: {
    base: 'DC=example,DC=com',
    filter: '(sAMAccountName={{username}})',
    scope: 'sub',
  },
  userDnTemplate: null,
  attributes: {
    id: 'objectGUID',
    username: 'sAMAccountName',
    email: 'mail',
    name: 'displayName',
    phone: null,
  },
  users: {
    autoCreate: true,
    linkExistingBy: [],
    updateOnSignIn: true,
    defaultPermissionSets: ['staff'],
  },
  groups: {
    mode: 'memberOf',
    attribute: 'memberOf',
    nested: true,
    searchBase: null,
    searchFilter: '(&(objectClass=group)(member={{dn}}))',
    mappings: [{ group: 'NocoBase Admins', permissionSets: ['admin'] }],
  },
  issues: [{ path: 'url', message: 'is an unencrypted ldap:// URL.' }],
};

const RESULT: LdapConnectionTestResult = {
  ok: false,
  url: 'ldaps://dc1.example.com',
  stages: [
    { stage: 'dns', status: 'ok', message: 'Resolved.' },
    {
      stage: 'connect',
      status: 'ok',
      message: 'Connected to ldaps://dc1.example.com.',
    },
    {
      stage: 'bind',
      status: 'failed',
      message:
        'The directory refused the service account (bindDn / bindPassword).',
    },
    { stage: 'search', status: 'skipped', message: 'Not reached.' },
  ],
};

it('shows the effective settings and runs the connection test', async () => {
  const api = vi.fn(({ method, path }: { method: string; path: string }) => {
    if (method === 'GET' && path === 'authLdap/settings')
      return { data: SETTINGS };
    if (method === 'POST' && path === 'authLdap/connection/test')
      return { data: RESULT };
    return new Response(null, { status: 404 });
  });
  await renderWithApp(<LdapSettingsPage />, {
    plugins: [authLdap()],
    namespace: AUTH_LDAP_NAMESPACE,
    fetch: answerApi(api),
  });

  expect(
    await screen.findByRole('heading', { name: 'LDAP / Active Directory' }),
  ).toBeInTheDocument();
  expect(screen.getByText('On')).toBeInTheDocument();
  expect(screen.getByText('ldaps://dc2.example.com')).toBeInTheDocument();
  expect(
    screen.getByText('Verified against the configured CA'),
  ).toBeInTheDocument();
  expect(screen.getByText(/password set/u)).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('ldap.url');

  await userEvent.type(
    screen.getByLabelText('User name (optional)'),
    ' alice ',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Test' }));
  expect(await screen.findByText('The test failed.')).toBeInTheDocument();
  const steps = within(screen.getByText('The test failed.').parentElement!);
  expect(steps.getByText('Service account')).toBeInTheDocument();
  expect(
    steps.getByText(
      'The directory refused the service account (bindDn / bindPassword).',
    ),
  ).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'POST',
      path: 'authLdap/connection/test',
      json: { username: 'alice' },
    }),
  );
});

it('offers a retry when the settings cannot be read', async () => {
  let fail = true;
  await renderWithApp(<LdapSettingsPage />, {
    plugins: [authLdap()],
    namespace: AUTH_LDAP_NAMESPACE,
    fetch: answerApi(() => {
      if (fail) return new Response(null, { status: 500 });
      return { data: { ...SETTINGS, enabled: false, issues: [] } };
    }),
  });
  expect(
    await screen.findByText('The LDAP settings could not be loaded.'),
  ).toBeInTheDocument();
  fail = false;
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Off')).toBeInTheDocument();
});
