import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DirectoryDouble } from '../fixtures/api-double/directory.js';
import { demoSeed } from '../fixtures/api-double/seed.js';

import {
  answerDirectory,
  answerDiscard,
  expectBackAsks,
  JOB_TITLES,
  refusal,
  renderDepartmentPage,
} from '../helpers/client.js';

const cellsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

const rowOf = (name: string) =>
  waitFor(() =>
    within(screen.getByRole('table')).getByText(name).closest('tr')!,
  );

/** Opens a job title's row menu. */
const openMenu = async (name: string) => {
  await userEvent.click(
    screen.getByRole('button', { name: `More actions for ${name}` }),
  );
  await screen.findByRole('menu');
};

/** Stubs the viewport width; `phone(false)` widens it and notifies the page as a resized window would. */
function stubViewport(initiallyPhone: boolean) {
  let phone = initiallyPhone;
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query.includes('max-width') && phone;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) =>
      listeners.delete(listener),
  }));
  return (next: boolean) =>
    act(() => {
      phone = next;
      for (const listener of listeners) listener();
    });
}

describe('Job titles', () => {
  it.each([
    { frameless: false, width: 1440 },
    { frameless: true, width: 1440 },
    { frameless: false, width: 390 },
    { frameless: true, width: 390 },
  ])(
    'offers one add action in the list toolbar at $width px (frameless: $frameless)',
    async ({ frameless, width }) => {
      stubViewport(width < 640);
      try {
        await renderDepartmentPage(JOB_TITLES, { frameless });
        const add = await screen.findByRole('button', {
          name: 'Add job title',
        });
        expect(add.closest('[data-slot="data-table-toolbar"]')).not.toBeNull();
        expect(add.closest('header')).toBeNull();
        await userEvent.click(add);
        await screen.findByRole('dialog', {
          name: 'Add job title',
        });
        await waitFor(() =>
          expect(screen.getByRole('dialog')).toContainElement(
            document.activeElement as HTMLElement,
          ),
        );
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(add).toHaveFocus());
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('searches, filters by status and counts departments on a wide screen, and clears a condition without matches', async () => {
    const directory = new DirectoryDouble(demoSeed());
    await renderDepartmentPage(`${JOB_TITLES}?pageSize=50`, { directory });
    const departments = directory
      .jobTitlesList({ page: 1, pageSize: 50 })
      .data.find((item) => item.name === 'Department Manager')!.departmentCount;
    expect(departments).toBeGreaterThan(1);
    const manager = await rowOf('Department Manager');
    const headers = screen
      .getAllByRole('columnheader')
      .map((header) => header.textContent);
    expect(cellsOf(manager)[headers.indexOf('Departments')]).toBe(
      String(departments),
    );

    await userEvent.click(screen.getByRole('button', { name: /^Disabled/ }));
    expect(await rowOf('Intern')).toBeTruthy();
    await waitFor(() =>
      expect(
        within(screen.getByRole('table')).queryByText('Department Manager'),
      ).toBeNull(),
    );
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search job titles' }),
      'Manager',
    );
    expect(await screen.findByText('No matching results')).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: 'Clear filters' }),
    );
    expect(await rowOf('Department Manager')).toBeTruthy();
    expect(await rowOf('Intern')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /^All/ }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      (
        screen.getByRole('searchbox', {
          name: 'Search job titles',
        }) as HTMLInputElement
      ).value,
    ).toBe('');
  });

  it('sorts by holders and departments across pages, and keeps the search and the sort in the address', async () => {
    const directory = new DirectoryDouble(demoSeed());
    const counts = directory
      .jobTitlesList({ page: 1, pageSize: 50 })
      .data.map((item) => item.activeCount)
      .sort((a, b) => b - a);
    const { calls, history } = await renderDepartmentPage(
      `${JOB_TITLES}?pageSize=10`,
      { directory },
    );
    const lastQuery = () =>
      calls.filter((call) => call.path === 'departments/job-titles').at(-1)
        ?.query;
    const holders = () =>
      within(screen.getByRole('table'))
        .getAllByRole('row')
        .slice(1)
        .map((row) => Number(cellsOf(row)[1]));
    await screen.findByText('Page 1 of 3');
    expect(lastQuery()).not.toHaveProperty('orderBy');
    await userEvent.click(
      screen.getByRole('button', { name: 'Current holders' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Desc' }),
    );
    await waitFor(() => expect(holders()).toEqual(counts.slice(0, 10)));
    await userEvent.click(
      screen.getByRole('button', { name: 'Go to next page' }),
    );
    await waitFor(() => expect(holders()).toEqual(counts.slice(10, 20)));

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search job titles' }),
      'manager',
    );
    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        search: 'manager',
        orderBy: 'activeCount desc',
        page: '1',
      }),
    );
    expect(new URLSearchParams(history.path().split('?')[1]).get('q')).toBe(
      'manager',
    );
  });

  it('keeps a condition set at one width visible and clearable at the other', async () => {
    const setPhone = stubViewport(true);
    const searchBox = () =>
      screen.getByRole('searchbox', {
        name: 'Search job titles',
      }) as HTMLInputElement;
    try {
      const { history } = await renderDepartmentPage(
        `${JOB_TITLES}?pageSize=50`,
      );
      await userEvent.type(
        await screen.findByRole('searchbox', { name: 'Search job titles' }),
        'Nonexistent ABC',
      );
      expect(await screen.findByText('No matching results')).toBeTruthy();

      // Phone to wide: the search stays shown and clearing it brings the table back.
      setPhone(false);
      expect(searchBox().value).toBe('Nonexistent ABC');
      await userEvent.click(
        screen.getByRole('button', { name: 'Clear filters' }),
      );
      expect(await rowOf('Department Manager')).toBeTruthy();
      expect(searchBox().value).toBe('');

      // The phone's Sort menu clears a sort set there.
      setPhone(true);
      await userEvent.click(screen.getByRole('button', { name: 'Sort' }));
      const choose = async (name: RegExp | string) =>
        userEvent.click(await screen.findByRole('menuitemradio', { name }));
      const sorted = () =>
        new URLSearchParams(history.path().split('?')[1]).get('orderBy');
      await choose(/^Job title.*Desc$/);
      await waitFor(() => expect(sorted()).toBe('name desc'));
      await choose('Default order');
      await waitFor(() => expect(sorted()).toBeNull());
      await userEvent.keyboard('{Escape}');
      setPhone(false);

      // Wide to phone: the status filter and the search stay shown and clear the same way.
      await userEvent.click(screen.getByRole('button', { name: /^Disabled/ }));
      await userEvent.type(searchBox(), 'Engineer');
      expect(await screen.findByText('No matching results')).toBeTruthy();
      setPhone(true);
      expect(searchBox().value).toBe('Engineer');
      await userEvent.click(
        screen.getByRole('button', { name: 'Filters (1)' }),
      );
      const sheet = await screen.findByRole('dialog');
      expect(
        within(sheet)
          .getByRole('button', { name: /^Disabled/ })
          .getAttribute('aria-pressed'),
      ).toBe('true');
      await userEvent.click(
        within(sheet).getByRole('button', { name: 'Clear filters' }),
      );
      expect(
        within(sheet).getByRole('button', { name: 'Clear filters' }),
      ).toBeDisabled();
      await userEvent.click(
        within(sheet).getByRole('button', { name: 'Done' }),
      );
      expect(
        await screen.findByRole('button', {
          name: 'More actions for Department Manager',
        }),
      ).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('lets a phone user dismiss the deletion of an unused job title without removing it', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      const directory = new DirectoryDouble(demoSeed());
      directory.createJobTitle('Robot Wrangler');
      await renderDepartmentPage(`${JOB_TITLES}?pageSize=50`, { directory });
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'More actions for Robot Wrangler',
        }),
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Delete' }),
      );
      const question = await screen.findByRole('alertdialog', {
        name: /Robot Wrangler/,
      });
      await userEvent.click(
        within(question).getByRole('button', { name: 'Close' }),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(screen.getByText('Robot Wrangler')).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('disables a held job title after saying its holders are not affected, and deletes only unused ones', async () => {
    const directory = new DirectoryDouble(demoSeed());
    const created = directory.createJobTitle('Robot Wrangler');
    const { rendered } = await renderDepartmentPage(
      `${JOB_TITLES}?pageSize=50`,
      { directory },
    );
    await rowOf('Department Manager');
    // A used job title can only be disabled, and the menu says so.
    await openMenu('Department Manager');
    const refused = screen.getByRole('menuitem', { name: /^Delete/ });
    expect(refused).toHaveAttribute('aria-disabled', 'true');
    expect(refused).toHaveTextContent('Already used; you can only disable it');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Disable' }));
    const question = await screen.findByRole('alertdialog');
    expect(
      within(question).getByText('11 current holders are not affected'),
    ).toBeTruthy();
    await userEvent.click(
      within(question).getByRole('button', { name: 'Disable' }),
    );
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        '"Department Manager" disabled',
      ),
    );
    expect(
      within(await rowOf('Department Manager')).getByText('Disabled'),
    ).toBeTruthy();
    await openMenu('Department Manager');
    expect(screen.getByRole('menuitem', { name: 'Enable' })).toBeTruthy();
    await userEvent.keyboard('{Escape}');

    await openMenu('Robot Wrangler');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        '"Robot Wrangler" deleted',
      ),
    );
    expect(
      directory
        .jobTitlesList({ page: 1, pageSize: 50 })
        .data.some((p) => p.id === created.id),
    ).toBe(false);
  });

  it('shows 20 rows by default and keeps another page size in the URL', async () => {
    const listed = (calls: readonly { path: string; query?: unknown }[]) =>
      calls
        .filter((call) => call.path === 'departments/job-titles')
        .map((call) => (call.query as Record<string, string>).pageSize);
    const first = await renderDepartmentPage(JOB_TITLES);
    const size = await screen.findByRole('combobox', { name: 'Rows per page' });
    expect(size).toHaveTextContent('20');
    expect(listed(first.calls).at(-1)).toBe('20');
    // The Users list's menu: the three sizes, the current one selected.
    await userEvent.click(size);
    expect(
      (await screen.findAllByRole('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual(['10', '20', '50']);
    expect(screen.getByRole('option', { name: '20' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.click(screen.getByRole('option', { name: '10' }));
    await waitFor(() => expect(listed(first.calls).at(-1)).toBe('10'));
    first.rendered.unmount();

    const reopened = await renderDepartmentPage(`${JOB_TITLES}?pageSize=10`);
    expect(
      await screen.findByRole('combobox', { name: 'Rows per page' }),
    ).toHaveTextContent('10');
    expect(listed(reopened.calls).at(-1)).toBe('10');
  });

  it('adds a job title and refuses a name already taken', async () => {
    const { rendered } = await renderDepartmentPage(`${JOB_TITLES}/new`);
    const name = await screen.findByLabelText('Job title*');
    const dialog = screen.getByRole('dialog', { name: 'Add job title' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Enter a name')).toBeTruthy();
    await userEvent.type(name, 'Accountant');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(
      await within(dialog).findByText(
        'The job title "Accountant" already exists',
      ),
    ).toBeTruthy();
    await userEvent.clear(name);
    await userEvent.type(name, 'Treasurer');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      '"Treasurer" added',
    );
  });

  it.each([
    { panel: 'Add job title', path: 'new', name: '' },
    { panel: 'Edit job title', path: 'p-07', name: 'Department Manager' },
  ])('asks before Back discards changes in $panel', async ({ path, name }) => {
    const { history } = await renderDepartmentPage(JOB_TITLES);
    await expectBackAsks(history, {
      list: JOB_TITLES,
      path: `${JOB_TITLES}/${path}`,
      edit: async () => {
        await userEvent.type(
          await screen.findByRole('textbox', { name: /Job title$/ }),
          ' Draft',
        );
      },
      expectEdit: () =>
        expect(
          screen.getByRole<HTMLInputElement>('textbox', {
            name: /Job title$/,
          }).value,
        ).toBe(`${name} Draft`),
    });
  });

  it.each([1440, 390])(
    'asks once and leaves when Cancel or the close button discards changes at %ipx',
    async (width) => {
      // On a phone an overlay opened by a tap takes a history entry of its own.
      vi.stubGlobal('innerWidth', width);
      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        value: { isActive: true },
      });
      try {
        const { history } = await renderDepartmentPage(JOB_TITLES);
        for (const button of ['Cancel', 'Close']) {
          await history.open(`${JOB_TITLES}/new`);
          await userEvent.type(
            await screen.findByRole('textbox', { name: /Job title$/ }),
            'Treasurer',
          );
          const dialog = screen.getByRole('dialog', { name: 'Add job title' });
          await userEvent.click(
            within(dialog).getByRole('button', { name: button }),
          );
          await answerDiscard('Discard');
          await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
          expect(screen.queryByRole('alertdialog')).toBeNull();
          expect(history.path()).toBe(JOB_TITLES);
        }
      } finally {
        Reflect.deleteProperty(navigator, 'userActivation');
        vi.unstubAllGlobals();
      }
    },
  );

  it('stays while a save runs, and Back does not ask once it succeeded', async () => {
    let finishSave = () => {};
    const { history } = await renderDepartmentPage(JOB_TITLES, {
      answer: (call) =>
        call.method === 'POST'
          ? new Promise((resolve) => {
              finishSave = () =>
                resolve(Response.json({ data: { id: 'p-new' } }));
            })
          : undefined,
    });
    await history.open(`${JOB_TITLES}?status=enabled`);
    await history.open(`${JOB_TITLES}/new?status=enabled`);
    await userEvent.type(
      await screen.findByRole('textbox', { name: /Job title$/ }),
      'Treasurer',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await history.back();
    await history.restored();
    expect(history.path()).toBe(`${JOB_TITLES}/new?status=enabled`);
    expect(screen.getByDisplayValue('Treasurer')).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();

    await act(async () => finishSave());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await history.back();
    await waitFor(() =>
      expect(history.path()).toBe(`${JOB_TITLES}?status=enabled`),
    );
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('leaves without asking after deleting a job title with unsaved changes on a phone', async () => {
    stubViewport(true);
    try {
      const directory = new DirectoryDouble(demoSeed());
      const created = directory.createJobTitle('Robot Wrangler');
      const { history } = await renderDepartmentPage(
        `${JOB_TITLES}/${created.id}`,
        { directory },
      );
      await userEvent.type(
        await screen.findByDisplayValue('Robot Wrangler'),
        ' Draft',
      );
      await userEvent.click(screen.getByRole('button', { name: /^Delete/ }));
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Delete',
        }),
      );
      await waitFor(() => expect(history.path()).toBe(JOB_TITLES));
      expect(screen.queryByRole('alertdialog')).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('shows job titles read-only without department.manage', async () => {
    await renderDepartmentPage(JOB_TITLES, { actions: ['read'] });
    await rowOf('Chief Executive Officer');
    expect(screen.queryByRole('button', { name: 'Add job title' })).toBeNull();
    await openMenu('Chief Executive Officer');
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['View']);
  });

  it('renames a job title people hold, and its holders show the new name', async () => {
    const directory = new DirectoryDouble(demoSeed());
    await renderDepartmentPage(`${JOB_TITLES}/p-07`, { directory });
    const name = await screen.findByDisplayValue('Department Manager');
    const dialog = name.closest<HTMLElement>('[role=dialog]')!;
    await userEvent.clear(name);
    await userEvent.type(name, 'Team Lead');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(cellsOf(await rowOf('Team Lead'))[1]).toBe('11');
    // A holder's assignment reads the new name.
    expect(
      directory.member('u-07').assignments.map((item) => item.jobTitleName),
    ).toContain('Team Lead');
  });

  describe('when the organization has no job title', () => {
    const noJobTitles = () => {
      const seed = demoSeed();
      return new DirectoryDouble({
        ...seed,
        jobTitles: [],
        assignments: seed.assignments.map((item) => ({
          ...item,
          jobTitleId: null,
        })),
      });
    };

    it('shows neither the add button nor the box until it knows whether a job title exists', async () => {
      const directory = noJobTitles();
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      await renderDepartmentPage(JOB_TITLES, {
        directory,
        answer: (call) =>
          call.method === 'GET' && call.path === 'departments/job-titles'
            ? held.then(() => answerDirectory(directory, call))
            : undefined,
      });
      await screen.findByRole('status', { name: 'Loading' });
      expect(
        screen.queryByRole('button', { name: 'Add job title' }),
      ).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      release();
      await screen.findByText('No job titles yet');
      expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
    });

    it('shows the failed reload with its retry after the first job title is saved, then the new job title', async () => {
      let failList = false;
      await renderDepartmentPage(JOB_TITLES, {
        directory: noJobTitles(),
        answer: (call) => {
          if (call.method === 'POST' && call.path === 'departments/job-titles')
            failList = true;
          // Every list read after the save fails until the person retries.
          if (
            failList &&
            call.method === 'GET' &&
            call.path === 'departments/job-titles'
          )
            return refusal(500, 'INTERNAL');
          return undefined;
        },
      });
      await screen.findByText('No job titles yet');
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add job title' }),
      );
      const name = await screen.findByRole('textbox', { name: /Job title/ });
      await userEvent.type(name, 'Treasurer');
      await userEvent.click(
        within(name.closest<HTMLElement>('[role=dialog]')!).getByRole(
          'button',
          { name: 'Save' },
        ),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // The failed reload is not hidden behind the empty box the page knew before.
      await screen.findByText('Unable to load data');
      // A refresh that fails keeps the button; only a list never read has none.
      expect(
        screen.getByRole('button', { name: 'Add job title' }),
      ).toBeTruthy();
      expect(screen.queryByText('No job titles yet')).toBeNull();
      failList = false;
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(await rowOf('Treasurer')).toBeTruthy();
      expect(screen.queryByText('Unable to load data')).toBeNull();
    });

    it('offers the first job title in place of the search, the filter and the table', async () => {
      await renderDepartmentPage(JOB_TITLES, { directory: noJobTitles() });
      await screen.findByText('No job titles yet');
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByLabelText('Search job titles')).toBeNull();
      const add = screen.getByRole('button', { name: 'Add job title' });
      expect(add.closest('header')).toBeNull();
      await userEvent.click(add);
      const name = await screen.findByRole('textbox', { name: /Job title/ });
      await userEvent.type(name, 'Treasurer');
      await userEvent.click(
        within(name.closest<HTMLElement>('[role=dialog]')!).getByRole(
          'button',
          { name: 'Save' },
        ),
      );
      expect(await rowOf('Treasurer')).toBeTruthy();
      expect(screen.queryByText('No job titles yet')).toBeNull();
    });

    it('shows the box without the action to a reader', async () => {
      await renderDepartmentPage(JOB_TITLES, {
        directory: noJobTitles(),
        actions: ['read'],
      });
      await screen.findByText('No job titles yet');
      expect(
        screen.getByText(
          'No job titles have been added yet. Ask someone who manages departments to add them.',
        ),
      ).toBeTruthy();
      expect(
        screen.queryByRole('button', { name: 'Add job title' }),
      ).toBeNull();
    });

    it('keeps the table message when only the search finds nothing', async () => {
      await renderDepartmentPage(`${JOB_TITLES}?q=zzz`);
      expect(await screen.findByText('No matching results')).toBeTruthy();
      expect(screen.queryByText('No job titles yet')).toBeNull();
    });
  });

  it('keeps the table mounted while refreshing job titles in place', async () => {
    const { calls } = await renderDepartmentPage(JOB_TITLES);
    await rowOf('Chief Executive Officer');
    const refresh = screen.getByRole('button', { name: 'Refresh' });
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
    const before = calls.filter(
      (call) => call.path === 'departments/job-titles',
    ).length;
    await userEvent.click(refresh);
    expect(screen.getByText('Chief Executive Officer')).toBeVisible();
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'departments/job-titles').length,
      ).toBe(before + 1),
    );
  });
});
