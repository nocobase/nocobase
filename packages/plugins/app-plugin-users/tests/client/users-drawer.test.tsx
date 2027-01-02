import { FeedbackForm } from '../../client/components/feedback-form.js';
import { RouteDialog } from '../../client/components/route-dialog.js';
import { RouteDrawer } from '../../client/components/route-drawer.js';
import { renderSettingsClient as renderWithApp } from '../helpers/settings-client.js';
import { answerApi } from '@nocobase/app-testing/client';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet, Routes, Route, useLocation } from 'react-router';
import { expect, it, vi } from 'vitest';
import UsersPage from '../../client/pages/users/users.js';
import UserDetail from '../../client/pages/users/user-detail.js';
import UserForm from '../../client/pages/users/user-form.js';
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
const original = {
  id: 'alice',
  name: 'Alice',
  username: 'alice',
  email: 'alice@example.test',
  disabledAt: null,
  roleScopes: {},
};
// Role scopes added beside Application for one test; each test that sets it puts it back.
let extraScopes: unknown[] = [];
const search = '?q=Ali&status=enabled&page=2&pageSize=20&order=desc';
function Location() {
  const location = useLocation();
  return (
    <output data-testid='location'>
      {location.pathname}
      {location.search}
    </output>
  );
}
function Pages({ base }: { readonly base: string }) {
  return (
    <>
      <Routes>
        <Route path={base} element={<UsersPage />}>
          <Route path='create' element={<UserForm />} />
          <Route path=':userId' element={<UserDetail />} />
          <Route path=':userId/edit' element={<UserForm />} />
        </Route>
        <Route path='*' element={<h1>Fallback home</h1>} />
      </Routes>
      <Location />
    </>
  );
}
async function renderUsers(
  base: string,
  child = '',
  unrestricted = true,
  withRole = false,
  actions: string[] = [],
  initialRoles: Record<string, string[]> = {},
  requiredRole = false,
  defaultRole = false,
) {
  let current = { ...original, roleScopes: initialRoles };
  let roleFailure = false;
  const calls = vi.fn(
    ({
      path,
      method,
      json,
    }: {
      path: string;
      method: string;
      json?: {
        name?: string;
        username?: string;
        email?: string;
        roleScopes?: Record<string, string[]>;
      };
    }) => {
      if (path === 'authorization/permissions')
        return {
          data: {
            unrestricted,
            permissions: actions.length
              ? [{ resource: { type: 'resource', id: 'users' }, actions }]
              : [],
          },
        };
      if (path === 'users/options')
        return {
          data: {
            roleScopes: withRole
              ? [
                  {
                    key: 'app',
                    label: 'Application',
                    selection: 'multiple',
                    requiredOnCreate: requiredRole,
                    ...(defaultRole ? { defaultValue: ['member'] } : {}),
                    options: [
                      { value: 'member', label: 'Member' },
                      { value: 'sales', label: 'Sales team' },
                      { value: 'finance', label: 'Finance team' },
                      {
                        value: 'root',
                        label: 'System administrator',
                        assignable: false,
                        removable: false,
                      },
                    ],
                  },
                  ...extraScopes,
                ]
              : [],
          },
        };
      if (path === 'users/alice') {
        if (method === 'PATCH') {
          if (roleFailure)
            return Response.json(
              {
                error: {
                  code: 'INTERNAL_SERVER_ERROR',
                  message: 'Unavailable',
                },
              },
              { status: 500 },
            );
          current = {
            ...current,
            ...json,
            roleScopes: { ...current.roleScopes, ...json?.roleScopes },
          };
        }
        return { data: current };
      }
      return { data: [current], meta: { total: 41 } };
    },
  );
  const view = await renderWithApp(<Pages base={base} />, {
    route: `${base}${child}${search}`,
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  return {
    ...view,
    calls,
    failRole: () => {
      roleFailure = true;
    },
  };
}

async function selectSales(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole('combobox', { name: 'Application', exact: true }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Sales team', exact: true }),
  );
  await user.keyboard('{Escape}');
}

it.each(['/users', '/settings/users'])(
  'opens name editing in a drawer with inline account actions and cancels to the same list at %s',
  async (base) => {
    const user = userEvent.setup();
    await renderUsers(base);
    const edit = await screen.findByRole('link', {
      name: 'Alice',
      exact: true,
    });
    expect(edit).toHaveAttribute('href', `${base}/alice/edit${search}`);
    // Account actions sit in the row's "⋮" menu, not as buttons on the row (T1.5).
    expect(
      screen.queryByRole('button', { name: 'Disable', exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit Alice' }),
    ).not.toBeInTheDocument();
    const menu = await screen.findByRole('button', {
      name: 'Actions for Alice',
      expanded: false,
    });
    await user.click(menu);
    expect(
      (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
    ).toEqual(['Edit', 'Disable', 'Reset password', 'Revoke sessions']);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menu).toHaveFocus());
    if (base === '/users') {
      edit.focus();
      await user.keyboard('{Enter}');
    } else await user.click(edit);
    const panel = await screen.findByRole('dialog', { name: 'Edit user' });
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(panel).toHaveAttribute('data-presentation', 'drawer');
    const name = await within(panel).findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveFocus());
    await user.click(
      within(panel).getByRole('button', { name: 'Cancel', exact: true }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('location')).toHaveTextContent(
      `${base}${search}`,
    );
    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: enUS.management.userSearch }),
      ).toHaveFocus(),
    );
    expect(screen.queryByText('Fallback home')).not.toBeInTheDocument();
  },
);

