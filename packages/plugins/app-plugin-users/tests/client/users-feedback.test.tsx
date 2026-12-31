import { answerApi } from '@nocobase/app-testing/client';
import { renderSettingsClient as renderWithApp } from '../helpers/settings-client.js';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Routes, Route } from 'react-router';
import UsersPage from '../../client/pages/users/users.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';

const namespace = '@nocobase/app-plugin-users';
const namespaces = {
  [namespace]: {
    'en-US': async () => ({ default: enUS }),
    'zh-CN': async () => ({ default: zhCN }),
  },
};
const services = (app: ClientApplication) =>
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );
const userRow = {
  id: 'alice',
  name: 'Alice',
  email: 'alice@example.test',
  disabledAt: null as string | null,
  roleScopes: {},
};
const options = { data: { roleScopes: [] } };

const emptyTitle = { 'en-US': 'No data yet', 'zh-CN': '暂无数据' } as const;

describe.each([
  ['en-US', enUS],
  ['zh-CN', zhCN],
] as const)('%s', (language, copy) => {
  it.each(['users'] as const)(
    'shows the empty list and hides creation for a read-only %s list',
    async (kind) => {
      await renderWithApp(
        <Routes>
          <Route path={`/settings/${kind}`} element={<UsersPage />} />
        </Routes>,
        {
          route: `/settings/${kind}`,
          locale: language,
          namespace,
          namespaces,
          services,
          fetch: answerApi(({ path }) => {
            if (path === 'authorization/permissions')
              return { data: { unrestricted: false, permissions: [] } };
            if (path === 'users/options') return options;
            return { data: [], meta: { total: 0 } };
          }),
        },
      );
      expect((await screen.findByRole('status')).textContent).toBe(
        emptyTitle[language],
      );
      expect(
        screen.queryByRole('button', {
          name: copy.management.newUser,
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(copy.management.noMatch),
      ).not.toBeInTheDocument();
    },
  );

  it.each(['users'] as const)(
    'keeps a single creation entry for an authorized empty %s list',
    async (kind) => {
      await renderWithApp(
        <Routes>
          <Route path={`/settings/${kind}`} element={<UsersPage />} />
        </Routes>,
        {
          route: `/settings/${kind}`,
          locale: language,
          namespace,
          namespaces,
          services,
          fetch: answerApi(({ path }) => {
            if (path === 'authorization/permissions')
              return { data: { unrestricted: true, permissions: [] } };
            if (path === 'users/options') return options;
            return { data: [], meta: { total: 0 } };
          }),
        },
      );
      expect(
        await screen.findByRole('button', {
          name: copy.management.newUser,
        }),
      ).toHaveAttribute('href', `/settings/${kind}/create`);
      expect(
        screen.getAllByRole('button', {
          name: copy.management.newUser,
        }),
      ).toHaveLength(1);
      expect(screen.getByRole('status').textContent).toBe(emptyTitle[language]);
    },
  );
});

it('separates a search that matches nothing from a failed first load, and recovers from both in place', async () => {
  const user = userEvent.setup();
  let failing = true;
  let release!: () => void;
  const retried = new Promise<void>((resolve) => {
    release = resolve;
  });
  let reads = 0;
  await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: answerApi(async ({ path, query }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'users/options') return options;
      reads += 1;
      if (reads > 1 && failing) await retried;
      if (failing)
        return Response.json({ error: { message: 'down' } }, { status: 503 });
      return query.q
        ? { data: [], meta: { total: 0 } }
        : { data: [userRow], meta: { total: 1 } };
    }),
  });

  const headerActions = () =>
    screen.queryAllByRole('button', {
      name: new RegExp(
        `^(${enUS.management.newUser}|${enUS.invitations.invite})$`,
      ),
    });
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(enUS.management.loadFailed);
  expect(alert).toHaveTextContent(enUS.management.failed);
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByText(emptyTitle['en-US'])).not.toBeInTheDocument();
  expect(screen.queryByText('0 users')).not.toBeInTheDocument();
  expect(headerActions()).toHaveLength(0);
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(
    await screen.findByRole('button', { name: 'Retrying…' }),
  ).toBeDisabled();
  failing = false;
  release();
  expect(await screen.findByRole('link', { name: 'Alice' })).toBeVisible();
  expect(headerActions()).toHaveLength(2);

  const search = screen.getByRole('textbox', {
    name: enUS.management.userSearch,
  });
  await user.type(search, 'nobody');
  expect(await screen.findByText(enUS.management.noMatch)).toBeVisible();
  expect(search).toBeVisible();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByText('0 users')).not.toBeInTheDocument();
  expect(screen.queryByText(emptyTitle['en-US'])).not.toBeInTheDocument();
  expect(headerActions()).toHaveLength(2);
  await user.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(await screen.findByRole('link', { name: 'Alice' })).toBeVisible();
  expect(search).toHaveValue('');
  await waitFor(() => expect(search).toHaveFocus());
});

