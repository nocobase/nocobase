/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, MockServer } from '@nocobase/test';

describe('role deletion', () => {
  let app: MockServer;
  const roleName = 'sales';

  beforeEach(async () => {
    app = await createMockServer({ registerActions: true, acl: true, plugins: ['nocobase'] });
    await app.db.getRepository('roles').create({
      values: {
        name: roleName,
        resources: [{ name: 'orders', usingActionsConfig: true, actions: [{ name: 'view', fields: ['id'] }] }],
      },
    });
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('clears permissions across data sources on UID reuse without affecting other roles', async () => {
    const { db } = app;
    const resources = db.getRepository('dataSourcesRolesResources');
    const actions = db.getRepository('dataSourcesRolesResourcesActions');
    app.registerMockDataSource();
    const external = app.dataSourceManager.buildDataSourceByType('mock', { name: 'external' });
    await app.dataSourceManager.add(external);
    await db.getModel('dataSources').bulkCreate([{ key: 'external' }, { key: 'offline', enabled: false }]);
    await db.getRepository('dataSourcesRoles').create({ values: { roleName, dataSourceKey: 'external' } });
    await resources.create({
      values: {
        roleName,
        dataSourceKey: 'external',
        name: 'orders',
        usingActionsConfig: true,
        actions: [{ name: 'view' }],
      },
    });
    const [offline] = await resources.model.bulkCreate([{ roleName, dataSourceKey: 'offline', name: 'orders' }]);
    await actions.model.bulkCreate([{ rolesResourceId: offline.get('id'), name: 'view' }]);
    const other = await resources.create({
      values: { roleName: 'member', name: 'orders', usingActionsConfig: true, actions: [{ name: 'view' }] },
    });
    const ids = (await resources.find({ filter: { roleName } })).map((row) => row.get('id'));
    expect(await actions.count({ filter: { rolesResourceId: ids } })).toBe(3);
    expect(external.acl.getRole(roleName).getResource('orders')).toBeDefined();

    const admin = await db.getRepository('users').create({ values: { roles: ['admin'] } });
    const roles = (await app.agent().login(admin)).resource('roles');
    expect((await roles.destroy({ filterByTk: roleName })).status).toBe(200);
    expect(await resources.count({ filter: { roleName } })).toBe(0);
    expect(await actions.count({ filter: { rolesResourceId: ids } })).toBe(0);
    expect(app.acl.getRole(roleName)).toBeUndefined();
    expect(external.acl.getRole(roleName)).toBeUndefined();
    expect(await resources.count({ filter: { id: other.id } })).toBe(1);
    expect(await actions.count({ filter: { rolesResourceId: other.id } })).toBe(1);

    expect((await roles.create({ values: { name: roleName, title: 'New sales' } })).status).toBe(200);
    expect(app.acl.getRole(roleName).getResource('orders')).toBeUndefined();
  });

  it('keeps only the replacement permissions when a role UID is reused in the same transaction', async () => {
    const roles = app.db.getRepository('roles');
    await app.db.sequelize.transaction(async (transaction) => {
      await roles.destroy({ filterByTk: roleName, transaction });
      await roles.create({
        values: {
          name: roleName,
          snippets: ['newRole'],
          resources: [{ name: 'invoices', usingActionsConfig: true, actions: [{ name: 'view', fields: ['id'] }] }],
        },
        transaction,
      });
    });

    const role = app.acl.getRole(roleName);
    expect(role).toBeDefined();
    expect(role.snippets.has('newRole')).toBe(true);
    expect(role.getResource('orders')).toBeUndefined();
    expect(role.getResource('invoices').getAction('view')).toMatchObject({ fields: ['id'] });
  });

  it('keeps stored and loaded permissions when deletion rolls back', async () => {
    const { db } = app;
    await expect(
      db.sequelize.transaction(async (transaction) => {
        await db.getRepository('roles').destroy({ filterByTk: roleName, transaction });
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');

    const resource = await db.getRepository('dataSourcesRolesResources').findOne({ filter: { roleName } });
    expect(
      await db.getRepository('dataSourcesRolesResourcesActions').count({ filter: { rolesResourceId: resource.id } }),
    ).toBe(1);
    expect(app.acl.getRole(roleName).getResource('orders').getAction('view')).toMatchObject({ fields: ['id'] });
  });
});
