/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { type Application, Plugin } from '@nocobase/client-v2';
import { NAMESPACE } from '../common/types';

export class PluginSqlManagerClientV2 extends Plugin<Record<string, never>, Application> {
  async load() {
    const title = this.app.i18n.t('SQL manager', { ns: NAMESPACE });
    this.pluginSettingsManager.addMenuItem({
      key: NAMESPACE,
      title,
      icon: 'ConsoleSqlOutlined',
      aclSnippet: `pm.${NAMESPACE}`,
    });
    this.pluginSettingsManager.addPageTabItem({
      menuKey: NAMESPACE,
      key: 'index',
      title,
      aclSnippet: `pm.${NAMESPACE}`,
      componentLoader: () => import('./pages/SqlListPage'),
    });
  }
}

export default PluginSqlManagerClientV2;
