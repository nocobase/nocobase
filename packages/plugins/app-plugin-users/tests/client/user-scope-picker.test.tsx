import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import type { ClientApplication } from '@nocobase/app-client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import {
  UserScopeChoiceField,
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

interface DepartmentParams {
  readonly departmentIds: readonly string[];
  readonly multiple?: boolean;
}

const departments = [
  { value: 'sales', label: 'Sales' },
  { value: 'support', label: 'Support' },
];

/** What a departments plugin's editor does: the same one-or-several field the role condition uses. */
function DepartmentEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<DepartmentParams>): ReactElement {
  return (
    <UserScopeChoiceField
      options={departments}
      value={value.departmentIds}
      multiple={value.multiple === true}
      disabled={disabled}
      error={error}
      errorId={errorId}
      searchLabel={`Departments for ${label}`}
      placeholder='Search departments'
      emptyText='No departments found'
      multipleLabel='Multiple departments'
      missingLabel={(id) => `Deleted department: ${id}`}
      onChange={(departmentIds, multiple) =>
        onChange({ departmentIds, ...(multiple ? { multiple: true } : {}) })
      }
    />
  );
}

function isDepartmentParams(params: unknown): params is DepartmentParams {
  const value = params as Partial<DepartmentParams> | null;
  return (
    Array.isArray(value?.departmentIds) &&
    value.departmentIds.every((id) => typeof id === 'string') &&
    (value.multiple === true || value.departmentIds.length <= 1)
  );
}

/** What another plugin's client service provider does in `boot()`. */
function services(app: ClientApplication): void {
  new UsersClientServiceProvider(app).register();
  app.container.resolve(userScopeTypesToken).add<DepartmentParams>({
    key: 'department',
    title: 'Department members',
    defaultParams: () => ({ departmentIds: [] }),
    validate: isDepartmentParams,
    isComplete: (params) => params.departmentIds.length > 0,
    Editor: DepartmentEditor,
  });
}

