/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client-v2';
import { filePreviewTypes, wrapWithModalPreviewer } from '@nocobase/plugin-file-manager/client-v2';
import { getCachedConfig } from '../shared/config';
import { shouldPreviewFile, type OfficePreviewFile } from '../shared/filePreview';
import { OfficeInlinePreviewer } from './OfficeInlinePreviewer';

export const SETTINGS_MENU_KEY = 'file-previewer-pro';
export const SETTINGS_ACL_SNIPPET = 'pm.file-previewer-pro.configuration';

export class PluginFilePreviewerOfficeClientV2 extends Plugin {
  async load() {
    // Settings are loaded lazily by the previewer (see `usePreviewerConfig`); loading them here would run before
    // sign-in, when the settings resource is not readable yet.

    this.registerSettings();

    filePreviewTypes.add({
      match: (file: OfficePreviewFile) => shouldPreviewFile(file, getCachedConfig()),
      Previewer: wrapWithModalPreviewer(OfficeInlinePreviewer),
    });
  }

  /**
   * Register the settings page through the v2 `pluginSettingsManager`. `app.flowEngine`/`SchemaComponent` based
   * registration from the v1 client is not available here, so v2 uses a menu item plus a page tab item.
   */
  private registerSettings() {
    const menuKey = SETTINGS_MENU_KEY;

    this.pluginSettingsManager.addMenuItem({
      key: menuKey,
      title: this.t('File Previewer Pro'),
      icon: 'FileTextOutlined',
      aclSnippet: SETTINGS_ACL_SNIPPET,
    });

    this.pluginSettingsManager.addPageTabItem({
      menuKey,
      key: 'index',
      title: this.t('Configuration'),
      aclSnippet: SETTINGS_ACL_SNIPPET,
      componentLoader: () => import('./SettingsPage'),
    });

    // Make the "Settings" entry in the plugin manager list point at this page.
    this.pluginSettingsManager.setPluginSettingsLink('file-previewer-pro', `${menuKey}.index`);
  }
}

export default PluginFilePreviewerOfficeClientV2;
