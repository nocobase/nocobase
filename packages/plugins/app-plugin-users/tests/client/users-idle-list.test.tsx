import { answerApi } from '@nocobase/app-testing/client';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import { renderSettingsClient } from '../helpers/settings-client.js';
import UsersPage from '../../client/pages/users/users.js';
import UserForm from '../../client/pages/users/user-form.js';
import enUS from '../../client/locales/en-US.js';

const namespace = '@nocobase/app-plugin-users';
const services = (app: ClientApplication) =>
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );
// The roles list stays beside the role editor, so only the users list is covered by a child route.
it('keeps a cold users child route silent and starts real loading on return', async () => {
  const listPath = 'users';
  let finish!: (value: unknown) => void;
  const response = new Promise((resolve) => {
    finish = resolve;
  });
  const calls = vi.fn(({ path }: { path: string }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return { data: { roleScopes: [] } };
    if (path === listPath) return response;
    return new Response(null, { status: 404 });
  });
  await renderSettingsClient(
    <Routes>
      <Route path='/settings/users' element={<UsersPage />}>
        <Route path='create' element={<UserForm />} />
      </Route>
    </Routes>,
    {
      route: '/settings/users/create',
      namespace,
      namespaces: {
        [namespace]: { 'en-US': async () => ({ default: enUS }) },
      },
      services,
      fetch: answerApi(calls),
    },
  );
  // The real Users form is interactive.
  const close = await screen.findByRole('button', {
    name: 'Cancel',
    exact: true,
  });
  vi.useFakeTimers();
  try {
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(
      calls.mock.calls.filter(([call]) => call.path === listPath),
    ).toHaveLength(0);
    expect(document.querySelector('[data-slot="loading"]')).toBeNull();
    expect(screen.queryByText(enUS.pendingFeedback.longWait)).toBeNull();
    expect(document.querySelector('[data-slot="list-placeholder"]')).toBeNull();
    await act(async () => {
      fireEvent.click(close);
    });
    expect(
      calls.mock.calls.filter(([call]) => call.path === listPath),
    ).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(screen.queryByRole('status')).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent(
      enUS.listFeedback.loading,
    );
    await act(async () => {
      finish({
        data: [
          {
            id: 'alice',
            name: 'Alice',
            username: 'alice',
            email: 'alice@example.test',
            roleScopes: {},
            disabledAt: null,
          },
        ],
        meta: { total: 1 },
      });
      await response;
    });
  } finally {
    finish({ data: [], meta: { total: 0 } });
    vi.useRealTimers();
  }
  await waitFor(() =>
    expect(screen.getByText('Alice', { exact: true })).toBeVisible(),
  );
  expect(screen.queryByRole('status')).toBeNull();
});
