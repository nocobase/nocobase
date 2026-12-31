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
  username: 'alice',
  createdAt: '2026-10-01T08:00:00.000Z',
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

it('shows users as cards on a phone, with Sort and the filters on the search row', async () => {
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

  const card = await screen.findByRole('article', { name: 'Alice' });
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  const scope = within(card);
  expect(await scope.findByRole('link', { name: 'Alice' })).toBeVisible();
  expect(scope.getByText(enUS.management.enabled)).toBeVisible();
  expect(scope.getByText('alice')).toBeVisible();
  expect(scope.getByText('alice@example.test')).toBeVisible();
  expect(scope.getByText('Sales team')).toBeVisible();
  expect(
    await scope.findByRole('button', { name: 'Actions for Alice' }),
  ).toBeVisible();

  const toolbar = screen
    .getByRole('textbox', { name: enUS.management.userSearch })
    .closest('[data-slot="data-table-toolbar"]')!;
  const bar = within(toolbar as HTMLElement);
  expect(
    bar.queryByRole('combobox', { name: enUS.management.status }),
  ).not.toBeInTheDocument();
  expect(
    bar.queryByRole('button', { name: enUS.management.refresh }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: enUS.management.refresh }),
  ).toBeVisible();
  await user.click(bar.getByRole('button', { name: 'Sort' }));
  expect(
    (await screen.findAllByRole('menuitemradio')).map(
      (item) => item.textContent,
    ),
  ).toEqual([
    'Name · Asc',
    'Name · Desc',
    'Email · Asc',
    'Email · Desc',
    'Created · Asc',
    'Created · Desc',
  ]);
  await user.click(screen.getByRole('menuitemradio', { name: 'Email · Asc' }));
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'users',
        query: expect.objectContaining({ sort: 'email', order: 'asc' }),
      }),
    ),
  );
  await user.click(bar.getByRole('button', { name: 'Filters (1)' }));
  const sheet = await screen.findByRole('dialog', { name: 'Filters' });
  await user.click(
    within(sheet).getByRole('combobox', {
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
  await user.click(
    within(sheet).getByRole('button', { name: enUS.actions.done }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: 'Filters' }),
    ).not.toBeInTheDocument(),
  );
});

it('clears only the search text from the inline clear search button without colliding with Clear filters', async () => {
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

  await screen.findByRole('article', { name: 'Alice' });
  const input = screen.getByRole('textbox', {
    name: enUS.management.userSearch,
  });
  await user.type(input, 'ali');
  const clearSearch = screen.getByRole('button', {
    name: enUS.management.clearSearch,
  });
  expect(clearSearch).toBeVisible();
  expect(clearSearch).not.toHaveAccessibleName(enUS.listFeedback.clear);
  await user.click(clearSearch);
  expect(input).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Filters (1)' })).toBeVisible();
});
