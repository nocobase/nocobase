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
import { authorizeSql, canRecoverSqlBinding, fail, isSqlDesigner, isUid } from './access';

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

export async function writeSqlBinding(ctx: Context, action: 'save' | 'bind' | 'unbind') {
  const db: Database = ctx.app.db;
  const { uid, modelUid, sql, dataSourceKey, automatic, sqlContext } = ctx.action.params.values || {};
  const autoBind = action === 'bind' && automatic !== undefined;
  const statements = db.getRepository('flowSql');
  const template = { filterKeys: ['uid'], values: { uid, sql, dataSourceKey } };
  // Standalone templates, charts and legacy clients have no JS owner in their save request.
  if (action === 'save' && modelUid === undefined) {
    await statements.updateOrCreate(template);
    return;
  }
  if (!isSqlDesigner(ctx, 'save')) ctx.throw(403);
  if (!isUid(uid) || !isUid(modelUid)) fail(ctx, 400);
  if (action === 'save' && (typeof sql !== 'string' || !sql.trim())) fail(ctx, 400);
  // The implicit same-UID link is always present and cannot be revoked by removing a custom link.
  if (action !== 'save' && modelUid === uid) fail(ctx, 400);
  if (autoBind) {
    if (!canRecoverSqlBinding(ctx)) ctx.throw(403);
    if (automatic?.flowSettingsEnabled !== true || automatic.preview !== false || sqlContext?.modelUid !== modelUid)
      fail(ctx, 400);
  }
  await db.sequelize.transaction(async (transaction) => {
    const pair = { modelUid, sqlUid: uid };
    const bindings = db.getModel('flowSqlBindings');
    const owner = await db.getModel('flowModels').findByPk(modelUid, { transaction, lock: true });
    const block = owner && FlowModelRepository.optionsToJson(owner.get('options') || {});
    if (!block || (action !== 'unbind' && !isSqlScriptOwner(block, autoBind ? automatic : undefined))) fail(ctx, 404);
    if (action === 'unbind') {
      await bindings.destroy({ where: pair, transaction });
      return;
    }
    if (action === 'save') {
      await statements.updateOrCreate({ ...template, transaction });
      if (modelUid === uid) return;
    } else {
      // Designers can link a previously saved template without knowing or changing its SQL.
      const existing = await db
        .getModel('flowSql')
        .findOne({ where: { uid }, attributes: ['uid'], transaction, lock: true });
      if (existing?.get('uid') !== uid) fail(ctx, 404);
      if (autoBind) {
        // Serialize competing first uses on the SQL row, then recheck ownership after the metadata probe.
        if (await db.getModel('flowModels').findByPk(uid, { attributes: ['uid'], transaction })) fail(ctx, 404);
        const assigned = await bindings.findOne({ where: { sqlUid: uid }, transaction, lock: true });
        if (assigned) {
          if (assigned.get('modelUid') !== modelUid) fail(ctx, 404);
          return;
        }
      }
    }
    const [, created] = await bindings.findOrCreate({ where: pair, transaction });
    // Check the newly inserted pair through the normal page authorization path before it can become visible.
    if (autoBind && created) await authorizeSql(ctx, uid, sqlContext, { transaction });
  });
}