function Harness({
  initial = [],
  alwaysMultiple = false,
  onChange,
}: {
  readonly initial?: UserScopeCondition[];
  readonly alwaysMultiple?: boolean;
  readonly onChange?: (value: UserScopeCondition[]) => void;
}): ReactElement {
  const [value, setValue] = useState<UserScopeCondition[]>(initial);
  return (
    <UserScopePicker
      alwaysMultiple={alwaysMultiple}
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

it('filters the menu by context and keeps unavailable saved conditions editable without previewing them', async () => {
  const user = userEvent.setup();
  const calls = api();
  const change = vi.fn();
  const value = [{ type: 'source', params: 'field' }];
  const { rerender } = await renderWithApp(
    <UserScopePicker value={value} onChange={change} />,
    {
      namespace,
      namespaces,
      fetch: answerApi(calls),
      services(app) {
        services(app);
        const registry = app.container.resolve(userScopeTypesToken);
        registry.add({
          key: 'source',
          title: 'Source',
          defaultParams: () => 'constant',
          needs: (params) =>
            params === 'field' ? { variables: ['values.owner'] } : {},
          Editor: ({ scene, onChange }) => (
            <button onClick={() => onChange('constant')}>
              {scene.fields[0]?.title ?? 'Use constant'}
            </button>
          ),
        });
        registry.add({
          key: 'field',
          title: 'Field',
          requires: { variables: true },
          defaultParams: () => ({}),
          Editor: () => null,
        });
        registry.add({
          key: 'relative',
          title: 'Relative',
          requires: { subject: true },
          defaultParams: () => ({}),
          Editor: () => null,
        });
        registry.add({
          key: 'special',
          title: 'Special',
          explicitOnly: true,
          defaultParams: () => ({}),
          Editor: () => null,
        });
      },
    },
  );
  await screen.findByText('This way of choosing people is unavailable here.');
  expect(screen.queryByRole('button', { name: 'Preview users' })).toBeNull();
  await user.click(screen.getByText('Use constant'));
  expect(change).toHaveBeenCalledWith([{ type: 'source', params: 'constant' }]);
  await user.click(screen.getByText('Add people'));
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual([
    'Specific users',
    'Users with a role',
    'Department members',
    'Source',
  ]);
  await user.keyboard('{Escape}');
  rerender(
    <UserScopePicker
      value={value}
      onChange={change}
      scene={{
        subject: false,
        variables: true,
        fields: [{ path: 'values.owner', title: 'Owner', type: 'relation' }],
        types: ['field', 'source', 'relative', 'special'],
      }}
    />,
  );
  await screen.findByText('Owner');
  expect(
    screen.queryByText('This way of choosing people is unavailable here.'),
  ).toBeNull();
  expect(screen.queryByRole('button', { name: 'Preview users' })).toBeNull();
  await user.click(screen.getByText('Add people'));
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual(['Source', 'Field', 'Special']);
  expect(calls).not.toHaveBeenCalled();
});

it('offers a condition type another plugin registers, with one or several departments, and previews the users it resolves to', async () => {
  const user = userEvent.setup();
  const sent: unknown[] = [];
  const calls = api((call) => {
    sent.push((call.json as { conditions: unknown }).conditions);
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

  await user.click(await screen.findByRole('button', { name: 'Add people' }));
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
      screen.getByRole('listitem', { name: '1. Department members' }),
    ).getByText('Complete this selection or remove it.'),
  ).toBeInTheDocument();
  expect(calls).not.toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/scopes/resolve' }),
  );
  // One department, chosen from a single-choice list.
  await user.click(
    screen.getByRole('combobox', {
      name: 'Departments for 1. Department members',
    }),
  );
  await user.click(await screen.findByRole('option', { name: 'Sales' }));
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'department', params: { departmentIds: ['sales'] } },
  ]);
  // Several departments once Multiple departments is on; the chosen one stays.
  await user.click(
    screen.getByRole('switch', { name: 'Multiple departments' }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    {
      type: 'department',
      params: { departmentIds: ['sales'], multiple: true },
    },
  ]);
  await user.click(
    screen.getByRole('combobox', {
      name: 'Departments for 1. Department members',
    }),
  );
  await user.click(await screen.findByRole('option', { name: 'Support' }));
  expect(changes).toHaveBeenLastCalledWith([
    {
      type: 'department',
      params: { departmentIds: ['sales', 'support'], multiple: true },
    },
  ]);
  await user.keyboard('{Escape}');
  await user.click(preview);
  const result = await screen.findByRole('region', { name: 'Preview result' });
  expect(within(result).getByText('2 users')).toBeInTheDocument();
  expect(
    within(result)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Person 03', 'Person 07']);
  // The preview asks for exactly what is saved, so it resolves as the scope does when used.
  expect(sent).toEqual([
    [
      {
        type: 'department',
        params: { departmentIds: ['sales', 'support'], multiple: true },
      },
    ],
  ]);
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
    name: 'Search users for 1. Specific users',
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
  // Reopened, the list starts from everyone again rather than the last search.
  await user.keyboard('{Escape}');
  await waitFor(() =>
    expect(screen.queryByRole('option')).not.toBeInTheDocument(),
  );
  calls.mockClear();
  await user.click(search);
  expect(search).toHaveValue('');
  await waitFor(() =>
    expect(screen.getAllByRole('option').length).toBeGreaterThan(5),
  );
  expect(
    calls.mock.calls
      .map(([call]) => call)
      .filter(
        (call) =>
          call.path === 'users/scopes/candidates' &&
          typeof call.query?.ids !== 'string',
      )
      .map((call) => call.query),
  ).toEqual([{ page: '1', pageSize: '20' }]);
});

it('lists a person once when a later page repeats one the list already has', async () => {
  const user = userEvent.setup();
  const plain = api();
  const calls = vi.fn((call: ApiCall) => {
    // Someone was added between the two pages, so the second page starts with the first page's last person again.
    if (call.path === 'users/scopes/candidates' && call.query?.page === '2')
      return {
        data: people.slice(19, 39),
        meta: { page: 2, pageSize: 20, total: 46 },
      };
    return plain(call);
  });
  await renderWithApp(
    <Harness initial={[{ type: 'users', params: { userIds: [] } }]} />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  await user.click(
    await screen.findByRole('combobox', {
      name: 'Search users for 1. Specific users',
    }),
  );
  expect(await screen.findAllByRole('option')).toHaveLength(20);
  await user.click(screen.getByRole('button', { name: /Load more/u }));
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(39));
  const names = screen
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(new Set(names).size).toBe(names.length);
});

