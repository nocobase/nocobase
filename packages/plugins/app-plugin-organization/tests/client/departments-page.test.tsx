import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import OrganizationDepartmentsPage from '../../client/pages/departments.js';
import {
  dataTransfer,
  FakeOrganization,
  IDS,
  renderOrganizationPage,
} from '../helpers/client.js';

const PATH = '/settings/organization/departments';

function render(options: Parameters<typeof renderOrganizationPage>[2] = {}) {
  return renderOrganizationPage(PATH, <OrganizationDepartmentsPage />, options);
}

async function treeItem(name: string) {
  const tree = await screen.findByRole('tree');
  return within(tree).getByRole('treeitem', { name });
}

async function details() {
  return screen.findByRole('region', { name: 'Department details' });
}

describe('Departments page', () => {
  it('shows the selected department’s parent, head and member counts', async () => {
    const { fake } = render({ query: `?department=${IDS.sales}` });
    const panel = await details();
    await waitFor(() => expect(within(panel).getByText('Ada')).toBeTruthy());
    expect(within(panel).getByText('Acme')).toBeTruthy();
    expect(within(panel).getByText('East')).toBeTruthy();
    // Two people in Sales itself; Ben also in East counts once with subdepartments.
    await waitFor(() =>
      expect(
        within(panel).getByText(
          '2 in this department · 2 including sub-departments',
        ),
      ).toBeTruthy(),
    );
    expect(
      fake.calls.some(
        (call) =>
          call.path === `organization/departments/${IDS.sales}/members` &&
          call.query?.includeDescendants === 'true',
      ),
    ).toBe(true);
    expect(screen.queryByText(/position/i)).toBeNull();
  });

  it('links to the selected department’s members in the same entry, and not to a Members page the viewer cannot open', async () => {
    const view = renderOrganizationPage(
      '/hr/departments',
      <OrganizationDepartmentsPage />,
      {
        query: `?department=${IDS.sales}`,
        basePath: '/main',
        routes: { menu: { path: '/hr' } },
      },
    );
    const link = await within(await details()).findByRole('link', {
      name: 'View members of Sales',
    });
    expect(link.getAttribute('href')).toBe(
      `/main/hr/members?department=${IDS.sales}`,
    );
    (await view.rendered).unmount();
    render({ query: `?department=${IDS.sales}`, pages: ['departments'] });
    const panel = await details();
    await within(panel).findByText('Ada');
    expect(within(panel).queryByRole('link')).toBeNull();
  });

  it('links to members in System settings only while the application mounts System settings', async () => {
    const options = {
      query: `?department=${IDS.sales}`,
      routes: { menu: { path: '/hr', pages: ['departments'] } },
    };
    const mounted = renderOrganizationPage(
      '/hr/departments',
      <OrganizationDepartmentsPage />,
      options,
    );
    expect(
      (
        await within(await details()).findByRole('link', {
          name: 'View members of Sales',
        })
      ).getAttribute('href'),
    ).toBe(`/settings/organization/members?department=${IDS.sales}`);
    (await mounted.rendered).unmount();
    renderOrganizationPage('/hr/departments', <OrganizationDepartmentsPage />, {
      ...options,
      systemSettings: { enabled: false },
    });
    const panel = await details();
    await within(panel).findByText('Ada');
    expect(within(panel).queryByRole('link')).toBeNull();
  });

  it('offers only a new root department while the tree is empty', async () => {
    const fake = new FakeOrganization();
    fake.departments = [];
    fake.memberships = [];
    render({ fake });
    await screen.findByText('Start building your organization');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Create root department' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Name'), '  Acme  ');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create' }),
    );
    await screen.findByRole('treeitem', { name: 'Acme' });
    expect(fake.calls.find((call) => call.method === 'POST')?.json).toEqual({
      name: 'Acme',
      parentId: null,
    });
  });

  it('creates a subdepartment under the selected one and selects it', async () => {
    const { fake } = render({ query: `?department=${IDS.support}` });
    const panel = await details();
    await userEvent.click(
      within(panel).getByRole('button', { name: 'Add sub-department' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Helpdesk');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create' }),
    );
    const item = await treeItem('Helpdesk');
    await waitFor(() =>
      expect(item.getAttribute('aria-selected')).toBe('true'),
    );
    expect(fake.departments.at(-1)).toMatchObject({
      name: 'Helpdesk',
      parentId: IDS.support,
    });
  });

  it('renames a department and keeps a refused name in the dialog', async () => {
    const { rendered } = render({
      query: `?department=${IDS.support}`,
      answer: (call) =>
        call.method === 'PATCH' &&
        (call.json as { name: string }).name === 'Sales'
          ? Response.json(
              {
                error: {
                  reason: 'DEPARTMENT_NAME_TAKEN',
                  domain: 'organization',
                  message: 'taken',
                },
              },
              { status: 409 },
            )
          : undefined,
    });
    const panel = await details();
    await userEvent.click(
      within(panel).getByRole('button', { name: 'Rename' }),
    );
    let dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByLabelText('Name');
    await userEvent.clear(input);
    await userEvent.type(input, 'Sales');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(
      await within(dialog).findByText(
        'Another department under the same parent already has this name.',
      ),
    ).toBeTruthy();
    dialog = screen.getByRole('dialog');
    await userEvent.clear(within(dialog).getByLabelText('Name'));
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Service');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await treeItem('Service');
    expect((await rendered).toasts().map((toast) => toast.title)).toContain(
      'Renamed to Service',
    );
  });

  it('moves a department by dragging it onto another', async () => {
    const { fake } = render();
    const support = (await treeItem('Support')).firstElementChild!;
    const sales = (await treeItem('Sales')).firstElementChild!;
    await waitFor(() => expect(support.getAttribute('draggable')).toBe('true'));
    fireEvent.dragStart(support, dataTransfer());
    fireEvent.dragOver(sales, dataTransfer());
    // The line under the tree names the target a drop moves it under.
    expect(screen.getByText('Drop to move Support under Sales.')).toBeTruthy();
    fireEvent.drop(sales, dataTransfer());
    await waitFor(() =>
      expect(
        fake.departments.find((row) => row.id === IDS.support)?.parentId,
      ).toBe(IDS.sales),
    );
    const moved = await treeItem('Sales');
    await waitFor(() =>
      expect(
        within(moved).getByRole('treeitem', { name: 'Support' }),
      ).toBeTruthy(),
    );
  });

  it('reads the total including subdepartments again after a department moves under the selected one', async () => {
    render({ query: `?department=${IDS.support}` });
    const panel = await details();
    await waitFor(() =>
      expect(
        within(panel).getByText(
          '0 in this department · 0 including sub-departments',
        ),
      ).toBeTruthy(),
    );
    const sales = (await treeItem('Sales')).firstElementChild!;
    const support = (await treeItem('Support')).firstElementChild!;
    await waitFor(() => expect(sales.getAttribute('draggable')).toBe('true'));
    fireEvent.dragStart(sales, dataTransfer());
    fireEvent.dragOver(support, dataTransfer());
    fireEvent.drop(support, dataTransfer());
    // Ada and Ben in Sales, Ben also in East: two people, each counted once.
    await waitFor(() =>
      expect(
        within(panel).getByText(
          '0 in this department · 2 including sub-departments',
        ),
      ).toBeTruthy(),
    );
  });

  it('explains why a department cannot go under its own subdepartment', async () => {
    const { fake, rendered } = render();
    const sales = (await treeItem('Sales')).firstElementChild!;
    const east = (await treeItem('East')).firstElementChild!;
    await waitFor(() => expect(sales.getAttribute('draggable')).toBe('true'));
    fireEvent.dragStart(sales, dataTransfer());
    fireEvent.dragOver(east, dataTransfer());
    const reason =
      'A department cannot move under itself or one of its sub-departments.';
    expect(screen.getByText(reason)).toBeTruthy();
    fireEvent.drop(east, dataTransfer());
    expect((await rendered).toasts().map((toast) => toast.title)).toContain(
      reason,
    );
    expect(fake.calls.some((call) => call.path.endsWith('/move'))).toBe(false);
    // The root department is never draggable.
    expect(
      (await treeItem('Acme')).firstElementChild!.getAttribute('draggable'),
    ).toBe('false');
  });

  it('disables Delete with the reason while a department has members or subdepartments', async () => {
    render({ query: `?department=${IDS.sales}` });
    let panel = await details();
    expect(
      within(panel).getByRole<HTMLButtonElement>('button', { name: 'Delete' })
        .disabled,
    ).toBe(true);
    expect(
      within(panel).getByText(
        'This department has sub-departments. Move or delete them before deleting it.',
      ),
    ).toBeTruthy();
    await userEvent.click(
      within(await treeItem('East')).getByRole('button', { name: 'East' }),
    );
    panel = await details();
    await waitFor(() =>
      expect(
        within(panel).getByText(
          'This department has members. Remove them on the Members page before deleting it.',
        ),
      ).toBeTruthy(),
    );
    await userEvent.click(
      within(await treeItem('Acme')).getAllByRole('button', {
        name: 'Acme',
      })[0]!,
    );
    panel = await details();
    await waitFor(() =>
      expect(
        within(panel).getByText(
          'The root department stands for the whole organization and cannot be deleted.',
        ),
      ).toBeTruthy(),
    );
  });

  it('keeps Delete disabled while only a deleted account’s assignment is left, as the server would refuse it', async () => {
    const fake = new FakeOrganization();
    fake.memberships.push({
      userId: 'deleted-account',
      departmentId: IDS.support,
      isHead: false,
      isMain: true,
    });
    render({ fake, query: `?department=${IDS.support}` });
    const panel = await details();
    await waitFor(() =>
      expect(
        within(panel).getByText(
          'This department still has assignments left by deleted accounts, so it cannot be deleted.',
        ),
      ).toBeTruthy(),
    );
    expect(
      within(panel).getByText('0 in this department', { exact: false }),
    ).toBeTruthy();
    expect(
      within(panel).getByRole<HTMLButtonElement>('button', { name: 'Delete' })
        .disabled,
    ).toBe(true);
  });

  it('deletes an empty department after confirmation', async () => {
    const { fake } = render({ query: `?department=${IDS.support}` });
    const panel = await details();
    await userEvent.click(
      within(panel).getByRole('button', { name: 'Delete' }),
    );
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('treeitem', { name: 'Support' })).toBeNull(),
    );
    expect(fake.departments.some((row) => row.id === IDS.support)).toBe(false);
  });

  it('filters the tree by name, keeping each match’s parents', async () => {
    render();
    await treeItem('Acme');
    await userEvent.type(screen.getByLabelText('Search departments'), 'eas');
    const tree = screen.getByRole('tree');
    expect(within(tree).getByRole('treeitem', { name: 'East' })).toBeTruthy();
    expect(within(tree).getByRole('treeitem', { name: 'Sales' })).toBeTruthy();
    expect(
      within(tree).queryByRole('treeitem', { name: 'Support' }),
    ).toBeNull();
  });

  it('is read-only without organization:manage', async () => {
    render({ actions: ['read'], query: `?department=${IDS.support}` });
    const panel = await details();
    await waitFor(() =>
      expect(within(panel).getByText('Support')).toBeTruthy(),
    );
    expect(within(panel).queryByRole('button')).toBeNull();
    expect(
      (await treeItem('Support')).firstElementChild!.getAttribute('draggable'),
    ).toBe('false');
    expect(screen.queryByText(/Drag a department/)).toBeNull();
  });
});