it.each(['disable', 'enable', 'revokeSessions'] as const)(
  'reports a completed %s action only after the server succeeds',
  async (action) => {
    let complete!: (value: unknown) => void;
    const response = new Promise((resolve) => {
      complete = resolve;
    });
    const endpoint = action;
    const calls = vi.fn(({ path }: { path: string }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'users/options') return options;
      if (path === `users/alice/${endpoint}`) return response;
      return {
        data: [
          {
            ...userRow,
            disabledAt: action === 'enable' ? '2026-10-21T00:00:00Z' : null,
          },
        ],
        meta: { total: 1 },
      };
    });
    const view = await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      fetch: answerApi(calls),
    });
    // Account actions sit in the row's "⋮" menu (T1.5).
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Actions for Alice',
        expanded: false,
      }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', {
        name: enUS.management[action],
        exact: true,
      }),
    );
    const dialog = await screen.findByRole('alertdialog');
    // Revoking sessions says it signs the account out everywhere, not only that it signs in again.
    expect(
      within(dialog).getByText(
        {
          disable: enUS.management.disableHint,
          enable: enUS.management.enableHint,
          revokeSessions: enUS.management.revokeHint,
        }[action],
      ),
    ).toBeVisible();
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: enUS.management[action],
        exact: true,
      }),
    );
    await waitFor(() =>
      expect(calls).toHaveBeenCalledWith(
        expect.objectContaining({ path: `users/alice/${endpoint}` }),
      ),
    );
    expect(view.toasts()).toHaveLength(0);
    expect(
      within(dialog).getByRole('button', { name: enUS.management.saving }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('button', { name: enUS.management.cancel }),
    ).toBeDisabled();
    complete(
      action === 'revokeSessions'
        ? { data: null }
        : {
            data: {
              ...userRow,
              disabledAt: action === 'disable' ? '2026-10-21T00:00:00Z' : null,
            },
          },
    );
    await waitFor(() =>
      expect(view.toasts()).toMatchObject([
        {
          type: 'success',
          title: enUS.management.userActionSaved[action].replace(
            '{{name}}',
            'Alice',
          ),
        },
      ]),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(
      calls.mock.calls.filter(
        ([call]) => call.path === `users/alice/${endpoint}`,
      ),
    ).toHaveLength(1);
  },
);

it('keeps a failed account action in its dialog with no success toast', async () => {
  const view = await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: answerApi(({ path }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'users/options') return options;
      if (path === 'users/alice/disable')
        return Response.json(
          { error: { code: 'FORBIDDEN', message: 'internal details' } },
          { status: 403 },
        );
      return { data: [userRow], meta: { total: 1 } };
    }),
  });
  await userEvent.click(
    await screen.findByRole('button', {
      name: 'Actions for Alice',
      expanded: false,
    }),
  );
  await userEvent.click(
    await screen.findByRole('menuitem', { name: 'Disable', exact: true }),
  );
  const dialog = await screen.findByRole('alertdialog');
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Disable', exact: true }),
  );
  expect(await within(dialog).findByText(enUS.management.denied)).toBeVisible();
  expect(view.toasts()).toHaveLength(0);
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled();
  expect(screen.queryByText('internal details')).not.toBeInTheDocument();
});

