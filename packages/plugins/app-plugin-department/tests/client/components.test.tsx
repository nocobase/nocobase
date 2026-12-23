import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import {
  UserScopePicker,
  UserScopeTypeRegistry,
  userScopeTypesToken,
  type UserScopeCondition,
} from '@nocobase/app-plugin-users/client';
import type { ClientApplication } from '@nocobase/app-client';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState, type ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import department, {
  DepartmentDirectoryProvider,
  DepartmentFilterTree,
  DepartmentName,
  DepartmentPeoplePicker,
  DepartmentSelect,
  departmentClientExtensionsToken,
  useMyDepartments,
  type DepartmentDirectoryClient,
  type DepartmentFilterValue,
} from '../../client/index.js';
import * as fixtures from '../fixtures/picker-directory.js';

interface Call {
  readonly path: string;
  readonly query?: Readonly<Record<string, string | readonly string[]>>;
}

// Where each fixture person works, and the departments each department contains, as the server reads them.
const worksIn: Readonly<Record<string, readonly string[]>> = {
  alice: ['platform'],
  bob: ['testing'],
  dave: ['platform', 'testing'],
};
const subtree: Readonly<Record<string, readonly string[]>> = {
  rd: ['rd', 'platform', 'testing'],
};

function listPeople(
  call: Call,
  everyone: readonly (typeof fixtures.people)[number][] = fixtures.people,
) {
  const { scope, departmentId, includeDescendants, search } = call.query ?? {};
  const within =
    scope === 'department'
      ? includeDescendants === 'true'
        ? (subtree[String(departmentId)] ?? [String(departmentId)])
        : [String(departmentId)]
      : undefined;
  const matched = everyone.filter(
    (person) =>
      (scope !== 'unassigned' || !worksIn[person.id]) &&
      (!within ||
        (worksIn[person.id] ?? []).some((id) => within.includes(id))) &&
      (!search || person.name.toLowerCase().includes(String(search))),
  );
  const page = Number(call.query?.page ?? 1);
  const size = Number(call.query?.pageSize ?? 50);
  return {
    data: matched.slice((page - 1) * size, page * size),
    meta: { total: matched.length },
  };
}

/** The business people list: enabled people only, by name, with nothing beyond who they are. */
function listCandidates(
  call: Call,
  everyone: readonly (typeof fixtures.people)[number][] = fixtures.people,
) {
  const { departmentId, includeDescendants, q, ids } = call.query ?? {};
  const within =
    departmentId === undefined
      ? undefined
      : includeDescendants === 'false'
        ? [String(departmentId)]
        : (subtree[String(departmentId)] ?? [String(departmentId)]);
  const named = ids === undefined ? undefined : String(ids).split(',');
  const matched = everyone.filter(
    (person) =>
      !person.disabled &&
      (!within ||
        (worksIn[person.id] ?? []).some((id) => within.includes(id))) &&
      (!named || named.includes(person.id)) &&
      (!q || person.name.toLowerCase().includes(String(q).toLowerCase())),
  );
  const page = Number(call.query?.page ?? 1);
  const size = Number(call.query?.pageSize ?? 50);
  return {
    data: matched
      .slice((page - 1) * size, page * size)
      .map(({ id, name, username }) => ({ id, name, username })),
    meta: { total: matched.length, page, pageSize: size },
  };
}

function directory(overrides: Partial<Record<string, unknown>> = {}) {
  const calls = vi.fn((call: Call) => {
    if (call.path in overrides) {
      const answer = overrides[call.path];
      return typeof answer === 'function' ? answer(call) : answer;
    }
    switch (call.path) {
      case 'departments/options':
        return { data: fixtures.options, meta: { total: 4 } };
      case 'departments/me':
        return { data: fixtures.mine };
      case 'departments/names': {
        const ids = String(call.query?.ids).split(',');
        return {
          data: fixtures.names.filter((item) => ids.includes(item.id)),
        };
      }
      case 'departments/tree':
        return { data: fixtures.tree };
      case 'departments/people':
        return listPeople(call);
      case 'departments/candidates':
        return listCandidates(call);
      default:
        return new Response(null, { status: 404 });
    }
  });
  return { calls, fetch: answerApi(calls) };
}

const plugins = [department()];
// Stands in for the Users plugin's registry, whose own client plugin needs the authentication plugin's providers.
const services = (app: ClientApplication) =>
  app.container.instance(userScopeTypesToken, new UserScopeTypeRegistry());

function Field(props: {
  readonly multiple?: boolean;
  readonly defaultToPrimary?: boolean;
  readonly onChange: (value: unknown) => void;
}): ReactElement {
  const [value, setValue] = useState<string | string[] | null>(null);
  return (
    <DepartmentSelect
      aria-label='Contract department'
      value={value}
      multiple={props.multiple}
      defaultToPrimary={props.defaultToPrimary}
      source='mine'
      onChange={(next) => {
        setValue(next);
        props.onChange(next);
      }}
    />
  );
}

