/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { Model } from '@nocobase/database';
import type { Application } from '@nocobase/server';
import { FlowModelRepository } from '@nocobase/plugin-flow-engine/server';
import { NAMESPACE, SQL_TITLE_MAX_LENGTH, type Option, type SavedSql, type SqlValues } from '../common/types';

export function createActions(app: Application) {
  const { db } = app;
  const fail = (ctx: Context, key: string, status = 400): never =>
    ctx.throw(status, ctx.t(key, { ns: [NAMESPACE, 'client'] }));
  const canEdit = (ctx: Context) => !!ctx.can({ resource: 'flowSql', action: 'save' });

  // A chart owns the query with its model UID. This only determines which editor can change the SQL.
  async function chartUids(uids: string[]) {
    const models = await db.getModel('flowModels').findAll({ attributes: ['uid', 'options'], where: { uid: uids } });
    const charts = new Set<string>();
    for (const model of models) {
      const options = FlowModelRepository.optionsToJson(model.get('options') || {});
      if ((options.use ?? options.schema?.use) === 'ChartBlockModel') charts.add(model.get('uid'));
    }
    return charts;
  }

  async function describe(records: Model[]): Promise<SavedSql[]> {
    if (!records.length) return [];
    const uids = records.map((row) => row.get('uid') as string);
    const charts = await chartUids(uids);
    const permissions = await db
      .getRepository('flowSqlRoles')
      .find({ filter: { sqlUid: { $in: uids } }, sort: ['roleName'] });
    const roles = new Map<string, string[]>();
    for (const grant of permissions) {
      const uid = grant.get('sqlUid');
      if (!roles.has(uid)) roles.set(uid, []);
      roles.get(uid).push(grant.get('roleName'));
    }
    return records.map((record) => {
      const uid: string = record.get('uid');
      return {
        uid,
        title: record.get('title') ?? null,
        dataSourceKey: record.get('dataSourceKey') ?? null,
        sql: record.get('sql'),
        updatedAt: record.get('updatedAt'),
        isChart: charts.has(uid),
        roles: roles.get(uid) ?? [],
      };
    });
  }

  function readValues(ctx: Context, isNew: boolean) {
    if (!canEdit(ctx)) ctx.throw(403);
    const input = ctx.action.params.values ?? {};
    const { uid, title, sql, dataSourceKey, previous }: SqlValues = input;
    if (
      input.roles !== undefined ||
      [title, sql, dataSourceKey].some((item) => item !== undefined && typeof item !== 'string')
    )
      fail(ctx, 'The values are not valid');
    if (isNew ? !sql?.trim() : sql !== undefined && !sql.trim()) fail(ctx, 'SQL is required');
    if (title && Array.from(title.trim()).length > SQL_TITLE_MAX_LENGTH) fail(ctx, 'The title is too long');
    if (dataSourceKey !== undefined && !app.dataSourceManager.dataSources.has(dataSourceKey))
      fail(ctx, 'The data source does not exist');
    if (isNew && uid !== undefined && (typeof uid !== 'string' || !/^[\w-]{1,100}$/.test(uid)))
      fail(ctx, 'A UID consists of letters, digits, "_" and "-"');
    return {
      uid,
      previous,
      values: {
        ...(title !== undefined ? { title: title.trim() || null } : {}),
        ...(sql !== undefined ? { sql } : {}),
        ...(dataSourceKey !== undefined ? { dataSourceKey } : {}),
      },
    };
  }

  return {
    async list(ctx: Context, next: Next) {
      const { search } = ctx.action.params;
      const page = Math.max(1, Math.trunc(Number(ctx.action.params.page)) || 1);
      const pageSize = Math.min(100, Math.max(1, Math.trunc(Number(ctx.action.params.pageSize)) || 20));
      const match = { $includes: String(search) };
      const [records, count] = await db.getRepository('flowSql').findAndCount({
        filter: search ? { $or: [{ uid: match }, { title: match }, { sql: match }] } : {},
        limit: pageSize,
        offset: (page - 1) * pageSize,
        sort: ['-updatedAt', 'uid'],
      });
      ctx.body = { rows: await describe(records), count, page, pageSize };
      await next();
    },

    async options(ctx: Context, next: Next) {
      const roles = await db.getRepository('roles').find({ filter: { name: { $ne: 'root' } }, sort: ['createdAt'] });
      const dataSources: Option[] = [];
      const names = new Map<string, string>(
        (await db.getRepository('dataSources').find({ fields: ['key', 'displayName'] })).map((item) => [
          item.get('key'),
          item.get('displayName'),
        ]),
      );
      for (const [key, dataSource] of app.dataSourceManager.dataSources) {
        const { db: database } = dataSource.collectionManager as { db?: { runSQL?: unknown } };
        if (typeof database?.runSQL === 'function') {
          dataSources.push({ value: key, label: names.get(key) || key });
        }
      }
      ctx.body = {
        canEdit: canEdit(ctx),
        canRun: !!ctx.can({ resource: 'flowSql', action: 'run' }),
        roles: roles.map((role) => ({ value: role.get('name'), label: role.get('title') || role.get('name') })),
        dataSources,
      };
      await next();
    },

    async create(ctx: Context, next: Next) {
      const { uid, values } = readValues(ctx, true);
      if (uid && ((await chartUids([uid])).has(uid) || (await db.getRepository('flowSql').count({ filter: { uid } }))))
        fail(ctx, 'This UID is already in use');
      const record = await db.getRepository('flowSql').create({ values: uid ? { uid, ...values } : values });
      ctx.body = { uid: record.get('uid') };
      await next();
    },

    async update(ctx: Context, next: Next) {
      const { values, previous } = readValues(ctx, false);
      const uid = ctx.action.params.filterByTk;
      if (typeof uid !== 'string') ctx.throw(400);
      const editingSql = values.sql !== undefined || values.dataSourceKey !== undefined;
      if (editingSql && (await chartUids([uid])).has(uid))
        fail(ctx, 'The SQL of a chart is edited in the settings of the chart');
      await db.sequelize.transaction(async (transaction) => {
        const row = await db
          .getModel('flowSql')
          .findOne({ where: { uid }, lock: transaction.LOCK.UPDATE, transaction });
        if (!row) fail(ctx, 'This SQL no longer exists', 404);
        if (
          editingSql &&
          (!previous ||
            previous.sql !== row.get('sql') ||
            previous.dataSourceKey !== (row.get('dataSourceKey') ?? null))
        ) {
          fail(ctx, 'The SQL has changed. Refresh and try again.', 409);
        }
        await row.update(values, { transaction });
      });
      ctx.body = 'ok';
      await next();
    },

    async destroy(ctx: Context, next: Next) {
      if (!canEdit(ctx)) ctx.throw(403);
      const uids = [ctx.action.params.filterByTk ?? []].flat();
      if (!uids.length || !uids.every((uid) => typeof uid === 'string' && uid)) ctx.throw(400);
      if ((await chartUids(uids)).size) fail(ctx, 'The SQL of a chart is deleted together with the chart');
      await db.getRepository('flowSql').destroy({ filter: { uid: { $in: uids } } });
      ctx.body = 'ok';
      await next();
    },
  };
}
