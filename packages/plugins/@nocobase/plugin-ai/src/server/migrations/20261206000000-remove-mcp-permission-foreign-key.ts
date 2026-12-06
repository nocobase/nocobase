/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';
import { escapeRegExp, groupBy } from 'lodash';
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
    if (this.db.inDialect('sqlite')) {
      await this.removeSqliteReference(permissions.model.tableName, column, target, key);
      return;
    }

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
    } else {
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
    }

    for (const name of names) {
      await this.queryInterface.removeConstraint(table, name);
    }
  }

  private async removeSqliteReference(table: string, column: string, target: string, key: string) {
    const quote = (name: string) => this.queryInterface.quoteIdentifier(name);
    await this.sequelize.transaction(async (transaction) => {
      const options = { transaction, type: QueryTypes.SELECT as const };
      const hasLegacyReference = async () => {
        const rows = await this.sequelize.query<{ id: number; from: string; table: string; to: string }>(
          `PRAGMA foreign_key_list(${quote(table)})`,
          options,
        );
        return Object.values(groupBy(rows, 'id')).some(
          ([fk, ...rest]) => !rest.length && fk.from === column && fk.table === target && fk.to === key,
        );
      };
      if (!(await hasLegacyReference())) {
        return;
      }

      // SQLite stores the legacy unnamed REFERENCES inline. Editing only that clause preserves indexes and triggers.
      // https://www.sqlite.org/lang_altertable.html#making_other_kinds_of_table_schema_changes
      const [{ sql }] = await this.sequelize.query<{ sql: string }>(
        "SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = :table",
        { ...options, replacements: { table } },
      );
      const reference = ` REFERENCES ${quote(target)} (${quote(key)}) ON DELETE CASCADE`;
      const pattern = new RegExp(
        `(${escapeRegExp(quote(column))} [^,]*?)${escapeRegExp(reference)}(?: ON UPDATE CASCADE)?(?=[,)])`,
      );
      const revised = sql.replace(pattern, '$1');
      if (revised === sql) {
        throw new Error(`Unrecognized MCP permission foreign key definition in ${table}`);
      }

      const [{ schema_version: version }] = await this.sequelize.query<{ schema_version: number }>(
        'PRAGMA schema_version',
        options,
      );
      await this.sequelize.query('PRAGMA writable_schema = ON', { transaction });
      try {
        await this.sequelize.query("UPDATE sqlite_schema SET sql = :revised WHERE type = 'table' AND name = :table", {
          transaction,
          replacements: { revised, table },
        });
        await this.sequelize.query(`PRAGMA schema_version = ${version + 1}`, { transaction });
      } finally {
        await this.sequelize.query('PRAGMA writable_schema = OFF', { transaction });
      }
      if (await hasLegacyReference()) {
        throw new Error(`Failed to remove MCP permission foreign key from ${table}`);
      }
    });
  }
}
