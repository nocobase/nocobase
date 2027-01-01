/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import DesktopRoutesPermissionsTab from '../DesktopRoutesPermissionsTab';

const state = vi.hoisted(() => ({
  selected: [] as number[],
  routes: [] as Array<{ id: number; title: string; type: string }>,
  routesList: vi.fn(),
  set: vi.fn(),
  add: vi.fn(),
  remove: vi.fn(),
  list: vi.fn(),
  success: vi.fn(),
  updateRole: vi.fn(),
}));

vi.mock('@nocobase/client-v2', async () => ({ Table: (await import('antd')).Table }));
vi.mock('@nocobase/flow-engine', () => ({
  useFlowContext: () => ({
    api: {
      resource: (name: string) =>
        name === 'desktopRoutes'
          ? {
              listRolePermissionTargets: state.routesList.mockImplementation(async () => ({
                data: {
                  data: [
                    ...state.routes,
                    {
                      id: 1,
                      title: 'Root',
                      children: [
                        {
                          id: 2,
                          title: 'Group',
                          children: [
                            { id: 3, title: 'Page', children: [{ id: 4, title: 'Leaf' }] },
                            { id: 5, title: 'Sibling' },
                          ],
                        },
                      ],
                    },
                  ],
                },
              })),
            }
          : name === 'roles'
            ? { update: state.updateRole }
            : { list: state.list, add: state.add, remove: state.remove, set: state.set },
    },
    message: { success: state.success },
  }),
}));
vi.mock('../../../locale', () => ({ useT: () => (value: string) => value }));

function renderPermissions() {
  return render(
    <DesktopRoutesPermissionsTab
      activeKey="menu"
      activeRole={{ name: 'member', title: 'Member' }}
      currentUserRole={null}
      onRoleChange={vi.fn()}
    />,
  );
}

function routeRow(label: HTMLElement) {
  const row = label.closest('tr');
  if (!row) {
    throw new Error(`Missing route row for ${label.textContent}`);
  }
  return within(row);
}

function checkbox(title: string) {
  return routeRow(screen.getByText(title)).getByRole('checkbox');
}

async function expandRoutes() {
  for (const title of ['Root', 'Group', 'Page']) {
    const row = routeRow(await screen.findByText(title));
    fireEvent.click(row.getByRole('button', { name: 'Expand row' }));
  }
  await waitFor(() => expect(state.list).toHaveBeenCalled());
}