it.each(['/users', '/settings/users'])(
  'validates and saves profile fields from the sole fixed-footer Save at %s',
  async (base) => {
    const user = userEvent.setup();
    const view = await renderUsers(base, '/alice/edit');
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveValue('Alice'));
    const save = screen.getByRole('button', { name: 'Save', exact: true });
    expect(
      save.closest('[data-slot="route-overlay-footer"]'),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.click(save);
    expect(await screen.findByText(enUS.management.required)).toBeVisible();
    expect(
      view.calls.mock.calls.filter(([call]) => call.method === 'PATCH'),
    ).toHaveLength(0);
    await user.type(name, 'Alice updated');
    const form = name.closest('form')!;
    expect(save).toHaveProperty('form', form);
    fireEvent.submit(form);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(view.toasts()).toHaveLength(1);
    expect(view.calls).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'users/alice',
        method: 'PATCH',
        json: { name: 'Alice updated' },
      }),
    );
    // Refreshing remounts cells; permission loading can replace the name span with a link.
    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(table).toHaveAttribute('aria-busy', 'false');
      const row = within(table).getByRole('row', {
        name: /alice@example\.test/u,
      });
      const updated = within(row).getByRole('link', {
        name: 'Alice updated',
        exact: true,
      });
      expect(updated).toBeVisible();
      expect(updated).toHaveAttribute('href', `${base}/alice/edit${search}`);
    });
    expect(screen.getByTestId('location')).toHaveTextContent(
      `${base}${search}`,
    );
  },
);

it('sends only the changed profile fields, so a second open tab cannot revert a concurrent edit', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/alice/edit');
  const username = await screen.findByRole('textbox', { name: 'Username' });
  await waitFor(() => expect(username).toHaveValue('alice'));
  await user.clear(username);
  await user.type(username, 'alice.two');
  const form = username.closest('form')!;
  fireEvent.submit(form);
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.calls).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'users/alice',
      method: 'PATCH',
      json: { username: 'alice.two' },
    }),
  );
});
it('redirects legacy URLs and uses a searchable multi-select with one Save for both drafts', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/alice', true, true);
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await waitFor(() => expect(name).toHaveValue('Alice'));
  expect(screen.getByTestId('location')).toHaveTextContent(
    `/users/alice/edit${search}`,
  );
  expect(
    screen.getAllByRole('button', { name: 'Save', exact: true }),
  ).toHaveLength(1);
  await user.type(name, ' updated');
  await user.click(
    screen.getByRole('combobox', { name: 'Application', exact: true }),
  );
  const searchRoles = await screen.findByRole('combobox', {
    name: enUS.management.searchRoles,
  });
  await user.type(searchRoles, 'Sales');
  expect(
    await screen.findByRole('option', { name: 'Sales team' }),
  ).toBeVisible();
  expect(
    screen.queryByRole('option', { name: 'Finance team' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('option', { name: 'Sales team' }));
  await user.keyboard('{Escape}');
  expect(
    screen.getByRole('combobox', { name: 'Application', exact: true }),
  ).toHaveTextContent('Sales team');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.calls).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'users/alice',
      method: 'PATCH',
      json: {
        name: 'Alice updated',
        roleScopes: { app: ['sales'] },
      },
    }),
  );
  expect(
    view.calls.mock.calls.filter(([call]) =>
      ['PATCH', 'PUT'].includes(call.method),
    ),
  ).toHaveLength(1);
});