it('explains a refused precondition by its reason, offers no repeat of the refused request and forgets it when the dialog reopens', async () => {
  let disableRequests = 0;
  await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: answerApi(({ path }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'users/options') return options;
      if (path === 'users/alice/disable') {
        disableRequests += 1;
        return Response.json(
          {
            error: {
              code: 400,
              status: 'FAILED_PRECONDITION',
              reason: 'LAST_ASSIGNMENT',
              domain: 'authorization',
              message: 'internal details',
            },
          },
          { status: 400 },
        );
      }
      return { data: [userRow], meta: { total: 1 } };
    }),
  });
  const openDisable = async () => {
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Alice' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Disable', exact: true }),
    );
    return screen.findByRole('alertdialog');
  };
  let dialog = await openDisable();
  await userEvent.click(
    within(dialog).getByRole('button', { name: 'Disable', exact: true }),
  );
  expect(
    await within(dialog).findByText(enUS.management.errors.lastAssignment),
  ).toBeVisible();
  expect(
    within(dialog).queryByText(enUS.management.invalidRequest),
  ).not.toBeInTheDocument();
  // Nothing in the dialog can change the refusal, so confirming again is off rather than resending the same request.
  const confirm = within(dialog).getByRole('button', {
    name: 'Disable',
    exact: true,
  });
  expect(confirm).toBeDisabled();
  await userEvent.click(confirm);
  expect(disableRequests).toBe(1);
  expect(
    within(dialog).getByText(enUS.management.errors.lastAssignment),
  ).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
  dialog = await openDisable();
  expect(
    within(dialog).queryByText(enUS.management.errors.lastAssignment),
  ).not.toBeInTheDocument();
  expect(
    within(dialog).getByRole('button', { name: 'Disable', exact: true }),
  ).toBeEnabled();
});

it('resets a password from the row menu and offers Delete only when deletion is configured', async () => {
  const user = userEvent.setup();
  let deletionEnabled = false;
  const calls = vi.fn(({ path }: { path: string }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options')
      return {
        data: {
          roleScopes: [],
          deletionEnabled,
          passwordPolicy: { minLength: 8, maxLength: 128 },
        },
      };
    if (path === 'users/alice/resetPassword' || path === 'users/alice')
      return new Response(null, { status: 204 });
    return { data: [userRow], meta: { total: 1 } };
  });
  const view = await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  const menu = await screen.findByRole('button', { name: 'Actions for Alice' });
  await user.click(menu);
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).not.toContain(enUS.management.delete);
  await user.click(
    screen.getByRole('menuitem', { name: enUS.management.resetPassword }),
  );
  const dialog = await screen.findByRole('alertdialog');
  expect(within(dialog).getByText('Use 8 to 128 characters.')).toBeVisible();
  const confirm = within(dialog).getByRole('button', {
    name: enUS.management.resetPassword,
  });
  await user.click(confirm);
  expect(within(dialog).getByText(enUS.management.required)).toBeVisible();
  const password = within(dialog).getByLabelText(enUS.management.newPassword);
  // Eight characters only with the spaces the server trims: refused here, before anything is sent.
  await user.type(password, '  short ');
  await user.click(confirm);
  expect(password).toHaveAttribute('aria-invalid', 'true');
  expect(
    calls.mock.calls.some(
      ([call]) => call.path === 'users/alice/resetPassword',
    ),
  ).toBe(false);
  await user.clear(password);
  await user.type(password, 'NewPassword456!');
  await user.click(
    within(dialog).getByRole('button', { name: enUS.management.showPassword }),
  );
  expect(password).toHaveAttribute('type', 'text');
  await user.click(confirm);
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'users/alice/resetPassword',
        json: { password: 'NewPassword456!' },
      }),
    ),
  );
  await waitFor(() =>
    expect(view.toasts()).toMatchObject([
      { type: 'success', title: 'Reset the password of "Alice"' },
    ]),
  );

  // With deletion configured, Delete is the menu's last, destructive action and asks first.
  view.unmount();
  deletionEnabled = true;
  await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Actions for Alice' }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: enUS.management.delete }),
  );
  const confirmDelete = await screen.findByRole('alertdialog');
  await user.click(
    within(confirmDelete).getByRole('button', {
      name: enUS.management.delete,
    }),
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'DELETE',
        path: 'users/alice',
        query: { confirm: 'true' },
      }),
    ),
  );
});

