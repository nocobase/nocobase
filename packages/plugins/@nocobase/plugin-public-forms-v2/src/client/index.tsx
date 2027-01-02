/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { lazy, Plugin } from '@nocobase/client';
import { registerModels } from '../client-v2/modelLoaders';
import { NAMESPACE, ROUTE_NAME } from '../common/constants';
import { PreviousFormLink, previousFormPath } from '../client-v2/components/PreviousFormLink';

const FormListPage = lazy(() => import('../client-v2/pages/FormListPage'));
const FormDetailPage = lazy(() => import('../client-v2/pages/FormDetailPage'));
const VisitorPage = lazy(() => import('../client-v2/pages/VisitorPage'));

const TITLE = `{{t("Public forms", { ns: "${NAMESPACE}" })}}`;

export class PluginPublicFormsV2ClassicClient extends Plugin {
  async load() {
    registerModels(this.flowEngine);
    this.app.router.add(`${ROUTE_NAME}-previous-link`, {
      path: previousFormPath,
      skipAuthCheck: true,
      Component: PreviousFormLink,
    });
    this.app.router.add(ROUTE_NAME, {
      path: `/${ROUTE_NAME}/:name`,
      Component: VisitorPage,
      skipAuthCheck: true,
    });
    this.app.pluginSettingsManager.add(NAMESPACE, {
      title: TITLE,
      icon: 'FormOutlined',
      Component: FormListPage,
    });
    this.app.pluginSettingsManager.add(`${NAMESPACE}/:name`, {
      title: TITLE,
      pluginKey: NAMESPACE,
      aclSnippet: `pm.${NAMESPACE}`,
      isTopLevel: false,
      Component: FormDetailPage,
    });
  }
}

export default PluginPublicFormsV2ClassicClient;