it('retains both drafts on failed unified save and keeps one discard guard', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/alice/edit', true, true);
  view.failRole();
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await waitFor(() => expect(name).toHaveValue('Alice'));
  await user.type(name, ' draft');
  await selectSales(user);
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  // A 500 leaves the result unknown: the form says so and offers the same save again.
  expect(await screen.findByText(enUS.management.outcomeUnknown)).toBeVisible();
  expect(screen.queryByText(enUS.management.failed)).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Retry', exact: true }),
  ).toBeVisible();
  expect(name).toHaveValue('Alice draft');
  expect(
    screen.getByRole('combobox', { name: 'Application', exact: true }),
  ).toHaveTextContent('Sales team');
  expect(view.toasts()).toHaveLength(0);
  await user.click(screen.getByRole('button', { name: 'Close', exact: true }));
  const confirm = await screen.findByRole('alertdialog');
  await user.click(
    within(confirm).getByRole('button', { name: 'Keep editing', exact: true }),
  );
  expect(name).toHaveValue('Alice draft');
  await user.click(screen.getByRole('button', { name: 'Close', exact: true }));
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Discard changes',
      exact: true,
    }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

it('opens the user read-only from the list for a viewer who may only see users', async () => {
  const user = userEvent.setup();
  await renderUsers('/users', '', false, true, ['view']);
  await user.click(await screen.findByRole('link', { name: 'Alice' }));
  const panel = await screen.findByRole('dialog', { name: 'User details' });
  const name = await within(panel).findByRole('textbox', { name: 'Name' });
  expect(name).toHaveValue('Alice');
  expect(name).toBeDisabled();
  expect(
    await within(panel).findByRole('combobox', { name: 'Application' }),
  ).toBeDisabled();
  expect(
    within(panel).queryByRole('button', { name: 'Save' }),
  ).not.toBeInTheDocument();
  await user.click(
    within(panel)
      .getAllByRole('button', { name: 'Close' })
      .find((button) => button.closest('[data-slot="route-overlay-footer"]'))!,
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(
    screen.queryByRole('button', { name: 'Actions for Alice' }),
  ).not.toBeInTheDocument();
});

it('lets role-only managers save only roleScopes and prevents protected role selection', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '', false, true, [
    'view',
    'assignRole',
  ]);
  const edit = await screen.findByRole('link', {
    name: 'Alice',
    exact: true,
  });
  // Assigning roles is editing: the row's menu offers Edit and none of the account actions.
  await user.click(
    await screen.findByRole('button', {
      name: 'Actions for Alice',
      expanded: false,
    }),
  );
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual(['Edit']);
  await user.keyboard('{Escape}');
  await user.click(edit);
  expect(await screen.findByRole('textbox', { name: 'Name' })).toBeDisabled();
  await user.click(
    await screen.findByRole('combobox', { name: 'Application', exact: true }),
  );
  expect(
    await screen.findByRole('option', { name: 'System administrator' }),
  ).toHaveAttribute('aria-disabled', 'true');
  await user.click(screen.getByRole('option', { name: 'Sales team' }));
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.calls).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: { roleScopes: { app: ['sales'] } },
    }),
  );
});

it('blocks closing and duplicate submission until the unified save completes', async () => {
  const user = userEvent.setup();
  let current = { ...original };
  let complete!: (value: unknown) => void;
  const pending = new Promise((resolve) => {
    complete = resolve;
  });
  const calls = vi.fn(({ path, method }: { path: string; method: string }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return { data: { roleScopes: [] } };
    if (path === 'users/alice' && method === 'PATCH') return pending;
    if (path === 'users/alice') return { data: current };
    return { data: [current], meta: { total: 41 } };
  });
  const view = await renderWithApp(<Pages base='/users' />, {
    route: `/users/alice/edit${search}`,
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await waitFor(() => expect(name).toHaveValue('Alice'));
  await user.type(name, ' changed');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(name).toBeDisabled());
  expect(
    await screen.findByRole('button', { name: enUS.management.saving }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Cancel', exact: true }),
  ).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Close', exact: true }));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(view.toasts()).toHaveLength(0);
  current = { ...original, name: 'Alice changed' };
  complete({ data: current });
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(
    calls.mock.calls.filter(([call]) => call.method === 'PATCH'),
  ).toHaveLength(1);
});

it('preserves protected and unknown assignments and confirms actual removals before the one Save', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/alice/edit', true, true, [], {
    app: ['root', 'sales', 'legacy-role'],
    external: ['retained'],
  });
  const picker = await screen.findByRole('combobox', {
    name: 'Application',
    exact: true,
  });
  expect(picker).toHaveTextContent('legacy-role');
  await user.click(picker);
  expect(
    await screen.findByRole('option', { name: 'System administrator' }),
  ).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('option', { name: 'legacy-role' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await user.click(screen.getByRole('option', { name: 'Sales team' }));
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  const confirm = await screen.findByRole('alertdialog');
  expect(confirm).toHaveTextContent('Sales team');
  expect(
    view.calls.mock.calls.filter(([call]) => call.method === 'PATCH'),
  ).toHaveLength(0);
  await user.click(
    within(confirm).getByRole('button', { name: 'Save', exact: true }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.calls).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: expect.objectContaining({
        roleScopes: { app: ['root', 'legacy-role'] },
      }),
    }),
  );
});

