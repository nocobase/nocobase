/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Filter, Model } from '@nocobase/database';
import { createMockServer, MockServer } from '@nocobase/test';

describe('environmentVariables:list', () => {
  let app: MockServer;
  let user: Model;
  let rootUser: Model;
  const plain = { name: 'PLAIN', type: 'default', value: 'visible' };
  const secret = { name: 'SECRET', type: 'secret', value: 'placeholder' };
  const masked = { name: 'SECRET', type: 'secret', value: null };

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
        'system-settings',
        'environment-variables',
      ],
    });
    const users = app.db.getRepository('users');
    rootUser = await users.findOne({ filter: { 'roles.name': 'root' } });
    const roles = [
      { name: 'designer', snippets: ['ui.*'] },
      { name: 'otherPlugin', snippets: ['pm', 'pm.acl'] },
      { name: 'excluded', snippets: ['pm.*', '!pm.environment-variables'] },
      { name: 'dataManager', strategy: { actions: ['view', 'create', 'update', 'destroy'] } },
      { name: 'manager', snippets: ['pm.environment-variables'] },
    ];
    await app.db.getRepository('roles').createMany({ records: roles });
    user = await users.create({
      values: { roles: ['member', ...roles.map((role) => role.name)] },
    });
    await app.db.getRepository('environmentVariables').createMany({ records: [plain, secret] });
    const root = await app.agent().login(rootUser, 'root');
    const response = await root.resource('roles').setSystemRoleMode({ values: { roleMode: 'allow-use-union' } });
    expect(response.status).toBe(200);
  });

  afterAll(async () => {
    await app?.destroy();
  });

  async function list(role: string, filter?: Filter) {
    const agent = await app.agent().login(['root', 'admin'].includes(role) ? rootUser : user, role);
    const res = await agent.resource('environmentVariables').list({ filter });
    expect(res.status).toBe(200);
    return res.body.data;
  }

  it.each(['member', 'designer', 'otherPlugin', 'excluded', 'dataManager'])(
    'returns only plain text variables for %s',
    async (role) => {
      expect(await list(role)).toMatchObject([plain]);
    },
  );

  it('applies the type restriction together with the requested filter', async () => {
    expect(await list('member', { type: { $eq: 'secret' } })).toEqual([]);
    expect(await list('member', { $or: [{ name: 'PLAIN' }, { name: 'SECRET' }] })).toMatchObject([plain]);
  });

  it.each(['manager', 'admin', 'root', '__union__'])(
    'includes secret names without their values for %s',
    async (role) => {
      expect(await list(role)).toMatchObject([plain, masked]);
    },
  );

  it('allows the plugin manager to filter by secret type', async () => {
    expect(await list('manager', { type: 'secret' })).toMatchObject([masked]);
  });

  it('limits value searches to plain text even for the plugin manager', async () => {
    expect(await list('manager', { $or: [{ value: 'visible' }, { type: 'secret' }] })).toMatchObject([plain]);
  });
});
