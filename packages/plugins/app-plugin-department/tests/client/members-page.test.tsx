import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DirectoryDouble,
  type DirectorySeed,
} from '../fixtures/api-double/directory.js';
import { demoSeed } from '../fixtures/api-double/seed.js';

import type { MemberListAction } from '../../client/index.js';

import {
  answerDirectory,
  expectBackAsks,
  MEMBERS,
  refusal,
  renderDepartmentPage,
} from '../helpers/client.js';

/** Opens a department field and picks `name` from the dialog. */
async function chooseDepartment(field: HTMLElement, name: string) {
  await userEvent.click(field);
  await userEvent.click(await screen.findByRole('option', { name }));
}

/** Removes every member from the department being deleted, without a transfer, by default. */
async function leaveAll(drawer: HTMLElement) {
  await chooseDepartment(
    within(drawer).getByRole('button', { name: 'Set for all' }),
    'Remove from this department only',
  );
}

/** Opens the people picker of a field named `label`. */
async function openPeople(drawer: HTMLElement, label: RegExp) {
  await userEvent.click(within(drawer).getByRole('button', { name: label }));
  return screen.findByRole('dialog', { name: 'Choose people' });
}

const table = () => screen.findByRole('table');
const rowOf = async (name: string) =>
  waitFor(() =>
    within(screen.getByRole('table')).getByText(name).closest('tr')!,
  );
const dialog = () => screen.findByRole('dialog');
/** The current scope named at the start of the list's toolbar. */
const scope = () => document.querySelector<HTMLElement>('[data-member-scope]')!;
const searchBox = () =>
  screen.getByRole<HTMLInputElement>('searchbox', {
    name: 'Search departments, names or usernames',
  });
const result = (name: RegExp) => screen.findByRole('button', { name });
/** The drawer once its data loaded: it replaces its loading state with a new panel, so look it up by its content. */
const drawerWith = (text: string) =>
  waitFor(() => {
    const found = screen
      .getAllByRole('dialog')
      .find((panel) => within(panel).queryByText(text));
    if (!found) throw new Error(`No panel shows ${text}`);
    return found;
  });

/** The demo company with a "Service" department in two divisions and two people named Chen Qing. */
function namesakes(): DirectorySeed {
  const seed = demoSeed();
  const service = (id: string, parentId: string) => ({
    ...seed.departments.find((item) => item.id === 'd-ops-it')!,
    id,
    parentId,
    name: 'Service',
  });
  const intern = seed.jobTitles.find((item) => !item.enabled)!;
  const work = (userId: string, departmentId: string, isPrimary: boolean) => ({
    id: `a-${userId}-${departmentId}`,
    userId,
    departmentId,
    jobTitleId: intern.id,
    isPrimary,
    isLeader: false,
  });
  return {
    ...seed,
    departments: [
      ...seed.departments,
      service('d-sales-service', 'd-sales'),
      service('d-ops-service', 'd-ops'),
    ],
    people: [
      ...seed.people,
      ...['first', 'second'].map((name, position) => ({
        id: `u-chen-${position + 1}`,
        name: 'Chen Qing',
        username: `chen.${name}`,
        disabled: false,
      })),
    ],
    assignments: [
      ...seed.assignments,
      work('u-chen-1', 'd-sales-service', true),
      work('u-chen-1', 'd-ops-service', false),
      work('u-chen-2', 'd-ops-service', true),
    ],
  };
}

