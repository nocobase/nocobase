/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context, Next } from '@nocobase/actions';
import { Transaction } from '@nocobase/database';
import type { ResourcerActionContext } from '@nocobase/resourcer';
import { cloneDeep, has, isPlainObject, pick, toPath } from 'lodash';
import { SQLCollection, SQLModel } from '../sql-collection';
import { checkSQLDefinition } from '../sql-collection/query-validation';
import { hasSQLDefinition } from '../utils';

type CollectionValues = {
  fields?: { name: string; key?: string }[];
  sources?: string[];
  [key: string]: unknown;
};

const updateCollection = async (ctx: Context, transaction: Transaction, values: CollectionValues) => {
  const { filterByTk } = ctx.action.params;
  const repo = ctx.db.getRepository('collections');
  const collection = await repo.findOne({
    filter: {
      name: filterByTk,
    },
    transaction,
    lock: true,
  });

  if (!collection) {
    ctx.throw(404);
  }
  if (hasSQLDefinition(values.sql) && collection.get('template') !== 'sql') {
    ctx.throw(400);
  }

  const optionPaths = Object.keys(values)
    .map(toPath)
    .filter(([root]) => root === 'options');
  if (optionPaths.length) {
    const { options, ...attributes } = values;
    if (options !== undefined && !isPlainObject(options)) {
      ctx.throw(400);
    }
    if (has(options, 'sql') || optionPaths.some(([, field]) => field === 'sql')) {
      ctx.throw(400);
    }
    const storedOptions = collection.get('options');
    // A full object replaces ordinary options. Dotted paths patch the stored JSON object.
    const base = options === undefined ? cloneDeep(storedOptions) : pick(storedOptions, ['sql', 'template']);
    values = { options: { ...base, ...(options as Record<string, unknown>) }, ...attributes };
  }

  const existFields = await collection.getFields({ transaction });

  const deletedFields = values.fields
    ? existFields.filter((field: { name: string }) => !values.fields.some((f) => f.name === field.name))
    : [];

  for (const field of deletedFields) {
    await field.destroy({ transaction });
  }

  const upRes = await repo.update({
    filterByTk,
    values: values.fields ? { ...values, fields: values.fields.map(({ key, ...field }) => field) } : values,
    updateAssociationValues: values.fields ? ['fields'] : [],
    transaction,
  });

  return { collection, upRes };
};

export async function validateSQL(ctx: ResourcerActionContext, sql: unknown) {
  if (typeof sql !== 'string' || !sql.trim()) {
    return ctx.throw(400, ctx.t('Please enter a SQL statement', { ns: 'collection-sql' }));
  }
  try {
    await checkSQLDefinition(sql, ctx.db.options.dialect);
  } catch (e) {
    ctx.throw(400, ctx.t(e.message, { ns: 'collection-sql' }));
  }
}

export default {
  name: 'sqlCollection',
  actions: {
    execute: async (ctx: Context, next: Next) => {
      const { sql } = ctx.action.params.values || {};
      await validateSQL(ctx, sql);
      const tmpCollection = new SQLCollection({ name: 'tmp', sql }, { database: ctx.db });
      const model = tmpCollection.model as typeof SQLModel;
      // The result is for preview only, add limit clause to avoid too many results
      const data = await model.findAll({ attributes: ['*'], limit: 5, raw: true });
      let fields: {
        [field: string]: {
          type: string;
          source: string;
          collection: string;
          interface: string;
        };
      } = {};
      try {
        fields = model.inferFields();
      } catch (err) {
        ctx.logger.warn(`resource: sql-collection, action: execute, error: ${err}`);
        fields = {};
      }
      const sources = Array.from(
        new Set(
          Object.values(fields)
            .map((field) => field.collection)
            .filter((c) => c),
        ),
      );
      ctx.body = { data, fields, sources };
      await next();
    },
    setFields: async (ctx: Context, next: Next) => {
      const values = pick(ctx.action.params.values, ['fields', 'sources']);
      if (!Array.isArray(values.fields)) {
        ctx.throw(400);
      }
      const transaction = await ctx.app.db.sequelize.transaction();
      try {
        const {
          upRes: [collection],
        } = await updateCollection(ctx, transaction, values);
        await collection.loadFields({
          transaction,
        });
        await transaction.commit();
      } catch (e) {
        await transaction.rollback();
        throw e;
      }
      await next();
    },
    update: async (ctx: Context, next: Next) => {
      const values = ctx.action.params.values || {};
      const { sql } = values;
      if (sql !== undefined) {
        await validateSQL(ctx, sql);
      }
      const transaction = await ctx.app.db.sequelize.transaction();
      try {
        const { collection: stored, upRes } = await updateCollection(ctx, transaction, values);
        const [collection] = upRes;
        if ((stored.get('template') === 'sql') !== (collection.get('template') === 'sql')) {
          ctx.throw(400);
        }
        if (collection.get('sql') !== (sql ?? stored.get('sql'))) {
          ctx.throw(400);
        }
        await collection.load({ transaction, resetFields: true });
        await transaction.commit();
        ctx.body = upRes;
      } catch (e) {
        await transaction.rollback();
        throw e;
      }
      await next();
    },
  },
};
