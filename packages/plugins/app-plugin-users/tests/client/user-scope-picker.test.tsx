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

/** A caller that swaps the whole configuration, such as a page moving from one approval step to the next. */
function Switcher({
  configurations,
}: {
  readonly configurations: Readonly<Record<string, UserScopeCondition[]>>;
}): ReactElement {
  const names = Object.keys(configurations);
  const [name, setName] = useState(names[0]!);
  const [values, setValues] = useState(configurations);
  return (
    <>
      {names.map((item) => (
        <button key={item} type='button' onClick={() => setName(item)}>
          Show {item}
        </button>
      ))}
      <UserScopePicker
        value={values[name]!}
        onChange={(next) => setValues({ ...values, [name]: next })}
      />
    </>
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
  // An empty department is not ready to resolve: it is marked, and the server is not asked.
  await user.click(preview);
  expect(
    within(
      screen.getByRole('listitem', { name: 'Condition 1: Department members' }),
    ).getByText('Complete this condition or remove it.'),
  ).toBeInTheDocument();
  expect(calls).not.toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/scopes/resolve' }),
  );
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

it('shows saved conditions with missing or malformed settings as invalid, and lets them be reset or removed', async () => {
  const user = userEvent.setup();
  const changes = vi.fn();
  function Broken(): ReactElement {
    throw new Error('Cannot read the saved settings');
  }
  await renderWithApp(
    <Harness
      initial={[
        { type: 'users', params: {} },
        { type: 'role', params: 'reviewer' },
        { type: 'users', params: { userIds: [42] } },
        { type: 'fragile', params: { anything: true } },
      ]}
      onChange={changes}
    />,
    {
      namespace,
      namespaces,
      services: (app) => {
        services(app);
        // Another plugin's type without `validate`, whose editor fails on these settings.
        app.container.resolve(userScopeTypesToken).add({
          key: 'fragile',
          title: 'Fragile',
          defaultParams: () => ({ ok: true }),
          Editor: Broken,
        });
      },
      fetch: answerApi(api()),
    },
  );
  const invalid =
    "This condition's saved settings are invalid. Reset it or remove it.";
  expect(await screen.findAllByText(invalid)).toHaveLength(4);
  expect(changes).not.toHaveBeenCalled();

  // Preview refuses locally, naming each invalid condition, without asking the server.
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(
    within(
      screen.getByRole('listitem', { name: 'Condition 2: Users with a role' }),
    ).getByText('This condition is incomplete or invalid.'),
  ).toBeInTheDocument();

  await user.click(
    within(
      screen.getByRole('listitem', { name: 'Condition 1: Specific users' }),
    ).getByRole('button', { name: 'Reset condition' }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'users', params: { userIds: [] } },
    { type: 'role', params: 'reviewer' },
    { type: 'users', params: { userIds: [42] } },
    { type: 'fragile', params: { anything: true } },
  ]);
  expect(
    await screen.findByRole('combobox', {
      name: 'Search users for Condition 1: Specific users',
    }),
  ).toBeInTheDocument();
  await user.click(
    screen.getByRole('button', {
      name: 'Remove Condition 2: Users with a role',
    }),
  );
  await user.click(
    within(
      screen.getByRole('listitem', { name: 'Condition 3: Fragile' }),
    ).getByRole('button', { name: 'Reset condition' }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'users', params: { userIds: [] } },
    { type: 'users', params: { userIds: [42] } },
    { type: 'fragile', params: { ok: true } },
  ]);
  // The editor gets another try once its settings change; this one still fails, so it stays marked.
  expect(await screen.findAllByText(invalid)).toHaveLength(2);
});

