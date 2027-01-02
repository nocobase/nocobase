/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';

export default class extends Migration {
  on = 'afterSync';

  async up() {
    const queries = this.db.getCollection('flowSql');
    const oldName = queries.underscored ? 'flow_sql_titles' : 'flowSqlTitles';
    const source = this.db.utils.addSchema(this.db.getTablePrefix() + oldName, queries.collectionSchema());
    if (!(await this.queryInterface.tableExists(source))) return;

    const id = queries.underscored ? 'sql_id' : 'sqlId';
    const columns = await this.queryInterface.describeTable(source);
    if (!columns[id]?.primaryKey || !columns.title || Object.keys(columns).length !== 2) return;

    // The old catalog keyed names by record ID. A deleted query's UID can belong to a different record now.
    const titles = this.db.utils.quoteTable(source);
    const sqlId = this.queryInterface.quoteIdentifier(id);
    const target = queries.quotedTableName();
    await this.sequelize.transaction(async (transaction) => {
      await this.sequelize.query(
        `UPDATE ${target}
         SET title = (SELECT NULLIF(TRIM(t.title), '') FROM ${titles} t WHERE t.${sqlId} = ${target}.id)
         WHERE (title IS NULL OR title = '') AND id IN (SELECT ${sqlId} FROM ${titles})`,
        { transaction },
      );
      await this.queryInterface.dropTable(source, { transaction });
    });
  }
}
