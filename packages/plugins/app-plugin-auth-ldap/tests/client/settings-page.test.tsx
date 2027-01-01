import {
  NavigationSelectionProvider,
  PageBreadcrumbProvider,
  useNavigationSelectionValue,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import { AUTHENTICATION_SETTINGS_ROUTE_ID } from '@nocobase/app-plugin-authentication/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';

import authLdap, {
  AUTH_LDAP_NAMESPACE,
  type LdapConnectionTestResult,
  type LdapSettingsView,
} from '../../client/index.js';
import LdapSettingsPage from '../../client/pages/ldap-settings-page.js';

const permission = vi.hoisted(() => ({ canTest: true }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({
    can: permission.canTest,
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

beforeEach(() => {
  permission.canTest = true;
});

// The breadcrumb names the Authentication page as its own plugin does.
const namespaces = {
  '@nocobase/app-plugin-authentication': {
    settings: { title: 'Authentication' },
  },
};

const SETTINGS: LdapSettingsView = {
  enabled: true,
  endpointInstalled: true,
  label: null,
  labels: null,
  directoryType: 'activeDirectory',
  providerId: 'ldap',
  urls: ['ldaps://dc1.example.com', 'ldaps://dc2.example.com'],
  startTls: false,
  allowInsecureTransport: false,
  tls: {
    caConfigured: true,
    clientCertificateConfigured: true,
    rejectUnauthorized: true,
    serverName: null,
  },
  connectTimeout: 5000,
  timeout: 10000,
  deadline: 20000,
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
    syncName: true,
    syncEmail: false,
    defaultPermissionSets: ['staff'],
  },
  groups: {
    mode: 'memberOf',
    attribute: 'memberOf',
    nested: true,
    searchBase: null,
    searchFilter: '(&(objectClass=group)(member={{dn}}))',
    matchByName: false,
    mappings: [
      {
        group: 'CN=NocoBase Admins,OU=Groups,DC=example,DC=com',
        permissionSets: ['admin'],
      },
    ],
  },
  permissionSets: [
    { key: 'staff', title: 'Staff members', exists: true },
    { key: 'admin', title: null, exists: false },
  ],
  issues: [
    {
      level: 'error',
      path: 'url',
      code: 'URL_INSECURE',
      params: { index: 2 },
      message: 'server 2 is unencrypted.',
    },
  ],
};

const RESULT: LdapConnectionTestResult = {
  ok: false,
  url: 'ldaps://dc1.example.com',
  stages: [
    {
      stage: 'dns',
      status: 'ok',
      code: 'RESOLVED',
      params: {},
      message: 'Resolved.',
    },
    {
      stage: 'connect',
      status: 'ok',
      code: 'CONNECTED',
      params: { url: 'ldaps://dc1.example.com' },
      message: 'Connected to ldaps://dc1.example.com.',
    },
    {
      stage: 'bind',
      status: 'failed',
      code: 'SERVICE_BIND_REFUSED',
      params: {},
      message: 'untranslated fallback',
    },
    {
      stage: 'search',
      status: 'skipped',
      code: 'NOT_REACHED',
      params: {},
      message: 'Not reached.',
    },
  ],
  groups: [
    {
      dn: 'CN=NocoBase Admins,OU=Groups,DC=example,DC=com',
      permissionSets: ['admin'],
    },
    { dn: 'CN=Staff,OU=Groups,DC=example,DC=com', permissionSets: ['staff'] },
    { dn: 'CN=Visitors,OU=Groups,DC=example,DC=com', permissionSets: [] },
  ],
};

function Trail() {
  return (
    <output data-testid='trail'>
      {JSON.stringify(usePageBreadcrumbLevels())}
    </output>
  );
}

function Selection() {
  return (
    <output data-testid='selection'>{useNavigationSelectionValue()}</output>
  );
}

it('leads back to the Authentication page and keeps its menu entry selected', async () => {
  await renderWithApp(
    <PageBreadcrumbProvider>
      <NavigationSelectionProvider>
        <Routes>
          <Route path='/settings'>
            <Route path='authentication/ldap' element={<LdapSettingsPage />} />
          </Route>
        </Routes>
        <Trail />
        <Selection />
      </NavigationSelectionProvider>
    </PageBreadcrumbProvider>,
    {
      route: '/settings/authentication/ldap',
      plugins: [authLdap()],
      namespace: AUTH_LDAP_NAMESPACE,
      namespaces,
      fetch: answerApi(() => ({ data: SETTINGS })),
    },
  );
  expect(JSON.parse(screen.getByTestId('trail').textContent)).toEqual([
    { label: 'Authentication', to: '/settings/authentication' },
    { label: 'LDAP / Active Directory' },
  ]);
  expect(screen.getByTestId('selection')).toHaveTextContent(
    AUTHENTICATION_SETTINGS_ROUTE_ID,
  );
});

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
    namespaces,
    fetch: answerApi(api),
  });

  expect(
    await screen.findByRole('heading', { name: 'LDAP / Active Directory' }),
  ).toBeInTheDocument();
  // The configuration has an error, so the badge does not read as all fine.
  expect(await screen.findByText('On, with errors')).toBeInTheDocument();
  expect(screen.getByText('ldaps://dc2.example.com')).toBeInTheDocument();
  // Permission sets by title with their key, and a missing one marked.
  expect(screen.getByText(/Staff members/u)).toBeInTheDocument();
  expect(screen.getByText('(does not exist)')).toBeInTheDocument();
  expect(
    screen.getByText('Verified against the configured CA'),
  ).toBeInTheDocument();
  expect(screen.getByText(/password set/u)).toBeInTheDocument();
  // Whether a client certificate is set, never what it is.
  expect(
    screen.getByText('Set (presented to servers that ask for one)'),
  ).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'ldap.url server 2 is unencrypted ldap:// without startTls',
  );

  await userEvent.type(
    screen.getByLabelText('User name (optional)'),
    ' alice ',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Test' }));
  expect(await screen.findByText('The test failed.')).toBeInTheDocument();
  const steps = within(screen.getByText('The test failed.').parentElement!);
  // The groups the user is in, and what each would give.
  expect(
    steps.getByText('The user’s groups and the permission sets they give'),
  ).toBeInTheDocument();
  // A set that exists is named by its title, with its key.
  const staffGroup = steps
    .getByText('CN=Staff,OU=Groups,DC=example,DC=com')
    .closest('li')!;
  expect(within(staffGroup).getByText(/Staff members/u)).toBeInTheDocument();
  expect(within(staffGroup).getByText('staff')).toBeInTheDocument();
  expect(within(staffGroup).queryByText('(does not exist)')).toBeNull();
  const visitors = steps
    .getByText('CN=Visitors,OU=Groups,DC=example,DC=com')
    .closest('li')!;
  expect(within(visitors).getByText(/no permission set/u)).toBeInTheDocument();
  // The sets a group gives are named like on the details page, a missing one marked.
  const adminGroup = steps
    .getByText('CN=NocoBase Admins,OU=Groups,DC=example,DC=com')
    .closest('li')!;
  expect(within(adminGroup).getByText('admin')).toBeInTheDocument();
  expect(within(adminGroup).getByText('(does not exist)')).toBeInTheDocument();
  expect(steps.getByText('Service account')).toBeInTheDocument();
  // Each step is translated from its code, not shown as the server's English text.
  expect(
    steps.getByText(
      'The directory refused the service account (bindDn / bindPassword).',
    ),
  ).toBeInTheDocument();
  expect(
    steps.getByText('Connected to ldaps://dc1.example.com.'),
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
    namespaces,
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

it('hides the connection test from people without its permission, and says when ldap() is missing', async () => {
  permission.canTest = false;
  await renderWithApp(<LdapSettingsPage />, {
    plugins: [authLdap()],
    namespace: AUTH_LDAP_NAMESPACE,
    namespaces,
    fetch: answerApi(() => ({
      data: { ...SETTINGS, endpointInstalled: false, issues: [] },
    })),
  });
  expect(
    await screen.findByText(
      /add ldap\(runtime\) from @nocobase\/app-plugin-auth-ldap\/server/u,
    ),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Test' })).toBeNull();
  expect(
    screen.getByText(
      /Testing the connection needs the “Test the connection” permission/u,
    ),
  ).toBeInTheDocument();
});