it('chooses one department, keeping ancestors visible but not choosable, and shows its path', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const { calls, fetch } = directory();
  await renderWithApp(<Field onChange={onChange} />, {
    plugins,
    services,
    fetch,
  });

  await user.click(screen.getByRole('button', { name: 'Contract department' }));
  const dialog = await screen.findByRole('dialog', {
    name: 'Choose a department',
  });
  expect(calls).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'departments/options',
      query: { source: 'mine' },
    }),
  );
  const rd = within(dialog).getByRole('button', { name: /^R&D/ });
  expect(rd).toBeDisabled();
  expect(rd).toHaveTextContent('Not available to you');
  // Only Cancel: a click on a department chooses it and closes the dialog.
  expect(
    within(dialog).queryByRole('button', { name: 'Confirm' }),
  ).not.toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Platform' }));
  expect(onChange).toHaveBeenLastCalledWith('platform');
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.getByText('R&D/Platform')).toBeVisible();
});

it('chooses several departments and narrows the tree by search', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  await renderWithApp(<Field multiple onChange={onChange} />, {
    plugins,
    services,
    fetch: directory().fetch,
  });

  await user.click(screen.getByRole('button', { name: 'Contract department' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(
    within(dialog).getByRole('searchbox', { name: 'Search department names' }),
    'test',
  );
  expect(within(dialog).queryByText('Platform')).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('checkbox', { name: /Testing/ }));
  await user.clear(within(dialog).getByRole('searchbox'));
  await user.click(within(dialog).getByRole('checkbox', { name: /Platform/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  // The order of the tree, not of the clicks.
  expect(onChange).toHaveBeenLastCalledWith(['platform', 'testing']);
  expect(
    screen.getByRole('button', { name: 'Remove R&D/Testing' }),
  ).toBeVisible();
});

it('starts with the primary department only when the source offers it', async () => {
  const onChange = vi.fn();
  await renderWithApp(<Field defaultToPrimary onChange={onChange} />, {
    plugins,
    services,
    fetch: directory().fetch,
  });
  await waitFor(() => expect(onChange).toHaveBeenCalledWith('platform'));

  const elsewhere = vi.fn();
  const { calls, fetch } = directory({
    'departments/options': {
      data: fixtures.options.map((item) => ({
        ...item,
        selectable: item.id === 'testing',
      })),
      meta: { total: 4 },
    },
  });
  await renderWithApp(<Field defaultToPrimary onChange={elsewhere} />, {
    plugins,
    services,
    fetch,
  });
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'departments/me' }),
    ),
  );
  expect(elsewhere).not.toHaveBeenCalled();
});

it('shows names and paths from one request, marking a deleted department', async () => {
  const { calls, fetch } = directory();
  await renderWithApp(
    <ul>
      <li>
        <DepartmentName id='platform' />
      </li>
      <li>
        <DepartmentName id='platform' mode='path' />
      </li>
      <li>
        <DepartmentName id='old' />
      </li>
    </ul>,
    { plugins, services, fetch },
  );
  expect(await screen.findByText('R&D/Platform')).toBeVisible();
  expect(screen.getByText('Platform')).toBeVisible();
  expect(screen.getByText('Legacy')).toBeVisible();
  expect(screen.getByText('Deleted')).toBeVisible();
  const lookups = calls.mock.calls.filter(
    ([call]) => call.path === 'departments/names',
  );
  expect(lookups).toEqual([
    [expect.objectContaining({ query: { ids: 'platform,old' } })],
  ]);
});

function MyDepartments(): ReactElement {
  const { data, loading } = useMyDepartments();
  if (loading) return <p>Loading</p>;
  return (
    <ol>
      {data.map((item) => (
        <li key={item.id}>
          {item.path}
          {item.isPrimary ? ' (primary)' : ''}
          {item.isLeader ? ' (head)' : ''}
        </li>
      ))}
    </ol>
  );
}

it("reads the signed-in person's own departments, the primary one first", async () => {
  await renderWithApp(<MyDepartments />, {
    plugins,
    services,
    fetch: directory().fetch,
  });
  const items = await screen.findAllByRole('listitem');
  expect(items.map((item) => item.textContent)).toEqual([
    'R&D/Platform (primary)',
    'R&D/Testing (head)',
  ]);
});

function Filter(props: {
  readonly variant: 'sidebar' | 'bar';
  readonly onChange: (value: DepartmentFilterValue) => void;
}): ReactElement {
  const [value, setValue] = useState<DepartmentFilterValue>({
    departmentIds: [],
    includeDescendants: true,
  });
  return (
    <DepartmentFilterTree
      variant={props.variant}
      value={value}
      onChange={(next) => {
        setValue(next);
        props.onChange(next);
      }}
    />
  );
}

it('filters by a department from the sidebar and by several from the bar', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  await renderWithApp(<Filter variant='sidebar' onChange={onChange} />, {
    plugins,
    services,
    fetch: directory().fetch,
  });
  const sidebar = await screen.findByRole('complementary', {
    name: 'Filter by department',
  });
  await user.click(
    await within(sidebar).findByRole('button', { name: 'Platform' }),
  );
  expect(onChange).toHaveBeenLastCalledWith({
    departmentIds: ['platform'],
    includeDescendants: true,
  });
  await user.click(
    within(sidebar).getByRole('switch', { name: 'Include sub-departments' }),
  );
  expect(onChange).toHaveBeenLastCalledWith({
    departmentIds: ['platform'],
    includeDescendants: false,
  });
  await user.click(
    within(sidebar).getByRole('button', { name: 'All departments' }),
  );
  expect(onChange).toHaveBeenLastCalledWith({
    departmentIds: [],
    includeDescendants: false,
  });
});

