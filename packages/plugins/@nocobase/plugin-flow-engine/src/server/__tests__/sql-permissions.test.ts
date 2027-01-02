/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type ExtendedAgent, type MockServer } from '@nocobase/test';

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
    expect(bind.status, bind.text).toBe(run.status);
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

  it('requires an explicit grant for SQL saved after installation, without writing on any user visit', async () => {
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

  it('identifies the denied SQL UID in localized errors without returning SQL text', async () => {
    const uid = 'sales_monthly';
    await save(uid);
    const bind = await member.get('/flowSql:getBind').set('X-Locale', 'zh-CN').query({ uid });
    expect(bind.status).toBe(403);
    expect(bind.body.errors[0].message).toBe('当前角色无权执行 SQL（UID：sales_monthly），请联系管理员授权。');

    const run = await member.post('/flowSql:runById').set('X-Locale', 'en-US').send({ uid: 'old-page-chart' });
    expect(run.status).toBe(403);
    expect(run.body.errors[0].message).toBe(
      'Your role cannot run SQL (UID: old-page-chart). Ask an administrator for access.',
    );
    for (const response of [bind, run]) expect(response.text).not.toContain('select 1 as n');
  });

  it('reports a missing SQL UID after deletion even when its role grant was removed', async () => {
    const uid = 'deleted-report';
    await save(uid);
    expect((await authorize([uid])).status).toBe(200);
    expect(await statusOf(member, uid)).toBe(200);
    await app.db.getRepository('flowSql').destroy({ filter: { uid } });
    for (const agent of [member, root]) {
      const bind = await agent.get('/flowSql:getBind').set('X-Locale', 'zh-CN').query({ uid });
      expect(bind.status).toBe(404);
      expect(bind.body.errors[0].message).toBe('SQL（UID：deleted-report）不存在。');
      const run = await agent.post('/flowSql:runById').set('X-Locale', 'en-US').send({ uid });
      expect(run.status).toBe(404);
      expect(run.body.errors[0].message).toBe('SQL (UID: deleted-report) does not exist.');
    }
    await save(uid);
    expect(await statusOf(member, uid)).toBe(403);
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

  it('checks the current role again when executing after an earlier getBind', async () => {
    const uid = 'revenue';
    await save(uid);
    expect((await authorize([uid])).status).toBe(200);
    expect((await member.get('/flowSql:getBind').query({ uid })).status).toBe(200);
    expect((await authorize([uid], false)).status).toBe(200);
    const run = await member.resource('flowSql').runById({ values: { uid, type: 'selectRows' } });
    expect(run.status).toBe(403);
    expect((await member.get('/flowSql:getBind').query({ uid })).status).toBe(403);
  });

  it('uses only the active role unless the user selects combined roles', async () => {
    const uid = 'regional-report';
    await save(uid);
    await createUser('regional', ['!ui.*', '!pm', '!pm.*']);
    const user = await app.db.getRepository('users').create({
      values: { username: 'regional-member', password: '123456', roles: ['m', 'regional'] },
    });
    expect((await authorize([uid], true, 'regional')).status).toBe(200);
    expect(await statusOf(await app.agent().login(user, 'm'), uid)).toBe(403);
    expect(await statusOf(await app.agent().login(user, 'regional'), uid)).toBe(200);
    await root.resource('roles').setSystemRoleMode({ values: { roleMode: 'allow-use-union' } });
    try {
      const combined = await app.agent().login(user, '__union__');
      expect(await statusOf(combined, uid)).toBe(200);
      expect((await authorize([uid], false, 'regional')).status).toBe(200);
      expect(await statusOf(combined, uid)).toBe(403);
    } finally {
      await root.resource('roles').setSystemRoleMode({ values: { roleMode: 'default' } });
    }
  });

  it('checks the chart SQL grant independently of the page menu', async () => {
    const uid = 'old-page-chart';
    expect(await statusOf(root, uid)).toBe(200);
    expect(await statusOf(designer, uid)).toBe(200);
    expect((await root.post('/roles/m/desktopRoutes:add').send([pageId])).status).toBe(200);
    try {
      expect(await statusOf(member, uid)).toBe(403);
      expect((await authorize([uid])).status).toBe(200);
      expect(await statusOf(member, uid)).toBe(200);
    } finally {
      expect((await root.post('/roles/m/desktopRoutes:remove').send([pageId])).status).toBe(200);
    }
    expect(await statusOf(member, uid)).toBe(200);
    expect((await authorize([uid], false)).status).toBe(200);
    expect(await statusOf(member, uid)).toBe(403);
  });

  it('can grant chart and JS queries together and revoke only the chart', async () => {
    await root
      .resource('flowModels')
      .save({ values: { uid: 'script', use: 'JSBlockModel', parentId: 'grid', subKey: 'items', subType: 'array' } });
    await save('script');
    await saveChart('sales-chart', 'grid');
    expect((await authorize(['script', 'sales-chart'])).status).toBe(200);
    await save('script');
    expect(await statusOf(member, 'sales-chart')).toBe(200);
    expect(await statusOf(member, 'script')).toBe(200);
    expect((await authorize(['sales-chart'], false)).status).toBe(200);
    expect(await statusOf(member, 'sales-chart')).toBe(403);
    expect(await statusOf(member, 'script')).toBe(200);
    const other = await createUser('late', ['!ui.*', '!pm', '!pm.*']);
    expect(await statusOf(other, 'script')).toBe(403);
  });

  it('loads parameters and results from the authorized chart UID', async () => {
    const uid = 'chart-with-parameters';
    await saveChart(uid, 'grid');
    await root.resource('flowSql').save({ values: { uid, sql: 'select 9 as n where 9 = {{ctx.user.id}}' } });
    expect((await authorize([uid])).status).toBe(200);
    const bind = await member.resource('flowSql').getBind({ uid });
    expect(bind.body.data.bind).toEqual({ __var1: '{{ctx.user.id}}' });
    const run = await member.resource('flowSql').runById({ values: { uid, type: 'selectRows', bind: { __var1: 9 } } });
    expect(run.body.data).toEqual([{ n: 9 }]);
  });

  it('requires a single UID for both actions', async () => {
    for (const uid of [{ $eq: 'old-report' }, ['old-report'], undefined]) {
      const run = await member.resource('flowSql').runById({ values: { uid, type: 'selectRows' } });
      const bind = await member.resource('flowSql').getBind({ uid });
      expect([run.status, bind.status]).toEqual([400, 400]);
    }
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

  it('lists chart grants by UID without returning SQL text or menu metadata', async () => {
    for (let i = 0; i < 3; i++) await saveChart('monthly-' + i, 'grid');
    expect((await authorize(['monthly-1'])).status).toBe(200);
    const response = await manager
      .get('/flowSqlPermissions:list')
      .query({ roleName: 'm', pageSize: 2, search: 'monthly-' });
    expect(response.status).toBe(200);
    expect(response.body.meta.count).toBe(3);
    expect(response.body.data).toMatchObject([
      { uid: 'monthly-0', allowed: false },
      { uid: 'monthly-1', allowed: true },
    ]);
    for (const row of response.body.data) {
      expect(row).not.toHaveProperty('sql');
      expect(row).not.toHaveProperty('byMenu');
    }
  });

  it('searches SQL names without sharing grants between queries with the same name', async () => {
    const title = '月度销售额';
    for (const uid of ['sales-a', 'sales-b']) {
      const response = await root.resource('flowSql').save({
        values: { uid, title, dataSourceKey: 'main', sql: 'select 1 as n' },
      });
      expect(response.status).toBe(200);
    }
    expect((await authorize(['sales-b'])).status).toBe(200);
    const search = (term: string) => manager.get('/flowSqlPermissions:list').query({ roleName: 'm', search: term });
    const byTitle = await search('销售');
    expect(byTitle.status, byTitle.text).toBe(200);
    expect(byTitle.body.meta.count).toBe(2);
    expect(byTitle.body.data).toMatchObject([
      { uid: 'sales-a', title, dataSourceKey: 'main', allowed: false },
      { uid: 'sales-b', title, allowed: true },
    ]);
    for (const row of byTitle.body.data) expect(row).not.toHaveProperty('updatedAt');
    expect(byTitle.text).not.toContain('select 1 as n');
    expect(await statusOf(member, 'sales-a')).toBe(403);
    expect(await statusOf(member, 'sales-b')).toBe(200);
    const byUid = await search('sales-b');
    expect(byUid.body.data).toMatchObject([{ uid: 'sales-b', title, allowed: true }]);
  });

  it('keeps the same grant when a query is renamed or its name is cleared', async () => {
    const uid = 'budget';
    await save(uid);
    await authorize([uid]);
    for (const [title, expected] of [
      ['Budget', 'Budget'],
      ['New budget', 'New budget'],
      ['', null],
    ]) {
      const response = await root.resource('flowSql').save({ values: { uid, title, sql: 'select 2 as n' } });
      expect(response.status).toBe(200);
      const list = await manager.get('/flowSqlPermissions:list').query({ roleName: 'm', search: uid });
      expect(list.status, list.text).toBe(200);
      expect(list.body.data).toMatchObject([{ uid, title: expected, allowed: true }]);
    }
  });
});