it('treats an empty single role as no role: choosing one removes nothing and only the change is sent', async () => {
  extraScopes = [
    {
      key: 'department',
      label: 'Department',
      selection: 'single',
      requiredOnCreate: false,
      options: [
        { value: 'north', label: 'North office' },
        { value: 'south', label: 'South office' },
      ],
    },
  ];
  try {
    const user = userEvent.setup();
    const view = await renderUsers('/users', '/alice/edit', true, true, [], {
      app: ['sales'],
      department: '' as unknown as string[],
    });
    const picker = await screen.findByRole('combobox', {
      name: 'Department',
      exact: true,
    });
    await user.click(picker);
    await user.click(
      await screen.findByRole('option', { name: 'North office' }),
    );
    await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    // No "remove roles" confirmation came up for the empty value.
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(view.calls).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        json: expect.objectContaining({ roleScopes: { department: 'north' } }),
      }),
    );
  } finally {
    extraScopes = [];
  }
});

it('focuses and describes the required role dropdown when creating without a role', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/create', true, true, [], {}, true);
  const name = await screen.findByRole('textbox', { name: 'Name' });
  const email = screen.getByRole('textbox', { name: 'Email' });
  const password = screen.getByLabelText(enUS.management.password, {
    exact: false,
  });
  for (const control of [name, email, password])
    expect(control).toHaveAttribute('aria-required', 'true');
  await user.type(name, 'New user');
  await user.type(email, 'new@example.test');
  await user.type(password, 'long-enough-password');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  const roles = screen.getByRole('combobox', {
    name: 'Application',
    exact: true,
  });
  await waitFor(() => expect(roles).toHaveFocus());
  expect(roles).toHaveAttribute('aria-invalid', 'true');
  expect(roles).toHaveAccessibleDescription(enUS.management.required);
  expect(roles).toHaveAttribute('aria-required', 'true');
  expect(
    view.calls.mock.calls.filter(([call]) => call.method === 'POST'),
  ).toHaveLength(0);
  // Opened directly, the New user form uses the list's read of the role scopes instead of reading them again.
  expect(
    view.calls.mock.calls.filter(([call]) => call.path === 'users/options'),
  ).toHaveLength(1);
});

it('marks only the creation-required role as required and puts a username conflict on Username', async () => {
  const user = userEvent.setup();
  const view = await renderUsers(
    '/users',
    '/alice/edit',
    true,
    true,
    [],
    {},
    true,
  );
  expect(
    await screen.findByRole('combobox', { name: 'Application', exact: true }),
  ).not.toHaveAttribute('aria-required');
  const answer = view.calls.getMockImplementation()!;
  view.calls.mockImplementation((call) =>
    call.method === 'PATCH'
      ? Response.json(
          {
            error: {
              code: 409,
              status: 'ALREADY_EXISTS',
              reason: 'USER_USERNAME_CONFLICT',
              domain: 'authentication',
              message: 'internal details',
            },
          },
          { status: 409 },
        )
      : answer(call),
  );
  const username = screen.getByRole('textbox', { name: 'Username' });
  await user.clear(username);
  await user.type(username, 'bob');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(username).toHaveFocus());
  expect(username).toHaveAccessibleDescription(
    `${enUS.management.errors.usernameConflict} ${enUS.management.usernameHint}`,
  );
  expect(screen.getByRole('textbox', { name: 'Email' })).not.toHaveAttribute(
    'aria-invalid',
    'true',
  );
});

async function fillNewUser(
  user: ReturnType<typeof userEvent.setup>,
  username: string,
) {
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), '张三');
  await user.type(screen.getByRole('textbox', { name: 'Username' }), username);
  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'zhang@example.test' },
  });
  fireEvent.change(
    screen.getByLabelText(enUS.management.password, { exact: false }),
    {
      target: { value: 'long-enough-password' },
    },
  );
}

