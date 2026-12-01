import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import type { ClientApplication } from '@nocobase/app-client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import {
  UserScopePicker,
  userScopeTypesToken,
  type UserScopeCondition,
  type UserScopeParamsEditorProps,
} from '../../client/index.js';
import enUS from '../../client/locales/en-US.js';
import { UsersClientServiceProvider } from '../../client/service-provider.js';

const namespace = '@nocobase/app-plugin-users';
const namespaces = {
  [namespace]: { 'en-US': async () => ({ default: enUS }) },
};

const people = Array.from({ length: 45 }, (_, index) => ({
  id: `u${index}`,
  name: `Person ${String(index).padStart(2, '0')}`,
  email: `person${index}@example.test`,
}));

function DepartmentEditor({
  value,
  onChange,
  label,
}: UserScopeParamsEditorProps<{ department: string }>): ReactElement {
  return (
    <input
      aria-label={`Department for ${label}`}
      value={value.department}
      onChange={(event) => onChange({ department: event.target.value })}
    />
  );
}

/** What another plugin's client service provider does in `boot()`. */
function services(app: ClientApplication): void {
  new UsersClientServiceProvider(app).register();
  app.container.resolve(userScopeTypesToken).add({
    key: 'department',
    title: 'Department members',
    defaultParams: () => ({ department: '' }),
    isComplete: (params) => Boolean(params.department),
    Editor: DepartmentEditor,
  });
}

function Harness({
  initial = [],
  onChange,
}: {
  readonly initial?: UserScopeCondition[];
  readonly onChange?: (value: UserScopeCondition[]) => void;
}): ReactElement {
  const [value, setValue] = useState<UserScopeCondition[]>(initial);
  return (
    <UserScopePicker
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

function api(
  resolve: (call: ApiCall) => unknown = () => ({
    data: { userIds: [], total: 0, users: [] },
  }),
) {
  return vi.fn((call: ApiCall) => {
    if (call.path === 'users/options')
      return {
        data: {
          roleScopes: [
            {
              key: 'app',
              label: 'Application',
              selection: 'multiple',
              requiredOnCreate: false,
              options: [
                { value: 'reviewer', label: 'Reviewer' },
                { value: 'finance', label: 'Finance' },
              ],
            },
          ],
        },
      };
    if (call.path === 'users/scopes/candidates') {
      const query = call.query ?? {};
      if (typeof query.ids === 'string') {
        const ids = query.ids.split(',');
        const items = people.filter((person) => ids.includes(person.id));
        return {
          data: items,
          meta: { page: 1, pageSize: 100, total: items.length },
        };
      }
      const q = typeof query.q === 'string' ? query.q.toLowerCase() : '';
      const page = Number(query.page ?? 1);
      const pageSize = Number(query.pageSize ?? 20);
      const matches = people.filter((person) =>
        person.name.toLowerCase().includes(q),
      );
      return {
        data: matches.slice((page - 1) * pageSize, page * pageSize),
        meta: { page, pageSize, total: matches.length },
      };
    }
    if (call.path === 'users/scopes/resolve') return resolve(call);
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
}

it('offers a condition type another plugin registers and previews the users it resolves to', async () => {
  const user = userEvent.setup();
  const calls = api((call) => {
    const { conditions } = call.json as { conditions: UserScopeCondition[] };
    expect(conditions).toEqual([
      { type: 'department', params: { department: 'sales' } },
    ]);
    return {
      data: {
        userIds: ['u3', 'u7'],
        total: 2,
        users: [people[3], people[7]],
      },
    };
  });
  const changes = vi.fn();
  await renderWithApp(<Harness onChange={changes} />, {
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });

  await user.click(
    await screen.findByRole('button', { name: 'Add condition' }),
  );
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual(['Specific users', 'Users with a role', 'Department members']);
  await user.click(
    screen.getByRole('menuitem', { name: 'Department members' }),
  );

  const preview = screen.getByRole('button', { name: 'Preview users' });
  // An empty department is not ready to resolve.
  expect(preview).toBeDisabled();
  await user.type(
    screen.getByRole('textbox', {
      name: 'Department for Condition 1: Department members',
    }),
    'sales',
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'department', params: { department: 'sales' } },
  ]);
  await user.click(preview);
  const result = await screen.findByRole('region', { name: 'Preview result' });
  expect(within(result).getByText('2 users')).toBeInTheDocument();
  expect(
    within(result)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Person 03', 'Person 07']);
});

it('searches specific users by name and loads further pages', async () => {
  const user = userEvent.setup();
  const calls = api();
  const changes = vi.fn();
  await renderWithApp(
    <Harness
      initial={[{ type: 'users', params: { userIds: [] } }]}
      onChange={changes}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );

  const search = await screen.findByRole('combobox', {
    name: 'Search users for Condition 1: Specific users',
  });
  await user.click(search);
  expect(await screen.findAllByRole('option')).toHaveLength(20);
  await user.click(
    screen.getByRole('button', { name: 'Load more (20 of 45)' }),
  );
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(40));
  expect(
    calls.mock.calls
      .map(([call]) => call)
      .filter((call) => call.path === 'users/scopes/candidates')
      .map((call) => call.query),
  ).toEqual([
    { page: '1', pageSize: '20' },
    { page: '2', pageSize: '20' },
  ]);

  await user.type(search, 'Person 4');
  await waitFor(() =>
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual([
      'Person 40person40@example.test',
      'Person 41person41@example.test',
      'Person 42person42@example.test',
      'Person 43person43@example.test',
      'Person 44person44@example.test',
    ]),
  );
  expect(calls).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'users/scopes/candidates',
      query: { q: 'Person 4', page: '1', pageSize: '20' },
    }),
  );
  await user.click(screen.getByRole('option', { name: /Person 42/u }));
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'users', params: { userIds: ['u42'] } },
  ]);
});

