/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Database } from '@nocobase/database';
import type { ResourcerActionContext as Context } from '@nocobase/resourcer';
import { parseLiquidContext, transformSQL, transformFilter } from '@nocobase/utils';
import { cloneDeepWith, get } from 'lodash';
import { authorizeSql, fail, type Popup } from './access';
import { filterSavedSql } from './filter';

type Values = {
  uid?: unknown;
  sqlContext?: unknown;
  type?: 'selectRows' | 'selectRow' | 'selectVar';
  filter?: unknown;
};
type RecordValues = Record<string, unknown>;
type PopupValues = { key?: unknown; record?: RecordValues; sourceRecord?: RecordValues; parent?: PopupValues };

async function readRecord(ctx: Context, popup: Popup, source: boolean, fields: string[], parent: PopupValues) {
  const { resource, view } = popup;
  const association = resource.associationName;
  const collectionName = source ? association?.split('.')[0] : resource.collectionName;
  const tk = source ? view.sourceId : view.filterByTk;
  const ds = ctx.app.dataSourceManager.get(resource.dataSourceKey || 'main');
  const db: Database = ds?.collectionManager?.db;
  const collection = collectionName && db?.getCollection(collectionName);
  if (!collection || tk == null || typeof collection.filterTargetKey !== 'string') fail(ctx, 404);
  const key = collection.filterTargetKey;
  const requested = Array.from(new Set([key, ...fields]));
  if (requested.some((name) => !collection.model.rawAttributes[name])) fail(ctx, 404);
  const roles = ctx.state.currentRoles;
  if (!ds.acl?.can({ roles, resource: collectionName, action: 'view' })) fail(ctx, 404);
  const recordCtx = db === ctx.db ? ctx : Object.assign(Object.create(ctx), { database: db });
  const permission = await ds.acl.resolveActionParams(recordCtx, {
    resourceName: collectionName,
    actionName: 'view',
    params: { fields: requested },
  });
  const { fields: allowed, except, filter } = permission.mergedParams;
  if (source) {
    const field = association.split('.')[1];
    const { fields, appends, except } = permission.parsedParams || {};
    if (((fields || appends) && !fields?.includes(field) && !appends?.includes(field)) || except?.includes(field)) {
      fail(ctx, 404);
    }
  }
  const filters = filter ? [filter] : [];
  if (!source && ['EditActionModel', 'EditFormModel'].includes(popup.use)) {
    if (!ds.acl.can({ roles, resource: collectionName, action: 'update' })) fail(ctx, 404);
    const update = await ds.acl.resolveActionParams(recordCtx, { resourceName: collectionName, actionName: 'update' });
    if (update.mergedParams.filter) filters.push(update.mergedParams.filter);
  }
  if (source || !association) {
    for (const scope of popup.scopes) {
      const resolved = cloneDeepWith(scope, (value) => {
        if (typeof value !== 'string' || !value.includes('{{')) return;
        return requireValue(ctx, value, parent);
      });
      filters.push(transformFilter(resolved));
    }
  }
  if (requested.some((name) => (allowed && !allowed.includes(name)) || except?.includes(name))) fail(ctx, 404);
  let repo: Pick<typeof collection.repository, 'findOne'> = collection.repository;
  if (association && !source) {
    if (
      view.sourceId == null ||
      !db.getCollection(association.split('.')[0])?.model.associations[association.split('.')[1]]
    ) {
      fail(ctx, 404);
    }
    const relation = db.getRepository(association, view.sourceId);
    if (relation.targetCollection?.name !== collectionName) fail(ctx, 404);
    repo = relation;
  }
  const record = await repo.findOne({
    filterByTk: tk,
    filter: filters.length ? { $and: filters } : undefined,
    fields: requested,
  });
  if (!record) fail(ctx, 404);
  const values = record.toJSON();
  if (String(values[key]) !== String(tk) || requested.some((name) => !Object.hasOwn(values, name))) fail(ctx, 404);
  return { values, key: values[key] };
}

async function resolvePopups(ctx: Context, popups: Popup[], paths: string[]) {
  let parent: PopupValues;
  for (let index = popups.length - 1; index >= 0; index--) {
    const popup = popups[index];
    const { view, resource } = popup;
    const current: PopupValues = { parent };
    const prefix = 'ctx.popup.' + 'parent.'.repeat(index);
    const fields = (slot: string) =>
      paths.filter((path) => path.startsWith(slot + '.')).map((path) => path.slice(slot.length + 1));
    const recordFields = fields(prefix + 'record');
    if (!index) recordFields.push(...fields('ctx.record'), ...fields('ctx.view.record'));
    if (['AddNewActionModel', 'AddChildActionModel'].includes(popup.use)) {
      const ds = ctx.app.dataSourceManager.get(resource.dataSourceKey || 'main');
      if (
        !resource.collectionName ||
        !ds?.acl?.can({
          roles: ctx.state.currentRoles,
          resource: resource.collectionName,
          action: 'create',
        })
      )
        fail(ctx, 404);
    }
    if (resource.associationName) {
      if (parent?.key != null && String(view.sourceId) !== String(parent.key)) fail(ctx, 404);
      current.sourceRecord = (await readRecord(ctx, popup, true, fields(prefix + 'sourceRecord'), parent)).values;
    }
    let fixed = resource.filterByTk;
    if (
      typeof fixed === 'string' &&
      fixed.includes('{{') &&
      !/^{{\s*ctx\.(record\.\w+|view\.inputArgs\.filterByTk)\s*}}$/.test(fixed)
    ) {
      fixed = requireValue(ctx, fixed, parent);
    }
    if (typeof fixed === 'number' || (typeof fixed === 'string' && fixed && !fixed.includes('{{'))) {
      if (view.filterByTk != null && String(view.filterByTk) !== String(fixed)) fail(ctx, 404);
      view.filterByTk = fixed;
    }
    if (
      view.filterByTk != null ||
      fixed ||
      resource.popupTemplateHasFilterByTk ||
      recordFields.length ||
      ['EditActionModel', 'ViewActionModel'].includes(popup.use)
    ) {
      const { key, values } = await readRecord(ctx, popup, false, recordFields, parent);
      current.key = key;
      current.record = values;
    }
    parent = current;
  }
  return parent;
}

