import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import OrganizationMembersPage from '../../client/pages/members.js';
import {
  FakeOrganization,
  IDS,
  renderOrganizationPage,
} from '../helpers/client.js';

const PATH = '/settings/organization/members';

function render(options: Parameters<typeof renderOrganizationPage>[2] = {}) {
  return renderOrganizationPage(PATH, <OrganizationMembersPage />, options);
}

// The table is looked up on every attempt: a reload can replace it with a placeholder and render a new one.
async function row(name: string) {
  return waitFor(() =>
    within(screen.getByRole('table')).getByText(name).closest('tr')!,
  );
}

function tabs() {
  return within(screen.getByRole('group', { name: 'Show' }))
    .getAllByRole('button')
    .map((button) => button.textContent);
}

/** An answer held back until the test lets it through, so a read can be made slow, fail or arrive late. */
function held() {
  let release!: (answer?: unknown) => void;
  const answer = new Promise<unknown>((resolve) => {
    release = resolve;
  });
  return { answer, release };
}

/** Whether a control is disabled, as a native element or an ARIA one such as the checkbox. */
const disabled = (element: Element) =>
  element.hasAttribute('disabled') ||
  element.getAttribute('aria-disabled') === 'true';

/** What the department fields show for each department of the fake organization: its path from the root. */
const PATHS = {
  sales: 'Acme / Sales',
  east: 'Acme / Sales / East',
  support: 'Acme / Support',
} as const;

/** Opens a department field and picks the department with this path. */
async function chooseDepartment(field: HTMLElement, path: string) {
  await userEvent.click(field);
  await userEvent.click(await screen.findByRole('option', { name: path }));
}

const editAda = () =>
  screen.getByRole('button', { name: 'Change departments of Ada' });

async function pickPerson(name: string, query: string) {
  await userEvent.type(
    screen.getByLabelText('Search departments, names or usernames'),
    query,
  );
  const people = await screen.findByRole('region', { name: 'People' });
  await userEvent.click(
    within(people).getByRole('button', {
      name: new RegExp(`^${name}\\s*${query}`),
    }),
  );
  await screen.findByText(`${name} across the organization`);
}

