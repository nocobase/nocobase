/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import { type Model, Op } from '@nocobase/database';
import type { Application } from '@nocobase/server';
import { FlowModelRepository } from '@nocobase/plugin-flow-engine/server';
import { findSqlReference } from './references';
import { NAMESPACE, SQL_TITLE_MAX_LENGTH, type Option, type SavedSql } from '../common/types';

export function createActions(app: Application) {
  const { db } = app;
  const fail = (ctx: Context, key: string, status = 400): never =>
    ctx.throw(status, ctx.t(key, { ns: [NAMESPACE, 'client'] }));
  const canEdit = (ctx: Context) => !!ctx.can({ resource: 'flowSql', action: 'save' });

  // Chart queries are owned by chart models with the same UID.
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
        roles: roles.map((role) => ({ value: role.get('name'), label: role.get('title') || role.get('name') })),
        dataSources,
      };
      await next();
    },

    async update(ctx: Context, next: Next) {
      if (!canEdit(ctx)) ctx.throw(403);
      const { filterByTk: uid, values } = ctx.action.params;
      if (typeof uid !== 'string' || !uid || typeof values?.title !== 'string' || Object.keys(values).length !== 1) {
        fail(ctx, 'Only the SQL name can be changed');
      }
      const title = values.title.trim();
      if (Array.from(title).length > SQL_TITLE_MAX_LENGTH) fail(ctx, 'The title is too long');
      const query = await db.getRepository('flowSql').findOne({ filterByTk: uid });
      if (!query) fail(ctx, 'This SQL no longer exists', 404);
      await query.update({ title: title || null });
      ctx.body = 'ok';
      await next();
    },

    async destroy(ctx: Context, next: Next) {
      if (!canEdit(ctx)) ctx.throw(403);
      const { filterByTk, values } = ctx.action.params;
      const uids = Array.isArray(filterByTk) ? filterByTk : [filterByTk];
      if (!uids.length || !uids.every((uid) => typeof uid === 'string' && uid)) ctx.throw(400);
      if (values?.confirmed !== true) fail(ctx, 'Confirm deletion after checking for dynamic references');
      await db.sequelize.transaction(async (transaction) => {
        const rows = await db.getModel('flowSql').findAll({
          attributes: ['uid'],
          where: { uid: { [Op.in]: uids } },
          order: [['uid', 'ASC']],
          lock: transaction.LOCK.UPDATE,
          transaction,
        });
        const targets = new Set(rows.map((row) => row.get('uid') as string));
        if (uids.some((uid) => !targets.has(uid))) fail(ctx, 'This SQL no longer exists', 404);

        const reference = await findSqlReference(db, targets, transaction);
        if (reference) {
          ctx.throw(
            409,
            ctx.t('Cannot delete SQL {{uid}}. It is referenced by model {{modelUid}}.', {
              ns: [NAMESPACE, 'client'],
              ...reference,
            }),
          );
        }
        await db.getRepository('flowSql').destroy({ filter: { uid: { $in: uids } }, transaction });
      });
      ctx.body = 'ok';
      await next();
    },
  };
}
