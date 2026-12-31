/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Database, Model, Transactionable } from '@nocobase/database';
import type { ResourcerActionContext as Context } from '@nocobase/resourcer';
import FlowModelRepository from '../repository';
import { isSqlScriptOwner } from './script-owner';
import { authorizeSql, fail, isSqlDesigner, isUid, type SavedSql } from './access';

export function registerSqlBindingCleanup(db: Database) {
  const bindings = () => db.getModel('flowSqlBindings');
  // Removing a subtree uses raw SQL and does not emit a per-model destroy event.
  db.on('flowModels.beforeRemoveTree', async ({ uids }: { uids: string[] }, { transaction }: Transactionable) => {
    if (uids.length) await bindings().destroy({ where: { modelUid: uids }, transaction });
  });
  db.on('flowModels.afterDestroy', async (model: Model, { transaction }: Transactionable) => {
    await bindings().destroy({ where: { modelUid: model.get('uid') }, transaction });
  });
  db.on('flowSql.afterDestroy', async (model: Model, { transaction }: Transactionable) => {
    await bindings().destroy({ where: { sqlUid: model.get('uid') }, transaction });
  });
}

export async function saveSqlWithOwner(ctx: Context) {
  const db: Database = ctx.app.db;
  const { uid, modelUid, sql, dataSourceKey } = ctx.action.params.values || {};
  const statements = db.getRepository('flowSql');
  const template = { filterKeys: ['uid'], values: { uid, sql, dataSourceKey } };
  // Standalone templates, charts and legacy clients have no JS owner in their save request.
  if (modelUid === undefined) {
    await statements.updateOrCreate(template);
    return;
  }
  if (!isSqlDesigner(ctx, 'save')) ctx.throw(403);
  if (!isUid(uid) || !isUid(modelUid)) fail(ctx, 400);
  if (typeof sql !== 'string' || !sql.trim()) fail(ctx, 400);
  await db.sequelize.transaction(async (transaction) => {
    const owner = await db.getModel('flowModels').findByPk(modelUid, { transaction, lock: true });
    const block = owner && FlowModelRepository.optionsToJson(owner.get('options') || {});
    if (!block || !isSqlScriptOwner(block)) fail(ctx, 404);
    await statements.updateOrCreate({ ...template, transaction });
    if (modelUid !== uid) {
      await db.getModel('flowSqlBindings').findOrCreate({ where: { modelUid, sqlUid: uid }, transaction });
    }
  });
}

// The query can run against another data source. Only lock the local rows after it succeeds,
// then verify the saved revision, query and menu path again before recording this pair.
export async function rememberExecutedSql(ctx: Context, executed: SavedSql, sqlContext: unknown) {
  const modelUid = executed.missingOwner;
  if (!modelUid) return;
  const db: Database = ctx.app.db;
  await db.sequelize.transaction(async (transaction) => {
    const lock = { attributes: ['uid'], transaction, lock: true };
    const owner = await db.getModel('flowModels').findByPk(modelUid, lock);
    if (!owner) fail(ctx, 404);
    const statement = await db.getModel('flowSql').findOne({ ...lock, where: { uid: executed.uid } });
    if (!statement) fail(ctx, 404);
    const current = await authorizeSql(ctx, executed.uid, sqlContext, { transaction });
    if (current.sql !== executed.sql || current.dataSourceKey !== executed.dataSourceKey) fail(ctx, 404);
    if (current.missingOwner === modelUid) {
      await db.getModel('flowSqlBindings').findOrCreate({ where: { modelUid, sqlUid: executed.uid }, transaction });
    }
  });
}
