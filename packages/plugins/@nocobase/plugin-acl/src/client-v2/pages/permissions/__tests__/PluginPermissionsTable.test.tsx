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
  aclSnippetAliases?: string[];
};

const state = vi.hoisted(() => ({
  settings: [] as TestSettingsPage[],
  aclSnippets: [] as string[],
  roleSnippets: [] as string[],
  save: vi.fn(),
  list: vi.fn(),
  listEnabled: vi.fn(),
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
        (columns[1] as { title: React.ReactNode }).title,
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
          listEnabled: state.listEnabled,
          setPluginPermissions: state.save,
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
    state.save.mockReset();
    state.list.mockReset();
    state.listEnabled.mockReset().mockResolvedValue({ data: { data: [] } });
    state.success.mockReset();
    state.list.mockImplementation(async () => ({ data: { data: [...state.roleSnippets] } }));
    state.save.mockImplementation(
      async ({ values }: { values: { add: string[]; remove: string[]; expected: string[] } }) => {
        expect(values.expected).toEqual(state.roleSnippets.filter((value) => value.startsWith('!pm.')));
        state.roleSnippets = [...state.roleSnippets.filter((s) => !values.remove.includes(s)), ...values.add];
      },
    );
    state.setSystemSnippet.mockReset();
    state.setSystemSnippet.mockImplementation(async ({ values }: { values: { snippet: string; enabled: boolean } }) => {
      state.roleSnippets = state.roleSnippets.filter(
        (snippet) => snippet !== values.snippet && snippet !== `!${values.snippet}`,
      );
      state.roleSnippets.push(values.enabled ? values.snippet : `!${values.snippet}`);
      return { data: { data: [...state.roleSnippets] } };
    });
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
    await waitFor(() => expect(within(routesRow).getByRole('checkbox')).toBeEnabled());
    fireEvent.click(within(routesRow).getByRole('checkbox'));

    await waitFor(() => {
      expect(state.save).toHaveBeenCalledWith({
        filterByTk: 'admin',
        values: { add: ['!pm.routes'], remove: [], expected: [] },
      });
    });
  });

  const checkbox = (key: string) => within(screen.getByTestId(`row-${key}`)).getAllByRole('checkbox')[0];
  const renderTable = async () => {
    render(<PluginPermissionsTable active role={{ name: 'editor', title: 'Editor', snippets: state.roleSnippets }} />);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Allow access' })).toBeEnabled());
  };
  const toggle = async (key: string) => {
    const calls = state.success.mock.calls.length;
    fireEvent.click(checkbox(key));
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(calls + 1));
  };

  it('links a same-title child to its parent without enabling siblings of a legacy denied menu', async () => {
    state.settings = [
      {
        key: 'ai',
        title: 'AI employees',
        aclSnippet: 'pm.ai',
        children: [
          { key: 'ai.employees', title: 'AI employees', aclSnippet: 'pm.ai.employees' },
          { key: 'ai.settings', title: 'Settings', aclSnippet: 'pm.ai.settings' },
        ],
      },
      { key: 'other', title: 'Other', aclSnippet: 'pm.other' },
    ];
    const unregistered = ['!pm.ai.llm-services', '!pm.ai.mcp-settings', '!pm.ai.knowledgeBase', '!pm.ai.vectorStore'];
    state.roleSnippets = ['pm.*', '!pm.ai', '!pm.v1-only', 'custom'];
    await renderTable();
    expect(checkbox('ai.employees')).not.toBeChecked();
    expect(checkbox('ai.settings')).not.toBeChecked();
    await toggle('ai.employees');
    expect(state.save).toHaveBeenCalledTimes(1);
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only', 'custom', '!pm.ai.ai-settings', ...unregistered]);
    expect(checkbox('ai')).toBePartiallyChecked();
    expect(checkbox('ai.employees')).toBeChecked();
    expect(checkbox('ai.settings')).not.toBeChecked();
    await toggle('ai.settings');
    expect(checkbox('ai')).toBeChecked();
    await toggle('ai.employees');
    expect(checkbox('ai')).toBePartiallyChecked();
    await toggle('ai.settings');
    expect(checkbox('ai')).not.toBeChecked();
    expect(checkbox('ai')).not.toBePartiallyChecked();
    expect(state.roleSnippets).toEqual(expect.arrayContaining(['!pm.ai', '!pm.ai.ai-employees', '!pm.ai.ai-settings']));
    expect(checkbox('other')).toBeChecked();
    await toggle('ai');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only', 'custom', ...unregistered]);
  });

  it('keeps select-all and individual toggles in sync for folded index pages and hidden tabs', async () => {
    state.settings = [
      {
        key: 'api-keys',
        title: 'API keys',
        aclSnippet: 'pm.api-keys.configuration',
        children: [{ key: 'api-keys.index', title: 'API keys', aclSnippet: 'pm.api-keys.index' }],
      },
      {
        key: 'data',
        title: 'Data',
        aclSnippet: 'pm.data*',
        showTabs: false,
        children: [{ key: 'data.main', title: 'Main', aclSnippet: 'pm.data' }],
      },
    ];
    state.roleSnippets = ['pm.*', '!pm.v1-only'];
    await renderTable();
    const all = screen.getByRole('checkbox', { name: 'Allow access' });
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    fireEvent.click(all);
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
    const denials = ['!pm.api-keys.configuration', '!pm.data*', '!pm.data'];
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only', ...denials]);
    await toggle('api-keys');
    expect(all).toBePartiallyChecked();
    expect(state.roleSnippets).not.toContain('!pm.api-keys.index');
    await toggle('data');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only']);
    expect(all).toBeChecked();
    await toggle('api-keys');
    await toggle('data');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only', ...denials]);
    fireEvent.click(all);
    await waitFor(() => expect(all).toBeChecked());
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only']);
  });

  it('can edit the classic mobile permission when only /m is installed', async () => {
    state.listEnabled.mockResolvedValue({ data: { data: [{ packageName: '@nocobase/plugin-mobile' }] } });
    state.roleSnippets = ['pm.*', '!pm.mobile-client', '!pm.mobile'];
    await renderTable();
    expect(await screen.findByText('Mobile')).toBeInTheDocument();
    expect(checkbox('mobile')).not.toBeChecked();
    await toggle('mobile');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.mobile-client']);
  });

  it('ignores the retired client and a classic mobile plugin with its entry disabled', async () => {
    state.listEnabled.mockResolvedValue({
      data: {
        data: [
          { packageName: '@nocobase/plugin-mobile-client' },
          { packageName: '@nocobase/plugin-mobile', options: { deprecated: true } },
        ],
      },
    });
    state.settings = [{ key: 'logger', title: 'Logger', aclSnippet: 'pm.logger.logger' }];
    await renderTable();
    expect(screen.queryByTestId('row-mobile')).not.toBeInTheDocument();
    await toggle('logger');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.logger.logger']);
  });

  it('lists enabled classic permissions once alongside V2 entries and includes them in bulk saves', async () => {
    state.settings = [
      { key: 'mobile', title: 'Mobile', aclSnippet: 'pm.mobile' },
      { key: 'charts', title: 'Native charts', aclSnippet: 'pm.charts.queries' },
    ];
    const plugins = [
      'mobile',
      'mobile-client',
      'charts',
      'backup-restore',
      'multi-app-manager',
      'multi-app',
      'block-template',
    ];
    state.listEnabled.mockResolvedValue({
      data: { data: plugins.map((name) => ({ packageName: '@nocobase/plugin-' + name })) },
    });
    const preserved = ['pm.*', '!pm.mobile-client', '!pm.mobile-client.app', '!pm.other'];
    state.roleSnippets = [...preserved, '!pm.ui-templates.reference-v1'];
    await renderTable();
    expect(state.listEnabled).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('checkbox')).toHaveLength(8);
    expect(screen.getByText('Native charts')).toBeInTheDocument();
    expect(screen.getByText('Backup & Restore')).toBeInTheDocument();
    expect(checkbox('ui-templates.reference-v1')).not.toBeChecked();
    expect(checkbox('ui-templates.inherited-v1')).toBeChecked();
    expect(screen.queryByTestId('row-mobile-client')).not.toBeInTheDocument();
    await toggle('ui-templates.reference-v1');
    expect(state.roleSnippets).toEqual(preserved);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Allow access' }));
    await waitFor(() => expect(checkbox('mobile')).not.toBeChecked());
    expect(new Set(state.roleSnippets)).toEqual(
      new Set([
        ...preserved,
        '!pm.mobile',
        '!pm.charts.queries',
        '!pm.backup-restore',
        '!pm.multi-app-manager.applications',
        '!pm.multi-app.applications',
        '!pm.ui-templates.reference-v1',
        '!pm.ui-templates.inherited-v1',
      ]),
    );
    expect(state.settings).toHaveLength(2);
  });

  it('preserves disabled classic plugin rules until the plugin is enabled again', async () => {
    state.settings = [{ key: 'mobile', title: 'Mobile', aclSnippet: 'pm.mobile' }];
    state.roleSnippets = ['pm.*', '!pm.backup-restore'];
    await renderTable();
    expect(screen.queryByTestId('row-backup-restore')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Allow access' }));
    await waitFor(() => expect(checkbox('mobile')).not.toBeChecked());
    expect(state.roleSnippets).toContain('!pm.backup-restore');
    cleanup();
    state.listEnabled.mockResolvedValue({ data: { data: [{ packageName: '@nocobase/plugin-backup-restore' }] } });
    await renderTable();
    expect(checkbox('backup-restore')).not.toBeChecked();
    await toggle('backup-restore');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.mobile']);
  });

  it('guards bulk changes and drops stale classic rows when plugin discovery fails', async () => {
    state.settings = [{ key: 'logger', title: 'Logger', aclSnippet: 'pm.logger.logger' }];
    state.listEnabled.mockResolvedValueOnce({ data: { data: [{ packageName: '@nocobase/plugin-charts' }] } });
    const role = { name: 'editor', title: 'Editor', snippets: state.roleSnippets };
    const { rerender } = render(<PluginPermissionsTable active role={role} />);
    await waitFor(() => expect(checkbox('charts')).toBeEnabled());
    rerender(<PluginPermissionsTable active={false} role={role} />);
    state.listEnabled.mockRejectedValue(new Error('offline'));
    rerender(<PluginPermissionsTable active role={role} />);
    await waitFor(() => expect(screen.queryByTestId('row-charts')).not.toBeInTheDocument());
    expect(checkbox('logger')).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Allow access' })).toBeDisabled();
    expect(state.save).not.toHaveBeenCalled();
  });

  it('clears both historical detail restrictions when explicitly reauthorizing public forms', async () => {
    state.settings = [{ key: 'public-forms', title: 'Public forms', aclSnippet: 'pm.public-forms' }];
    state.roleSnippets = ['pm.*', '!pm.public-forms/:name', '!pm.public-forms.:name', '!pm.other'];
    await renderTable();
    expect(checkbox('public-forms')).toBePartiallyChecked();
    expect(screen.getByRole('checkbox', { name: 'Allow access' })).toBePartiallyChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Allow access' }));
    await waitFor(() => expect(checkbox('public-forms')).toBeChecked());
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.other']);
    await toggle('public-forms');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.other', '!pm.public-forms']);
  });

  it('keeps the shared list permission visible when another tab has an independent permission', async () => {
    state.settings = [
      {
        key: 'backups',
        title: 'Backup manager',
        aclSnippet: 'pm.backups',
        children: [
          { key: 'backups.list', title: 'List', aclSnippet: 'pm.backups' },
          { key: 'backups.settings', title: 'Settings', aclSnippet: 'pm.backups.settings' },
        ],
      },
    ];
    await renderTable();
    await toggle('backups.settings');
    expect(checkbox('backups')).toBePartiallyChecked();
    expect(checkbox('backups.list')).toBeChecked();
    await toggle('backups.list');
    expect(checkbox('backups')).not.toBePartiallyChecked();
    expect(checkbox('backups')).not.toBeChecked();
    await toggle('backups.settings');
    expect(checkbox('backups.list')).not.toBeChecked();
    expect(checkbox('backups')).toBePartiallyChecked();
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.backups.list']);
    await toggle('backups.settings');
    expect(checkbox('backups.settings')).not.toBeChecked();
    expect(new Set(state.roleSnippets)).toEqual(new Set(['pm.*', '!pm.backups.list', '!pm.backups.settings']));
  });

  it('honors legacy exclusions and removes them only when granting that permission', async () => {
    state.settings = [
      {
        key: 'ai',
        title: 'AI',
        aclSnippet: 'pm.ai',
        children: [
          {
            key: 'employees',
            title: 'Employees',
            aclSnippet: 'pm.ai.employees',
            aclSnippetAliases: ['pm.ai.ai-employees'],
          },
          { key: 'settings', title: 'Settings', aclSnippet: 'pm.ai.settings' },
        ],
      },
    ];
    state.roleSnippets = ['pm.*', '!pm.ai.ai-employees', '!pm.v1-only'];
    await renderTable();
    expect(checkbox('employees')).not.toBeChecked();
    expect(checkbox('ai')).toBePartiallyChecked();
    await toggle('employees');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.v1-only']);
    expect(checkbox('ai')).toBeChecked();
  });

  it('refreshes after a stale save without reporting success or overwriting a newer selection', async () => {
    state.settings = [{ key: 'logger', title: 'Logger', aclSnippet: 'pm.logger' }];
    state.roleSnippets = ['pm.*'];
    await renderTable();
    state.save.mockImplementationOnce(async () => {
      state.roleSnippets = ['pm.*', '!pm.logger.index', '!pm.classic-only'];
      throw new Error('stale edit');
    });
    fireEvent.click(checkbox('logger'));
    await waitFor(() => expect(checkbox('logger')).not.toBeChecked());
    expect(state.success).not.toHaveBeenCalled();
    await toggle('logger');
    expect(state.roleSnippets).toEqual(['pm.*', '!pm.classic-only']);
  });

  it('shows a conflicting legacy install switch as disabled until explicitly restored', async () => {
    state.settings = [
      { key: 'plugin-manager', title: 'Plugin manager', aclSnippet: 'pm' },
      { key: 'logger', title: 'Logger', aclSnippet: 'pm.logger' },
    ];
    state.roleSnippets = ['pm.*', 'pm', '!pm'];
    render(
      <SystemPermissionsTab
        activeKey="general"
        activeRole={{ name: 'editor', title: 'Editor', snippets: state.roleSnippets }}
        currentUserRole={null}
        onRoleChange={vi.fn()}
      />,
    );
    const install = screen.getByRole('checkbox', { name: 'Allows to install, activate, disable plugins' });
    expect(install).not.toBeChecked();
    await waitFor(() => expect(checkbox('logger')).toBeEnabled());
    expect(checkbox('plugin-manager')).toBeDisabled();
    fireEvent.click(install);
    await waitFor(() => expect(install).toBeChecked());
    await waitFor(() => expect(checkbox('plugin-manager')).toBeChecked());
    expect(state.roleSnippets).not.toContain('!pm');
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
    await waitFor(() =>
      expect(onSnippetsChange).toHaveBeenLastCalledWith(['pm.*', '!pm.v1-only', '!pm.logger.logger']),
    );
  });
});
