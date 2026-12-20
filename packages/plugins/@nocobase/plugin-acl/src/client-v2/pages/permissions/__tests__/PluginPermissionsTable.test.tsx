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
import type { PluginSettingsPageType } from '@nocobase/client-v2';
import PluginPermissionsTable from '../PluginPermissionsTable';
import SystemPermissionsTab from '../SystemPermissionsTab';

type TestSettingsPage = Pick<PluginSettingsPageType, 'key' | 'title' | 'aclSnippet' | 'showTabs'> & {
  children?: TestSettingsPage[];
};

const state = vi.hoisted(() => ({
  settings: [] as TestSettingsPage[],
  aclSnippets: [] as string[],
  roleSnippets: [] as string[],
  add: vi.fn(),
  remove: vi.fn(),
  list: vi.fn(),
  request: vi.fn(),
  success: vi.fn(),
  setSystemSnippet: vi.fn(),
}));

vi.mock('@nocobase/client-v2', async () => {
  const ReactModule = await import('react');

  function renderRows(items: readonly TestSettingsPage[], columns: Array<Record<string, unknown>>): React.ReactNode {
    return items.map((item, index) =>
      ReactModule.createElement(
        'div',
        {
          key: item.key,
          'data-testid': `row-${item.key}`,
        },
        columns.map((column, columnIndex) => {
          const dataIndex = typeof column.dataIndex === 'string' ? column.dataIndex : undefined;
          const value = dataIndex ? (item as unknown as Record<string, unknown>)[dataIndex] : undefined;
          const renderCell = column.render as
            | ((value: unknown, record: TestSettingsPage, index: number) => React.ReactNode)
            | undefined;
          return ReactModule.createElement(
            'span',
            { key: `${item.key}-${columnIndex}` },
            renderCell ? renderCell(value, item, index) : (value as React.ReactNode),
          );
        }),
        item.children?.length
          ? ReactModule.createElement(
              'div',
              { 'data-testid': `children-${item.key}` },
              renderRows(item.children, columns),
            )
          : null,
      ),
    );
  }

  return {
    Table: ({ dataSource = [], columns = [] }: { dataSource?: TestSettingsPage[]; columns?: unknown[] }) =>
      ReactModule.createElement(
        'div',
        { 'data-testid': 'plugin-permissions-table' },
        (columns[1] as { title?: React.ReactNode })?.title,
        renderRows(dataSource, columns as Array<Record<string, unknown>>),
      ),
  };
});

vi.mock('@nocobase/flow-engine', async () => {
  const actual = await vi.importActual<typeof import('@nocobase/flow-engine')>('@nocobase/flow-engine');

  return {
    ...actual,
    useFlowContext: () => ({
      api: {
        request: state.request,
        resource: () => ({
          list: state.list,
          add: state.add,
          remove: state.remove,
          setSystemSnippet: state.setSystemSnippet,
        }),
      },
      app: {
        pluginSettingsManager: {
          getList: () => state.settings,
          getAclSnippets: () => state.aclSnippets,
        },
      },
      message: {
        success: state.success,
      },
    }),
  };
});

vi.mock('../../../locale', () => ({
  useT: () => (value: string) => value,
}));

