// Plays an application that ejected the list and form pages and added a `phone` field to its users (its own API routes
// return and accept it). The copies in tests/fixtures/ejected-phone import only the plugin's public client entry and
// `#` aliases, so this passing is what shows the public surface is enough for that change.
import { renderSettingsClient as renderWithApp } from '../helpers/settings-client.js';
import { answerApi } from '@nocobase/app-testing/client';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import UsersPage from '../fixtures/ejected-phone/users.js';
import UserForm from '../fixtures/ejected-phone/user-form.js';
import enUS from '../../client/locales/en-US.js';

const namespace = '@nocobase/app-plugin-users';
const namespaces = {
  [namespace]: { 'en-US': async () => ({ default: enUS }) },
};
// The application's own translations: the label its copies add, which they call with `{ ns: APP_NS }`.
const application = {
  namespace: '@acme/app',
  resources: { userManagement: { phone: 'Phone' } },
};
const services = (app: ClientApplication) =>
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );

interface Call {
  readonly path: string;
  readonly method?: string;
  readonly json?: Record<string, unknown>;
}

async function renderUsers(route: string) {
  let alice: Record<string, unknown> = {
    id: 'alice',
    name: 'Alice',
    username: 'alice',
    email: 'alice@example.test',
    disabledAt: null,
    roleScopes: {},
    phone: '+1 555 0100',
  };
  // A user without a phone: her card has no Phone line.
  const carol = {
    id: 'carol',
    name: 'Carol',
    username: 'carol',
    email: 'carol@example.test',
    disabledAt: null,
    roleScopes: {},
    phone: null,
  };
  const calls = vi.fn(({ path, method, json }: Call) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return { data: { roleScopes: [] } };
    if (path === 'users' && method === 'POST')
      return { data: { ...json, id: 'bob', disabledAt: null, roleScopes: {} } };
    if (path === 'users/alice') {
      if (method === 'PATCH') alice = { ...alice, ...json };
      return { data: alice };
    }
    return { data: [alice, carol], meta: { total: 2 } };
  });
  const view = await renderWithApp(
    <Routes>
      <Route path='/users' element={<UsersPage />}>
        <Route path='create' element={<UserForm />} />
        <Route path=':userId/edit' element={<UserForm />} />
      </Route>
    </Routes>,
    {
      route,
      namespace,
      namespaces,
      application,
      services,
      fetch: answerApi(calls),
    },
  );
  const writes = () =>
    calls.mock.calls
      .map(([call]) => call)
      .filter((call) => call.method === 'POST' || call.method === 'PATCH');
  return { ...view, calls, writes };
}

afterEach(() => vi.unstubAllGlobals());

it('shows the phone column from the list response', async () => {
  await renderUsers('/users');
  const table = await screen.findByRole('table');
  expect(
    within(table).getByRole('columnheader', { name: 'Phone' }),
  ).toBeVisible();
  const row = (
    await within(table).findByRole('link', { name: 'Alice' })
  ).closest('tr')!;
  expect(within(row).getByText('+1 555 0100')).toBeVisible();
});

it('shows the phone line on a phone card, only for a user who has a phone', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  await renderUsers('/users');
  const card = (await screen.findByRole('link', { name: 'Alice' })).closest(
    'li',
  )!;
  expect(within(card).getByText('Phone')).toBeVisible();
  expect(within(card).getByText('+1 555 0100')).toBeVisible();
  const without = screen.getByRole('link', { name: 'Carol' }).closest('li')!;
  expect(within(without).queryByText('Phone')).toBeNull();
});

it('sends the phone in the same create request as the other fields', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users/create');
  await user.type(
    await screen.findByRole('textbox', { name: 'Name *' }),
    'Bob',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Email *' }),
    'bob@example.test',
  );
  await user.type(
    screen.getByLabelText(`${enUS.management.password} *`),
    'long-enough-password',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Phone' }),
    '+1 555 0199',
  );
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.writes()).toEqual([
    expect.objectContaining({
      path: 'users',
      method: 'POST',
      json: expect.objectContaining({
        name: 'Bob',
        email: 'bob@example.test',
        password: 'long-enough-password',
        phone: '+1 555 0199',
      }),
    }),
  ]);
});

it('loads the phone with the user, sends it in the same update request and shows the saved row', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users/alice/edit');
  const phone = await screen.findByRole('textbox', { name: 'Phone' });
  await waitFor(() => expect(phone).toHaveValue('+1 555 0100'));
  // Only the added field changed: the form is unsaved and can be saved.
  await user.clear(phone);
  await user.type(phone, '+1 555 0142');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.writes()).toEqual([
    expect.objectContaining({
      path: 'users/alice',
      method: 'PATCH',
      json: {
        name: 'Alice',
        username: 'alice',
        email: 'alice@example.test',
        phone: '+1 555 0142',
      },
    }),
  ]);
  const row = (await screen.findByRole('link', { name: 'Alice' })).closest(
    'tr',
  )!;
  expect(await within(row).findByText('+1 555 0142')).toBeVisible();
});

it('asks before discarding a changed phone', async () => {
  const user = userEvent.setup();
  await renderUsers('/users/alice/edit');
  const phone = await screen.findByRole('textbox', { name: 'Phone' });
  await waitFor(() => expect(phone).toHaveValue('+1 555 0100'));
  await user.type(phone, '9');
  await user.click(screen.getByRole('button', { name: 'Cancel', exact: true }));
  expect(
    await screen.findByRole('alertdialog', {
      name: enUS.management.discardTitle,
    }),
  ).toBeVisible();
});