it('lists open invitations and revokes one after confirming', async () => {
  const user = userEvent.setup();
  let invitations = [
    {
      id: 'inv-1',
      email: 'carol@example.test',
      status: 'pending',
      invitedBy: { id: 'someone-else', name: 'Ann' },
      roleScopes: {},
      data: {},
      summary: [],
      expiresAt: '2026-12-18T00:00:00.000Z',
      sentAt: null,
      locale: null,
      createdAt: '2026-12-11T00:00:00.000Z',
    },
  ];
  const calls = vi.fn(({ path, method }: { path: string; method: string }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return options;
    if (path === 'users/invitations')
      return { data: invitations, meta: { total: invitations.length } };
    if (path === 'users/invitations/inv-1' && method === 'DELETE') {
      invitations = [];
      return new Response(null, { status: 204 });
    }
    return { data: [userRow], meta: { total: 1 } };
  });
  await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    answerInvitations: true,
    fetch: answerApi(calls),
  });
  expect(
    await screen.findByRole('heading', { name: 'Invitations (1)' }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', {
      name: 'Actions for the invitation to carol@example.test',
    }),
  );
  // Someone else's invitation: its link stays with its inviter.
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual([enUS.invitations.resend, enUS.invitations.revoke]);
  await user.click(
    screen.getByRole('menuitem', { name: enUS.invitations.revoke }),
  );
  const dialog = await screen.findByRole('alertdialog');
  await user.click(
    within(dialog).getByRole('button', { name: enUS.invitations.revoke }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole('heading', { name: /Invitations/ }),
    ).not.toBeInTheDocument(),
  );
  expect(calls).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'DELETE',
      path: 'users/invitations/inv-1',
    }),
  );
});

it('retries a reset whose outcome is unknown with the password first sent, under the same key', async () => {
  const user = userEvent.setup();
  const resets: { key: string | null; body: unknown }[] = [];
  const answer = answerApi(({ path }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return options;
    return { data: [userRow], meta: { total: 1 } };
  });
  const view = await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: async (request: Request) => {
      if (!request.url.endsWith('/api/users/alice/resetPassword'))
        return answer(request);
      resets.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.json(),
      });
      // The first reset's response is lost: its outcome stays unknown.
      return resets.length === 1
        ? Response.json(
            { error: { code: 502, message: 'Bad gateway' } },
            { status: 502 },
          )
        : new Response(null, { status: 204 });
    },
  });
  await user.click(
    await screen.findByRole('button', { name: 'Actions for Alice' }),
  );
  await user.click(
    await screen.findByRole('menuitem', {
      name: enUS.management.resetPassword,
    }),
  );
  const dialog = await screen.findByRole('alertdialog');
  const password = within(dialog).getByLabelText(enUS.management.newPassword);
  await user.type(password, 'FirstPassword1!');
  const confirm = within(dialog).getByRole('button', {
    name: enUS.management.resetPassword,
  });
  await user.click(confirm);
  expect(
    await within(dialog).findByText(enUS.management.resetPasswordRetry),
  ).toBeVisible();
  // The field keeps the password that was sent and cannot be changed before the retry settles.
  expect(password).toBeDisabled();
  expect(password).toHaveValue('FirstPassword1!');
  await user.type(password, 'Changed');
  await user.click(confirm);
  await waitFor(() =>
    expect(view.toasts()).toMatchObject([
      { type: 'success', title: 'Reset the password of "Alice"' },
    ]),
  );
  expect(resets).toHaveLength(2);
  expect(resets[1]).toEqual(resets[0]);
  expect(resets[0]).toMatchObject({ body: { password: 'FirstPassword1!' } });
});

