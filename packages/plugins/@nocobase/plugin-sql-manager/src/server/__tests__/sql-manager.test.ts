/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type ExtendedAgent, type MockServer } from '@nocobase/test';

describe('SQL manager', () => {
  let app: MockServer;
  let root: ExtendedAgent;
  let member: ExtendedAgent;
  let manager: ExtendedAgent;
  let designer: ExtendedAgent;
  let pageId: number;

  async function createUser(role: string, snippets: string[], strategy: string[] = []) {
    await app.db.getRepository('roles').create({
      values: { name: role, title: `Role ${role}`, allowNewMenu: false, snippets, strategy: { actions: strategy } },
    });
    const user = await app.db
      .getRepository('users')
      .create({ values: { username: `user-${role}`, password: '123456', roles: [role] } });
    return app.agent().login(user, role);
  }

  const save = (uid: string) => root.resource('flowSql').save({ values: { uid, sql: 'select 1 as n' } });

  async function saveChart(uid: string, parentId?: string) {
    const parent = parentId ? { parentId, subKey: 'items', subType: 'array' } : {};
    await root.resource('flowModels').save({ values: { uid, use: 'ChartBlockModel', ...parent } });
    await save(uid);
  }

  async function statusOf(agent: ExtendedAgent, uid: string) {
    const bind = await agent.resource('flowSql').getBind({ uid });
    const run = await agent.resource('flowSql').runById({ values: { uid, type: 'selectRows' } });
    expect(bind.status).toBe(run.status);
    return run.status;
  }

  async function call(agent: ExtendedAgent, action: string, values = {}, params = {}) {
    const response = await agent.post(`/sqlManager:${action}`).query(params).send(values);
    return { status: response.status, data: response.body.data, message: response.body.errors?.[0]?.message };
  }

  async function list(params = {}) {
    const response = await root.get('/sqlManager:list').query({ pageSize: 100, ...params });
    expect(response.status).toBe(200);
    return response.body.data;
  }

  const find = async (uid: string) => (await list({ search: uid })).find((item) => item.uid === uid);

  const grant = (uid: string, allowed: boolean) =>
    root.post('/flowSqlPermissions:authorize').send({ uids: [uid], roleName: 'm', allowed });

  async function permissions(search: string) {
    const response = await root.get('/flowSqlPermissions:list').query({ roleName: 'm', search });
    expect(response.status).toBe(200);
    return response.body.data;
  }

  beforeAll(async () => {
    app = await createMockServer({
      skipSupervisor: true,
      registerActions: true,
      acl: true,
      plugins: [
        'error-handler',
        'field-sort',
        'users',
        'auth',
        'acl',
        'data-source-main',
        'data-source-manager',
        'collection-tree',
        'system-settings',
        'ui-schema-storage',
        'flow-engine',
        'client',
        'ui-templates',
        'sql-manager',
      ],
    });
    root = await app
      .agent()
      .login(await app.db.getRepository('users').findOne({ filter: { 'roles.name': 'root' } }), 'root');
    member = await createUser('m', ['!ui.*', '!pm', '!pm.*'], ['view', 'create', 'update', 'destroy']);
    manager = await createUser('sql', ['!ui.*', 'pm.sql-manager']);
    designer = await createUser('ui', ['ui.*', '!pm', '!pm.*']);

    const page = await root.resource('desktopRoutes').create({
      values: {
        type: 'flowPage',
        title: 'Sales',
        schemaUid: 'page',
        children: [{ type: 'tabs', schemaUid: 'tab', hidden: true }],
      },
    });
    pageId = page.body.data.id;
    await root.resource('flowModels').save({
      values: { uid: 'grid', use: 'BlockGridModel', parentId: 'tab', subKey: 'grid', subType: 'object' },
    });
    await save('old-report');
    await saveChart('old-todo-chart');
    await saveChart('old-page-chart', 'grid');
  }, 60000);

  afterAll(async () => {
    await app.destroy();
  });

  it('shows SQL grants for charts and scripts independently of menu access', async () => {
    expect(await statusOf(member, 'old-report')).toBe(403);
    expect(await statusOf(member, 'old-todo-chart')).toBe(403);
    expect(await statusOf(member, 'old-page-chart')).toBe(403);
    expect((await root.post('/roles/m/desktopRoutes:add').send([pageId])).status).toBe(200);
    expect(await statusOf(member, 'old-page-chart')).toBe(403);
    expect(await find('old-page-chart')).toMatchObject({ isChart: true, roles: [] });
    expect(await find('old-report')).toMatchObject({ isChart: false, roles: [] });
    expect((await grant('old-page-chart', true)).status).toBe(200);
    expect((await root.post('/roles/m/desktopRoutes:remove').send([pageId])).status).toBe(200);
    expect(await statusOf(member, 'old-page-chart')).toBe(200);
    expect(await find('old-page-chart')).toMatchObject({ isChart: true, roles: ['m'] });
    expect((await grant('old-page-chart', false)).status).toBe(200);
    expect(await find('old-page-chart')).toMatchObject({ isChart: true, roles: [] });
  });

  it('does not grant editing, role administration or raw execution with catalog access', async () => {
    expect((await call(member, 'list')).status).toBe(403);
    expect((await call(designer, 'list')).status).toBe(403);
    expect((await call(manager, 'list')).status).toBe(200);
    expect((await call(manager, 'options')).data).toMatchObject({ canEdit: false, canRun: false });
    expect((await call(root, 'options')).data).toMatchObject({ canEdit: true, canRun: true });
    expect((await call(manager, 'create', { sql: 'select 1' })).status).toBe(403);
    expect((await call(manager, 'update', { title: 'Not saved' }, { filterByTk: 'old-report' })).status).toBe(403);
    expect((await call(manager, 'destroy', {}, { filterByTk: 'old-report' })).status).toBe(403);
    expect((await manager.post('/flowSql:run').send({ sql: 'select 1' })).status).toBe(403);
    expect(
      (await manager.post('/flowSqlPermissions:authorize').send({ uids: ['old-report'], roleName: 'm', allowed: true }))
        .status,
    ).toBe(403);
    expect(await statusOf(manager, 'old-report')).toBe(403);
  });

  it('stores titles on the query and shares name searches with the role editor', async () => {
    expect(app.db.getCollection('flowSqlTitles')).toBeFalsy();
    const uid = 'created-query';
    const values = { uid, title: 'Balance', sql: 'select 2 as n', dataSourceKey: 'main' };
    expect((await call(root, 'create', values)).data).toMatchObject({ uid });
    expect((await call(root, 'create', values)).status).toBe(400);
    expect(await statusOf(member, uid)).toBe(403);
    expect((await list({ search: 'Balance' }))[0]).toMatchObject(values);
    expect(await permissions('Balance')).toMatchObject([{ uid, title: 'Balance', allowed: false }]);
    expect((await call(root, 'update', { title: 'Totals' }, { filterByTk: uid })).status).toBe(200);
    expect((await list({ search: 'Totals' }))[0]).toMatchObject({ uid, title: 'Totals' });
    expect(await permissions('Balance')).toEqual([]);
    expect(await permissions('Totals')).toMatchObject([{ uid, title: 'Totals' }]);
    expect((await call(root, 'destroy', {}, { filterByTk: [uid] })).status).toBe(200);
    expect(await find(uid)).toBeUndefined();
    await save(uid);
    expect(await find(uid)).toMatchObject({ title: null, roles: [] });
    const auto = await call(root, 'create', { sql: 'select 10 as n' });
    expect(auto.status).toBe(200);
    expect(auto.data.uid).toBeTruthy();
  });

  it('keeps omitted titles, clears blank names and respects the flowSql column length', async () => {
    const uid = 'named-script';
    const params = { filterByTk: uid };
    const values = { uid, title: '  销售额  ', sql: 'select 7 as n' };
    await root.resource('flowSql').save({ values });
    expect(await find(uid)).toMatchObject({ title: '销售额' });
    const title = '报'.repeat(255);
    expect((await call(root, 'update', { title }, params)).status).toBe(200);
    expect((await call(root, 'update', { title: title + '表' }, params)).status).toBe(400);
    await save(uid);
    expect(await find(uid)).toMatchObject({ title, sql: 'select 1 as n' });
    expect((await call(root, 'update', { title: '  ' }, params)).status).toBe(200);
    expect(await permissions(uid)).toMatchObject([{ uid, title: null }]);
    expect(await find(uid)).toMatchObject({ title: null });
  });

  it('does not replace a concurrent grant or script save when editing just the title', async () => {
    const uid = 'shared-quarterly',
      params = { filterByTk: uid };
    await save(uid);
    const previous = { sql: 'select 1 as n', dataSourceKey: null };
    expect((await grant(uid, true)).status).toBe(200);
    await root.resource('flowSql').save({ values: { uid, sql: 'select 27 as n', dataSourceKey: 'main' } });
    expect((await call(root, 'update', { title: 'Annual' }, params)).status).toBe(200);
    expect((await call(root, 'update', { roles: [] }, params)).status).toBe(400);
    expect((await call(root, 'update', { previous, title: 'Stale', sql: 'select 2 as n' }, params)).status).toBe(409);
    expect(await find(uid)).toMatchObject({
      title: 'Annual',
      roles: ['m'],
      sql: 'select 27 as n',
      dataSourceKey: 'main',
    });
    expect(await statusOf(member, uid)).toBe(200);
    expect(
      (
        await call(
          root,
          'update',
          { previous: { sql: 'select 27 as n', dataSourceKey: 'main' }, sql: 'select 99 as n' },
          params,
        )
      ).status,
    ).toBe(200);
    expect(await find(uid)).toMatchObject({ title: 'Annual', roles: ['m'], sql: 'select 99 as n' });
  });

  it('leaves chart changes to the chart editor and rejects invalid values', async () => {
    const params = { filterByTk: 'old-page-chart' };
    expect((await call(root, 'update', { title: 'Sales by region' }, params)).status).toBe(200);
    expect(await permissions('by region')).toMatchObject([{ uid: 'old-page-chart', title: 'Sales by region' }]);
    expect((await call(root, 'update', { sql: 'select 4' }, params)).status).toBe(400);
    expect((await call(root, 'update', { dataSourceKey: 'main', title: 'Wrong' }, params)).status).toBe(400);
    expect(await find('old-page-chart')).toMatchObject({ title: 'Sales by region', sql: 'select 1 as n' });
    expect((await call(root, 'destroy', {}, params)).status).toBe(400);
    expect((await call(root, 'create', { uid: 'not valid', sql: 'select 1' })).status).toBe(400);
    expect((await call(root, 'create', { sql: 'select 1', dataSourceKey: 'missing-source' })).status).toBe(400);
    expect((await call(root, 'create', { sql: '  ' })).status).toBe(400);
  });

  it('keeps the same chart name and grant across popup references', async () => {
    const uid = 'shared-popup-chart';
    const mount = async (id: string, parentId: string, stepParams = {}) => {
      await root
        .resource('flowModels')
        .save({ values: { uid: id, parentId, subKey: 'items', subType: 'array', use: 'ViewActionModel', stepParams } });
    };
    await mount('popup-report', 'grid');
    await saveChart(uid, 'popup-report');
    expect((await grant(uid, true)).status).toBe(200);
    expect((await call(root, 'update', { title: 'Popup sales' }, { filterByTk: uid })).status).toBe(200);
    const expected = { uid, title: 'Popup sales', isChart: true, roles: ['m'] };
    expect(await find(uid)).toMatchObject(expected);
    await root.resource('desktopRoutes').create({
      values: {
        type: 'flowPage',
        title: 'Accounts',
        schemaUid: 'accounts',
        children: [{ type: 'tabs', schemaUid: 'account-tab', hidden: true }],
      },
    });
    await root.resource('flowModels').save({
      values: {
        uid: 'second-grid',
        use: 'BlockGridModel',
        parentId: 'account-tab',
        subKey: 'grid',
        subType: 'object',
      },
    });
    await mount('open-report', 'second-grid', { popupSettings: { openView: { uid: 'popup-report', mode: 'drawer' } } });
    expect(await list({ search: expected.title })).toMatchObject([expected]);
    expect((await call(root, 'destroy', {}, { filterByTk: [uid] })).status).toBe(400);
    await root.resource('flowModels').destroy({ filterByTk: 'open-report' });
    expect(await find(uid)).toMatchObject(expected);
  });

  it('imports legacy names by record ID before the chart backfill and preserves grants', async () => {
    const { db } = app;
    const legacy = db.collection({
      name: 'flowSqlTitles',
      autoGenId: false,
      timestamps: false,
      fields: [
        { type: 'bigInt', name: 'sqlId', primaryKey: true },
        { type: 'string', name: 'title' },
      ],
    });
    const oldTable = legacy.getTableNameWithSchema();
    const queries = db.getRepository('flowSql');
    const before = await queries.create({ values: { uid: 'migrated', sql: 'select 17 as n' } });
    const named = await queries.create({ values: { uid: 'named', title: 'New title', sql: 'select 2' } });
    await queries.create({ values: { uid: 'unnamed-chart', sql: 'select 3' } });
    await db.getModel('flowModels').bulkCreate(
      ['migrated', 'unnamed-chart'].map((uid) => ({
        uid,
        options: {
          use: 'ChartBlockModel',
          stepParams: { cardSettings: { titleDescription: { title: 'Card title' } } },
        },
      })),
    );
    expect((await grant('migrated', true)).status).toBe(200);
    await legacy.model.sync();
    await legacy.model.bulkCreate([
      { sqlId: before.get('id'), title: 'Historical title' },
      { sqlId: named.get('id'), title: 'Outdated title' },
    ]);
    db.removeCollection('flowSqlTitles');
    await app.upgrade();
    expect(await app.db.sequelize.getQueryInterface().tableExists(oldTable)).toBe(false);
    await app.upgrade();
    root = await app
      .agent()
      .login(await app.db.getRepository('users').findOne({ filter: { 'roles.name': 'root' } }), 'root');
    expect(await find('unnamed-chart')).toMatchObject({ title: 'Card title', isChart: true });
    expect(await find('migrated')).toMatchObject({
      title: 'Historical title',
      sql: 'select 17 as n',
      roles: ['m'],
    });
    expect(await permissions('Historical title')).toMatchObject([{ uid: 'migrated', allowed: true }]);
    expect((await app.db.getRepository('flowSql').findOne({ filterByTk: 'named' })).get('title')).toBe('New title');
  }, 60000);
});
