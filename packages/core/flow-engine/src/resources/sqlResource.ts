/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { observable } from '@formily/reactive';
import _ from 'lodash';
import { FlowContext, FlowEngineContext } from '../flowContext';
import { getAnchoredViewStackIndex } from '../views/createViewMeta';
import { BaseRecordResource } from './baseRecordResource';
import { activeSqlPreview } from './sqlPreview';
import { parseLiquidContext, transformSQL } from '@nocobase/utils/client';

type SQLRunOptions = {
  bind?: Record<string, any>;
  type?: 'selectVar' | 'selectRow' | 'selectRows';
  dataSourceKey?: string;
  filter?: Record<string, any>;
};

type SQLSaveOptions = {
  uid: string;
  sql: string;
  dataSourceKey?: string;
};

function scriptModelUid(ctx: FlowContext): string | undefined {
  return ctx.sqlScriptModelUid ?? ctx.variableContractModelUid ?? ctx.model?.uid;
}

// Menu checks need the opener path, independent of record keys and SQL template variables.
function savedSqlContext(ctx: FlowContext) {
  const model = ctx.model;
  if (!model?.uid) return;
  const view = ctx.view;
  const args = view?.inputArgs;
  const stack = view?.navigation?.viewStack;
  const views: { uid: string }[] = [];
  if (stack?.length) {
    const last = getAnchoredViewStackIndex(view);
    for (const item of stack.slice(0, last + 1)) {
      views.push({ uid: item.viewUid });
    }
  } else if (Array.isArray(args?.openerUids)) {
    for (const uid of args.openerUids) views.push({ uid });
  }
  if (args?.viewUid && views.at(-1)?.uid !== args.viewUid) views.push({ uid: args.viewUid });
  const references: string[] = [];
  const visited = new Set<string>();
  let modelUid = scriptModelUid(ctx);
  // openView installs its pending view before later click steps run. The button
  // itself still belongs to the parent view, unlike the content it just opened.
  if (args?.viewUid === modelUid && views.at(-1)?.uid === modelUid) views.pop();
  for (let current = model; current && !visited.has(current.uid); current = current.parent) {
    visited.add(current.uid);
    // A field template mounts its root directly under the host form. Its reference
    // is the host's grid, a sibling of that root in the runtime tree.
    const grid = current.subModels?.grid;
    if (grid?.use === 'ReferenceFormGridModel' && grid.referencedGridUid) {
      if (modelUid === grid.uid) modelUid = grid.referencedGridUid;
      if (modelUid === grid.referencedGridUid || visited.has(grid.referencedGridUid)) references.unshift(grid.uid);
    }
    const parent = current.parent;
    if (!parent) break;
    let targetUid = parent.getStepParams?.('referenceSettings', 'target')?.targetUid;
    if (!targetUid) continue;
    // Nested references render the last target directly under the outer reference.
    const chain = [parent.uid];
    while (targetUid !== model.uid && !visited.has(targetUid)) {
      const next = ctx.engine.getModel(targetUid, true)?.getStepParams('referenceSettings', 'target')?.targetUid;
      if (!next) break;
      visited.add(targetUid);
      chain.push(targetUid);
      targetUid = next;
    }
    references.unshift(...chain);
  }
  return { modelUid, layout: ctx.layout?.uid, views, references };
}

// A draft may explicitly save and run a standalone query. Keep those UIDs local
// to the preview so neither save nor execution creates a model association.
const previewSaves = new WeakMap<object, Set<string>>();

function previewScope(ctx: FlowContext): object | undefined {
  return ctx.sqlPreviewScope ?? (ctx.inputArgs?.preview != null ? ctx.inputArgs : activeSqlPreview(ctx.model));
}

// A settings view can override its local flag while the engine is still in configuration mode.
function configuring(ctx: FlowContext) {
  return ctx.flowSettingsEnabled || ctx.engine?.flowSettings?.enabled;
}

function savedSqlRequest(ctx: FlowContext, uid: string, preview?: object, debug = false) {
  const location = previewSaves.get(preview)?.has(uid) ? undefined : savedSqlContext(ctx);
  const roles = Array.isArray(ctx.role) ? ctx.role : [ctx.role];
  const readOnly = preview || debug || configuring(ctx);
  const context = readOnly && location ? { ...location, preview: true } : location;
  const check =
    !readOnly && location && location.modelUid !== uid && (roles.includes('admin') || roles.includes('root'));
  return {
    params: { uid, sqlContext: JSON.stringify(check ? { ...location, checkLegacyBinding: true } : context) },
    execution: (needsBinding: unknown) =>
      check && needsBinding === true && !configuring(ctx) ? { ...location, recovery: true } : context,
  };
}

