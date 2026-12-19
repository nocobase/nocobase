/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SequelizeDataSource } from '@nocobase/data-source-manager';
import { createMockDatabase, createMockServer, MockServer } from '@nocobase/test';

describe('roles:duplicate', () => {
  let app: MockServer;
  let admin: ReturnType<MockServer['agent']>;
  const values = { name: 'operator', title: 'Operator' };

  beforeEach(async () => {
    app = await createMockServer({ registerActions: true, acl: true, plugins: ['nocobase'] });
    const user = await app.db.getRepository('users').create({ values: { roles: ['admin'] } });
    admin = await app.agent().login(user);
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('copies grants and data scopes without sharing resource rows or assigning users', async () => {
    const { db } = app;
    const snippets = ['!ui.*', 'pm', '!pm.logger'];
    const strategy = { actions: ['view:own'] };
    const scope = await db.getRepository('dataSourcesRolesResourcesScopes').findOne({ filter: { key: 'own' } });
    await db.getRepository('roles').create({
      values: {
        name: 'source',
        title: 'Source',
        default: true,
        allowConfigure: true,
        allowNewMenu: true,
        snippets,
        strategy,
        resources: [
          { name: 'orders', usingActionsConfig: true, actions: [{ name: 'view', fields: ['id'], scopeId: scope.id }] },
          { name: 'notes', usingActionsConfig: true, actions: [] },
          { name: 'posts', usingActionsConfig: false },
        ],
      },
    });
    const user = await db.getRepository('users').create({ values: { roles: ['source'] } });
    await db.getRepository('roles').update({
      filterByTk: 'source',
      values: { allowNewMobileMenu: true, allowNewAiEmployee: false },
    });
    await db.getRepository('rolesAiEmployees').destroy({ filter: { roleName: 'source' } });
    const mobile = await db.getRepository('mobileRoutes').create({ values: { type: 'page', title: 'Mobile' } });
    const page = await db.getRepository('desktopRoutes').create({ values: { type: 'page', title: 'Reports' } });
    const response = await admin.resource('roles').duplicate({
      filterByTk: 'source',
      values: { ...values, default: true, users: [user.id], snippets: ['pm.*'] },
    });
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      ...values,
      allowNewMobileMenu: true,
      allowNewAiEmployee: false,
      default: false,
      allowConfigure: true,
      allowNewMenu: true,
      strategy,
      snippets,
    });
    expect(await db.getRepository('roles.users', values.name).find()).toHaveLength(0);
    expect(await db.getRepository('roles.users', 'source').find()).toHaveLength(1);
    expect((await db.getRepository('roles').findOne({ filterByTk: 'source' })).get('default')).toBe(true);
    expect(
      await db
        .getRepository('rolesMobileRoutes')
        .count({ filter: { roleName: values.name, mobileRouteId: mobile.id } }),
    ).toBe(1);
    expect(
      await db
        .getRepository('rolesDesktopRoutes')
        .count({ filter: { roleName: values.name, desktopRouteId: page.id } }),
    ).toBe(1);
    expect(await db.getRepository('rolesAiEmployees').count({ filter: { roleName: values.name } })).toBe(0);
    const copy = app.acl.getRole(values.name);
    expect(copy.snippets).toEqual(new Set(snippets));
    expect(copy.getResource('orders').getAction('view')).toMatchObject({ fields: ['id'], own: true });
    expect(copy.getResource('notes')).toBeDefined();
    expect(copy.getResource('posts')).toBeUndefined();

    const resource = await db.getRepository('roles.resources', values.name).findOne({ filter: { name: 'orders' } });
    await db.getRepository('dataSourcesRolesResourcesActions').update({
      filter: { rolesResourceId: resource.id },
      values: { fields: ['title'] },
    });
    expect(copy.getResource('orders').getAction('view')).toMatchObject({ fields: ['title'] });
    expect(app.acl.getRole('source').getResource('orders').getAction('view')).toMatchObject({ fields: ['id'] });
  });

  it('leaves button and custom request assignments on the source role only', async () => {
    const { db } = app;
    const buttons = db.getRepository('uiButtonSchemasRoles');
    const requests = db.getRepository('customRequestsRoles');
    await buttons.create({ values: { uid: 'button', roleName: 'member' } });
    await requests.create({ values: { customRequestKey: 'request', roleName: 'member' } });

    const response = await admin.resource('roles').duplicate({ filterByTk: 'member', values });
    expect(response.status).toBe(200);
    expect(await buttons.count({ filter: { roleName: values.name } })).toBe(0);
    expect(await requests.count({ filter: { roleName: values.name } })).toBe(0);
    expect(await buttons.count({ filter: { roleName: 'member', uid: 'button' } })).toBe(1);
    expect(await requests.count({ filter: { roleName: 'member', customRequestKey: 'request' } })).toBe(1);
  });

  it('copies optional knowledge base grants and accepts the same hyphenated UIDs as role creation', async () => {
    const { db } = app;
    db.extendCollection({
      name: 'roles',
      fields: [{ type: 'boolean', name: 'allowNewKnowledgeBase', defaultValue: false }],
    });
    await db.getModel('roles').sync({ alter: { drop: false } });
    const links = db.collection({
      name: 'rolesAiKnowledgeBases',
      autoGenId: false,
      fields: [
        { type: 'snowflakeId', name: 'id', primaryKey: true, allowNull: false },
        { type: 'string', name: 'roleName' },
        { type: 'string', name: 'knowledgeBaseKey' },
      ],
    });
    await links.sync();
    const roles = admin.resource('roles');
    const source = await roles.create({ values: { name: 'sales-east', title: 'East', allowNewKnowledgeBase: true } });
    expect(source.status).toBe(200);
    const original = await links.repository.create({ values: { roleName: 'sales-east', knowledgeBaseKey: 'sales' } });
    const response = await roles.duplicate({ filterByTk: 'sales-east', values: { name: 'sales-west', title: 'West' } });
    expect(response.status).toBe(200);
    expect(response.body.data.allowNewKnowledgeBase).toBe(true);
    const copied = await links.repository.findOne({ filter: { roleName: 'sales-west' } });
    expect(copied.get('knowledgeBaseKey')).toBe('sales');
    expect(copied.id).not.toBe(original.id);
  });

  it('keeps main and external strategies separate, including disabled sources', async () => {
    const { db } = app;
    const database = await createMockDatabase({ tablePrefix: 'duplicate_acl_ds_' });
    const external = new SequelizeDataSource({ name: 'external', collectionManager: { database } });
    await app.dataSourceManager.add(external);
    await db.getModel('dataSources').bulkCreate([{ key: 'external' }, { key: 'offline', enabled: false }]);
    const mainStrategy = { actions: ['view:own'] };
    const externalStrategy = { actions: ['create'] };
    await db.getRepository('roles').create({ values: { name: 'source', strategy: mainStrategy } });
    await db.getRepository('dataSourcesRoles').create({
      values: { roleName: 'source', dataSourceKey: 'external', strategy: externalStrategy },
    });
    await db
      .getModel('dataSourcesRoles')
      .bulkCreate([{ roleName: 'source', dataSourceKey: 'offline', strategy: externalStrategy }]);
    await db.getRepository('dataSourcesRolesResources').create({
      values: {
        roleName: 'source',
        dataSourceKey: 'external',
        name: 'orders',
        usingActionsConfig: true,
        actions: [{ name: 'view', fields: ['id'] }],
      },
    });
    const response = await admin.resource('roles').duplicate({ filterByTk: 'source', values });
    expect(response.status).toBe(200);
    expect(response.body.data.strategy).toEqual(mainStrategy);
    expect(app.acl.getRole(values.name).getStrategy().options).toEqual(mainStrategy);
    expect(app.acl.getRole(values.name).getResource('orders')).toBeUndefined();
    const externalRole = external.acl.getRole(values.name);
    expect(externalRole.getStrategy().options).toEqual(externalStrategy);
    expect(externalRole.getResource('orders').getAction('view')).toMatchObject({ fields: ['id'] });
    const offline = await db.getRepository('dataSourcesRoles').findOne({
      filter: { roleName: values.name, dataSourceKey: 'offline' },
    });
    expect(offline.get('strategy')).toEqual(externalStrategy);
  });

  it('clears the main and external ACLs if a late save hook fails and allows a retry', async () => {
    const { db } = app;
    const database = await createMockDatabase({ tablePrefix: 'duplicate_rollback_ds_' });
    const external = new SequelizeDataSource({ name: 'external', collectionManager: { database } });
    await app.dataSourceManager.add(external);
    await db.getModel('dataSources').bulkCreate([{ key: 'external' }]);
    await db.getRepository('dataSourcesRoles').create({
      values: { roleName: 'member', dataSourceKey: 'external', strategy: { actions: ['view'] } },
    });
    const failSave = vi.fn(() => {
      throw new Error('late save failure');
    });
    db.once('roles.afterSaveWithAssociations', failSave);
    const roles = admin.resource('roles');
    expect((await roles.duplicate({ filterByTk: 'member', values })).status).toBe(500);
    expect(failSave).toHaveBeenCalledOnce();
    expect(await db.getRepository('roles').count({ filter: { name: values.name } })).toBe(0);
    expect(app.acl.getRole(values.name)).toBeUndefined();
    expect(external.acl.getRole(values.name)).toBeUndefined();
    expect((await roles.duplicate({ filterByTk: 'member', values })).status).toBe(200);
    expect(app.acl.getRole(values.name)).toBeDefined();
    expect(external.acl.getRole(values.name)).toBeDefined();
  });

  it('rolls back the new role and grants if a permission cannot be saved', async () => {
    const { db } = app;
    await db.getRepository('dataSourcesRolesResources').create({
      values: { roleName: 'member', name: 'orders', usingActionsConfig: true, actions: [{ name: 'view' }] },
    });
    const insert = vi
      .spyOn(db.getModel('dataSourcesRolesResourcesActions'), 'bulkCreate')
      .mockRejectedValueOnce(new Error('copy failed'));
    const response = await admin.resource('roles').duplicate({ filterByTk: 'member', values });
    insert.mockRestore();
    expect(response.status).toBe(500);
    expect(await db.getRepository('roles').count({ filter: { name: values.name } })).toBe(0);
    expect(await db.getRepository('dataSourcesRolesResources').count({ filter: { roleName: values.name } })).toBe(0);
    expect(app.acl.getRole(values.name)).toBeUndefined();
  });

  it('rejects invalid or unavailable roles and preserves the existing role on conflicts', async () => {
    const roles = admin.resource('roles');
    expect((await roles.duplicate({ filterByTk: 'missing', values })).status).toBe(404);
    expect((await roles.duplicate({ filterByTk: 'root', values })).status).toBe(404);
    expect((await roles.duplicate({ filterByTk: 'member', values: { ...values, title: ' ' } })).status).toBe(400);
    expect((await roles.duplicate({ filterByTk: 'member', values: { ...values, name: 'bad uid' } })).status).toBe(400);
    expect(await app.db.getRepository('roles').count({ filter: { name: values.name } })).toBe(0);
    expect((await roles.duplicate({ filterByTk: 'member', values })).status).toBe(200);
    expect((await roles.duplicate({ filterByTk: 'admin', values })).status).toBe(400);
    expect((await roles.duplicate({ filterByTk: 'admin', values: { ...values, name: 'other' } })).status).toBe(400);
    expect(app.acl.getRole(values.name).snippets).toEqual(app.acl.getRole('member').snippets);
  });

  it('requires permission to manage roles', async () => {
    const user = await app.db.getRepository('users').create({ values: { roles: ['member'] } });
    const agent = await app.agent().login(user);
    expect((await agent.resource('roles').duplicate({ filterByTk: 'admin', values })).status).toBe(403);
    expect(await app.db.getRepository('roles').count({ filter: { name: values.name } })).toBe(0);
  });
});
