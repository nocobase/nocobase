import { AppConfig, createAppPaths } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  inspectApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import path from 'node:path';
import metadata from '../../../package.json' with { type: 'json' };
import authorizationPlugin from '../../../server/plugin.js';
import { authorizationToken } from '../../../server/tokens.js';
import { permissionSetsPlugin } from '@nocobase/authorization';
import { describe, expect, it } from 'vitest';

import type { AppAuthorization } from '../../../server/index.js';
import { createAuthorization } from '../../helpers/authorization-fixture.js';
import { MockPermissionSetStore } from '../../helpers/mock-permission-set-store.js';
import { mountedRouter, testIdentity } from '../../helpers/mounted-router.js';
import { pagesPlugin } from '../../../server/pages-authorization.js';

function authorization(): AppAuthorization {
  return createAuthorization({
    plugins: [
      testIdentity(),
      pagesPlugin(),
      permissionSetsPlugin({
        store: new MockPermissionSetStore({
          permissionSets: [
            {
              key: 'reader',
              grants: [
                {
                  resource: { type: 'page', id: 'orders' },
                  actions: [{ action: 'access' }],
                },
              ],
            },
          ],
          assignments: [
            {
              id: 'reader-alice',
              subject: { type: 'user', id: 'alice' },
              permissionSet: 'reader',
            },
          ],
        }),
      }),
    ],
  }) as unknown as AppAuthorization;
}

describe('GET /api/authorization/permissions', () => {
  it('publishes one independently guarded endpoint for each ejectable operation', async () => {
    expect(
      await validateEjectableManifest(
        path.resolve(import.meta.dirname, '../../..'),
      ),
    ).toEqual([]);
    const container = new ServiceContainer();
    container.instance(authorizationToken, authorization());
    container.instance(authenticationToken, {
      required: () => (context) => context.body(null, 401),
    } as Pick<Auth, 'required'> as Auth);
    const app = {
      appName: 'main',
      publicBasePath: '',
      config: new AppConfig(),
      paths: createAppPaths({ rootDir: import.meta.dirname }),
      router: new Hono(),
      container,
    };
    for (const [operationId, file] of Object.entries(
      metadata.nocobase.ejectable.server,
    )) {
      const { default: contribution } = (await import('../../../' + file)) as {
        default: AppApiRouteContribution<AppPluginApplication>;
      };
      expect(authorizationPlugin.routes).toContain(contribution);
      const router = await contribution.createRouter(app);
      const declarations = inspectApiRoutes(router, '');
      expect(declarations).toEqual([expect.objectContaining({ operationId })]);
      const { method, path } = declarations[0];
      const response = await router.request(path.replace(/:[^/]+/g, 'test'), {
        method,
      });
      expect({ operationId, status: response.status }).toEqual({
        operationId,
        status: 401,
      });
    }
  });

  it('protects its HTTP routes with authentication', async () => {
    const router = await mountedRouter(authorization(), {
      authenticate: (context) =>
        Promise.resolve(
          context.json(
            { code: 'UNAUTHORIZED', message: 'Authentication required' },
            401,
          ),
        ),
    });

    const response = await router.request('/api/authorization/permissions');

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  });

  it("answers the signed-in identity's snapshot", async () => {
    const router = await mountedRouter(authorization());

    const response = await router.request('/api/authorization/permissions', {
      headers: { 'x-test-user': 'alice' },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      data: {
        unrestricted: false,
        permissions: [
          { resource: { type: 'page', id: 'orders' }, actions: ['access'] },
        ],
      },
    });
  });
});