describe('DesktopRoutesPermissionsTab', () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    state.selected = [];
    state.routes = [];
    state.set.mockImplementation(async ({ values }: { values: number[] }) => {
      state.selected = values;
    });
    state.list.mockImplementation(async () => ({ data: { data: state.selected.map((id) => ({ id })) } }));
    state.add.mockImplementation(async ({ values }: { values: number[] }) => {
      state.selected = [...new Set([...state.selected, ...values])];
    });
    state.remove.mockImplementation(async ({ values }: { values: number[] }) => {
      state.selected = state.selected.filter((id) => !values.includes(id));
    });
  });

  it('lists v1 and v2 menus in the same admin layout and grants access to both', async () => {
    state.routes = [
      { id: 6, title: 'V1 page', type: 'page' },
      { id: 7, title: 'V2 page', type: 'flowPage' },
    ];
    state.selected = [6];
    renderPermissions();
    expect(await screen.findByText('V1 page')).toBeInTheDocument();
    expect(await screen.findByText('V2 page')).toBeInTheDocument();
    await waitFor(() => expect(checkbox('V1 page')).toBeChecked());
    expect(checkbox('V2 page')).not.toBeChecked();
    const filter = { hidden: { $ne: true }, 'uiLayouts.uid': 'admin-layout-model' };
    expect(state.routesList).toHaveBeenCalledWith({ layout: 'admin-layout-model' });
    expect(state.list).toHaveBeenCalledWith({ paginate: false, filter });

    fireEvent.click(checkbox('V2 page'));
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
    expect(state.add).toHaveBeenCalledWith({ values: [7] });
    expect(checkbox('V1 page')).toBeChecked();
    expect(checkbox('V2 page')).toBeChecked();

    fireEvent.click(checkbox('V1 page'));
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(2));
    expect(state.remove).toHaveBeenCalledWith({ values: [6] });
    expect(checkbox('V1 page')).not.toBeChecked();
    expect(checkbox('V2 page')).toBeChecked();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Allow access' }));
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(3));
    expect(state.add).toHaveBeenLastCalledWith({ values: [6, 1, 2, 3, 4, 5] });
    expect(state.set).not.toHaveBeenCalled();
    expect(checkbox('V1 page')).toBeChecked();
    expect(checkbox('V2 page')).toBeChecked();
  });

  it('disables select-all when no role permission targets are returned', async () => {
    state.selected = [1];
    state.routesList.mockResolvedValueOnce({ data: { data: [] } });
    renderPermissions();
    await waitFor(() => expect(state.list).toHaveBeenCalled());
    const all = screen.getByRole('checkbox', { name: 'Allow access' });
    expect(all).toBeDisabled();
    fireEvent.click(all);
    expect(state.remove).not.toHaveBeenCalled();
    expect(state.set).not.toHaveBeenCalled();
  });

  it('preserves grants outside the editable layout when clearing the desktop selection', async () => {
    state.selected = [1, 2, 3, 4, 5, 99];
    renderPermissions();
    const all = screen.getByRole('checkbox', { name: 'Allow access' });
    await waitFor(() => expect(all).toBeChecked());
    fireEvent.click(all);
    await waitFor(() => expect(state.remove).toHaveBeenCalledWith({ values: [1, 2, 3, 4, 5] }));
    expect(state.selected).toEqual([99]);
    expect(state.set).not.toHaveBeenCalled();
  });

  it('selects and persists every ancestor without selecting siblings, including after reloading', async () => {
    const view = renderPermissions();
    await expandRoutes();
    fireEvent.click(checkbox('Leaf'));
    await waitFor(() => expect(state.success).toHaveBeenCalled());
    expect(state.add).toHaveBeenCalledWith({ values: [4, 3, 2, 1] });
    for (const title of ['Root', 'Group', 'Page', 'Leaf']) {
      expect(checkbox(title)).toBeChecked();
    }
    expect(checkbox('Sibling')).not.toBeChecked();
    view.unmount();
    renderPermissions();
    await expandRoutes();
    for (const title of ['Root', 'Group', 'Page', 'Leaf']) {
      expect(checkbox(title)).toBeChecked();
    }
    expect(checkbox('Sibling')).not.toBeChecked();
  });

  it.each([false, true])('removes empty ancestors and preserves sibling permissions (sibling: %s)', async (sibling) => {
    state.selected = [1, 2, 3, 4, ...(sibling ? [5] : [])];
    renderPermissions();
    await expandRoutes();
    await waitFor(() => expect(checkbox('Leaf')).toBeChecked());
    fireEvent.click(checkbox('Leaf'));
    await waitFor(() => expect(state.success).toHaveBeenCalled());
    expect(state.remove).toHaveBeenCalledWith({ values: sibling ? [3, 4] : [1, 2, 3, 4] });
    expect(checkbox('Leaf')).not.toBeChecked();
    expect(checkbox('Page')).not.toBeChecked();
    for (const title of ['Root', 'Group', 'Sibling']) {
      expect(checkbox(title)).toHaveProperty('checked', sibling);
    }
  });

  it('adds descendants and missing ancestors even when the immediate parent is already selected', async () => {
    state.selected = [2, 5];
    renderPermissions();
    await expandRoutes();
    await waitFor(() => expect(checkbox('Group')).toBeChecked());
    fireEvent.click(checkbox('Page'));
    await waitFor(() => expect(state.success).toHaveBeenCalled());
    expect(state.add).toHaveBeenCalledWith({ values: [3, 4, 1] });
    expect([...state.selected].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('removes a group and all descendants while preserving another selected branch', async () => {
    state.selected = [1, 2, 3, 4, 5];
    renderPermissions();
    await expandRoutes();
    await waitFor(() => expect(checkbox('Page')).toBeChecked());
    fireEvent.click(checkbox('Page'));
    await waitFor(() => expect(state.success).toHaveBeenCalled());
    expect(state.remove).toHaveBeenCalledWith({ values: [3, 4] });
    expect(state.selected).toEqual([1, 2, 5]);
  });

  it('prompts the user to select a role before configuring route permissions', () => {
    render(
      <DesktopRoutesPermissionsTab activeKey="menu" activeRole={null} currentUserRole={null} onRoleChange={vi.fn()} />,
    );

    expect(screen.getByText('Select a role to configure permissions')).toBeInTheDocument();
  });

  it('updates whether new routes are allowed by default', async () => {
    const onRoleChange = vi.fn();
    const role = {
      name: 'member',
      title: 'Member',
      allowNewMenu: false,
    };

    render(
      <DesktopRoutesPermissionsTab
        activeKey="menu"
        activeRole={role}
        currentUserRole={null}
        onRoleChange={onRoleChange}
      />,
    );

    fireEvent.click(screen.getByLabelText('New routes are allowed to be accessed by default'));

    await waitFor(() => {
      expect(state.updateRole).toHaveBeenCalledWith({
        filterByTk: 'member',
        values: { allowNewMenu: true },
      });
    });
    expect(onRoleChange).toHaveBeenCalledWith({
      ...role,
      allowNewMenu: true,
    });
  });

  it.each([true, false])('reloads the role after a failed row edit (selected: %s)', async (selected) => {
    state.selected = selected ? [1, 2, 3, 4] : [];
    const save = selected ? state.remove : state.add;
    save.mockRejectedValueOnce(new Error('Save failed'));
    renderPermissions();
    await expandRoutes();
    const reads = state.list.mock.calls.length;
    fireEvent.click(checkbox('Leaf'));
    await waitFor(() => expect(state.list.mock.calls.length).toBeGreaterThan(reads));
    for (const name of ['Root', 'Group', 'Page', 'Leaf']) {
      expect(checkbox(name)).toHaveProperty('checked', selected);
    }
    expect(state.success).not.toHaveBeenCalled();

    fireEvent.click(checkbox('Leaf'));
    await waitFor(() => expect(state.success).toHaveBeenCalledOnce());
    expect(checkbox('Leaf')).toHaveProperty('checked', !selected);
  });
});
