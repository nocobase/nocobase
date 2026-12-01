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

it('shows users as cards with their actions and puts search, filters and sort on one row on a phone', async () => {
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

  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  const card = (await screen.findByRole('link', { name: 'Alice' })).closest(
    'li',
  )!;
  const scope = within(card);
  expect(scope.getByText(enUS.management.enabled)).toBeVisible();
  expect(scope.getByText('alice@example.test')).toBeVisible();
  expect(scope.getByText('Sales team')).toBeVisible();
  expect(
    scope.getByRole('button', { name: 'Actions for Alice' }),
  ).toBeVisible();

  const toolbar = screen
    .getByRole('textbox', { name: enUS.management.userSearch })
    .closest('[data-slot="data-table-toolbar"]')!;
  const bar = within(toolbar as HTMLElement);
  expect(
    bar.queryByRole('combobox', { name: enUS.management.status }),
  ).not.toBeInTheDocument();
  expect(bar.getByRole('button', { name: 'Filters · 1' })).toBeVisible();
  await user.click(bar.getByRole('button', { name: 'Sort' }));
  await user.click(
    await screen.findByRole('menuitemradio', { name: /Name.*Desc/ }),
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'users',
        query: expect.objectContaining({ sort: 'name', order: 'desc' }),
      }),
    ),
  );
});