it('filters by several departments from the bar', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  await renderWithApp(<Filter variant='bar' onChange={onChange} />, {
    plugins,
    services,
    fetch: directory().fetch,
  });
  await user.click(
    screen.getByRole('button', { name: 'Department: All departments' }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Filter by department',
  });
  await user.click(within(dialog).getByRole('checkbox', { name: /Platform/ }));
  await user.click(within(dialog).getByRole('checkbox', { name: /Testing/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenLastCalledWith({
    departmentIds: ['platform', 'testing'],
    includeDescendants: true,
  });
  expect(
    screen.getByRole('button', { name: 'Department: Platform +1' }),
  ).toBeVisible();
});

it('chooses people by group and search, keeping ruled-out people unchosen', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const { calls, fetch } = directory();
  await renderWithApp(
    <DepartmentPeoplePicker
      data='management'
      value={[]}
      departmentId='platform'
      disabledUserIds={{ bob: 'Cannot report to themselves' }}
      onChange={onChange}
    />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  expect(
    await within(dialog).findByRole('button', { name: 'Everyone (4)' }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Unassigned (1)' }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Platform (2)' }),
  ).toBeVisible();

  const alice = await within(dialog).findByRole('checkbox', { name: /Alice/ });
  expect(alice).toHaveAttribute('aria-disabled', 'true');
  expect(within(dialog).getByText('Already in this department')).toBeVisible();
  expect(within(dialog).getByRole('checkbox', { name: /Bob/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(within(dialog).getByText('Cannot report to themselves')).toBeVisible();
  // Select all takes only the people who can be chosen.
  await user.click(
    within(dialog).getByRole('button', { name: 'Select all 1' }),
  );
  expect(within(dialog).getByText('Selected: 1')).toBeVisible();

  await user.click(
    within(dialog).getByRole('button', { name: 'Unassigned (1)' }),
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'departments/people',
        query: expect.objectContaining({ scope: 'unassigned' }),
      }),
    ),
  );
  await user.type(
    within(dialog).getByRole('searchbox', { name: 'Search name or username' }),
    'car',
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({
        query: expect.objectContaining({ search: 'car' }),
      }),
    ),
  );
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenCalledWith(
    ['carol'],
    [expect.objectContaining({ id: 'carol', name: 'Carol' })],
  );
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

it('applies only what the current source offers after the source changes', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const east = {
    id: 'east',
    name: 'East Sales',
    parentId: 'sales',
    path: 'Sales/East Sales',
    selectable: true,
  };
  const mine = deferred<unknown>();
  const { fetch } = directory({
    'departments/options': (call: Call) =>
      call.query?.source === 'mine'
        ? mine.promise
        : { data: [...fixtures.options, east], meta: { total: 5 } },
  });
  const field = (source: string) => (
    <DepartmentSelect
      aria-label='Contract department'
      value={[]}
      multiple
      source={source}
      onChange={onChange}
    />
  );
  const { rerender } = await renderWithApp(field('any'), {
    plugins,
    services,
    fetch,
  });

  await user.click(screen.getByRole('button', { name: 'Contract department' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    await within(dialog).findByRole('checkbox', { name: /East Sales/ }),
  );
  await user.click(within(dialog).getByRole('checkbox', { name: /Platform/ }));
  rerender(field('mine'));
  // While the new source loads, nothing from the old one can be chosen or applied.
  expect(within(dialog).queryByText('East Sales')).not.toBeInTheDocument();
  expect(
    within(dialog).getByRole('button', { name: 'Confirm' }),
  ).toBeDisabled();

  mine.resolve({ data: fixtures.options, meta: { total: 4 } });
  await within(dialog).findByRole('checkbox', { name: /Platform/ });
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenLastCalledWith(['platform']);
});

it('marks only the people who work directly in the department they join', async () => {
  const user = userEvent.setup();
  await renderWithApp(
    <DepartmentPeoplePicker
      data='management'
      value={[]}
      departmentId='rd'
      onChange={vi.fn()}
    />,
    { plugins, services, fetch: directory().fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  // Browsing R&D lists the people of its sub-departments, who do not work in R&D itself.
  await user.click(await within(dialog).findByRole('button', { name: /^R&D/ }));
  expect(
    await within(dialog).findByRole('checkbox', { name: /Alice/ }),
  ).not.toHaveAttribute('aria-disabled');
  expect(
    within(dialog).queryByText('Already in this department'),
  ).not.toBeInTheDocument();
});

it('marks the people of the department they join while another group is shown', async () => {
  const user = userEvent.setup();
  const dave = {
    ...fixtures.people[0]!,
    id: 'dave',
    name: 'Dave',
    username: 'dave',
    inDepartment: false,
  };
  const { fetch } = directory({
    'departments/people': (call: Call) =>
      listPeople(call, [...fixtures.people, dave]),
  });
  await renderWithApp(
    <DepartmentPeoplePicker
      data='management'
      value={[]}
      departmentId='testing'
      onChange={vi.fn()}
    />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('button', { name: /^Testing/ }),
  );
  expect(
    await within(dialog).findByRole('checkbox', { name: /Bob/ }),
  ).toHaveAttribute('aria-disabled', 'true');
  await user.click(within(dialog).getByRole('button', { name: /^Platform/ }));
  expect(
    await within(dialog).findByRole('checkbox', { name: /Alice/ }),
  ).not.toHaveAttribute('aria-disabled');
  // Dave also works in Testing, so he stays out of the choice from the Platform group.
  expect(
    within(dialog).getByRole('checkbox', { name: /Dave/ }),
  ).toHaveAttribute('aria-disabled', 'true');
});

it('keeps the list shown when a page of an earlier list arrives late', async () => {
  const user = userEvent.setup();
  const crowd = Array.from({ length: 60 }, (_, index) => ({
    ...fixtures.people[0]!,
    id: `p${index}`,
    name: `Person ${index}`,
    username: `p${index}`,
  }));
  const late = deferred<unknown>();
  const { fetch } = directory({
    'departments/people': (call: Call) =>
      call.query?.scope === 'all' && call.query.page === '2'
        ? late.promise
        : listPeople(
            call,
            call.query?.scope === 'unassigned' ? fixtures.people : crowd,
          ),
  });
  await renderWithApp(
    <DepartmentPeoplePicker data='management' value={[]} onChange={vi.fn()} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('button', { name: 'Load more' }),
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Unassigned (1)' }),
  );
  expect(
    await within(dialog).findByRole('checkbox', { name: /Carol/ }),
  ).toBeVisible();

  late.resolve(listPeople({ path: '', query: { page: '2' } }, crowd));
  // Let the late answer travel through the API client and render before looking again.
  await act(() => new Promise((done) => setTimeout(done, 0)));
  expect(within(dialog).getByRole('checkbox', { name: /Carol/ })).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: 'Load more' }),
  ).not.toBeInTheDocument();
  expect(within(dialog).queryByText('Person 55')).not.toBeInTheDocument();
});

it('shows a department renamed or deleted since an earlier name was shown', async () => {
  let current = fixtures.names;
  const { calls, fetch } = directory({
    'departments/names': () => ({ data: current }),
  });
  const { rerender } = await renderWithApp(<DepartmentName id='platform' />, {
    plugins,
    services,
    fetch,
  });
  expect(await screen.findByText('Platform')).toBeVisible();

  current = [{ id: 'platform', name: 'Core', path: 'R&D/Core', deleted: true }];
  rerender(<p>elsewhere</p>);
  rerender(<DepartmentName id='platform' />);
  expect(await screen.findByText('Core')).toBeVisible();
  expect(screen.getByText('Deleted')).toBeVisible();
  expect(
    calls.mock.calls.filter(([call]) => call.path === 'departments/names'),
  ).toHaveLength(2);
});

it('loads the next people as the end of the list scrolls into view', async () => {
  const user = userEvent.setup();
  const observers: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  const crowd = Array.from({ length: 60 }, (_, index) => ({
    ...fixtures.people[2]!,
    id: `p${index}`,
    name: `Person ${index}`,
    username: `p${index}`,
  }));
  const { fetch } = directory({
    'departments/people': (call: Call) => listPeople(call, crowd),
  });
  try {
    await renderWithApp(
      <DepartmentPeoplePicker
        data='management'
        value={[]}
        onChange={vi.fn()}
      />,
      { plugins, services, fetch },
    );
    await user.click(screen.getByRole('button', { name: 'Choose people' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
    await within(dialog).findByText('Person 49');
    act(() =>
      observers.at(-1)?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    );
    expect(await within(dialog).findByText('Person 59')).toBeVisible();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('names and applies a person chosen on a later page when the picker opens again', async () => {
  const user = userEvent.setup();
  const observers: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  const crowd = Array.from({ length: 60 }, (_, index) => ({
    ...fixtures.people[2]!,
    id: `p${index}`,
    name: `Person ${index}`,
    username: `p${index}`,
  }));
  const { fetch } = directory({
    'departments/people': (call: Call) => listPeople(call, crowd),
  });
  const changes = vi.fn();
  function Host(): ReactElement {
    const [value, setValue] = useState<string[]>([]);
    return (
      <DepartmentPeoplePicker
        data='management'
        value={value}
        onChange={(ids, people) => {
          setValue(ids);
          changes(ids, people);
        }}
      />
    );
  }
  try {
    await renderWithApp(<Host />, { plugins, services, fetch });
    await user.click(screen.getByRole('button', { name: 'Choose people' }));
    let dialog = await screen.findByRole('dialog', { name: 'Choose people' });
    await within(dialog).findByText('Person 49');
    act(() =>
      observers.at(-1)?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    );
    await user.click(
      await within(dialog).findByRole('checkbox', { name: /Person 55/ }),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await user.click(screen.getByRole('button', { name: 'Selected: 1' }));
    dialog = await screen.findByRole('dialog', { name: 'Choose people' });
    await within(dialog).findByText('Person 0');
    expect(
      within(dialog).getByRole('button', { name: 'Remove Person 55' }),
    ).toBeVisible();
    expect(within(dialog).queryByText('p55')).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(changes).toHaveBeenLastCalledWith(
      ['p55'],
      [expect.objectContaining({ id: 'p55', name: 'Person 55' })],
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

it('chooses people for a business form from what users.view shows, without the management directory', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const { calls, fetch } = directory({
    'departments/candidates': (call: Call) =>
      call.query?.departmentId === 'testing'
        ? new Response(
            JSON.stringify({ error: { code: 'NOT_FOUND', message: 'gone' } }),
            { status: 404, headers: { 'content-type': 'application/json' } },
          )
        : listCandidates(call),
  });
  await renderWithApp(
    <DepartmentPeoplePicker value={[]} onChange={onChange} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  // No head counts and no Unassigned: the tree comes from the departments every signed-in person sees.
  expect(
    await within(dialog).findByRole('button', { name: 'Everyone' }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Platform' }),
  ).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: /Unassigned/ }),
  ).not.toBeInTheDocument();
  // Enabled people only, by name and username, without anyone's department or job title.
  expect(
    await within(dialog).findByRole('checkbox', { name: /Alice/ }),
  ).toBeVisible();
  expect(within(dialog).getByText(/· 2 people/)).toBeVisible();
  expect(within(dialog).queryByText('Bob')).not.toBeInTheDocument();
  expect(within(dialog).queryByText(/R&D\/Platform/)).not.toBeInTheDocument();

  // A department deleted meanwhile says so and shows everyone again.
  await user.click(within(dialog).getByRole('button', { name: 'Testing' }));
  expect(
    await within(dialog).findByText(
      'That department is no longer available. Showing everyone.',
    ),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Everyone' }),
  ).toHaveAttribute('aria-pressed', 'true');

  await user.type(
    within(dialog).getByRole('searchbox', { name: 'Search name or username' }),
    'car',
  );
  expect(await within(dialog).findByText(/· 1 people/)).toBeVisible();
  await user.click(within(dialog).getByRole('checkbox', { name: /Carol/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenCalledWith(
    ['carol'],
    [{ id: 'carol', name: 'Carol', username: 'carol', disabled: false }],
  );
  expect(calls).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'departments/candidates',
      query: expect.objectContaining({ q: 'car' }),
    }),
  );
  const read = new Set(calls.mock.calls.map(([call]) => call.path));
  expect(read.has('departments/tree')).toBe(false);
  expect(read.has('departments/people')).toBe(false);
});

it('lists nobody without users.view and never falls back to the management directory', async () => {
  const user = userEvent.setup();
  const { calls, fetch } = directory({
    'departments/candidates': () =>
      new Response(
        JSON.stringify({ error: { code: 'PERMISSION_DENIED', message: 'no' } }),
        { status: 403, headers: { 'content-type': 'application/json' } },
      ),
  });
  await renderWithApp(
    <DepartmentPeoplePicker value={[]} onChange={vi.fn()} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  expect(
    await within(dialog).findByText(
      "You don't have permission to view people.",
    ),
  ).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument();
  const read = new Set(calls.mock.calls.map(([call]) => call.path));
  expect(read.has('departments/tree')).toBe(false);
  expect(read.has('departments/people')).toBe(false);
});

it('fails to load with an injected directory that cannot list business candidates', async () => {
  const user = userEvent.setup();
  const people = vi.fn();
  const tree = vi.fn();
  const injected: DepartmentDirectoryClient = {
    myDepartments: async () => fixtures.mine,
    options: async () => fixtures.options,
    names: async () => fixtures.names,
    tree,
    people,
  };
  await renderWithApp(
    <DepartmentDirectoryProvider client={injected}>
      <DepartmentPeoplePicker value={[]} onChange={vi.fn()} />
    </DepartmentDirectoryProvider>,
    { plugins, services, fetch: directory().fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  expect(
    await within(dialog).findByRole('button', { name: 'Retry' }),
  ).toBeVisible();
  expect(people).not.toHaveBeenCalled();
  expect(tree).not.toHaveBeenCalled();
});

it('names an earlier business choice only while the person stays viewable', async () => {
  const user = userEvent.setup();
  let viewable = ['alice', 'carol'];
  const { fetch } = directory({
    'departments/candidates': (call: Call) =>
      listCandidates(
        call,
        fixtures.people.filter((person) => viewable.includes(person.id)),
      ),
  });
  const changes = vi.fn();
  function Host(): ReactElement {
    const [value, setValue] = useState<string[]>(['alice', 'zed']);
    return (
      <DepartmentPeoplePicker
        value={value}
        onChange={(ids, people) => {
          setValue(ids);
          changes(ids, people);
        }}
      />
    );
  }
  await renderWithApp(<Host />, { plugins, services, fetch });
  await user.click(screen.getByRole('button', { name: 'Selected: 2' }));
  let dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  expect(
    await within(dialog).findByRole('button', { name: 'Remove Alice' }),
  ).toBeVisible();
  // Someone the caller cannot view is shown by ID only.
  expect(
    within(dialog).getByRole('button', { name: 'Remove zed' }),
  ).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

  // Access changed: reopening asks again instead of reusing the name read before.
  viewable = ['carol'];
  await user.click(screen.getByRole('button', { name: 'Selected: 2' }));
  dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await within(dialog).findByRole('checkbox', { name: /Carol/ });
  expect(
    within(dialog).getByRole('button', { name: 'Remove alice' }),
  ).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: 'Remove Alice' }),
  ).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(changes).toHaveBeenLastCalledWith(['alice', 'zed'], []);
});

const denied = () =>
  new Response(
    JSON.stringify({ error: { code: 'PERMISSION_DENIED', message: 'no' } }),
    { status: 403, headers: { 'content-type': 'application/json' } },
  );

it('keeps only IDs once access is revoked in the open business picker and drops a late answer', async () => {
  const user = userEvent.setup();
  let revoked = false;
  let answerNames: (() => void) | undefined;
  const { fetch } = directory({
    'departments/candidates': (call: Call) => {
      if (revoked) return denied();
      // The earlier choice is named by a slow answer that arrives after access was revoked.
      if (call.query?.ids !== undefined)
        return new Promise((resolve) => {
          answerNames = () => resolve(listCandidates(call));
        });
      return listCandidates(call);
    },
  });
  const onChange = vi.fn();
  await renderWithApp(
    <DepartmentPeoplePicker value={['alice']} onChange={onChange} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Selected: 1' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('checkbox', { name: /Carol/ }),
  );
  expect(
    within(dialog).getByRole('button', { name: 'Remove Carol' }),
  ).toBeVisible();

  revoked = true;
  await user.type(
    within(dialog).getByRole('searchbox', { name: 'Search name or username' }),
    'a',
  );
  expect(
    await within(dialog).findByText(
      "You don't have permission to view people.",
    ),
  ).toBeVisible();
  await act(async () => answerNames?.());
  expect(
    within(dialog).getByRole('button', { name: 'Remove carol' }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Remove alice' }),
  ).toBeVisible();
  expect(within(dialog).queryByText(/· \d+ people/)).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenCalledWith(['alice', 'carol'], []);
});

it('forgets what the previous identity could see when the directory changes', async () => {
  const user = userEvent.setup();
  const client = (viewable: readonly string[]): DepartmentDirectoryClient => ({
    myDepartments: async () => fixtures.mine,
    options: async () => fixtures.options,
    names: async () => fixtures.names,
    tree: vi.fn(),
    people: vi.fn(),
    candidates: async (input) => {
      const result = listCandidates(
        {
          path: 'departments/candidates',
          query: {
            page: String(input.page),
            pageSize: String(input.pageSize),
            ...(input.ids ? { ids: input.ids.join(',') } : {}),
          },
        },
        fixtures.people.filter((person) => viewable.includes(person.id)),
      );
      return { items: result.data, total: result.meta.total };
    },
  });
  const control: { switchTo?: (next: DepartmentDirectoryClient) => void } = {};
  const onChange = vi.fn();
  function Host(): ReactElement {
    const [current, setCurrent] = useState(() => client(['alice', 'carol']));
    useEffect(() => {
      control.switchTo = setCurrent;
    }, []);
    return (
      <DepartmentDirectoryProvider client={current}>
        <DepartmentPeoplePicker value={[]} onChange={onChange} />
      </DepartmentDirectoryProvider>
    );
  }
  await renderWithApp(<Host />, {
    plugins,
    services,
    fetch: directory().fetch,
  });
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('checkbox', { name: /Alice/ }),
  );
  act(() => control.switchTo?.(client(['carol'])));
  await waitFor(() =>
    expect(
      within(dialog).queryByRole('checkbox', { name: /Alice/ }),
    ).not.toBeInTheDocument(),
  );
  expect(
    await within(dialog).findByRole('checkbox', { name: /Carol/ }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Remove alice' }),
  ).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenCalledWith(['alice'], []);
});

it('treats a refused or vanished later page like the first page', async () => {
  const user = userEvent.setup();
  const crowd = Array.from({ length: 60 }, (_, index) => ({
    ...fixtures.people[2]!,
    id: `p${index}`,
    name: `Person ${String(index).padStart(2, '0')}`,
    username: `p${index}`,
  }));
  let laterPage: 'denied' | 'gone' = 'denied';
  const { fetch } = directory({
    'departments/candidates': (call: Call) => {
      if (call.query?.page === '2')
        return laterPage === 'denied'
          ? denied()
          : new Response(
              JSON.stringify({ error: { code: 'NOT_FOUND', message: 'gone' } }),
              { status: 404, headers: { 'content-type': 'application/json' } },
            );
      // Everyone works in Platform.
      const { departmentId: _department, ...query } = call.query ?? {};
      return listCandidates({ ...call, query }, crowd);
    },
  });
  const onChange = vi.fn();
  await renderWithApp(
    <DepartmentPeoplePicker value={[]} onChange={onChange} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  let dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('checkbox', { name: /Person 00/ }),
  );
  await user.click(within(dialog).getByRole('button', { name: 'Load more' }));
  expect(
    await within(dialog).findByText(
      "You don't have permission to view people.",
    ),
  ).toBeVisible();
  expect(within(dialog).queryByText(/· 60 people/)).not.toBeInTheDocument();
  expect(
    within(dialog).queryByRole('button', { name: /Select all/ }),
  ).not.toBeInTheDocument();
  expect(
    within(dialog).getByRole('button', { name: 'Remove p0' }),
  ).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenLastCalledWith(['p0'], []);

  // A department deleted before its next page arrives returns to Everyone with a notice.
  laterPage = 'gone';
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('button', { name: 'Platform' }),
  );
  await within(dialog).findByText(/· 60 people/);
  await user.click(within(dialog).getByRole('button', { name: 'Load more' }));
  expect(
    await within(dialog).findByText(
      'That department is no longer available. Showing everyone.',
    ),
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'Everyone' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

it('closes the list once the name lookup is refused after the list arrived', async () => {
  const user = userEvent.setup();
  let refuseNames: (() => void) | undefined;
  const { fetch } = directory({
    'departments/candidates': (call: Call) =>
      call.query?.ids === undefined
        ? listCandidates(call)
        : new Promise((resolve) => {
            refuseNames = () => resolve(denied());
          }),
  });
  const onChange = vi.fn();
  await renderWithApp(
    <DepartmentPeoplePicker value={['alice']} onChange={onChange} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Selected: 1' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await within(dialog).findByRole('checkbox', { name: /Carol/ });
  expect(
    within(dialog).getByRole('button', { name: /Select all/ }),
  ).toBeVisible();

  await act(async () => refuseNames?.());
  expect(
    await within(dialog).findByText(
      "You don't have permission to view people.",
    ),
  ).toBeVisible();
  expect(within(dialog).queryByText(/· \d+ people/)).not.toBeInTheDocument();
  expect(
    within(dialog).queryByRole('button', { name: /Select all/ }),
  ).not.toBeInTheDocument();
  expect(
    within(dialog).queryByRole('checkbox', { name: /Carol/ }),
  ).not.toBeInTheDocument();
  expect(
    within(dialog).getByRole('button', { name: 'Remove alice' }),
  ).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(onChange).toHaveBeenCalledWith(['alice'], []);
});

const crowdOf = (size: number) =>
  Array.from({ length: size }, (_, index) => ({
    ...fixtures.people[2]!,
    id: `p${index}`,
    name: `Person ${String(index).padStart(2, '0')}`,
    username: `p${index}`,
  }));
const errorResponse = (status: number) =>
  new Response(
    JSON.stringify({ error: { code: 'FAILED', message: String(status) } }),
    { status, headers: { 'content-type': 'application/json' } },
  );

it('lets a failed department list retry and ignores a late page of the department it replaced', async () => {
  const user = userEvent.setup();
  const crowd = crowdOf(60);
  let answerPlatformPage: (() => void) | undefined;
  let testingFails = true;
  const { fetch } = directory({
    'departments/candidates': (call: Call) => {
      const { departmentId, ...query } = call.query ?? {};
      // Platform's next page answers 404 only after Testing replaced it and was retried.
      if (departmentId === 'platform' && query.page === '2')
        return new Promise((resolve) => {
          answerPlatformPage = () => resolve(errorResponse(404));
        });
      if (departmentId === 'testing' && testingFails) {
        testingFails = false;
        return errorResponse(500);
      }
      return listCandidates(
        { ...call, query },
        departmentId === 'testing' ? crowd.slice(0, 3) : crowd,
      );
    },
  });
  await renderWithApp(
    <DepartmentPeoplePicker value={[]} onChange={vi.fn()} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  await user.click(
    await within(dialog).findByRole('button', { name: 'Platform' }),
  );
  await within(dialog).findByText(/· 60 people/);
  await user.click(within(dialog).getByRole('button', { name: 'Load more' }));
  await user.click(within(dialog).getByRole('button', { name: 'Testing' }));

  // Testing's own failure shows and can be retried instead of loading forever.
  await user.click(
    await within(dialog).findByRole('button', { name: 'Retry' }),
  );
  expect(await within(dialog).findByText(/· 3 people/)).toBeVisible();

  await act(async () => answerPlatformPage?.());
  expect(
    within(dialog).getByRole('button', { name: 'Testing' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(
    within(dialog).queryByText(
      'That department is no longer available. Showing everyone.',
    ),
  ).not.toBeInTheDocument();
  expect(within(dialog).getByText(/· 3 people/)).toBeVisible();
});

it('keeps a late page of an earlier load away from the same department read again', async () => {
  const user = userEvent.setup();
  const crowd = crowdOf(60);
  const latePages: ((late: 'fail' | 'answer') => void)[] = [];
  const { fetch } = directory({
    'departments/candidates': (call: Call) => {
      const { departmentId, ...query } = call.query ?? {};
      const answer = listCandidates(
        { ...call, query },
        departmentId === 'testing' ? crowd.slice(0, 3) : crowd,
      );
      // Platform's next page is held until the department was left and chosen again.
      if (departmentId === 'platform' && query.page === '2')
        return new Promise<'fail' | 'answer'>((resolve) => {
          latePages.push(resolve);
        }).then((late) => (late === 'answer' ? answer : errorResponse(500)));
      return answer;
    },
  });
  await renderWithApp(
    <DepartmentPeoplePicker value={[]} onChange={vi.fn()} />,
    { plugins, services, fetch },
  );
  await user.click(screen.getByRole('button', { name: 'Choose people' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose people' });
  const platform = await within(dialog).findByRole('button', {
    name: 'Platform',
  });
  const leaveAndReturn = async () => {
    await user.click(within(dialog).getByRole('button', { name: 'Load more' }));
    await user.click(within(dialog).getByRole('button', { name: 'Testing' }));
    await within(dialog).findByText(/· 3 people/);
    await user.click(platform);
    await within(dialog).findByText(/· 60 people/);
  };
  await user.click(platform);
  await within(dialog).findByText(/· 60 people/);

  // A late failure leaves the list read again as it is.
  await leaveAndReturn();
  await act(async () => latePages[0]?.('fail'));
  expect(within(dialog).getByText(/· 60 people/)).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument();

  // A late success is not added to it either.
  await leaveAndReturn();
  await act(async () => latePages[1]?.('answer'));
  expect(
    within(dialog).getByRole('checkbox', { name: /Person 49/ }),
  ).toBeVisible();
  expect(
    within(dialog).queryByRole('checkbox', { name: /Person 50/ }),
  ).not.toBeInTheDocument();

  // Its own next page still loads.
  expect(
    within(dialog).getByRole('button', { name: 'Load more' }),
  ).toBeEnabled();
});

it('edits people relative to a person: which department, what a vacant one does, and how superiors are found', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  let direct: (() => void) | undefined;
  function Host({ initial }: { initial: UserScopeCondition[] }): ReactElement {
    const [value, setValue] = useState(initial);
    return (
      <UserScopePicker
        scene={{
          subject: true,
          subjectLabel: 'the applicant',
          variables: false,
          fields: [],
        }}
        value={value}
        onChange={(next) => {
          setValue(next);
          change(next);
        }}
      />
    );
  }
  const view = await renderWithApp(
    <Host
      initial={[
        {
          type: 'department.leaders',
          params: { from: 'subject', up: 12, onVacant: 'ascend' },
        },
        { type: 'department.members', params: { from: 'subject', up: 0 } },
        { type: 'department.subjectSuperiors', params: { level: 1 } },
        { type: 'department.subjectLeaders', params: {} },
      ]}
    />,
    {
      plugins: [department()],
      // The picker's own texts; the Users plugin itself needs the authentication plugin's providers.
      namespaces: {
        '@nocobase/app-plugin-users': {
          'en-US': async () => ({
            default: {
              userScopes: {
                conditions: 'Selected people',
                anyCondition: 'Anyone matching is included.',
                conditionLabel: '{{position}}. {{title}}',
                reorder: 'Reorder {{label}}',
                remove: 'Remove {{label}}',
                addCondition: 'Add people',
                preview: 'Preview users',
                subject: 'the person concerned',
              },
            },
          }),
        },
      },
      services(app: ClientApplication) {
        app.container.instance(
          userScopeTypesToken,
          new UserScopeTypeRegistry(),
        );
        direct = () =>
          app.container
            .resolve(departmentClientExtensionsToken)
            .memberEditorSections.add({
              key: 'direct',
              order: 1,
              Section: () => null,
            });
      },
      fetch: answerApi(directory()),
    },
  );
  const card = (name: string) => within(screen.getByRole('listitem', { name }));
  const leaders = card('1. Department leaders');
  const level = await leaders.findByRole('combobox', {
    name: 'Department of the applicant',
  });
  // A saved level beyond the ones offered by name is shown as a number, and can be changed to another.
  const saved = () => change.mock.lastCall?.[0] as UserScopeCondition[];
  expect(level).toHaveTextContent('Other level…');
  const deeper = leaders.getByRole('spinbutton', { name: 'Level' });
  expect(deeper).toHaveValue(12);
  await user.clear(deeper);
  expect(leaders.getByRole('alert')).toHaveTextContent(
    'Enter a whole number from 1 to 100.',
  );
  await user.type(deeper, '11');
  expect(saved()[0].params).toMatchObject({ up: 11 });
  // A level the server refuses is not saved, and leaving the field shows the saved one.
  await user.type(deeper, '1');
  expect(deeper).toBeInvalid();
  await user.tab();
  expect(deeper).toHaveValue(11);
  expect(leaders.queryByRole('alert')).toBeNull();
  expect(saved()[0].params).toMatchObject({ up: 11 });
  await user.click(level);
  await user.click(
    await screen.findByRole('option', { name: 'Parent department, level 2' }),
  );
  await user.click(
    leaders.getByRole('combobox', { name: 'When nobody leads it' }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Treat as vacant' }),
  );
  await user.click(
    card('2. Department members').getByRole('switch', {
      name: 'Include subdepartments',
    }),
  );
  const superiors = card('3. Superiors');
  await user.click(
    superiors.getByRole('combobox', { name: 'Superior of the applicant' }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Superior, level 2' }),
  );
  // Having left a deep level, one can go back to it; superiors have no deepest level.
  await user.click(
    superiors.getByRole('combobox', { name: 'Superior of the applicant' }),
  );
  await user.click(await screen.findByRole('option', { name: 'Other level…' }));
  const superior = superiors.getByRole('spinbutton', { name: 'Level' });
  await user.clear(superior);
  await user.type(superior, '120');
  expect(saved()[2].params).toMatchObject({ level: 120 });
  await user.click(
    superiors.getByRole('combobox', { name: 'Superior of the applicant' }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Superior, level 2' }),
  );
  expect(superiors.queryByRole('spinbutton')).toBeNull();
  expect(change).toHaveBeenLastCalledWith([
    {
      type: 'department.leaders',
      params: { from: 'subject', up: 2, onVacant: 'stop' },
    },
    {
      type: 'department.members',
      params: { from: 'subject', up: 0, includeDescendants: true },
    },
    { type: 'department.subjectSuperiors', params: { level: 2 } },
    { type: 'department.subjectLeaders', params: {} },
  ]);
  expect(
    card('4. Leaders of the primary department').getByText(
      /^Only the primary department of the applicant is used/u,
    ),
  ).toBeVisible();
  // Nobody has a direct superior here until a plugin adds the field, unless a saved condition already relies on it.
  expect(
    superiors.queryByRole('combobox', { name: 'Find superiors by' }),
  ).toBeNull();
  direct!();
  view.rerender(
    <Host
      key='direct'
      initial={[{ type: 'department.subjectSuperiors', params: { level: 1 } }]}
    />,
  );
  await user.click(
    await screen.findByRole('combobox', { name: 'Find superiors by' }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Direct superiors first' }),
  );
  expect(change).toHaveBeenLastCalledWith([
    {
      type: 'department.subjectSuperiors',
      params: { level: 1, type: 'direct' },
    },
  ]);
});
