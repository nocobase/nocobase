/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { lazy, Plugin } from '@nocobase/client';
import { NAMESPACE } from '../common/types';
const SqlListPage = lazy(() => import('../client-v2/pages/SqlListPage'));
export class PluginSqlManagerClient extends Plugin {
  async load() {
    this.app.pluginSettingsManager.add(NAMESPACE, {
      title: `{{t("SQL manager", { ns: "${NAMESPACE}" })}}`,
      icon: 'ConsoleSqlOutlined',
      Component: SqlListPage,
    });
  }
}
export default PluginSqlManagerClient;