it('offers none of the previous search’s people while a changed search waits for its answer', async () => {
  const user = userEvent.setup();
  const plain = api();
  // The answer for "Person 2" is held until the test releases it, as on a slow connection.
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const calls = vi.fn(async (call: ApiCall) => {
    if (call.path === 'users/scopes/candidates' && call.query?.q === 'Person 2')
      await held;
    return plain(call);
  });
  const changes = vi.fn();
  await renderWithApp(
    <Harness
      initial={[{ type: 'users', params: { userIds: [] } }]}
      onChange={changes}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  const search = await screen.findByRole('combobox', {
    name: 'Search users for 1. Specific users',
  });
  await user.click(search);
  await user.type(search, 'Person 1');
  await waitFor(() =>
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('Person 10'),
  );

  await user.clear(search);
  await user.type(search, 'Person 2');
  // Before the new answer: Person 1x is no longer offered, and the list says it is searching.
  expect(screen.queryAllByRole('option')).toEqual([]);
  expect(screen.getByRole('status')).toHaveTextContent('Searching…');
  expect(changes).not.toHaveBeenCalled();
  // Still nothing to choose while the request is on its way.
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        query: expect.objectContaining({ q: 'Person 2' }),
      }),
    ),
  );
  expect(screen.queryAllByRole('option')).toEqual([]);
  expect(screen.getByRole('status')).toHaveTextContent('Searching…');

  release();
  await waitFor(() =>
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('Person 20'),
  );
  await user.click(screen.getByRole('option', { name: /Person 21/u }));
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'users', params: { userIds: ['u21'] } },
  ]);
});

