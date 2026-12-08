import { renderSettingsClient as renderWithApp } from '../helpers/settings-client.js';
import { answerApi } from '@nocobase/app-testing/client';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import UsersPage from '../../client/pages/users/users.js';
import enUS from '../../client/locales/en-US.js';

const settingsNamespace = '@nocobase/app-plugin-users';
const namespaces = {
  [settingsNamespace]: { 'en-US': async () => ({ default: enUS }) },
};
const services = (app: ClientApplication) =>
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );
const options = {
  data: {
    roleScopes: [
      {
        key: 'app',
        label: 'Application',
        selection: 'multiple',
        requiredOnCreate: false,
        options: [{ value: 'sales', label: 'Sales team' }],
      },
    ],
  },
};
const row = {
  id: 'alice',
  name: 'Alice',
  email: 'alice@example.test',
  disabledAt: null,
  roleScopes: { app: ['sales'] },
};

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => vi.unstubAllGlobals());

it('keeps the users table on a phone and puts its filters in the filter sheet', async () => {
  const user = userEvent.setup();
  const calls = vi.fn(({ path }: { path: string }) =>
    path === 'authorization/permissions'
      ? { data: { unrestricted: true, permissions: [] } }
      : path === 'users/options'
        ? options
        : { data: [row], meta: { total: 1 } },
  );
  await renderWithApp(<UsersPage />, {
    namespace: settingsNamespace,
    namespaces,
    services,
    route: '/?status=enabled',
    fetch: answerApi(calls),
  });

  const table = await screen.findByRole('table');
  for (const name of [
    enUS.management.name,
    enUS.management.email,
    enUS.management.status,
    enUS.management.assignedRoles,
  ])
    expect(within(table).getByRole('columnheader', { name })).toBeVisible();
  const tableRow = (
    await within(table).findByRole('link', { name: 'Alice' })
  ).closest('tr')!;
  const scope = within(tableRow);
  expect(scope.getByText(enUS.management.enabled)).toBeVisible();
  expect(scope.getByText('alice@example.test')).toBeVisible();
  expect(scope.getByText('Sales team')).toBeVisible();
  expect(
    scope.getByRole('button', { name: 'Actions for Alice' }),
  ).toBeVisible();
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();

  const toolbar = screen
    .getByRole('textbox', { name: enUS.management.userSearch })
    .closest('[data-slot="data-table-toolbar"]')!;
  const bar = within(toolbar as HTMLElement);
  expect(
    bar.queryByRole('combobox', { name: enUS.management.status }),
  ).not.toBeInTheDocument();
  expect(bar.queryByRole('button', { name: 'Sort' })).not.toBeInTheDocument();
  await user.click(bar.getByRole('button', { name: 'Filters · 1' }));
  await user.click(
    await screen.findByRole('combobox', {
      name: enUS.management.status,
      expanded: false,
    }),
  );
  await user.click(
    await screen.findByRole('option', { name: enUS.management.disabled }),
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'users',
        query: expect.objectContaining({ status: 'disabled' }),
      }),
    ),
  );
});