it('states the username rule and refuses a username that breaks it before sending', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/create');
  await fillNewUser(user, 'zhang-san');
  const username = screen.getByRole('textbox', { name: 'Username' });
  expect(username).toHaveAccessibleDescription(enUS.management.usernameHint);
  for (const [value, message] of [
    ['zhang-san', enUS.management.errors.usernameCharacters],
    ['张三', enUS.management.errors.usernameCharacters],
    ['ab', enUS.management.errors.usernameLength],
  ] as const) {
    await user.clear(username);
    await user.type(username, value);
    await user.click(
      screen.getByRole('button', { name: 'Create', exact: true }),
    );
    await waitFor(() => expect(username).toHaveFocus());
    expect(username).toHaveAttribute('aria-invalid', 'true');
    expect(username).toHaveAccessibleDescription(
      `${message} ${enUS.management.usernameHint}`,
    );
  }
  expect(
    view.calls.mock.calls.filter(([call]) => call.method === 'POST'),
  ).toHaveLength(0);
  await user.clear(username);
  await user.type(username, 'zhangsan');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(view.calls).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: 'users',
        json: expect.objectContaining({ username: 'zhangsan' }),
      }),
    ),
  );
});

it('shows the server refusing a username under Username and sends the corrected one', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/create');
  const answer = view.calls.getMockImplementation()!;
  view.calls.mockImplementation((call) =>
    call.method === 'POST' &&
    (call.json as { username?: string }).username === 'zhang_san'
      ? Response.json(
          {
            error: {
              code: 400,
              status: 'INVALID_ARGUMENT',
              reason: 'INVALID_USERNAME',
              domain: 'authentication',
              message: 'internal details',
              fieldViolations: [{ field: 'username' }],
            },
          },
          { status: 400 },
        )
      : answer(call),
  );
  // An application may configure stricter rules than the form knows: the server's refusal names the field.
  await fillNewUser(user, 'zhang_san');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  const username = screen.getByRole('textbox', { name: 'Username' });
  await waitFor(() => expect(username).toHaveFocus());
  expect(username).toHaveAccessibleDescription(
    `${enUS.management.errors.invalidUsername} ${enUS.management.usernameHint}`,
  );
  expect(screen.queryByText(enUS.management.failed)).not.toBeInTheDocument();
  await user.clear(username);
  await user.type(username, 'zhangsan');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(
      view.calls.mock.calls.filter(([call]) => call.method === 'POST'),
    ).toHaveLength(2),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});