it('says that everyone listed is included once there are two entries', async () => {
  const hint = 'Everyone below is included; duplicates are counted once.';
  await renderWithApp(
    <Harness initial={[{ type: 'users', params: { userIds: ['u1'] } }]} />,
    { namespace, namespaces, services, fetch: answerApi(api()) },
  );
  await screen.findByRole('listitem', { name: '1. Specific users' });
  expect(screen.queryByText(hint)).not.toBeInTheDocument();

  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add people' }));
  await user.click(
    await screen.findByRole('menuitem', { name: 'Users with a role' }),
  );
  expect(await screen.findByText(hint)).toBeInTheDocument();
  expect(
    screen.getByRole('list', { name: 'Selected people' }),
  ).toHaveAccessibleDescription(hint);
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

it('offers to load the saved users’ names again when loading them fails', async () => {
  const user = userEvent.setup();
  const plain = api();
  let failNames = true;
  const calls = vi.fn((call: ApiCall) => {
    if (
      call.path === 'users/scopes/candidates' &&
      typeof call.query?.ids === 'string' &&
      failNames
    )
      return Response.json(
        { error: { code: 503, status: 'UNAVAILABLE', message: 'Down' } },
        { status: 503 },
      );
    return plain(call);
  });
  await renderWithApp(
    <Harness initial={[{ type: 'users', params: { userIds: ['u5'] } }]} />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  expect(
    await screen.findByText(enUS.userScopes.loadNamesFailed),
  ).toBeVisible();
  // The saved person stays listed by their ID instead of an endless placeholder.
  expect(screen.getByText('u5')).toBeInTheDocument();
  failNames = false;
  await user.click(
    screen.getByRole('button', { name: enUS.listFeedback.retry }),
  );
  expect(await screen.findByText('Person 05')).toBeInTheDocument();
  expect(
    screen.queryByText(enUS.userScopes.loadNamesFailed),
  ).not.toBeInTheDocument();
});

it('can keep built-in and contributed choice fields in multiple mode without changing the loaded value', async () => {
  const user = userEvent.setup();
  const changes = vi.fn();
  const role = { type: 'role', params: { scope: 'app', roles: ['reviewer'] } };
  await renderWithApp(
    <Harness
      alwaysMultiple
      onChange={changes}
      initial={[
        role,
        { type: 'department', params: { departmentIds: ['sales'] } },
      ]}
    />,
    { namespace, namespaces, services, fetch: answerApi(api()) },
  );
  const field = await screen.findByRole('combobox', {
    name: /Departments for/,
  });
  expect(screen.queryByRole('switch')).toBeNull();
  expect(changes).not.toHaveBeenCalled();
  await user.click(field);
  await user.click(await screen.findByRole('option', { name: 'Support' }));
  expect(changes).toHaveBeenLastCalledWith([
    role,
    {
      type: 'department',
      params: { departmentIds: ['sales', 'support'], multiple: true },
    },
  ]);
});

it.each(['card', 'handle'])(
  'reorders from the %s with a full-card mouse preview, supports the keyboard and removes conditions',
  async (origin) => {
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
    const first = await screen.findByRole('listitem', {
      name: '1. Specific users',
    });
    const second = screen.getByRole('listitem', {
      name: '2. Users with a role',
    });
    const handle = within(first).getByRole('button', {
      name: 'Reorder 1. Specific users',
    });
    const source = origin === 'handle' ? handle : first;
    const pointer = {
      pointerType: 'mouse',
      pointerId: 1,
      isPrimary: true,
      button: 0,
    };
    const transfer = { setDragImage: vi.fn(), setData: vi.fn() };
    fireEvent.pointerDown(
      within(first).getByRole('button', { name: /Remove/ }),
      pointer,
    );
    expect(first.draggable).toBe(false);
    fireEvent.pointerDown(source, pointer);
    expect(source.closest('[draggable="true"]')).toBe(first);
    fireEvent.dragStart(first, { dataTransfer: transfer });
    expect(transfer.setDragImage).not.toHaveBeenCalled();
    fireEvent.pointerCancel(source, pointer);
    fireEvent.dragOver(second);
    fireEvent.drop(second);
    expect(
      within(first).getByRole('button', {
        name: 'Reorder 2. Specific users',
      }),
    ).toBe(handle);
    handle.focus();
    await user.keyboard('{ArrowUp}');
    expect(first).toHaveAccessibleName('1. Specific users');
    await user.keyboard('{ArrowDown}');
    expect(handle).toHaveFocus();
    expect(changes).toHaveBeenLastCalledWith([
      { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
      { type: 'users', params: { userIds: ['u1'] } },
    ]);
    expect(
      screen
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('aria-label')),
    ).toEqual(['1. Users with a role', '2. Specific users']);
    await user.click(
      screen.getByRole('button', {
        name: 'Remove 1. Users with a role',
      }),
    );
    expect(changes).toHaveBeenLastCalledWith([
      { type: 'users', params: { userIds: ['u1'] } },
    ]);
  },
);

it.each([
  ['touch', 'handle'],
  ['touch', 'card'],
  ['pen', 'handle'],
  ['pen', 'card'],
])(
  'a %s pointer from the %s sorts only from the handle, without a native drag',
  async (pointerType, origin) => {
    const changes = vi.fn();
    const initial = [
      { type: 'users', params: { userIds: ['u1'] } },
      { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
    ];
    await renderWithApp(<Harness initial={initial} onChange={changes} />, {
      namespace,
      namespaces,
      services,
      fetch: answerApi(api()),
    });
    const list = await screen.findByRole('list', { name: 'Selected people' });
    const [first, second] = within(list).getAllByRole('listitem');
    const handle = within(first!).getByRole('button', { name: /Reorder/ });
    // jsdom has no pointer capture or layout hit testing.
    const capture = vi.fn();
    Object.defineProperties(first!, {
      setPointerCapture: { configurable: true, value: capture },
      hasPointerCapture: {
        configurable: true,
        value: (id: number) => id === 7,
      },
    });
    const previous = Object.getOwnPropertyDescriptor(
      document,
      'elementFromPoint',
    );
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => second,
    });
    try {
      const pointer = { pointerType, pointerId: 7, isPrimary: true, button: 0 };
      const down = fireEvent.pointerDown(
        origin === 'handle' ? handle : first!,
        pointer,
      );
      expect(first).toHaveAttribute('draggable', 'false');
      if (origin === 'card') {
        // A finger on the card scrolls the page: no capture, no prevented default, no reordering.
        expect(down).toBe(true);
        expect(capture).not.toHaveBeenCalled();
        fireEvent.pointerMove(first!, { ...pointer, clientY: 80 });
        fireEvent.pointerUp(first!, { ...pointer, clientY: 80 });
        expect(changes).not.toHaveBeenCalled();
        return;
      }
      expect(capture).toHaveBeenCalledWith(7);
      fireEvent.pointerMove(first!, { ...pointer, clientY: 80 });
      fireEvent.pointerUp(first!, { ...pointer, clientY: 80 });
      expect(changes).toHaveBeenCalledExactlyOnceWith([initial[1], initial[0]]);
    } finally {
      if (previous)
        Object.defineProperty(document, 'elementFromPoint', previous);
      else Reflect.deleteProperty(document, 'elementFromPoint');
    }
  },
);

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
  expect(
    await screen.findByDisplayValue('Deleted role: archived'),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'The way of choosing people “manager” is not available in this application. Remove it or install the plugin that provides it.',
    ),
  ).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  const condition = await screen.findByRole('listitem', {
    name: '2. Users with a role',
  });
  expect(
    await within(condition).findByText(
      'Something this selection refers to no longer exists, such as a deleted role. Update or remove it.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'A selection could not be resolved.',
  );
});