it('keeps an unconfirmed reset on its password when another action of the user is refused meanwhile', async () => {
  const user = userEvent.setup();
  const resets: { key: string | null; body: unknown }[] = [];
  const answer = answerApi(({ path }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return options;
    return { data: [userRow], meta: { total: 1 } };
  });
  const view = await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: async (request: Request) => {
      // Signing the user out is refused: the viewer lost that permission.
      if (request.url.endsWith('/api/users/alice/revokeSessions'))
        return Response.json(
          {
            error: {
              code: 403,
              status: 'PERMISSION_DENIED',
              message: 'Forbidden',
            },
          },
          { status: 403 },
        );
      if (!request.url.endsWith('/api/users/alice/resetPassword'))
        return answer(request);
      resets.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.json(),
      });
      // The reset was made, but its response is lost.
      return resets.length === 1
        ? Response.json(
            { error: { code: 502, message: 'Bad gateway' } },
            { status: 502 },
          )
        : new Response(null, { status: 204 });
    },
  });
  const menu = await screen.findByRole('button', { name: 'Actions for Alice' });
  const openAction = async (name: string) => {
    await user.click(menu);
    await user.click(await screen.findByRole('menuitem', { name }));
    return screen.findByRole('alertdialog');
  };
  const closeDialog = async (dialog: HTMLElement) => {
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
  };
  let dialog = await openAction(enUS.management.resetPassword);
  await user.type(
    within(dialog).getByLabelText(enUS.management.newPassword),
    'FirstPassword1!',
  );
  await user.click(
    within(dialog).getByRole('button', { name: enUS.management.resetPassword }),
  );
  await within(dialog).findByText(enUS.management.resetPasswordRetry);
  await closeDialog(dialog);
  dialog = await openAction(enUS.management.revokeSessions);
  await user.click(
    within(dialog).getByRole('button', {
      name: enUS.management.revokeSessions,
    }),
  );
  await within(dialog).findByRole('alert');
  await closeDialog(dialog);
  // The reset is still unconfirmed: reopened, it shows the password it was sent with, locked for its retry.
  dialog = await openAction(enUS.management.resetPassword);
  const password = within(dialog).getByLabelText(enUS.management.newPassword);
  expect(password).toHaveValue('FirstPassword1!');
  expect(password).toBeDisabled();
  await user.click(
    within(dialog).getByRole('button', { name: enUS.management.resetPassword }),
  );
  await waitFor(() =>
    expect(view.toasts()).toMatchObject([
      { type: 'success', title: 'Reset the password of "Alice"' },
    ]),
  );
  expect(resets).toHaveLength(2);
  expect(resets[1]).toEqual(resets[0]);
});

it('lets the password be edited again once a retried reset is refused by the password rules', async () => {
  const user = userEvent.setup();
  const resets: { key: string | null; body: unknown }[] = [];
  const answer = answerApi(({ path }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return options;
    return { data: [userRow], meta: { total: 1 } };
  });
  const view = await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: async (request: Request) => {
      if (!request.url.endsWith('/api/users/alice/resetPassword'))
        return answer(request);
      resets.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.json(),
      });
      // The first response is lost; the retry reaches the server, which refuses the password under its current rules.
      if (resets.length === 1)
        return Response.json(
          { error: { code: 502, message: 'Bad gateway' } },
          { status: 502 },
        );
      if (resets.length === 2)
        return Response.json(
          {
            error: {
              code: 400,
              status: 'INVALID_ARGUMENT',
              reason: 'PASSWORD_TOO_SHORT',
              domain: 'authentication',
              message: 'internal details',
            },
          },
          { status: 400 },
        );
      return new Response(null, { status: 204 });
    },
  });
  await user.click(
    await screen.findByRole('button', { name: 'Actions for Alice' }),
  );
  await user.click(
    await screen.findByRole('menuitem', {
      name: enUS.management.resetPassword,
    }),
  );
  const dialog = await screen.findByRole('alertdialog');
  const password = within(dialog).getByLabelText(enUS.management.newPassword);
  const confirm = within(dialog).getByRole('button', {
    name: enUS.management.resetPassword,
  });
  await user.type(password, 'Rejected1234');
  await user.click(confirm);
  await within(dialog).findByText(enUS.management.resetPasswordRetry);
  expect(password).toBeDisabled();
  await user.click(confirm);
  expect(
    await within(dialog).findByText(enUS.management.passwordPolicy),
  ).toBeVisible();
  await waitFor(() => expect(password).toBeEnabled());
  expect(
    within(dialog).queryByText(enUS.management.resetPasswordRetry),
  ).not.toBeInTheDocument();
  await user.clear(password);
  await user.type(password, 'LongEnough123!');
  await user.click(confirm);
  await waitFor(() =>
    expect(view.toasts()).toMatchObject([
      { type: 'success', title: 'Reset the password of "Alice"' },
    ]),
  );
  expect(resets.map((reset) => reset.body)).toEqual([
    { password: 'Rejected1234' },
    { password: 'Rejected1234' },
    { password: 'LongEnough123!' },
  ]);
  expect(resets[1]?.key).toBe(resets[0]?.key);
  expect(resets[2]?.key).not.toBe(resets[0]?.key);
});

