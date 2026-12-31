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
});
