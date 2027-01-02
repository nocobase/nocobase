/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { type Database, Op, type Transaction } from '@nocobase/database';
import { FlowModelRepository } from '@nocobase/plugin-flow-engine/server';

// Only inspect stored configuration. Never execute scripts or try to resolve runtime variables.
const scriptMarkers = ['runById', 'SQLResource', 'flowSql:', 'ctx.sql'];
const uidFields = ['sqlUid', 'sqlId'];

function referencedUid(value: unknown, targets: Set<string>, key?: string): string | undefined {
  if (typeof value === 'string') {
    if (key && uidFields.includes(key)) return targets.has(value) ? value : undefined;
    if (!scriptMarkers.some((marker) => value.includes(marker))) return;
    // A literal can be passed directly or assigned to a local variable first. Match the entire quoted UID.
    for (const uid of targets) {
      if (value.includes("'" + uid + "'") || value.includes('"' + uid + '"') || value.includes('`' + uid + '`')) {
        return uid;
      }
    }
  } else if (value && typeof value === 'object') {
    for (const [name, child] of Object.entries(value)) {
      const uid = referencedUid(child, targets, name);
      if (uid) return uid;
    }
  }
}

export async function findSqlReference(db: Database, targets: Set<string>, transaction: Transaction) {
  const models = db.getModel('flowModels');
  const owners = await models.findAll({ attributes: ['uid'], where: { uid: [...targets] }, transaction });
  for (const owner of owners) {
    const uid = owner.get('uid') as string;
    if (targets.has(uid)) return { uid, modelUid: uid };
  }

  // Popup and template scripts are flow models too. Limit the scan to candidate models, once per deletion batch.
  const { sequelize } = db;
  const text = sequelize.cast(sequelize.col('options'), db.isMySQLCompatibleDialect() ? 'CHAR' : 'TEXT');
  const candidates = sequelize.where(text, {
    [Op.or]: [...scriptMarkers, ...uidFields].map((marker) => ({ [Op.like]: `%${marker}%` })),
  });
  const limit = 100;
  let after: string | undefined;
  for (;;) {
    const rows = await models.findAll({
      attributes: ['uid', 'options'],
      where: after ? { [Op.and]: [candidates, { uid: { [Op.gt]: after } }] } : candidates,
      order: [['uid', 'ASC']],
      limit,
      transaction,
    });
    for (const row of rows) {
      const uid = referencedUid(FlowModelRepository.optionsToJson(row.get('options') || {}), targets);
      if (uid) return { uid, modelUid: row.get('uid') as string };
    }
    if (rows.length < limit) return;
    after = rows[rows.length - 1].get('uid') as string;
  }
}
