/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { RolesManagerContext, type Role } from '../../RolesManagerProvider';
import { PluginPermissions } from '../PluginPermissions';

const api = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn(), setPluginPermissions: vi.fn() }));
const getPlugin = vi.hoisted(() => vi.fn());
const settings = vi.hoisted(() => ({ getList: vi.fn(), getAclSnippets: vi.fn() }));
vi.mock('@nocobase/client', () => ({
  useApp: () => ({ pluginSettingsManager: settings, pm: { get: getPlugin } }),
  useAPIClient: () => ({ resource: () => api }),
  useRequest: () => ({ refresh: vi.fn() }),
  useCompile: () => (value: string) => value,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

afterEach(() => {
  cleanup();
  getPlugin.mockReset();
  vi.clearAllMocks();
});

function renderTable(snippets: string[], registered = ['pm', 'pm.mobile']) {
  settings.getAclSnippets.mockReturnValue(registered);
  settings.getList.mockReturnValue(registered.map((key) => ({ key, title: key, aclSnippet: key })));
  const role = { name: 'editor', snippets } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
  return within(screen.getByRole('columnheader', { name: 'Accessible' })).getByRole('checkbox');
}

const savedExclusions = ['!pm.mobile-client', '!pm.mobile-client.interface', '!pm.mobile-client.app'];

it.each([
  { name: 'only unregistered exclusions', rules: ['pm', ...savedExclusions], checked: true },
  { name: 'plugin manager disabled', rules: ['!pm'], checked: true },
  { name: 'plugin manager excluded by its row', rules: ['pm', '!pm', ...savedExclusions], checked: true },
  { name: 'mobile disabled', rules: ['pm', '!pm.mobile', ...savedExclusions], checked: false },
])('uses registered permissions for Select all with $name', async ({ rules, checked }) => {
  const all = renderTable(['pm.*', ...rules]);
  expect(all).toHaveProperty('checked', checked);
  fireEvent.click(all);
  await waitFor(() => expect(checked ? api.add : api.remove).toHaveBeenCalledWith({ values: ['!pm.mobile'] }));
});

it('disables bulk selection when only the install permission is registered', () => {
  expect(renderTable(['pm.*', 'pm'], ['pm'])).toBeDisabled();
  expect(screen.queryByText('pm')).toBeNull();
});

it('counts a saved exclusion again when its plugin is registered', async () => {
  const all = renderTable(['pm.*', 'pm', ...savedExclusions], ['pm', 'pm.mobile', 'pm.mobile-client']);
  expect(all).toHaveProperty('checked', false);
  fireEvent.click(all);
  await waitFor(() => expect(api.remove).toHaveBeenCalledWith({ values: ['!pm.mobile', '!pm.mobile-client'] }));
});

it('requires the system permission even if no registered entry is excluded', () => {
  expect(renderTable(['!pm.*', 'pm'])).toHaveProperty('checked', false);
});

describe('Settings groups', () => {
  function renderGroup(snippets: string[]) {
    const children = [
      { key: 'users-permissions.users', title: 'Users', aclSnippet: 'pm.users' },
      { key: 'users-permissions.roles', title: 'Roles', aclSnippet: 'pm.acl.roles' },
    ];
    settings.getList.mockReturnValue([
      { key: 'users-permissions', title: 'Group', aclSnippet: 'pm.users-permissions', children },
    ]);
    settings.getAclSnippets.mockReturnValue(['pm', 'pm.users-permissions', 'pm.users', 'pm.acl.roles']);
    const role = { name: 'editor', snippets } as Role;
    render(
      <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
        <PluginPermissions active />
      </RolesManagerContext.Provider>,
    );
    const checkbox = (name: string) => within(screen.getByText(name).closest('tr')).getByRole('checkbox');
    return { parent: checkbox('Group'), all: checkbox('Accessible'), users: checkbox('Users') };
  }

  it.each([[], ['!pm.users-permissions']].map((extra) => ({ extra })))(
    'selects only registered children from a partial group with $extra',
    ({ extra }) => {
      const { parent, all, users } = renderGroup(['pm.*', ...extra, '!pm.acl.roles', '!pm.user-data-sync']);
      expect(parent).not.toBeChecked();
      expect(all).not.toBeChecked();
      expect(users).toBeChecked();
      fireEvent.click(parent);
      expect(api.remove).toHaveBeenCalledWith({ values: ['!pm.users', '!pm.acl.roles'] });
    },
  );

  it('ignores an old group exclusion when all children are enabled, including in the header', () => {
    const { parent, all } = renderGroup(['pm.*', '!pm.users-permissions', '!pm.user-data-sync']);
    expect(parent).toBeChecked();
    expect(all).toBeChecked();
    fireEvent.click(all);
    expect(api.add).toHaveBeenCalledWith({ values: ['!pm.users', '!pm.acl.roles'] });
  });
});

it.each([true, false])('uses only currently registered tabs for a new group (extra tabs enabled = %s)', (enabled) => {
  const children = ['a', 'b', 'c']
    .slice(0, enabled ? 3 : 1)
    .map((key) => ({ key, title: key, aclSnippet: 'pm.' + key }));
  const group = { key: 'custom', title: 'Custom', aclSnippet: 'pm.custom', children };
  settings.getList.mockReturnValue([group]);
  settings.getAclSnippets.mockReturnValue([group.aclSnippet, ...children.map((child) => child.aclSnippet)]);
  const role = { name: 'editor', snippets: ['pm.*', '!pm.custom', '!pm.b', '!pm.c'] } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
  const parent = within(screen.getByText('Custom').closest('tr')).getByRole('checkbox');
  expect(parent).toHaveProperty('checked', !enabled);
  expect(screen.getByRole('columnheader', { name: 'Accessible' }).querySelector('input')).toHaveProperty(
    'checked',
    !enabled,
  );
  fireEvent.click(parent);
  expect(enabled ? api.remove : api.add).toHaveBeenCalledWith({ values: children.map((c) => '!' + c.aclSnippet) });
});

it('opens only the requested backup tab when a role has a parent exclusion alone', async () => {
  const children = [
    { key: 'backups.list', title: 'List', aclSnippet: 'pm.backups.list' },
    { key: 'backups.settings', title: 'Settings', aclSnippet: 'pm.backups.settings' },
  ];
  settings.getList.mockReturnValue([{ key: 'backups', title: 'Backups', aclSnippet: 'pm.backups', children }]);
  settings.getAclSnippets.mockReturnValue(['pm.backups', ...children.map((child) => child.aclSnippet)]);
  const role = { name: 'editor', snippets: ['pm.*', '!pm.backups', '!pm.inactive', '!pm'] } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
  const list = within(screen.getByText('List').closest('tr')).getByRole('checkbox');
  expect(list).not.toBeChecked();
  fireEvent.click(list);
  expect(api.setPluginPermissions).toHaveBeenCalledWith({
    filterByTk: 'editor',
    values: {
      expected: ['!pm.backups', '!pm.inactive'],
      add: ['!pm.backups.settings'],
      remove: ['!pm.backups', '!pm.backups.list'],
    },
  });
  expect(api.remove).not.toHaveBeenCalled();
});

describe('Mobile permission in Classic', () => {
  beforeEach(() => {
    getPlugin.mockImplementation((name: string) => name === '@nocobase/plugin-ui-layout' && {});
  });

  it('includes the V2 mobile permission when clearing all without a classic mobile entry', async () => {
    const registered = ['pm.routes'];
    const all = renderTable(['pm.*', '!pm.vendor'], registered);
    expect(all).toHaveProperty('checked', true);
    expect(screen.getByText('Mobile')).toBeTruthy();
    fireEvent.click(all);
    await waitFor(() => expect(api.add).toHaveBeenCalledWith({ values: ['!pm.routes', '!pm.mobile'] }));
    expect(registered).toEqual(['pm.routes']);
  });

  it('reflects a saved V2 exclusion and restores only mobile from its row', async () => {
    const all = renderTable(['pm.*', '!pm.mobile', '!pm.vendor'], ['pm.routes']);
    const mobile = within(screen.getByText('Mobile').closest('tr')).getByRole('checkbox');
    expect(all).toHaveProperty('checked', false);
    expect(mobile).toHaveProperty('checked', false);
    fireEvent.click(mobile);
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith({ values: ['!pm.mobile'] }));
  });

  it('keeps a single permission when classic mobile is registered', async () => {
    const all = renderTable(['pm.*', '!pm.mobile'], ['pm.mobile']);
    expect(screen.queryByText('Mobile')).toBeNull();
    expect(screen.getByText('pm.mobile')).toBeTruthy();
    fireEvent.click(all);
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith({ values: ['!pm.mobile'] }));
  });

  it('leaves stored exclusions alone when neither mobile entry is available', async () => {
    getPlugin.mockReturnValue(undefined);
    const all = renderTable(['pm.*', '!pm.mobile'], ['pm.routes']);
    expect(screen.queryByText('Mobile')).toBeNull();
    expect(all).toHaveProperty('checked', true);
    fireEvent.click(all);
    await waitFor(() => expect(api.add).toHaveBeenCalledWith({ values: ['!pm.routes'] }));
  });
});