const placeholder = /^{{\s*([^{}]+?)\s*}}$/;
const userFields = ['id', 'username', 'nickname', 'email', 'phone', 'name'];

function resolveValue(ctx: Context, path: string, popup: PopupValues) {
  if (path === '$id') return popup?.key;
  if (path === 'ctx.limit' || path === 'ctx.offset') {
    const { page = 1, pageSize = 20 } = ctx.action.params;
    if (
      ![page, pageSize].every((v) => /^\d+$/.test(String(v)) && Number.isSafeInteger(Number(v)) && Number(v) > 0) ||
      Number(pageSize) > 1000 ||
      !Number.isSafeInteger(Number(page) * Number(pageSize))
    )
      fail(ctx, 400);
    return path === 'ctx.limit' ? Number(pageSize) : (Number(page) - 1) * Number(pageSize);
  }
  if (path === 'ctx.roleName') return ctx.state.currentRole;
  if (path.startsWith('ctx.user.')) {
    const field = path.slice('ctx.user.'.length);
    if (userFields.includes(field)) return ctx.state.currentUser?.[field] ?? ctx.auth?.user?.[field];
  }
  if (/^ctx\.(view\.)?record\.\w+$/.test(path)) return popup?.record?.[path.split('.').at(-1)];
  if (/^ctx\.popup\.(parent\.)*(record|sourceRecord)\.\w+$/.test(path))
    return get(popup, path.slice('ctx.popup.'.length));
}

function requireValue(ctx: Context, expression: string, popup: PopupValues) {
  const path = placeholder.exec(expression)?.[1];
  if (!path) fail(ctx, 422);
  const resolved = resolveValue(ctx, path, popup);
  if (resolved === undefined || (resolved !== null && !['string', 'number', 'boolean'].includes(typeof resolved))) {
    fail(ctx, 422);
  }
  return resolved;
}

async function execute(ctx: Context, values: Values, metadata: boolean) {
  const { saved, direct, popups, needsBinding } = await authorizeSql(ctx, values?.uid, values?.sqlContext, {
    metadata,
  });
  const db: Database = ctx.app.dataSourceManager.get(saved.dataSourceKey)?.collectionManager?.db;
  if (typeof db?.runSQL !== 'function') fail(ctx, 422);
  const type = values.type ?? 'selectRows';
  if (!metadata && !['selectVar', 'selectRow', 'selectRows'].includes(type)) fail(ctx, 400);
  const template = await transformSQL(saved.sql).catch(() => fail(ctx, 422));
  const paths = new Set<string>();
  const bindings = { bind: template.bind, liquidContext: template.liquidContext };
  cloneDeepWith(bindings, (value) => {
    if (typeof value !== 'string') return;
    const path = placeholder.exec(value)?.[1];
    if (!path) fail(ctx, 422);
    paths.add(path);
  });
  const popup = await resolvePopups(ctx, popups, [...paths]);
  if (metadata) return direct ? bindings : { bind: {}, liquidContext: {}, ...(needsBinding && { needsBinding: true }) };
  const { bind, liquidContext } = cloneDeepWith(bindings, (value) => {
    if (typeof value === 'string') return requireValue(ctx, value, popup);
  });
  const sql = await parseLiquidContext(template.sql, liquidContext).catch(() => fail(ctx, 422));
  if (!sql.trim()) fail(ctx, 422);
  // Match Sequelize's bind tokens, including its $$ escape. Verify the inner query before
  // adding filter parameters so a filter cannot supply a missing template value.
  for (const [, key] of sql.matchAll(/\B\$(\$|\w+)/g)) {
    if (key !== '$' && !Object.hasOwn(bind, key)) fail(ctx, 422);
  }
  return db.runSQL(filterSavedSql(ctx, db, sql, bind, values.filter), { type, bind });
}

export async function handleSavedSql(ctx: Context, action: 'getBind' | 'runById') {
  const metadata = action === 'getBind';
  const values = metadata ? ctx.action.params : ctx.action.params.values;
  try {
    return await execute(ctx, values, metadata);
  } catch (error) {
    // A bad column, invalid record key or stale template should not return driver diagnostics to the client.
    if (error?.name === 'SequelizeDatabaseError' || error?.name === 'SequelizeValidationError') {
      fail(ctx, values?.filter ? 400 : 422);
    }
    throw error;
  }
}