it('names saved users, and marks ones that are no longer available', async () => {
  await renderWithApp(
    <Harness
      initial={[{ type: 'users', params: { userIds: ['u5', 'gone'] } }]}
    />,
    { namespace, namespaces, services, fetch: answerApi(api()) },
  );
  expect(await screen.findByText('Person 05')).toBeInTheDocument();
  expect(await screen.findByText('Unavailable user')).toBeInTheDocument();
});

it('reorders and removes conditions', async () => {
  const user = userEvent.setup();
  const changes = vi.fn();
  await renderWithApp(
    <Harness
      initial={[
        { type: 'users', params: { userIds: ['u1'] } },
        { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
      ]}
      onChange={changes}
    />,
    { namespace, namespaces, services, fetch: answerApi(api()) },
  );
  await user.click(
    await screen.findByRole('button', {
      name: 'Move Condition 1: Specific users down',
    }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
    { type: 'users', params: { userIds: ['u1'] } },
  ]);
  expect(
    screen
      .getAllByRole('listitem')
      .map((item) => item.getAttribute('aria-label')),
  ).toEqual(['Condition 1: Users with a role', 'Condition 2: Specific users']);
  await user.click(
    screen.getByRole('button', {
      name: 'Remove Condition 1: Users with a role',
    }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'users', params: { userIds: ['u1'] } },
  ]);
});

it('marks a deleted role and the condition the server refuses', async () => {
  const user = userEvent.setup();
  const calls = api(() =>
    Response.json(
      {
        error: {
          code: 400,
          status: 'INVALID_ARGUMENT',
          reason: 'USER_SCOPE_REFERENCE_NOT_FOUND',
          domain: 'users',
          message: 'Role "archived" no longer exists.',
          fieldViolations: [
            {
              field: 'conditions.1.params.roles.0',
              description: 'Role "archived" no longer exists.',
            },
          ],
        },
      },
      { status: 400 },
    ),
  );
  await renderWithApp(
    <Harness
      initial={[
        { type: 'users', params: { userIds: ['u1'] } },
        { type: 'role', params: { scope: 'app', roles: ['archived'] } },
        { type: 'manager', params: {} },
      ]}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  expect(await screen.findByText('Deleted role: archived')).toBeInTheDocument();
  expect(
    screen.getByText(
      'The condition type “manager” is not available in this application. Remove it or install the plugin that provides it.',
    ),
  ).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  const condition = await screen.findByRole('listitem', {
    name: 'Condition 2: Users with a role',
  });
  expect(
    await within(condition).findByText(
      'Something this condition refers to no longer exists, such as a deleted role. Update or remove it.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'A condition could not be resolved.',
  );
});
