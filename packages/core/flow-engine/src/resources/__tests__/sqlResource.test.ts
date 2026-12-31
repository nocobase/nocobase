/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it, vi } from 'vitest';
import { FlowEngine } from '../../flowEngine';
import { FlowRuntimeContext, FlowRunJSContext } from '../../flowContext';
import { FlowModel } from '../../models/flowModel';
import { SQLResource } from '../sqlResource';

function createSQLResource() {
  const engine = new FlowEngine();
  return engine.createResource(SQLResource);
}

describe('SQLResource - refresh', () => {
  it('should coalesce multiple refresh calls and settle all awaiters', async () => {
    vi.useFakeTimers();
    try {
      const r = createSQLResource();
      const run = vi.fn().mockResolvedValue({ data: { ok: 1 }, meta: { page: 1 } });
      (r as any).run = run;

      const p1 = r.refresh();
      const p2 = r.refresh();

      await vi.runAllTimersAsync();
      await expect(p1).resolves.toBeUndefined();
      await expect(p2).resolves.toBeUndefined();
      expect(run).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should reject all awaiters on failure', async () => {
    vi.useFakeTimers();
    try {
      const r = createSQLResource();
      const run = vi.fn().mockRejectedValue(new Error('boom'));
      (r as any).run = run;

      const p1 = r.refresh();
      const p2 = r.refresh();

      // Attach handlers before timers run to avoid unhandled rejection warnings.
      const e1 = expect(p1).rejects.toThrow('boom');
      const e2 = expect(p2).rejects.toThrow('boom');
      await vi.runAllTimersAsync();
      await e1;
      await e2;
      expect(run).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('saved SQL request context', () => {
  type SavedResponse = { needsBinding?: boolean; bind?: object; liquidContext?: object };
  function setup(view: object) {
    const engine = new FlowEngine();
    const request = vi.fn(
      async (_options: { url?: string; data?: { sqlContext?: object }; params?: { sqlContext?: string } }) => ({
        data: { data: {} as SavedResponse },
      }),
    );
    engine.context.defineProperty('api', { value: { request } });
    engine.context.defineProperty('layout', { value: { uid: 'admin-layout-model' } });
    engine.context.defineProperty('view', { value: view });
    const model = engine.createModel({ uid: 'chart', use: 'FlowModel' });
    return { model, request };
  }

  it('sends the same model, reference and active view path for metadata and execution', async () => {
    const { model, request } = setup({
      inputArgs: { viewUid: 'inner', filterByTk: { id: 42, tenant: 'ac' }, sourceId: { id: 21 } },
      navigation: {
        viewStack: [
          { viewUid: 'page' },
          { viewUid: 'outer', filterByTk: 21 },
          { viewUid: 'inner', filterByTk: 42 },
          { viewUid: 'later' },
        ],
      },
    });
    model.context.engine.createModel({
      uid: 'intermediate',
      use: 'FlowModel',
      stepParams: { referenceSettings: { target: { targetUid: 'chart' } } },
    });
    const reference = model.context.engine.createModel({
      uid: 'ref',
      use: 'FlowModel',
      stepParams: { referenceSettings: { target: { targetUid: 'intermediate' } } },
    });
    model.setParent(reference);
    request.mockResolvedValueOnce({
      data: { data: { bind: { __var1: '{{ctx.queryId}}' }, liquidContext: { flag: '{{ctx.flag}}' } } },
    });
    model.context.defineProperty('queryId', { value: 42 });
    model.context.defineProperty('flag', { value: true });
    const resource = model.context.createResource(SQLResource);
    resource.setFilterByTk(model.uid).setBind({ __var1: 1 }).setLiquidContext({ flag: true }).setDataSourceKey('other');
    await resource.runById();
    const sqlContext = {
      modelUid: 'chart',
      layout: 'admin-layout-model',
      references: ['ref', 'intermediate'],
      views: [{ uid: 'page' }, { uid: 'outer' }, { uid: 'inner' }],
    };
    expect(JSON.parse(request.mock.calls[0][0].params.sqlContext)).toEqual(sqlContext);
    expect(request.mock.calls[1][0].data).toEqual({
      uid: 'chart',
      sqlContext,
      bind: { __var1: 42 },
      liquidContext: { flag: true },
      dataSourceKey: 'other',
    });
  });

  it.each([false, true])(
    'keeps the opener on its own menu when its popup is already in the stack = %s',
    async (opened) => {
      const parents = ['page', 'outer'];
      const stack = opened ? [...parents, 'opener'] : parents;
      const { model, request } = setup({
        inputArgs: { viewUid: 'opener' },
        navigation: { viewStack: stack.map((viewUid) => ({ viewUid })) },
      });
      const opener = model.context.engine.createModel({ use: 'FlowModel', uid: 'opener' });
      await opener.context.sql.runById(opener.uid);
      await model.context.sql.runById(model.uid);
      for (const [index, path] of [parents, [...parents, 'opener']].entries()) {
        const views = path.map((uid) => ({ uid }));
        expect(JSON.parse(request.mock.calls[index * 2][0].params.sqlContext).views).toEqual(views);
        expect(request.mock.calls[index * 2 + 1][0].data).toMatchObject({ sqlContext: { views } });
      }
    },
  );

  it('keeps each pending SQL lookup paired with its own UID, filter and data source', async () => {
    const { model, request } = setup({});
    const resource = model.context.createResource(SQLResource);
    let finish: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    request.mockImplementationOnce(async () => {
      await pending;
      return { data: { data: { bind: { id: 1 } } } };
    });
    const query = (uid: string) =>
      resource.setFilterByTk(uid).setDataSourceKey(uid).setFilter({ label: uid }).runById();
    const first = query('alpha');
    await query('beta');
    finish();
    await first;
    const calls = request.mock.calls.map(([call]) => call).filter(({ url }) => url === 'flowSql:runById');
    expect(calls.map(({ data }) => data)).toMatchObject([
      { uid: 'beta', dataSourceKey: 'beta', filter: { label: 'beta' } },
      { uid: 'alpha', dataSourceKey: 'alpha', filter: { label: 'alpha' }, bind: { id: 1 } },
    ]);
  });

  it('sends the mounted grid reference for template fields and delegated form rules only', async () => {
    const { model: host, request } = setup({ inputArgs: { viewUid: 'page' } });
    const engine = host.context.engine;
    class ReferenceFormGridModel extends FlowModel {
      readonly referencedGridUid = 'template-grid';
    }
    engine.registerModels({ ReferenceFormGridModel });
    const ref = engine.createModel({ uid: 'grid-ref', use: 'ReferenceFormGridModel' });
    host.setSubModel('grid', ref);
    const target = engine.createModel({ uid: 'template-root', use: 'FlowModel' });
    target.setParent(host);
    const grid = engine.createModel({ uid: 'template-grid', use: 'FlowModel' });
    grid.setParent(target);
    const field = engine.createModel({ uid: 'field', use: 'FlowModel' });
    field.setParent(grid);
    await field.context.sql.runById('report');
    await host.context.sql.runById('report');
    const rule = new FlowRuntimeContext(host, 'formModelSettings');
    rule.defineProperty('sqlScriptModelUid', { value: ref.uid });
    await rule.sql.runById('report');
    for (const [index, modelUid, references] of [
      [0, field.uid, [ref.uid]],
      [2, host.uid, []],
      [4, grid.uid, [ref.uid]],
    ] as const) {
      expect(JSON.parse(request.mock.calls[index][0].params.sqlContext)).toMatchObject({ modelUid, references });
      expect(request.mock.calls[index + 1][0].data).toMatchObject({ sqlContext: { modelUid, references } });
    }
  });

  it('preserves the JS caller and deduplicates the current opener without a navigation stack', async () => {
    const { model, request } = setup({
      inputArgs: { openerUids: ['first', 'last'], viewUid: 'last', filterByTk: 0 },
    });
    request.mockResolvedValueOnce({ data: { data: { bind: { __var1: '{{ctx.localId}}' }, liquidContext: {} } } });
    model.context.defineProperty('localId', { value: 22 });
    await model.context.sql.runById(model.uid, {
      type: 'selectRow',
      bind: { status: 'active' },
      filter: { name: { $includes: 'al' } },
      dataSourceKey: 'reports',
    });
    const context = JSON.parse(request.mock.calls[0][0].params.sqlContext);
    expect(context).toMatchObject({ modelUid: 'chart', views: [{ uid: 'first' }, { uid: 'last' }] });
    expect(request.mock.calls[1][0].data).toEqual({
      uid: model.uid,
      sqlContext: context,
      type: 'selectRow',
      bind: { __var1: 22, status: 'active' },
      liquidContext: {},
      filter: { name: { $includes: 'al' } },
      dataSourceKey: 'reports',
    });
  });

  it.each([false, true])(
    'keeps row variables distinct from the enclosing view in both APIs (popup: %s)',
    async (popup) => {
      const { model, request } = setup({
        inputArgs: popup ? { viewUid: 'details', filterByTk: { id: 7 } } : { viewUid: 'page' },
      });
      request.mockImplementation(async ({ url }) => ({
        data: { data: url === 'flowSql:getBind' ? { bind: { __var1: '{{ctx.record.id}}' }, liquidContext: {} } : {} },
      }));
      for (const id of [41, 42]) {
        const fork = model.createFork({}, String(id));
        fork.context.defineProperty('record', { value: { id } });
        const ctx = new FlowRunJSContext(new FlowRuntimeContext(fork, 'jsSettings'));
        await ctx.sql.runById('line');
        const resource = ctx.makeResource('SQLResource');
        await resource.setFilterByTk('line').refresh();
      }
      const runs = request.mock.calls.filter(([options]) => options.url === 'flowSql:runById');
      expect(runs.map(([options]) => options.data)).toMatchObject(
        [41, 41, 42, 42].map((id) => ({ uid: 'line', bind: { __var1: id } })),
      );
    },
  );

  it('supplies the JS model UID on a block save and leaves chart saves unchanged', async () => {
    const { model, request } = setup({});
    class JSBlockModel extends FlowModel {}
    const engine = model.context.engine;
    engine.registerModels({ JSBlockModel });
    const block = engine.createModel({ uid: 'js-owner', use: 'JSBlockModel' });
    for (const [i, uid] of [block.uid, 'custom-1', 'custom-2'].entries()) {
      const values = { uid, sql: 'select 1', dataSourceKey: 'main' };
      await block.context.sql.save(values);
      expect(request.mock.calls[i][0]).toMatchObject({
        method: 'POST',
        url: 'flowSql:save',
        data: { ...values, modelUid: block.uid },
      });
    }
    const values = { uid: model.uid, sql: 'select 2' };
    await model.context.sql.save(values);
    expect(request.mock.calls[3][0].data).toEqual(values);
  });

  it('uses the same JS block as caller for multiple custom SQL UIDs through both APIs', async () => {
    const { model, request } = setup({ inputArgs: { viewUid: 'reports' } });
    await model.context.sql.runById('active-users-report', { type: 'selectRows' });
    const resource = model.context.createResource(SQLResource);
    await resource.setFilterByTk('monthly-orders').runById();

    const sqlContext = {
      modelUid: model.uid,
      layout: 'admin-layout-model',
      views: [{ uid: 'reports' }],
      references: [],
    };
    for (const [offset, uid] of [
      [0, 'active-users-report'],
      [2, 'monthly-orders'],
    ] as const) {
      expect(request.mock.calls[offset][0].params).toMatchObject({ uid, sqlContext: JSON.stringify(sqlContext) });
      expect(request.mock.calls[offset + 1][0].data).toMatchObject({ uid, sqlContext });
    }
  });
  async function jsCaller(role: string | string[], settings = false, code = 'await ctx.sql.runById(getId());') {
    const { model: host, request } = setup({
      inputArgs: { viewUid: 'inner' },
      navigation: { viewStack: [{ viewUid: 'page' }, { viewUid: 'outer' }, { viewUid: 'inner' }] },
    });
    request.mockImplementation(async ({ url }) => ({
      data: { data: url === 'flowSql:getBind' ? { needsBinding: true } : {} },
    }));
    const engine = host.context.engine;
    class JSBlockModel extends FlowModel {}
    engine.registerModels({ JSBlockModel });
    engine.context.defineProperty('role', { value: role });
    if (settings) await engine.flowSettings.enable();
    const block = engine.createModel({
      uid: 'js-legacy',
      use: 'JSBlockModel',
      stepParams: { jsSettings: { runJs: { code } } },
    });
    const ref = engine.createModel({
      uid: 'js-ref',
      use: 'FlowModel',
      stepParams: { referenceSettings: { target: { targetUid: block.uid } } },
    });
    block.setParent(ref);
    const context = (preview?: object) => {
      const runtime = new FlowRuntimeContext(block, 'jsSettings');
      runtime.defineProperty('inputArgs', { value: preview ? { preview } : {} });
      return new FlowRunJSContext(runtime);
    };
    return { block, context, request, code };
  }

  it.each(
    ['root', 'admin', ['member', 'admin']].flatMap((role) => [true, false].map((settings) => ({ role, settings }))),
  )(
    'limits recovery to normal visits through both APIs as $role with settings enabled = $settings',
    async ({ role, settings }) => {
      const { block, context, request } = await jsCaller(role, settings);
      const ctx = context();
      await ctx.sql.runById('first');
      ctx.useResource('SQLResource');
      ctx.resource.setFilterByTk('second');
      await ctx.resource.refresh();
      const sqlContext = {
        modelUid: block.uid,
        layout: 'admin-layout-model',
        references: ['js-ref'],
        views: [{ uid: 'page' }, { uid: 'outer' }, { uid: 'inner' }],
      };
      for (const [i, uid] of [
        [0, 'first'],
        [2, 'second'],
      ] as const) {
        if (settings) {
          expect(JSON.parse(request.mock.calls[i][0].params.sqlContext)).toEqual({ ...sqlContext, preview: true });
          expect(request.mock.calls[i + 1][0].data.sqlContext).toEqual({ ...sqlContext, preview: true });
          continue;
        }
        expect(request.mock.calls[i + 1][0]).toMatchObject({
          method: expect.stringMatching(/^post$/i),
          url: 'flowSql:runById',
          data: {
            uid,
            sqlContext: { ...sqlContext, recovery: true },
          },
        });
        expect(request.mock.calls[i][0]).toMatchObject({ url: 'flowSql:getBind', params: { uid } });
        expect(JSON.parse(request.mock.calls[i][0].params.sqlContext)).toEqual({
          ...sqlContext,
          checkLegacyBinding: true,
        });
      }
      expect(request).toHaveBeenCalledTimes(4);
    },
  );

  it('rechecks settings before execution and reuses the same resource when the administrator leaves configuration', async () => {
    const { block, context, request } = await jsCaller('admin');
    const settings = block.context.engine.flowSettings;
    const ctx = context();
    const resource = ctx.makeResource('SQLResource').setFilterByTk('report');
    request.mockImplementationOnce(async () => {
      await settings.enable();
      return { data: { data: { needsBinding: true } } };
    });
    await ctx.sql.runById('report');
    expect(request.mock.calls[1][0].data.sqlContext).not.toHaveProperty('recovery');
    await resource.refresh();
    expect(request.mock.calls[3][0].data.sqlContext).not.toHaveProperty('recovery');
    await settings.disable();
    await resource.refresh();
    expect(request.mock.calls[5][0].data.sqlContext).toMatchObject({ modelUid: block.uid, recovery: true });
    resource.setDebug(true);
    await resource.runById();
    expect(request.mock.calls[7][0].data.sqlContext).not.toHaveProperty('recovery');
  });

  it('uses only the owner for nested RunJS queries and keeps nested drafts out of recovery', async () => {
    const { block, request } = await jsCaller('admin');
    const inner = `await ctx.sql.runById('first');
      const res = ctx.makeResource('SQLResource');
      await res.setFilterByTk('second').refresh();`;
    const code = `return await ctx.runjs(${JSON.stringify(inner)}, undefined, { version: 'v1' });`;
    block.setStepParams('jsSettings', 'runJs', { code, version: 'v2' });
    const run = (preview: boolean) =>
      new FlowRuntimeContext(block, 'jsSettings').runjs(code, undefined, { version: 'v2', preview });
    expect(await run(true)).toMatchObject({ success: true, value: { success: true } });
    expect(request.mock.calls[1][0].data).not.toHaveProperty('sqlContext.recovery');
    expect(request.mock.calls[3][0].data).not.toHaveProperty('sqlContext.recovery');
    expect(request.mock.calls.map(([req]) => req.url)).toEqual(
      Array(2).fill(['flowSql:getBind', 'flowSql:runById']).flat(),
    );
    request.mockClear();
    expect(await run(false)).toMatchObject({ success: true, value: { success: true } });
    expect(request.mock.calls.filter(([req]) => req.url === 'flowSql:runById').map(([req]) => req.data)).toMatchObject(
      ['first', 'second'].map((uid) => ({
        uid,
        sqlContext: { modelUid: block.uid, recovery: true },
      })),
    );
  });

  it.each(['JSRecordActionModel', 'JSColumnModel', 'FlowModel'])(
    'keeps %s saves standalone and recovers on runById and refresh',
    async (use) => {
      const { block, request } = await jsCaller('admin');
      const engine = block.context.engine;
      class JSRecordActionModel extends FlowModel {}
      class JSColumnModel extends FlowModel {}
      engine.registerModels({ JSRecordActionModel, JSColumnModel });
      const host = engine.createModel({ uid: 'script-host', use });
      const ctx = new FlowRuntimeContext(host, 'saved-event');
      const code = `const id = 'annual';
      await ctx.sql.save({uid:'new-report',sql:'select 1'});
      await ctx.sql.runById(id);
      ctx.initResource('SQLResource');
      ctx.resource.setFilterByTk('by-resource');
      await ctx.resource.refresh();`;
      const result = await ctx.runjs(code, undefined, { version: 'v2' });
      expect(result.success).toBe(true);
      expect(request.mock.calls[0][0]).toMatchObject({ url: 'flowSql:save', data: { uid: 'new-report' } });
      expect(request.mock.calls[0][0].data).not.toHaveProperty('modelUid');
      for (const [i, uid] of [
        [1, 'annual'],
        [3, 'by-resource'],
      ] as const) {
        expect(request.mock.calls[i + 1][0]).toMatchObject({
          url: 'flowSql:runById',
          data: { uid, sqlContext: { modelUid: host.uid, recovery: true } },
        });
      }
    },
  );

  it('keeps the model resource on the flow runtime when a RunJS caller shadows a template variable', async () => {
    const { block, request } = await jsCaller('admin');
    request.mockImplementation(async ({ url }) => ({
      data: { data: url === 'flowSql:getBind' ? { bind: { name: '{{ctx.label}}' } } : {} },
    }));
    const code = `ctx.defineProperty('label', { value: 'script' });
      ctx.initResource('SQLResource');
      ctx.resource.setFilterByTk(ctx.model.uid);
      await ctx.resource.refresh();
      await ctx.sql.runById(ctx.model.uid);`;
    for (const label of ['first', 'second']) {
      block.context.defineProperty('label', { value: label });
      const ctx = new FlowRuntimeContext(block, 'jsSettings');
      expect((await ctx.runjs(code, undefined, { version: 'v2' })).success).toBe(true);
    }
    const runs = request.mock.calls.filter(([options]) => options.url === 'flowSql:runById');
    expect(runs.map(([options]) => options.data)).toMatchObject(
      ['first', 'script', 'second', 'script'].map((name) => ({ bind: { name } })),
    );
  });

  it('keeps independent metadata lookups and row bindings during concurrent runs', async () => {
    const { block, context, request } = await jsCaller('admin');
    request.mockResolvedValue({
      data: { data: { needsBinding: true, bind: { __var1: '{{ctx.record.id}}' }, liquidContext: {} } },
    });
    const first = context();
    first.defineProperty('record', { value: { id: 41 } });
    const runtime = new FlowRuntimeContext(block, 'jsSettings');
    runtime.defineProperty('record', { value: { id: 42 } });
    const other = new FlowRunJSContext(runtime);
    other.useResource('SQLResource');
    other.resource.setFilterByTk('legacy');
    const actions = () => request.mock.calls.map(([options]) => options.url);
    await Promise.all([first.sql.runById('legacy'), other.resource.runById()]);
    expect(request.mock.calls.slice(1).map(([options]) => options.data)).toEqual(
      expect.arrayContaining([41, 42].map((id) => expect.objectContaining({ bind: { __var1: id } }))),
    );
    expect(actions()).toEqual(['flowSql:getBind', 'flowSql:getBind', 'flowSql:runById', 'flowSql:runById']);

    request.mockClear().mockImplementation(async () => ({ data: { data: {} } }));
    await context().sql.runById('legacy');
    expect(actions()).toEqual(['flowSql:getBind', 'flowSql:runById']);
  });

  it('retries a failed recovery and keeps distinct SQL UIDs independent', async () => {
    const { context, request } = await jsCaller('root');
    request.mockRejectedValueOnce(new Error('metadata unavailable'));
    await expect(context().sql.runById('first')).rejects.toThrow('metadata unavailable');
    request.mockClear();
    await Promise.all([context().sql.runById('first'), context().sql.runById('second')]);
    const executions = request.mock.calls.filter(([options]) => options.url === 'flowSql:runById');
    expect(executions.map(([options]) => options.data)).toEqual([
      expect.objectContaining({ uid: 'first' }),
      expect.objectContaining({ uid: 'second' }),
    ]);
  });

  it('uses the saved owner of delegated form scripts without changing the runtime model', async () => {
    const { block, request } = await jsCaller('root');
    const ctx = new FlowRuntimeContext(block, 'formSettings');
    ctx.defineProperty('sqlScriptModelUid', { value: 'configured-grid' });
    const code = "await ctx.sql.runById('report'); return ctx.model.uid;";
    const result = await ctx.runjs(code);
    expect(result.value).toBe(block.uid);
    expect(request.mock.calls[1][0]).toMatchObject({
      url: 'flowSql:runById',
      data: { sqlContext: { modelUid: 'configured-grid', references: ['js-ref'], recovery: true } },
    });
  });

  it('keeps explicit preview writes and data sources without linking SQL or replacing the saved resource', async () => {
    const { block, request } = await jsCaller('root');
    const host = block.context.engine.createModel({ uid: 'event-target', use: 'FlowModel' });
    const runtime = new FlowRuntimeContext(host, 'saved-event');
    runtime.defineProperty('inputArgs', { value: { filterByTk: 36 } });
    const code = "ctx.useResource('SQLResource'); ctx.resource.setFilterByTk('saved'); await ctx.resource.refresh();";
    expect((await runtime.runjs(code)).success).toBe(true);
    const live = runtime.resource;
    const draft = `
      await ctx.sql.save({uid:'draft',sql:'select 5'});
      ctx.initResource('SQLResource');
      ctx.resource.setDataSourceKey('reports');
      ctx.resource.setFilterByTk('draft');
      await ctx.resource.refresh();
      await ctx.sql.runById('draft', {dataSourceKey:'archive'});
      await ctx.sql.destroy('draft');
      return ctx.inputArgs;`;
    request.mockClear();
    const result = await runtime.runjs(draft, undefined, { preview: true });
    expect(result.success).toBe(true);
    expect(result.value).toEqual({ filterByTk: 36 });
    const calls = request.mock.calls.map(([o]) => o);
    expect(calls.map((o) => o.url)).toEqual([
      'flowSql:save',
      'flowSql:getBind',
      'flowSql:runById',
      'flowSql:getBind',
      'flowSql:runById',
      'flowSql:destroy',
    ]);
    expect(calls[0].data).toEqual({ uid: 'draft', sql: 'select 5' });
    expect(calls[2].data).toMatchObject({ uid: 'draft', dataSourceKey: 'reports' });
    expect(calls[4].data).toMatchObject({ uid: 'draft', dataSourceKey: 'archive' });
    expect(calls[5].params).toEqual({ filterByTk: 'draft' });
    for (const i of [1, 3]) expect(calls[i].params.sqlContext).toBeUndefined();
    for (const i of [2, 4]) expect(calls[i].data).toMatchObject({ sqlContext: undefined });
    request.mockClear();
    expect(runtime.resource === live).toBe(true);
    await runtime.resource.setFilterByTk('saved').refresh();
    expect(request.mock.calls[1][0]).toMatchObject({
      url: 'flowSql:runById',
      data: { uid: 'saved', sqlContext: { recovery: true } },
    });
  });

  it('keeps existing, same-UID and chart SQL on the normal read path during configuration', async () => {
    const { block, context, request } = await jsCaller('root', true);
    request.mockImplementation(async () => ({ data: { data: {} } }));
    const ctx = context();
    await ctx.sql.runById('linked');
    await ctx.sql.runById(block.uid);
    const engine = block.context.engine;
    class ChartBlockModel extends FlowModel {}
    engine.registerModels({ ChartBlockModel });
    const chart = engine.createModel({ uid: 'chart-config', use: 'ChartBlockModel' });
    await chart.context.createResource(SQLResource).setFilterByTk(chart.uid).refresh();
    expect(request.mock.calls.map(([options]) => options.url)).toEqual(
      Array(3).fill(['flowSql:getBind', 'flowSql:runById']).flat(),
    );
    for (const i of [1, 3, 5]) expect(request.mock.calls[i][0].data).not.toHaveProperty('sqlContext.recovery');
    for (const i of [0, 2, 4])
      expect(JSON.parse(request.mock.calls[i][0].params.sqlContext).checkLegacyBinding).toBeUndefined();
  });

  it.each(['ctx.resource', 'owner.resource', 'owner.context.resource'])(
    'shares the live %s without recording draft queries or retaining stale script metadata',
    async (path) => {
      const { block, request } = await jsCaller('admin');
      const runtime = new FlowRuntimeContext(block, 'jsSettings');
      const run = async (uid: string, preview: boolean) => {
        const code = `const owner = ctx.model;
          ctx.initResource('SQLResource');
          const r = ${path};
          r.setFilterByTk('${uid}');
          await r.refresh();
          return owner === ctx.model && r === ctx.resource;`;
        if (!preview) block.setStepParams('jsSettings', 'runJs', { code, version: 'v1' });
        const caller = new FlowRuntimeContext(block, 'jsSettings');
        if (preview) caller.defineProperty('inputArgs', { value: { preview: { code } } });
        expect((await caller.runjs(code)).value).toBe(true);
      };
      await run('first', false);
      const resource = runtime.resource;
      await run('draft', true);
      await run('second', false);
      expect(runtime.resource === resource).toBe(true);
      const calls = request.mock.calls.map(([req]) => req);
      for (const i of [0, 4]) {
        expect(JSON.parse(calls[i].params.sqlContext).checkLegacyBinding).toBe(true);
        expect(calls[i + 1].data).toHaveProperty('sqlContext.recovery', true);
      }
      expect(calls[3].data).toHaveProperty('uid', 'draft');
      expect(JSON.parse(calls[2].params.sqlContext)).not.toHaveProperty('checkLegacyBinding');
      expect(calls[3].data).not.toHaveProperty('sqlContext.recovery');
      expect(calls[5].data).toHaveProperty('uid', 'second');
      expect(JSON.stringify(calls)).not.toMatch(/"(code|version)"|initResource/);
    },
  );

  it('keeps rendered draft callbacks out of recovery until the next saved render', async () => {
    const { block, request } = await jsCaller('root');
    const code = `const owner = ctx.model;
      ctx.initResource('SQLResource');
      return async () => {
        const r = owner.context.resource;
        await r.setFilterByTk('delayed').refresh();
        await owner.context.sql.runById('second');
      };`;
    const draft = new FlowRuntimeContext(block, 'jsSettings');
    draft.defineProperty('inputArgs', { value: { preview: { code } } });
    const preview = await draft.runjs(code);
    await preview.value();
    for (const i of [1, 3]) expect(request.mock.calls[i][0].data).not.toHaveProperty('sqlContext.recovery');
    const saved = await new FlowRuntimeContext(block, 'jsSettings').runjs(code);
    await saved.value();
    for (const i of [5, 7]) expect(request.mock.calls[i][0].data).toHaveProperty('sqlContext.recovery', true);
  });

  it.each(['setTimeout', 'setInterval'])(
    'keeps a delayed %s refresh of a shared resource in preview',
    async (timer) => {
      const { block, request } = await jsCaller('admin');
      block.context.initResource('SQLResource');
      const resource = block.context.resource;
      const code = `const r = ctx.resource;
      const id = ${timer}(async (uid) => {
        ${timer === 'setInterval' ? 'clearInterval' : 'clearTimeout'}(id);
        await Promise.resolve();
        await r.setFilterByTk(uid).refresh();
      }, 10, 'delayed');`;
      expect((await block.context.runjs(code, undefined, { preview: true })).success).toBe(true);
      await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
      const metadata = request.mock.calls[0][0].params;
      expect(metadata).toMatchObject({ uid: 'delayed' });
      expect(JSON.parse(metadata.sqlContext)).toMatchObject({ preview: true });
      expect(JSON.parse(metadata.sqlContext)).not.toHaveProperty('checkLegacyBinding');
      expect(request.mock.calls[1][0].data.sqlContext).toMatchObject({ preview: true });
      expect(block.context.resource).toBe(resource);
      await resource.refresh();
      expect(request.mock.calls[3][0].data.sqlContext).toMatchObject({ recovery: true });
    },
  );

  it('respects a cancelled timer and a preview committed before its callback runs', async () => {
    const { block, request } = await jsCaller('admin');
    block.context.initResource('SQLResource');
    let preview = true;
    const code = `const r = ctx.resource;
      const id = setTimeout(() => r.setFilterByTk('cancelled').refresh(), 0);
      clearTimeout(id);
      setTimeout(() => r.setFilterByTk('committed').refresh(), 10);`;
    expect((await block.context.runjs(code, undefined, { preview: () => preview })).success).toBe(true);
    preview = false;
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(request.mock.calls[0][0].params).toMatchObject({ uid: 'committed' });
    expect(request.mock.calls[1][0].data.sqlContext).toMatchObject({ recovery: true });
  });

  it('excludes a deferred refresh started in a diagnostic without marking later visits as previews', async () => {
    const { block, request } = await jsCaller('root');
    block.context.initResource('SQLResource');
    const resource = block.context.resource;
    resource.setFilterByTk('deferred-query');
    const result = await block.context.runjs('ctx.model.context.resource.refresh();', undefined, { preview: true });
    expect(result.success).toBe(true);
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(request.mock.calls[1][0].data.sqlContext).toMatchObject({ preview: true });
    await resource.refresh();
    expect(request.mock.calls[3][0].data.sqlContext).toMatchObject({ recovery: true });
  });

  it('keeps a chart event resource independent of an overlapping option preview on the same model', async () => {
    const { block, request } = await jsCaller('root');
    const model = block.flowEngine.createModel({ uid: 'chart-events', use: 'FlowModel' });
    let finish!: () => void;
    let started!: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const ready = new Promise<void>((resolve) => {
      started = resolve;
    });
    const options = model.context.runjs('started(); await pending;', { started, pending }, { preview: true });
    await ready;
    let preview = true;
    const event = await model.context.runjs(
      "const r=ctx.makeResource('SQLResource'); r.setFilterByTk('event'); return () => r.refresh();",
      undefined,
      { preview: () => preview },
    );
    finish();
    await options;
    await event.value();
    expect(request.mock.calls[1][0].data.sqlContext).toMatchObject({ preview: true });
    preview = false;
    await event.value();
    expect(request.mock.calls[3][0].data.sqlContext).toMatchObject({ recovery: true });
  });

  it('allows the first saved run to reuse a resource initialized by the preview', async () => {
    const { block, request } = await jsCaller('admin');
    const first = new FlowRuntimeContext(block, 'jsSettings');
    first.defineProperty('inputArgs', { value: { preview: { code: 'draft' } } });
    const code = "ctx.initResource('SQLResource'); await ctx.resource.setFilterByTk('report').refresh();";
    expect((await first.runjs(code)).success).toBe(true);
    const saved = new FlowRuntimeContext(block, 'jsSettings');
    expect((await saved.runjs(code)).success).toBe(true);
    expect(saved.resource === first.resource).toBe(true);
    expect(request.mock.calls[1][0].data).not.toHaveProperty('sqlContext.recovery');
    expect(request.mock.calls[3][0].data).toHaveProperty('sqlContext.recovery', true);
  });

  it('skips automatic binding for non-admin roles regardless of settings', async () => {
    for (const [role, enabled, code] of [
      ['member', false, 'saved'],
      ['designer', true, 'saved'],
      ['member', true, 'saved'],
    ] as const) {
      const { context, request } = await jsCaller(role, enabled, code);
      const ctx = context();
      await ctx.sql.runById('first');
      const resource: SQLResource = ctx.makeResource('SQLResource');
      await resource.setFilterByTk('second').refresh();
      expect(request).toHaveBeenCalledTimes(4);
      expect(request.mock.calls[0][0]).toMatchObject({ url: 'flowSql:getBind' });
      expect(request.mock.calls[2][0]).toMatchObject({ url: 'flowSql:getBind' });
      for (const i of [1, 3]) expect(request.mock.calls[i][0].data).not.toHaveProperty('sqlContext.recovery');
    }
  });
});
