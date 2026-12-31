/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { PluginFlowEngineServer } from '../plugin';
import type FlowModelRepository from '../repository';
import { createFlowEngineMockServer } from './test-utils';

type Agent = ReturnType<MockServer['agent']>;
const layout = 'admin-layout-model';
const chart = (uid: string, sql: string, sqlDatasource?: string) => ({
  uid,
  use: 'ChartBlockModel',
  stepParams: { chartSettings: { configure: { query: { mode: 'sql', sql, sqlDatasource } } } },
});

describe.runIf(['postgres', 'sqlite'].includes(process.env.DB_DIALECT))('saved SQL on authorized pages', () => {
  let app: MockServer;
  let server: Server;
  let root: Agent;
  let admin: Agent;
  let designer: Agent;
  let member: Agent;
  let restricted: Agent;
  let memberId: number;
  let models: FlowModelRepository;
  const run = (agent: Agent, uid: unknown, options = {}) =>
    agent.post('/flowSql:runById').send({ uid, type: 'selectRows', ...options });
  const getBind = (agent: Agent, uid: unknown, context?: object) =>
    agent.get('/flowSql:getBind').query({ uid, sqlContext: JSON.stringify(context) });
  const save = async (uid: string, sql: string, dataSourceKey?: string) => {
    const response = await root.post('/flowSql:save').send({ uid, sql, dataSourceKey });
    expect(response.status).toBe(200);
  };
  async function page(uid: string, parentId?: number, pageLayout = layout) {
    const routes = app.db.getRepository('desktopRoutes');
    const page = await routes.create({
      values: { type: 'flowPage', parentId, schemaUid: uid, title: uid, enableTabs: false, uiLayouts: [pageLayout] },
    });
    const tab = await routes.create({
      values: { type: 'tabs', parentId: page.id, schemaUid: uid + '-tab', hidden: true, uiLayouts: [pageLayout] },
    });
    const grid = uid + '-grid';
    await models.ensureRouteContent({ uid: grid, parentId: uid + '-tab', subKey: 'grid', use: 'BlockGridModel' });
    return { page, tab, grid };
  }
  const mount = (parentId: string, model: object) =>
    models.upsertModel({ parentId, subKey: 'items', subType: 'array', ...model });

  beforeAll(async () => {
    app = await createFlowEngineMockServer({
      acl: true,
      registerActions: true,
      plugins: [
        'error-handler',
        'users',
        'auth',
        'client',
        'field-sort',
        'acl',
        'ui-schema-storage',
        'system-settings',
        'data-source-main',
        'data-source-manager',
        'ui-layout',
        'flow-engine',
        'ui-templates',
      ],
    });
    // Use one loopback listener for all roles, including concurrent first-use requests.
    server = createServer(app.callback());
    await once(server.listen(0, '127.0.0.1'), 'listening');
    const users = app.db.getRepository('users');
    const roles = app.db.getRepository('roles');
    await roles.create({ values: { name: 'designer', snippets: ['ui.flowSql'] } });
    await roles.create({ values: { name: 'restricted', strategy: { actions: ['create', 'view:own'] } } });
    root = await app.agent(server).login(await users.findOne({ filterByTk: 1 }), 'root');
    admin = await app.agent(server).login(await users.create({ values: { roles: ['admin'] } }), 'admin');
    designer = await app.agent(server).login(await users.create({ values: { roles: ['designer'] } }), 'designer');
    const user = await users.create({ values: { roles: ['member'] } });
    memberId = user.id;
    member = await app.agent(server).login(user, 'member');
    restricted = await app.agent(server).login(await users.create({ values: { roles: ['restricted'] } }), 'restricted');
    models = app.db.getCollection('flowModels').repository as FlowModelRepository;
    await save('standalone', 'select 1 as n');
    const { grid } = await page('dashboard');
    const sql =
      "select cast({{ctx.user.id}} as integer) as n, '{% if ctx.user.id %}yes{% else %}no{% endif %}' as label";
    await save('report', sql);
    await mount(grid, chart('report', sql));
  }, 60000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await app?.destroy();
  });

  it('keeps direct SQL and management operations available to root and SQL designers', async () => {
    for (const agent of [root, designer]) {
      expect((await getBind(agent, 'standalone')).status).toBe(200);
      expect((await run(agent, 'standalone')).body.data).toEqual([{ n: 1 }]);
      expect((await agent.get('/flowSql:list')).status).toBe(200);
      expect((await agent.post('/flowSql:run').send({ sql: 'select 2 as n' })).status).toBe(200);
      expect((await agent.post('/flowSql:save').send({ uid: 'preview', sql: 'select 2 as n' })).status).toBe(200);
    }
  });

  it('keeps standalone templates and management operations unavailable to page users', async () => {
    for (const agent of [member, restricted]) {
      expect((await getBind(agent, 'standalone')).status).toBe(404);
      expect((await run(agent, 'standalone')).status).toBe(404);
      expect((await agent.get('/flowSql:list')).status).toBe(403);
      expect((await agent.post('/flowSql:run').send({ sql: 'select 1' })).status).toBe(403);
      expect((await agent.post('/flowSql:save').send({ uid: 'other', sql: 'select 1' })).status).toBe(403);
    }
    expect((await getBind(restricted, 'report')).status).toBe(404);
    expect((await run(restricted, 'report')).status).toBe(404);
  });

  it('returns the original template metadata on an authorized tab and accepts resolved variables', async () => {
    const sqlContext = { modelUid: 'report', views: [{ uid: 'dashboard' }] };
    const info = await getBind(member, 'report', sqlContext);
    expect(info.status).toBe(200);
    expect(info.body.data).toEqual({
      bind: { __var1: '{{ctx.user.id}}' },
      liquidContext: { user: { id: '{{ctx.user.id}}' } },
    });
    const result = await run(member, 'report', {
      sqlContext,
      bind: { __var1: memberId },
      liquidContext: { user: { id: memberId } },
    });
    expect(result.status).toBe(200);
    expect(result.body.data).toEqual([{ n: Number(memberId), label: 'yes' }]);
  });

  it('rejects missing and non-scalar identifiers before lookup and hides unknown or stale bindings', async () => {
    for (const uid of [undefined, '', '  ', null, [], ['report'], 5, {}, { $notEmpty: true }]) {
      expect((await run(member, uid)).status).toBe(400);
    }
    for (const uid of [undefined, '', ' ', { $notEmpty: true }, ['report', 'other']]) {
      expect((await getBind(member, uid)).status).toBe(400);
    }
    for (const uid of ['missing', ' report', 'report ']) {
      expect((await getBind(root, uid)).status).toBe(404);
      expect((await run(member, uid)).status).toBe(404);
    }
    const sql = 'select 3 as n';
    await save('stale', sql);
    await mount('dashboard-grid', chart('stale', 'select 4 as n'));
    expect((await run(member, 'stale')).status).toBe(404);
    await mount('dashboard-grid', chart('stale', sql, 'another'));
    expect((await getBind(member, 'stale')).status).toBe(404);
  });

  it('does not reuse an earlier menu decision after revocation', async () => {
    const { grid, page: route } = await page('finance');
    await save('balance', 'select 1');
    await mount(grid, chart('balance', 'select 1'));
    expect((await getBind(member, 'balance')).status).toBe(200);
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, 'balance')).status).toBe(404);
    expect((await getBind(member, 'balance')).status).toBe(404);
    expect((await run(member, 'report', { sqlContext: { modelUid: 'report', layout: 'other' } })).status).toBe(404);
  });

  it('keeps database filter semantics for saved queries and column aliases', async () => {
    const sql = `select 1 as n, 'Alice' as label, 12 as "销售额（元）" union all select 2, '50%_off', 8;`;
    await save('filterable', sql);
    await mount('dashboard-grid', chart('filterable', sql));
    const filters = [
      { label: { $includes: 'al' } },
      { label: { $includes: '_' } },
      { label: { $includes: '%' } },
      { label: { $includes: ['Alice', 'Bob'] } },
      { label: { $notStartsWith: 'A' } },
      { '销售额（元）': { $gte: 10 } },
      { $and: [{ n: { $in: [1] } }, { label: 'Alice' }] },
    ];
    for (const filter of filters) {
      const result = await run(member, 'filterable', { filter });
      expect(result.status).toBe(200);
      expect(result.body.data).toEqual(await app.db.runSQL(sql, { type: 'selectRows', filter }));
    }
    expect((await run(member, 'filterable', { type: 'selectRow', filter: { n: 2 } })).body.data).toMatchObject({
      n: 2,
      label: '50%_off',
    });
  });

  it('keeps the saved data source and the original fallback for queries without a source', async () => {
    const runSQL = vi.fn(async () => [{ n: 73 }]);
    const sources = app.dataSourceManager.dataSources;
    const key = 'sql-test-proxy';
    sources.set(key, { collectionManager: { db: { runSQL } } } as unknown as ReturnType<
      typeof app.dataSourceManager.get
    >);
    try {
      for (const source of [undefined, key, 'main']) {
        const uid = 'source-' + (source || 'fallback');
        const sql = 'select 1 as n';
        await save(uid, sql, source);
        await mount('dashboard-grid', chart(uid, sql, source));
        const result = await run(member, uid, { dataSourceKey: source === key ? 'main' : key });
        expect(result.status).toBe(200);
        expect(result.body.data).toEqual([{ n: source === 'main' ? 1 : 73 }]);
      }
      expect(runSQL).toHaveBeenCalledTimes(2);
    } finally {
      sources.delete(key);
    }
  });

  function jsBlock(uid: string, code: string) {
    return { uid, use: 'JSBlockModel', stepParams: { jsSettings: { runJs: { version: 'v2', code } } } };
  }

  it('supports existing same-UID SQLResource blocks with variables and dynamically assembled SQL', async () => {
    const uid = 'js-resource';
    await save(uid, 'select cast({{ctx.user.id}} as integer) as n');
    await mount(
      'dashboard-grid',
      jsBlock(
        uid,
        `
      const uid = ctx.model.uid;
      const sql = ['select', 'cast({{ctx.user.id}} as integer) as n'].join(' ');
      if (ctx.flowSettingsEnabled) await ctx.sql.save({ uid, sql });
      ctx.useResource('SQLResource');
      ctx.resource.setFilterByTk(uid);
      await ctx.resource.refresh();`,
      ),
    );

    // Clients predating sqlContext only sent the SQL UID and their resolved parameters.
    expect((await getBind(member, uid)).body.data).toEqual({ bind: { __var1: '{{ctx.user.id}}' }, liquidContext: {} });
    const response = await run(member, uid, { bind: { __var1: memberId } });
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{ n: Number(memberId) }]);
    expect((await getBind(restricted, uid)).status).toBe(404);
    expect((await run(restricted, uid)).status).toBe(404);
  });

  it('uses the same-UID binding after the JS source changes and rechecks the menu on execution', async () => {
    const uid = 'js-runtime';
    const { grid, page: route } = await page('js-page');
    const sqlContext = { modelUid: uid, views: [{ uid: 'js-page' }] };
    await save(uid, 'select 8 as n');
    await mount(grid, jsBlock(uid, 'await ctx.sql.runById(ctx.model.uid);'));
    expect((await getBind(member, uid, sqlContext)).status).toBe(200);
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 8 }]);

    await mount(grid, jsBlock(uid, 'ctx.render(<div>Updated</div>);'));
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 8 }]);
    await app.db.getRepository('rolesDesktopRoutes').destroy({
      filter: { roleName: 'member', desktopRouteId: route.id },
    });
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
    expect((await getBind(member, uid, sqlContext)).status).toBe(404);
  });

  const saveInBlock = (agent: Agent, modelUid: unknown, uid: unknown, sql: string) =>
    agent.post('/flowSql:save').send({ uid, sql, modelUid });
  const countBindings = (filter: Record<string, string>) => app.db.getRepository('flowSqlBindings').count({ filter });

  it('does not expose separate binding management actions', () => {
    expect(app.resourceManager.getRegisteredHandler('flowSql:bind')).toBeUndefined();
    expect(app.resourceManager.getRegisteredHandler('flowSql:unbind')).toBeUndefined();
  });

  const recover = (
    actor: Agent,
    uid: string,
    sqlContext: { modelUid: string; views?: { uid: string }[]; references?: string[] },
    bind: Record<string, unknown> = {},
  ) => run(actor, uid, { sqlContext: { ...sqlContext, recovery: true }, bind });

  it('recovers saved runById and SQLResource blocks with dynamic IDs on the same model', async () => {
    const { grid, page: route } = await page('legacy-page');
    const modelUid = 'legacy-dynamic';
    const code =
      "const key=chooseReport(); await ctx.sql.runById(key); ctx.initResource('SQLResource'); ctx.resource.setFilterByTk(secondKey); await ctx.resource.refresh();";
    const sqlContext = { modelUid, views: [{ uid: 'legacy-page' }] };
    await mount(grid, jsBlock(modelUid, code));
    for (const [uid, actor] of [
      ['historic-first', root],
      ['historic-second', admin],
    ] as const) {
      await save(uid, 'select cast({{ctx.user.id}} as integer) as n');
      expect((await getBind(member, uid, sqlContext)).status).toBe(404);
      expect((await run(member, uid, { sqlContext })).status).toBe(404);
      expect((await recover(actor, uid, sqlContext, { __var1: 1 })).body.data).toEqual([{ n: 1 }]);
      expect((await getBind(actor, uid, sqlContext)).status).toBe(200);
      expect((await run(actor, uid, { sqlContext, bind: { __var1: 1 } })).status).toBe(200);
      expect((await recover(actor, uid, sqlContext, { __var1: 1 })).body.data).toEqual([{ n: 1 }]);
      expect((await getBind(member, uid, sqlContext)).status).toBe(200);
      expect((await run(member, uid, { sqlContext, bind: { __var1: memberId } })).body.data).toEqual([
        { n: Number(memberId) },
      ]);
      expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
    }
    expect(await countBindings({ modelUid })).toBe(2);
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, 'historic-first', { sqlContext })).status).toBe(404);
  });

  it.each(['admin', 'root'])('recovers a saved script on a normal page load and reload as %s', async (role) => {
    const actor = role === 'admin' ? admin : root;
    const uid = 'normal-report-' + role;
    const modelUid = 'normal-block-' + role;
    const code = 'await ctx.sql.runById(reportId);';
    const location = { modelUid, views: [{ uid: 'dashboard' }] };
    const probe = { ...location, checkLegacyBinding: true };
    await mount('dashboard-grid', jsBlock(modelUid, code));
    await save(uid, 'select 23 as n');
    expect((await getBind(actor, uid, probe)).body.data.needsBinding).toBe(true);
    expect(await countBindings({ modelUid })).toBe(0);
    expect((await recover(member, uid, location)).status).toBe(403);
    expect((await run(actor, uid, { sqlContext: { ...location, recovery: true, preview: true } })).status).toBe(400);
    expect((await run(member, uid, { sqlContext: location })).status).toBe(404);
    expect(await countBindings({ modelUid })).toBe(0);

    expect((await recover(actor, uid, location)).body.data).toEqual([{ n: 23 }]);
    expect((await getBind(actor, uid, probe)).body.data.needsBinding).toBeUndefined();
    for (const user of [actor, member]) {
      expect((await run(user, uid, { sqlContext: location })).body.data).toEqual([{ n: 23 }]);
    }
    expect(await countBindings({ modelUid, sqlUid: uid })).toBe(1);
  });

  it('keeps metadata read-only and creates no ownership if the actual query fails', async () => {
    const modelUid = 'broken-block';
    const code = 'await ctx.sql.runById(query)';
    const uid = 'broken-query';
    await mount('dashboard-grid', jsBlock(modelUid, code));
    await save(uid, 'select * from missing_table_for_saved_sql_test');
    const info = await getBind(admin, uid, { modelUid, checkLegacyBinding: true });
    expect(info.body.data.needsBinding).toBe(true);
    expect(await countBindings({ modelUid })).toBe(0);
    expect((await recover(admin, uid, { modelUid })).status).toBeGreaterThanOrEqual(400);
    expect(await countBindings({ modelUid })).toBe(0);
    expect((await getBind(member, uid, { modelUid })).status).toBe(404);
    await save(uid, 'select 31 as n');
    expect((await recover(admin, uid, { modelUid })).body.data).toEqual([{ n: 31 }]);
    expect(await countBindings({ modelUid })).toBe(1);
  });

  it.each(['query', 'script'])(
    'checks the SQL and model independently of a %s edit during execution',
    async (change) => {
      const uid = 'revision-query-' + change;
      const modelUid = 'revision-owner-' + change;
      const code = 'await ctx.sql.runById(reportId);';
      await mount('dashboard-grid', jsBlock(modelUid, code));
      await save(uid, 'select 1 as n');
      const plugin = app.pm.get('flow-engine') as PluginFlowEngineServer;
      const execute = plugin.runSQLByDataSourceKey.bind(plugin);
      const spy = vi.spyOn(plugin, 'runSQLByDataSourceKey').mockImplementationOnce(async (...args) => {
        const rows = await execute(...args);
        if (change === 'query') await save(uid, 'select 2 as n');
        else await mount('dashboard-grid', jsBlock(modelUid, 'return 1;'));
        return rows;
      });
      try {
        const status = change === 'query' ? 404 : 200;
        expect((await recover(admin, uid, { modelUid })).status).toBe(status);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(await countBindings({ modelUid })).toBe(change === 'query' ? 0 : 1);
        expect((await getBind(member, uid, { modelUid })).status).toBe(status);
      } finally {
        spy.mockRestore();
      }
    },
  );

  it('uses the model UID for nested RunJS and chart callbacks without a script or version in the request', async () => {
    const inner = "await ctx.sql.runById('nested-query')";
    const outer = `await ctx.runjs(${JSON.stringify(inner)}, undefined, { version: 'v1' });`;
    const event = 'chart.on("click", () => ctx.sql.runById("callback-query"));';
    await mount('dashboard-grid', jsBlock('nested-owner', outer));
    await mount('dashboard-grid', {
      uid: 'callback-owner',
      use: 'ChartBlockModel',
      stepParams: { chartSettings: { configure: { chart: { events: { raw: event } } } } },
    });
    for (const [modelUid, uid] of [
      ['nested-owner', 'nested-query'],
      ['callback-owner', 'callback-query'],
    ]) {
      const ctx = { modelUid };
      await save(uid, 'select 17 as n');
      expect(await countBindings({ modelUid })).toBe(0);
      expect((await run(member, uid, { sqlContext: ctx })).status).toBe(404);
      expect((await recover(admin, uid, ctx)).status).toBe(200);
      expect(await countBindings({ modelUid, sqlUid: uid })).toBe(1);
      expect((await run(member, uid, { sqlContext: ctx })).body.data).toEqual([{ n: 17 }]);
    }
  });

  it('keeps configuration and diagnostic reads side effect free until a normal administrator visit', async () => {
    const uid = 'configuration-query';
    const modelUid = 'configuration-block';
    const location = { modelUid, views: [{ uid: 'dashboard' }] };
    const preview = { ...location, preview: true };
    await mount('dashboard-grid', jsBlock(modelUid, 'await ctx.sql.runById(reportId);'));
    await save(uid, 'select 37 as n');
    for (const actor of [admin, root]) {
      expect((await getBind(actor, uid, preview)).status).toBe(404);
      expect((await getBind(actor, uid, { ...preview, checkLegacyBinding: true })).status).toBe(404);
      expect((await recover(actor, uid, preview)).status).toBe(400);
      expect(await countBindings({ modelUid })).toBe(0);
    }
    expect((await recover(admin, uid, location)).body.data).toEqual([{ n: 37 }]);
    expect((await getBind(admin, uid, preview)).status).toBe(200);
    expect((await run(admin, uid, { sqlContext: preview })).body.data).toEqual([{ n: 37 }]);
    expect((await run(member, uid, { sqlContext: location })).body.data).toEqual([{ n: 37 }]);
    expect(await countBindings({ modelUid })).toBe(1);
  });

  it('rejects recovery for previews, malformed requests, non-admins and invalid paths and leaves plain requests unlinked', async () => {
    const uid = 'preview-only';
    const modelUid = 'js-preview';
    const code = 'await ctx.sql.runById(getId());';
    const sqlContext = { modelUid, views: [{ uid: 'dashboard' }] };
    await save(uid, 'select 1 as n');
    await mount('dashboard-grid', jsBlock(modelUid, code));
    for (const actor of [root, admin]) {
      await getBind(actor, uid, sqlContext);
      await run(actor, uid, { sqlContext });
      expect(await countBindings({ modelUid })).toBe(0);
    }
    for (const actor of [designer, member, restricted]) {
      expect((await recover(actor, uid, sqlContext)).status).toBe(403);
    }
    for (const recovery of [false, {}, 'true']) {
      expect((await run(root, uid, { sqlContext: { ...sqlContext, recovery } })).status).toBe(400);
    }
    expect((await getBind(root, uid, { ...sqlContext, checkLegacyBinding: true, preview: true })).status).toBe(404);
    expect((await recover(root, uid, { modelUid, views: [{ uid: 'not-this-page' }] })).status).toBe(404);
    expect((await recover(root, uid, { modelUid: 'report' })).status).toBe(404);
    expect((await recover(root, 'not-saved', sqlContext)).status).toBe(404);
    expect(await countBindings({ modelUid })).toBe(0);
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
  });

  it('checks all popup entries and named reference targets before automatically binding a legacy v1 block', async () => {
    const uid = 'in-popup-old';
    const modelUid = 'historical-target';
    const code =
      'ctx.useResource("SQLResource"); ctx.resource.setFilterByTk(currentReport); await ctx.resource.refresh();';
    const templateUid = 'old-js-template';
    await models.insertModel({ uid: modelUid, use: 'JSBlockModel', stepParams: { jsSettings: { runJs: { code } } } });
    await save(uid, 'select 81 as n');
    const templates = app.db.getRepository('flowModelTemplates');
    await templates.create({ values: { uid: templateUid, name: 'Legacy JS', type: 'block', targetUid: modelUid } });
    const ref = {
      uid: 'old-reference',
      use: 'ReferenceBlockModel',
      stepParams: { referenceSettings: { target: { targetUid: modelUid, mode: 'reference', templateUid } } },
    };
    await models.insertModel(popup('external-owner', ref));
    const entry = {
      uid: 'legacy-entry',
      use: 'PopupCollectionActionModel',
      stepParams: { popupSettings: { openView: { uid: 'external-owner' } } },
    };
    await mount('dashboard-grid', popup('level-one', popup('level-two', entry)));
    const sqlContext = {
      modelUid,
      views: ['dashboard', 'level-one', 'level-two', 'legacy-entry'].map((uid) => ({ uid })),
      references: [ref.uid],
    };
    const auto = (context: typeof sqlContext) => recover(root, uid, context);
    expect((await auto({ ...sqlContext, references: [] })).status).toBe(404);
    expect((await auto({ ...sqlContext, views: sqlContext.views.filter((v) => v.uid !== 'level-two') })).status).toBe(
      404,
    );
    await templates.update({ filterByTk: templateUid, values: { targetUid: 'unrelated' } });
    expect((await auto(sqlContext)).status).toBe(404);
    expect(await countBindings({ modelUid })).toBe(0);
    await templates.update({ filterByTk: templateUid, values: { targetUid: modelUid } });
    expect((await auto(sqlContext)).status).toBe(200);
    expect((await getBind(member, uid, sqlContext)).status).toBe(200);
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 81 }]);
    expect((await run(member, uid, { sqlContext: { ...sqlContext, references: [] } })).status).toBe(404);
    expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
  });

  it('recovers an unversioned JS action under a referenced block inside nested popups', async () => {
    const uid = 'legacy-action-report';
    const modelUid = 'record-action';
    const code = 'await ctx.sql.runById(getReportId());';
    const target = 'shared-table';
    await models.insertModel({ uid: target, use: 'TableBlockModel' });
    await mount(target, {
      uid: modelUid,
      use: 'JSRecordActionModel',
      stepParams: { clickSettings: { runJs: { code } } },
    });
    const ref = {
      uid: 'table-ref',
      use: 'ReferenceBlockModel',
      stepParams: { referenceSettings: { target: { targetUid: target, mode: 'reference' } } },
    };
    await mount('dashboard-grid', popup('row-opening', popup('row-nested', ref)));
    const sqlContext = {
      modelUid,
      views: ['dashboard', 'row-opening', 'row-nested'].map((uid) => ({ uid })),
      references: [ref.uid],
    };
    await save(uid, 'select 94 as n');
    expect((await recover(root, uid, { ...sqlContext, references: [] })).status).toBe(404);
    expect((await recover(root, uid, sqlContext)).status).toBe(200);
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 94 }]);
    expect((await run(member, uid, { sqlContext: { ...sqlContext, references: [] } })).status).toBe(404);
    expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
  });

  it('excludes chart and same-UID templates and skips existing pairs during recovery', async () => {
    const modelUid = 'js-probing';
    const code = 'await ctx.sql.runById(key)';
    const sqlContext = { modelUid, checkLegacyBinding: true };
    await mount('dashboard-grid', jsBlock(modelUid, code));
    await mount('dashboard-grid', jsBlock('js-owned', code));
    await save('js-owned', 'select 4 as n');
    await save(modelUid, 'select 5 as n');
    expect((await saveInBlock(designer, 'js-owned', 'someones-report', 'select 6 as n')).status).toBe(200);
    for (const uid of ['report', 'js-owned']) {
      expect((await getBind(root, uid, sqlContext)).status).toBe(404);
      expect((await recover(root, uid, sqlContext)).status).toBe(404);
      expect((await run(member, uid, { sqlContext })).status).toBe(404);
    }
    for (const [uid, owner] of [
      ['report', 'report'],
      ['js-owned', 'js-owned'],
      [modelUid, modelUid],
      ['someones-report', 'js-owned'],
    ]) {
      const info = await getBind(root, uid, { modelUid: owner, checkLegacyBinding: true });
      expect(info.status).toBe(200);
      expect(info.body.data.needsBinding).toBeUndefined();
    }
    expect(await countBindings({ modelUid })).toBe(0);
    expect(await countBindings({ sqlUid: 'report' })).toBe(0);
  });

  it('recovers each missing model and SQL pair once, including concurrent requests', async () => {
    const uid = 'orphan-race';
    const code = 'ctx.sql.runById(report)';
    const owners = ['reader-first', 'reader-second'];
    await save(uid, 'select 7 as n');
    for (const modelUid of owners) {
      await mount('dashboard-grid', jsBlock(modelUid, code));
      const probe = { modelUid, checkLegacyBinding: true };
      const result = await getBind(admin, uid, probe);
      expect(result.body.data).toMatchObject({ needsBinding: true, bind: {}, liquidContext: {} });
      expect((await run(admin, uid, { sqlContext: probe })).status).toBe(404);
      for (const actor of [member, designer]) expect((await getBind(actor, uid, probe)).status).toBe(404);
    }
    expect(await countBindings({ sqlUid: uid })).toBe(0);
    const runOwner = (modelUid: string) => recover(root, uid, { modelUid });
    const requests = [owners[0], owners[1], owners[0]];
    const results =
      process.env.DB_DIALECT === 'postgres'
        ? await Promise.all(requests.map(runOwner))
        : [await runOwner(owners[0]), await runOwner(owners[1]), await runOwner(owners[0])];
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(await countBindings({ sqlUid: uid })).toBe(2);
    for (const modelUid of owners) {
      const info = await getBind(root, uid, { modelUid, checkLegacyBinding: true });
      expect(info.status).toBe(200);
      expect(info.body.data.needsBinding).toBeUndefined();
      expect((await run(member, uid, { sqlContext: { modelUid } })).body.data).toEqual([{ n: 7 }]);
    }
  });

  it('keeps a shared query unlinked in a popup preview until the saved block runs normally', async () => {
    const uid = 'preview-shared';
    const modelUid = 'preview-child';
    const code = "ctx.initResource('SQLResource'); await ctx.resource.setFilterByTk(getId()).refresh();";
    await mount('dashboard-grid', jsBlock('preview-original', code));
    await mount('dashboard-grid', popup('preview-outer', popup('preview-inner', jsBlock(modelUid, code))));
    expect((await saveInBlock(designer, 'preview-original', uid, 'select 23 as n')).status).toBe(200);
    const sqlContext = { modelUid, views: [{ uid: 'dashboard' }, { uid: 'preview-outer' }, { uid: 'preview-inner' }] };
    const draft = { ...sqlContext, preview: true };
    expect((await getBind(admin, uid, draft)).status).toBe(404);
    expect((await run(admin, uid, { sqlContext: draft })).status).toBe(404);
    expect((await recover(admin, uid, draft)).status).toBe(400);
    expect(await countBindings({ sqlUid: uid })).toBe(1);
    expect((await run(member, uid, { sqlContext })).status).toBe(404);

    expect((await recover(admin, uid, sqlContext)).body.data).toEqual([{ n: 23 }]);
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 23 }]);
    expect((await run(admin, uid, { sqlContext: draft })).body.data).toEqual([{ n: 23 }]);
    expect(await countBindings({ sqlUid: uid })).toBe(2);
  });

  it('recovers a shared query only for a saved and authorized second script, preserving both menu paths', async () => {
    const uid = 'shared-report';
    const original = 'first-account';
    const second = 'other-account';
    const code = 'await ctx.sql.runById(getName())';
    const sql = 'select 17 as n';
    const { grid, page: route } = await page('shared-reports');
    await mount('dashboard-grid', jsBlock(original, code));
    await mount(grid, jsBlock(second, code));
    expect((await saveInBlock(designer, original, uid, sql)).status).toBe(200);
    const context = { modelUid: second, views: [{ uid: 'shared-reports' }] };
    const probe = { ...context, checkLegacyBinding: true };
    const metadata = await getBind(admin, uid, probe);
    expect(metadata.status).toBe(200);
    expect(metadata.body.data.needsBinding).toBe(true);
    expect((await getBind(member, uid, probe)).status).toBe(404);
    expect((await run(member, uid, { sqlContext: context })).status).toBe(404);
    expect((await recover(member, uid, context)).status).toBe(403);
    expect((await run(admin, uid, { sqlContext: { ...context, recovery: true, preview: true } })).status).toBe(400);
    expect((await recover(admin, uid, { ...context, views: [{ uid: 'dashboard' }] })).status).toBe(404);
    expect(await countBindings({ sqlUid: uid })).toBe(1);
    expect((await recover(admin, uid, context)).status).toBe(200);
    expect((await recover(admin, uid, context)).status).toBe(200);
    expect(await countBindings({ sqlUid: uid })).toBe(2);
    expect((await getBind(admin, uid, probe)).body.data.needsBinding).toBeUndefined();
    expect((await run(member, uid, { sqlContext: context })).body.data).toEqual([{ n: 17 }]);
    expect((await app.db.getRepository('flowSql').findOne({ filterByTk: uid })).get('sql')).toBe(sql);
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, uid, { sqlContext: context })).status).toBe(404);
    expect((await run(member, uid, { sqlContext: { modelUid: original } })).body.data).toEqual([{ n: 17 }]);
  });

  it.each([
    'JSActionModel',
    'JSRecordActionModel',
    'JSCollectionActionModel',
    'JSFormActionModel',
    'FilterFormJSActionModel',
    'JSItemActionModel',
    'JSFieldModel',
    'JSEditableFieldModel',
    'JSColumnModel',
    'JSItemModel',
  ])('supports saved and legacy SQL in %s', async (use) => {
    const modelUid = 'owner-' + use;
    const uid = 'legacy-' + use;
    const code = 'await ctx.sql.runById(dynamicId)';
    const flowKey = use.includes('Action') && use !== 'JSItemActionModel' ? 'clickSettings' : 'jsSettings';
    await mount('dashboard-grid', {
      uid: modelUid,
      use,
      stepParams: { [flowKey]: { runJs: { code, version: 'v2' } } },
    });
    const sqlContext = { modelUid };
    await save(modelUid, 'select 7 as n');
    expect((await run(member, modelUid, { sqlContext })).body.data).toEqual([{ n: 7 }]);
    await save(uid, 'select 8 as n');
    expect((await getBind(root, uid, { modelUid, checkLegacyBinding: true })).body.data?.needsBinding).toBe(true);
    expect((await recover(root, uid, sqlContext)).status).toBe(200);
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 8 }]);
    expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
    const created = 'new-' + use;
    expect((await saveInBlock(designer, modelUid, created, 'select 9 as n')).status).toBe(200);
    expect((await run(member, created, { sqlContext })).body.data).toEqual([{ n: 9 }]);
  });

  it('resolves saved event, linkage, custom variable and default scripts at their own menu paths', async () => {
    const code = 'await ctx.sql.runById(chooseUid());';
    const examples = [
      { flowRegistry: { onClick: { steps: { exec: { use: 'runjs', defaultParams: { code } } } } } },
      { flowRegistry: { onClick: { steps: { exec: { use: 'runjs' } } } }, stepParams: { onClick: { exec: { code } } } },
      {
        stepParams: {
          formSettings: {
            linkageRules: { value: [{ actions: [{ name: 'linkageRunjs', params: { value: { script: code } } }] }] },
          },
        },
      },
      {
        flowRegistry: { onClick: { steps: { exec: { use: 'runjs', defaultParams: { code } } } } },
        stepParams: { onClick: { exec: {} } },
      },
      { stepParams: { formItemSettings: { initialValue: { defaultValue: { code } } } } },
      { stepParams: { formFilterBlockModelSettings: { defaultValues: { value: [{ value: { code } }] } } } },
      { stepParams: { formModelSettings: { assignRules: { value: [{ value: { code } }] } } } },
      {
        flowRegistry: {
          onChange: {
            steps: {
              vars: { use: 'customVariable', defaultParams: { variables: [{ type: 'runjs', runjs: { code } }] } },
            },
          },
        },
      },
    ];
    for (const [i, config] of examples.entries()) {
      const modelUid = 'form-owner-' + i;
      const uid = 'form-query-' + i;
      await mount('dashboard-grid', popup('form-opener-' + i, { uid: modelUid, use: 'CreateFormModel', ...config }));
      const sqlContext = { modelUid, views: [{ uid: 'dashboard' }, { uid: 'form-opener-' + i }] };
      await save(uid, 'select 12 as n');
      expect((await recover(admin, uid, sqlContext)).status).toBe(200);
      expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 12 }]);
      expect((await getBind(restricted, uid, sqlContext)).status).toBe(404);
    }
    await mount('dashboard-grid', {
      uid: 'unrelated-string',
      use: 'MarkdownBlockModel',
      stepParams: { widget: { text: { code } } },
    });
    await save('unrelated-string', 'select 1');
    expect((await run(member, 'unrelated-string')).status).toBe(404);
  });
  it('keeps chart SQL on the menu path when custom chart events and options use their own SQL', async () => {
    const modelUid = 'script-chart';
    const sql = 'select 5 as n';
    const code = 'await ctx.sql.runById(key);';
    const option = 'return await ctx.sql.runById(queryUid);';
    await mount('dashboard-grid', {
      uid: modelUid,
      use: 'ChartBlockModel',
      stepParams: {
        chartSettings: {
          configure: {
            query: { mode: 'sql', sql },
            chart: { events: { raw: code }, option: { mode: 'custom', raw: option } },
          },
        },
      },
    });
    await save(modelUid, sql);
    const sqlContext = { modelUid };
    expect((await run(member, modelUid, { sqlContext })).body.data).toEqual([{ n: 5 }]);
    expect(await countBindings({ sqlUid: modelUid })).toBe(0);
    for (const uid of ['event-query', 'option-query']) {
      await save(uid, 'select 13 as n');
      expect((await recover(root, uid, sqlContext)).status).toBe(200);
      expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 13 }]);
      expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
    }
    await save(modelUid, 'select 44 as n');
    expect((await run(member, modelUid, { sqlContext })).status).toBe(404);
  });

  it('automatically binds multiple SQL UIDs to the same JS block without reading its script', async () => {
    const { grid, page: route } = await page('reports');
    const modelUid = 'js-reports';
    const sqlContext = { modelUid, views: [{ uid: 'reports' }] };
    await mount(grid, jsBlock(modelUid, 'const key = getReportUid(); await ctx.sql.runById(key);'));
    for (const [uid, n] of [
      [modelUid, 1],
      ['active-users-report', 2],
      ['monthly-orders', 3],
    ] as const) {
      const sql = 'select ' + n + ' as n';
      expect((await saveInBlock(designer, modelUid, uid, sql)).status).toBe(200);
      expect((await saveInBlock(designer, modelUid, uid, sql)).status).toBe(200);
      expect((await getBind(member, uid, sqlContext)).status).toBe(200);
      expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n }]);
      expect((await getBind(restricted, uid, sqlContext)).status).toBe(404);
      expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
    }
    expect(await countBindings({ modelUid })).toBe(2);
    const uid = 'monthly-orders';
    expect((await run(member, uid)).status).toBe(404);
    await mount(grid, jsBlock(modelUid, ''));
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 3 }]);
    expect((await getBind(member, uid, sqlContext)).status).toBe(200);
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
    expect((await getBind(member, uid, sqlContext)).status).toBe(404);
  });

  it('keeps separate links for two JS blocks saving the same SQL and removes only the deleted block', async () => {
    const uid = 'shared-legacy';
    const modelUid = 'legacy-consumer';
    const other = 'other-consumer';
    const sqlContext = { modelUid };
    const { grid, page: route } = await page('other-reports');
    await mount(grid, jsBlock(other, 'ctx.initResource("SQLResource"); ctx.resource.setFilterByTk(uid);'));
    await mount('dashboard-grid', jsBlock(modelUid, "await ctx.sql.runById('shared-legacy');"));
    const sql = 'select cast({{ctx.user.id}} as integer) as n';
    expect((await saveInBlock(root, other, uid, sql)).status).toBe(200);
    expect((await getBind(member, uid, sqlContext)).status).toBe(404);
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
    expect((await saveInBlock(designer, modelUid, uid, sql)).status).toBe(200);
    expect((await saveInBlock(designer, modelUid, uid, sql)).status).toBe(200);
    expect(await countBindings({ sqlUid: uid })).toBe(2);
    for (const id of [modelUid, other]) {
      const result = await run(member, uid, {
        sqlContext: { modelUid: id },
        bind: { __var1: memberId },
      });
      expect(result.body.data).toEqual([{ n: Number(memberId) }]);
    }
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, uid, { sqlContext: { modelUid: other } })).status).toBe(404);
    expect((await run(member, uid, { sqlContext, bind: { __var1: memberId } })).body.data).toEqual([
      { n: Number(memberId) },
    ]);
    await models.remove(modelUid);
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
    expect((await getBind(member, uid, sqlContext)).status).toBe(404);
    expect(await countBindings({ sqlUid: uid })).toBe(1);
    expect((await app.db.getRepository('flowSql').findOne({ filterByTk: uid })).get('sql')).toBe(sql);
  });

  it('does not create bindings from JS text, request parameters or direct collection writes', async () => {
    const uid = 'unrelated-id';
    const modelUid = 'js-unrelated';
    const sql = 'select 10 as n';
    const code =
      "await ctx.sql.save({uid:'unrelated-id',sql:'select 10 as n'}); await ctx.sql.runById('unrelated-id');";
    await save(uid, sql);
    await mount('dashboard-grid', jsBlock(modelUid, code));
    for (const actor of [member, restricted]) {
      expect((await saveInBlock(actor, modelUid, uid, sql)).status).toBe(403);
      expect((await actor.post('/flowSqlBindings:create').send({ modelUid, sqlUid: uid })).status).toBe(403);
      expect((await actor.get('/flowSqlBindings:list')).status).toBe(403);
      const sqlContext = { modelUid, sqlUids: [uid], code };
      expect((await getBind(actor, uid, sqlContext)).status).toBe(404);
      expect((await run(actor, uid, { sqlContext })).status).toBe(404);
    }
    expect(await countBindings({ modelUid })).toBe(0);
  });

  it('validates the persisted JS owner and SQL before changing either record', async () => {
    const uid = 'invalid-owner';
    const modelUid = 'binding-owner';
    await mount('dashboard-grid', jsBlock(modelUid, ''));
    await mount('dashboard-grid', { uid: 'binding-other', use: 'MarkdownBlockModel' });
    await save(uid, 'select 15 as n');
    for (const owner of ['missing-block', 'binding-other', 'report']) {
      expect((await saveInBlock(designer, owner, uid, 'select 4 as n')).status).toBe(404);
    }
    expect((await saveInBlock(designer, { bad: true }, uid, 'select 4 as n')).status).toBe(400);
    expect((await saveInBlock(designer, modelUid, { bad: true }, 'select 4 as n')).status).toBe(400);
    expect((await run(designer, uid)).body.data).toEqual([{ n: 15 }]);
    expect(await countBindings({ sqlUid: uid })).toBe(0);
  });

  it('cleans up on SQL removal and tree removal, including re-created UIDs and shared templates', async () => {
    const uid = 'removed-sql';
    const modelUid = 'removed-owner';
    const other = 'surviving-owner';
    const sql = 'select 21 as n';
    await mount('dashboard-grid', popup('removed-popup', jsBlock(modelUid, '')));
    await mount('dashboard-grid', jsBlock(other, ''));
    for (const id of [modelUid, other]) {
      expect((await saveInBlock(designer, id, uid, sql)).status).toBe(200);
    }
    expect(await countBindings({ sqlUid: uid })).toBe(2);
    await models.remove('removed-popup');
    expect(await countBindings({ sqlUid: uid })).toBe(1);
    await mount('dashboard-grid', jsBlock(modelUid, ''));
    expect((await run(member, uid, { sqlContext: { modelUid } })).status).toBe(404);
    expect((await run(member, uid, { sqlContext: { modelUid: other } })).status).toBe(200);
    expect((await root.post('/flowSql:destroy').query({ filterByTk: uid })).status).toBe(200);
    expect(await countBindings({ sqlUid: uid })).toBe(0);
    await save(uid, sql);
    expect((await getBind(member, uid, { modelUid: other })).status).toBe(404);
    expect((await run(member, uid, { sqlContext: { modelUid: other } })).status).toBe(404);
  });

  it('uses the new menu after a move and treats a fresh copy as a distinct JS owner', async () => {
    const modelUid = 'moving-owner';
    const uid = 'movable-query';
    const { grid, page: route } = await page('moving-page');
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    await mount('dashboard-grid', jsBlock(modelUid, 'ctx.sql.runById(getKey())'));
    expect((await saveInBlock(designer, modelUid, uid, 'select 8 as n')).status).toBe(200);
    const sqlContext = { modelUid };
    expect((await getBind(member, uid, sqlContext)).status).toBe(200);
    await models.attach(modelUid, { parentId: grid, subKey: 'items', subType: 'array', position: 'last' });
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
    expect((await getBind(member, uid, sqlContext)).status).toBe(404);
    expect(await countBindings({ modelUid, sqlUid: uid })).toBe(1);

    const copy = await models.duplicate(modelUid);
    await models.attach(copy.uid, { parentId: 'dashboard-grid', subKey: 'items', subType: 'array', position: 'last' });
    const copiedContext = { modelUid: copy.uid };
    expect((await getBind(member, uid, copiedContext)).status).toBe(404);
    const probe = { ...copiedContext, checkLegacyBinding: true };
    const metadata = await getBind(admin, uid, probe);
    expect(metadata.status).toBe(200);
    expect(metadata.body.data.needsBinding).toBe(true);
    expect((await recover(admin, uid, copiedContext)).status).toBe(200);
    expect((await getBind(admin, uid, probe)).body.data.needsBinding).toBeUndefined();
    expect(await countBindings({ sqlUid: uid })).toBe(2);
    expect((await run(member, uid, { sqlContext: copiedContext })).body.data).toEqual([{ n: 8 }]);
    expect((await run(member, uid, { sqlContext })).status).toBe(404);
  });

  it('rolls back a SQL update if its block association cannot be persisted', async () => {
    const uid = 'atomic-save';
    const modelUid = 'atomic-owner';
    await mount('dashboard-grid', jsBlock(modelUid, ''));
    await save(uid, 'select 12 as n');
    const bindings = app.db.getModel('flowSqlBindings');
    const create = vi
      .spyOn(bindings, 'findOrCreate')
      .mockRejectedValueOnce(Object.assign(new Error('Cannot create binding'), { status: 409 }));
    try {
      expect((await saveInBlock(designer, modelUid, uid, 'select 13 as n')).status).toBe(409);
      expect(create).toHaveBeenCalledOnce();
    } finally {
      create.mockRestore();
    }
    expect((await run(designer, uid)).body.data).toEqual([{ n: 12 }]);
    expect(await countBindings({ modelUid })).toBe(0);
  });

  it('accepts manual bind parameters and Liquid for both same-UID and custom-UID scripts', async () => {
    const modelUid = 'js-status';
    const sqlContext = { modelUid, views: [{ uid: 'dashboard' }] };
    const sql = "select cast($status as text) as status, '{% if ctx.showCount %}yes{% else %}no{% endif %}' as label";
    await mount('dashboard-grid', jsBlock(modelUid, "await ctx.sql.runById(uid, { bind: { status: 'active' } });"));
    for (const uid of [modelUid, 'report-with-bind']) {
      expect((await saveInBlock(designer, modelUid, uid, sql)).status).toBe(200);
      expect((await getBind(member, uid, sqlContext)).body.data.liquidContext).toEqual({
        showCount: '{{ctx.showCount}}',
      });
      for (const showCount of [true, false]) {
        const response = await run(member, uid, {
          sqlContext,
          bind: { status: 'active' },
          liquidContext: { showCount },
        });
        expect(response.body.data).toEqual([{ status: 'active', label: showCount ? 'yes' : 'no' }]);
      }
      expect((await run(restricted, uid, { sqlContext, bind: { status: 'active' } })).status).toBe(404);
    }
  });

  it('requires an attached JS block even when a SQL record has the same UID', async () => {
    await save('unmounted-js', 'select 10 as n');
    await models.insertModel(jsBlock('unmounted-js', 'await ctx.sql.runById(ctx.model.uid);'));
    await save('other-model', 'select 11 as n');
    await mount('dashboard-grid', { uid: 'other-model', use: 'MarkdownBlockModel' });
    for (const uid of ['unmounted-js', 'other-model']) {
      expect((await getBind(member, uid)).status).toBe(404);
      expect((await run(member, uid)).status).toBe(404);
    }
  });

  function popup(uid: string, block: object, openView = {}) {
    return {
      uid,
      use: 'PopupCollectionActionModel',
      stepParams: { popupSettings: { openView } },
      subModels: {
        page: {
          uid: uid + '-page',
          use: 'ChildPageModel',
          subModels: {
            tabs: [
              {
                uid: uid + '-tab',
                use: 'ChildPageTabModel',
                subModels: {
                  grid: { uid: uid + '-grid', use: 'BlockGridModel', subModels: { items: [block] } },
                },
              },
            ],
          },
        },
      },
    };
  }

  it.each(['chart', 'js', 'js-custom'])(
    'uses one ownership query for a %s block under three local popups',
    async (kind) => {
      const sql = 'select 5 as n';
      const modelUid = 'deep-' + kind;
      const uid = kind === 'js-custom' ? 'custom-popup-query' : modelUid;
      const [first, second, third] = ['first', 'second', 'third'].map((name) => name + '-' + kind);
      const block =
        kind === 'chart'
          ? chart(uid, sql)
          : jsBlock(
              modelUid,
              kind === 'js' ? 'await ctx.sql.runById(ctx.model.uid);' : "await ctx.sql.runById('custom-popup-query');",
            );
      await mount('dashboard-grid', popup(first, popup(second, popup(third, block))));
      if (kind === 'js-custom') expect((await saveInBlock(designer, modelUid, uid, sql)).status).toBe(200);
      else await save(uid, sql);
      const sqlContext = { modelUid, views: ['dashboard', first, second, third].map((uid) => ({ uid })) };
      const spy = vi.spyOn(app.db.sequelize, 'query');
      try {
        const checkLookup = () => {
          const lookups = spy.mock.calls.filter(([sql]) => /flowModelTreePath|flowSqlBindings/.test(String(sql)));
          expect(lookups).toHaveLength(1);
          expect(String(lookups[0][0])).toContain('desktopRoutes');
          if (kind === 'js-custom') expect(String(lookups[0][0])).toContain('flowSqlBindings');
          else expect(String(lookups[0][0])).not.toContain('flowSqlBindings');
        };
        expect((await getBind(member, uid, sqlContext)).status).toBe(200);
        checkLookup();
        spy.mockClear();
        const response = await run(member, uid, { sqlContext });
        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([{ n: 5 }]);
        checkLookup();
      } finally {
        spy.mockRestore();
      }
      expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
      const incomplete = { ...sqlContext, views: sqlContext.views.filter((view) => view.uid !== second) };
      expect((await run(member, uid, { sqlContext: incomplete })).status).toBe(404);
    },
  );

  it('authorizes only the mounted template grid through the form and its popup menu', async () => {
    const rootUid = 'fields-source';
    const grid = 'fields-grid';
    const item = 'fields-item';
    const sibling = 'fields-sibling';
    const uid = 'fields-report';
    const code = "await ctx.sql.runById('fields-report');";
    await models.insertModel({
      uid: rootUid,
      use: 'CreateFormModel',
      subModels: {
        grid: {
          uid: grid,
          use: 'FormGridModel',
          stepParams: { formModelSettings: { assignRules: { value: [{ value: { code } }] } } },
          subModels: { items: [{ uid: item, use: 'JSItemModel', stepParams: { jsSettings: { runJs: { code } } } }] },
        },
        actions: [{ uid: sibling, use: 'JSFormActionModel', stepParams: { clickSettings: { runJs: { code } } } }],
      },
    });
    const templates = app.db.getRepository('flowModelTemplates');
    const templateUid = 'fields-template';
    await templates.create({ values: { uid: templateUid, name: 'Fields', targetUid: rootUid, type: 'block' } });
    const host = (id: string, targetPath = 'subModels.grid') => ({
      uid: id,
      use: 'CreateFormModel',
      subModels: {
        grid: {
          uid: id + '-grid',
          use: 'ReferenceFormGridModel',
          stepParams: {
            referenceSettings: { useTemplate: { templateUid, targetUid: rootUid, targetPath, mode: 'reference' } },
          },
        },
      },
    });
    const other = await page('fields-other');
    await mount(other.grid, host('fields-host'));
    await mount('dashboard-grid', popup('fields-outer', popup('fields-inner', host('fields-popup'))));
    await mount('dashboard-grid', host('fields-invalid', 'subModels.actions'));
    const location = { modelUid: item, views: [{ uid: 'fields-other' }], references: ['fields-host-grid'] };
    const nested = {
      modelUid: item,
      views: ['dashboard', 'fields-outer', 'fields-inner'].map((uid) => ({ uid })),
      references: ['fields-popup-grid'],
    };
    for (const modelUid of [grid, sibling]) {
      expect((await saveInBlock(designer, modelUid, uid, 'select 42 as n')).status).toBe(200);
    }
    expect((await recover(root, uid, { ...nested, references: [] })).status).toBe(404);
    expect((await getBind(member, uid, location)).status).toBe(404);
    expect((await getBind(root, uid, { ...nested, checkLegacyBinding: true })).body.data.needsBinding).toBe(true);
    expect(await countBindings({ modelUid: item })).toBe(0);
    expect((await recover(root, uid, nested)).body.data).toEqual([{ n: 42 }]);
    expect(await countBindings({ modelUid: item, sqlUid: uid })).toBe(1);
    for (const modelUid of [item, grid]) {
      expect((await getBind(member, uid, { ...location, modelUid })).status).toBe(200);
      expect((await run(member, uid, { sqlContext: { ...nested, modelUid } })).body.data).toEqual([{ n: 42 }]);
    }
    expect((await getBind(member, uid, { ...location, modelUid: sibling })).status).toBe(404);
    expect((await getBind(member, uid, { modelUid: item, references: ['fields-invalid-grid'] })).status).toBe(404);
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: other.page.id } });
    expect((await run(member, uid, { sqlContext: location })).status).toBe(404);
    expect((await run(member, uid, { sqlContext: nested })).status).toBe(200);
    await templates.update({ filterByTk: templateUid, values: { targetUid: 'other' } });
    expect((await getBind(member, uid, nested)).status).toBe(404);
  });

  it('verifies both the referring block and the persisted popup template across disconnected trees', async () => {
    const sql = 'select 6 as n';
    await save('detached', sql);
    await models.insertModel(chart('detached', sql));
    const templates = app.db.getRepository('flowModelTemplates');
    await templates.create({ values: { uid: 'block-template', name: 'Block', targetUid: 'detached', type: 'block' } });
    const reference = {
      uid: 'ref',
      use: 'ReferenceBlockModel',
      stepParams: {
        referenceSettings: {
          target: { targetUid: 'detached', mode: 'reference' },
          useTemplate: { templateUid: 'block-template' },
        },
      },
    };
    await models.insertModel(popup('popup-target', reference));
    await templates.create({
      values: { uid: 'popup-template', name: 'Popup', targetUid: 'popup-target', type: 'popup' },
    });
    const entry = {
      uid: 'entry',
      use: 'PopupCollectionActionModel',
      stepParams: { popupSettings: { openView: { uid: 'popup-target', popupTemplateUid: 'popup-template' } } },
    };
    await mount('dashboard-grid', popup('outer', entry));
    const sqlContext = {
      modelUid: 'detached',
      views: ['dashboard', 'outer', 'entry'].map((uid) => ({ uid })),
      references: ['ref'],
    };
    expect((await getBind(member, 'detached', sqlContext)).status).toBe(200);
    expect((await run(member, 'detached', { sqlContext })).body.data).toEqual([{ n: 6 }]);
    expect((await run(member, 'detached')).status).toBe(404);
    expect((await run(restricted, 'detached', { sqlContext })).status).toBe(404);
    expect((await run(member, 'detached', { sqlContext: { ...sqlContext, references: ['entry'] } })).status).toBe(404);
    await templates.update({ filterByTk: 'popup-template', values: { targetUid: 'other' } });
    expect((await getBind(member, 'detached', sqlContext)).status).toBe(404);
  });

  it('allows a referenced JS block inside a detached popup copy only via the configured entry', async () => {
    const sql = 'select 7 as n';
    await save('shared-js', sql);
    await models.insertModel(
      jsBlock(
        'shared-js',
        "const key = ctx.model.uid; await ctx.sql.runById(key); ctx.useResource('SQLResource'); ctx.resource.setFilterByTk('shared-custom');",
      ),
    );
    expect((await saveInBlock(designer, 'shared-js', 'shared-custom', 'select 17 as n')).status).toBe(200);
    const templates = app.db.getRepository('flowModelTemplates');
    const templateUid = 'shared-js-template';
    await templates.create({ values: { uid: templateUid, name: 'JS block', targetUid: 'shared-js', type: 'block' } });
    const ref = (uid: string, targetUid: string, templateUid?: string) => ({
      uid,
      use: 'ReferenceBlockModel',
      stepParams: { referenceSettings: { target: { targetUid, mode: 'reference', templateUid } } },
    });
    await models.insertModel(ref('js-middle', 'shared-js', templateUid));
    await models.insertModel(popup('copy', ref('js-outer', 'js-middle')));
    await mount('dashboard-grid', {
      uid: 'copy-entry',
      use: 'PopupCollectionActionModel',
      stepParams: {
        popupSettings: {
          openView: {
            uid: 'copy',
            popupTemplateMode: 'copy',
            popupTemplateContext: true,
            popupTemplateUid: 'old-template',
          },
        },
      },
    });
    const sqlContext = {
      modelUid: 'shared-js',
      views: [{ uid: 'dashboard' }, { uid: 'copy-entry' }],
      references: ['js-outer', 'js-middle'],
    };
    expect((await getBind(member, 'shared-custom', sqlContext)).status).toBe(200);
    expect((await run(member, 'shared-custom', { sqlContext })).body.data).toEqual([{ n: 17 }]);
    expect((await run(member, 'shared-custom', { sqlContext: { ...sqlContext, references: [] } })).status).toBe(404);
    expect((await run(restricted, 'shared-custom', { sqlContext })).status).toBe(404);
    expect((await getBind(member, 'shared-js', sqlContext)).status).toBe(200);
    expect((await run(member, 'shared-js', { sqlContext })).body.data).toEqual([{ n: 7 }]);
    expect((await run(restricted, 'shared-js', { sqlContext })).status).toBe(404);
    expect((await run(member, 'shared-js', { sqlContext: { ...sqlContext, references: ['js-outer'] } })).status).toBe(
      404,
    );
    expect((await getBind(member, 'shared-js', { ...sqlContext, views: [{ uid: 'dashboard' }] })).status).toBe(404);
    await templates.update({ filterByTk: templateUid, values: { targetUid: 'other' } });
    expect((await run(member, 'shared-custom', { sqlContext })).status).toBe(404);
  });

  it('authorizes a popup button event through its enclosing popup and its content through both openers', async () => {
    const uid = 'event-opener';
    const child = 'event-content';
    const code = 'await ctx.sql.runById(ctx.model.uid);';
    const button = {
      ...popup(uid, jsBlock(child, code)),
      flowRegistry: {
        report: {
          on: { eventName: 'click', phase: 'afterAllFlows' },
          steps: { read: { use: 'runjs', defaultParams: { code } } },
        },
      },
    };
    await mount('dashboard-grid', popup('event-outer', button));
    const parents = [{ uid: 'dashboard' }, { uid: 'event-outer' }];
    const opened = [...parents, { uid }];
    for (const [modelUid, views, wrong] of [
      [uid, parents, opened],
      [child, opened, parents],
    ] as const) {
      await save(modelUid, 'select 17 as n');
      const sqlContext = { modelUid, views };
      expect((await getBind(member, modelUid, sqlContext)).status).toBe(200);
      expect((await run(member, modelUid, { sqlContext })).body.data).toEqual([{ n: 17 }]);
      expect((await getBind(member, modelUid, { modelUid, views: wrong })).status).toBe(404);
      expect((await run(restricted, modelUid, { sqlContext })).status).toBe(404);
    }
  });

  it('checks the opener path independently of SQL collection and composite record keys', async () => {
    const uid = 'nested-column';
    const sql = 'select cast({{ctx.record.id}} as integer) as line, cast({{ctx.popup.record.id}} as integer) as parent';
    await save(uid, sql);
    const column = { ...jsBlock(uid, 'await ctx.sql.runById(ctx.model.uid);'), use: 'JSColumnModel' };
    await mount('dashboard-grid', popup('order-view', popup('line-view', column, { collectionName: 'sqlLines' })));
    for (const filterByTk of [{ id: 7 }, { tenant: 'ac', id: 7 }]) {
      const sqlContext = {
        modelUid: uid,
        views: [{ uid: 'dashboard' }, { uid: 'order-view', filterByTk }, { uid: 'line-view', sourceId: filterByTk }],
      };
      const metadata = await getBind(member, uid, sqlContext);
      expect(metadata.status).toBe(200);
      expect(metadata.body.data.bind).toEqual({ __var1: '{{ctx.record.id}}', __var2: '{{ctx.popup.record.id}}' });
      for (const line of [41, 42]) {
        const result = await run(member, uid, { sqlContext, bind: { __var1: line, __var2: 7 } });
        expect(result.status).toBe(200);
        expect(result.body.data).toEqual([{ line, parent: 7 }]);
      }
      expect((await getBind(restricted, uid, sqlContext)).status).toBe(404);
      expect((await run(member, uid, { sqlContext: { ...sqlContext, views: [{ uid: 'other-view' }] } })).status).toBe(
        404,
      );
    }
  });

  it('authorizes a root page event by its page and group without treating ordinary blocks as page events', async () => {
    const group = await app.db.getRepository('desktopRoutes').create({
      values: { type: 'group', title: 'Reports', schemaUid: 'events-group', uiLayouts: [layout] },
    });
    const pageUid = 'events-page';
    const { page: route } = await page(pageUid, group.id);
    const modelUid = 'events-root';
    const code = "await ctx.sql.runById(ctx.model.uid); await ctx.sql.runById('events-custom');";
    const sqlContext = { modelUid, views: [{ uid: pageUid }], layout };
    await models.upsertModel({
      uid: modelUid,
      parentId: pageUid,
      subKey: 'page',
      subType: 'object',
      use: 'RootPageModel',
      flowRegistry: {
        report: {
          on: { eventName: 'beforeRender' },
          steps: { load: { use: 'runjs', defaultParams: { code, version: 'v2' } } },
        },
      },
    });
    await save(modelUid, 'select 1 as n');
    expect((await getBind(member, modelUid, sqlContext)).status).toBe(200);
    expect((await run(member, modelUid, { sqlContext })).body.data).toEqual([{ n: 1 }]);
    await save('events-custom', 'select 2 as n');
    expect((await recover(root, 'events-custom', sqlContext)).status).toBe(200);
    expect((await run(member, 'events-custom', { sqlContext })).body.data).toEqual([{ n: 2 }]);
    expect((await getBind(member, modelUid, { ...sqlContext, views: [{ uid: 'dashboard' }] })).status).toBe(404);
    expect((await getBind(member, modelUid, { ...sqlContext, layout: 'other' })).status).toBe(404);

    await mount(pageUid, jsBlock('outside-tab', code));
    await save('outside-tab', 'select 3 as n');
    expect((await getBind(member, 'outside-tab', { ...sqlContext, modelUid: 'outside-tab' })).status).toBe(404);
    const permissions = app.db.getRepository('rolesDesktopRoutes');
    for (const desktopRouteId of [group.id, route.id]) {
      const grant = { roleName: 'member', desktopRouteId };
      await permissions.destroy({ filter: grant });
      expect((await getBind(member, modelUid, sqlContext)).status).toBe(404);
      expect((await run(member, 'events-custom', { sqlContext })).status).toBe(404);
      await permissions.create({ values: grant });
      expect((await getBind(member, modelUid, sqlContext)).status).toBe(200);
    }
  });

  it('checks mobile page events and referenced blocks in nested mobile popups against the active layout and menu', async () => {
    const mobile = 'mobile-layout-model';
    const group = await app.db.getRepository('desktopRoutes').create({
      values: { type: 'group', title: 'Mobile', schemaUid: 'mobile-group', uiLayouts: [mobile] },
    });
    const { grid, tab } = await page('mobile-page', group.id, mobile);
    const code = 'await ctx.sql.runById(ctx.model.uid);';
    const rootUid = 'mobile-root';
    await models.upsertModel({
      uid: rootUid,
      parentId: 'mobile-page',
      subKey: 'page',
      subType: 'object',
      use: 'MobileRootPageModel',
      flowRegistry: {
        load: { on: { eventName: 'beforeRender' }, steps: { sql: { use: 'runjs', defaultParams: { code } } } },
      },
    });
    const blockUid = 'mobile-block';
    await models.insertModel(jsBlock(blockUid, code));
    const inner = popup('mobile-inner', {
      uid: 'mobile-ref',
      use: 'ReferenceBlockModel',
      stepParams: { referenceSettings: { target: { mode: 'reference', targetUid: blockUid } } },
    });
    inner.subModels.page.use = 'MobileChildPageModel';
    const outer = popup('mobile-outer', inner);
    outer.subModels.page.use = 'MobileChildPageModel';
    await mount(grid, outer);
    await save(rootUid, 'select 1 as n');
    await save(blockUid, 'select 2 as n');
    const rootContext = { modelUid: rootUid, layout: mobile, views: [{ uid: 'mobile-page' }] };
    const blockContext = {
      modelUid: blockUid,
      layout: mobile,
      views: [...rootContext.views, { uid: 'mobile-outer' }, { uid: 'mobile-inner' }],
      references: ['mobile-ref'],
    };
    for (const [sqlContext, n] of [
      [rootContext, 1],
      [blockContext, 2],
    ] as const) {
      const uid = sqlContext.modelUid;
      expect((await getBind(member, uid, sqlContext)).status).toBe(200);
      expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n }]);
      expect((await getBind(member, uid, { ...sqlContext, layout })).status).toBe(404);
      expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
    }
    expect((await getBind(member, blockUid, { ...blockContext, views: blockContext.views.slice(0, 2) })).status).toBe(
      404,
    );
    expect((await getBind(member, blockUid, { ...blockContext, references: [] })).status).toBe(404);
    const permissions = app.db.getRepository('rolesDesktopRoutes');
    await permissions.destroy({ filter: { roleName: 'member', desktopRouteId: tab.id } });
    expect((await run(member, blockUid, { sqlContext: blockContext })).status).toBe(404);
    expect((await getBind(member, rootUid, rootContext)).status).toBe(200);
    await permissions.destroy({ filter: { roleName: 'member', desktopRouteId: group.id } });
    expect((await run(member, rootUid, { sqlContext: rootContext })).status).toBe(404);
  });

  it('requires the actual tab and every menu ancestor for the active role', async () => {
    const group = await app.db.getRepository('desktopRoutes').create({
      values: { type: 'group', schemaUid: 'group', title: 'group', uiLayouts: [layout] },
    });
    const { grid, tab } = await page('grouped', group.id);
    await save('group-report', 'select 1');
    await mount(grid, chart('group-report', 'select 1'));
    const permissions = app.db.getRepository('rolesDesktopRoutes');
    expect((await getBind(member, 'group-report')).status).toBe(200);
    await permissions.destroy({ filter: { roleName: 'member', desktopRouteId: tab.id } });
    expect((await run(member, 'group-report')).status).toBe(404);
    await permissions.create({ values: { roleName: 'member', desktopRouteId: tab.id } });
    await permissions.destroy({ filter: { roleName: 'member', desktopRouteId: group.id } });
    expect((await getBind(member, 'group-report')).status).toBe(404);
    const user = await app.db.getRepository('users').create({ values: { roles: ['designer', 'restricted'] } });
    const limited = await app.agent(server).login(user, 'restricted');
    expect((await run(limited, 'standalone')).status).toBe(404);
  });
});