it('explains an unknown save result and retries exactly the original input', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/create');
  const answer = view.calls.getMockImplementation()!;
  let fail = true;
  view.calls.mockImplementation((call) =>
    call.method === 'POST' && fail
      ? Response.json(
          { error: { code: 500, status: 'INTERNAL', message: 'Unavailable' } },
          { status: 500 },
        )
      : answer(call),
  );
  await fillNewUser(user, 'zhangsan');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  expect(await screen.findByText(enUS.management.outcomeUnknown)).toBeVisible();
  expect(screen.queryByText(enUS.management.failed)).not.toBeInTheDocument();
  // Changing the input does not start a second save behind the first one's back: nothing is sent, and the form says why.
  const username = screen.getByRole('textbox', { name: 'Username' });
  await user.clear(username);
  await user.type(username, 'zhangsan2');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  expect(await screen.findByText(enUS.management.outcomeUnknown)).toBeVisible();
  const posts = () =>
    view.calls.mock.calls.filter(([call]) => call.method === 'POST');
  expect(posts()).toHaveLength(1);
  fail = false;
  await user.click(screen.getByRole('button', { name: 'Retry', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(posts()).toHaveLength(2);
  expect(posts()[1][0].json).toEqual(posts()[0][0].json);
  expect(posts()[1][0].json).toMatchObject({ username: 'zhangsan' });
});

it.each([
  [409, 'ALREADY_EXISTS', 'USER_USERNAME_CONFLICT', 'usernameConflict'],
  [400, 'INVALID_ARGUMENT', 'INVALID_USERNAME', 'invalidUsername'],
] as const)(
  'frees the form when a retry is refused with %i, so the corrected input saves',
  async (code, status, reason, message) => {
    const user = userEvent.setup();
    const view = await renderUsers('/users', '/create');
    const answer = view.calls.getMockImplementation()!;
    let attempt = 0;
    view.calls.mockImplementation((call) => {
      if (call.method !== 'POST') return answer(call);
      attempt += 1;
      if (attempt === 1)
        return Response.json(
          { error: { code: 500, status: 'INTERNAL', message: 'Unavailable' } },
          { status: 500 },
        );
      if (attempt === 2)
        return Response.json(
          { error: { code, status, reason, message: 'internal details' } },
          { status: code },
        );
      return answer(call);
    });
    await fillNewUser(user, 'zhang_san');
    await user.click(
      screen.getByRole('button', { name: 'Create', exact: true }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Retry', exact: true }),
    );
    // A refusal under the original key means the original save was never made: the field says why.
    const username = screen.getByRole('textbox', { name: 'Username' });
    await waitFor(() =>
      expect(username).toHaveAccessibleDescription(
        `${enUS.management.errors[message]} ${enUS.management.usernameHint}`,
      ),
    );
    expect(
      screen.queryByText(enUS.management.outcomeUnknown),
    ).not.toBeInTheDocument();
    // The form's own message about the lost save is gone too: only the field explains what to change.
    expect(
      screen.queryByText(enUS.formFeedback.failed),
    ).not.toBeInTheDocument();
    await user.clear(username);
    await user.type(username, 'zhangsan');
    await user.click(
      screen.getByRole('button', { name: 'Create', exact: true }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    const posts = view.calls.mock.calls.filter(
      ([call]) => call.method === 'POST',
    );
    expect(posts).toHaveLength(3);
    expect(posts[2][0].json).toMatchObject({ username: 'zhangsan' });
  },
);

it.each([
  ['a refusal of its key', { reason: 'OPERATION_CLOCK_SKEW' }],
  ['a 400 without a reason', {}],
] as const)(
  'keeps the original key and the unknown result when a retry gets %s',
  async (_, refusal) => {
    const user = userEvent.setup();
    const view = await renderUsers('/users', '/create');
    const answer = view.calls.getMockImplementation()!;
    let attempt = 0;
    view.calls.mockImplementation((call) => {
      if (call.method !== 'POST') return answer(call);
      attempt += 1;
      if (attempt === 1)
        return Response.json(
          { error: { code: 500, status: 'INTERNAL', message: 'Unavailable' } },
          { status: 500 },
        );
      if (attempt === 2)
        return Response.json(
          {
            error: {
              code: 400,
              status: 'INVALID_ARGUMENT',
              message: 'Refused',
              ...refusal,
            },
          },
          { status: 400 },
        );
      return answer(call);
    });
    await fillNewUser(user, 'zhangsan');
    await user.click(
      screen.getByRole('button', { name: 'Create', exact: true }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Retry', exact: true }),
    );
    // The refusal says nothing about the original save, which may have been made: the form says so, keeps Retry, and
    // offers Not saved as a way out once the list shows the save is not there.
    await waitFor(() => expect(attempt).toBe(2));
    expect(
      await screen.findByText(enUS.management.outcomeRetryRefused),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: enUS.management.outcomeNotSaved }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Retry', exact: true }),
    ).toBeVisible();
    const posts = () =>
      view.calls.mock.calls.filter(([call]) => call.method === 'POST') as [
        { json: unknown; headers?: Record<string, string> },
      ][];
    // Changed input is still not sent as a new operation.
    const username = screen.getByRole('textbox', { name: 'Username' });
    await user.clear(username);
    await user.type(username, 'lisi');
    await user.click(
      screen.getByRole('button', { name: 'Create', exact: true }),
    );
    expect(
      await screen.findByText(enUS.management.outcomeUnknown),
    ).toBeVisible();
    expect(posts()).toHaveLength(2);
    await user.click(
      screen.getByRole('button', { name: 'Retry', exact: true }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(posts()).toHaveLength(3);
    expect(posts()[2][0].json).toEqual(posts()[0][0].json);
    expect(posts()[2][0].headers?.['Idempotency-Key']).toBe(
      posts()[0][0].headers?.['Idempotency-Key'],
    );
  },
);

it.each([
  [
    403,
    { status: 'PERMISSION_DENIED', reason: 'PERMISSION_DENIED' },
    enUS.management.denied,
  ],
  [
    400,
    { status: 'FAILED_PRECONDITION', reason: 'ROLE_SCOPE_NOT_FOUND' },
    enUS.management.errors.roleScopeNotFound,
  ],
] as const)(
  'sends the original user again with Retry after a retry was refused with %i',
  async (status, refusal, reason) => {
    const user = userEvent.setup();
    const view = await renderUsers('/users', '/create');
    const answer = view.calls.getMockImplementation()!;
    let attempt = 0;
    view.calls.mockImplementation((call) => {
      if (call.method !== 'POST') return answer(call);
      attempt += 1;
      if (attempt === 1)
        return Response.json(
          { error: { code: 500, status: 'INTERNAL', message: 'Unavailable' } },
          { status: 500 },
        );
      if (attempt === 2)
        return Response.json(
          { error: { code: status, message: 'internal details', ...refusal } },
          { status },
        );
      return answer(call);
    });
    await fillNewUser(user, 'zhangsan');
    await user.click(
      screen.getByRole('button', { name: 'Create', exact: true }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Retry', exact: true }),
    );
    expect(await screen.findByText(reason)).toBeVisible();
    expect(
      screen.getByRole('button', { name: enUS.management.outcomeNotSaved }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Retry', exact: true }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    const posts = view.calls.mock.calls.filter(
      ([call]) => call.method === 'POST',
    ) as [{ json: unknown; headers?: Record<string, string> }][];
    expect(posts).toHaveLength(3);
    expect(posts[2][0].json).toEqual(posts[0][0].json);
    expect(posts[2][0].headers?.['Idempotency-Key']).toBe(
      posts[0][0].headers?.['Idempotency-Key'],
    );
  },
);

it('shows why a retry was refused and lets the viewer start over once they confirm it was not saved', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/create');
  const answer = view.calls.getMockImplementation()!;
  let attempt = 0;
  view.calls.mockImplementation((call) => {
    if (call.method !== 'POST') return answer(call);
    attempt += 1;
    if (attempt === 1)
      return Response.json(
        { error: { code: 500, status: 'INTERNAL', message: 'Unavailable' } },
        { status: 500 },
      );
    if (attempt === 2)
      return Response.json(
        {
          error: {
            code: 400,
            status: 'FAILED_PRECONDITION',
            reason: 'ROLE_SCOPE_NOT_FOUND',
            message: 'internal details',
          },
        },
        { status: 400 },
      );
    return answer(call);
  });
  await fillNewUser(user, 'zhangsan');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await user.click(
    await screen.findByRole('button', { name: 'Retry', exact: true }),
  );
  expect(
    await screen.findByText(enUS.management.errors.roleScopeNotFound),
  ).toBeVisible();
  expect(screen.getByText(enUS.management.outcomeRetryRefused)).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: enUS.management.outcomeNotSaved }),
  );
  expect(
    screen.queryByText(enUS.management.outcomeRetryRefused),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  // While the earlier save was unresolved, a new one would not have been sent at all.
  expect(
    view.calls.mock.calls.filter(([call]) => call.method === 'POST'),
  ).toHaveLength(3);
});

it('asks to check the list when the form reopens after a save with an unknown result', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/create');
  const answer = view.calls.getMockImplementation()!;
  let fail = true;
  view.calls.mockImplementation((call) =>
    call.method === 'POST' && fail
      ? Response.json(
          { error: { code: 500, status: 'INTERNAL', message: 'Unavailable' } },
          { status: 500 },
        )
      : answer(call),
  );
  await fillNewUser(user, 'zhangsan');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  expect(await screen.findByText(enUS.management.outcomeUnknown)).toBeVisible();
  // Leaving discards the input, but not the unknown result.
  await user.click(screen.getByRole('button', { name: 'Close', exact: true }));
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Discard changes',
      exact: true,
    }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await user.click(await screen.findByRole('button', { name: 'New user' }));
  expect(
    await screen.findByText(enUS.management.outcomeUnresolved),
  ).toBeVisible();
  fail = false;
  await fillNewUser(user, 'lisi');
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  const posts = () =>
    view.calls.mock.calls.filter(([call]) => call.method === 'POST');
  expect(posts()).toHaveLength(1);
  expect(screen.getByText(enUS.management.outcomeUnresolved)).toBeVisible();
  await user.click(
    screen.getByRole('button', {
      name: enUS.management.outcomeNotSaved,
      exact: true,
    }),
  );
  expect(
    screen.queryByText(enUS.management.outcomeUnresolved),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(posts()).toHaveLength(2);
  expect(posts()[1][0].json).toMatchObject({ username: 'lisi' });
});

it('checks a changed username in the Edit user form but keeps an existing one', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users', '/alice/edit');
  const username = await screen.findByRole('textbox', { name: 'Username' });
  await waitFor(() => expect(username).toHaveValue('alice'));
  await user.clear(username);
  await user.type(username, 'zhang-san');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(username).toHaveFocus());
  expect(username).toHaveAccessibleDescription(
    `${enUS.management.errors.usernameCharacters} ${enUS.management.usernameHint}`,
  );
  expect(
    view.calls.mock.calls.filter(([call]) => call.method === 'PATCH'),
  ).toHaveLength(0);
  await user.clear(username);
  await user.type(username, 'zhang.san');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(view.calls).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        json: expect.objectContaining({ username: 'zhang.san' }),
      }),
    ),
  );
});

