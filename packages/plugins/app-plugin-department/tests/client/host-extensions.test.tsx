/**
 * What a host or another plugin can change about the department pages: where their data comes from, whether they are
 * read-only, how their editors save, which tabs sit beside them, and the region their panels keep to.
 */
import type { ApiClient } from '@nocobase/app-client';
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
} from '@nocobase/app-client/plugins';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEPARTMENT_ACCESS, DEPARTMENT_PAGE } from '../../shared/access.js';
import {
  DEPARTMENT_MODULE_ROUTE,
  departmentClientExtensionsToken,
  DepartmentWorkspaceProvider,
  OverlayScopeProvider,
  type DepartmentEditorResult,
  type DepartmentEditorSession,
  type DepartmentEditorTarget,
  type DepartmentHighlight,
  type DepartmentWorkspace,
} from '../../client/index.js';
import { createDepartmentApi } from '../../client/lib/api.js';
import { useDepartmentNames } from '../../client/lib/department-names.js';
import { createHttpDirectoryClient } from '../../client/lib/directory.js';
import { DirectoryDouble } from '../fixtures/api-double/directory.js';
import { demoSeed } from '../fixtures/api-double/seed.js';
import {
  answerDirectory,
  answerDiscard,
  JOB_TITLES,
  MEMBERS,
  renderDepartmentPage,
  type RenderOptions,
} from '../helpers/client.js';

const OFFICE = `${MEMBERS}/departments/d-exec`;

/** A second organization, in which the Executive Office has another name. */
function archive(options: Partial<DepartmentWorkspace> = {}) {
  const directory = new DirectoryDouble(demoSeed());
  directory.updateDepartment('d-exec', { name: 'People Archive' });
  const client = {
    request: async (request: { path: string; method?: string }) => {
      const answer = answerDirectory(directory, {
        method: 'GET',
        ...request,
      } as never);
      if (!(answer instanceof Response)) return answer;
      if (!answer.ok) throw new Error(`Refused with ${answer.status}`);
      return undefined;
    },
  } as unknown as ApiClient;
  const workspace: DepartmentWorkspace = {
    api: createDepartmentApi(client),
    directory: createHttpDirectoryClient(client),
    readOnly: false,
    ...options,
  };
  const wrap = (pages: ReactElement) => (
    <DepartmentWorkspaceProvider value={workspace}>
      {pages}
    </DepartmentWorkspaceProvider>
  );
  return { directory, workspace, wrap };
}

/** A workspace whose editors save through `answers`, one after another, and what they were given. */
function takenOver(
  answers: DepartmentEditorResult[],
  more: Partial<DepartmentEditorSession> = {},
) {
  const opened: DepartmentEditorTarget[] = [];
  const submitted: unknown[] = [];
  const session: DepartmentEditorSession = {
    Header: () => <p>Saved to the notebook first</p>,
    submit: async (input) => {
      submitted.push(input);
      return answers.shift()!;
    },
    ...more,
  };
  const source = archive({
    editors: {
      open: (target) => {
        opened.push(target);
        return session;
      },
    },
  });
  return { ...source, opened, submitted };
}

/** Opens a row's menu and answers its actions. */
async function rowActions(name: string) {
  await userEvent.click(
    await screen.findByRole('button', { name: `More actions for ${name}` }),
  );
  return within(await screen.findByRole('menu')).getAllByRole('menuitem');
}

async function chooseRowAction(name: string, action: string) {
  const items = await rowActions(name);
  await userEvent.click(items.find((item) => item.textContent === action)!);
}

const titles = (rendered: {
  toasts: () => readonly { readonly title?: ReactNode }[];
}) => rendered.toasts().map((toast) => toast.title);

afterEach(() =>
  document
    .querySelectorAll('[data-slot="route-overlay-pointer-hold"]')
    .forEach((hold) => hold.remove()),
);

