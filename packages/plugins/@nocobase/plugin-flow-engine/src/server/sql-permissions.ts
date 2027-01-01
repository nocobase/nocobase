/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { Model, Transactionable } from '@nocobase/database';
import type { ResourcerContext } from '@nocobase/resourcer';
import type { Application } from '@nocobase/server';
import { ChartSqlAccess } from './chart-sql-access';

// The existing UI designer permission already allows running arbitrary SQL text.
export async function canRunSavedSql(ctx: ResourcerContext, uid: string) {
  if (ctx.can({ resource: 'flowSql', action: 'run' })) return true;
  const roles: string[] = ctx.state.currentRoles ?? [];
  return (
    roles.length > 0 &&
    !!(await ctx.app.db.getRepository('flowSqlRoles').count({
      filter: { sqlUid: uid, roleName: { $in: roles } },
    }))
  );
}

export function registerSqlPermissions(app: Application) {
  const { db } = app;
  const charts = new ChartSqlAccess(app);
  const grants = () => db.getRepository('flowSqlRoles');

  async function checkRole(ctx: Context, roleName: unknown) {
    if (typeof roleName !== 'string' || !roleName || roleName === 'root') ctx.throw(400);
    if (!(await db.getRepository('roles').count({ filter: { name: roleName } }))) ctx.throw(404);
  }

  app.resourceManager.define({
    name: 'flowSqlPermissions',
    actions: {
      async list(ctx: Context, next: Next) {
        const { roleName, search, page: rawPage, pageSize: rawSize } = ctx.action.params;
        await checkRole(ctx, roleName);
        const page = Math.max(1, Math.trunc(Number(rawPage)) || 1);
        const pageSize = Math.min(100, Math.max(1, Math.trunc(Number(rawSize)) || 20));
        // Page before loading permissions. Never send SQL text to a role administrator.
        const [rows, count] = await db.getRepository('flowSql').findAndCount({
          filter: search ? { uid: { $includes: String(search) } } : {},
          fields: ['uid', 'dataSourceKey'],
          sort: ['uid'],
          limit: pageSize,
          offset: (page - 1) * pageSize,
        });
        const uids = rows.map((row) => row.get('uid') as string);
        const routes = await charts.findChartRoutes(uids);
        const existing = await grants().find({ filter: { roleName, sqlUid: { $in: uids } } });
        const allowed = new Set(existing.map((record) => record.get('sqlUid')));
        ctx.body = {
          count,
          page,
          pageSize,
          rows: rows.map((row) => {
            const uid = row.get('uid') as string;
            const byMenu = !!routes.get(uid)?.length;
            return { uid, dataSourceKey: row.get('dataSourceKey'), byMenu, allowed: !byMenu && allowed.has(uid) };
          }),
        };
        await next();
      },
      async authorize(ctx: Context, next: Next) {
        const { roleName, uids, allowed } = ctx.action.params.values ?? {};
        await checkRole(ctx, roleName);
        if (
          !Array.isArray(uids) ||
          !uids.length ||
          uids.length > 100 ||
          !uids.every((uid) => typeof uid === 'string' && uid) ||
          typeof allowed !== 'boolean'
        )
          ctx.throw(400);
        const unique = [...new Set<string>(uids)];
        if (allowed) {
          const count = await db.getRepository('flowSql').count({ filter: { uid: { $in: unique } } });
          if (count !== unique.length) ctx.throw(404);
          const routes = await charts.findChartRoutes(unique);
          if (unique.some((uid) => routes.get(uid)?.length)) ctx.throw(400);
          await db.getModel('flowSqlRoles').bulkCreate(
            unique.map((sqlUid) => ({ sqlUid, roleName })),
            { ignoreDuplicates: true },
          );
        } else {
          await grants().destroy({ filter: { roleName, sqlUid: { $in: unique } } });
        }
        ctx.body = 'ok';
        await next();
      },
    },
  });
  app.auditManager.registerAction('flowSqlPermissions:authorize');
  db.on('flowSql.afterDestroy', (row: Model, { transaction }: Transactionable) =>
    grants().destroy({ filter: { sqlUid: row.get('uid') }, transaction }),
  );
  db.on('roles.afterDestroy', (role: Model, { transaction }: Transactionable) =>
    grants().destroy({ filter: { roleName: role.get('name') }, transaction }),
  );
}