export class FlowSQLRepository {
  protected ctx: FlowContext;

  constructor(ctx: FlowContext) {
    this.ctx = new FlowContext();
    this.ctx.addDelegate(ctx);
    this.ctx.defineProperty('offset', {
      get: () => 0,
      cache: false,
    });
    this.ctx.defineProperty('limit', {
      get: () => 20,
      cache: false,
    });
  }

  async run(sql: string, options: SQLRunOptions = {}) {
    const { sql: transformedSQL, bind, liquidContext } = await transformSQL(sql);
    const resolved = await this.ctx.resolveJsonTemplate({ bind, liquidContext });
    const parsedSQL = await parseLiquidContext(transformedSQL, resolved.liquidContext);
    const { data } = await this.ctx.api.request({
      method: 'POST',
      url: 'flowSql:run',
      data: {
        sql: parsedSQL,
        ...options,
        bind: {
          ...resolved.bind,
          ...options.bind,
        },
      },
    });
    return data?.data;
  }

  async save({ uid, sql, dataSourceKey }: SQLSaveOptions) {
    const model = this.ctx.model;
    const scope = previewScope(this.ctx);
    await this.ctx.api.request({
      method: 'POST',
      url: 'flowSql:save',
      data: {
        uid,
        sql,
        dataSourceKey,
        ...(model?.uid && model.use === 'JSBlockModel' && !scope ? { modelUid: scriptModelUid(this.ctx) } : {}),
      },
    });
    if (scope) {
      if (!previewSaves.has(scope)) previewSaves.set(scope, new Set());
      previewSaves.get(scope).add(uid);
    }
  }

  async runById(uid: string, options?: SQLRunOptions) {
    const request = savedSqlRequest(this.ctx, uid, previewScope(this.ctx));
    const response = await this.ctx.api.request({
      method: 'GET',
      url: 'flowSql:getBind',
      params: request.params,
    });
    const { bind, liquidContext } = await this.ctx.resolveJsonTemplate(response.data.data || {});
    const sqlContext = request.execution(response.data.data?.needsBinding);
    const { data } = await this.ctx.api.request({
      method: 'POST',
      url: 'flowSql:runById',
      data: {
        uid,
        ...options,
        sqlContext,
        bind: {
          ...bind,
          ...options?.bind,
        },
        liquidContext,
      },
    });
    return data?.data;
  }

  async destroy(uid: string) {
    await this.ctx.api.request({
      url: 'flowSql:destroy',
      params: {
        filterByTk: uid,
      },
    });
    previewSaves.get(previewScope(this.ctx))?.delete(uid);
  }
}

export class SQLResource<TData = any> extends BaseRecordResource<TData> {
  protected _data = observable.ref<TData>(null);
  protected _meta = observable.ref<Record<string, any>>({});
  private refreshTimer: NodeJS.Timeout | null = null;
  private refreshWaiters: Array<{ resolve: () => void; reject: (error: any) => void }> = [];
  private _debugEnabled = false;
  private _sql: string;
  private refreshPreview?: object;

  // 请求配置 - 与 APIClient 接口保持一致
  protected request = {
    // url: null as string | null,
    method: 'post' as string,
    params: {} as Record<string, any>,
    data: {} as Record<string, any>,
    headers: {} as Record<string, any>,
  };

  get refreshActionName() {
    return this._debugEnabled ? 'run' : 'runById';
  }

  get supportsFilter() {
    return true;
  }

  constructor(context: FlowEngineContext) {
    super(context);
    context.defineProperty('limit', {
      get: () => this.getPageSize(),
      cache: false,
    });
    context.defineProperty('offset', {
      get: () => {
        const page = this.getPage();
        const pageSize = this.getPageSize();
        return (page - 1) * pageSize;
      },
      cache: false,
    });
  }

  protected buildURL(action?: string): string {
    return `flowSql:${action || this.refreshActionName}`;
  }

  setPage(page: number) {
    this.addRequestParameter('page', page);
    return this.setMeta({ page });
  }

  getPage(): number {
    return this.getMeta('page') || 1;
  }

  setPageSize(pageSize: number) {
    this.addRequestParameter('pageSize', pageSize);
    return this.setMeta({ pageSize });
  }

