/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { ACLRole } from '@nocobase/acl';
import { createTemplate, listConfigured, updateTemplate } from './actions/manage';
import { Plugin } from '@nocobase/server';
import { destroy, link, saveSchema } from './actions';
import { templateDataMiddleware } from './middlewares/templateData';

export class PluginBlockTemplateServer extends Plugin {
  beforeLoad() {
    const manageTemplates = 'pm.ui-templates.inherited-v1';
    const configureInterface = 'ui.uiSchemas';
    const management = ['list', 'create', 'update', 'duplicate', 'destroy'];
    const configuration = ['configure', 'get', 'listConfigured', 'link', 'saveSchema'];
    const permissions = new Map<string, string>();
    for (const action of management) permissions.set(action, manageTemplates);
    for (const action of configuration) permissions.set(action, configureInterface);
    this.app.acl.registerSnippet({
      name: manageTemplates,
      actions: management.map((action) => `blockTemplates:${action}`),
    });
    this.app.acl.allow('blockTemplates', configuration, 'loggedIn');
    this.app.acl.use(
      async (ctx: Context, next: Next) => {
        const { resourceName, actionName } = ctx.action;
        if (!['blockTemplates', 'blockTemplateLinks'].includes(resourceName.split('.')[0])) return next();
        const currentRoles = ctx.state.currentRoles || [ctx.state.currentRole];
        if (currentRoles.includes('root')) return next();
        const roles: ACLRole[] = ctx.app.acl.getRoles(currentRoles);
        const can = (snippet: string) => roles.some((role) => role.effectiveSnippets().allowed.includes(snippet));
        const required = permissions.get(actionName);
        if (resourceName !== 'blockTemplates' || !required || !can(required)) {
          ctx.throw(403);
        }
        if (actionName === 'create' && ctx.action.params.values?.uid && !can(configureInterface)) ctx.throw(403);
        await next();
      },
      { before: 'core' },
    );
    this.app.resourceManager.registerActionHandler('blockTemplates:create', createTemplate);
    this.app.resourceManager.registerActionHandler('blockTemplates:duplicate', createTemplate);
    this.app.resourceManager.registerActionHandler('blockTemplates:update', updateTemplate);
    this.app.resourceManager.registerActionHandler('blockTemplates:configure', updateTemplate);
    this.app.resourceManager.registerActionHandler('blockTemplates:listConfigured', listConfigured);
    this.app.resourceManager.registerActionHandler('blockTemplates:destroy', destroy);
    this.app.resourceManager.registerActionHandler('blockTemplates:link', link);
    this.app.resourceManager.registerActionHandler('blockTemplates:saveSchema', saveSchema);
    this.app.resourceManager.use(templateDataMiddleware);
  }

  async load() {}

  async install() {}

  async afterEnable() {}

  async afterDisable() {}

  async remove() {}
}

export default PluginBlockTemplateServer;
