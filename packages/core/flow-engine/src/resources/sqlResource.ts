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
  // ReferenceBlockModel sets the runtime parent of the rendered target, including in scoped engines.
  for (let parent = model.parent; parent && !visited.has(parent.uid); parent = parent.parent) {
    visited.add(parent.uid);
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
  return { modelUid: scriptModelUid(ctx), layout: ctx.layout?.uid, views, references };
}

// A draft can explicitly save a standalone SQL, but must not publish a link to its model.
// Only remember which UIDs this invocation saved, never a copy of the SQL or its data source.
const previewSaves = new WeakMap<object, Set<string>>();
function previewScope(ctx: FlowContext) {
  return ctx.sqlPreviewScope ?? (ctx.inputArgs?.preview != null ? ctx.inputArgs : undefined);
}

function currentScript(ctx: FlowContext) {
  // The fallback covers resources created directly on a JS model before RunJS starts.
  return (
    ctx.runjsSource ??
    ctx.model?.getStepParams?.('jsSettings', 'runJs') ??
    ctx.model?.getStepParams?.('clickSettings', 'runJs')
  );
}

function hasRecoveryRole(ctx: FlowContext) {
  const role = ctx.role;
  const roles = Array.isArray(role) ? role : [role];
  return roles.includes('root') || roles.includes('admin');
}

function recoveryScript(ctx: FlowContext, uid: string) {
  if (!ctx.model?.uid || scriptModelUid(ctx) === uid || previewScope(ctx) || !hasRecoveryRole(ctx)) return;
  const script = currentScript(ctx);
  if (typeof script?.code === 'string' && script.code.trim())
    return { code: script.code, version: script.version ?? 'v1' };
}

type SavedSqlMetadata = {
  bind?: Record<string, unknown>;
  liquidContext?: Record<string, unknown>;
  needsBinding?: boolean;
};
// Concurrent renders can share the pending check. Each invocation resolves its own
// variables and executes independently, even when several rows use the same saved script.
const pendingRecoveries = new WeakMap<object, Map<string, Promise<SavedSqlMetadata>>>();

async function prepareSavedSql(
  ctx: FlowContext,
  uid: string,
  getBind: (params: { uid: string; sqlContext?: string }) => Promise<SavedSqlMetadata>,
) {
  const sqlContext = previewSaves.get(previewScope(ctx))?.has(uid) ? undefined : savedSqlContext(ctx);
  const script = recoveryScript(ctx, uid);
  if (!script) {
    const metadata = await getBind({ uid, sqlContext: JSON.stringify(sqlContext) });
    return { sqlContext, metadata };
  }

  const scope = ctx.engine ?? ctx.model;
  if (!pendingRecoveries.has(scope)) pendingRecoveries.set(scope, new Map());
  const pending = pendingRecoveries.get(scope);
  const key = JSON.stringify([uid, sqlContext, ctx.user?.id, ctx.role, script]);
  if (!pending.has(key)) {
    const params = { uid, sqlContext: JSON.stringify({ ...sqlContext, checkLegacyBinding: true }) };
    pending.set(
      key,
      getBind(params).finally(() => pending.delete(key)),
    );
  }
  const metadata = await pending.get(key);
  if (metadata?.needsBinding !== true) return { sqlContext, metadata };
  const current = recoveryScript(ctx, uid);
  if (current?.code !== script.code || current.version !== script.version) return { sqlContext, metadata };
  // Only the execution request carries the saved revision. Reading metadata must never create an association.
  const recovery = { preview: false, ...script };
  return { sqlContext: { ...sqlContext, recovery }, metadata };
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
        ...(!scope && model?.uid && (model.use === 'JSBlockModel' || currentScript(this.ctx))
          ? { modelUid: scriptModelUid(this.ctx) }
          : {}),
      },
    });
    if (scope) {
      if (!previewSaves.has(scope)) previewSaves.set(scope, new Set());
      previewSaves.get(scope).add(uid);
    }
  }

  async runById(uid: string, options?: SQLRunOptions) {
    const { sqlContext, metadata } = await prepareSavedSql(this.ctx, uid, async (params) => {
      const { data } = await this.ctx.api.request({ method: 'GET', url: 'flowSql:getBind', params });
      return data?.data;
    });
    const { bind, liquidContext } = await this.ctx.resolveJsonTemplate(metadata || {});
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
  private readonly scriptOwners = new WeakMap<this, FlowContext>();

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

  /** @internal An administrator can also recover a query from an event during ordinary browsing. */
  static needsScriptOwner(ctx: FlowContext) {
    return ctx.flowSettingsEnabled === true || hasRecoveryRole(ctx);
  }

  /** @internal Keep only the script identity for authorization. Template values belong to the flow runtime. */
  forScript(caller: FlowContext): this {
    const modelUid = caller.sqlScriptModelUid ?? caller.variableContractModelUid;
    const source = caller.runjsSource;
    if (!modelUid && (!source || !SQLResource.needsScriptOwner(caller))) return this;
    const owner = new FlowContext();
    owner.addDelegate(this.context);
    if (modelUid) owner.defineProperty('sqlScriptModelUid', { value: modelUid });
    if (source) owner.defineProperty('runjsSource', { value: source });
    // The model retains one resource, including its subscriptions, paging and refresh
    // queue. A callback that kept a reference from an earlier script must still present
    // that script's own revision, even after the model starts using a new one.
    const scoped = new Proxy(this, {});
    this.scriptOwners.set(scoped, owner);
    // A refresh initiated by the model itself uses the latest live owner.
    this.scriptOwners.set(this, owner);
    return scoped;
  }

  copyPreviewState(live: SQLResource<TData>) {
    this.request = _.cloneDeep(live.request);
    this._sql = live._sql;
    this._debugEnabled = live._debugEnabled;
    this.setData(_.cloneDeep(live.getData())).setMeta(_.cloneDeep(live.getMeta()));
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
    const { uid } = this.request.data;
    const { sqlContext, metadata } = await prepareSavedSql(
      this.scriptOwners.get(this) ?? this.context,
      uid,
      async (params) => {
        const result = await this.runAction<SavedSqlMetadata, unknown>('getBind', { method: 'get', params });
        return result.data;
      },
    );
    const { bind, liquidContext } = await this.context.resolveJsonTemplate(metadata);
    this.setBind(bind);
    this.setLiquidContext(liquidContext);
    const options = this.getRefreshRequestOptions();
    return await this.runAction<TData, Record<string, unknown>>('runById', {
      method: 'post',
      ...options,
      data: { ...options.data, uid, sqlContext },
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
