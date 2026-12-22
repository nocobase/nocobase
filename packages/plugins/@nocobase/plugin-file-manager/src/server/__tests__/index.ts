/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { MockServer, createMockServer } from '@nocobase/test';
import { getStorageUploadSecurityHeaders } from '@nocobase/server';
import send from 'koa-send';
import path from 'path';
import supertest from 'supertest';
import { STORAGE_TYPE_LOCAL } from '../../constants';
import PluginFileManagerServer from '../server';
import { getDocumentRoot } from '../storages/local';

// Use a test provider so direct-upload tests do not depend on a commercial plugin or a cloud bucket.
export async function createDirectUploadStorage(app: MockServer, { isDefault = false } = {}) {
  const plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
  const type = 'test-direct';
  plugin.registerStorageType(type, plugin.storageTypes.get(STORAGE_TYPE_LOCAL));
  const storage = await app.db.getRepository('storages').create({
    values: { name: 'direct-files', type, default: isDefault, rules: {} },
  });
  return { id: storage.get('id'), name: storage.get('name') };
}

export async function getApp(options: Record<string, unknown> & { plugins?: string[] } = {}): Promise<MockServer> {
  const { keepApiBaseUrl, plugins = [], ...appOptions } = options;
  if (!keepApiBaseUrl) {
    delete process.env.API_BASE_URL;
  }
  const app = await createMockServer({
    ...appOptions,
    cors: {
      origin: '*',
    },
    plugins: ['field-sort', 'users', 'auth', 'file-manager', ...plugins],
  });

  app.use(async (ctx, next) => {
    if (ctx.path.startsWith('/storage/uploads')) {
      ctx.set(getStorageUploadSecurityHeaders(ctx.path));
      const storages = await app.db.getRepository('storages').find({
        filter: {
          type: STORAGE_TYPE_LOCAL,
        },
      });
      const matchedStorage = storages
        .map((storage) => (typeof storage.get === 'function' ? storage.get() : storage))
        .filter((storage) => {
          const baseUrl = storage.baseUrl || '/storage/uploads';
          return ctx.path === baseUrl || ctx.path.startsWith(`${baseUrl}/`);
        })
        .sort((a, b) => (b.baseUrl || '').length - (a.baseUrl || '').length)[0];

      if (matchedStorage) {
        const baseUrl = matchedStorage.baseUrl || '/storage/uploads';
        const relativePath = ctx.path.slice(baseUrl.length).replace(/^\/+/, '');
        await send(ctx, relativePath, { root: getDocumentRoot(matchedStorage) });
        return;
      }

      await send(ctx, ctx.path.replace(/^\/storage\/?/, ''), { root: path.resolve(process.cwd(), 'storage') });
      return;
    }
    await next();
  });

  await app.db.import({
    directory: path.resolve(__dirname, './collections'),
  });

  await app.db.sync();

  return app;
}

// because the app in supertest will use a random port
export function requestFile(url, agent) {
  // url starts with double slash "//" will be considered as http or https
  // url starts with single slash "/" will be considered from local server
  return url[0] === '/' && url[1] !== '/' ? agent.get(url) : supertest.agent(url).get('');
}
