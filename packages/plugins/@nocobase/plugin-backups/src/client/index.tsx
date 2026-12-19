/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client';
import { BackupSettings } from './components/BackupSettings';
import { BackupsManagement } from './components/BackupsManagement';
import { NAMESPACE } from './constants';

export class PluginBackupsClient extends Plugin {
  async afterAdd() {}

  async beforeLoad() {}

  async load() {
    this.app.pluginSettingsManager.add(`${NAMESPACE}`, {
      title: this.t('Backup manager'),
      icon: 'CloudServerOutlined',
    });
    this.app.pluginSettingsManager.add(`${NAMESPACE}.list`, {
      title: this.t('Backup list'),
      icon: 'CloudServerOutlined',
      Component: BackupsManagement,
      aclSnippet: `pm.${NAMESPACE}.list`,
      aclSnippetAliases: [`pm.${NAMESPACE}`],
    });
    this.app.pluginSettingsManager.add(`${NAMESPACE}.settings`, {
      title: this.t('Settings'),
      icon: 'SettingOutlined',
      Component: BackupSettings,
      aclSnippet: `pm.${NAMESPACE}.settings`,
    });
  }
}

export default PluginBackupsClient;
