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

  const remove = (filterByTk: string | string[]) => call(root, 'destroy', { confirmed: true }, { filterByTk });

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
    expect((await call(manager, 'options')).data).toMatchObject({ canEdit: false });
    const options = (await call(root, 'options')).data;
    expect(options.canEdit).toBe(true);
    expect(options).not.toHaveProperty('canRun');
    expect((await call(manager, 'update', { title: 'Not saved' }, { filterByTk: 'old-report' })).status).toBe(403);
    expect((await call(manager, 'destroy', { confirmed: true }, { filterByTk: 'old-report' })).status).toBe(403);
    expect((await manager.post('/flowSql:run').send({ sql: 'select 1' })).status).toBe(403);
    expect(
      (await manager.post('/flowSqlPermissions:authorize').send({ uids: ['old-report'], roleName: 'm', allowed: true }))
        .status,
    ).toBe(403);
    expect(await statusOf(manager, 'old-report')).toBe(403);
  });

  it('does not expose creation through SQL manager even to root', async () => {
    const before = await app.db.getRepository('flowSql').count();
    expect((await call(root, 'create', { uid: 'not-created', sql: 'select 2' })).status).toBe(404);
    expect((await call(root, 'create', { sql: 'select 2' })).status).toBe(404);
    expect(await app.db.getRepository('flowSql').count()).toBe(before);
  });

  it('stores titles on the query and shares name searches with the role editor', async () => {
    const uid = 'created-query';
    const values = { uid, title: 'Balance', sql: 'select 2 as n', dataSourceKey: 'main' };
    expect((await root.resource('flowSql').save({ values })).status).toBe(200);
    expect(await statusOf(member, uid)).toBe(403);
    expect((await list({ search: 'Balance' }))[0]).toMatchObject(values);
    expect(await permissions('Balance')).toMatchObject([{ uid, title: 'Balance', allowed: false }]);
    expect((await call(root, 'update', { title: 'Totals' }, { filterByTk: uid })).status).toBe(200);
    expect((await list({ search: 'Totals' }))[0]).toMatchObject({ uid, title: 'Totals' });
    expect(await permissions('Balance')).toEqual([]);
    expect(await permissions('Totals')).toMatchObject([{ uid, title: 'Totals' }]);
    expect((await remove([uid])).status).toBe(200);
    expect(await find(uid)).toBeUndefined();
    await save(uid);
    expect(await find(uid)).toMatchObject({ title: null, roles: [] });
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
    expect((await grant(uid, true)).status).toBe(200);
    await root.resource('flowSql').save({ values: { uid, sql: 'select 27 as n', dataSourceKey: 'main' } });
    expect((await call(root, 'update', { title: 'Annual' }, params)).status).toBe(200);
    for (const invalid of [
      {},
      { title: null },
      { title: 'Wrong', roles: [] },
      { title: 'Wrong', uid: 'changed' },
      { title: 'Wrong', dataSourceKey: 'main' },
      { title: 'Wrong', sql: 'select 2 as n', previous: { sql: 'select 27 as n', dataSourceKey: 'main' } },
      { title: 'Wrong', updatedAt: new Date() },
    ]) {
      expect((await call(root, 'update', invalid, params)).status).toBe(400);
    }
    expect(await find(uid)).toMatchObject({
      title: 'Annual',
      roles: ['m'],
      sql: 'select 27 as n',
      dataSourceKey: 'main',
    });
    expect(await statusOf(member, uid)).toBe(200);
  });

  it('leaves chart changes to the chart editor and rejects invalid values', async () => {
    const params = { filterByTk: 'old-page-chart' };
    expect((await call(root, 'update', { title: 'Sales by region' }, params)).status).toBe(200);
    expect(await permissions('by region')).toMatchObject([{ uid: 'old-page-chart', title: 'Sales by region' }]);
    expect((await call(root, 'update', { sql: 'select 4' }, params)).status).toBe(400);
    expect((await call(root, 'update', { dataSourceKey: 'main', title: 'Wrong' }, params)).status).toBe(400);
    expect(await find('old-page-chart')).toMatchObject({ title: 'Sales by region', sql: 'select 1 as n' });
    expect((await remove('old-page-chart')).status).toBe(409);
  });

  it('blocks same-UID JS blocks and literal references across saved scripts and events', async () => {
    const modelUid = 'js-report';
    const uids = [modelUid, 'shared_report', 'using-resource', 'using-event', 'from-config'];
    for (const uid of uids) await save(uid);
    await root.resource('flowModels').save({
      values: {
        uid: modelUid,
        use: 'JSBlockModel',
        stepParams: {
          jsSettings: {
            runJs: {
              code: "const id = 'shared_report'; await ctx.sql.runById(id); await ctx.sql.runById(ctx.model.uid);",
            },
          },
          settings: { sqlUid: 'from-config' },
        },
        flowRegistry: {
          refresh: {
            steps: {
              load: {
                use: 'runjs',
                params: {
                  code: 'const r = ctx.makeResource("SQLResource"); r.setFilterByTk("using-resource"); await r.refresh();',
                },
              },
              show: { use: 'runjs', params: { code: 'await ctx.sql.runById(`using-event`);' } },
            },
          },
        },
      },
    });
    for (const uid of uids) {
      const result = await remove(uid);
      expect(result.status, uid).toBe(409);
      expect(result.message).toContain(uid);
      expect(result.message).toContain(modelUid);
      expect(await app.db.getRepository('flowSql').count({ filter: { uid } }), uid).toBe(1);
    }
    expect((await root.resource('flowModels').destroy({ filterByTk: modelUid })).status).toBe(200);
    expect((await remove(uids)).status).toBe(200);
  });

  it('requires confirmation, checks the entire batch and removes grants only for deleted SQL', async () => {
    const free = 'unused-sql';
    const used = 'unused-sql-extra';
    await save(free);
    await save(used);
    await grant(free, true);
    expect((await call(root, 'destroy', {}, { filterByTk: [free] })).status).toBe(400);
    expect((await call(root, 'destroy', { confirmed: 'true' }, { filterByTk: free })).status).toBe(400);
    await root.resource('flowModels').save({
      values: {
        uid: 'action-using-sql',
        use: 'JSItemActionModel',
        stepParams: { clickSettings: { runJs: { code: "await ctx.sql.runById('unused-sql-extra');" } } },
      },
    });
    expect((await remove([free, used])).status).toBe(409);
    expect((await remove([free, 'old-page-chart'])).status).toBe(409);
    expect((await remove([free, 'absent-query'])).status).toBe(404);
    expect(await find(free)).toMatchObject({ roles: ['m'] });
    expect(await find(used)).toBeDefined();
    expect((await remove(free)).status).toBe(200);
    expect(await find(free)).toBeUndefined();
    expect(await app.db.getRepository('flowSqlRoles').count({ filter: { sqlUid: free } })).toBe(0);
  });

  it('allows confirmed deletion when the script computes a UID at runtime', async () => {
    await save('runtime-2027');
    await root.resource('flowModels').save({
      values: {
        uid: 'runtime-block',
        use: 'JSBlockModel',
        stepParams: { jsSettings: { runJs: { code: "await ctx.sql.runById('runtime-' + year);" } } },
      },
    });
    expect((await remove('runtime-2027')).status).toBe(200);
    expect(await find('runtime-2027')).toBeUndefined();
  });

  it.each([
    ['regional-sales', 'ctx.resource.setFilterByTk("regional-sales");'],
    ['chained-sales', "ctx.resource.setDataSourceKey('main').setFilterByTk('chained-sales');"],
    ['aliased-sales', "const r = ctx.resource; r.setFilterByTk('aliased-sales');"],
    ['constant-sales', "const id = 'constant-sales'; ctx.resource.setFilterByTk(id);"],
    ['local-sales', "const 查询编号 = 'local-sales'; ctx.resource.setFilterByTk(查询编号);"],
    ['commented-sales', "const id = 'commented-sales' // Sales report\nctx.resource.setFilterByTk(id);"],
    ['alias-sales', "const 资源 = ctx.resource; const id = 'alias-sales' /* Report */\n资源.setFilterByTk(id);"],
  ])('protects fixed SQL UID %s in a later RunJS step of the same event flow', async (uid, code) => {
    const unused = 'unrelated-' + uid;
    for (const id of [uid, unused]) await save(id);
    await grant(uid, true);
    const model = {
      uid: 'board-' + uid,
      use: 'JSBlockModel',
      flowRegistry: {
        sales: { on: 'beforeRender', steps: { load: { use: 'runjs', sort: 2 }, init: { use: 'runjs', sort: 1 } } },
        other: { on: 'click', steps: { load: { use: 'runjs' } } },
      },
      stepParams: {
        sales: {
          init: { code: "ctx.initResource('SQLResource');" },
          load: {
            code: `${code} await ctx.resource.refresh();
              const records = ctx.makeResource('SingleRecordResource');
              records.setFilterByTk('${unused}');`,
          },
        },
        other: { load: { code: `ctx.resource.setFilterByTk('${unused}');` } },
      },
    };
    expect((await root.resource('flowModels').save({ values: model })).status).toBe(200);
    const result = await remove([unused, uid]);
    expect(result.status).toBe(409);
    expect(result.message).toContain(uid);
    expect(result.message).toContain(model.uid);
    expect(await find(uid)).toMatchObject({ roles: ['m'] });
    expect(await statusOf(member, uid)).toBe(200);
    expect((await remove(unused)).status).toBe(200);
  });

  it('protects both fixed SQL UIDs when branches reuse a local name', async () => {
    const uids = ['east-sales', 'all-sales'];
    for (const uid of uids) await save(uid);
    const code = `
      if (ctx.record?.region === 'east') {
        const uid = 'east-sales';
        ctx.resource.setFilterByTk(uid);
      } else {
        const uid = 'all-sales';
        ctx.resource.setFilterByTk(uid);
      }
      await ctx.resource.refresh();
    `;
    const steps = {
      init: { use: 'runjs', sort: 1, defaultParams: { code: "ctx.initResource('SQLResource');" } },
      load: { use: 'runjs', sort: 2, defaultParams: { code } },
    };
    const model = { uid: 'branch-board', use: 'JSBlockModel', flowRegistry: { sales: { on: 'beforeRender', steps } } };
    expect((await root.resource('flowModels').save({ values: model })).status).toBe(200);
    for (const uid of uids) {
      const result = await remove(uid);
      expect(result.status, uid).toBe(409);
      expect(result.message).toContain(uid);
      expect(await find(uid)).toBeDefined();
    }
  });

  it('checks later batches of saved models and ignores unrelated record IDs', async () => {
    await save('final-report');
    await save('record-id');
    const models = app.db.getModel('flowModels');
    const entries = Array.from({ length: 101 }, (_, i) => ({
      uid: 'report-' + String(i).padStart(3, '0'),
      options: {
        use: 'JSBlockModel',
        stepParams: {
          jsSettings: { runJs: { code: i === 100 ? "ctx.sql.runById('final-report')" : "ctx.sql.runById('other')" } },
          itemSettings: { runJs: { code: "ctx.resource.setFilterByTk('record-id')" } },
        },
      },
    }));
    await models.bulkCreate(entries);
    try {
      const blocked = await remove('final-report');
      expect(blocked.status).toBe(409);
      expect(blocked.message).toContain('report-100');
      expect((await remove('record-id')).status).toBe(200);
    } finally {
      await models.destroy({ where: { uid: entries.map((entry) => entry.uid) } });
    }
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
    expect((await remove([uid])).status).toBe(409);
    await root.resource('flowModels').destroy({ filterByTk: 'open-report' });
    expect(await find(uid)).toMatchObject(expected);
  });
});
