/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import actions from '@nocobase/actions';
import { createMiddleware } from './attachments';
import { projectStorageAssociations } from './project-storage-associations';
import { registerGetFileAccess } from './get-file';
import { validateStorageMiddleware } from './storage-validation';
import * as storageActions from './storages';
import { registerTemporaryFileAccess } from '../temporary-access';

export default function (plugin) {
  const { app } = plugin;

  app.dataSourceManager.use(projectStorageAssociations);
  app.dataSourceManager.afterAddDataSource((dataSource) => {
    registerGetFileAccess(dataSource);
    registerTemporaryFileAccess(dataSource);
  });

  app.resourcer.define({
    name: 'storages',
    actions: storageActions,
    middlewares: [
      {
        only: ['create', 'update'],
        handler: validateStorageMiddleware,
      },
    ],
  });
  app.resourcer.use(createMiddleware, { tag: 'createMiddleware', after: 'auth' });
  app.resourcer.registerActionHandler('upload', actions.create);
  app.resourcer.use(
    async (ctx, next) => {
      await next();
      try {
        const { resourceName, actionName } = ctx.action;
        const collection = ctx.db.getCollection(resourceName);
        if (collection?.options?.template !== 'file') {
          return;
        }
        if ((actionName === 'create' || actionName === 'upload') && !Array.isArray(ctx.body)) {
          ctx.body = await ctx.body.reload();
        }
      } catch (error) {
        console.log(error);
      }
    },
    { before: 'dataWrapping' },
  );
}