it('resets the password while another action of the user is still unconfirmed', async () => {
  const user = userEvent.setup();
  const resets: unknown[] = [];
  const answer = answerApi(({ path }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return options;
    return { data: [userRow], meta: { total: 1 } };
  });
  await renderWithApp(<UsersPage />, {
    route: '/settings/users',
    namespace,
    namespaces,
    services,
    fetch: async (request: Request) => {
      // Revoking sessions loses its response, so its outcome stays unknown.
      if (request.url.endsWith('/api/users/alice/revokeSessions'))
        return Response.json(
          { error: { code: 502, message: 'Bad gateway' } },
          { status: 502 },
        );
      if (request.url.endsWith('/api/users/alice/resetPassword')) {
        resets.push(await request.json());
        return new Response(null, { status: 204 });
      }
      return answer(request);
    },
  });
  const menu = await screen.findByRole('button', { name: 'Actions for Alice' });
  await user.click(menu);
  await user.click(
    await screen.findByRole('menuitem', {
      name: enUS.management.revokeSessions,
    }),
  );
  let dialog = await screen.findByRole('alertdialog');
  await user.click(
    within(dialog).getByRole('button', {
      name: enUS.management.revokeSessions,
    }),
  );
  await within(dialog).findByText(enUS.management.failed);
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
  await user.click(menu);
  await user.click(
    await screen.findByRole('menuitem', {
      name: enUS.management.resetPassword,
    }),
  );
  dialog = await screen.findByRole('alertdialog');
  const password = within(dialog).getByLabelText(enUS.management.newPassword);
  await user.type(password, 'NewPassword456!');
  await user.click(
    within(dialog).getByRole('button', { name: enUS.management.resetPassword }),
  );
  // Each action keeps its own submission, so the unconfirmed revoke does not hold back the reset.
  await waitFor(() =>
    expect(resets).toEqual([{ password: 'NewPassword456!' }]),
  );
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
});

