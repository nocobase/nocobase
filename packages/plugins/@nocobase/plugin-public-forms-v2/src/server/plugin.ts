/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import { Plugin } from '@nocobase/server';
import { createAdminActions } from './admin-actions';
import { createClientIpResolver, type ClientIpResolver } from './client-ip';
import { PublicFormV2Error } from './errors';
import { FormFiles } from './files';
import { Forms } from './forms';
import { createPublicActions } from './public-actions';
import { RateLimiter } from './rate-limiter';
import { FormWorkflows } from './workflows';

const ADMIN = 'publicFormsV2';
const PUBLIC = 'publicFormsV2Access';
const INTERNAL = 'publicFormsV2Uploads';

type HandlerType = (ctx: Context, next: Next) => Promise<void>;
type Actions = Record<string, HandlerType>;

/** Reports known errors by code. The body is final, so no other handler can add details to it. */
function handled(action: HandlerType): HandlerType {
  return async (ctx: Context, next: Next) => {
    try {
      await action(ctx, next);
    } catch (error) {
      if (!(error instanceof PublicFormV2Error)) {
        throw error;
      }
      ctx.withoutDataWrapping = true;
      ctx.status = error.status;
      ctx.body = { errors: [{ code: error.code, message: error.message, fields: error.fields }] };
    }
  };
}

export class PluginPublicFormsV2Server extends Plugin {
  forms: Forms;
  files: FormFiles;
  workflows: FormWorkflows;
  limiter: RateLimiter;
  resolveIp: ClientIpResolver;

  async load() {
    this.forms = new Forms(this.app);
    this.files = new FormFiles(this.app);
    this.workflows = new FormWorkflows(this.app);
    this.resolveIp = createClientIpResolver(process.env.PUBLIC_FORMS_V2_TRUSTED_PROXIES);
    this.limiter = new RateLimiter(
      await this.app.cacheManager.createCounter(
        { name: 'publicFormsV2:limits', prefix: 'public-forms-v2' },
        this.app.lockManager,
      ),
    );

    const adminActions: Actions = createAdminActions(this);
    const publicActions: Actions = createPublicActions(this);
    for (const [name, action] of Object.entries(adminActions)) {
      this.app.resourceManager.registerActionHandler(`${ADMIN}:${name}`, handled(action));
    }
    this.app.resourceManager.define({
      name: PUBLIC,
      actions: Object.fromEntries(Object.entries(publicActions).map(([name, action]) => [name, handled(action)])),
    });
    this.restrictActions(new Set(Object.keys(adminActions)), new Set(Object.keys(publicActions)));

    this.app.acl.allow(PUBLIC, Object.keys(publicActions), 'public');
    this.app.acl.registerSnippet({ name: `pm.${this.name}`, actions: [`${ADMIN}:*`] });

    this.app.cronJobManager.addJob({
      cronTime: '0 17 * * * *',
      onTick: async () => {
        try {
          await this.files.cleanUp();
        } catch (error) {
          this.app.logger.error('[public-forms-v2] cleaning up files failed', { error });
        }
      },
    });
  }

  /** Every collection also gets the generic actions. They would bypass the checks above, so they do not exist here. */
  private restrictActions(admin: Set<string>, visitor: Set<string>) {
    this.app.resourceManager.use(
      async (ctx: Context, next: Next) => {
        const { resourceName, actionName } = ctx.action;
        const [root] = resourceName.split('.');
        const isKnown =
          (resourceName === ADMIN && admin.has(actionName)) || (resourceName === PUBLIC && visitor.has(actionName));
        if ([ADMIN, PUBLIC, INTERNAL].includes(root) && !isKnown) {
          ctx.throw(404);
        }
        await next();
      },
      { tag: 'publicFormsV2Actions', before: 'auth' },
    );
  }
}

export default PluginPublicFormsV2Server;