it('uses Member only as a creation default and respects explicitly cleared selection', async () => {
  const user = userEvent.setup();
  const view = await renderUsers(
    '/users',
    '/create',
    true,
    true,
    [],
    {},
    false,
    true,
  );
  const roles = await screen.findByRole('combobox', {
    name: 'Application',
    exact: true,
  });
  expect(roles).toHaveTextContent('Member');
  await user.click(roles);
  await user.click(
    await screen.findByRole('option', { name: 'Member', exact: true }),
  );
  await user.keyboard('{Escape}');
  expect(roles).not.toHaveTextContent('Member');
  expect(screen.getByText(enUS.management.noRoleAccess)).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Roleless');
  await user.type(
    screen.getByRole('textbox', { name: 'Email' }),
    'roleless@example.test',
  );
  await user.type(
    screen.getByLabelText(enUS.management.password, { exact: false }),
    'Roleless-test-123!',
  );
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(view.calls).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: 'users',
        json: expect.objectContaining({ roleScopes: { app: [] } }),
      }),
    ),
  );
});

// An application that replaces only the list keeps the plugin's editor under its own `<Outlet />`, with whatever
// context it passes there, or none.
it.each([
  ['no context', undefined],
  ['a context without reload', { filter: 'active' }],
  ['a reload callback', 'reload'],
] as const)(
  'saves and closes the plugin editor under a replaced list with %s',
  async (_, context) => {
    const reload = vi.fn();
    let current = { ...original };
    const calls = vi.fn(
      ({
        path,
        method,
        json,
      }: {
        path: string;
        method: string;
        json?: object;
      }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path === 'users/options') return { data: { roleScopes: [] } };
        if (path === 'users/alice' && method === 'PATCH')
          current = { ...current, ...json };
        return { data: current };
      },
    );
    function MembersPage() {
      return (
        <>
          <h1>Members</h1>
          <Outlet context={context === 'reload' ? { reload } : context} />
        </>
      );
    }
    const view = await renderWithApp(
      <>
        <Routes>
          <Route path='/settings/users' element={<MembersPage />}>
            <Route path=':userId/edit' element={<UserForm />} />
          </Route>
        </Routes>
        <Location />
      </>,
      {
        route: '/settings/users/alice/edit',
        namespace,
        namespaces,
        services,
        fetch: answerApi(calls),
      },
    );
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(name).toHaveValue('Alice'));
    await userEvent.clear(name);
    await userEvent.type(name, 'Alice updated');
    fireEvent.submit(name.closest('form')!);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(view.toasts()).toMatchObject([
      {
        type: 'success',
        title: enUS.management.saved.replace('{{name}}', 'Alice updated'),
      },
    ]);
    expect(screen.getByTestId('location')).toHaveTextContent(
      /^\/settings\/users$/u,
    );
    expect(screen.getByRole('heading', { name: 'Members' })).toBeVisible();
    if (context === 'reload')
      expect(reload).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Alice updated' }),
      );
  },
);

