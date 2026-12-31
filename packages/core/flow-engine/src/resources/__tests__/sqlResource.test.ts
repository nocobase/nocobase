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
    const request = vi.fn(async (_options: { url?: string; data?: object; params?: { sqlContext?: string } }) => ({
      data: { data: {} as SavedResponse },
    }));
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
  async function jsCaller(role: string | string[], settings = true, code = 'await ctx.sql.runById(getId());') {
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
    'recovers missing SQL and model pairs through both APIs as $role with settings enabled = $settings',
    async ({ role, settings }) => {
      const { block, context, request, code } = await jsCaller(role, settings);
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
        expect(request.mock.calls[i + 1][0]).toMatchObject({
          method: expect.stringMatching(/^post$/i),
          url: 'flowSql:runById',
          data: {
            uid,
            sqlContext: { ...sqlContext, recovery: { code, version: 'v1', preview: false } },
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

  it('uses the saved outer script for nested RunJS queries and keeps nested drafts out of recovery', async () => {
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
        sqlContext: { modelUid: block.uid, recovery: { code, version: 'v2' } },
      })),
    );
  });

  it.each(['JSRecordActionModel', 'JSColumnModel', 'FlowModel'])(
    'uses the executing %s script for custom SQL save, runById and refresh',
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
      expect(request.mock.calls[0][0]).toMatchObject({ url: 'flowSql:save', data: { modelUid: host.uid } });
      for (const [i, uid] of [
        [1, 'annual'],
        [3, 'by-resource'],
      ] as const) {
        expect(request.mock.calls[i + 1][0]).toMatchObject({
          url: 'flowSql:runById',
          data: { uid, sqlContext: { modelUid: host.uid, recovery: { code, version: 'v2' } } },
        });
      }
    },
  );

  it('uses the latest saved script when reusing a resource and keeps pagination and subscribers', async () => {
    const { block, request } = await jsCaller('admin');
    const code = (method: string, uid: string) => `
      ctx.${method}('SQLResource');
      const resource = ctx.resource;
      resource.setFilterByTk('${uid}');
      await resource.refresh();
      return [resource === ctx.resource, resource.getPageSize()];`;
    const original = code('initResource', 'before');
    const edited = code('useResource', 'after');
    const run = (source: string) =>
      new FlowRuntimeContext(block, 'jsSettings').runjs(source, undefined, { version: 'v2' });
    expect((await run(original)).success).toBe(true);
    const live: SQLResource = block.context.resource;
    const listener = vi.fn();
    live.setPageSize(12);
    live.on('refresh', listener);
    request.mockClear();
    const result = await run(edited);
    expect(result.success).toBe(true);
    expect(result.value).toEqual([true, 12]);
    expect(block.context.resource).toBe(live);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(request.mock.calls.map(([r]) => r.url)).toEqual(['flowSql:getBind', 'flowSql:runById']);
    expect(request.mock.calls[1][0]).toMatchObject({
      url: 'flowSql:runById',
      data: { uid: 'after', sqlContext: { modelUid: block.uid, recovery: { code: edited, version: 'v2' } } },
      params: { pageSize: 12 },
    });
  });

  it.each(['ctx.resource', 'ctx.model.resource', 'ctx.model.context.resource'])(
    'uses the actual event script for %s during an ordinary administrator visit',
    async (path) => {
      const { block, request } = await jsCaller('admin', false, 'ctx.render("main");');
      const event = `ctx.initResource('SQLResource');
        const r = ${path};
        return {
          same: r === ctx.resource && r === ctx.model.resource && r === ctx.model.context.resource,
          model: ctx.model.context.model === ctx.model && ctx.model.uid,
          refresh: () => r.setFilterByTk('event').refresh()
        };`;
      const run = (source: string) =>
        new FlowRuntimeContext(block, 'reportFlow').runjs(source, undefined, { version: 'v2' });
      const before = await run(event);
      const updated = event + '\n// new revision';
      const after = await run(updated);
      expect(before.success && after.success).toBe(true);
      for (const result of [after, before]) {
        expect(result.value).toMatchObject({ same: true, model: block.uid });
        await result.value.refresh();
      }
      const executions = request.mock.calls.filter(([r]) => r.url === 'flowSql:runById');
      expect(executions.map(([r]) => r.data)).toMatchObject(
        [updated, event].map((code) => ({ sqlContext: { recovery: { code, version: 'v2' } } })),
      );
    },
  );

  it('preserves model identity for members outside the editor and for non-SQL resources', async () => {
    for (const [type, role, editing] of [
      ['SQLResource', 'member', false],
      ['APIResource', 'admin', false],
      ['APIResource', 'admin', true],
    ] as const) {
      const { block } = await jsCaller(role, editing);
      const run = () =>
        new FlowRuntimeContext(block, 'jsSettings').runjs(
          `ctx.initResource('${type}'); return ctx.resource === ctx.model.resource &&
             ctx.model === original && ctx.model.context === original.context;`,
          { original: block },
        );
      expect((await run()).value).toBe(true);
      expect((await run()).value).toBe(true);
    }
  });

  it.each(['ctx.model.resource', 'ctx.model.context.resource'])(
    'uses the same per-script SQL resource through %s, including drafts and delayed callbacks',
    async (path) => {
      const { block, request } = await jsCaller('admin');
      const original = "ctx.initResource('SQLResource'); return ctx.resource;";
      const edited = `const r = ${path}; return {
        refresh: (uid) => r.setFilterByTk(uid).refresh(),
        resource: r, uid: ctx.model.context.model.uid, code: ctx.model.getStepParams('jsSettings', 'runJs').code,
        same: r === ctx.resource && r === ctx.model.context.resource && r === ctx.model.resource
      };`;
      const run = async (code: string, preview = false) => {
        if (!preview) block.setStepParams('jsSettings', 'runJs', { code, version: 'v2' });
        const result = await new FlowRuntimeContext(block, 'jsSettings').runjs(code, undefined, {
          version: 'v2',
          preview,
        });
        expect(result.success).toBe(true);
        return result.value;
      };
      const first = await run(original);
      const live = block.context.resource;
      const draft = await run(edited, true);
      await draft.refresh('draft');
      expect(request.mock.calls.map(([req]) => req.url)).toEqual(['flowSql:getBind', 'flowSql:runById']);
      expect(request.mock.calls[1][0]).not.toHaveProperty('data.sqlContext.recovery');
      expect(draft.resource).not.toBe(live);
      expect(draft.same).toBe(true);
      request.mockClear();

      const second = await run(edited);
      expect(second.uid).toBe(block.uid);
      expect(second.same).toBe(true);
      expect(second.code).toBe(edited);
      await second.refresh('b');
      const newer = edited + '\n// next revision';
      const third = await run(newer);
      await third.refresh('c');
      await second.refresh('b');
      await first.setFilterByTk('a').refresh();
      expect(
        request.mock.calls.filter(([req]) => req.url === 'flowSql:runById').map(([req]) => req.data),
      ).toMatchObject(
        [edited, newer, edited, original].map((code) => ({ sqlContext: { recovery: { code, version: 'v2' } } })),
      );
      expect(block.context.resource).toBe(live);
    },
  );

  it('keeps deferred refreshes tied to the script that captured the resource, including after an edit', async () => {
    const { block, request } = await jsCaller('root');
    const before =
      "ctx.initResource('SQLResource'); const r=ctx.resource; return () => r.setFilterByTk('a').refresh();";
    const after = "const r=ctx.resource; return () => r.setFilterByTk('b').refresh();";
    const first = await new FlowRuntimeContext(block, 'jsSettings').runjs(before, undefined, { version: 'v1' });
    const second = await new FlowRuntimeContext(block, 'jsSettings').runjs(after, undefined, { version: 'v2' });
    expect(first.success && second.success).toBe(true);
    await second.value();
    await first.value();
    await second.value();
    expect(request.mock.calls.filter(([r]) => r.url === 'flowSql:runById').map(([r]) => r.data)).toMatchObject([
      { uid: 'b', sqlContext: { recovery: { code: after, version: 'v2' } } },
      { uid: 'a', sqlContext: { recovery: { code: before, version: 'v1' } } },
      { uid: 'b', sqlContext: { recovery: { code: after, version: 'v2' } } },
    ]);
    request.mockClear();
    await Promise.all([first.value(), second.value()]);
    expect(request.mock.calls.map(([r]) => r.url)).toEqual(['flowSql:getBind', 'flowSql:runById']);
    expect(request.mock.calls[1][0]).toMatchObject({ data: { uid: 'b', sqlContext: { recovery: { code: after } } } });
  });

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

  it('shares pending metadata across two script runs but authorizes both executions and checks again later', async () => {
    const { block, context, request } = await jsCaller('admin');
    request.mockResolvedValueOnce({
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
    expect(actions()).toEqual(['flowSql:getBind', 'flowSql:runById', 'flowSql:runById']);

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
      data: { sqlContext: { modelUid: 'configured-grid', references: ['js-ref'], recovery: { code } } },
    });
  });

  it('keeps explicit preview writes and data sources without linking SQL or replacing the saved resource', async () => {
    const { block, request } = await jsCaller('root');
    const host = block.context.engine.createModel({ uid: 'event-target', use: 'FlowModel' });
    const runtime = new FlowRuntimeContext(host, 'saved-event');
    runtime.defineProperty('inputArgs', { value: { filterByTk: 36 } });
    const code = "ctx.useResource('SQLResource'); ctx.resource.setFilterByTk('saved'); await ctx.resource.refresh();";
    expect((await runtime.runjs(code)).success).toBe(true);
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
    await runtime.resource.refresh();
    expect(request.mock.calls[1][0]).toMatchObject({
      url: 'flowSql:runById',
      data: { uid: 'saved', sqlContext: { recovery: { code } } },
    });
  });

  it('keeps existing, same-UID and chart SQL on the normal read path during configuration', async () => {
    const { block, context, request } = await jsCaller('root');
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
    expect(JSON.parse(request.mock.calls[0][0].params.sqlContext).checkLegacyBinding).toBe(true);
    for (const i of [2, 4])
      expect(JSON.parse(request.mock.calls[i][0].params.sqlContext).checkLegacyBinding).toBeUndefined();
  });

  it('keeps preview resources separate from a previously initialized JS block resource', async () => {
    const { context, request, code } = await jsCaller('root');
    const live = context();
    live.initResource('SQLResource');
    live.resource.setFilterByTk('live');
    live.resource.setData([{ label: 'original' }]).setMeta({ info: { total: 1 } });
    const preview = context({ code });
    preview.initResource('SQLResource');
    expect(preview.resource === live.resource).toBe(false);
    preview.resource.getData()[0].label = 'edited';
    preview.resource.getMeta('info').total = 10;
    expect(live.resource.getData()[0].label).toBe('original');
    expect(live.resource.getMeta('info').total).toBe(1);
    preview.resource.setFilterByTk('preview');
    await preview.resource.refresh();
    await preview.sql.runById('preview');
    expect(request).toHaveBeenCalledTimes(4);
    expect(request.mock.calls[1][0].data).not.toHaveProperty('sqlContext.recovery');
    expect(request.mock.calls[3][0].data).not.toHaveProperty('sqlContext.recovery');
    await live.resource.refresh();
    expect(request.mock.calls[5][0]).toMatchObject({
      url: 'flowSql:runById',
      data: { uid: 'live', sqlContext: { recovery: { preview: false } } },
    });
  });

  it('never enrolls an unsaved preview or retains its SQL resource for the next saved run', async () => {
    const { context, request } = await jsCaller('admin');
    const preview = context({ code: 'ctx.sql.runById("temporary")' });
    preview.useResource('SQLResource');
    preview.resource.setFilterByTk('temporary');
    await preview.resource.refresh();
    await preview.sql.runById('temporary');
    expect(request).toHaveBeenCalledTimes(4);
    expect(request.mock.calls[1][0].data).not.toHaveProperty('sqlContext.recovery');
    expect(request.mock.calls[3][0].data).not.toHaveProperty('sqlContext.recovery');
    const saved = context();
    saved.initResource('SQLResource');
    expect(saved.resource === preview.resource).toBe(false);
    saved.resource.setFilterByTk('live');
    await saved.resource.refresh();
    expect(request.mock.calls[5][0]).toMatchObject({
      url: 'flowSql:runById',
      data: { uid: 'live', sqlContext: { recovery: { preview: false } } },
    });
  });

  it('skips automatic binding for non-admin roles and without a saved script', async () => {
    for (const [role, enabled, code] of [
      ['member', false, 'saved'],
      ['admin', false, ''],
      ['designer', true, 'saved'],
      ['member', true, 'saved'],
      ['root', true, ''],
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
