/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client-v2';

export class PluginActionImportClient extends Plugin {
  async load() {
    this.app.flowEngine.registerModelLoaders({
      ImportActionModel: {
        extends: 'ActionModel',
        loader: () => import('./ImportActionModel'),
      },
    });
  }
}

export { getTemplateHeaderRowNumber } from '../common/template-layout';
export { buildImportFieldOptions } from './buildImportFieldOptions';
export { ImportActionModel } from './ImportActionModel';
export default PluginActionImportClient;
