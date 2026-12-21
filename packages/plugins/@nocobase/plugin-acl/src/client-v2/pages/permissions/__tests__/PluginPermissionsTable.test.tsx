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
  success: vi.fn(),
  setSystemSnippet: vi.fn(),
  setPluginPermissions: vi.fn(),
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
        resource: () => ({
          list: state.list,
          add: state.add,
          remove: state.remove,
          setSystemSnippet: state.setSystemSnippet,
          setPluginPermissions: state.setPluginPermissions,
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
    state.success.mockReset();
    state.list.mockImplementation(async () => ({ data: { data: [...state.roleSnippets] } }));
    state.add.mockImplementation(async ({ values }: { values: string[] }) => {
      state.roleSnippets = [...new Set([...state.roleSnippets, ...values])];
    });
    state.remove.mockImplementation(async ({ values }: { values: string[] }) => {
      state.roleSnippets = state.roleSnippets.filter((snippet) => !values.includes(snippet));
    });
    state.setPluginPermissions.mockReset();
    state.setSystemSnippet.mockReset();
    state.setSystemSnippet.mockImplementation(async ({ values }: { values: { snippet: string; enabled: boolean } }) => {
      state.roleSnippets = state.roleSnippets.filter(
        (snippet) => snippet !== values.snippet && snippet !== `!${values.snippet}`,
      );
      state.roleSnippets.push(values.enabled ? values.snippet : `!${values.snippet}`);
      return { data: { data: [...state.roleSnippets] } };
    });
  });

  it.each([['pm'], ['!pm'], ['pm', '!pm'], []].map((rules) => ({ rules })))(
    'excludes the install permission from the table and preserves $rules on bulk edits',
    async ({ rules }) => {
      state.settings = [
        { key: 'plugin-manager', title: 'Plugin manager', aclSnippet: 'pm' },
        { key: 'logger', title: 'Logger', aclSnippet: 'pm.logger' },
      ];
      state.aclSnippets = ['pm', 'pm.logger', 'pm'];
      const initial = ['pm.*', '!pm.offline', ...rules];
      state.roleSnippets = initial;
      render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: initial }} />);
      expect(screen.queryByTestId('row-plugin-manager')).toBeNull();
      const all = screen.getByRole('checkbox', { name: 'Allow access' });
      expect(all).toBeChecked();
      fireEvent.click(all);
      await waitFor(() => expect(all).not.toBeChecked());
      expect(state.roleSnippets).toEqual([...initial, '!pm.logger']);
      fireEvent.click(all);
      await waitFor(() => expect(all).toBeChecked());
      expect(state.roleSnippets).toEqual(initial);
      expect(state.setSystemSnippet).not.toHaveBeenCalled();
    },
  );

  it('edits UI templates as one permission for the row and bulk selection', async () => {
    const aclSnippet = 'pm.ui-templates.templates';
    state.settings = [
      {
        key: 'ui-templates',
        title: 'UI templates',
        aclSnippet,
        showTabs: true,
        children: [
          { key: 'ui-templates.block', title: 'Block templates', aclSnippet },
          { key: 'ui-templates.popup', title: 'Popup templates', aclSnippet },
        ],
      },
    ];
    state.aclSnippets = [aclSnippet, aclSnippet, aclSnippet];
    state.roleSnippets = ['pm.*', '!pm.other'];
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: state.roleSnippets }} />);
    const row = within(screen.getByTestId('row-ui-templates')).getByRole('checkbox');
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    fireEvent.click(row);
    await waitFor(() => expect(row).not.toBeChecked());
    expect(state.add).toHaveBeenCalledWith({ values: ['!' + aclSnippet] });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Allow access' }));
    await waitFor(() => expect(row).toBeChecked());
    expect(state.remove).toHaveBeenCalledWith({ values: ['!' + aclSnippet] });
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.other']);
  });

  it('derives the group from its children in either click order without writing a group exclusion', async () => {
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
    state.aclSnippets = ['pm.users-permissions', 'pm.users', 'pm.acl.roles'];
    const initial = ['pm.*', '!pm.user-data-sync', '!pm.other-plugin'];
    state.roleSnippets = initial;
    render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: initial }} />);

    const [parent, users, roles] = within(await screen.findByTestId('row-users-permissions')).getAllByRole('checkbox');
    const all = screen.getByRole('checkbox', { name: 'Allow access' });
    const values = ['!pm.users', '!pm.acl.roles'];
    expect(parent).toBeChecked();
    fireEvent.click(roles);
    await waitFor(() => expect(parent).not.toBeChecked());
    expect(users).toBeChecked();
    expect(state.roleSnippets).toEqual([...initial, '!pm.acl.roles']);

    fireEvent.click(parent);
    await waitFor(() => expect(parent).toBeChecked());
    expect(state.remove).toHaveBeenLastCalledWith({ values });
    expect(state.roleSnippets).toEqual(initial);

    fireEvent.click(parent);
    await waitFor(() => expect(users).not.toBeChecked());
    expect(roles).not.toBeChecked();
    expect(state.roleSnippets).toEqual([...initial, ...values]);

    fireEvent.click(roles);
    await waitFor(() => expect(roles).toBeChecked());
    expect(parent).not.toBeChecked();
    expect(users).not.toBeChecked();
    expect(state.roleSnippets).toEqual([...initial, '!pm.users']);

    fireEvent.click(users);
    await waitFor(() => expect(parent).toBeChecked());
    expect(all).toBeChecked();
    expect(state.roleSnippets).toEqual(initial);
  });

  it.each([
    ['pm.users-permissions', 'pm.users', 'pm.user-data-sync'],
    ['pm.auth', 'pm.auth.authenticators', 'pm.two-factor-authentication'],
    ['pm.notification', 'pm.notification.channels', 'pm.notification.templates'],
    ['pm.security', 'pm.security.token-policy', 'pm.password-policy.locked-users'],
    ['pm.app-supervisor', 'pm.app-supervisor.apps', 'pm.app-supervisor.environments'],
    ['pm.mail.setting', 'pm.email-manager.general', 'pm.email-manager.services'],
  ])(
    'preserves historical %s and inactive tab exclusions when toggling the only registered tab',
    async (group, active, inactive) => {
      state.settings = [
        {
          key: 'group',
          title: 'Settings',
          aclSnippet: group,
          children: [{ key: 'group.tab', title: 'Tab', aclSnippet: active }],
        },
      ];
      state.aclSnippets = [group, active];
      const initial = ['pm.*', '!' + group, '!' + inactive];
      state.roleSnippets = initial;
      render(<PluginPermissionsTable active role={{ name: 'admin', title: 'Admin', snippets: initial }} />);
      const all = screen.getByRole('checkbox', { name: 'Allow access' });
      const [parent, tab] = within(await screen.findByTestId('row-group')).getAllByRole('checkbox');
      expect(parent).toBeChecked();
      expect(all).toBeChecked();
      fireEvent.click(all);
      await waitFor(() => expect(tab).not.toBeChecked());
      expect(parent).not.toBeChecked();
      expect(state.roleSnippets).toEqual([...initial, '!' + active]);
      fireEvent.click(parent);
      await waitFor(() => expect(all).toBeChecked());
      expect(state.roleSnippets).toEqual(initial);
    },
  );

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

  it.each(['ai', 'backups', 'version-control'])(
    'keeps the %s parent and the saved tab permissions in sync',
    async (group) => {
      const parentKey = 'pm.' + group;
      const children = ['first', 'second'].map((key) => ({ key, title: key, aclSnippet: parentKey + '.' + key }));
      state.settings = [{ key: group, title: group, aclSnippet: parentKey, children }];
      const initial = ['pm.*', '!pm.inactive'];
      state.roleSnippets = [...initial];
      render(<PluginPermissionsTable active role={{ name: 'editor', title: 'Editor', snippets: initial }} />);
      const [parent, first, second] = within(await screen.findByTestId('row-' + group)).getAllByRole('checkbox');
      fireEvent.click(first);
      await waitFor(() => expect(parent).not.toBeChecked());
      expect(second).toBeChecked();
      fireEvent.click(second);
      await waitFor(() => expect(second).not.toBeChecked());
      expect(parent).not.toBeChecked();

      fireEvent.click(parent);
      await waitFor(() => expect(parent).toBeChecked());
      fireEvent.click(parent);
      await waitFor(() => expect(first).not.toBeChecked());
      expect(state.roleSnippets).toContain('!' + parentKey);
      fireEvent.click(first);
      await waitFor(() => expect(first).toBeChecked());
      expect(state.roleSnippets).toEqual([...initial, '!' + children[1].aclSnippet]);
      expect(parent).not.toBeChecked();
      expect(second).not.toBeChecked();
      fireEvent.click(second);
      await waitFor(() => expect(parent).toBeChecked());
      expect(state.roleSnippets).toEqual(initial);
    },
  );

  it('reloads the saved tabs after a conflict while replacing a legacy group exclusion', async () => {
    const children = ['list', 'settings'].map((key) => ({ key, title: key, aclSnippet: 'pm.backups.' + key }));
    state.settings = [{ key: 'backups', title: 'Backups', aclSnippet: 'pm.backups', children }];
    state.roleSnippets = ['pm.*', '!pm.backups'];
    state.setPluginPermissions.mockRejectedValueOnce(new Error('Conflict'));
    render(<PluginPermissionsTable active role={{ name: 'editor', title: 'Editor', snippets: state.roleSnippets }} />);
    const [parent, list, settings] = within(await screen.findByTestId('row-backups')).getAllByRole('checkbox');
    await waitFor(() => expect(state.list).toHaveBeenCalledTimes(1));
    expect(settings).not.toBeChecked();
    state.roleSnippets = ['pm.*', '!pm.backups.list'];
    fireEvent.click(list);
    await waitFor(() => expect(settings).toBeChecked());
    expect(parent).not.toBeChecked();
    expect(list).not.toBeChecked();
    expect(state.setPluginPermissions).toHaveBeenCalledTimes(1);
    expect(state.remove).not.toHaveBeenCalled();
    expect(state.success).not.toHaveBeenCalled();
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