it('never shows a preview beside a configuration it was not made for', async () => {
  const user = userEvent.setup();
  let release: (() => void) | undefined;
  const calls = api(async (call) => {
    const { conditions } = call.json as { conditions: UserScopeCondition[] };
    const ids = (conditions[0]!.params as { userIds: string[] }).userIds;
    if (ids[0] === 'u2')
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    const users = people.filter((person) => ids.includes(person.id));
    return {
      data: { userIds: ids, total: users.length, users },
    };
  });
  await renderWithApp(
    <Switcher
      configurations={{
        A: [{ type: 'users', params: { userIds: ['u1'] } }],
        B: [{ type: 'users', params: { userIds: ['u5'] } }],
        C: [{ type: 'users', params: { userIds: ['u2'] } }],
      }}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  await user.click(
    await screen.findByRole('button', { name: 'Preview users' }),
  );
  expect(
    await screen.findByRole('region', { name: 'Preview result' }),
  ).toHaveTextContent('Person 01');

  // The caller switches to another configuration: the preview of the first one disappears.
  await user.click(screen.getByRole('button', { name: 'Show B' }));
  expect(await screen.findByText('Person 05')).toBeInTheDocument();
  expect(
    screen.queryByRole('region', { name: 'Preview result' }),
  ).not.toBeInTheDocument();

  // A slow answer for C arrives after the caller moved back to A: it is not shown beside A.
  await user.click(screen.getByRole('button', { name: 'Show C' }));
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  await waitFor(() => expect(release).toBeDefined());
  await user.click(screen.getByRole('button', { name: 'Show A' }));
  release?.();
  await waitFor(() =>
    expect(
      calls.mock.results.filter((item) => item.type === 'return'),
    ).not.toHaveLength(0),
  );
  await screen.findByRole('button', { name: 'Preview users', disabled: false });
  expect(
    screen.queryByRole('region', { name: 'Preview result' }),
  ).not.toBeInTheDocument();
  // Back on C, its answer is shown, because it was made for C.
  await user.click(screen.getByRole('button', { name: 'Show C' }));
  expect(
    await screen.findByRole('region', { name: 'Preview result' }),
  ).toHaveTextContent('Person 02');
});

it('marks an unfinished condition mixed with complete ones instead of previewing without it', async () => {
  const user = userEvent.setup();
  const calls = api();
  await renderWithApp(
    <Harness
      initial={[
        { type: 'users', params: { userIds: ['u1'] } },
        { type: 'role', params: { scope: 'app', roles: [] } },
        { type: 'department', params: { department: 'sales' } },
      ]}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  await user.click(
    await screen.findByRole('button', { name: 'Preview users' }),
  );
  expect(
    within(
      screen.getByRole('listitem', { name: 'Condition 2: Users with a role' }),
    ).getByText('Complete this condition or remove it.'),
  ).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'A condition could not be resolved.',
  );
  expect(
    screen.queryByRole('region', { name: 'Preview result' }),
  ).not.toBeInTheDocument();
  expect(calls).not.toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/scopes/resolve' }),
  );
});

it('previews again after a condition is added and removed while a preview is on its way, ignoring the older answer', async () => {
  const user = userEvent.setup();
  const pending: (() => void)[] = [];
  let answers = 0;
  const calls = api(async () => {
    const answer = (answers += 1);
    await new Promise<void>((resolve) => {
      pending.push(resolve);
    });
    const users = answer === 1 ? [people[9]!] : [people[1]!];
    return {
      data: { userIds: users.map((person) => person.id), total: 1, users },
    };
  });
  await renderWithApp(
    <Harness initial={[{ type: 'users', params: { userIds: ['u1'] } }]} />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  await user.click(
    await screen.findByRole('button', { name: 'Preview users' }),
  );
  await waitFor(() => expect(pending).toHaveLength(1));

  // Add a condition and remove it again: the configuration is the one being previewed.
  await user.click(screen.getByRole('button', { name: 'Add condition' }));
  await user.click(
    await screen.findByRole('menuitem', { name: 'Users with a role' }),
  );
  await user.click(
    screen.getByRole('button', {
      name: 'Remove Condition 2: Users with a role',
    }),
  );
  const preview = screen.getByRole('button', { name: 'Preview users' });
  expect(preview).toBeEnabled();

  await user.click(preview);
  await waitFor(() => expect(pending).toHaveLength(2));
  // The second answer arrives first, then the first one: only the second is shown.
  pending[1]!();
  const result = await screen.findByRole('region', { name: 'Preview result' });
  expect(result).toHaveTextContent('Person 01');
  pending[0]!();
  await waitFor(() =>
    expect(
      calls.mock.results.filter((item) => item.type === 'return'),
    ).toHaveLength(calls.mock.calls.length),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(
    screen.getByRole('region', { name: 'Preview result' }),
  ).toHaveTextContent('Person 01');
  expect(
    screen.getByRole('region', { name: 'Preview result' }),
  ).not.toHaveTextContent('Person 09');
});
