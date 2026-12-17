/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';

interface IndexField {
  attribute?: string;
}

interface TableIndex {
  name: string;
  fields?: IndexField[];
}

export default class extends Migration {
  appVersion = '<2.2.62';
  async up() {
    const { db } = this.context;
    const executionCollection = db.getCollection('executions');
    const tableInfo = executionCollection.getTableNameWithSchema();
    const keyColumn = executionCollection.getField('key').columnName();
    const idColumn = executionCollection.getField('id').columnName();

    await db.sequelize.transaction(async (transaction) => {
      const tableExists = await this.queryInterface.tableExists(tableInfo, { transaction });
      if (!tableExists) {
        return;
      }

      const indexes = (await this.queryInterface.showIndex(tableInfo, { transaction })) as TableIndex[];
      const hasKeyIdIndex = indexes.some((index) => {
        if (index.name === 'executions_key_id') {
          return true;
        }
        const fields = index.fields?.map((field) => field.attribute);
        return fields?.length === 2 && fields[0] === keyColumn && fields[1] === idColumn;
      });

      if (!hasKeyIdIndex) {
        await this.queryInterface.addIndex(tableInfo, [keyColumn, idColumn], {
          name: 'executions_key_id',
          transaction,
        });
      }
    });
  }
}