it('says previewing needs permission to view users when the server refuses it', async () => {
  const user = userEvent.setup();
  const calls = api(() =>
    Response.json(
      {
        error: {
          code: 403,
          status: 'PERMISSION_DENIED',
          message: 'Authorization denied',
        },
      },
      { status: 403 },
    ),
  );
  await renderWithApp(
    <Harness initial={[{ type: 'users', params: { userIds: ['u1'] } }]} />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  await user.click(
    await screen.findByRole('button', { name: 'Preview users' }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Previewing users needs permission to view users.',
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
    "This selection's saved settings are invalid. Reset it or remove it.";
  expect(await screen.findAllByText(invalid)).toHaveLength(4);
  expect(changes).not.toHaveBeenCalled();

  // Preview refuses locally, naming each invalid condition, without asking the server.
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(
    within(
      screen.getByRole('listitem', { name: '2. Users with a role' }),
    ).getByText('This selection is incomplete or invalid.'),
  ).toBeInTheDocument();

  await user.click(
    within(
      screen.getByRole('listitem', { name: '1. Specific users' }),
    ).getByRole('button', { name: 'Reset selection' }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'users', params: { userIds: [] } },
    { type: 'role', params: 'reviewer' },
    { type: 'users', params: { userIds: [42] } },
    { type: 'fragile', params: { anything: true } },
  ]);
  expect(
    await screen.findByRole('combobox', {
      name: 'Search users for 1. Specific users',
    }),
  ).toBeInTheDocument();
  await user.click(
    screen.getByRole('button', {
      name: 'Remove 2. Users with a role',
    }),
  );
  await user.click(
    within(screen.getByRole('listitem', { name: '3. Fragile' })).getByRole(
      'button',
      { name: 'Reset selection' },
    ),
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
        { type: 'department', params: { departmentIds: ['sales'] } },
      ]}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  await user.click(
    await screen.findByRole('button', { name: 'Preview users' }),
  );
  expect(
    within(
      screen.getByRole('listitem', { name: '2. Users with a role' }),
    ).getByText('Complete this selection or remove it.'),
  ).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'A selection could not be resolved.',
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
  await user.click(screen.getByRole('button', { name: 'Add people' }));
  await user.click(
    await screen.findByRole('menuitem', { name: 'Users with a role' }),
  );
  await user.click(
    screen.getByRole('button', {
      name: 'Remove 2. Users with a role',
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

it('chooses one role, or several once Multiple roles is on, and previews what is saved', async () => {
  const user = userEvent.setup();
  const sent: unknown[] = [];
  const calls = api((call) => {
    sent.push((call.json as { conditions: unknown }).conditions);
    return { data: { userIds: ['u4'], total: 1, users: [people[4]] } };
  });
  const changes = vi.fn();
  await renderWithApp(<Harness onChange={changes} />, {
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  await user.click(await screen.findByRole('button', { name: 'Add people' }));
  await user.click(
    await screen.findByRole('menuitem', { name: 'Users with a role' }),
  );
  const switchControl = await screen.findByRole('switch', {
    name: 'Multiple roles',
  });
  expect(switchControl).not.toBeChecked();
  const search = await screen.findByRole('combobox', {
    name: 'Search roles for 1. Users with a role',
  });
  await waitFor(() => expect(search).toBeEnabled());
  await user.click(search);
  await user.click(await screen.findByRole('option', { name: 'Reviewer' }));
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'role', params: { scope: 'app', roles: ['reviewer'] } },
  ]);
  // A single choice replaces the role rather than adding one.
  await user.click(search);
  await user.click(await screen.findByRole('option', { name: 'Finance' }));
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'role', params: { scope: 'app', roles: ['finance'] } },
  ]);

  await user.click(switchControl);
  await user.click(
    screen.getByRole('combobox', {
      name: 'Search roles for 1. Users with a role',
    }),
  );
  await user.click(await screen.findByRole('option', { name: 'Reviewer' }));
  const several = {
    type: 'role',
    params: { scope: 'app', roles: ['finance', 'reviewer'], multiple: true },
  };
  expect(changes).toHaveBeenLastCalledWith([several]);
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(
    await screen.findByRole('region', { name: 'Preview result' }),
  ).toHaveTextContent('Person 04');
  expect(sent).toEqual([[several]]);

  // Back to one role: the first chosen one stays.
  await user.click(screen.getByRole('switch', { name: 'Multiple roles' }));
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'role', params: { scope: 'app', roles: ['finance'] } },
  ]);
});