describe('module tabs', () => {
  /** A plugin with a Notes page between Job titles and the tabs after it, for managers only. */
  class NotesProvider extends ServiceProvider<{ container: ServiceContainer }> {
    public readonly name: string = '@nocobase/department-test-notes';
    public override boot(): void {
      this.app.container
        .resolve(departmentClientExtensionsToken)
        .moduleTabs.add({
          key: 'notes',
          order: 15,
          routes: { settings: '@nocobase/department-test-notes:notes' },
          access: DEPARTMENT_ACCESS.manage,
        });
    }
  }
  const notes = defineClientPlugin({
    packageName: '@nocobase/department-test-notes',
    serviceProviders: [NotesProvider],
    locales: { 'en-US': async () => ({ default: { title: 'Notes' } }) },
    routes: [
      defineSystemSettingsRoutes([
        {
          parent: DEPARTMENT_MODULE_ROUTE,
          name: 'notes',
          path: '/department/notes',
          auth: 'required',
          authz: DEPARTMENT_PAGE,
          navigation: { title: 'title' },
          componentLoader: async () => ({ default: () => null }),
        },
      ]),
    ],
  });
  const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent);

  it('shows a registered page at its place, to those who pass its check', async () => {
    await renderDepartmentPage(MEMBERS, { plugins: [notes()] });
    await waitFor(() =>
      expect(tabs()).toEqual(['Departments & members', 'Notes', 'Job titles']),
    );
  });

  it('hides it from a reader, whose other tabs stay', async () => {
    await renderDepartmentPage(MEMBERS, {
      plugins: [notes()],
      actions: ['read'],
    });
    await screen.findByRole('treeitem', { name: 'Executive Office' });
    expect(tabs()).toEqual(['Departments & members', 'Job titles']);
  });
});