/** Moves the checked people's primary department to Support, ending the previous one. */
async function moveCheckedToSupport() {
  await userEvent.click(
    screen.getByRole('button', { name: 'Change departments in bulk' }),
  );
  const dialog = await screen.findByRole('dialog');
  await userEvent.selectOptions(
    within(dialog).getByLabelText('New primary department'),
    IDS.support,
  );
  await within(dialog).findByText('moved u1');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

const REFRESHING =
  'Refreshing the list after saving. Checking and changing departments resume once it loads.';

/** Sales' department manager in the fake organization. */
const salesManager = (fake: FakeOrganization) =>
  fake.memberships.find((m) => m.departmentId === IDS.sales && m.isHead)
    ?.userId;

/** Makes Ben, already in Sales, its department manager in place of Ada. */
async function makeBenSalesManager() {
  await userEvent.click(
    within(await row('Ben')).getByRole('button', {
      name: 'Change departments of Ben',
    }),
  );
  const editor = await screen.findByRole('dialog');
  await userEvent.click(
    within(editor).getAllByRole('checkbox', { name: 'Department manager' })[0]!,
  );
  await within(editor).findByText(`change ${IDS.sales}`);
  await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

/** Opens Ada's departments, checks Sales is no longer marked as hers to manage, adds East and saves. */
async function addEastToAda() {
  await userEvent.click(editAda());
  const editor = await screen.findByRole('dialog');
  expect(
    within(editor)
      .getAllByRole('checkbox', { name: 'Department manager' })
      .map((box) => box.getAttribute('aria-checked')),
  ).toEqual(['false']);
  await userEvent.click(
    within(editor).getByRole('button', { name: 'Add department' }),
  );
  await chooseDepartment(
    within(editor).getByLabelText('Department 2'),
    PATHS.east,
  );
  await within(editor).findByText(`join ${IDS.east}`);
  await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('Members page', () => {
  it('opens on all people, people without a department included, with both tabs counted', async () => {
    const { fake } = render();
    // Dee has no department and shows without searching.
    expect(within(await row('Dee')).getByText('No department')).toBeTruthy();
    const ada = await row('Ada');
    // The primary department carries the department manager mark; Ben's other department sits in its own column.
    expect(within(ada).getByText('Manager')).toBeTruthy();
    const ben = await row('Ben');
    expect(
      within(ben)
        .getAllByText(/Sales|East/)
        .map((n) => n.textContent),
    ).toEqual(['Sales', 'East']);
    await waitFor(() => expect(tabs()).toEqual(['All4', 'No department2']));
    expect(
      screen.getByRole('button', { name: /^All people\s*4$/ }),
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: /^No department/ }),
    );
    await waitFor(() =>
      expect(within(screen.getByRole('table')).queryByText('Ada')).toBeNull(),
    );
    await row('Dee');
    expect(
      fake.calls.some(
        (call) =>
          call.path === 'organization/members' &&
          call.query?.unassigned === 'true',
      ),
    ).toBe(true);
    expect(screen.queryByText(/position/i)).toBeNull();
  });

  it('keeps ?department=<id>, counts both scopes and remembers the scope across departments', async () => {
    const { fake } = render({ query: `?department=${IDS.sales}` });
    await row('Ada');
    await waitFor(() =>
      expect(tabs()).toEqual([
        'Include sub-departments2',
        'This department only2',
      ]),
    );
    await userEvent.click(
      screen.getByRole('button', { name: /^This department only/ }),
    );
    await waitFor(() =>
      expect(
        fake.calls.some(
          (call) =>
            call.path.endsWith(`${IDS.sales}/members`) &&
            call.query?.includeDescendants === 'false',
        ),
      ).toBe(true),
    );
    // A department without sub-departments only offers its own members.
    await userEvent.click(screen.getByRole('button', { name: /^Support/ }));
    await waitFor(() => expect(tabs()).toEqual(['This department only0']));
    // The link waits for the tree instead of first listing everyone, and its first department list brings the number
    // of all people along, so nothing lists everyone.
    const lists = fake.calls.filter(
      (call) => call.method === 'GET' && call.path.endsWith('members'),
    );
    expect(lists.some((call) => call.path === 'organization/members')).toBe(
      false,
    );
    expect(lists.map((call) => call.query?.includePeopleTotal)).toEqual([
      'true',
      ...lists.slice(1).map(() => undefined),
    ]);
    expect(
      screen.getByRole('button', { name: /^All people\s*4$/ }),
    ).toBeTruthy();
  });

  it('counts all people once when moving from all people to a department', async () => {
    const { fake } = render();
    await row('Dee');
    await userEvent.click(screen.getByRole('button', { name: /^Sales/ }));
    await waitFor(() =>
      expect(tabs()).toEqual([
        'Include sub-departments2',
        'This department only2',
      ]),
    );
    expect(
      fake.calls.filter(
        (call) =>
          call.path === 'organization/members' && call.query?.pageSize === '1',
      ),
    ).toEqual([]);
    expect(
      screen.getByRole('button', { name: /^All people\s*4$/ }),
    ).toBeTruthy();
  });

  it('gives a person without a department two departments, one primary, after a preview', async () => {
    const { fake, rendered } = render();
    const dee = await row('Dee');
    await userEvent.click(
      within(dee).getByRole('button', { name: 'Change departments of Dee' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Dee’s departments')).toBeTruthy();
    await chooseDepartment(
      within(dialog).getByLabelText('Department 1'),
      PATHS.support,
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add department' }),
    );
    // A row without a department explains why nothing can be saved yet.
    expect(
      within(dialog).getByText('A row has no department yet.'),
    ).toBeTruthy();
    const second = within(dialog).getByLabelText('Department 2');
    // Typing keeps the departments whose own name matches, so Sales comes without East below it.
    await userEvent.type(second, 'sales');
    expect(
      screen
        .getAllByRole('option')
        .map((option) => option.getAttribute('aria-label')),
    ).toEqual([PATHS.sales]);
    await userEvent.clear(second);
    await userEvent.type(second, 'nowhere');
    expect(await screen.findByText('No matching departments')).toBeTruthy();
    // The department already chosen in another row cannot be chosen again.
    await userEvent.clear(second);
    await userEvent.type(second, 'sup');
    expect(
      screen
        .getByRole('option', { name: PATHS.support })
        .getAttribute('aria-disabled'),
    ).toBe('true');
    await userEvent.clear(second);
    await chooseDepartment(second, PATHS.east);
    await userEvent.click(within(dialog).getAllByRole('radio')[1]!);
    await within(dialog).findByText(`join ${IDS.east}`);
    expect(
      fake.calls.filter((call) => call.method === 'PUT').at(-1)?.json,
    ).toMatchObject({ dryRun: true });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      fake.calls.filter((call) => call.method === 'PUT').at(-1)?.json,
    ).toEqual({
      rows: [
        { departmentId: IDS.support, isMain: false, isHead: false },
        { departmentId: IDS.east, isMain: true, isHead: false },
      ],
    });
    expect((await rendered).toasts().map((toast) => toast.title)).toContain(
      'Saved Dee’s departments',
    );
  });

  it('restores the selected path on blur after clearing the input with the list closed', async () => {
    render();
    await userEvent.click(
      within(await row('Ada')).getByRole('button', {
        name: 'Change departments of Ada',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    const field = within(dialog).getByRole<HTMLInputElement>('combobox', {
      name: 'Department 1',
    });
    field.focus();
    await userEvent.keyboard('{Control>}a{/Control}{Backspace}');
    expect(field.value).toBe('');
    expect(field.getAttribute('aria-expanded')).toBe('false');
    await userEvent.tab();
    expect(field.value).toBe(PATHS.sales);
    expect(within(dialog).getByText('Nothing has changed yet.')).toBeTruthy();
  });

  it('names the account apart from the rules and keeps the last preview on screen while the next one loads', async () => {
    // Previews are answered at once until the test starts holding them back.
    const hold = held();
    let holding = false;
    const { fake } = render({
      answer: (call) =>
        call.method === 'PUT' && holding
          ? hold.answer.then(() => fake.answer(call))
          : undefined,
    });
    await userEvent.click(
      within(await row('Ben')).getByRole('button', {
        name: 'Change departments of Ben',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Account: ben')).toBeTruthy();
    expect(
      within(dialog).getByText(/Choose one primary department/),
    ).toBeTruthy();
    await within(dialog).findByText('Nothing has changed yet.');
    holding = true;
    await userEvent.click(
      within(dialog).getAllByRole('checkbox', {
        name: 'Department manager',
      })[0]!,
    );
    // Until the new preview answers, the previous one stays where it was and nothing can be saved.
    expect(within(dialog).getByText('Nothing has changed yet.')).toBeTruthy();
    expect(
      within(dialog)
        .getByRole('button', { name: 'Save' })
        .hasAttribute('disabled'),
    ).toBe(true);
    hold.release();
    await within(dialog).findByText(`change ${IDS.sales}`);
    expect(within(dialog).queryByText('Nothing has changed yet.')).toBeNull();
  });

  it('cannot save without a primary department or without any change', async () => {
    render();
    const ben = await row('Ben');
    await userEvent.click(
      within(ben).getByRole('button', { name: 'Change departments of Ben' }),
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Nothing has changed yet.');
    const save = within(dialog).getByRole('button', { name: 'Save' });
    expect(save.hasAttribute('disabled')).toBe(true);
    // Removing the primary row leaves the remaining one primary, as a lone row always is.
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Remove department 1' }),
    );
    expect(within(dialog).getByRole<HTMLInputElement>('radio').checked).toBe(
      true,
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add department' }),
    );
    await chooseDepartment(
      within(dialog).getByLabelText('Department 2'),
      PATHS.support,
    );
    await within(dialog).findByText(`join ${IDS.support}`);
    expect(save.hasAttribute('disabled')).toBe(false);
  });

  it('moves the checked people’s primary department, keeping the previous one when asked', async () => {
    const { fake } = render();
    await row('Ada');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Dee' }));
    expect(screen.getByText('2 selected')).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: 'Change departments in bulk' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog)
        .getByRole('button', { name: 'Save' })
        .hasAttribute('disabled'),
    ).toBe(true);
    await userEvent.selectOptions(
      within(dialog).getByLabelText('New primary department'),
      IDS.support,
    );
    await userEvent.click(
      within(dialog).getByRole('radio', { name: 'Keep as another department' }),
    );
    await within(dialog).findByText('moved u4');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      fake.calls.filter((call) => call.path.endsWith('/transfer')).at(-1)?.json,
    ).toEqual({
      userIds: ['u1', 'u4'],
      departmentId: IDS.support,
      previousMain: 'keep',
    });
    // The selection clears once saved.
    await waitFor(() => expect(screen.queryByText(/selected$/)).toBeNull());
  });

  it('keeps the selection across pages and clears it when the tab changes', async () => {
    const fake = new FakeOrganization();
    for (let index = 5; index <= 24; index++)
      fake.people.push({
        id: `u${index}`,
        nickname: `Person ${String(index).padStart(2, '0')}`,
        username: `person${index}`,
      });
    render({ fake });
    await row('Ada');
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Select everyone on this page' }),
    );
    expect(screen.getByText('20 selected')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await row('Person 24');
    expect(screen.getByText('20 selected')).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: /^No department/ }),
    );
    await waitFor(() => expect(screen.queryByText(/selected$/)).toBeNull());
  });

  it('lists everyone to add without searching, marking people already there, without read access to users', async () => {
    const { fake, rendered } = render({ query: `?department=${IDS.sales}` });
    await row('Ada');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add members' }),
    );
    const dialog = await screen.findByRole('dialog');
    const ben = await within(dialog).findByRole('checkbox', { name: /^Ben/ });
    expect(ben.getAttribute('aria-disabled')).toBe('true');
    expect(
      within(dialog).getAllByText('Already in this department'),
    ).toHaveLength(2);
    await userEvent.click(
      within(dialog).getByRole('checkbox', { name: /^Cy/ }),
    );
    await userEvent.click(
      within(dialog).getByRole('checkbox', { name: /^Dee/ }),
    );
    expect(
      within(dialog).getByText('Dee: joins as primary department'),
    ).toBeTruthy();
    await userEvent.type(
      within(dialog).getByLabelText('Search by name, username or email'),
      'dee{Enter}',
    );
    expect(screen.getByRole('dialog')).toBeTruthy();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add (2)' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      fake.calls.find(
        (call) => call.method === 'POST' && call.path.endsWith('/members'),
      )?.json,
    ).toEqual({ userIds: ['u3', 'u4'] });
    expect((await rendered).toasts().map((toast) => toast.title)).toContain(
      'Added 2 to Sales',
    );
    expect(fake.calls.some((call) => call.path.startsWith('users/'))).toBe(
      false,
    );
    // Closing the dialog from the keyboard returns focus to the button that opened it.
    const add = screen.getByRole('button', { name: 'Add members' });
    await userEvent.click(add);
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(add));
  });

  it('searches people on the right and shows a picked person alone', async () => {
    const fake = new FakeOrganization();
    fake.people.push(
      { id: 'u5', nickname: 'Ann', username: 'ann' },
      { id: 'u6', nickname: 'Anna', username: 'anna' },
    );
    fake.memberships.push(
      { userId: 'u5', departmentId: IDS.east, isHead: false, isMain: true },
      { userId: 'u6', departmentId: IDS.sales, isHead: false, isMain: true },
    );
    render({ fake });
    await row('Ada');
    await userEvent.type(
      screen.getByLabelText('Search departments, names or usernames'),
      'ann',
    );
    await screen.findByText('Search “ann”');
    await row('Anna');
    expect(screen.queryByRole('group', { name: 'Show' })).toBeNull();
    const people = await screen.findByRole('region', { name: 'People' });
    await userEvent.click(
      within(people).getByRole('button', { name: /^Ann\s*ann\s*East/ }),
    );
    await screen.findByText('Ann across the organization');
    const table = screen.getByRole('table');
    await waitFor(() => expect(within(table).getByText('Ann')).toBeTruthy());
    expect(within(table).queryByText('Anna')).toBeNull();
    // The picked person can still have their departments changed.
    expect(
      within(table).getByRole('button', { name: 'Change departments of Ann' }),
    ).toBeTruthy();
    // A new search replaces the picked person with its results.
    await userEvent.type(
      screen.getByLabelText('Search departments, names or usernames'),
      'anna',
    );
    await screen.findByText('Search “anna”');
    await waitFor(() =>
      expect(within(screen.getByRole('table')).queryByText('Ann')).toBeNull(),
    );
    await row('Anna');
    await userEvent.clear(
      screen.getByLabelText('Search departments, names or usernames'),
    );
    await row('Ada');
  });

  it('shows a picked person’s departments as saved by a bulk change, and clears back to the list', async () => {
    const { fake } = render();
    await row('Ada');
    await userEvent.type(
      screen.getByLabelText('Search departments, names or usernames'),
      'ada',
    );
    const people = await screen.findByRole('region', { name: 'People' });
    await userEvent.click(
      within(people).getByRole('button', { name: /^Ada\s*ada/ }),
    );
    await screen.findByText('Ada across the organization');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Change departments in bulk' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.selectOptions(
      within(dialog).getByLabelText('New primary department'),
      IDS.support,
    );
    await within(dialog).findByText('moved u1');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const ada = await row('Ada');
    await waitFor(() => expect(within(ada).getByText('Support')).toBeTruthy());
    expect(within(ada).queryByText('Sales')).toBeNull();
    expect(within(ada).queryByText('Manager')).toBeNull();
    // Changing her departments again starts from what was saved.
    await userEvent.click(
      within(ada).getByRole('button', { name: 'Change departments of Ada' }),
    );
    const editor = await screen.findByRole('dialog');
    expect(
      (within(editor).getByLabelText('Department 1') as HTMLInputElement).value,
    ).toBe(PATHS.support);
    expect(within(editor).queryByLabelText('Department 2')).toBeNull();
    await userEvent.keyboard('{Escape}');
    expect(
      fake.calls.some(
        (call) =>
          call.method === 'GET' &&
          call.path === 'organization/users/u1/departments',
      ),
    ).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await row('Dee');
  });

  it('keeps a picked person from being edited until a bulk change is read back, so the old departments never return', async () => {
    let hold: ReturnType<typeof held> | undefined = held();
    const { fake } = render({
      answer: (call) => {
        if (call.path !== 'organization/users/u1/departments' || !hold)
          return undefined;
        const { answer } = hold;
        return answer.then(() => fake.answer(call));
      },
    });
    await row('Ada');
    await pickPerson('Ada', 'ada');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await moveCheckedToSupport();
    // Straight after saving, the row still shows Sales and cannot be opened.
    expect(editAda().hasAttribute('disabled')).toBe(true);
    const first = hold;
    hold = undefined;
    first.release();
    await waitFor(() => expect(editAda().hasAttribute('disabled')).toBe(false));
    const ada = await row('Ada');
    expect(within(ada).getByText('Support')).toBeTruthy();
    expect(within(ada).queryByText('Sales')).toBeNull();
    // Reopened at once, the editor starts from Support; saving it with another department keeps Support primary.
    await userEvent.click(editAda());
    const editor = await screen.findByRole('dialog');
    expect(
      (within(editor).getByLabelText('Department 1') as HTMLInputElement).value,
    ).toBe(PATHS.support);
    await userEvent.click(
      within(editor).getByRole('button', { name: 'Add department' }),
    );
    await chooseDepartment(
      within(editor).getByLabelText('Department 2'),
      PATHS.east,
    );
    await within(editor).findByText(`join ${IDS.east}`);
    await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      fake.memberships.filter((m) => m.userId === 'u1' && m.isMain),
    ).toEqual([
      { userId: 'u1', departmentId: IDS.support, isHead: false, isMain: true },
    ]);
  });

  it('offers a retry when a picked person’s departments cannot be read back, and drops a late answer for someone else', async () => {
    let fail = true;
    const late = held();
    const { fake } = render({
      answer: (call) => {
        if (call.path !== 'organization/users/u1/departments') return undefined;
        if (fail) {
          fail = false;
          return new Response('{"error":{"message":"down"}}', { status: 500 });
        }
        return late.answer.then(() => fake.answer(call));
      },
    });
    await row('Ada');
    await pickPerson('Ada', 'ada');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await moveCheckedToSupport();
    await screen.findByText(
      'The saved departments could not be loaded again. Retry before changing them.',
    );
    expect(editAda().hasAttribute('disabled')).toBe(true);
    // Nor can the out-of-date row be checked, alone or with the page, to be moved again in bulk.
    const pick = screen.getByRole('checkbox', { name: 'Select Ada' });
    expect(disabled(pick)).toBe(true);
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Select everyone on this page' }),
    );
    await userEvent.click(pick);
    expect(
      screen.queryByRole('button', { name: 'Change departments in bulk' }),
    ).toBeNull();
    // The retry is held back; meanwhile Ben is picked, and stays editable with his own departments.
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      screen.queryByText(
        'The saved departments could not be loaded again. Retry before changing them.',
      ),
    ).toBeNull();
    await pickPerson('Ben', 'ben');
    const ben = await row('Ben');
    late.release();
    // The held retry is answered only after Ben was picked; the failed read never reached the fake.
    await waitFor(() =>
      expect(
        fake.calls.filter(
          (call) => call.path === 'organization/users/u1/departments',
        ),
      ).toHaveLength(1),
    );
    expect(
      within(ben)
        .getByRole('button', { name: 'Change departments of Ben' })
        .hasAttribute('disabled'),
    ).toBe(false);
    expect(
      within(await row('Ben'))
        .getAllByText(/Sales|East|Support/)
        .map((n) => n.textContent),
    ).toEqual(['Sales', 'East']);
    // Picked again, Ada is read by ID once more rather than shown from a search answered before the change.
    await pickPerson('Ada', 'ada');
    await waitFor(() => expect(editAda().hasAttribute('disabled')).toBe(false));
    expect(within(await row('Ada')).getByText('Support')).toBeTruthy();
  });

  it('keeps moved rows of a list from being edited until the list is read again, retrying a failed read', async () => {
    let after = 0;
    let saved = false;
    const { fake } = render({
      answer: (call) => {
        if (call.path.endsWith('/transfer') && !call.json) return undefined;
        if (call.path.endsWith('/transfer'))
          saved = !(call.json as { dryRun?: boolean }).dryRun;
        if (saved && call.path === 'organization/members' && ++after === 1)
          return new Response('{"error":{"message":"down"}}', { status: 500 });
        return undefined;
      },
    });
    await row('Ada');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await moveCheckedToSupport();
    // The list that failed to load again shows its error instead of the rows replaced by the change.
    await screen.findByText('Something went wrong. Try again.');
    expect(screen.queryByRole('table')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(editAda().hasAttribute('disabled')).toBe(false));
    expect(within(await row('Ada')).getByText('Support')).toBeTruthy();
    expect(fake.memberships.some((m) => m.userId === 'u1' && m.isMain)).toBe(
      true,
    );
  });

  it('pauses the whole table after a save until the list is read again, keeping the other checked people', async () => {
    let hold: ReturnType<typeof held> | undefined;
    const { fake } = render({
      answer: (call) => {
        if (
          call.method === 'PUT' &&
          !(call.json as { dryRun?: boolean }).dryRun
        )
          hold = held();
        if (hold && call.path === 'organization/members') {
          const { answer } = hold;
          return answer.then(() => fake.answer(call));
        }
        return undefined;
      },
    });
    await row('Ada');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ben' }));
    // Ada's departments are saved while she is checked; the list read after the save is held back.
    await userEvent.click(editAda());
    const editor = await screen.findByRole('dialog');
    await userEvent.click(
      within(editor).getByRole('button', { name: 'Add department' }),
    );
    await chooseDepartment(
      within(editor).getByLabelText('Department 2'),
      PATHS.east,
    );
    await within(editor).findByText(`join ${IDS.east}`);
    await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // The whole table pauses and says so: no row can be checked or opened, and nothing can be moved in bulk.
    await screen.findByText(REFRESHING);
    for (const name of ['Ada', 'Ben', 'Cy', 'Dee']) {
      expect(
        disabled(screen.getByRole('checkbox', { name: `Select ${name}` })),
      ).toBe(true);
      expect(
        screen
          .getByRole('button', { name: `Change departments of ${name}` })
          .hasAttribute('disabled'),
      ).toBe(true);
    }
    expect(
      disabled(
        screen.getByRole('checkbox', { name: 'Select everyone on this page' }),
      ),
    ).toBe(true);
    expect(
      screen
        .getByRole('button', { name: 'Change departments in bulk' })
        .hasAttribute('disabled'),
    ).toBe(true);
    // Ada, whom the save changed, is unchecked; Ben stays checked.
    expect(
      screen
        .getByRole('checkbox', { name: 'Select Ada' })
        .getAttribute('aria-checked'),
    ).toBe('false');
    expect(
      screen
        .getByRole('checkbox', { name: 'Select Ben' })
        .getAttribute('aria-checked'),
    ).toBe('true');
    expect(screen.getByText('1 selected')).toBeTruthy();
    // Once the list answers, everything resumes with Ben still checked; the bulk change sends what is checked.
    hold!.release();
    await waitFor(() => expect(screen.queryByText(REFRESHING)).toBeNull());
    expect(editAda().hasAttribute('disabled')).toBe(false);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Cy' }));
    expect(screen.getByText('2 selected')).toBeTruthy();
    await userEvent.click(
      screen.getByRole('button', { name: 'Change departments in bulk' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.selectOptions(
      within(dialog).getByLabelText('New primary department'),
      IDS.support,
    );
    await within(dialog).findByText('moved u2');
    expect(
      fake.calls.filter((call) => call.path.endsWith('/transfer')).at(-1)?.json,
    ).toMatchObject({ userIds: ['u2', 'u3'] });
  });

  it('pauses after each of two saves, retries a failed read and resumes with the same checked people in the bulk change', async () => {
    let hold: ReturnType<typeof held> | undefined;
    let fail = false;
    const { fake } = render({
      answer: (call) => {
        if (
          (call.method === 'PUT' ||
            (call.method === 'POST' && call.path.endsWith('/transfer'))) &&
          !(call.json as { dryRun?: boolean }).dryRun
        )
          hold = held();
        if (hold && call.path === 'organization/members') {
          const { answer } = hold;
          if (fail) {
            fail = false;
            return answer.then(
              () =>
                new Response('{"error":{"message":"down"}}', { status: 500 }),
            );
          }
          return answer.then(() => fake.answer(call));
        }
        return undefined;
      },
    });
    await row('Ada');
    // The first save: Ada is moved, and the table resumes once the list read after it answers.
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await moveCheckedToSupport();
    await screen.findByText(REFRESHING);
    hold!.release();
    await waitFor(() => expect(screen.queryByText(REFRESHING)).toBeNull());
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ada' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Cy' }));
    // The second save: Ben alone; the list read after it fails once.
    fail = true;
    await userEvent.click(
      within(await row('Ben')).getByRole('button', {
        name: 'Change departments of Ben',
      }),
    );
    const editor = await screen.findByRole('dialog');
    await userEvent.click(
      within(editor).getByRole('button', { name: 'Add department' }),
    );
    await chooseDepartment(
      within(editor).getByLabelText('Department 3'),
      PATHS.support,
    );
    await within(editor).findByText(`join ${IDS.support}`);
    await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await screen.findByText(REFRESHING);
    expect(editAda().hasAttribute('disabled')).toBe(true);
    expect(
      screen
        .getByRole('button', { name: 'Change departments in bulk' })
        .hasAttribute('disabled'),
    ).toBe(true);
    hold!.release();
    // The failed read shows its error and a retry instead of the out-of-date rows.
    await screen.findByText('Something went wrong. Try again.');
    expect(screen.queryByRole('table')).toBeNull();
    // Neither on the error nor while its retry is pending can the checked people be moved in bulk.
    const sent = fake.calls.length;
    const blocked = async () => {
      expect(screen.getByText('2 selected')).toBeTruthy();
      const bulk = screen.getByRole('button', {
        name: 'Change departments in bulk',
      });
      expect(bulk.hasAttribute('disabled')).toBe(true);
      await userEvent.click(bulk);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(
        fake.calls.slice(sent).some((call) => call.path.endsWith('/transfer')),
      ).toBe(false);
    };
    await blocked();
    const retry = held();
    hold = retry;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(screen.queryByText('Something went wrong. Try again.')).toBeNull(),
    );
    await blocked();
    retry.release();
    await waitFor(() => expect(editAda().hasAttribute('disabled')).toBe(false));
    // Ada and Cy are still checked, and both the bulk preview and the save send exactly them.
    for (const name of ['Ada', 'Cy'])
      expect(
        screen
          .getByRole('checkbox', { name: `Select ${name}` })
          .getAttribute('aria-checked'),
      ).toBe('true');
    expect(screen.getByText('2 selected')).toBeTruthy();
    const before = fake.calls.length;
    await userEvent.click(
      screen.getByRole('button', { name: 'Change departments in bulk' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.selectOptions(
      within(dialog).getByLabelText('New primary department'),
      IDS.east,
    );
    await within(dialog).findByText('moved u1');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const transfers = fake.calls
      .slice(before)
      .filter((call) => call.path.endsWith('/transfer'))
      .map((call) => call.json as { userIds: string[]; dryRun?: boolean });
    expect(transfers.some((json) => json.dryRun)).toBe(true);
    expect(transfers.some((json) => !json.dryRun)).toBe(true);
    for (const json of transfers) expect(json.userIds).toEqual(['u1', 'u3']);
    hold?.release();
  });

  it('keeps the replaced department manager closed until the list is read again, so a later save of theirs never makes them manager again', async () => {
    let hold: ReturnType<typeof held> | undefined;
    const { fake } = render({
      answer: (call) => {
        if (
          call.method === 'PUT' &&
          !(call.json as { dryRun?: boolean }).dryRun
        )
          hold = held();
        if (hold && call.path === 'organization/members') {
          const { answer } = hold;
          return answer.then(() => fake.answer(call));
        }
        return undefined;
      },
    });
    await row('Ada');
    // Ben becomes Sales' department manager in place of Ada; the list read after the save is held back.
    await makeBenSalesManager();
    await screen.findByText(REFRESHING);
    // Ada's row still shows her as manager, and cannot be opened from it.
    expect(within(await row('Ada')).getByText('Manager')).toBeTruthy();
    expect(editAda().hasAttribute('disabled')).toBe(true);
    hold!.release();
    await waitFor(() => expect(editAda().hasAttribute('disabled')).toBe(false));
    expect(within(await row('Ada')).queryByText('Manager')).toBeNull();
    // Adding another department to Ada keeps Ben as Sales' manager.
    await addEastToAda();
    expect(salesManager(fake)).toBe('u2');
  });

  it('reads the replaced department manager again when picked from a search answered before the save', async () => {
    let hold: ReturnType<typeof held> | undefined;
    const { fake } = render({
      answer: (call) => {
        if (call.path === 'organization/users/u1/departments' && hold) {
          const { answer } = hold;
          return answer.then(() => fake.answer(call));
        }
        return undefined;
      },
    });
    await row('Ada');
    // A search for "a" lists Ada (still Sales' manager) and Ben; Ben is changed from the search list.
    await userEvent.type(
      screen.getByLabelText('Search departments, names or usernames'),
      'a',
    );
    const people = await screen.findByRole('region', { name: 'People' });
    await within(people).findByRole('button', { name: /^Ada\s*ada/ });
    await makeBenSalesManager();
    // Picked from the search answered before the save, Ada is read again by ID and cannot be opened meanwhile.
    hold = held();
    await userEvent.click(
      within(screen.getByRole('region', { name: 'People' })).getByRole(
        'button',
        { name: /^Ada\s*ada/ },
      ),
    );
    await screen.findByText('Ada across the organization');
    await screen.findByText(REFRESHING);
    expect(editAda().hasAttribute('disabled')).toBe(true);
    hold.release();
    hold = undefined;
    await waitFor(() => expect(editAda().hasAttribute('disabled')).toBe(false));
    expect(within(await row('Ada')).queryByText('Manager')).toBeNull();
    await addEastToAda();
    expect(salesManager(fake)).toBe('u2');
  });

  it('is read-only without organization:manage', async () => {
    render({ actions: ['read'], query: `?department=${IDS.sales}` });
    await row('Ada');
    expect(screen.queryByRole('button', { name: 'Add members' })).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /^Change departments/ }),
    ).toBeNull();
  });

  it('lists everyone without any department and offers no changes before departments exist', async () => {
    const fake = new FakeOrganization();
    fake.departments = [];
    fake.memberships = [];
    render({ fake });
    await row('Ada');
    // People stay listed and searchable, and the notice leads to Departments.
    const notice = screen.getByRole('region', { name: 'Organization setup' });
    within(notice).getByText(
      'The organization is not set up yet. Create departments to arrange members.',
    );
    // Page access resolves independently of the member list.
    const link = await within(notice).findByRole('link', {
      name: 'Go to Departments',
    });
    expect(link.getAttribute('href')).toMatch(
      /\/settings\/organization\/departments$/,
    );
    expect(screen.getByRole('searchbox')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /^Change departments/ }),
    ).toBeNull();
  });
  it('leads to Departments in the entry the viewer is in, below the base path, or to the other entry when only that one has it', async () => {
    const empty = () => {
      const fake = new FakeOrganization();
      fake.departments = [];
      fake.memberships = [];
      return fake;
    };
    const link = async () =>
      (
        await within(
          await screen.findByRole('region', { name: 'Organization setup' }),
        ).findByRole('link', { name: 'Go to Departments' })
      ).getAttribute('href');
    const both = renderOrganizationPage(
      '/hr/members',
      <OrganizationMembersPage />,
      { fake: empty(), basePath: '/main', routes: { menu: { path: '/hr' } } },
    );
    expect(await link()).toBe('/main/hr/departments');
    (await both.rendered).unmount();
    // Departments is kept in System settings only.
    renderOrganizationPage('/hr/members', <OrganizationMembersPage />, {
      fake: empty(),
      routes: {
        settings: { pages: ['departments'] },
        menu: { path: '/hr', pages: ['members'] },
      },
    });
    expect(await link()).toBe('/settings/organization/departments');
  });

  it('leads to Departments in System settings only while the application mounts System settings', async () => {
    const empty = () => {
      const fake = new FakeOrganization();
      fake.departments = [];
      fake.memberships = [];
      return fake;
    };
    const notice = () =>
      screen.findByRole('region', { name: 'Organization setup' });
    const routes = { menu: { path: '/hr', pages: ['members'] } };
    // System settings hidden from the navigation still opens by address.
    const hidden = renderOrganizationPage(
      '/hr/members',
      <OrganizationMembersPage />,
      { fake: empty(), routes, systemSettings: { entry: 'none' } },
    );
    expect(
      (
        await within(await notice()).findByRole('link', {
          name: 'Go to Departments',
        })
      ).getAttribute('href'),
    ).toBe('/settings/organization/departments');
    (await hidden.rendered).unmount();
    renderOrganizationPage('/hr/members', <OrganizationMembersPage />, {
      fake: empty(),
      routes,
      systemSettings: { enabled: false },
    });
    await row('Ada');
    expect(within(await notice()).queryByRole('link')).toBeNull();
  });

  it('shows no link to Departments when the application mounts it nowhere', async () => {
    const fake = new FakeOrganization();
    fake.departments = [];
    fake.memberships = [];
    render({ fake, routes: { settings: { pages: ['members'] } } });
    await row('Ada');
    const notice = screen.getByRole('region', { name: 'Organization setup' });
    expect(within(notice).queryByRole('link')).toBeNull();
  });

  it('keeps the setup note and everyone listed without a link for a viewer who may not open Departments', async () => {
    const fake = new FakeOrganization();
    fake.departments = [];
    fake.memberships = [];
    render({ fake, actions: ['read'], pages: ['members'] });
    await row('Ada');
    const notice = screen.getByRole('region', { name: 'Organization setup' });
    within(notice).getByText(
      'The organization is not set up yet. Create departments to arrange members.',
    );
    expect(
      within(notice).queryByRole('link', {
        name: 'Go to Departments',
      }),
    ).toBeNull();
    expect(screen.getByRole('searchbox')).toBeTruthy();
  });
});
