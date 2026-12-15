/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Application } from '@nocobase/client-v2';

class MockAclPlugin {
  rolesManager = {
    add: vi.fn(),
  };
}

function createApp(hasUsersPermissions = true, aclPlugin = new MockAclPlugin()) {
  return {
    i18n: {
      t: vi.fn((key: string) => key),
    },
    pm: {
      get: vi.fn(() => aclPlugin),
    },
    pluginSettingsManager: {
      has: vi.fn(() => hasUsersPermissions),
      addMenuItem: vi.fn(),
      addPageTabItem: vi.fn(),
      setPluginSettingsLink: vi.fn(),
    },
  };
}

describe('PluginDepartmentsClientV2', () => {
  it('registers departments settings under an existing users-permissions menu', async () => {
    const { default: PluginDepartmentsClientV2 } = await import('../plugin');
    const aclPlugin = new MockAclPlugin();
    const app = createApp(true, aclPlugin);
    const plugin = new PluginDepartmentsClientV2({}, app as unknown as Application);

    await plugin.load();

    expect(app.pluginSettingsManager.addMenuItem).not.toHaveBeenCalled();
    expect(app.pluginSettingsManager.addPageTabItem).toHaveBeenCalledWith({
      menuKey: 'users-permissions',
      key: 'departments',
      title: 'Departments',
      icon: 'ApartmentOutlined',
      sort: 3,
      aclSnippet: 'pm.departments',
      componentLoader: expect.any(Function),
    });
    expect(app.pluginSettingsManager.setPluginSettingsLink).toHaveBeenCalledWith(
      'departments',
      'users-permissions.departments',
    );
    expect(aclPlugin.rolesManager.add).toHaveBeenCalledWith('departments', {
      title: 'Departments',
      sort: 20,
      componentLoader: expect.any(Function),
    });
  });

  it('creates the shared users-permissions menu when ACL has not registered it yet', async () => {
    const { default: PluginDepartmentsClientV2 } = await import('../plugin');
    const app = createApp(false);
    const plugin = new PluginDepartmentsClientV2({}, app as unknown as Application);

    await plugin.load();

    expect(app.pluginSettingsManager.addMenuItem).toHaveBeenCalledWith({
      key: 'users-permissions',
      title: 'Users & Permissions',
      isPinned: true,
      sort: 200,
      icon: 'TeamOutlined',
    });
  });
});