describe('workspace', () => {
  it('reads and writes the supplied source and leaves the application directory alone', async () => {
    const { directory, wrap } = archive();
    const { calls } = await renderDepartmentPage(OFFICE, { wrap });
    const name = await screen.findByDisplayValue('People Archive');
    const drawer = screen.getByRole('dialog');
    await userEvent.type(name, ' 2');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByRole('treeitem', { name: 'People Archive 2' }),
    ).toBeTruthy();
    expect(directory.department('d-exec').name).toBe('People Archive 2');
    expect(calls.filter((call) => call.path.startsWith('departments'))).toEqual(
      [],
    );
  });

  it('keeps the names of each source apart', async () => {
    const { wrap } = archive();
    const Name = () => useDepartmentNames(['d-exec'])['d-exec']?.name;
    await renderDepartmentPage(MEMBERS, {
      wrap: (pages) => (
        <>
          <p data-testid='current'>
            <Name />
          </p>
          {wrap(
            <p data-testid='archive'>
              <Name />
            </p>,
          )}
          {pages}
        </>
      ),
    });
    await waitFor(() => {
      expect(screen.getByTestId('current').textContent).toBe(
        'Executive Office',
      );
      expect(screen.getByTestId('archive').textContent).toBe('People Archive');
    });
  });

  it('sorts the lists in the supplied source', async () => {
    const { directory, wrap } = archive();
    const members = vi.spyOn(directory, 'members');
    const jobTitles = vi.spyOn(directory, 'jobTitlesList');
    const { history } = await renderDepartmentPage(
      `${MEMBERS}?orderBy=name+desc`,
      { wrap },
    );
    await waitFor(() =>
      expect(members.mock.lastCall?.[0].orderBy).toBe('name desc'),
    );
    await history.open(`${JOB_TITLES}?orderBy=activeCount+desc`);
    await waitFor(() =>
      expect(jobTitles.mock.lastCall?.[0].orderBy).toBe('activeCount desc'),
    );
  });

  it('reads the lists again in place for a new revision and leaves an open form alone', async () => {
    const { directory, workspace } = archive();
    let read!: (value: number) => void;
    function Host({ pages }: { readonly pages: ReactElement }) {
      const [revision, setRevision] = useState(1);
      read = setRevision;
      return (
        <DepartmentWorkspaceProvider value={{ ...workspace, revision }}>
          {pages}
        </DepartmentWorkspaceProvider>
      );
    }
    const wrap = (pages: ReactElement) => <Host pages={pages} />;
    const { rendered } = await renderDepartmentPage(OFFICE, { wrap });
    await userEvent.type(
      await screen.findByDisplayValue('People Archive'),
      ' 2',
    );
    directory.updateDepartment('d-exec', { name: 'Moved Archive' });
    act(() => read(2));
    expect(
      await screen.findByRole('treeitem', {
        name: 'Moved Archive',
        hidden: true,
      }),
    ).toBeTruthy();
    expect(screen.getByDisplayValue('People Archive 2')).toBeTruthy();
    rendered.unmount();

    // A job title leaving the page behind its dialog neither closes the dialog nor changes what it compares against.
    const page = directory.jobTitlesList({ page: 1, pageSize: 10 });
    const [title, ...others] = page.data;
    await renderDepartmentPage(`${JOB_TITLES}/${title!.id}`, { wrap });
    const input = await screen.findByDisplayValue(title!.name);
    await userEvent.type(input, ' 2');
    vi.spyOn(directory, 'jobTitlesList').mockReturnValue({
      ...page,
      data: others,
    });
    act(() => read(3));
    await waitFor(() =>
      expect(
        screen.queryByRole('link', { name: title!.name, hidden: true }),
      ).toBe(null),
    );
    expect(screen.getByDisplayValue(`${title!.name} 2`)).toBe(input);
  });

  it('opens the tree down to the department to point out, and points out a row once', async () => {
    const animate = vi.fn();
    Element.prototype.animate = animate;
    try {
      const { directory, workspace } = archive();
      const child = directory
        .tree()
        .departments.find((department) => department.parentId)!;
      const parent = directory.department(child.parentId!);
      let point!: (value: DepartmentHighlight) => void;
      function Host({ pages }: { readonly pages: ReactElement }) {
        const [highlight, setHighlight] = useState<DepartmentHighlight>();
        point = setHighlight;
        return (
          <DepartmentWorkspaceProvider value={{ ...workspace, highlight }}>
            {pages}
          </DepartmentWorkspaceProvider>
        );
      }
      await renderDepartmentPage(MEMBERS, {
        wrap: (pages) => <Host pages={pages} />,
      });
      await userEvent.click(
        await screen.findByRole('button', { name: `Collapse ${parent.name}` }),
      );
      const row = () =>
        document.querySelector(`[data-department-id="${child.id}"]`);
      expect(row()).toBeNull();
      act(() => point({ kind: 'department', id: child.id }));
      expect(row()).toBeTruthy();
      expect(animate.mock.contexts).toEqual([row()]);

      const [person] = directory.members({ page: 1, pageSize: 1 }).data;
      act(() => point({ kind: 'person', id: person!.user.id }));
      expect(animate.mock.contexts[1]).toBe(
        screen.getByText(person!.user.username).closest('tr'),
      );
      expect(animate).toHaveBeenCalledTimes(2);
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
    }
  });

  it('points out the people chosen after the one a host keeps naming', async () => {
    const animate = vi.fn();
    Element.prototype.animate = animate;
    try {
      const { directory, workspace } = archive();
      const [first, second] = directory
        .members({ page: 1, pageSize: 2 })
        .data.map((row) => row.user);
      const highlight: DepartmentHighlight = { kind: 'person', id: first!.id };
      let point!: (value: DepartmentHighlight) => void;
      function Host({ pages }: { readonly pages: ReactElement }) {
        const [named, setNamed] = useState(highlight);
        point = setNamed;
        return (
          <DepartmentWorkspaceProvider
            value={{ ...workspace, highlight: named }}
          >
            {pages}
          </DepartmentWorkspaceProvider>
        );
      }
      const address = (user: typeof first) =>
        `${MEMBERS}?${new URLSearchParams({ q: user!.username, person: user!.id })}`;
      const { history } = await renderDepartmentPage(address(first), {
        wrap: (pages) => <Host pages={pages} />,
      });
      const pointedOut = () =>
        animate.mock.contexts.map((row) =>
          (row as HTMLElement).getAttribute('data-row-id'),
        );
      // The host and the address name the same person: their row is pointed out once.
      await waitFor(() => expect(pointedOut()).toEqual([first!.id]));
      await history.open(address(second));
      await waitFor(() =>
        expect(pointedOut()).toEqual([first!.id, second!.id]),
      );
      await history.open(address(first));
      await waitFor(() =>
        expect(pointedOut()).toEqual([first!.id, second!.id, first!.id]),
      );
      // Naming the selected person again points them out again.
      act(() => point({ ...highlight }));
      expect(pointedOut()).toHaveLength(4);
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
    }
  });

  it('words the message after something was added', async () => {
    const addedMessage = vi.fn(() => 'Filed');
    const { wrap } = archive({
      editors: { open: () => undefined, addedMessage },
    });
    const { rendered } = await renderDepartmentPage(`${JOB_TITLES}/new`, {
      wrap,
    });
    await userEvent.type(
      await screen.findByRole('textbox', { name: /Job title$/ }),
      'Archivist',
    );
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: /^(Add|Save)/,
      }),
    );
    await waitFor(() => expect(titles(rendered)).toEqual(['Filed']));
    expect(addedMessage).toHaveBeenCalledExactlyOnceWith('jobTitle');
  });

  it('offers a manager nothing to change when read-only, while search still works', async () => {
    const { wrap } = archive({ readOnly: true });
    const { history } = await renderDepartmentPage(MEMBERS, { wrap });
    await screen.findByRole('treeitem', { name: 'People Archive' });
    const labels = (items: HTMLElement[]) =>
      items.map((item) => item.textContent);
    expect(labels(await rowActions('Avery Collins'))).toEqual(['View']);
    await userEvent.keyboard('{Escape}');
    for (const name of [/^Add/, /^Edit/])
      expect(screen.queryByRole('button', { name })).toBeNull();
    await userEvent.type(
      screen.getByLabelText('Search departments, names or usernames'),
      'archive',
    );
    expect(
      await screen.findByRole('button', { name: /People Archive/ }),
    ).toBeTruthy();
    // An address that opens a form leads to one that cannot be submitted.
    await history.open(`${MEMBERS}/add`);
    const drawer = await screen.findByRole('dialog', { name: 'Add members' });
    expect(within(drawer).queryByRole('button', { name: 'Add' })).toBeNull();
    await history.open(JOB_TITLES);
    expect(labels(await rowActions('Department Manager'))).toEqual(['View']);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: 'Add job title' })).toBeNull();
    await history.open(`${JOB_TITLES}/new`);
    const jobTitle = await screen.findByRole('dialog', {
      name: 'Add job title',
    });
    expect(within(jobTitle).queryByRole('button', { name: 'Save' })).toBeNull();
  });

  it.each(['primary', 'outline'] as const)(
    'draws the button adding a department as %s beside an outline Add members',
    async (createButton) => {
      const { wrap } = archive({ createButton });
      await renderDepartmentPage(MEMBERS, { wrap });
      const [add] = await screen.findAllByRole('button', {
        name: 'Add department',
      });
      const isPrimary = (button: HTMLElement) =>
        button.classList.contains('bg-primary');
      expect(isPrimary(add!)).toBe(createButton === 'primary');
      expect(
        isPrimary(screen.getByRole('button', { name: 'Add members' })),
      ).toBe(false);
    },
  );

  it.each(['primary', 'outline'] as const)(
    'keeps Add members primary beside a button adding a department that is %s',
    async (createButton) => {
      const { wrap } = archive({ createButton, addMembersButton: 'primary' });
      await renderDepartmentPage(MEMBERS, { wrap });
      const [add] = await screen.findAllByRole('button', {
        name: 'Add department',
      });
      const isPrimary = (button: HTMLElement) =>
        button.classList.contains('bg-primary');
      expect(isPrimary(add!)).toBe(createButton === 'primary');
      expect(
        isPrimary(screen.getByRole('button', { name: 'Add members' })),
      ).toBe(true);
    },
  );

  it('offers adding in the content where the host shows no module header', async () => {
    const { directory, wrap } = archive({ createButton: 'outline' });
    const options = { wrap, frameless: true };
    const add = async (name: string) => {
      // The only one on the page, in the style the host asked for.
      const button = await screen.findByRole('button', { name });
      expect(button.classList.contains('bg-primary')).toBe(false);
      await userEvent.click(button);
      expect(await screen.findByRole('dialog', { name })).toBeTruthy();
    };
    const list = await renderDepartmentPage(JOB_TITLES, options);
    await screen.findByRole('table');
    await add('Add job title');
    list.rendered.unmount();

    vi.spyOn(directory, 'jobTitlesList').mockReturnValue({
      data: [],
      meta: {
        page: 1,
        pageSize: 10,
        total: 0,
        counts: { all: 0, enabled: 0, disabled: 0 },
      },
    } as never);
    const none = await renderDepartmentPage(JOB_TITLES, options);
    await screen.findByText('No job titles yet');
    await add('Add job title');
    none.rendered.unmount();

    vi.spyOn(directory, 'tree').mockReturnValue({
      ...directory.tree(),
      departments: [],
    });
    await renderDepartmentPage(MEMBERS, options);
    await screen.findByText('No departments yet');
    await add('Add department');
  });

  it('lets a session keep the editor open and then save with its own message', async () => {
    const { directory, wrap, opened, submitted } = takenOver([
      { status: 'open' },
      { status: 'saved', message: 'Noted' },
    ]);
    const { rendered } = await renderDepartmentPage(OFFICE, { wrap });
    const name = await screen.findByDisplayValue('People Archive');
    const drawer = screen.getByRole('dialog');
    expect(
      within(drawer).getByText('Saved to the notebook first'),
    ).toBeTruthy();
    expect(opened).toEqual([
      {
        kind: 'department',
        id: 'd-exec',
        mode: 'edit',
        data: directory.department('d-exec'),
      },
    ]);
    // Saving without a change reaches the session too, and what was typed later survives an unfinished save.
    const save = within(drawer).getByRole('button', { name: 'Save' });
    await userEvent.click(save);
    await waitFor(() => expect(submitted).toEqual([{}]));
    await userEvent.type(name, ' 2');
    await waitFor(() => expect(save).toHaveProperty('disabled', false));
    expect(titles(rendered)).toEqual([]);
    await userEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(submitted[1]).toEqual({ name: 'People Archive 2' });
    expect(titles(rendered)).toEqual(['Noted']);
    expect(directory.department('d-exec').name).toBe('People Archive');
  });

  it('hands a member and a department being deleted to a session', async () => {
    const { directory, wrap, opened, submitted } = takenOver(
      [{ status: 'saved' }, { status: 'saved', message: 'Noted' }],
      {
        removal: {
          description: 'Goes to the notebook',
          confirmation: 'Strike it out?',
        },
      },
    );
    const [person] = directory.members({
      departmentId: 'd-ops-hr',
      page: 1,
      pageSize: 10,
    }).data;
    const { rendered, history } = await renderDepartmentPage(
      `${MEMBERS}/users/${person!.user.id}`,
      { wrap },
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => expect(titles(rendered)).toEqual(['Saved']));

    await history.open(`${MEMBERS}/departments/d-ops-hr/remove`);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Set for all' }),
    );
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'Remove from this department only',
      }),
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      'Goes to the notebook',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const question = await screen.findByRole('alertdialog');
    expect(question).toHaveAccessibleDescription('Strike it out?');
    await userEvent.click(
      within(question).getByRole('button', { name: 'Delete' }),
    );
    await waitFor(() => expect(titles(rendered)).toEqual(['Saved', 'Noted']));
    expect(opened.map(({ kind, mode }) => [kind, mode])).toEqual([
      ['person', 'edit'],
      ['department', 'remove'],
    ]);
    expect(submitted).toMatchObject([
      {
        assignments: person!.assignments.map(({ isPrimary }) => ({
          isPrimary,
        })),
      },
      { members: { default: 'leave' } },
    ]);
    expect(directory.department('d-ops-hr').name).toBe('Human Resources');
  });

  it('asks again before deleting a job title its session has not deleted yet, and saves disabling it', async () => {
    const { directory, wrap, opened, submitted } = takenOver([
      { status: 'open' },
      { status: 'saved', message: 'Noted' },
      { status: 'saved', message: 'Disabled there' },
    ]);
    directory.createJobTitle('Robot Wrangler');
    const { rendered } = await renderDepartmentPage(
      `${JOB_TITLES}?pageSize=50`,
      { wrap },
    );
    await chooseRowAction('Robot Wrangler', 'Delete');
    for (const count of [1, 2]) {
      const question = await screen.findByRole('alertdialog');
      expect(
        within(question).getByText('Saved to the notebook first'),
      ).toBeTruthy();
      await userEvent.click(
        within(question).getByRole('button', { name: 'Delete' }),
      );
      await waitFor(() => expect(submitted).toHaveLength(count));
    }
    await waitFor(() => expect(titles(rendered)).toEqual(['Noted']));

    await chooseRowAction('Robot Wrangler', 'Disable');
    await waitFor(() =>
      expect(titles(rendered)).toEqual(['Noted', 'Disabled there']),
    );
    expect(submitted.at(-1)).toEqual({ enabled: false });
    expect(opened.map(({ kind, mode }) => [kind, mode])).toEqual([
      ['jobTitle', 'remove'],
      ['jobTitle', 'edit'],
    ]);
  });
});

