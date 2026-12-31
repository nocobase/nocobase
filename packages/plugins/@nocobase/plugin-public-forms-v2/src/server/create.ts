/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Collection, Model, Transaction } from '@nocobase/database';
import type { FormField, NestedRule, RelationRule } from '../common/types';
import { PublicFormV2Error } from './errors';
import { type Row, toRecord } from './submission';

/**
 * Makes sure that nobody else takes the chosen records until the transaction ends. The check that came before could
 * be outdated by now: two visitors may submit the same record at the same time.
 */
async function reserve(
  name: string,
  rule: RelationRule,
  chosen: unknown,
  collection: Collection,
  transaction: Transaction,
) {
  const keys = Array.isArray(chosen) ? chosen : [chosen];
  const { model } = collection.db.getCollection(rule.target);
  const free = await model.findAll({
    attributes: [model.primaryKeyAttribute],
    where: { [rule.valueKey]: keys, [String(rule.foreignKey)]: null },
    lock: transaction.LOCK.UPDATE,
    transaction,
  });
  if (free.length !== keys.length) {
    throw new PublicFormV2Error('INVALID_FIELDS', 'Some fields are invalid', { [name]: 'OPTION_UNAVAILABLE' });
  }
}

/** A list of keys has no writer that checks new records and their own relations, so they are created one by one. */
async function createListed(
  rule: NestedRule,
  rows: Row[],
  key: string,
  collection: Collection,
  transaction: Transaction,
) {
  const keys: unknown[] = [];
  for (const row of rows) {
    const values = toRecord(rule.fields, row);
    const created = await collection.db.getCollection(rule.target).repository.create({
      values,
      whitelist: Object.keys(values),
      updateAssociationValues: [],
      transaction,
    });
    keys.push(created.get(key));
  }
  return keys;
}

/**
 * Writes a submission, all of it or nothing. No context is passed on purpose: a visitor who is signed in elsewhere
 * must not become the author. Records of sub-forms and sub-tables are always new, because their values never contain
 * a key.
 */
export async function createRecord(fields: FormField[], row: Row, collection: Collection): Promise<Model> {
  return collection.db.sequelize.transaction(async (transaction) => {
    const values = toRecord(fields, row);
    for (const { name, relation, nested } of fields) {
      if (!row.values.has(name)) {
        continue;
      }
      const association = collection.model.associations[name] as unknown as {
        associationType: string;
        targetKey: string;
      };
      if (relation?.foreignKey) {
        await reserve(name, relation, values[name], collection, transaction);
      }
      if (nested && association.associationType === 'BelongsToArray') {
        const rows = row.values.get(name) as Row[];
        values[name] = await createListed(nested, rows, association.targetKey, collection, transaction);
      }
    }
    return collection.repository.create({
      values,
      whitelist: Object.keys(values),
      updateAssociationValues: [],
      transaction,
    });
  });
}
