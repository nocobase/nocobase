/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Collection } from '@nocobase/database';
import { Plugin } from '@nocobase/server';
import sqlResourcer from './resources/sql';
import { SQLCollection } from './sql-collection';
import { checkSQL } from './utils';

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

    this.app.db.on('collections.beforeSave', async (model, { context: ctx, transaction }) => {
      // Internal collection loading and migrations have no resource action.
      if (!ctx?.action) {
        return;
      }

      const sql = model.get('sql');
      if (!model.isNewRecord) {
        if (!model.changed('options')) {
          return;
        }
        // Magic attributes can mutate options in place. Compare with the stored definition in this transaction.
        const stored = await this.db.getModel('collections').findByPk(model.get('key'), {
          attributes: ['options'],
          transaction,
          lock: true,
        });
        if (sql !== stored?.get('sql')) {
          ctx.throw(403);
        }
        return;
      }

      const { resourceName, actionName, params } = ctx.action;
      const isCreate = resourceName === 'collections' && actionName === 'create';
      if (sql === undefined && (!isCreate || params.values?.sql === undefined)) {
        return;
      }
      if (!isCreate) {
        ctx.throw(403);
      }
      if (typeof sql !== 'string' || sql !== params.values?.sql) {
        ctx.throw(400);
      }
      try {
        checkSQL(sql);
      } catch (e) {
        ctx.throw(400, ctx.t(e.message));
      }
    });
  }
}

export default PluginCollectionSQLServer;