describe('Invite users', () => {
  const roleOptions = {
    data: {
      roleScopes: [
        {
          key: 'app',
          label: 'Roles',
          selection: 'multiple',
          requiredOnCreate: false,
          defaultValue: ['member'],
          options: [{ value: 'member', label: 'Member' }],
        },
      ],
    },
  };

  it('identifies the submitted address in a batch conflict and clears the error on edit', async () => {
    const user = userEvent.setup();
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(({ path, method }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path === 'users/options') return roleOptions;
        if (path === 'users/invitations' && method === 'POST')
          return Response.json(
            {
              error: {
                code: 409,
                reason: 'USER_IDENTITY_CONFLICT',
                message: 'Conflict',
                fieldViolations: [
                  { field: 'emails.1', description: 'Conflict' },
                ],
              },
            },
            { status: 409 },
          );
        return { data: [], meta: { total: 0 } };
      }),
    });
    await user.click(
      await screen.findByRole('button', { name: enUS.invitations.invite }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const input = dialog.getByRole('textbox', {
      name: enUS.invitations.emails,
    });
    expect(input).toHaveAttribute('aria-required', 'true');
    await user.type(input, 'new@example.test, reserved@example.test');
    await user.click(
      dialog.getByRole('button', { name: enUS.invitations.send }),
    );
    expect(
      await dialog.findByText(
        `reserved@example.test — ${enUS.management.errors.emailConflict}`,
      ),
    ).toBeVisible();
    await user.clear(input);
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('asks before unsent addresses are dropped, keeps them above a failed send, and closes the results without asking', async () => {
    const user = userEvent.setup();
    let failing = true;
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(({ path, method }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path === 'users/options') return roleOptions;
        if (path === 'users/invitations' && method === 'POST')
          return failing
            ? Response.json(
                { error: { code: 400, message: 'Bad request' } },
                { status: 400 },
              )
            : {
                data: [
                  {
                    email: 'new@example.test',
                    outcome: 'invited',
                    emailSent: true,
                  },
                ],
              };
        return { data: [], meta: { total: 0 } };
      }),
    });
    const opener = await screen.findByRole('button', {
      name: enUS.invitations.invite,
    });
    await user.click(opener);
    await screen.findByRole('dialog');
    // Untouched, it closes at once.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(opener);
    const dialog = within(await screen.findByRole('dialog'));
    const input = dialog.getByRole('textbox', {
      name: enUS.invitations.emails,
    });
    await user.type(input, 'new@example.test');
    const closings = [
      () =>
        user.click(
          dialog.getByRole('button', { name: enUS.management.cancel }),
        ),
      () => user.click(dialog.getByRole('button', { name: 'Close' })),
      () => user.keyboard('{Escape}'),
      () => user.click(document.querySelector('[data-slot=dialog-overlay]')!),
    ];
    for (const close of closings) {
      await close();
      const asked = within(await screen.findByRole('alertdialog'));
      await user.click(
        asked.getByRole('button', { name: enUS.management.keepEditing }),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(input).toHaveValue('new@example.test');
    }
    const send = dialog.getByRole('button', { name: enUS.invitations.send });
    await user.click(send);
    const alert = await dialog.findByRole('alert');
    expect(
      alert.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(input).toHaveValue('new@example.test');
    failing = false;
    await user.click(send);
    await dialog.findByRole('list', { name: enUS.invitations.results });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('refuses more than 50 addresses or an address over 255 characters before sending', async () => {
    const user = userEvent.setup();
    const posts: unknown[] = [];
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(({ path, method, json }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path === 'users/options') return roleOptions;
        if (path === 'users/invitations' && method === 'POST') {
          posts.push(json);
          return { data: [] };
        }
        return { data: [], meta: { total: 0 } };
      }),
    });
    await user.click(
      await screen.findByRole('button', { name: enUS.invitations.invite }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const input = dialog.getByRole('textbox', {
      name: enUS.invitations.emails,
    });
    const send = dialog.getByRole('button', { name: enUS.invitations.send });
    await user.click(input);
    await user.paste(
      Array.from({ length: 51 }, (_, i) => `u${i}@example.test`).join(', '),
    );
    await user.click(send);
    expect(
      await dialog.findByText('Invite at most 50 addresses at once.'),
    ).toBeVisible();
    const long = `${'a'.repeat(250)}@example.test`;
    await user.clear(input);
    await user.paste(long);
    await user.click(send);
    expect(
      await dialog.findByText(`Not valid email addresses: ${long}`),
    ).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  it('waits for the roles before a viewer who cannot assign roles may invite, offers a retry, and then explains a required role', async () => {
    let optionsAnswer: () => unknown = () =>
      Response.json(
        { error: { code: 500, message: 'Unavailable' } },
        { status: 500 },
      );
    const posts: unknown[] = [];
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(({ path, method, json }) => {
        if (path === 'authorization/permissions')
          return {
            data: {
              unrestricted: false,
              permissions: [
                {
                  resource: { type: 'resource', id: 'users' },
                  actions: ['view', 'invite'],
                },
              ],
            },
          };
        if (path === 'users/options') return optionsAnswer();
        if (path === 'users/invitations' && method === 'POST') {
          posts.push(json);
          return { data: [] };
        }
        return { data: [], meta: { total: 0 } };
      }),
    });
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: enUS.invitations.invite }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const send = dialog.getByRole('button', { name: enUS.invitations.send });
    await user.type(
      dialog.getByRole('textbox', { name: enUS.invitations.emails }),
      'new@example.test',
    );
    // The roles failed to load: whether one is required is unknown, so nothing can be sent yet.
    const retry = await dialog.findByRole('button', {
      name: enUS.management.retry,
    });
    expect(send).toBeDisabled();
    optionsAnswer = () => ({
      data: {
        roleScopes: [
          { ...roleOptions.data.roleScopes[0], requiredOnCreate: true },
        ],
      },
    });
    await user.click(retry);
    expect(
      await dialog.findByText(enUS.invitations.assignRoleRequired),
    ).toBeVisible();
    expect(send).toBeDisabled();
    expect(posts).toHaveLength(0);
  });

  it('explains that nobody can be invited when a role is required and the viewer cannot assign roles', async () => {
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(({ path }) => {
        if (path === 'authorization/permissions')
          return {
            data: {
              unrestricted: false,
              permissions: [
                {
                  resource: { type: 'resource', id: 'users' },
                  actions: ['view', 'invite'],
                },
              ],
            },
          };
        if (path === 'users/options')
          return {
            data: {
              roleScopes: [
                { ...roleOptions.data.roleScopes[0], requiredOnCreate: true },
              ],
            },
          };
        return { data: [], meta: { total: 0 } };
      }),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: enUS.invitations.invite }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      await dialog.findByText(enUS.invitations.assignRoleRequired),
    ).toBeVisible();
    expect(
      dialog.getByRole('button', { name: enUS.invitations.send }),
    ).toBeDisabled();
  });

  it('waits for the role options before sending, and offers a retry when they fail', async () => {
    const user = userEvent.setup();
    let optionsAnswer: () => unknown = () =>
      Response.json(
        { error: { code: 500, message: 'Unavailable' } },
        { status: 500 },
      );
    const calls = vi.fn(
      ({ path, method }: { path: string; method: string }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path === 'users/options') return optionsAnswer();
        if (path === 'users/invitations' && method === 'POST')
          return {
            data: [
              {
                email: 'frank@example.test',
                outcome: 'invited',
                invitationId: 'inv-9',
                emailSent: true,
              },
            ],
          };
        if (path === 'users/invitations')
          return { data: [], meta: { total: 0 } };
        return { data: [userRow], meta: { total: 1 } };
      },
    );
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(calls),
    });
    await user.click(
      await screen.findByRole('button', { name: enUS.invitations.invite }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByRole('textbox', { name: enUS.invitations.emails }),
      'frank@example.test',
    );
    const send = within(dialog).getByRole('button', {
      name: enUS.invitations.send,
    });
    expect(
      await within(dialog).findByText(enUS.management.failed),
    ).toBeVisible();
    expect(send).toBeDisabled();
    optionsAnswer = () => roleOptions;
    await user.click(
      within(dialog).getByRole('button', { name: enUS.management.retry }),
    );
    await waitFor(() => expect(send).toBeEnabled());
    await user.click(send);
    await waitFor(() =>
      expect(calls).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          path: 'users/invitations',
          json: {
            emails: ['frank@example.test'],
            roleScopes: { app: ['member'] },
          },
        }),
      ),
    );
  });

  it('offers the original inviter Resend and a new link only while they may give the roles', async () => {
    const user = userEvent.setup();
    const invitation = (
      id: string,
      email: string,
      inviter: string,
      roleScopes: Record<string, string[]>,
    ) => ({
      id,
      email,
      status: 'pending',
      invitedBy: { id: inviter, name: inviter },
      roleScopes,
      data: {},
      summary: [],
      expiresAt: '2026-12-18T00:00:00.000Z',
      sentAt: null,
      locale: null,
      createdAt: '2026-12-11T00:00:00.000Z',
    });
    // The signed-in user of the test helper may invite but not assign roles.
    const me = 'settings-test-user';
    const invitations = [
      invitation('own-roles', 'own-roles@example.test', me, {
        app: ['member'],
      }),
      invitation('own-plain', 'own-plain@example.test', me, {}),
      invitation('other-roles', 'other-roles@example.test', 'someone', {
        app: ['member'],
      }),
    ];
    await renderWithApp(<UsersPage />, {
      route: '/settings/users',
      namespace,
      namespaces,
      services,
      answerInvitations: true,
      fetch: answerApi(({ path }) => {
        if (path === 'authorization/permissions')
          return {
            data: {
              unrestricted: false,
              permissions: [
                {
                  resource: { type: 'resource', id: 'users' },
                  actions: ['view', 'invite'],
                },
              ],
            },
          };
        if (path === 'users/options') return roleOptions;
        if (path === 'users/invitations')
          return { data: invitations, meta: { total: invitations.length } };
        return { data: [userRow], meta: { total: 1 } };
      }),
    });
    const menuOf = async (email: string) => {
      await user.click(
        await screen.findByRole('button', {
          name: `Actions for the invitation to ${email}`,
        }),
      );
      const items = (await screen.findAllByRole('menuitem')).map(
        (item) => item.textContent,
      );
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      );
      return items;
    };
    expect(await menuOf('own-roles@example.test')).toEqual([
      enUS.invitations.revoke,
    ]);
    expect(await menuOf('own-plain@example.test')).toEqual([
      enUS.invitations.newLink,
      enUS.invitations.resend,
      enUS.invitations.revoke,
    ]);
    expect(await menuOf('other-roles@example.test')).toEqual([
      enUS.invitations.revoke,
    ]);
  });
});
