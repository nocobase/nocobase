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
  async function page(uid: string, parentId?: number) {
    const routes = app.db.getRepository('desktopRoutes');
    const page = await routes.create({
      values: { type: 'flowPage', parentId, schemaUid: uid, title: uid, enableTabs: false, uiLayouts: [layout] },
    });
    const tab = await routes.create({
      values: { type: 'tabs', parentId: page.id, schemaUid: uid + '-tab', hidden: true, uiLayouts: [layout] },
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

  it('uses the current account on an authorized hidden tab and defaults to the main data source', async () => {
    const sqlContext = { modelUid: 'report', views: [{ uid: 'dashboard' }] };
    const info = await getBind(member, 'report', sqlContext);
    expect(info.status).toBe(200);
    expect(info.body.data).toMatchObject({ bind: {}, liquidContext: {} });
    const result = await run(member, 'report', {
      sqlContext,
      bind: { __var1: 1 },
      liquidContext: { user: { id: null } },
      dataSourceKey: 'unconfigured',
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
    await save('unavailable', sql, 'removed');
    expect((await run(root, 'unavailable', { dataSourceKey: 'main' })).status).toBe(422);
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

  it('filters only the result, preserving bind values and significant whitespace', async () => {
    const sql = "select 1 as n, 'a  b' as label union all select 2, 'c';";
    await save('filterable', sql);
    await mount('dashboard-grid', chart('filterable', sql));
    const response = await run(member, 'filterable', { filter: { $and: [{ n: { $in: [1] } }, { label: 'a  b' }] } });
    expect(response.body.data).toEqual([{ n: 1, label: 'a  b' }]);
    expect((await run(member, 'report', { bind: { __var1: 1 }, filter: { n: 1 } })).body.data).toEqual([]);
    expect((await run(member, 'filterable', { filter: { n: { $unknown: 1 } } })).status).toBe(400);
    expect((await run(member, 'filterable', { type: 'other' })).status).toBe(400);
    expect((await run(member, 'filterable', { filter: { unknown: 1 } })).status).toBe(400);
    expect((await run(member, 'filterable', { type: 'selectRow', filter: { n: 2 } })).body.data).toEqual({
      n: 2,
      label: 'c',
    });
  });

  it('resolves both binds and Liquid only from saved dependencies and the session', async () => {
    const sql = "select '{% if ctx.user.id %}ok{% else %}bad{% endif %}' as result";
    await save('liquid', sql);
    await mount('dashboard-grid', chart('liquid', sql));
    expect((await run(member, 'liquid', { liquidContext: { user: {} } })).body.data).toEqual([{ result: 'ok' }]);
    for (const [uid, sql] of [
      ['missing-flag', "select '{% if ctx.flag %}yes{% endif %}'"],
      ['unset', 'select {{ $id }}'],
    ]) {
      await save(uid, sql);
      await mount('dashboard-grid', chart(uid, sql));
      expect((await run(member, uid, { bind: { __var1: 1 }, liquidContext: { flag: true } })).status).toBe(422);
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
    expect((await getBind(member, uid)).body.data).toEqual({ bind: {}, liquidContext: {} });
    const response = await run(member, uid, { bind: { __var1: -1 }, dataSourceKey: 'other' });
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
  const link = (agent: Agent, action: 'bind' | 'unbind', modelUid: unknown, uid: unknown) =>
    agent.post('/flowSql:' + action).send({ uid, modelUid });
  const countBindings = (filter: Record<string, string>) => app.db.getRepository('flowSqlBindings').count({ filter });

  const autoBind = (
    actor: Agent,
    uid: string,
    sqlContext: { modelUid: string; views?: { uid: string }[]; references?: string[] },
    code: string,
    extra: object = {},
  ) =>
    actor.post('/flowSql:bind').send({
      uid,
      modelUid: sqlContext.modelUid,
      sqlContext,
      automatic: { flowSettingsEnabled: true, preview: false, code, version: 'v2', ...extra },
    });

  it('recovers saved runById and SQLResource blocks when an administrator runs their saved script in design mode', async () => {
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
      expect((await autoBind(actor, uid, sqlContext, code)).status).toBe(200);
      expect((await getBind(actor, uid, sqlContext)).status).toBe(200);
      expect((await run(actor, uid, { sqlContext })).status).toBe(200);
      expect((await autoBind(actor, uid, sqlContext, code)).status).toBe(200);
      expect((await getBind(member, uid, sqlContext)).status).toBe(200);
      expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: Number(memberId) }]);
      expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
    }
    expect(await countBindings({ modelUid })).toBe(2);
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, 'historic-first', { sqlContext })).status).toBe(404);
  });

  it('does not persist links on ordinary reads, preview, changed source, non-admin or invalid UI context', async () => {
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
      expect((await autoBind(actor, uid, sqlContext, code)).status).toBe(403);
    }
    for (const extra of [
      { preview: true },
      { flowSettingsEnabled: false },
      { code: 'ctx.sql.runById("other")' },
      { version: 'v1' },
    ]) {
      expect([400, 403, 404]).toContain((await autoBind(root, uid, sqlContext, code, extra)).status);
    }
    expect((await autoBind(root, uid, { modelUid, views: [{ uid: 'not-this-page' }] }, code)).status).toBe(404);
    expect((await autoBind(root, uid, { modelUid: 'report' }, code)).status).toBe(404);
    expect((await autoBind(root, 'not-saved', sqlContext, code)).status).toBe(404);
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
    const auto = (context: typeof sqlContext) => autoBind(root, uid, context, code, { version: 'v1' });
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
    expect((await autoBind(root, uid, { ...sqlContext, references: [] }, code)).status).toBe(404);
    expect((await autoBind(root, uid, sqlContext, code, { version: 'unrecognized' })).status).toBe(404);
    expect((await autoBind(root, uid, sqlContext, code)).status).toBe(200);
    expect((await run(member, uid, { sqlContext })).body.data).toEqual([{ n: 94 }]);
    expect((await run(member, uid, { sqlContext: { ...sqlContext, references: [] } })).status).toBe(404);
    expect((await run(restricted, uid, { sqlContext })).status).toBe(404);
  });

  it('never offers or automatically claims an existing link, a chart or a same-UID JS template', async () => {
    const modelUid = 'js-probing';
    const code = 'await ctx.sql.runById(key)';
    const sqlContext = { modelUid, checkLegacyBinding: true };
    await mount('dashboard-grid', jsBlock(modelUid, code));
    await mount('dashboard-grid', jsBlock('js-owned', code));
    await save('js-owned', 'select 4 as n');
    await save(modelUid, 'select 5 as n');
    expect((await saveInBlock(designer, 'js-owned', 'someones-report', 'select 6 as n')).status).toBe(200);
    for (const uid of ['report', 'js-owned', 'someones-report']) {
      expect((await getBind(root, uid, sqlContext)).status).toBe(404);
      expect((await autoBind(root, uid, sqlContext, code)).status).toBe(404);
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

  it('allows only the first authorized recovery when two models find the same legacy SQL', async () => {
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
    const bindOwner = (modelUid: string) => autoBind(root, uid, { modelUid }, code);
    const results =
      process.env.DB_DIALECT === 'postgres'
        ? await Promise.all(owners.map(bindOwner))
        : [await bindOwner(owners[0]), await bindOwner(owners[1])];
    expect(results.map((r) => r.status).sort()).toEqual([200, 404]);
    expect(await countBindings({ sqlUid: uid })).toBe(1);
    for (const [i, modelUid] of owners.entries()) {
      const info = await getBind(root, uid, { modelUid, checkLegacyBinding: true });
      expect(info.status).toBe(results[i].status);
      expect(info.body.data?.needsBinding).toBeUndefined();
      expect((await run(member, uid, { sqlContext: { modelUid } })).status).toBe(results[i].status);
    }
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
    expect((await autoBind(root, uid, sqlContext, code)).status).toBe(200);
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
      expect((await autoBind(admin, uid, sqlContext, 'other', { version: 'v1' })).status).toBe(404);
      expect((await autoBind(admin, uid, sqlContext, code, { version: 'v1' })).status).toBe(200);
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
    for (const [uid, source] of [
      ['event-query', code],
      ['option-query', option],
    ]) {
      await save(uid, 'select 13 as n');
      expect((await autoBind(root, uid, sqlContext, source, { version: 'v1' })).status).toBe(200);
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

  it('lets a designer attach a legacy runById-only block without rewriting a shared SQL template', async () => {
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
    expect((await link(designer, 'bind', modelUid, uid)).status).toBe(200);
    expect((await link(designer, 'bind', modelUid, uid)).status).toBe(200);
    expect(await countBindings({ sqlUid: uid })).toBe(2);
    for (const id of [modelUid, other]) {
      const result = await run(member, uid, {
        sqlContext: { modelUid: id },
        bind: { __var1: -1 },
        dataSourceKey: 'other',
      });
      expect(result.body.data).toEqual([{ n: Number(memberId) }]);
    }
    await app.db
      .getRepository('rolesDesktopRoutes')
      .destroy({ filter: { roleName: 'member', desktopRouteId: route.id } });
    expect((await run(member, uid, { sqlContext: { modelUid: other } })).status).toBe(404);
    expect((await run(member, uid, { sqlContext })).status).toBe(200);
    expect((await link(designer, 'unbind', modelUid, uid)).status).toBe(200);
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
      expect((await link(actor, 'bind', modelUid, uid)).status).toBe(403);
      expect((await link(actor, 'unbind', modelUid, uid)).status).toBe(403);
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
      expect((await link(designer, 'bind', owner, uid)).status).toBe(404);
    }
    expect((await saveInBlock(designer, { bad: true }, uid, 'select 4 as n')).status).toBe(400);
    expect((await link(designer, 'bind', modelUid, 'no-such-template')).status).toBe(404);
    expect((await link(designer, 'bind', modelUid, { bad: true })).status).toBe(400);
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
    expect((await link(designer, 'bind', copy.uid, uid)).status).toBe(200);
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

  it('distinguishes a custom template UID from a manual bind', async () => {
    const custom = 'report-with-bind';
    const modelUid = 'js-status';
    const sqlContext = { modelUid, views: [{ uid: 'dashboard' }] };
    const sql = 'select cast($status as text) as status';
    const bind = { status: 'active' };
    await save(modelUid, sql);
    await mount(
      'dashboard-grid',
      jsBlock(
        modelUid,
        "await ctx.sql.runById('report-with-bind', { bind: { status: 'active' }, type: 'selectRows' });",
      ),
    );
    expect((await saveInBlock(designer, modelUid, custom, sql)).status).toBe(200);
    expect((await getBind(member, custom, sqlContext)).status).toBe(200);
    expect((await run(member, custom, { sqlContext, bind })).status).toBe(422);
    expect((await getBind(member, modelUid, sqlContext)).status).toBe(200);
    const preview = await designer.post('/flowSql:run').send({ sql, bind, type: 'selectRow' });
    expect(preview.body.data).toEqual({ status: 'active' });
    for (const input of [{ sqlContext }, { sqlContext, bind }]) {
      const response = await run(member, modelUid, input);
      expect(response.status).toBe(422);
      expect(JSON.stringify(response.body)).not.toContain('$status');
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

  it('derives $id and parent variables from ACL-filtered popup records', async () => {
    const orders = app.db.collection({
      name: 'sqlOrders',
      fields: [
        { type: 'integer', name: 'ownerId' },
        { type: 'string', name: 'title' },
      ],
    });
    await orders.sync();
    const own = await orders.repository.create({ values: { ownerId: memberId, title: 'Own' } });
    const other = await orders.repository.create({ values: { ownerId: 1, title: 'Other' } });
    const hidden = await orders.repository.create({ values: { ownerId: memberId, title: 'Hidden' } });
    app.acl.getRole('member').grantAction('sqlOrders:view', {
      fields: ['id', 'title'],
      filter: { ownerId: '{{ ctx.state.currentUser.id }}' },
    });
    const sql = 'select cast({{ $id }} as integer) as n, {{ ctx.popup.parent.record.title }} as title';
    await save('details', sql);
    const resource = { collectionName: 'sqlOrders', filterByTk: '{{ ctx.record.id }}' };
    await mount('dashboard-grid', {
      uid: 'order-list',
      use: 'TableBlockModel',
      stepParams: {
        resourceSettings: { init: { collectionName: 'sqlOrders' } },
        tableSettings: {
          dataScope: { filter: { logic: '$and', items: [{ path: 'title', operator: '$eq', value: 'Own' }] } },
        },
      },
      subModels: { actions: [popup('orders', popup('item', chart('details', sql), resource), resource)] },
    });
    const context = (id: number) => ({
      modelUid: 'details',
      views: [{ uid: 'dashboard' }, { uid: 'orders', filterByTk: own.id }, { uid: 'item', filterByTk: id }],
    });
    const result = await run(member, 'details', { sqlContext: context(own.id), bind: { __var1: other.id } });
    expect(result.status).toBe(200);
    expect(result.body.data).toEqual([{ n: Number(own.id), title: 'Own' }]);
    expect((await run(member, 'details', { sqlContext: context(other.id) })).status).toBe(404);
    expect((await getBind(member, 'details', context(other.id))).status).toBe(404);
    expect((await run(member, 'details')).status).toBe(404);
    const outside = context(own.id);
    outside.views[1].filterByTk = hidden.id;
    expect((await getBind(member, 'details', outside)).status).toBe(404);
    const privateSql = 'select {{ ctx.popup.record.ownerId }} as owner';
    await save('private-field', privateSql);
    await mount('item-grid', chart('private-field', privateSql));
    expect(
      (await run(member, 'private-field', { sqlContext: { ...context(own.id), modelUid: 'private-field' } })).status,
    ).toBe(404);
  });

  it('binds $id on a details page to the configured visible record', async () => {
    const records = app.db.collection({ name: 'sqlDetails', fields: [{ name: 'name', type: 'string' }] });
    await records.sync();
    const record = await records.repository.create({ values: { name: 'current' } });
    app.acl.getRole('member').grantAction('sqlDetails:view', { fields: ['id'] });
    const sql = 'select cast({{ $id }} as integer) as n';
    await save('current-key', sql);
    await mount('dashboard-grid', {
      uid: 'current-details',
      use: 'DetailsBlockModel',
      stepParams: { resourceSettings: { init: { collectionName: 'sqlDetails', filterByTk: record.id } } },
      subModels: { items: [chart('current-key', sql)] },
    });
    const sqlContext = { modelUid: 'current-key', views: [{ uid: 'dashboard' }] };
    const response = await run(member, 'current-key', { sqlContext, bind: { __var1: -1 } });
    expect(response.body.data).toEqual([{ n: Number(record.id) }]);
    expect(
      (
        await getBind(member, 'current-key', {
          ...sqlContext,
          views: [{ uid: 'dashboard', filterByTk: -1 }],
        })
      ).status,
    ).toBe(404);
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

  it('checks the association between a popup record and its source even when both rows are visible', async () => {
    const parents = app.db.collection({
      name: 'sqlParents',
      fields: [
        { type: 'string', name: 'name' },
        { type: 'hasMany', name: 'lines', target: 'sqlLines', foreignKey: 'parentId' },
      ],
    });
    const lines = app.db.collection({
      name: 'sqlLines',
      fields: [
        { type: 'string', name: 'name' },
        { type: 'bigInt', name: 'parentId' },
      ],
    });
    await parents.sync();
    await lines.sync();
    const a = await parents.repository.create({ values: { name: 'A' } });
    const b = await parents.repository.create({ values: { name: 'B' } });
    const line = await lines.repository.create({ values: { name: 'line', parentId: a.id } });
    app.acl.getRole('member').grantAction('sqlParents:view', { fields: ['id', 'name', 'lines'] });
    app.acl.getRole('member').grantAction('sqlLines:view', { fields: ['id', 'name'] });
    const sql = 'select {{ctx.popup.sourceRecord.name}} as parent, {{ctx.popup.record.name}} as line';
    await save('linked', sql);
    const open = { collectionName: 'sqlLines', associationName: 'sqlParents.lines', filterByTk: '{{ctx.record.id}}' };
    await mount('dashboard-grid', popup('link', chart('linked', sql), open));
    const options = (sourceId: number) => ({
      sqlContext: { modelUid: 'linked', views: [{ uid: 'dashboard' }, { uid: 'link', sourceId, filterByTk: line.id }] },
    });
    const rows = await run(member, 'linked', options(a.id));
    expect(rows.status).toBe(200);
    expect(rows.body.data).toEqual([{ parent: 'A', line: 'line' }]);
    expect((await run(member, 'linked', options(b.id))).status).toBe(404);
    app.acl.getRole('member').grantAction('sqlParents:view', { fields: ['id', 'name'] });
    expect((await run(member, 'linked', options(a.id))).status).toBe(404);
  });
});
