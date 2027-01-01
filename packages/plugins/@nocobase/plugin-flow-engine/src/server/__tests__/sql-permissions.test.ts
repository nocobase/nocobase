/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type ExtendedAgent, type MockServer } from '@nocobase/test';
import { ChartSqlAccess } from '../chart-sql-access';

describe('saved SQL permissions', () => {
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
      ],
    });
    root = await app
      .agent()
      .login(await app.db.getRepository('users').findOne({ filter: { 'roles.name': 'root' } }), 'root');
    member = await createUser('m', ['!ui.*', '!pm', '!pm.*'], ['view', 'create', 'update', 'destroy']);
    manager = await createUser('sql', ['!ui.*', 'pm.acl.roles']);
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

  const authorize = (uids: string[], allowed = true, roleName = 'm', agent = manager) =>
    agent.post('/flowSqlPermissions:authorize').send({ roleName, uids, allowed });

  it('requires an explicit grant for legacy SQL, without writing on any user visit', async () => {
    expect(await statusOf(member, 'old-report')).toBe(403);
    expect(await statusOf(member, 'old-todo-chart')).toBe(403);
    expect(await statusOf(root, 'old-report')).toBe(200);
    expect(await statusOf(designer, 'old-report')).toBe(200);
    expect(await app.db.getRepository('flowSqlRoles').count()).toBe(0);
    expect((await authorize(['old-report', 'old-todo-chart'])).status).toBe(200);
    expect(await statusOf(member, 'old-report')).toBe(200);
    expect(await statusOf(member, 'old-todo-chart')).toBe(200);
    expect((await authorize(['old-report'], false)).status).toBe(200);
    expect(await statusOf(member, 'old-report')).toBe(403);
    expect(await statusOf(member, 'old-todo-chart')).toBe(200);
  });

  it('keeps authorization separate from raw SQL execution and from editing', async () => {
    const list = await manager.get('/flowSqlPermissions:list').query({ roleName: 'm' });
    expect(list.status).toBe(200);
    expect(list.body.data.map((row: { uid: string }) => row.uid)).toContain('old-report');
    for (const item of list.body.data) expect(item).not.toHaveProperty('sql');
    expect((await manager.post('/flowSql:run').send({ sql: 'select 1' })).status).toBe(403);
    expect((await manager.post('/flowSql:save').send({ uid: 'new', sql: 'select 1' })).status).toBe(403);
    expect((await authorize(['old-report'], true, 'm', member)).status).toBe(403);
    expect((await authorize(['old-report'], true, 'm', designer)).status).toBe(403);
    expect((await authorize(['missing'])).status).toBe(404);
  });

  it('uses the role even when a RunJS query has the same UID as a menu block', async () => {
    await root
      .resource('flowModels')
      .save({ values: { uid: 'script', use: 'JSBlockModel', parentId: 'grid', subKey: 'items', subType: 'array' } });
    await save('script');
    await root.post('/roles/m/desktopRoutes:add').send([pageId]);
    expect(await statusOf(member, 'script')).toBe(403);
    expect(await statusOf(member, 'old-page-chart')).toBe(200);
    expect((await authorize(['old-page-chart'])).status).toBe(400);
    await authorize(['script']);
    await save('script');
    await root.post('/roles/m/desktopRoutes:remove').send([pageId]);
    expect(await statusOf(member, 'old-page-chart')).toBe(403);
    expect(await statusOf(member, 'script')).toBe(200);
    const other = await createUser('late', ['!ui.*', '!pm', '!pm.*']);
    expect(await statusOf(other, 'script')).toBe(403);
  });

  it('removes grants for deleted roles and SQL without affecting other roles', async () => {
    await save('shared');
    await createUser('temporary', ['!ui.*', '!pm', '!pm.*']);
    await authorize(['shared'], true, 'temporary');
    await authorize(['shared']);
    await root.resource('roles').destroy({ filterByTk: 'temporary' });
    const records = app.db.getRepository('flowSqlRoles');
    expect(await records.count({ filter: { roleName: 'temporary' } })).toBe(0);
    expect(await statusOf(member, 'shared')).toBe(200);
    await app.db.getRepository('flowSql').destroy({ filter: { uid: 'shared' } });
    await save('shared');
    expect(await statusOf(member, 'shared')).toBe(403);
  });

  it('paginates before resolving chart routes and does not return statement text', async () => {
    for (let i = 0; i < 8; i++) await saveChart('sales-' + i, 'grid');
    const lookup = vi.spyOn(ChartSqlAccess.prototype, 'findChartRoutes');
    try {
      const response = await manager
        .get('/flowSqlPermissions:list')
        .query({ roleName: 'm', pageSize: 2, search: 'sales-' });
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.meta.count).toBe(8);
      expect(response.body.data[0]).toMatchObject({ byMenu: true, allowed: false });
      expect(lookup).toHaveBeenCalledTimes(1);
      expect(lookup.mock.calls[0][0]).toHaveLength(2);
    } finally {
      lookup.mockRestore();
    }
  });
});
