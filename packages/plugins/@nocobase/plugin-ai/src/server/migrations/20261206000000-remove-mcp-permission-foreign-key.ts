/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import { groupBy } from 'lodash';
import { QueryTypes } from 'sequelize';

type ForeignKey = {
  constraintName: string;
  tableName: string;
  columnName: string;
  referencedTableSchema: string;
  referencedTableName: string;
  referencedColumnName: string;
};

export default class extends Migration {
  on = 'afterLoad';

  async up() {
    const permissions = this.db.getCollection('aiMcpToolPermissions');
    const clients = this.db.getCollection('aiMcpClients');
    const table = permissions.getTableNameWithSchema();
    if (!(await this.queryInterface.tableExists(table))) {
      return;
    }

    const column = permissions.getField('serverName').columnName();
    const target = clients.model.tableName;
    const key = clients.getField('name').columnName();

    let names: string[];
    if (this.db.isPostgresCompatibleDialect()) {
      // Match the single-column reference on these exact tables, even when schemas share constraint names.
      const rows = await this.sequelize.query<{ conname: string }>(
        `SELECT fk.conname
         FROM pg_constraint fk
         JOIN pg_attribute src ON src.attrelid = fk.conrelid AND ARRAY[src.attnum] = fk.conkey
         JOIN pg_attribute dst ON dst.attrelid = fk.confrelid AND ARRAY[dst.attnum] = fk.confkey
         WHERE fk.contype = 'f' AND fk.conrelid = to_regclass(:table) AND fk.confrelid = to_regclass(:target)
           AND src.attname = :column AND dst.attname = :key`,
        {
          replacements: { table: permissions.quotedTableName(), target: clients.quotedTableName(), column, key },
          type: QueryTypes.SELECT,
        },
      );
      names = rows.map((row) => row.conname);
    } else if (this.db.isMySQLCompatibleDialect()) {
      const keys = (await this.queryInterface.getForeignKeyReferencesForTable(table)) as ForeignKey[];
      const [{ foldNames }] = await this.sequelize.query<{ foldNames: number }>(
        'SELECT @@lower_case_table_names AS foldNames',
        { type: QueryTypes.SELECT },
      );
      const physicalName = (name: string) => (Number(foldNames) ? name.toLowerCase() : name);
      names = Object.values(
        groupBy(
          keys.filter((fk) => physicalName(fk.tableName) === physicalName(permissions.model.tableName)),
          'constraintName',
        ),
      )
        .filter(
          ([fk, ...rest]) =>
            !rest.length &&
            fk.columnName === column &&
            physicalName(fk.referencedTableName) === physicalName(target) &&
            physicalName(fk.referencedTableSchema) === physicalName(this.sequelize.getDatabaseName()) &&
            fk.referencedColumnName === key,
        )
        .map(([fk]) => fk.constraintName);
    } else {
      return;
    }

    for (const name of names) {
      await this.queryInterface.removeConstraint(table, name);
    }
  }
}