it('opens a saved single-role condition as one role, and keeps it when Multiple roles is turned on', async () => {
  const user = userEvent.setup();
  const changes = vi.fn();
  await renderWithApp(
    <Harness
      initial={[{ type: 'role', params: { scope: 'app', roles: ['finance'] } }]}
      onChange={changes}
    />,
    { namespace, namespaces, services, fetch: answerApi(api()) },
  );
  expect(await screen.findByDisplayValue('Finance')).toBeInTheDocument();
  const switchControl = screen.getByRole('switch', { name: 'Multiple roles' });
  expect(switchControl).not.toBeChecked();
  await user.click(switchControl);
  expect(changes).toHaveBeenLastCalledWith([
    {
      type: 'role',
      params: { scope: 'app', roles: ['finance'], multiple: true },
    },
  ]);
  expect(await screen.findByText('Finance')).toBeInTheDocument();
});

it('opens several roles saved before Multiple roles existed with the switch on, and previews them all', async () => {
  const user = userEvent.setup();
  const sent: unknown[] = [];
  const calls = api((call) => {
    sent.push((call.json as { conditions: unknown }).conditions);
    return { data: { userIds: ['u1'], total: 1, users: [people[1]] } };
  });
  const legacy = [
    { type: 'role', params: { scope: 'app', roles: ['reviewer', 'finance'] } },
  ];
  await renderWithApp(<Harness initial={legacy} />, {
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  const card = await screen.findByRole('listitem', {
    name: '1. Users with a role',
  });
  expect(await within(card).findByText('Reviewer')).toBeInTheDocument();
  expect(within(card).getByText('Finance')).toBeInTheDocument();
  expect(
    within(card).getByRole('switch', { name: 'Multiple roles' }),
  ).toBeChecked();
  expect(
    within(card).queryByText(
      "This selection's saved settings are invalid. Reset it or remove it.",
    ),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(await screen.findByText('Person 01')).toBeInTheDocument();
  // The saved settings are previewed as they are, as the server resolves them at run time.
  expect(sent).toEqual([legacy]);
});

it('marks several roles with Multiple roles off, or several departments without multiple, as invalid, as the server does, without asking it', async () => {
  const user = userEvent.setup();
  const calls = api();
  await renderWithApp(
    <Harness
      initial={[
        {
          type: 'role',
          params: {
            scope: 'app',
            roles: ['reviewer', 'finance'],
            multiple: false,
          },
        },
        { type: 'department', params: { departmentIds: ['sales', 'support'] } },
      ]}
    />,
    { namespace, namespaces, services, fetch: answerApi(calls) },
  );
  for (const name of ['1. Users with a role', '2. Department members'])
    expect(
      within(await screen.findByRole('listitem', { name })).getByText(
        "This selection's saved settings are invalid. Reset it or remove it.",
      ),
    ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'A selection could not be resolved.',
  );
  expect(calls).not.toHaveBeenCalledWith(
    expect.objectContaining({ path: 'users/scopes/resolve' }),
  );
});

it('previews for the person the caller names, and drops the preview when that person changes', async () => {
  const user = userEvent.setup();
  const sent: unknown[] = [];
  const calls = api((call) => {
    sent.push((call.json as { subjectId?: string }).subjectId);
    return { data: { userIds: ['u2'], total: 1, users: [people[2]] } };
  });
  function Subject(): ReactElement {
    const [subject, setSubject] = useState('u7');
    return (
      <>
        <button type='button' onClick={() => setSubject('u8')}>
          As u8
        </button>
        <UserScopePicker
          value={[{ type: 'users', params: { userIds: ['u2'] } }]}
          onChange={() => undefined}
          previewSubjectId={subject}
        />
      </>
    );
  }
  await renderWithApp(<Subject />, {
    namespace,
    namespaces,
    services,
    fetch: answerApi(calls),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Preview users' }),
  );
  expect(
    await screen.findByRole('region', { name: 'Preview result' }),
  ).toHaveTextContent('Person 02');
  await user.click(screen.getByRole('button', { name: 'As u8' }));
  expect(
    screen.queryByRole('region', { name: 'Preview result' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  await screen.findByRole('region', { name: 'Preview result' });
  expect(sent).toEqual(['u7', 'u8']);
});

it('gives a replaced configuration of the same length fresh conditions, and keeps them across its own edits', async () => {
  const user = userEvent.setup();
  await renderWithApp(
    <Switcher
      configurations={{
        A: [{ type: 'role', params: { scope: 'app', roles: ['reviewer'] } }],
        B: [{ type: 'role', params: { scope: 'app', roles: ['finance'] } }],
      }}
    />,
    { namespace, namespaces, services, fetch: answerApi(api()) },
  );
  const list = await screen.findByRole('list', { name: 'Selected people' });
  const before = within(list).getByRole('listitem');
  await user.click(screen.getByRole('button', { name: 'Show B' }));
  // Another configuration with as many conditions does not reuse the previous condition's editor.
  const replaced = within(list).getByRole('listitem');
  expect(replaced).not.toBe(before);
  await user.click(screen.getByRole('button', { name: 'Show A' }));
  const again = within(list).getByRole('listitem');
  expect(again).not.toBe(replaced);
});

it('groups the menu, offers each choice of a type once, and asks whom to preview a relative condition for', async () => {
  const user = userEvent.setup();
  let refuse = false;
  const calls = api((call) => {
    if (refuse)
      return Response.json(
        { error: { code: 403, status: 'PERMISSION_DENIED', message: 'No' } },
        { status: 403 },
      );
    const { subjectId } = call.json as { subjectId?: string };
    return {
      data: {
        userIds: ['u7'],
        total: 1,
        users: [people[7]],
        subject: people.find((person) => person.id === subjectId),
        traces: [
          {
            condition: 0,
            steps: [
              { label: { text: 'Sales' }, note: { text: 'no leader' } },
              { label: { text: 'Head office' } },
            ],
            total: 1,
            users: [people[7]],
          },
        ],
      },
    };
  });
  const changes = vi.fn();
  type Params = { readonly from?: 'subject' };
  function Host({
    fixedOnly = false,
    initial = [],
  }: {
    readonly fixedOnly?: boolean;
    readonly initial?: UserScopeCondition[];
  }): ReactElement {
    const [value, setValue] = useState<UserScopeCondition[]>(initial);
    return (
      <UserScopePicker
        previewSubjectLabel='Started by'
        scene={{
          subject: true,
          subjectLabel: 'the applicant',
          variables: true,
          fields: [],
          groups: [
            ...(fixedOnly
              ? []
              : [
                  { key: 'subject' as const, title: 'About the applicant' },
                  { key: 'variables' as const, title: 'From the form' },
                ]),
            { key: 'fixed', title: 'Fixed people' },
          ],
        }}
        value={value}
        onChange={(next) => {
          setValue(next);
          changes(next);
        }}
      />
    );
  }
  const { rerender } = await renderWithApp(<Host />, {
    namespace,
    namespaces,
    fetch: answerApi(calls),
    services(app) {
      new UsersClientServiceProvider(app).register();
      const registry = app.container.resolve(userScopeTypesToken);
      registry.add<Params>({
        key: 'leaders',
        title: 'Leaders',
        needs: (params) => (params.from ? { subject: true } : {}),
        defaultParams: () => ({}),
        choices: [
          {
            key: 'own',
            title: 'Leaders relative to someone',
            requires: { subject: true },
            defaultParams: () => ({ from: 'subject' }),
            matches: (params) => params.from === 'subject',
          },
          {
            key: 'fixed',
            title: 'Leaders of chosen ones',
            defaultParams: () => ({}),
            matches: (params) => !params.from,
          },
        ],
        Editor: ({ scene }) => <span>Relative to {scene.subjectLabel}</span>,
      });
      registry.add({
        key: 'old',
        title: 'Old leaders',
        retired: true,
        defaultParams: () => ({}),
        Editor: () => <span>Still here</span>,
      });
    },
  });
  await user.click(await screen.findByRole('button', { name: 'Add people' }));
  // A group nothing belongs to is left out, and so is the retired type.
  expect(
    (await screen.findAllByRole('group')).map((group) => [
      group.firstChild?.textContent,
      ...within(group)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ]),
  ).toEqual([
    ['About the applicant', 'Leaders relative to someone'],
    [
      'Fixed people',
      'Specific users',
      'Users with a role',
      'Leaders of chosen ones',
    ],
  ]);
  await user.click(
    screen.getByRole('menuitem', { name: 'Leaders relative to someone' }),
  );
  expect(changes).toHaveBeenLastCalledWith([
    { type: 'leaders', params: { from: 'subject' } },
  ]);
  expect(screen.getByText('Relative to the applicant')).toBeVisible();

  const resolved = () =>
    calls.mock.calls
      .map(([call]) => call)
      .filter((call) => call.path === 'users/scopes/resolve');
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(resolved()).toEqual([]);
  const field = screen.getByRole('combobox', { name: 'Started by' });
  await user.click(field);
  await user.click(await screen.findByRole('option', { name: /Person 03/ }));
  const result = await screen.findByRole('region', { name: 'Preview result' });
  expect(resolved()[0]?.json).toMatchObject({ subjectId: 'u3' });
  expect(within(result).getAllByText('→')[0]?.parentElement).toHaveTextContent(
    'Person 03 → Sales (no leader) → Head office → Person 07',
  );

  // Previewing for someone else takes the right to edit them, which the message says.
  refuse = true;
  await user.click(screen.getByRole('button', { name: 'Preview users' }));
  expect(
    await screen.findByText(enUS.userScopes.errors.previewForForbidden),
  ).toBeVisible();

  // A scene without the group no longer offers it, while a saved condition stays editable.
  rerender(
    <Host
      key='fixed'
      fixedOnly
      initial={[
        { type: 'leaders', params: { from: 'subject' } },
        { type: 'old', params: {} },
      ]}
    />,
  );
  expect(await screen.findByText('Relative to the applicant')).toBeVisible();
  expect(screen.getByText('Still here')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Add people' }));
  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual(['Specific users', 'Users with a role', 'Leaders of chosen ones']);
});
