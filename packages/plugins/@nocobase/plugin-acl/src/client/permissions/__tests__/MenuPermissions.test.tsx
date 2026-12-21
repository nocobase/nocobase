/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Form } from '@formily/core';
import { fireEvent, render, screen, waitFor, within } from '@nocobase/test/client';
import { App } from 'antd';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolesManagerContext } from '../../RolesManagerProvider';
import { DesktopAllRoutesProvider, MenuPermissions } from '../MenuPermissions';

interface MockRoute {
  id: number;
  title: string;
  children?: MockRoute[];
}

interface RouteFilter {
  hidden?: {
    $ne: boolean;
  };
  'uiLayouts.uid'?: string;
}

interface RolesDesktopRoutesListRequest {
  resource?: string;
  resourceOf?: string;
  action?: string;
  params?: {
    paginate?: boolean;
    filter?: RouteFilter;
  };
}

type FunctionRequestService = () => Promise<{ data: MockRoute[] }>;
type RequestService = FunctionRequestService | RolesDesktopRoutesListRequest;

interface UseRequestOptions {
  onSuccess?: (data: { data: MockRoute[] }) => void;
}

const mocks = vi.hoisted(() => {
  const adminRoute = { id: 1, title: 'Admin route' };
  const portalRoute = { id: 2, title: 'Portal route' };

  return {
    adminRoute,
    portalRoute,
    desktopRoutesList: vi.fn(),
    refreshAllAccessDesktopRoutes: vi.fn(),
    refreshRoleRoutes: vi.fn(),
    rolesDesktopRoutesSet: vi.fn(),
    rolesDesktopRoutesAdd: vi.fn(),
    rolesDesktopRoutesRemove: vi.fn(),
    rolesListRequests: [] as RolesDesktopRoutesListRequest[],
    setRole: vi.fn(),
    updateRole: vi.fn(),
    selectedRoutes: [] as MockRoute[],
  };
});

vi.mock('@nocobase/client', async () => {
  const ReactModule = await import('react');

  return {
    css: () => 'menu-permissions-test-table',
    SchemaComponent: ({ schema }: { schema: { 'x-component-props': { form: Form } } }) => (
      <button onClick={() => schema['x-component-props'].form.setValuesIn('allowNewMenu', true)}>
        Allow new routes
      </button>
    ),
    useAllAccessDesktopRoutes: () => ({
      refresh: mocks.refreshAllAccessDesktopRoutes,
    }),
    useAPIClient: () => ({
      resource: (name: string) => {
        if (name === 'desktopRoutes') {
          return {
            listRolePermissionTargets: mocks.desktopRoutesList,
          };
        }

        if (name === 'roles.desktopRoutes') {
          return {
            add: mocks.rolesDesktopRoutesAdd,
            remove: mocks.rolesDesktopRoutesRemove,
            set: mocks.rolesDesktopRoutesSet,
          };
        }

        if (name === 'roles') {
          return {
            update: mocks.updateRole,
          };
        }

        return {};
      },
    }),
    useCompile: () => (value: string) => value,
    useRequest: (service: RequestService, options: UseRequestOptions = {}) => {
      const [data, setData] = ReactModule.useState<{ data: MockRoute[] }>();
      const serviceRef = ReactModule.useRef(service);
      const optionsRef = ReactModule.useRef(options);

      ReactModule.useEffect(() => {
        const service = serviceRef.current;

        if (typeof service !== 'function' && service?.resource === 'roles.desktopRoutes') {
          mocks.rolesListRequests.push(service);
          optionsRef.current.onSuccess?.({ data: mocks.selectedRoutes });
        }
      }, []);

      const runAsync = vi.fn(async () => {
        const service = serviceRef.current;

        if (typeof service === 'function') {
          const response = await service();
          setData(response);
          return response;
        }
      });

      if (typeof service === 'function') {
        return {
          data,
          loading: false,
          run: runAsync,
          runAsync,
        };
      }

      return {
        loading: false,
        refresh: mocks.refreshRoleRoutes,
      };
    },
  };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (value: string) => value,
  }),
}));

