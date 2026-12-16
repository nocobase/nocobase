/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Collection, UpdateGuard } from '@nocobase/database';
import type { ResourcerActionContext } from '@nocobase/resourcer';
import { Plugin } from '@nocobase/server';
import { cloneDeep, has } from 'lodash';
import sqlResourcer from './resources/sql';
import { SQLCollection } from './sql-collection';
import { checkSQLDefinition } from './sql-collection/query-validation';
import { hasSQLDefinition } from './utils';

function hasSQLField(values?: Record<string, unknown>) {
  return has(values, 'sql') || has(values, 'options.sql');
}

function validateCollectionSQL(ctx: ResourcerActionContext, template: unknown, sql: unknown, submittedSQL: unknown) {
  if (template !== 'sql' || typeof sql !== 'string' || sql !== submittedSQL) {
    return ctx.throw(400);
  }
  try {
    checkSQLDefinition(sql, ctx.db.options.dialect);
  } catch (e) {
    ctx.throw(400, ctx.t(e.message));
  }
}

export class PluginCollectionSQLServer extends Plugin {
  async beforeLoad() {
    this.app.db.collectionFactory.registerCollectionType(SQLCollection, {
      condition: (options) => {
        return options.sql;
      },

      async onSync() {
        return;
      },

      async onDump(dumper, collection: Collection) {
        return;
      },
    });

    this.app.resourceManager.define(sqlResourcer);

    this.app.acl.registerSnippet({
      name: `pm.data-source-manager.collection-sql `,
      actions: ['sqlCollection:*'],
    });

    this.app.resourceManager.use(async (ctx, next) => {
      const { resourceName, actionName, params } = ctx.action;
      if (resourceName === 'collections' && actionName === 'create' && Array.isArray(params.values)) {
        // A successful row is loaded into memory before the outer batch transaction commits.
        const model = ctx.db.getModel('collections');
        const guard = UpdateGuard.fromOptions(model, { ...params, action: 'create' });
        for (const row of params.values) {
          const definition = model.build(guard.sanitize(cloneDeep(row)));
          const sql = definition.get('sql');
          if (sql !== undefined || hasSQLField(row)) {
            validateCollectionSQL(ctx, definition.get('template'), sql, row?.sql);
          }
        }
      }
      return next();
    });

    this.app.db.on('collections.beforeSave', async (model, { context: ctx, transaction, values: recordValues }) => {
      // Internal collection loading and migrations have no resource action.
      if (!ctx?.action) {
        return;
      }

      const { resourceName, actionName, params } = ctx.action;
      const isApply = resourceName === 'collections' && actionName === 'apply';
      const isCreate = resourceName === 'collections' && actionName === 'create' && model.isNewRecord;
      // Apply merges settings first, then gives explicit top-level values precedence.
      const values = isApply ? params.values || ctx.request.body : recordValues;
      const submittedSQL = isApply && values?.sql === undefined ? values?.settings?.sql : values?.sql;
      const sql = model.get('sql');
      const template = model.get('template');
      const includesSQL = hasSQLField(values) || (isApply && hasSQLField(values?.settings));
      if (!model.isNewRecord) {
        if (!model.changed('options') && !includesSQL) {
          return;
        }
        // Magic attributes can mutate options in place. Compare with the stored definition in this transaction.
        const stored = await this.db.getModel('collections').findByPk(model.get('key'), {
          attributes: ['options'],
          transaction,
          lock: true,
        });
        const previousSQL = stored?.get('sql');
        const wasSQLCollection = stored?.get('template') === 'sql';
        if (wasSQLCollection !== (template === 'sql')) {
          ctx.throw(isApply ? 400 : 403);
        }
        if (!wasSQLCollection && includesSQL) {
          ctx.throw(400);
        }
        if (sql === previousSQL || (!wasSQLCollection && !hasSQLDefinition(sql) && !hasSQLDefinition(previousSQL))) {
          return;
        }
      } else if (sql === undefined && !includesSQL) {
        return;
      }

      if (!isCreate && !isApply) {
        ctx.throw(403);
      }
      validateCollectionSQL(ctx, template, sql, submittedSQL);
    });
  }
}

export default PluginCollectionSQLServer;