it('explains native validation in the interface language', async () => {
  await renderWithApp(
    <FeedbackForm>
      <input aria-label='Name' name='name' required />
      <input
        aria-label='Email'
        name='email'
        type='email'
        defaultValue='invalid'
      />
      <button type='submit'>Save</button>
    </FeedbackForm>,
    { locale: 'zh-CN', namespace, namespaces },
  );
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect((await screen.findAllByText('请填写此字段。')).length).toBeGreaterThan(
    0,
  );
  expect(screen.getAllByText('请检查此值。').length).toBeGreaterThan(0);
});

// A page around the plugin's overlay that writes no `beforeClose`.
it.each([
  ['dialog', RouteDialog],
  ['drawer', RouteDrawer],
] as const)(
  'keeps the %s open until the save of its form settles, then closes as usual',
  async (_, Overlay) => {
    const user = userEvent.setup();
    let fail!: (error: unknown) => void;
    await renderWithApp(
      <Routes>
        <Route path='/people' element={<Outlet />}>
          <Route
            path='edit'
            element={
              <Overlay title='Edit person'>
                <FeedbackForm
                  onSubmit={() =>
                    new Promise<void>((_resolve, reject) => {
                      fail = reject;
                    })
                  }
                >
                  <button type='submit'>Save person</button>
                </FeedbackForm>
              </Overlay>
            }
          />
        </Route>
      </Routes>,
      { route: '/people/edit', namespace, namespaces, services },
    );
    await user.click(
      await screen.findByRole('button', { name: 'Save person' }),
    );
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('dialog', { name: 'Edit person' }),
    ).toBeInTheDocument();
    await act(async () => fail(new TypeError('offline')));
    expect(await screen.findByRole('alert')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  },
);
