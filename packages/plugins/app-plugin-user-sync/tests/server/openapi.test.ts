import { randomUUID } from 'node:crypto';

import {
  findApiDocumentSchemaProblems,
  findApiRoutesMissingAgentAccess,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import { Hono } from 'hono';
import { expect } from 'vitest';

import userSync from '../../server/index.js';
import manifest from '../../package.json' with { type: 'json' };
import { memoryStore, userSyncServer } from './app.js';

const test = createAppTest({
  createServer: userSyncServer(memoryStore()),
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: randomUUID() },
  },
});

test(
  'declares every route, and lists each as ejectable',
  { timeout: 120_000 },
  async ({ app }) => {
    const router = new Hono();
    for (const route of userSync.routes ?? [])
      router.route('/', await route.createRouter(app));
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'User sync', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      findApiRoutesMissingAgentAccess(app).filter(({ path }) =>
        path.startsWith('/api/userSync'),
      ),
    ).toEqual([]);
    // Without the action, `openapi:check` fails in every application that has agents.
    expect(
      Object.values(document.paths ?? {}).flatMap((item) =>
        Object.values(item ?? {}).filter(
          (operation) =>
            (operation as { 'x-cli'?: { action?: string } })['x-cli']
              ?.action !== 'userSync/manage',
        ),
      ),
    ).toEqual([]);
    const operations = Object.values(document.paths ?? {}).flatMap((item) =>
      Object.values(item ?? {}).flatMap((operation) =>
        typeof operation === 'object' && 'operationId' in operation
          ? [operation.operationId]
          : [],
      ),
    );
    expect(operations.sort()).toEqual(
      Object.keys(manifest.nocobase.ejectable.server).sort(),
    );
  },
);
