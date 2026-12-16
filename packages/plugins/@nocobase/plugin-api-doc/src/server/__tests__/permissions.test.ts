/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, MockServer } from '@nocobase/test';

describe('API documentation permissions', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({
      acl: true,
      plugins: [
        'acl',
        'error-handler',
        'field-sort',
        'users',
        'auth',
        'data-source-main',
        'data-source-manager',
        'api-doc',
      ],
    });
  });

  afterAll(async () => {
    await app.destroy();
  });

  it.each([
    { name: 'dataReader', snippets: [], strategy: { actions: ['view'] }, status: 403 },
    { name: 'docReader', snippets: ['pm.api-doc.documentation'], status: 200 },
    { name: 'pluginManager', snippets: ['pm.*'], status: 200 },
    { name: 'excludedReader', snippets: ['pm.*', '!pm.api-doc.documentation'], status: 403 },
  ])('returns $status for both Swagger actions as $name', async ({ status, ...role }) => {
    await app.db.getRepository('roles').create({ values: role });
    const user = await app.db.getRepository('users').create({ values: { roles: [role.name] } });
    const agent = await app.agent().login(user, role.name);

    expect((await agent.get('/swagger:getUrls')).status).toBe(status);
    expect((await agent.get('/swagger:get')).status).toBe(status);
  });

  it('denies anonymous access to the Swagger URL list and schema', async () => {
    const agent = app.agent();
    expect((await agent.get('/swagger:getUrls')).status).toBe(401);
    expect((await agent.get('/swagger:get')).status).toBe(401);
  });
});
