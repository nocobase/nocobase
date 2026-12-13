/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { ACLRolesCheckProvider, type Application } from '@nocobase/client-v2';
import PluginAclClientV2 from '../plugin';

describe('PluginAclClientV2', () => {
  it('registers the ACL settings page, system permission tab, and user-center model loader', async () => {
    const app = {
      i18n: {
        t: vi.fn((key: string) => key),
      },
      use: vi.fn(),
      pluginSettingsManager: {
        addMenuItem: vi.fn(),
        addPageTabItem: vi.fn(),
        setPluginSettingsLink: vi.fn(),
      },
      flowEngine: {
        registerModelLoaders: vi.fn(),
      },
    };
    const plugin = new PluginAclClientV2({}, app as unknown as Application);

    await plugin.load();

    expect(app.use).toHaveBeenCalledWith(ACLRolesCheckProvider);
    expect(app.pluginSettingsManager.addMenuItem).toHaveBeenCalledWith({
      key: 'users-permissions',
      title: 'Users & Permissions',
      isPinned: true,
      sort: 200,
      icon: 'TeamOutlined',
      showTabs: true,
    });
    expect(app.pluginSettingsManager.addPageTabItem).toHaveBeenCalledWith({
      menuKey: 'users-permissions',
      key: 'roles',
      title: 'Roles & Permissions',
      icon: 'LockOutlined',
      aclSnippet: 'pm.acl.roles',
      sort: 4,
      componentLoader: expect.any(Function),
    });
    expect(app.pluginSettingsManager.setPluginSettingsLink).toHaveBeenCalledWith('acl', 'users-permissions.roles');

    const permissionTabs = plugin.settingsUI.getPermissionsTabs({
      activeKey: 'general',
      activeRole: { name: 'admin', title: 'Admin' },
      currentUserRole: { name: 'root', title: 'Root' },
      onRoleChange: vi.fn(),
    });
    expect(permissionTabs).toContainEqual(
      expect.objectContaining({ key: 'general', label: 'System', sort: 10, componentLoader: expect.any(Function) }),
    );

    expect(app.flowEngine.registerModelLoaders).toHaveBeenCalledWith({
      UIEditorTopbarActionModel: {
        loader: expect.any(Function),
      },
      SwitchRoleItemModel: {
        extends: 'UserCenterItemModel',
        loader: expect.any(Function),
      },
    });
    const modelLoaders = app.flowEngine.registerModelLoaders.mock.calls[0][0];
    await expect(modelLoaders.UIEditorTopbarActionModel.loader()).resolves.toHaveProperty(
      'name',
      'UIEditorTopbarActionModel',
    );
    await expect(modelLoaders.SwitchRoleItemModel.loader()).resolves.toHaveProperty('default');
  });
});