  setDebug(enabled: boolean) {
    this._debugEnabled = enabled;
    return this;
  }

  getPageSize(): number {
    return this.getMeta('pageSize') || 20;
  }

  async next(): Promise<void> {
    this.setPage(this.getPage() + 1);
    await this.refresh();
  }

  async previous(): Promise<void> {
    if (this.getPage() > 1) {
      this.setPage(this.getPage() - 1);
      await this.refresh();
    }
  }

  async goto(page: number): Promise<void> {
    if (page > 0) {
      this.request.params.page = page;
      await this.refresh();
    }
  }

  setDataSourceKey(dataSourceKey: string): this {
    this.request.data.dataSourceKey = dataSourceKey;
    return this;
  }

  setSQLType(type: 'selectRows' | 'selectRow' | 'selectVar') {
    this.request.data.type = type;
    return this;
  }

  setSQL(sql: string) {
    this._sql = sql;
    return this;
  }

  setFilterByTk(filterByTk: any) {
    this.request.data.uid = filterByTk;
    return this;
  }

  setFilter(filter: Record<string, any>) {
    this.request.data.filter = filter;
    return this;
  }

  setBind(bind: Record<string, any> | Array<any>) {
    this.request.data.bind = bind;
    return this;
  }

  setLiquidContext(liquidContext: Record<string, any>) {
    this.request.data.liquidContext = liquidContext;
    return this;
  }

  async run() {
    return this._debugEnabled ? await this.runBySQL() : await this.runById();
  }

  async runBySQL() {
    const sql = this._sql;
    const { sql: transformedSQL, bind, liquidContext } = await transformSQL(sql);
    const resolved = await this.context.resolveJsonTemplate({ bind, liquidContext });
    const options = _.cloneDeep({
      method: 'post',
      ...this.getRefreshRequestOptions(),
    });
    options.data.sql = await parseLiquidContext(transformedSQL, resolved.liquidContext);
    options.data.bind = resolved.bind;
    return await this.runAction<TData, any>('run', options);
  }

  async runById() {
    // The same resource can switch queries while the metadata request is pending.
    const options = _.cloneDeep(this.getRefreshRequestOptions());
    const { uid } = options.data;
    const preview = this.refreshPreview ?? this.context.sqlPreviewScope ?? activeSqlPreview(this.context.model);
    this.refreshPreview = undefined;
    const request = savedSqlRequest(this.context, uid, preview, this._debugEnabled);
    const { data } = await this.runAction<Record<string, unknown>, unknown>('getBind', {
      method: 'get',
      params: request.params,
    });
    const { bind, liquidContext } = await this.context.resolveJsonTemplate(data);
    const sqlContext = request.execution(data?.needsBinding);
    this.setBind(bind);
    this.setLiquidContext(liquidContext);
    return await this.runAction<TData, Record<string, unknown>>('runById', {
      method: 'post',
      ...options,
      data: { ...options.data, bind, liquidContext, sqlContext },
    });
  }

  /**
   * 在同一个事件循环内多次调用 refresh 方法时，只有最后一次调用会生效。避免触发多次相同的接口请求。
   * @returns
   */
  async refresh(): Promise<void> {
    // 清除之前的定时器，确保只有最后一次调用生效
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }

    // The caller's preview can end before the timer runs. Keep the marker on this refresh only.
    const preview =
      this.context.sqlPreviewScope ??
      activeSqlPreview(this.context.model) ??
      (configuring(this.context) ? this.context : undefined);

    // 设置新的定时器，在下一个事件循环执行
    return new Promise<void>((resolve, reject) => {
      this.refreshWaiters.push({ resolve, reject });
      this.refreshTimer = setTimeout(async () => {
        const waiters = this.refreshWaiters;
        this.refreshWaiters = [];
        this.refreshTimer = null;
        try {
          this.clearError();
          this.loading = true;
          this.emit('loading');
          this.refreshPreview = this._debugEnabled ? undefined : preview;
          const { data, meta } = await this.run();
          this.setData(data).setMeta(meta);
          this.loading = false;
          this.emit('refresh');
          waiters.forEach((w) => w.resolve());
        } catch (error) {
          this.setError(error);
          const err = error instanceof Error ? error : new Error(String(error));
          waiters.forEach((w) => w.reject(err));
        } finally {
          this.loading = false;
        }
      });
    });
  }
}
