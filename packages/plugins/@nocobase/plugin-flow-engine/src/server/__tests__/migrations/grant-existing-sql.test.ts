/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type MockServer } from '@nocobase/test';

describe('saved SQL permission upgrade', () => {
  let app: MockServer;

  beforeEach(async () => {
    app = await createMockServer({
      skipSupervisor: true,
      registerActions: true,
      acl: true,
      plugins: [
        'error-handler',
        'users',
        'auth',
        'field-sort',
        'acl',
        'ui-schema-storage',
        'system-settings',
        'data-source-main',
        'data-source-manager',
        'client',
        'flow-engine',
      ],
    });
  });

  afterEach(async () => {
    await app?.destroy();
  });

  it('checks every existing SQL for existing roles only once', async () => {
    const roles = app.db.getRepository('roles');
    await roles.create({ values: { name: 'sales', title: 'Sales' } });
    const user = await app.db.getRepository('users').create({ values: { username: 'seller', roles: ['sales'] } });
    const queries = ['chart', 'details', 'report', 'summary'];
    const saved = app.db.getRepository('flowSql');
    for (const uid of queries) {
      await saved.create({ values: { uid, title: uid === 'chart' ? 'Sales' : null, sql: 'select 1 as n' } });
    }
    await app.db.getModel('flowSqlRoles').drop();
    await app.upgrade();

    const rootUser = await app.db.getRepository('users').findOne({ filter: { 'roles.name': 'root' } });
    const root = await app.agent().login(rootUser, 'root');
    const existing = await app.db.getRepository('roles').find({ filter: { 'name.$ne': 'root' } });
    for (const role of existing) {
      const list = await root.get('/flowSqlPermissions:list').query({ roleName: role.get('name') });
      expect(list.status).toBe(200);
      expect(list.body.data).toMatchObject(
        queries.map((uid) => ({ uid, title: uid === 'chart' ? 'Sales' : null, allowed: true })),
      );
    }
    expect(await app.db.getRepository('flowSqlRoles').count()).toBe(existing.length * queries.length);
    const seller = await app.agent().login(user, 'sales');
    expect((await seller.resource('flowSql').getBind({ uid: 'chart' })).status).toBe(200);
    expect((await seller.resource('flowSql').runById({ values: { uid: 'chart' } })).status).toBe(200);
    const revoke = await root.post('/flowSqlPermissions:authorize').send({
      roleName: 'sales',
      uids: ['chart'],
      allowed: false,
    });
    expect(revoke.status).toBe(200);
    await app.db.getRepository('roles').create({ values: { name: 'new-role', title: 'New role' } });
    await app.db.getRepository('flowSql').create({ values: { uid: 'new-query', sql: 'select 2 as n' } });
    await app.upgrade();

    const grants = app.db.getRepository('flowSqlRoles');
    expect(await grants.count({ filter: { roleName: 'new-role' } })).toBe(0);
    expect(await grants.count({ filter: { sqlUid: 'new-query' } })).toBe(0);
    expect(await grants.count({ filter: { roleName: 'sales', sqlUid: 'chart' } })).toBe(0);
    expect(await grants.count()).toBe(existing.length * queries.length - 1);
  }, 60000);

  it('keeps an existing empty grants table empty on the first upgrade of a new installation', async () => {
    await app.db.getRepository('flowSql').create({ values: { uid: 'private', sql: 'select 1' } });
    await app.upgrade();
    expect(await app.db.getRepository('flowSqlRoles').count()).toBe(0);
  }, 60000);
});
