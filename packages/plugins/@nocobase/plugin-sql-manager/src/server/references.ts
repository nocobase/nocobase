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
const initSqlResource = /\bctx\s*\.\s*(?:initResource|useResource)\s*\(\s*(['"`])SQLResource\1\s*,?\s*\)/;
const resourceAlias = /\b(?:const|let|var)\s+([\w$]+)\s*=\s*ctx\s*\.\s*resource\b/g;
const localUid = /\b(?:const|let|var)\s+([\w$]+)\s*=\s*(['"`])([\w-]+)\2\s*(?=[,;]|$)/gm;
// Match the receiver and a single literal or identifier, allowing chained setters before setFilterByTk.
const setResourceUid =
  /(?:\bctx\s*\.\s*resource|(?<![\w$])([\w$]+))(?:\s*\.\s*set\w+\s*\([^()]*\))*?\s*\.\s*setFilterByTk\s*\(\s*([\w$'"`-]+)\s*,?\s*\)/g;

type ScriptParams = { code?: string };
type SavedStep = { use?: string; sort?: number; params?: ScriptParams; defaultParams?: ScriptParams };
type SavedFlows = {
  flowRegistry?: Record<string, { steps?: Record<string, SavedStep> }>;
  stepParams?: Record<string, Record<string, ScriptParams>>;
};

// Restrict setFilterByTk to flows that bind SQLResource to ctx. Other resources use it for record IDs.
function eventSqlUid(options: SavedFlows, targets: Set<string>) {
  for (const [key, flow] of Object.entries(options?.flowRegistry ?? {})) {
    const steps = Object.entries(flow?.steps ?? {}).sort(([, a], [, b]) => (a?.sort ?? 0) - (b?.sort ?? 0));
    let hasSqlResource = false;
    for (const [stepKey, step] of steps) {
      if (step?.use !== 'runjs') continue;
      const code = options.stepParams?.[key]?.[stepKey]?.code ?? step.params?.code ?? step.defaultParams?.code;
      if (typeof code !== 'string') continue;
      if (!hasSqlResource) {
        hasSqlResource = initSqlResource.test(code);
        continue;
      }
      if (!code.includes('setFilterByTk')) continue;
      // Aliases and literal assignments are local to this RunJS step.
      const aliases = new Set(Array.from(code.matchAll(resourceAlias), (match) => match[1]));
      const literals = new Map(Array.from(code.matchAll(localUid), (match) => [match[1], match[3]] as const));
      for (const [, alias, arg] of code.matchAll(setResourceUid)) {
        if (alias && !aliases.has(alias)) continue;
        const uid = arg.match(/^(['"`])([\w-]+)\1$/)?.[2] ?? literals.get(arg);
        if (uid && targets.has(uid)) return uid;
      }
    }
  }
}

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
      const options = FlowModelRepository.optionsToJson(row.get('options') || {});
      const uid = referencedUid(options, targets) ?? eventSqlUid(options, targets);
      if (uid) return { uid, modelUid: row.get('uid') as string };
    }
    if (rows.length < limit) return;
    after = rows[rows.length - 1].get('uid') as string;
  }
}
