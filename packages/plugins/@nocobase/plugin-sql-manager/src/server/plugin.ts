/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/server';
import { createActions } from './actions';

export default class PluginSqlManagerServer extends Plugin {
  async load() {
    const actions = createActions(this.app);
    this.app.resourceManager.define({ name: 'sqlManager', only: Object.keys(actions), actions });
    // Viewing the catalog grants neither raw SQL execution nor role administration.
    this.app.acl.registerSnippet({ name: `pm.${this.name}`, actions: ['sqlManager:*'] });
    this.app.auditManager.registerActions(['sqlManager:update', 'sqlManager:destroy']);
  }
}