describe('member editor sections', () => {
  /** Two sections with a value each; Line asks its own question elsewhere and then opens the job titles. */
  class SectionsProvider extends ServiceProvider<{
    container: ServiceContainer;
  }> {
    public readonly name: string = '@nocobase/department-test-sections';
    public override boot(): void {
      const { memberEditorSections } = this.app.container.resolve(
        departmentClientExtensionsToken,
      );
      memberEditorSections.add({
        key: 'line',
        order: 1,
        Section: ({ onChange, allowLeave }) => {
          const navigate = useNavigate();
          return (
            <>
              <button type='button' onClick={() => onChange('new')}>
                Change line
              </button>
              <button
                type='button'
                onClick={() => {
                  allowLeave?.();
                  void navigate(JOB_TITLES);
                }}
              >
                Leave from line
              </button>
            </>
          );
        },
      });
      memberEditorSections.add({
        key: 'badge',
        order: 2,
        Section: ({ onChange }) => (
          <button type='button' onClick={() => onChange('new')}>
            Change badge
          </button>
        ),
      });
    }
  }
  const sections = defineClientPlugin({
    packageName: '@nocobase/department-test-sections',
    serviceProviders: [SectionsProvider],
  });
  const click = async (name: string) =>
    userEvent.click(await screen.findByRole('button', { name }));

  it('lets a section that settled the changes leave without a second question', async () => {
    const { history } = await renderDepartmentPage(`${MEMBERS}/users/u-06`, {
      plugins: [sections()],
    });
    await click('Remove Operations');
    await click('Change line');
    await click('Cancel');
    await answerDiscard('Cancel');
    await click('Leave from line');
    await waitFor(() => expect(history.path()).toBe(JOB_TITLES));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('still asks when another section has changes', async () => {
    const { history } = await renderDepartmentPage(`${MEMBERS}/users/u-06`, {
      plugins: [sections()],
    });
    await click('Change line');
    await click('Change badge');
    await click('Leave from line');
    await answerDiscard('Cancel');
    expect(history.path()).toBe(`${MEMBERS}/users/u-06`);
    await click('Leave from line');
    await answerDiscard('Discard');
    await waitFor(() => expect(history.path()).toBe(JOB_TITLES));
  });
});

describe('overlay scope', () => {
  /** The pages in a region with a notes field beside it; `narrow` turns the region off. */
  function Split({ pages }: { readonly pages: ReactElement }) {
    const [enabled, setEnabled] = useState(true);
    return (
      <div>
        <OverlayScopeProvider enabled={enabled}>{pages}</OverlayScopeProvider>
        <input aria-label='Notes' />
        <button type='button' onClick={() => setEnabled(false)}>
          Narrow
        </button>
      </div>
    );
  }
  const split: RenderOptions = { wrap: (pages) => <Split pages={pages} /> };
  const region = () =>
    document.querySelector<HTMLElement>('[data-slot="overlay-scope"]')!;
  const content = () => region().firstElementChild!;

  it('keeps a panel to the region, usable beside what is outside it', async () => {
    await renderDepartmentPage(MEMBERS, split);
    await chooseRowAction('Avery Collins', 'Edit');
    const menu = screen.getByRole('button', {
      name: 'More actions for Avery Collins',
    });
    const save = await screen.findByRole('button', { name: 'Save' });
    const drawer = save.closest('[role="dialog"]')!;
    expect(region().contains(drawer)).toBe(true);
    expect(content().hasAttribute('inert')).toBe(true);

    // Working beside the region, Escape included, leaves the panel open.
    await userEvent.type(screen.getByLabelText('Notes'), 'later{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Narrow' }));
    expect(drawer.isConnected).toBe(true);

    within(drawer as HTMLElement)
      .getByRole('button', { name: 'Cancel' })
      .focus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(content().hasAttribute('inert')).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(menu));

    // Off now, the next panel covers the page again.
    await chooseRowAction('Avery Collins', 'Edit');
    await screen.findByRole('button', { name: 'Save' });
    expect(region().contains(screen.getByRole('dialog'))).toBe(false);
  });

  it('opens by address inside the region and asks once before its backdrop discards changes', async () => {
    await renderDepartmentPage(OFFICE, split);
    const name = await screen.findByDisplayValue('Executive Office');
    expect(region().contains(name)).toBe(true);
    await userEvent.type(name, ' 2');
    const backdrop = region().querySelector('[data-slot="dialog-overlay"]')!;
    fireEvent.click(backdrop);
    await answerDiscard('Cancel');
    expect(screen.getByDisplayValue('Executive Office 2')).toBeTruthy();
    fireEvent.click(backdrop);
    await answerDiscard('Discard');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