const role = {
  allowConfigure: true,
  allowNewMenu: false,
  createdAt: '',
  default: false,
  description: '',
  hidden: false,
  name: 'member',
  snippets: [],
  strategy: {
    actions: [],
  },
  title: 'Member',
  updatedAt: '',
};

const renderMenuPermissions = () =>
  render(
    <App>
      <RolesManagerContext.Provider value={{ role, setRole: mocks.setRole }}>
        <DesktopAllRoutesProvider active>
          <MenuPermissions active />
        </DesktopAllRoutesProvider>
      </RolesManagerContext.Provider>
    </App>,
  );

describe('MenuPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rolesListRequests.length = 0;
    mocks.selectedRoutes = [];
    mocks.desktopRoutesList.mockImplementation(({ layout }) => {
      const routeList = layout === 'admin-layout-model' ? [mocks.adminRoute] : [mocks.adminRoute, mocks.portalRoute];

      return Promise.resolve({
        data: {
          data: routeList,
        },
      });
    });
  });

  it('only saves the route default, leaving concurrent plugin permission changes intact', async () => {
    renderMenuPermissions();
    fireEvent.click(await screen.findByText('Allow new routes'));

    await waitFor(() => expect(mocks.setRole).toHaveBeenCalledWith({ ...role, allowNewMenu: true }));
    expect(mocks.updateRole).toHaveBeenCalledWith({ filterByTk: role.name, values: { allowNewMenu: true } });
  });

  it('filters desktop route sources by the default admin layout', async () => {
    renderMenuPermissions();

    await waitFor(() => {
      expect(mocks.desktopRoutesList).toHaveBeenCalledWith({ layout: 'admin-layout-model' });
    });

    await waitFor(() => {
      expect(mocks.rolesListRequests).toContainEqual(
        expect.objectContaining({
          params: expect.objectContaining({
            filter: {
              hidden: { $ne: true },
              'uiLayouts.uid': 'admin-layout-model',
            },
          }),
        }),
      );
    });

    expect(await screen.findByText('Admin route')).toBeInTheDocument();
    expect(screen.queryByText('Portal route')).not.toBeInTheDocument();
  });

  it('selects all routes only from the filtered admin layout route list', async () => {
    renderMenuPermissions();

    expect(await screen.findByText('Admin route')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('checkbox')[0]);

    await waitFor(() => {
      expect(mocks.rolesDesktopRoutesAdd).toHaveBeenCalledWith({
        values: [mocks.adminRoute.id],
      });
    });
  });

  it('disables bulk edits when the candidate list is empty despite existing grants', async () => {
    mocks.selectedRoutes = [mocks.adminRoute];
    mocks.desktopRoutesList.mockResolvedValue({ data: { data: [] } });
    renderMenuPermissions();
    await waitFor(() => expect(mocks.desktopRoutesList).toHaveBeenCalled());
    const all = screen.getAllByRole('checkbox')[0];
    expect(all).toBeDisabled();
    fireEvent.click(all);
    expect(mocks.rolesDesktopRoutesSet).not.toHaveBeenCalled();
    expect(mocks.rolesDesktopRoutesRemove).not.toHaveBeenCalled();
  });

  it('removes only visible desktop targets when all are selected', async () => {
    mocks.selectedRoutes = [mocks.adminRoute, mocks.portalRoute];
    mocks.desktopRoutesList.mockResolvedValue({
      data: { data: [mocks.adminRoute, { id: 3, title: 'Hidden', hidden: true }] },
    });
    renderMenuPermissions();
    await screen.findByText('Admin route');
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    const all = screen.getAllByRole('checkbox')[0];
    expect(all).toBeChecked();
    fireEvent.click(all);
    await waitFor(() => expect(mocks.rolesDesktopRoutesRemove).toHaveBeenCalledWith({ values: [1] }));
    expect(mocks.rolesDesktopRoutesSet).not.toHaveBeenCalled();
  });

  it('selects and saves every ancestor when a deeply nested route is checked', async () => {
    mocks.desktopRoutesList.mockResolvedValue({
      data: {
        data: [
          {
            id: 10,
            title: 'Root',
            children: [
              {
                id: 11,
                title: 'Group',
                children: [
                  { id: 12, title: 'Page', children: [{ id: 13, title: 'Tab' }] },
                  { id: 14, title: 'Sibling' },
                ],
              },
            ],
          },
        ],
      },
    });
    renderMenuPermissions();
    for (const name of ['Root', 'Group', 'Page']) {
      const row = (await screen.findByText(name)).closest('tr');
      fireEvent.click(within(row).getByRole('button', { name: 'Expand row' }));
    }
    fireEvent.click(within(screen.getByText('Tab').closest('tr')).getByRole('checkbox'));

    await waitFor(() => {
      expect(mocks.rolesDesktopRoutesAdd).toHaveBeenCalledWith({ values: [13, 12, 11, 10] });
    });
    for (const name of ['Root', 'Group', 'Page', 'Tab']) {
      expect(within(screen.getByText(name).closest('tr')).getByRole('checkbox')).toBeChecked();
    }
    expect(within(screen.getByText('Sibling').closest('tr')).getByRole('checkbox')).not.toBeChecked();
  });

  it.each([false, true])(
    'removes empty ancestors while preserving selected siblings (sibling selected: %s)',
    async (hasSibling) => {
      const leaf = { id: 13, title: 'Leaf' };
      const page = { id: 12, title: 'Page', children: [leaf] };
      const sibling = { id: 14, title: 'Sibling' };
      const group = { id: 11, title: 'Group', children: [page, sibling] };
      const root = { id: 10, title: 'Root', children: [group] };
      mocks.selectedRoutes = [root, group, page, leaf, ...(hasSibling ? [sibling] : [])];
      mocks.desktopRoutesList.mockResolvedValue({ data: { data: [root] } });
      renderMenuPermissions();
      for (const name of ['Root', 'Group', 'Page']) {
        const row = (await screen.findByText(name)).closest('tr');
        fireEvent.click(within(row).getByRole('button', { name: 'Expand row' }));
      }
      fireEvent.click(within(screen.getByText('Leaf').closest('tr')).getByRole('checkbox'));
      await waitFor(() => {
        expect(mocks.rolesDesktopRoutesRemove).toHaveBeenCalledWith({
          values: hasSibling ? [13, 12] : [13, 12, 11, 10],
        });
      });
      for (const name of ['Leaf', 'Page']) {
        expect(within(screen.getByText(name).closest('tr')).getByRole('checkbox')).not.toBeChecked();
      }
      for (const name of ['Root', 'Group', 'Sibling']) {
        const checkbox = within(screen.getByText(name).closest('tr')).getByRole('checkbox');
        if (hasSibling) {
          expect(checkbox).toBeChecked();
        } else {
          expect(checkbox).not.toBeChecked();
        }
      }
    },
  );

  it('does not add already accessible descendants again when checking their parent', async () => {
    const child = { id: 11, title: 'Child' };
    mocks.selectedRoutes = [child];
    mocks.desktopRoutesList.mockResolvedValue({
      data: { data: [{ id: 10, title: 'Root', children: [child, { id: 12, title: 'Other child' }] }] },
    });
    renderMenuPermissions();
    const row = (await screen.findByText('Root')).closest('tr');
    fireEvent.click(within(row).getByRole('checkbox'));

    await waitFor(() => {
      expect(mocks.rolesDesktopRoutesAdd).toHaveBeenCalledWith({ values: [10, 12] });
    });
  });

  it.each([true, false])('restores the last selection when saving a row fails (selected: %s)', async (selected) => {
    mocks.selectedRoutes = selected ? [mocks.adminRoute] : [];
    const save = selected ? mocks.rolesDesktopRoutesRemove : mocks.rolesDesktopRoutesAdd;
    save.mockRejectedValueOnce(new Error('Save failed'));
    renderMenuPermissions();
    const row = (await screen.findByText('Admin route')).closest('tr');
    const checkbox = within(row).getByRole('checkbox');
    expect(checkbox).toHaveProperty('checked', selected);
    fireEvent.click(checkbox);

    await waitFor(() => expect(mocks.refreshRoleRoutes).toHaveBeenCalledOnce());
    expect(checkbox).toHaveProperty('checked', selected);
    expect(mocks.refreshAllAccessDesktopRoutes).not.toHaveBeenCalled();
    fireEvent.click(checkbox);
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(checkbox).toHaveProperty('checked', !selected);
  });
});
