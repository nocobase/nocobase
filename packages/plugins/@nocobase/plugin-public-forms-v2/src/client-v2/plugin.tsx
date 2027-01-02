/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { type Application, Plugin } from '@nocobase/client-v2';
import { NAMESPACE, ROUTE_NAME } from '../common/constants';
import { PreviousFormLink, previousFormPath } from './components/PreviousFormLink';
import { registerModels } from './modelLoaders';

const ACL_SNIPPET = `pm.${NAMESPACE}`;

export class PluginPublicFormsV2Client extends Plugin<Record<string, never>, Application> {
  async load() {
    registerModels(this.flowEngine);
    const title = this.app.i18n.t('Public forms', { ns: NAMESPACE });

    this.pluginSettingsManager.addMenuItem({
      key: NAMESPACE,
      title,
      icon: 'FormOutlined',
      aclSnippet: ACL_SNIPPET,
    });
    this.pluginSettingsManager.addPageTabItem({
      menuKey: NAMESPACE,
      key: 'index',
      title,
      aclSnippet: ACL_SNIPPET,
      componentLoader: () => import('./pages/FormListPage'),
    });
    this.pluginSettingsManager.addPageTabItem({
      menuKey: NAMESPACE,
      key: ':name',
      title: false,
      hidden: true,
      aclSnippet: ACL_SNIPPET,
      componentLoader: () => import('./pages/FormDetailPage'),
    });
    this.app.router.add(`${ROUTE_NAME}-previous-link`, {
      path: previousFormPath,
      skipAuthCheck: true,
      Component: PreviousFormLink,
    });
    this.app.router.add(ROUTE_NAME, {
      path: `/${ROUTE_NAME}/:name`,
      skipAuthCheck: true,
      componentLoader: () => import('./pages/VisitorPage'),
    });
  }
}

export default PluginPublicFormsV2Client;