describe('Departments & members', () => {
  // A mouse close of a panel holds the still pointer until it moves; the next test starts with a pointer that moved.
  afterEach(() =>
    document
      .querySelectorAll('[data-slot="route-overlay-pointer-hold"]')
      .forEach((hold) => hold.remove()),
  );

  it('switches tabs from the keyboard and keeps focus on the selected tab both ways', async () => {
    await renderDepartmentPage(`${MEMBERS}?assignment=unassigned`);
    await rowOf('Yael Boyd');
    const members = screen.getByRole('tab', {
      name: 'Departments & members',
      selected: true,
    });
    // Opening the page leaves focus alone.
    expect(document.activeElement).not.toBe(members);
    members.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(await screen.findByLabelText('Search job titles')).toBeTruthy();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('tab', { name: 'Job titles', selected: true }),
      ),
    );

    await userEvent.keyboard('{ArrowLeft}{Enter}');
    // Back on the members page without the filter the earlier address carried.
    await waitFor(() => expect(screen.getByText('People: 60')).toBeTruthy());
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('tab', {
          name: 'Departments & members',
          selected: true,
        }),
      ),
    );
  });

  it('lists everyone with the three counts, filters the unassigned and narrows to a department', async () => {
    await renderDepartmentPage(MEMBERS);
    await rowOf('Avery Collins');
    expect(screen.getByRole('tab', { name: 'Job titles' })).toBeTruthy();
    expect(
      screen.getByRole('tab', {
        name: 'Departments & members',
        selected: true,
      }),
    ).toBeTruthy();
    const riley = await rowOf('Riley Parker');
    // Several assignments are listed in one row, the primary first.
    expect(within(riley).getByText('Operations/Legal Affairs')).toBeTruthy();
    expect(screen.getByText('People: 60')).toBeTruthy();
    expect(scope().textContent).toBe('Everyone');

    await userEvent.click(screen.getByRole('button', { name: /^Unassigned/ }));
    await waitFor(() => expect(screen.getByText('People: 2')).toBeTruthy());
    expect(within(await table()).getByText('Yael Boyd')).toBeTruthy();
    // The toolbar names the filtered scope, so the list is never labelled as everyone.
    expect(scope().textContent).toBe('Unassigned');
    await userEvent.click(screen.getByRole('button', { name: /^Assigned/ }));
    await waitFor(() => expect(scope().textContent).toBe('Assigned'));

    await userEvent.click(
      screen.getByRole('treeitem', { name: 'Research & Development' }),
    );
    const head = await rowOf('Morgan Reed');
    expect(within(head).getByText('Head')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('People: 19')).toBeTruthy());
    await userEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(screen.getByText('People: 1')).toBeTruthy());
  });

  it('reads twenty members a page by default and keeps a page size the address asks for', async () => {
    const { calls } = await renderDepartmentPage(MEMBERS);
    await rowOf('Avery Collins');
    expect(within(await table()).getAllByRole('row')).toHaveLength(21);
    expect(screen.getByText('Page 1 of 3')).toBeTruthy();
    expect(
      screen.getByRole('combobox', { name: 'Rows per page' }),
    ).toHaveTextContent('20');
    expect(
      screen.getByRole('button', { name: 'Go to first page' }),
    ).toHaveProperty('disabled', true);
    await userEvent.click(
      screen.getByRole('button', { name: 'Go to last page' }),
    );
    await waitFor(() => expect(screen.getByText('Page 3 of 3')).toBeTruthy());
    expect(
      calls.filter((call) => call.path === 'departments/members').at(-1)?.query,
    ).toMatchObject({ page: '3', pageSize: '20' });
  });

  it('keeps ten members a page when the address asks for it', async () => {
    const { calls } = await renderDepartmentPage(`${MEMBERS}?pageSize=10`);
    await rowOf('Avery Collins');
    expect(within(await table()).getAllByRole('row')).toHaveLength(11);
    expect(screen.getByText('Page 1 of 6')).toBeTruthy();
    expect(
      screen.getByRole('combobox', { name: 'Rows per page' }),
    ).toHaveTextContent('10');
    expect(
      calls.filter((call) => call.path === 'departments/members').at(-1)?.query,
    ).toMatchObject({ pageSize: '10' });
  });

  it('sorts everyone by name across pages and keeps the sort while paging, filtering and opening a person', async () => {
    const { calls, history } = await renderDepartmentPage(
      `${MEMBERS}?pageSize=10&page=2`,
    );
    const lastQuery = () =>
      calls.filter((call) => call.path === 'departments/members').at(-1)?.query;
    const names = () =>
      within(screen.getByRole('table'))
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('link')[0]!.textContent);
    await screen.findByText('Page 2 of 6');
    expect(lastQuery()).not.toHaveProperty('orderBy');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Asc' }));
    // Another order starts again from the first page.
    await screen.findByText('Page 1 of 6');
    await waitFor(() => expect(lastQuery()).toMatchObject({ orderBy: 'name' }));
    await waitFor(() => expect(names()).toEqual([...names()].sort()));
    const lastOfFirst = names().at(-1)!;
    await userEvent.click(
      screen.getByRole('button', { name: 'Go to next page' }),
    );
    await screen.findByText('Page 2 of 6');
    await waitFor(() => expect(names()[0]! > lastOfFirst).toBe(true));

    await userEvent.click(
      screen.getAllByRole('button', { name: /^More actions for/ }).at(-1)!,
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Edit' }),
    );
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      Object.fromEntries(new URLSearchParams(history.path().split('?')[1])),
    ).toEqual({ pageSize: '10', page: '2', orderBy: 'name' });

    await userEvent.click(screen.getByRole('button', { name: /^Assigned/ }));
    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        assignment: 'assigned',
        orderBy: 'name',
        page: '1',
      }),
    );

    // Clearing the sort brings back the list's own order, and with it the menu loses the choice to clear.
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Default order' }),
    );
    await waitFor(() => expect(lastQuery()).not.toHaveProperty('orderBy'));
    expect(history.path()).not.toContain('orderBy');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await screen.findByRole('menuitem', { name: 'Asc' });
    expect(screen.queryByRole('menuitem', { name: 'Default order' })).toBe(
      null,
    );
  });

  it('shows a department and its job title on one line each, and a dash for a person without a department', async () => {
    await renderDepartmentPage(MEMBERS);
    const lines = within(await rowOf('Riley Parker')).getAllByRole('listitem');
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map((line) => line.children.length)).toEqual(
      lines.map(() => 2),
    );
    await userEvent.click(screen.getByRole('button', { name: /^Unassigned/ }));
    const unassigned = await rowOf('Yael Boyd');
    expect(within(unassigned).getByText('No department')).toBeTruthy();
    expect(within(unassigned).getByText('—')).toBeTruthy();
  });

  it.each(['desktop', 'phone'])(
    'marks an additional department and a disabled job title on a %s',
    async (width) => {
      if (width === 'phone')
        vi.stubGlobal('matchMedia', (query: string) => ({
          matches: query.includes('max-width'),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }));
      try {
        // Only one department's own assignments show, so nothing else says which of them is the primary one.
        await renderDepartmentPage(`${MEMBERS}?department=d-ops-service`, {
          directory: new DirectoryDouble(namesakes()),
        });
        const members = await screen.findByRole('region', { name: 'Members' });
        const entry = async (username: string) => {
          const found = await within(members).findByText(username);
          return found.closest<HTMLElement>('tr, article')!;
        };
        const additional = await entry('chen.first');
        expect(within(additional).getByText('Additional')).toBeVisible();
        expect(additional.textContent).toContain('Intern(Disabled)');
        const primary = await entry('chen.second');
        expect(within(primary).queryByText('Additional')).toBeNull();
        expect(primary.textContent).toContain('Intern(Disabled)');
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('finds people by name, marks the chosen one among the results and returns to the department once cleared', async () => {
    const { calls, history } = await renderDepartmentPage(
      `${MEMBERS}?department=d-ops-legal`,
    );
    await rowOf('Riley Parker');
    const query = () =>
      Object.fromEntries(new URLSearchParams(history.path().split('?')[1]));
    await userEvent.type(searchBox(), 'avery');
    await userEvent.click(await result(/^Avery Collins avery\.collins/));
    await rowOf('Avery Collins');
    expect(within(await table()).getAllByRole('row')).toHaveLength(2);
    expect(searchBox().value).toBe('avery');
    expect((await result(/^Avery Collins/)).getAttribute('aria-current')).toBe(
      'true',
    );
    // The list names nobody above itself and has nothing of its own to clear.
    expect(scope()).toBeNull();
    const [person] = calls.filter((call) => call.query?.userId);
    expect(query()).toEqual({
      department: 'd-ops-legal',
      q: 'avery',
      person: person!.query!.userId,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await rowOf('Riley Parker');
    expect(document.activeElement).toBe(searchBox());
    expect(scope().textContent).toBe('Legal Affairs');
    expect(query()).toEqual({ department: 'd-ops-legal' });

    // Back returns to the person, then to the search without a choice; Forward goes the same way again.
    for (const [step, text, name] of [
      [-1, 'avery', 'Avery Collins'],
      [-1, 'avery', 'Riley Parker'],
      [1, 'avery', 'Avery Collins'],
      [1, '', 'Riley Parker'],
    ] as const) {
      await (step < 0 ? history.back() : history.forward());
      await rowOf(name);
      expect(searchBox().value).toBe(text);
    }
    // What the box shows after going back and forth is what the URL says, so nothing applies on its own.
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(query()).toEqual({ department: 'd-ops-legal' });
  });

  it('opens on the person a link names among people of the same name, and points out their row', async () => {
    const animate = vi.fn();
    Element.prototype.animate = animate;
    try {
      const seed = demoSeed();
      const twins = Array.from({ length: 8 }, (_, index) => ({
        ...seed.people[0]!,
        id: `twin-${index}`,
        name: 'Jordan Twin',
        username: `jordan.twin${index}`,
      }));
      const directory = new DirectoryDouble({
        ...seed,
        people: [...seed.people, ...twins],
      });
      // The tree answers last, after the person's row has been read.
      let answerTree!: () => void;
      const treeAsked = new Promise<void>((resolve) => {
        answerTree = resolve;
      });
      const { calls } = await renderDepartmentPage(
        `${MEMBERS}?department=d-ops-legal&q=Jordan+Twin&person=twin-7`,
        {
          directory,
          answer: (call) =>
            call.path === 'departments/tree'
              ? treeAsked.then(() => answerDirectory(directory, call))
              : undefined,
        },
      );
      await waitFor(() =>
        expect(calls.some((call) => call.query?.userId === 'twin-7')).toBe(
          true,
        ),
      );
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        answerTree();
      });
      expect(await screen.findByDisplayValue('Jordan Twin')).toBe(searchBox());
      // Past the five results shown, the selected one is still among them.
      await waitFor(async () =>
        expect(
          (await result(/jordan\.twin7/)).getAttribute('aria-current'),
        ).toBe('true'),
      );
      expect(
        screen
          .getAllByRole('button', { name: /^Jordan Twin/ })
          .filter((button) => button.hasAttribute('aria-current')),
      ).toHaveLength(1);
      const row = within(await table())
        .getByText('jordan.twin7')
        .closest('tr');
      expect(animate.mock.contexts).toEqual([row]);
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
    }
  });

  it.each(['arrive', 'fail'])(
    'points out a located person once the search results, which move the list on a phone, %s',
    async (outcome) => {
      const animate = vi.fn();
      Element.prototype.animate = animate;
      try {
        const directory = new DirectoryDouble(demoSeed());
        const [person] = directory.members({ page: 1, pageSize: 1 }).data;
        const { name, id, username } = person!.user;
        let answerSearch!: () => void;
        const searchAsked = new Promise<void>((resolve) => {
          answerSearch = resolve;
        });
        await renderDepartmentPage(
          `${MEMBERS}?${new URLSearchParams({ q: name, person: id })}`,
          {
            directory,
            answer: (call) =>
              call.path === 'departments/search'
                ? searchAsked.then(() =>
                    outcome === 'fail'
                      ? refusal(500, 'INTERNAL')
                      : answerDirectory(directory, call),
                  )
                : undefined,
          },
        );
        const row = (await within(await table()).findByText(username)).closest(
          'tr',
        );
        expect(animate).not.toHaveBeenCalled();
        answerSearch();
        await waitFor(() => expect(animate.mock.contexts).toEqual([row]));
      } finally {
        delete (Element.prototype as { animate?: unknown }).animate;
      }
    },
  );

  it('ignores an address that names nobody beside the search', async () => {
    const { calls } = await renderDepartmentPage(
      `${MEMBERS}?department=d-ops-legal&q=avery&person=`,
    );
    await rowOf('Riley Parker');
    expect((await result(/^Avery Collins/)).hasAttribute('aria-current')).toBe(
      false,
    );
    expect(scope().textContent).toBe('Legal Affairs');
    expect(calls.some((call) => call.query?.userId !== undefined)).toBe(false);
  });

  it('reads the search results again with the list once a department is renamed', async () => {
    const { history } = await renderDepartmentPage(
      `${MEMBERS}?q=legal&department=d-ops-legal`,
    );
    const chosen = await result(/^Legal Affairs/);
    await history.open(
      `${MEMBERS}/departments/d-ops-legal?q=legal&department=d-ops-legal`,
    );
    const name = await screen.findByDisplayValue('Legal Affairs');
    await userEvent.clear(name);
    await userEvent.type(name, 'Legal Counsel');
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // The words and the choice stay, and the results are replaced where they are.
    await waitFor(() => expect(chosen.textContent).toContain('Legal Counsel'));
    expect(chosen.getAttribute('aria-current')).toBe('true');
    expect(searchBox().value).toBe('legal');
  });

  it('leaves the text of an IME composition alone until it ends', async () => {
    const { calls } = await renderDepartmentPage(MEMBERS);
    await rowOf('Avery Collins');
    const searches = () =>
      calls
        .filter((call) => call.path === 'departments/search')
        .map((call) => call.query?.q);
    const box = searchBox();
    // Composing starts before the letters typed just before it have applied.
    fireEvent.input(box, { target: { value: 'ri' } });
    fireEvent.compositionStart(box);
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(searches()).toEqual([]);
    fireEvent.input(box, { target: { value: 'ri ley' }, isComposing: true });
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(searches()).toEqual([]);
    expect(box.value).toBe('ri ley');
    fireEvent.input(box, { target: { value: 'riley' }, isComposing: true });
    fireEvent.compositionEnd(box);
    await result(/^Riley Parker/);
    expect(searches()).toEqual(['riley']);
    expect(searchBox()).toBe(box);
  });

  it('keeps the selected department while a search finds nothing, and clearing it returns to the tree', async () => {
    await renderDepartmentPage(`${MEMBERS}?department=d-ops-legal`);
    await rowOf('Riley Parker');
    // The toolbar names the department the list shows, with its path on hover and no second headcount.
    expect(scope().textContent).toBe('Legal Affairs');
    expect(scope().getAttribute('title')).toBe('Operations/Legal Affairs');
    expect(screen.getAllByText('People: 1')).toHaveLength(1);
    await userEvent.type(
      screen.getByLabelText('Search departments, names or usernames'),
      'nobody-matches',
    );
    expect(
      await screen.findByText('No matching departments or people'),
    ).toBeTruthy();
    expect(
      screen.getByText('The current member scope remains unchanged.'),
    ).toBeTruthy();
    expect(screen.queryByText('No matches')).toBeNull();
    expect(scope().textContent).toBe('Legal Affairs');
    expect(within(await table()).getByText('Riley Parker')).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: 'Clear filters' }),
    );
    expect(
      (
        screen.getByLabelText(
          'Search departments, names or usernames',
        ) as HTMLInputElement
      ).value,
    ).toBe('');
    expect(
      (
        await screen.findByRole('treeitem', {
          name: 'Operations/Legal Affairs',
        })
      ).getAttribute('aria-selected'),
    ).toBe('true');
    expect(scope().textContent).toBe('Legal Affairs');
  });

  it('is read-only without department.manage and refuses without department.read', async () => {
    const reader = await renderDepartmentPage(MEMBERS, { actions: ['read'] });
    await rowOf('Avery Collins');
    expect(screen.queryByRole('button', { name: 'Add department' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add members' })).toBeNull();
    // The department tree offers no actions, and a person's menu only opens the drawer.
    expect(
      screen.queryByLabelText('More actions for Human Resources'),
    ).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'More actions for Avery Collins' }),
    );
    expect(
      (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
    ).toEqual(['View']);
    reader.rendered.unmount();

    await renderDepartmentPage(MEMBERS, { actions: [] });
    expect(await screen.findByText('No access')).toBeTruthy();
  });

  it('adds a department under the selected one after checking its name', async () => {
    const { rendered, calls } = await renderDepartmentPage(
      `${MEMBERS}/departments/new?department=d-rd`,
    );
    const drawer = await drawerWith('Research & Development');
    const name = within(drawer).getByLabelText('Name*');
    await userEvent.type(name, 'Ops/Support');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    expect(
      within(drawer).getByText('Department names cannot contain "/"'),
    ).toBeTruthy();

    await userEvent.clear(name);
    await userEvent.type(name, 'Platform Engineering');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    expect(
      await within(drawer).findByText(
        'A department named "Platform Engineering" already exists under this parent',
      ),
    ).toBeTruthy();

    await userEvent.clear(name);
    await userEvent.type(name, 'Robotics');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      'Department added',
    );
    expect(
      calls.findLast(
        (call) => call.method === 'POST' && call.path === 'departments',
      )?.json,
    ).toEqual({ name: 'Robotics', parentId: 'd-rd' });
    // The new department is selected in the tree.
    expect(
      await screen.findByRole('treeitem', {
        name: 'Research & Development/Robotics',
        selected: true,
      }),
    ).toBeTruthy();
  });

  it('stays open until a running save settles, whichever way it is closed', async () => {
    let finish!: () => void;
    await renderDepartmentPage(`${MEMBERS}/departments/new`, {
      answer: (call) =>
        call.method === 'POST' && call.path === 'departments'
          ? new Promise((_resolve, reject) => {
              finish = () => reject(new Error('offline'));
            })
          : undefined,
    });
    const drawer = await drawerWith('Save');
    const name = within(drawer).getByLabelText('Name*');
    await userEvent.type(name, 'Robotics');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Close' }),
    );
    expect(screen.queryByRole('alertdialog')).toBeNull();
    finish();
    // The failed save finds its input, and the panel can be left again.
    await waitFor(() =>
      expect(
        within(drawer).getByRole('button', { name: 'Save' }),
      ).toBeEnabled(),
    );
    expect(name).toHaveValue('Robotics');
  });

  it('keeps Delete department open while it runs', async () => {
    let finish!: () => void;
    const path = `${MEMBERS}/departments/d-ops-hr/remove?department=d-ops-hr`;
    const { history } = await renderDepartmentPage(
      `${MEMBERS}?department=d-ops-hr`,
      {
        answer: (call) =>
          call.path.endsWith('/remove')
            ? new Promise((_resolve, reject) => {
                finish = () => reject(new Error('offline'));
              })
            : undefined,
      },
    );
    await history.open(path);
    const drawer = await drawerWith('Devon McDonald');
    await leaveAll(drawer);
    const remove = within(drawer).getByRole('button', { name: 'Delete' });
    await userEvent.click(remove);
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    await waitFor(() => expect(finish).toBeDefined());
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Close' }),
    );
    await history.back();
    await history.restored();
    expect(history.path()).toBe(path);
    finish();
    await waitFor(() => expect(remove).toBeEnabled());
    expect(drawer).toBeInTheDocument();
  });

  it('shows the reporting loop a new head would create', async () => {
    await renderDepartmentPage(`${MEMBERS}/departments/d-ops-legal`, {
      answer: (call) =>
        call.method === 'PATCH'
          ? refusal(400, 'REPORTING_CYCLE', {
              chain: ['Riley Parker', 'Elliot Flores', 'Riley Parker'],
            })
          : undefined,
    });
    await screen.findByDisplayValue('Legal Affairs');
    const drawer = await dialog();
    await userEvent.type(within(drawer).getByLabelText(/Name/), ' Office');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    expect(
      await within(drawer).findByText(
        'This would create a reporting loop: Riley Parker → Elliot Flores → Riley Parker',
      ),
    ).toBeTruthy();
  });

  it('does not open Delete for a department with sub-departments', async () => {
    const { rendered } = await renderDepartmentPage(
      `${MEMBERS}?department=d-rd`,
    );
    await rowOf('Morgan Reed');
    await userEvent.click(
      screen.getAllByLabelText('More actions for Research & Development')[0]!,
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Delete' }),
    );
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      'Move or delete the sub-departments first',
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens Edit and Delete of the department whose tree menu was used, on the first click', async () => {
    await renderDepartmentPage(MEMBERS);
    await rowOf('Avery Collins');
    for (const [action, title] of [
      ['Edit', 'Department details'],
      ['Delete', 'Delete "Human Resources"'],
    ] as const) {
      await userEvent.click(
        screen.getByLabelText('More actions for Human Resources'),
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: action }),
      );
      // The panel is about Human Resources once its data arrives, not about the department the row would select.
      const panel = await waitFor(() => {
        const found = screen.getByRole('dialog', { name: title });
        // Edit shows the name in its field, Delete in its title.
        expect(
          within(found).queryByDisplayValue('Human Resources') ??
            within(found).queryByText('Delete "Human Resources"'),
        ).not.toBeNull();
        return found;
      });
      await userEvent.click(
        await within(panel).findByRole('button', { name: 'Cancel' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });

  it('deletes a department once every member has somewhere to go, and reloads when members changed', async () => {
    let changed = true;
    const { rendered, directory } = await renderDepartmentPage(
      `${MEMBERS}/departments/d-ops-hr/remove?department=d-ops-hr`,
      {
        answer: (call) => {
          if (call.path.endsWith('/remove') && changed) {
            changed = false;
            return refusal(409, 'MEMBERS_CHANGED');
          }
          return undefined;
        },
      },
    );
    const drawer = await drawerWith('Devon McDonald');
    const remove = within(drawer).getByRole('button', { name: 'Delete' });
    expect(remove.hasAttribute('disabled')).toBe(true);
    expect(
      within(drawer).getByText('Choose where the remaining 3 go'),
    ).toBeTruthy();

    // Everyone leaves by default; one person moves to Finance instead.
    await leaveAll(drawer);
    await chooseDepartment(
      within(drawer).getByRole('button', { name: 'Where Ellis Cruz goes' }),
      'Finance',
    );
    expect(
      within(drawer).getByText('Total 3, 1 set individually'),
    ).toBeTruthy();

    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Delete' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    // The first attempt finds the members changed: the panel reloads and asks again.
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        'Members have changed. Review where they go again',
      ),
    );
    const again = await drawerWith('Devon McDonald');
    await leaveAll(again);
    await userEvent.click(
      within(again).getByRole('button', { name: 'Delete' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      'Department deleted',
    );
    expect(directory.recordDispositions.get('d-ops-hr')).toEqual({
      mode: 'transfer',
      departmentId: 'd-ops',
    });
    expect(
      screen.queryByRole('treeitem', { name: 'Operations/Human Resources' }),
    ).toBeNull();
  });

  it('adds people who are not yet in the department with a job title and head mark', async () => {
    const { rendered, calls } = await renderDepartmentPage(
      `${MEMBERS}/add?department=d-ops-it`,
    );
    // The selected department is chosen already, named by its path, and the drawer says so.
    const drawer = await drawerWith('Operations/IT');
    expect(
      within(drawer).getByText(
        'Pre-selected from the current department. You can change it anytime.',
      ),
    ).toBeTruthy();
    for (const label of ['Department*', 'People*'])
      expect(within(drawer).getByLabelText(label)).toBeVisible();
    const picker = await openPeople(drawer, /People/);
    await userEvent.click(
      within(picker).getByRole('button', { name: /^Unassigned/ }),
    );
    await userEvent.click(
      await within(picker).findByRole('checkbox', { name: /^Yael Boyd/ }),
    );
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Confirm' }),
    );
    await userEvent.click(
      within(drawer).getByRole('checkbox', {
        name: 'Yael Boyd (yael.boyd) is a head',
      }),
    );
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      'Members added: 1',
    );
    expect(
      calls.find((call) => call.path.endsWith('/addMembers'))?.json,
    ).toEqual({
      members: [{ userId: 'u-59', jobTitleId: null, isLeader: true }],
    });
  });

  it('asks before closing Add members once only the department changed, and not before', async () => {
    await renderDepartmentPage(`${MEMBERS}/add?department=d-ops-it`);
    const drawer = await drawerWith('Operations/IT');
    await chooseDepartment(
      within(drawer).getByLabelText('Department*'),
      'Finance',
    );
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Close' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Cancel',
      }),
    );
    expect(within(drawer).getByLabelText('Department*')).toHaveTextContent(
      'Finance',
    );
    // The department it opened with again: nothing is left to lose.
    await chooseDepartment(within(drawer).getByLabelText('Department*'), 'IT');
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Close' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('blocks people already in the target department whatever scope the picker browses', async () => {
    const { calls } = await renderDepartmentPage(
      `${MEMBERS}/add?department=d-ops-it`,
    );
    const drawer = await drawerWith('Operations/IT');
    const picker = await openPeople(drawer, /People/);
    // Browsing IT itself: its three members are all marked and disabled, so Select all has nothing left to take.
    await userEvent.click(within(picker).getByRole('button', { name: /^IT/ }));
    for (const name of ['Noel Webb', 'Oakley Simpson', 'Phoenix Stevens']) {
      const box = await within(picker).findByRole('checkbox', {
        name: new RegExp(`^${name}`),
      });
      expect(box.closest('label')?.textContent).toContain(
        'Already in this department',
      );
    }
    expect(
      within(picker).queryByRole('button', { name: /^Select all/ }),
    ).toBeNull();
    expect(within(picker).getByText('Selected: 0')).toBeTruthy();
    // Browsing another department marks only the people who are in IT too.
    await userEvent.click(
      within(picker).getByRole('button', { name: /^Finance/ }),
    );
    await userEvent.click(
      await within(picker).findByRole('checkbox', { name: /^Jules Gomez/ }),
    );
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Confirm' }),
    );
    // The browsing scope never decides which department the people join.
    expect(
      calls.some(
        (call) =>
          call.path === 'departments/people' &&
          call.query?.scope === 'department' &&
          call.query?.departmentId === 'd-ops-finance',
      ),
    ).toBe(true);

    // Switching the target to Finance, where Jules already is, flags the row and holds the request back.
    await chooseDepartment(
      within(drawer).getByRole('button', { name: 'Department' }),
      'Finance',
    );
    expect(
      await within(drawer).findByText(
        'Remove the people already in this department before adding (1)',
      ),
    ).toBeTruthy();
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add' }));
    expect(calls.some((call) => call.path.endsWith('/addMembers'))).toBe(false);
  });

  it('reads further pages of people and keeps the selection', async () => {
    await renderDepartmentPage(`${MEMBERS}/add?department=d-ops-it`);
    const drawer = await drawerWith('Operations/IT');
    const picker = await openPeople(drawer, /People/);
    await userEvent.click(
      await within(picker).findByRole('checkbox', { name: /^Alex Myers/ }),
    );
    expect(
      within(picker).queryByRole('checkbox', { name: /^Zion Mason/ }),
    ).toBeNull();
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Load more' }),
    );
    await userEvent.click(
      await within(picker).findByRole('checkbox', { name: /^Zion Mason/ }),
    );
    expect(within(picker).getByText('Selected: 2')).toBeTruthy();
    expect(
      within(picker).queryByRole('button', { name: 'Load more' }),
    ).toBeNull();
  });

  it('names at most ten chosen people, applies the rest, and clears them all', async () => {
    const { calls } = await renderDepartmentPage(
      `${MEMBERS}/add?department=d-ops-it`,
    );
    const drawer = await drawerWith('Operations/IT');
    const picker = await openPeople(drawer, /People/);
    await userEvent.click(
      await within(picker).findByRole('button', { name: /^Select all/ }),
    );
    const chosen = Number(
      /Selected: (\d+)/.exec(picker.textContent ?? '')?.[1] ?? 0,
    );
    expect(chosen).toBeGreaterThan(10);
    expect(
      within(picker).getAllByRole('button', { name: /^Remove / }),
    ).toHaveLength(10);
    expect(within(picker).getByText(`and ${chosen - 10} more`)).toBeTruthy();
    // Clearing empties hidden choices too, and the checkboxes follow.
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Clear all' }),
    );
    expect(within(picker).getByText('Selected: 0')).toBeTruthy();
    expect(
      within(picker)
        .getAllByRole('checkbox')
        .some((box) => box.getAttribute('aria-checked') === 'true'),
    ).toBe(false);
    expect(
      within(picker).getByRole('button', { name: 'Clear all' }),
    ).toHaveProperty('disabled', true);
    // Choosing again after clearing works, and every chosen person is applied, named or not.
    await userEvent.click(
      within(picker).getByRole('button', { name: /^Select all/ }),
    );
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Confirm' }),
    );
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add' }));
    await waitFor(() =>
      expect(
        calls.find((call) => call.path.endsWith('/addMembers'))?.json,
      ).toBeTruthy(),
    );
    const sent = calls.find((call) => call.path.endsWith('/addMembers'))
      ?.json as { members: unknown[] };
    expect(sent.members).toHaveLength(chosen);
  });

  it('edits a member: removing the primary department makes the next one primary', async () => {
    const { calls } = await renderDepartmentPage(`${MEMBERS}/users/u-06`);
    const drawer = await drawerWith('riley.parker');
    await userEvent.click(
      await within(drawer).findByRole('button', { name: 'Remove Operations' }),
    );
    expect(
      within(drawer)
        .getByRole('radio', {
          name: 'Operations/Legal Affairs is the primary department',
        })
        .getAttribute('aria-checked'),
    ).toBe('true');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      calls.find((call) => call.path.endsWith('/replaceAssignments'))?.json,
    ).toEqual({
      assignments: [
        {
          departmentId: 'd-ops-legal',
          jobTitleId: 'p-19',
          isPrimary: true,
          isLeader: true,
        },
      ],
    });
  });

  it('names both rows of a person working in two departments of the same name by their paths', async () => {
    const directory = new DirectoryDouble(namesakes());
    await renderDepartmentPage(`${MEMBERS}/users/u-chen-1`, { directory });
    const drawer = await drawerWith('chen.first');
    for (const path of ['Sales & Marketing/Service', 'Operations/Service']) {
      const field = await within(drawer).findByRole('button', {
        name: `Department ${path}`,
      });
      expect(field.textContent).toBe(path);
      for (const [role, name] of [
        ['button', `Job title in ${path}`],
        ['radio', `${path} is the primary department`],
        ['checkbox', `Head of ${path}`],
        ['button', `Remove ${path}`],
      ] as const)
        expect(within(drawer).getByRole(role, { name })).toBeVisible();
    }
  });

  it('starts the path of a row at the first department the viewer may see', async () => {
    const directory = new DirectoryDouble(namesakes());
    const tree = directory.tree();
    await renderDepartmentPage(`${MEMBERS}/users/u-chen-1`, {
      directory,
      answer: (call) =>
        call.path === 'departments/tree'
          ? {
              data: {
                ...tree,
                departments: tree.departments.filter(
                  (item) => item.id !== 'd-sales',
                ),
              },
            }
          : undefined,
    });
    const drawer = await drawerWith('chen.first');
    const field = await within(drawer).findByRole('button', {
      name: 'Department Service',
    });
    expect(field.textContent).toBe('Service');
    expect(
      within(drawer).getByRole('button', {
        name: 'Department Operations/Service',
      }),
    ).toBeVisible();
    // Neither the text nor an accessible name gives the hidden parent away.
    expect(drawer.outerHTML).not.toContain('Sales &amp; Marketing');
  });

  it('tells people of the same name apart by username, in whichever order they were chosen', async () => {
    const { calls } = await renderDepartmentPage(
      `${MEMBERS}/add?department=d-ops-it`,
      { directory: new DirectoryDouble(namesakes()) },
    );
    const drawer = await drawerWith('Operations/IT');
    const picker = await openPeople(drawer, /People/);
    for (const username of ['chen.second', 'chen.first'])
      await userEvent.click(
        await within(picker).findByRole('checkbox', {
          name: new RegExp(`^Chen Qing\\s*${username}`),
        }),
      );
    for (const username of ['chen.second', 'chen.first'])
      expect(
        within(picker).getByRole('button', {
          name: `Remove Chen Qing (${username})`,
        }),
      ).toBeVisible();
    await userEvent.click(
      within(picker).getByRole('button', { name: 'Confirm' }),
    );
    expect(
      within(drawer).getByRole('button', { name: /^People/ }).textContent,
    ).toBe('Chen Qingchen.secondChen Qingchen.first');
    const rows = within(
      within(drawer).getByRole('list', { name: 'People to add' }),
    );
    expect(rows.getByText('chen.second')).toBeVisible();
    await userEvent.click(
      rows.getByRole('checkbox', { name: 'Chen Qing (chen.first) is a head' }),
    );
    await userEvent.click(within(drawer).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      calls.find((call) => call.path.endsWith('/addMembers'))?.json,
    ).toEqual({
      members: [
        { userId: 'u-chen-2', jobTitleId: null, isLeader: false },
        { userId: 'u-chen-1', jobTitleId: null, isLeader: true },
      ],
    });
  });

  it('warns only when this edit removes every department of a member', async () => {
    await renderDepartmentPage(`${MEMBERS}/users/u-06`);
    const drawer = await drawerWith('riley.parker');
    await userEvent.click(
      await within(drawer).findByRole('button', { name: 'Remove Operations' }),
    );
    expect(within(drawer).queryByRole('alert')).toBeNull();
    await userEvent.click(
      within(drawer).getByRole('button', {
        name: 'Remove Operations/Legal Affairs',
      }),
    );
    expect(within(drawer).getByRole('alert').textContent).toBe(
      'All departments removed. This person will become unassigned after saving.',
    );
    expect(
      within(drawer).queryByText('Not assigned to any department yet.'),
    ).toBeNull();
  });

  it('describes an unassigned member neutrally without a warning', async () => {
    await renderDepartmentPage(`${MEMBERS}/users/u-59`);
    const drawer = await drawerWith('Not assigned to any department yet.');
    expect(within(drawer).queryByRole('alert')).toBeNull();
    expect(
      within(drawer).queryByText(
        'All departments removed. This person will become unassigned after saving.',
      ),
    ).toBeNull();
  });

  it('asks before discarding unsaved member changes', async () => {
    await renderDepartmentPage(`${MEMBERS}/users/u-06`);
    const drawer = await drawerWith('riley.parker');
    await userEvent.click(
      await within(drawer).findByRole('checkbox', {
        name: 'Head of Operations/Legal Affairs',
      }),
    );
    await userEvent.click(
      within(drawer).getByRole('button', { name: 'Cancel' }),
    );
    const question = await screen.findByRole('alertdialog');
    expect(within(question).getByText('Discard unsaved changes?')).toBeTruthy();
    await userEvent.click(
      within(question).getByRole('button', { name: 'Cancel' }),
    );
    expect(
      screen.getByRole('dialog', { name: 'Edit "Riley Parker"' }),
    ).toBeTruthy();
  });

  it.each([
    {
      panel: 'Add department',
      path: 'departments/new',
      edit: async () =>
        userEvent.type(await screen.findByLabelText(/Name/), 'Robotics'),
      expectEdit: () =>
        expect(screen.getByDisplayValue('Robotics')).toBeTruthy(),
    },
    {
      panel: 'Department details',
      path: 'departments/d-ops-legal',
      edit: async () =>
        userEvent.type(
          await screen.findByDisplayValue('Legal Affairs'),
          ' Office',
        ),
      expectEdit: () =>
        expect(screen.getByDisplayValue('Legal Affairs Office')).toBeTruthy(),
    },
    {
      panel: 'Add members',
      path: 'add',
      edit: async () => {
        const picker = await openPeople(await dialog(), /People/);
        await userEvent.click(
          within(picker).getByRole('button', { name: /^Unassigned/ }),
        );
        await userEvent.click(
          await within(picker).findByRole('checkbox', { name: /^Yael Boyd/ }),
        );
        await userEvent.click(
          within(picker).getByRole('button', { name: 'Confirm' }),
        );
      },
      expectEdit: () =>
        expect(
          screen.getByRole('checkbox', {
            name: 'Yael Boyd (yael.boyd) is a head',
          }),
        ).toBeTruthy(),
    },
    {
      panel: 'Edit member',
      path: 'users/u-06',
      edit: async () =>
        userEvent.click(
          await screen.findByRole('button', { name: 'Remove Operations' }),
        ),
      expectEdit: () =>
        expect(
          screen.queryByRole('button', { name: 'Remove Operations' }),
        ).toBeNull(),
    },
  ])(
    'asks before Back discards changes in $panel',
    async ({ path, edit, expectEdit }) => {
      const { history } = await renderDepartmentPage(MEMBERS);
      await expectBackAsks(history, {
        list: MEMBERS,
        path: `${MEMBERS}/${path}`,
        edit,
        expectEdit,
      });
    },
  );

  describe('on a phone', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('switches departments from the bar and shows people as cards', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      await renderDepartmentPage(MEMBERS);
      const cards = await screen.findByRole('region', { name: 'Members' });
      expect(
        (await within(cards).findAllByText('Executive Office')).length,
      ).toBeGreaterThan(0);
      expect(screen.queryByRole('table')).toBeNull();
      await userEvent.click(
        screen.getByRole('button', { name: 'Switch department' }),
      );
      const sheet = await screen.findByRole('dialog');
      await userEvent.click(
        within(sheet).getByRole('treeitem', {
          name: 'Operations/Legal Affairs',
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // The bar names the department; only the pager states how many people it holds.
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Switch department' }).textContent,
        ).toBe('Legal Affairs'),
      );
      expect(screen.getAllByText('People: 1')).toHaveLength(1);
      expect(
        within(screen.getByRole('region', { name: 'Members' })).getByText(
          'Additional',
        ),
      ).toBeTruthy();
    });
    it('keeps naming Unassigned while a search finds nothing and after clearing it', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      await renderDepartmentPage(`${MEMBERS}?assignment=unassigned`);
      const bar = () =>
        screen.getByRole('button', { name: 'Switch department' });
      await waitFor(() =>
        expect(
          within(screen.getByRole('region', { name: 'Members' })).getByText(
            'Yael Boyd',
          ),
        ).toBeTruthy(),
      );
      expect(bar().textContent).toBe('Unassigned');
      await userEvent.type(
        screen.getByLabelText('Search departments, names or usernames'),
        'nobody-matches',
      );
      expect(
        await screen.findByText('No matching departments or people'),
      ).toBeTruthy();
      // The list the message says is unchanged stays below it.
      expect(
        within(screen.getByRole('region', { name: 'Members' })).getByText(
          'Yael Boyd',
        ),
      ).toBeTruthy();
      expect(bar().textContent).toBe('Unassigned');
      await userEvent.click(
        screen.getByRole('button', { name: 'Clear filters' }),
      );
      expect(bar().textContent).toBe('Unassigned');
      expect(
        screen
          .getByRole('button', { name: /^Unassigned/ })
          .getAttribute('aria-pressed'),
      ).toBe('true');
      expect(
        within(screen.getByRole('region', { name: 'Members' })).getByText(
          'Yael Boyd',
        ),
      ).toBeTruthy();
    });
    it('opens Edit and Delete from the department menu in the switcher, on the first tap', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      await renderDepartmentPage(MEMBERS);
      await screen.findByRole('region', { name: 'Members' });
      for (const [action, title] of [
        ['Edit', 'Department details'],
        ['Delete', 'Delete "Human Resources"'],
      ] as const) {
        await userEvent.click(
          screen.getByRole('button', { name: 'Switch department' }),
        );
        const sheet = await screen.findByRole('dialog');
        await userEvent.click(
          within(sheet).getByLabelText('More actions for Human Resources'),
        );
        await userEvent.click(
          await screen.findByRole('button', { name: action }),
        );
        expect(await screen.findByRole('dialog', { name: title })).toBeTruthy();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      }
    });
    it('closes the department menu, then the switcher, with two presses of Escape', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      await renderDepartmentPage(MEMBERS);
      await screen.findByRole('region', { name: 'Members' });
      await userEvent.click(
        screen.getByRole('button', { name: 'Switch department' }),
      );
      const sheet = await screen.findByRole('dialog', { name: 'Departments' });
      within(sheet).getByLabelText('More actions for Human Resources').focus();
      await userEvent.keyboard('{Enter}');
      expect(await screen.findByRole('button', { name: 'Edit' })).toBeTruthy();
      await userEvent.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull(),
      );
      expect(screen.getByRole('dialog', { name: 'Departments' })).toBeTruthy();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });
  });

  it('moves the tree into the switcher on a tablet and keeps people in a table with the toolbar above it', async () => {
    // 900 pixels: wider than a phone, narrower than the tree and the list side by side.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: 900 <= Number(/max-width: (\d+)px/.exec(query)?.[1] ?? 0),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      await renderDepartmentPage(MEMBERS);
      await rowOf('Avery Collins');
      expect(screen.queryByRole('tree')).toBeNull();
      expect(searchBox()).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Add members' })).toBeTruthy();
      const bar = () =>
        screen.getByRole('button', { name: 'Switch department' });
      await userEvent.click(bar());
      await userEvent.click(
        within(await dialog()).getByRole('treeitem', {
          name: 'Operations/Legal Affairs',
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(bar().textContent).toBe('Legal Affairs');
      expect(await screen.findByText('People: 1')).toBeTruthy();
      expect(
        screen.getByRole('switch', { name: /Include sub-departments/ }),
      ).toBeTruthy();
      // The switcher closes for the drawer an action in its tree opens.
      await userEvent.click(bar());
      await userEvent.click(
        within(await dialog()).getByLabelText(
          'More actions for Human Resources',
        ),
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Edit' }),
      );
      expect(
        await screen.findByRole('dialog', { name: 'Department details' }),
      ).toBeTruthy();
      expect(screen.queryByRole('dialog', { name: 'Departments' })).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  describe('review regressions', () => {
    it('waits for typing to pause before searching and never shows results for older words', async () => {
      const { calls } = await renderDepartmentPage(MEMBERS);
      await rowOf('Avery Collins');
      const box = screen.getByLabelText(
        'Search departments, names or usernames',
      );
      await userEvent.type(box, 'r');
      // The first character alone sends nothing yet.
      expect(calls.some((call) => call.path === 'departments/search')).toBe(
        false,
      );
      await userEvent.type(box, 'iley');
      await screen.findByRole('button', {
        name: /^Riley Parker riley\.parker/,
      });
      expect(
        calls
          .filter((call) => call.path === 'departments/search')
          .map((call) => call.query?.q),
      ).toEqual(['riley']);
      // Changing the words hides the old results at once, before the new search answers.
      await userEvent.type(box, 'x');
      expect(
        screen.queryByRole('button', { name: /^Riley Parker riley\.parker/ }),
      ).toBeNull();
      expect(
        await screen.findByText('No matching departments or people'),
      ).toBeTruthy();
      expect(screen.queryByText('No matches')).toBeNull();
    });

    it('keeps Include sub-departments off and explained for a department without any', async () => {
      await renderDepartmentPage(`${MEMBERS}?department=d-ops-legal`);
      await rowOf('Riley Parker');
      const toggle = screen.getByRole('switch');
      expect(toggle.hasAttribute('data-disabled')).toBe(true);
      expect(screen.getByText('No sub-departments')).toBeTruthy();
      await userEvent.click(
        screen.getByRole('treeitem', { name: 'Research & Development' }),
      );
      await rowOf('Morgan Reed');
      expect(screen.getByRole('switch').hasAttribute('data-disabled')).toBe(
        false,
      );
    });

    it('loads the members of a large department once per page and retries a failed page without losing choices', async () => {
      const seed = demoSeed();
      const extra = Array.from({ length: 70 }, (_, index) => ({
        id: `x-${index + 10}`,
        name: `Temp Worker ${index + 10}`,
        username: `temp.${index + 10}`,
        disabled: false,
      }));
      const directory = new DirectoryDouble({
        ...seed,
        people: [...seed.people, ...extra],
        assignments: [
          ...seed.assignments,
          ...extra.map((person, index) => ({
            id: `xa-${index + 10}`,
            userId: person.id,
            departmentId: 'd-ops-hr',
            jobTitleId: null,
            isPrimary: true,
            isLeader: false,
          })),
        ],
      });
      let failFirst = true;
      let failSecond = true;
      const { calls } = await renderDepartmentPage(
        `${MEMBERS}/departments/d-ops-hr/remove?department=d-ops-hr`,
        {
          directory,
          answer: (call) => {
            if (call.path !== 'departments/members') return undefined;
            if (call.query?.page === '1' && failFirst) {
              failFirst = false;
              return new Response(null, { status: 500 });
            }
            if (call.query?.page === '2' && failSecond) {
              failSecond = false;
              return new Response(null, { status: 500 });
            }
            // The retried page answers slowly, so a second click arrives while it loads.
            if (call.query?.page === '2')
              return new Promise((resolve) => {
                setTimeout(() => resolve(undefined), 200);
              }).then(() => answerDirectory(directory, call));
            return undefined;
          },
        },
      );
      // The first page failed: no destinations can be chosen until it loads.
      const failed = await drawerWith(
        'The members of this department could not be loaded',
      );
      expect(
        within(failed).queryByRole('button', { name: 'Set for all' }),
      ).toBeNull();
      await userEvent.click(
        within(failed).getByRole('button', { name: 'Retry' }),
      );
      const drawer = await drawerWith('Devon McDonald');
      await chooseDepartment(
        within(drawer).getByRole('button', {
          name: 'Where Devon McDonald goes',
        }),
        'Finance',
      );
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Load more (50 of 73)' }),
      );
      const retry = await within(drawer).findByRole('button', {
        name: 'Could not load more members. Try again',
      });
      // A double click on the retry asks for the page once more, not twice.
      await userEvent.dblClick(retry);
      await within(drawer).findByText('Temp Worker 79');
      expect(
        calls.filter(
          (call) =>
            call.path === 'departments/members' && call.query?.page === '2',
        ),
      ).toHaveLength(2);
      expect(within(drawer).getAllByText('Temp Worker 30')).toHaveLength(1);
      expect(
        within(drawer).getByText('Total 73, 1 set individually'),
      ).toBeTruthy();
    });

    it('chooses the job title someone else created meanwhile instead of failing', async () => {
      const directory = new DirectoryDouble(demoSeed());
      const { rendered } = await renderDepartmentPage(`${MEMBERS}/users/u-06`, {
        directory,
        answer: (call) => {
          // Another administrator creates "Auditor" between this person's search and their Enter.
          if (
            call.method === 'POST' &&
            call.path === 'departments/job-titles'
          ) {
            directory.createJobTitle('Auditor');
            return refusal(409, 'JOB_TITLE_NAME_TAKEN', { name: 'Auditor' });
          }
          return undefined;
        },
      });
      const drawer = await drawerWith('riley.parker');
      await userEvent.click(
        await within(drawer).findByRole('button', {
          name: 'Job title in Operations',
        }),
      );
      const search = await screen.findByLabelText('Search job titles');
      await userEvent.type(search, 'Auditor{Enter}');
      await waitFor(() =>
        expect(rendered.toasts().map((toast) => toast.title)).toContain(
          '"Auditor" already exists and was chosen',
        ),
      );
      expect(
        within(drawer).getByRole('button', { name: 'Job title in Operations' })
          .textContent,
      ).toContain('Auditor');

      // A disabled job title of that name is not chosen.
      await userEvent.click(
        within(drawer).getByRole('button', {
          name: 'Job title in Operations/Legal Affairs',
        }),
      );
      await userEvent.type(
        await screen.findByLabelText('Search job titles'),
        'Intern',
      );
      await screen.findByRole('option', { name: /Intern/ });
      await userEvent.keyboard('{Enter}');
      await waitFor(() =>
        expect(rendered.toasts().map((toast) => toast.title)).toContain(
          'The job title "Intern" is disabled',
        ),
      );
    });

    it('returns to the list under a business menu path and from an unknown action', async () => {
      const path = '/hr/departments/members';
      await renderDepartmentPage(`${path}/users/u-06?department=d-ops`, {
        membersPath: path,
      });
      const drawer = await drawerWith('riley.parker');
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Save' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // Still on the list, with the selected department kept.
      expect(
        await screen.findByRole('treeitem', {
          name: 'Operations',
          selected: true,
        }),
      ).toBeTruthy();

      await renderDepartmentPage(`${path}/actions/unknown`, {
        membersPath: path,
      });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect((await screen.findAllByRole('table')).length).toBeGreaterThan(0);
    });

    it('opens its drawers when an application embeds it on a route of its own from the public entry', async () => {
      const path = '/team';
      await renderDepartmentPage(path, { membersPath: path, embedded: true });
      await rowOf('Avery Collins');
      // The module's tabs belong to System settings, not to the application's page.
      expect(screen.queryByRole('tab', { name: 'Job titles' })).toBeNull();
      await userEvent.click(
        screen.getByRole('button', { name: 'Add members' }),
      );
      expect(await screen.findByRole('dialog')).toBeTruthy();

      await renderDepartmentPage(path, {
        membersPath: path,
        embedded: true,
        actions: [],
      });
      expect(await screen.findByText('No access')).toBeTruthy();
    });
  });

  describe('actions other plugins add', () => {
    it('titles the drawer with the action and gives it one close button that returns to the list', async () => {
      const panel = (name: string) => () => <p>{name} body</p>;
      for (const [key, title] of [
        ['titled', 'Import people'],
        ['plain', 'Member action'],
      ]) {
        await renderDepartmentPage(`${MEMBERS}/actions/${key}`, {
          memberListActions: [
            {
              key: 'titled',
              order: 1,
              render: () => null,
              Title: () => 'Import people',
              Panel: panel('titled'),
            },
            {
              key: 'plain',
              order: 2,
              render: () => null,
              Panel: panel('plain'),
            },
          ],
        });
        const drawer = await screen.findByRole('dialog', { name: title });
        expect(within(drawer).getByText(`${key} body`)).toBeTruthy();
        expect(within(drawer).getAllByRole('heading')).toHaveLength(1);
        const close = within(drawer).getAllByRole('button', { name: 'Close' });
        expect(close).toHaveLength(1);
        await userEvent.click(close[0]);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        cleanup();
      }
    });

    it('keeps the panel open while a form inside is saving', async () => {
      await renderDepartmentPage(`${MEMBERS}/actions/import`, {
        memberListActions: [
          {
            key: 'import',
            order: 1,
            render: () => null,
            Title: () => 'Import people',
            Panel: () => <form aria-label='Import form' />,
          },
        ],
      });
      const drawer = await screen.findByRole('dialog', {
        name: 'Import people',
      });
      const close = () => within(drawer).getByRole('button', { name: 'Close' });
      // What a `FeedbackForm` announces around its save.
      const announce = (phase: 'start' | 'end') =>
        fireEvent(
          within(drawer).getByRole('form', { name: 'Import form' }),
          new CustomEvent('nocobase:form-submit', {
            bubbles: true,
            detail: { phase },
          }),
        );
      announce('start');
      await userEvent.click(close());
      await userEvent.keyboard('{Escape}');
      expect(drawer).toBeInTheDocument();
      announce('end');
      await userEvent.click(close());
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('returns focus to the entry after a mouse closes the panel, without hovering what the panel uncovered', async () => {
      await renderDepartmentPage(MEMBERS, {
        memberListActions: [
          {
            key: 'import',
            order: 1,
            render: ({ open }) => (
              <button type='button' onClick={open}>
                Import people
              </button>
            ),
            Title: () => 'Import people',
            Panel: () => <p>import body</p>,
          },
        ],
      });
      await rowOf('Avery Collins');
      const entry = screen.getByRole('button', { name: 'Import people' });
      const held = () =>
        document.querySelector('[data-slot="route-overlay-pointer-hold"]');

      // A browser reports a mouse click as a pointer event of type `mouse`; user-event leaves the type empty.
      const mouseClose = async () => {
        const drawer = await screen.findByRole('dialog', {
          name: 'Import people',
        });
        fireEvent(
          within(drawer).getByRole('button', { name: 'Close' }),
          new PointerEvent('click', {
            bubbles: true,
            cancelable: true,
            detail: 1,
            pointerType: 'mouse',
          }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(entry));
      };

      await userEvent.click(entry);
      await mouseClose();
      // The still pointer hovers nothing until it moves.
      expect(held()).not.toBeNull();
      await userEvent.pointer({
        target: held()!,
        coords: { clientX: 400, clientY: 400 },
      });
      expect(held()).toBeNull();

      // A click before the pointer moves reaches what the hold covers.
      await userEvent.click(entry);
      await mouseClose();
      document.elementFromPoint = () => entry;
      try {
        fireEvent.click(held()!);
      } finally {
        Reflect.deleteProperty(document, 'elementFromPoint');
      }
      expect(held()).toBeNull();
      await screen.findByRole('dialog', { name: 'Import people' });
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      // A click the browser does not report as a mouse, such as a tap, gets no hold.
      await userEvent.click(entry);
      await userEvent.click(
        within(
          await screen.findByRole('dialog', { name: 'Import people' }),
        ).getByRole('button', { name: 'Close' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(held()).toBeNull();

      // Escape needs no hold.
      await userEvent.click(entry);
      const drawer = await screen.findByRole('dialog', {
        name: 'Import people',
      });
      expect(within(drawer).getByText('import body')).toBeTruthy();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(entry));
      expect(held()).toBeNull();
    });

    /** Lets a test move the window across the phone width; `resize` waits for the list drawn for that width. */
    const stubWindowWidth = () => {
      let phone = false;
      const listeners = new Set<() => void>();
      vi.stubGlobal('matchMedia', (query: string) => ({
        get matches() {
          return phone && query.includes('max-width');
        },
        media: query,
        addEventListener: (_: string, listener: () => void) =>
          listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) =>
          listeners.delete(listener),
      }));
      return async (toPhone: boolean, list = true) => {
        phone = toPhone;
        act(() => listeners.forEach((listener) => listener()));
        if (!list) return;
        // The list sits behind the open panel, hidden from the accessibility tree.
        await (toPhone
          ? screen.findByRole('article', {
              name: 'Avery Collins',
              hidden: true,
            })
          : screen.findByRole('table', { hidden: true }));
      };
    };

    it('keeps an open panel and its focus while the window switches between the desktop and the phone layout', async () => {
      const resize = stubWindowWidth();
      try {
        await renderDepartmentPage(MEMBERS, {
          memberListActions: [
            {
              key: 'import',
              order: 1,
              render: ({ open }) => (
                <button type='button' onClick={open}>
                  Import
                </button>
              ),
              Title: () => 'Import people',
              Panel: () => <input aria-label='Chosen file' />,
            },
          ],
        });
        await rowOf('Avery Collins');
        await userEvent.click(screen.getByRole('button', { name: 'Import' }));
        const drawer = await screen.findByRole('dialog', {
          name: 'Import people',
        });
        const field = within(drawer).getByLabelText('Chosen file');
        await userEvent.type(field, 'people.xlsx');
        for (const toPhone of [true, false]) {
          await resize(toPhone);
          const current = screen.getByLabelText('Chosen file');
          expect(current).toBe(field);
          expect((current as HTMLInputElement).value).toBe('people.xlsx');
          expect(document.activeElement).toBe(current);
        }
        // The list drew its entry again for each width; closing returns to the one shown now.
        await resize(true);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() =>
          expect(document.activeElement).toBe(
            screen.getByRole('button', { name: 'Import' }),
          ),
        );
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe('choosing departments and people', () => {
    it('adds a department to a member only after one is chosen, and cancelling changes nothing', async () => {
      const { calls } = await renderDepartmentPage(`${MEMBERS}/users/u-06`);
      const drawer = await drawerWith('riley.parker');
      await within(drawer).findByRole('button', { name: 'Remove Operations' });
      const rows = () =>
        within(drawer).getAllByRole('button', { name: /^Remove / });
      expect(rows()).toHaveLength(2);

      // The dialog opens at once; Cancel leaves the form untouched.
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Add department' }),
      );
      let picker = await screen.findByRole('dialog', {
        name: 'Choose a department',
      });
      // A department the person is already in stays listed, dimmed with its reason, and cannot be chosen.
      const legal = await within(picker).findByRole('option', {
        name: /^Legal Affairs/,
      });
      expect(legal.getAttribute('aria-disabled')).toBe('true');
      expect(legal.textContent).toContain('Already in this department');
      await userEvent.click(legal);
      expect(
        screen.getByRole('dialog', { name: 'Choose a department' }),
      ).toBeTruthy();
      await userEvent.click(
        within(picker).getByRole('button', { name: 'Cancel' }),
      );
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Choose a department' }),
        ).toBeNull(),
      );
      expect(rows()).toHaveLength(2);

      // Choosing one adds its row, ready to save.
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Add department' }),
      );
      picker = await screen.findByRole('dialog', {
        name: 'Choose a department',
      });
      await userEvent.click(
        await within(picker).findByRole('option', { name: /^Finance/ }),
      );
      await waitFor(() => expect(rows()).toHaveLength(3));
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Save' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      const saved = calls.find((call) =>
        call.path.endsWith('/replaceAssignments'),
      )!.json as { assignments: { departmentId: string }[] };
      expect(saved.assignments.map((row) => row.departmentId)).toEqual([
        'd-ops',
        'd-ops-legal',
        'd-ops-finance',
      ]);
    });

    it('dims the department itself and its sub-departments as a parent, with the reason, and keeps the parent on Cancel', async () => {
      await renderDepartmentPage(`${MEMBERS}/departments/d-rd?department=d-rd`);
      const drawer = (
        await screen.findByDisplayValue('Research & Development')
      ).closest<HTMLElement>('[role=dialog]')!;
      const parent = within(drawer).getByRole('button', {
        name: 'Parent department',
      });
      expect(parent.textContent).toContain('No parent department');
      await userEvent.click(parent);
      const picker = await screen.findByRole('dialog', {
        name: 'Choose a department',
      });
      for (const name of ['Research & Development', 'Platform Engineering']) {
        const option = await within(picker).findByRole('option', {
          name: new RegExp(`^${name}`),
        });
        expect(option.getAttribute('aria-disabled')).toBe('true');
        expect(option.textContent).toContain(
          'Cannot choose this department or its sub-departments',
        );
      }
      await userEvent.click(
        within(picker).getByRole('button', { name: 'Cancel' }),
      );
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Choose a department' }),
        ).toBeNull(),
      );
      expect(parent.textContent).toContain('No parent department');
      await chooseDepartment(parent, 'Operations');
      expect(parent.textContent).toContain('Operations');
    });

    it('shows the names of people it only knows by ID, reading them with an accepted page size', async () => {
      // A head no list or picker has shown yet: only the department details name the ID.
      const seed = demoSeed();
      const directory = new DirectoryDouble({
        ...seed,
        people: [
          ...seed.people,
          {
            id: 'u-quiet',
            name: 'Quinn Archer',
            username: 'quinn.archer',
            disabled: false,
          },
        ],
        assignments: [
          ...seed.assignments,
          {
            id: 'a-quiet',
            userId: 'u-quiet',
            departmentId: 'd-ops-it',
            jobTitleId: null,
            isPrimary: true,
            isLeader: true,
          },
        ],
      });
      const { calls } = await renderDepartmentPage(
        `${MEMBERS}/departments/d-ops-it`,
        {
          directory,
          // The details answer with the head's ID but without a name the page could remember.
          answer: (call) =>
            call.method === 'GET' && call.path === 'departments/d-ops-it'
              ? {
                  data: {
                    ...directory.department('d-ops-it'),
                    leaders: [{ id: 'u-quiet', name: '', disabled: false }],
                  },
                }
              : undefined,
        },
      );
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Heads' }).textContent,
        ).toContain('Quinn Archer'),
      );
      const lookups = calls.filter(
        (call) =>
          call.path === 'departments/members' &&
          call.query?.userId === 'u-quiet',
      );
      expect(lookups.length).toBeGreaterThan(0);
      expect(lookups.every((call) => call.query?.pageSize === '10')).toBe(true);
    });
  });

  describe('when the organization has no department', () => {
    const noDepartments = () =>
      new DirectoryDouble({
        ...demoSeed(),
        departments: [],
        assignments: [],
      });
    const emptyHeading = () => screen.findByText('No departments yet');
    /** The names of the buttons in the middle of the page, in order. */
    const offered = async () =>
      within((await emptyHeading()).closest('[data-slot=list-placeholder]')!)
        .queryAllByRole('button')
        .map((button) => button.textContent);
    /** The department form once it shows its fields. */
    const formDrawer = () =>
      waitFor(() => {
        const found = screen.getByRole('dialog');
        within(found).getByRole('button', { name: 'Cancel' });
        return found;
      });

    afterEach(() => vi.unstubAllGlobals());

    it('shows neither the list with its actions nor the box until it knows whether a department exists', async () => {
      const directory = noDepartments();
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      await renderDepartmentPage(MEMBERS, {
        directory,
        memberListActions: [
          {
            key: 'import',
            order: 1,
            render: ({ open }) => (
              <button type='button' onClick={open}>
                Import
              </button>
            ),
            Panel: () => null,
          },
        ],
        answer: (call) =>
          call.method === 'GET' && call.path === 'departments/tree'
            ? held.then(() => answerDirectory(directory, call))
            : undefined,
      });
      await screen.findByRole('status', { name: 'Loading' });
      expect(screen.queryByRole('button', { name: 'Add members' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Import' })).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Add department' }),
      ).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      release();
      await emptyHeading();
      expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Import' })).toBeNull();
    });

    it('shows the failed reload with its retry after the first department is saved, then the new department', async () => {
      let failTree = false;
      await renderDepartmentPage(MEMBERS, {
        directory: noDepartments(),
        answer: (call) => {
          if (call.method === 'POST' && call.path === 'departments')
            failTree = true;
          // Every tree read after the save fails until the person retries.
          if (
            failTree &&
            call.method === 'GET' &&
            call.path === 'departments/tree'
          )
            return refusal(500, 'INTERNAL');
          return undefined;
        },
      });
      await emptyHeading();
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add department' }),
      );
      const drawer = await formDrawer();
      await userEvent.type(
        within(drawer).getByLabelText(/Name/),
        'Head Office',
      );
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Save' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // The failed reload is not hidden behind the empty box the page knew before.
      await screen.findByText('Unable to load data');
      expect(screen.queryByText('No departments yet')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Add department' }),
      ).toBeTruthy();
      failTree = false;
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(
        await screen.findByRole('treeitem', { name: 'Head Office' }),
      ).toBeTruthy();
      expect(screen.queryByText('Unable to load data')).toBeNull();
    });

    it('offers the first department in place of the tree and the list, and comes back when it is deleted', async () => {
      const { calls } = await renderDepartmentPage(MEMBERS, {
        directory: noDepartments(),
        answer: (call) =>
          call.method === 'POST' &&
          call.path === 'departments' &&
          (call.json as { name?: string }).name === 'Broken'
            ? refusal(500, 'INTERNAL')
            : undefined,
      });
      await emptyHeading();
      expect(
        screen.getByText('Add the first department, then add people to it.'),
      ).toBeTruthy();
      // The header and the tabs stay; the tree, the filters and the member list give way to the box.
      expect(screen.getByRole('tab', { name: 'Job titles' })).toBeTruthy();
      expect(screen.queryByRole('tree')).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Add members' })).toBeNull();

      // Cancelling leaves the box as it was.
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add department' }),
      );
      let drawer = await formDrawer();
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Cancel' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(await emptyHeading()).toBeTruthy();

      // A save that fails keeps the drawer open over the box.
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add department' }),
      );
      drawer = await formDrawer();
      const name = within(drawer).getByLabelText(/Name/);
      await userEvent.type(name, 'Broken');
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Save' }),
      );
      await waitFor(() =>
        expect(
          calls.some(
            (call) => call.method === 'POST' && call.path === 'departments',
          ),
        ).toBe(true),
      );
      expect(screen.getByRole('dialog')).toBe(drawer);
      // The page under the open drawer is hidden from assistive technology, so look past that.
      expect(screen.getByText('No departments yet')).toBeTruthy();

      // The first department is a top-level one; once saved the page is the usual tree and list.
      await userEvent.clear(name);
      await userEvent.type(name, 'Head Office');
      await userEvent.click(
        within(drawer).getByRole('button', { name: 'Save' }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(
        calls.findLast(
          (call) => call.method === 'POST' && call.path === 'departments',
        )?.json,
      ).toEqual({ name: 'Head Office', parentId: null });
      expect(
        await screen.findByRole('treeitem', { name: 'Head Office' }),
      ).toBeTruthy();
      expect(screen.queryByText('No departments yet')).toBeNull();

      // Deleting that only department brings the box back.
      await userEvent.click(
        screen.getAllByLabelText('More actions for Head Office')[0]!,
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Delete' }),
      );
      const remove = await drawerWith(
        'There are no members in this department',
      );
      // Nothing is marked wrong until Delete is pressed without a department for the records.
      expect(within(remove).queryByRole('alert')).toBeNull();
      await userEvent.click(
        within(remove).getByRole('button', { name: 'Delete' }),
      );
      expect((await within(remove).findByRole('alert')).textContent).toBe(
        'Choose a department',
      );
      expect(document.activeElement?.getAttribute('aria-labelledby')).toBe(
        'remove-records-to',
      );
      // The only department has no other to take its records, so they are archived.
      await userEvent.click(
        within(remove).getByRole('button', { name: 'Archive as read-only' }),
      );
      await userEvent.click(
        await within(remove).findByRole('button', { name: 'Delete' }),
      );
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Delete',
        }),
      );
      expect(await emptyHeading()).toBeTruthy();
    });

    it.each([{ frameless: false }, { frameless: true }])(
      'offers only the actions that work without a department, and shows what they create (frameless: $frameless)',
      async ({ frameless }) => {
        const directory = noDepartments();
        const button =
          (name: string): MemberListAction['render'] =>
          ({ open }) => (
            <button type='button' onClick={open}>
              {name}
            </button>
          );
        const { history } = await renderDepartmentPage(MEMBERS, {
          directory,
          frameless,
          memberListActions: [
            {
              key: 'import',
              order: 1,
              availableWhenEmpty: true,
              render: button('Import'),
              Title: () => 'Import people',
              Panel: ({ close, refresh }) => (
                <button
                  type='button'
                  onClick={() => {
                    directory.createDepartment({
                      name: 'Head Office',
                      parentId: null,
                    });
                    refresh();
                    close();
                  }}
                >
                  Confirm
                </button>
              ),
            },
            {
              key: 'review',
              order: 2,
              render: button('Review members'),
              Panel: () => null,
            },
          ],
        });
        await waitFor(async () =>
          expect(await offered()).toEqual(['Add department', 'Import']),
        );
        // Nowhere else, the page header included.
        expect(screen.getAllByRole('button')).toHaveLength(2);
        await userEvent.click(screen.getByRole('button', { name: 'Import' }));
        const drawer = await screen.findByRole('dialog', {
          name: 'Import people',
        });
        expect(history.path()).toBe(`${MEMBERS}/actions/import`);
        await userEvent.click(
          within(drawer).getByRole('button', { name: 'Confirm' }),
        );
        expect(
          await screen.findByRole('treeitem', { name: 'Head Office' }),
        ).toBeTruthy();
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        // The usual toolbar offers both, once each.
        for (const name of ['Import', 'Review members'])
          expect(screen.getAllByRole('button', { name })).toHaveLength(1);
      },
    );

    it('shows the box without the action to a reader, and keeps a phone layout without overflow', async () => {
      const reader = await renderDepartmentPage(MEMBERS, {
        directory: noDepartments(),
        actions: ['read'],
        memberListActions: [
          {
            key: 'import',
            order: 1,
            availableWhenEmpty: true,
            // Decides by itself that this viewer may not see it.
            render: () => null,
            Panel: () => null,
          },
        ],
      });
      // The message ends with its text, without the room a button would take.
      expect(
        (await emptyHeading()).closest('[data-slot=list-placeholder]')!
          .children,
      ).toHaveLength(1);
      expect(
        screen.getByText(
          'No departments have been added yet. Ask someone who manages departments to add them.',
        ),
      ).toBeTruthy();
      expect(screen.queryAllByRole('button')).toHaveLength(0);
      reader.rendered.unmount();

      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      await renderDepartmentPage(MEMBERS, { directory: noDepartments() });
      await emptyHeading();
      expect(
        screen.queryByRole('button', { name: 'Switch department' }),
      ).toBeNull();
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add department' }),
      );
      expect(await formDrawer()).toBeTruthy();
    });

    it('keeps the usual page for departments without people, a failed load and an empty filter', async () => {
      const unstaffed = await renderDepartmentPage(MEMBERS, {
        directory: new DirectoryDouble({ ...demoSeed(), assignments: [] }),
      });
      expect(
        await screen.findByRole('treeitem', { name: 'Executive Office' }),
      ).toBeTruthy();
      await userEvent.click(screen.getByRole('button', { name: /^Assigned/ }));
      expect(await screen.findByText('No matching results')).toBeTruthy();
      // The filter stays to be changed, and Clear filters goes back to everyone.
      await userEvent.click(
        screen.getByRole('button', { name: 'Clear filters' }),
      );
      expect(
        within(await screen.findByRole('table')).getAllByRole('row').length,
      ).toBeGreaterThan(1);
      expect(screen.queryByText('No departments yet')).toBeNull();
      unstaffed.rendered.unmount();

      await renderDepartmentPage(MEMBERS, {
        directory: noDepartments(),
        answer: (call) =>
          call.path === 'departments/tree' ||
          call.path === 'departments/members'
            ? new Response(null, { status: 500 })
            : undefined,
      });
      expect(
        (await screen.findAllByText('Unable to load data')).length,
      ).toBeGreaterThan(0);
      expect(
        screen.queryByRole('button', { name: 'Add department' }),
      ).toBeNull();
      expect(screen.queryByRole('button', { name: 'Add members' })).toBeNull();
      expect(screen.queryByText('No departments yet')).toBeNull();
    });
  });
});