describe('PluginPermissionsTable', () => {
  afterEach(cleanup);
  beforeEach(() => {
    state.settings = [];
    state.aclSnippets = [];
    state.roleSnippets = ['pm.*'];
    state.add.mockReset();
    state.remove.mockReset();
    state.list.mockReset();
    state.request.mockReset().mockResolvedValue({ data: { data: [] } });
    state.success.mockReset();
    state.list.mockImplementation(async () => ({ data: { data: [...state.roleSnippets] } }));
    state.add.mockImplementation(async ({ values }: { values: string[] }) => {
      state.roleSnippets = [...new Set([...state.roleSnippets, ...values])];
    });
    state.remove.mockImplementation(async ({ values }: { values: string[] }) => {
      state.roleSnippets = state.roleSnippets.filter((snippet) => !values.includes(snippet));
    });
    state.setSystemSnippet.mockReset();
    state.setSystemSnippet.mockImplementation(async ({ values }: { values: { snippet: string; enabled: boolean } }) => {
      state.roleSnippets = state.roleSnippets.filter(
        (snippet) => snippet !== values.snippet && snippet !== `!${values.snippet}`,
      );
      state.roleSnippets.push(values.enabled ? values.snippet : `!${values.snippet}`);
      return { data: { data: [...state.roleSnippets] } };
    });
  });

  it.each([true, false])(
    'keeps Classic template exclusions in sync when the plugin is enabled = %s',
    async (enabled) => {
      const group = 'pm.ui-templates.templates';
      const legacy = ['!pm.ui-templates.reference-v1', '!pm.ui-templates.inherited-v1'];
      state.settings = [
        {
          key: 'ui-templates',
          title: 'UI templates',
          showTabs: true,
          aclSnippet: group,
          children: [{ key: 'ui-templates.block', title: 'Block templates', aclSnippet: group }],
        },
      ];
      state.aclSnippets = [group];
      state.roleSnippets = ['pm.*', '!' + group, ...legacy, '!pm.other'];
      state.request.mockResolvedValue({
        data: { data: enabled ? [{ packageName: '@nocobase/plugin-block-template' }] : [] },
      });
      render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: state.roleSnippets }} />);
      const parent = within(screen.getByTestId('row-ui-templates')).getAllByRole('checkbox')[0];
      await waitFor(() => expect(parent).toBeEnabled());
      expect(screen.queryByText('Block templates')).toBeNull();
      expect(!!screen.queryByText('Reference template (v1)')).toBe(enabled);
      fireEvent.click(parent);
      await waitFor(() => expect(parent).toBeChecked());
      expect(state.roleSnippets).toEqual(['pm.*', ...(enabled ? [] : legacy), '!pm.other']);
      if (enabled) {
        fireEvent.click(within(screen.getByTestId('row-ui-templates.inherited-v1')).getByRole('checkbox'));
        await waitFor(() => expect(state.add).toHaveBeenCalledWith({ values: [legacy[1]] }));
      }
      const all = screen.getByRole('checkbox', { name: 'Allow access' });
      await waitFor(() => expect((all as HTMLInputElement).checked).toBe(!enabled));
      fireEvent.click(all);
      if (enabled) {
        await waitFor(() => expect(all).toBeChecked());
        expect(state.remove).toHaveBeenLastCalledWith({ values: ['!' + group, ...legacy] });
      } else {
        await waitFor(() => expect(state.add).toHaveBeenCalledWith({ values: ['!' + group] }));
        expect(state.roleSnippets).toEqual(expect.arrayContaining(legacy));
      }
      expect(state.settings[0].children).toHaveLength(1);
      expect(state.aclSnippets).toEqual([group]);
    },
  );

  it('keeps unrelated rows editable if the Classic plugin list is unavailable', async () => {
    state.settings = [
      { key: 'ui-templates', title: 'UI templates', aclSnippet: 'pm.ui-templates.templates' },
      { key: 'routes', title: 'Routes', aclSnippet: 'pm.routes' },
    ];
    state.request.mockRejectedValue(new Error('unavailable'));
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);
    await waitFor(() => expect(state.request).toHaveBeenCalledWith({ url: 'pm:listEnabled' }));
    expect(screen.getByRole('checkbox', { name: 'Allow access' })).toBeDisabled();
    expect(within(screen.getByTestId('row-ui-templates')).getByRole('checkbox')).toBeDisabled();
    expect(within(screen.getByTestId('row-routes')).getByRole('checkbox')).toBeEnabled();
  });

  it('uses the parent permission for its checkbox and toggles the whole group on a parent click', async () => {
    state.settings = [
      {
        key: 'users-permissions',
        title: 'Users & Permissions',
        aclSnippet: 'pm.users-permissions',
        showTabs: true,
        children: [
          { key: 'users', title: 'Users', aclSnippet: 'pm.users' },
          { key: 'roles', title: 'Roles', aclSnippet: 'pm.acl.roles' },
        ],
      },
    ];
    state.roleSnippets = ['pm.*', '!pm.acl.roles', '!pm.other-plugin'];
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);

    const [parent, users, roles] = within(await screen.findByTestId('row-users-permissions')).getAllByRole('checkbox');
    await waitFor(() => expect(roles).not.toBeChecked());
    expect(parent).toBeChecked();
    expect(users).toBeChecked();
    expect(state.add).not.toHaveBeenCalled();
    expect(state.remove).not.toHaveBeenCalled();

    fireEvent.click(parent);
    await waitFor(() => expect(parent).not.toBeChecked());
    expect(users).not.toBeChecked();
    expect(roles).not.toBeChecked();
    const values = ['!pm.users-permissions', '!pm.users', '!pm.acl.roles'];
    expect(state.add).toHaveBeenCalledWith({ values });

    fireEvent.click(roles);
    await waitFor(() => expect(roles).toBeChecked());
    expect(parent).not.toBeChecked();
    expect(users).not.toBeChecked();
    expect(state.remove).toHaveBeenCalledWith({ values: ['!pm.acl.roles'] });

    fireEvent.click(parent);
    await waitFor(() => expect(parent).toBeChecked());
    expect(users).toBeChecked();
    expect(roles).toBeChecked();
    expect(state.remove).toHaveBeenLastCalledWith({ values });
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.other-plugin']);
  });

  it('keeps using children for groups without their own permission', async () => {
    state.settings = [
      {
        key: 'group',
        title: 'Group',
        aclSnippet: null,
        children: [{ key: 'child', title: 'Child', aclSnippet: 'pm.child' }],
      },
    ];
    state.roleSnippets = ['pm.*', '!pm.child'];
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);

    const [parent, child] = within(await screen.findByTestId('row-group')).getAllByRole('checkbox');
    await waitFor(() => expect(child).not.toBeChecked());
    expect(parent).not.toBeChecked();
    fireEvent.click(parent);
    await waitFor(() => expect(child).toBeChecked());
    expect(state.remove).toHaveBeenCalledWith({ values: ['!pm.child'] });
  });

  it('should hide child settings that use the same plugin ACL snippet as their parent', async () => {
    state.settings = [
      {
        key: 'routes',
        title: 'Routes',
        aclSnippet: 'pm.routes',
        showTabs: true,
        children: [
          {
            key: 'routes.index',
            title: 'Desktop routes',
            aclSnippet: 'pm.routes',
          },
          {
            key: 'routes.mobile',
            title: 'Mobile routes',
            aclSnippet: 'pm.routes',
          },
        ],
      },
    ];

    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);

    expect(await screen.findByText('Routes')).toBeInTheDocument();
    expect(screen.queryByText('Desktop routes')).not.toBeInTheDocument();
    expect(screen.queryByText('Mobile routes')).not.toBeInTheDocument();
  });

  it('should keep child settings that use a different plugin ACL snippet from their parent', async () => {
    state.settings = [
      {
        key: 'data',
        title: 'Data',
        aclSnippet: 'pm.data',
        showTabs: true,
        children: [
          {
            key: 'data-sources',
            title: 'Data sources',
            aclSnippet: 'pm.data-sources',
          },
        ],
      },
    ];

    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);

    expect(await screen.findByText('Data')).toBeInTheDocument();
    expect(screen.getByText('Data sources')).toBeInTheDocument();
  });

  it('keeps a same-title tab with a separate permission and includes it in group changes', async () => {
    state.settings = [
      {
        key: 'ai',
        title: 'AI employees',
        aclSnippet: 'pm.ai',
        showTabs: true,
        children: [
          { key: 'ai.employees', title: 'AI employees', aclSnippet: 'pm.ai.employees' },
          { key: 'ai.settings', title: 'Settings', aclSnippet: 'pm.ai.settings' },
        ],
      },
    ];
    state.roleSnippets = ['pm.*', '!pm.ai.employees'];
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: state.roleSnippets }} />);

    const employee = within(await screen.findByTestId('row-ai.employees')).getByRole('checkbox');
    expect(employee).not.toBeChecked();
    fireEvent.click(employee);
    await waitFor(() => expect(employee).toBeChecked());
    expect(state.remove).toHaveBeenCalledWith({ values: ['!pm.ai.employees'] });
    fireEvent.click(within(screen.getByTestId('row-ai')).getAllByRole('checkbox')[0]);
    await waitFor(() => expect(employee).not.toBeChecked());
    expect(state.add).toHaveBeenCalledWith({ values: ['!pm.ai', '!pm.ai.employees', '!pm.ai.settings'] });
  });

  it('still folds a same-title default page when the menu does not expose tabs', async () => {
    state.settings = [
      {
        key: 'example',
        title: 'Example',
        aclSnippet: 'pm.example',
        children: [{ key: 'example.index', title: 'Example', aclSnippet: 'pm.example.index' }],
      },
    ];
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);
    expect(await screen.findByTestId('row-example')).toBeInTheDocument();
    expect(screen.queryByTestId('row-example.index')).not.toBeInTheDocument();
  });

  it('should persist deduplicated denied snippets for parent settings', async () => {
    state.settings = [
      {
        key: 'routes',
        title: 'Routes',
        aclSnippet: 'pm.routes',
        showTabs: true,
        children: [
          {
            key: 'routes.index',
            title: 'Desktop routes',
            aclSnippet: 'pm.routes',
          },
          {
            key: 'routes.mobile',
            title: 'Mobile routes',
            aclSnippet: 'pm.routes',
          },
        ],
      },
    ];

    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }} />);

    const routesRow = await screen.findByTestId('row-routes');
    fireEvent.click(within(routesRow).getByRole('checkbox'));

    await waitFor(() => {
      expect(state.add).toHaveBeenCalledWith({
        values: ['!pm.routes'],
      });
    });
  });
  it('prompts for a role before configuring system permissions', () => {
    render(
      <SystemPermissionsTab activeKey="general" activeRole={null} currentUserRole={null} onRoleChange={vi.fn()} />,
    );
    expect(screen.getByText('Select a role to configure permissions')).toBeInTheDocument();
    expect(state.setSystemSnippet).not.toHaveBeenCalled();
  });

  it('shows and hides plugin settings as the server grants and revokes plugin configuration', async () => {
    state.settings = [{ key: 'logger', title: 'Logger', aclSnippet: 'pm.logger' }];
    state.roleSnippets = ['ui.*', '!pm.*'];
    const role = { name: 'member', title: 'Member', snippets: [...state.roleSnippets] };
    const onRoleChange = vi.fn();
    render(
      <SystemPermissionsTab activeKey="general" activeRole={role} currentUserRole={null} onRoleChange={onRoleChange} />,
    );

    const permission = screen.getByRole('checkbox', { name: 'Allows to configure plugins' });
    expect(screen.queryByTestId('plugin-permissions-table')).not.toBeInTheDocument();
    fireEvent.click(permission);
    expect(await screen.findByTestId('row-logger')).toBeInTheDocument();
    expect(state.setSystemSnippet).toHaveBeenCalledWith({
      filterByTk: 'member',
      values: { snippet: 'pm.*', enabled: true },
    });
    expect(onRoleChange).toHaveBeenLastCalledWith({ ...role, snippets: ['ui.*', 'pm.*'] });
    expect(state.success).toHaveBeenCalledWith('Saved successfully');

    fireEvent.click(permission);
    await waitFor(() => expect(screen.queryByTestId('plugin-permissions-table')).not.toBeInTheDocument());
    expect(state.setSystemSnippet).toHaveBeenLastCalledWith({
      filterByTk: 'member',
      values: { snippet: 'pm.*', enabled: false },
    });
    expect(onRoleChange).toHaveBeenLastCalledWith({ ...role, snippets: ['ui.*', '!pm.*'] });
  });

  it('keeps newly granted plugin access when subsequently saving a system permission', async () => {
    state.settings = [{ key: 'logger', title: 'Logger', aclSnippet: 'pm.logger' }];
    state.roleSnippets = ['ui.*', 'pm', 'pm.*', '!app', '!pm.logger', '!pm.v1-only'];
    const onRoleChange = vi.fn();
    render(
      <SystemPermissionsTab
        activeKey="general"
        activeRole={{ name: 'admin', title: 'Admin', snippets: [...state.roleSnippets] }}
        currentUserRole={null}
        onRoleChange={onRoleChange}
      />,
    );
    const logger = within(await screen.findByTestId('row-logger')).getByRole('checkbox');
    await waitFor(() => expect(logger).not.toBeChecked());
    fireEvent.click(logger);
    await waitFor(() => expect(logger).toBeChecked());
    expect(state.roleSnippets).not.toContain('!pm.logger');
    // A separate editor may change a V1 permission without updating this component's role snapshot.
    state.roleSnippets.push('!pm.another-v1-only');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Allows to configure interface' }));
    await waitFor(() =>
      expect(state.setSystemSnippet).toHaveBeenCalledWith({
        filterByTk: 'admin',
        values: { snippet: 'ui.*', enabled: false },
      }),
    );
    await waitFor(() =>
      expect(onRoleChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ snippets: expect.arrayContaining(['!ui.*', '!pm.v1-only', '!pm.another-v1-only']) }),
      ),
    );
    expect(logger).toBeChecked();
    expect(state.roleSnippets).not.toContain('!pm.logger');
    expect(state.roleSnippets).not.toContain('ui.*');
  });

  it('synchronizes the complete saved snippet list including settings only registered in v1', async () => {
    state.settings = [{ key: 'logger', title: 'Logger', aclSnippet: 'pm.logger' }];
    state.roleSnippets = ['pm.*', '!pm.v1-only'];
    const onSnippetsChange = vi.fn();
    render(
      <PluginPermissionsTable
        active
        role={{ name: 'admin', title: 'Admin', snippets: ['pm.*'] }}
        onSnippetsChange={onSnippetsChange}
      />,
    );
    await waitFor(() => expect(onSnippetsChange).toHaveBeenCalledWith(['pm.*', '!pm.v1-only']));
    fireEvent.click(within(screen.getByTestId('row-logger')).getByRole('checkbox'));
    await waitFor(() => expect(onSnippetsChange).toHaveBeenLastCalledWith(['pm.*', '!pm.v1-only', '!pm.logger']));
  });
});
