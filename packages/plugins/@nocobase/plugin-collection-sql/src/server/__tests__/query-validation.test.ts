/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockDatabase } from '@nocobase/database';
import { SQLCollection } from '../sql-collection';
import { checkSQL } from '../utils';

const keywordError = 'SQL statements contain dangerous keywords';

it.each(['postgres', 'kingbase'])('matches PostgreSQL keywords as case-insensitive substrings in %s', (dialect) => {
  for (const sql of [
    'select LO_IMPORT()',
    'select reporting."lo_export" ()',
    'select query_to_xml /* report */ ()',
    'select nextval_counter from orders',
    "select 'setval' as label",
    'select 1 /* dblink */',
  ]) {
    expect(() => checkSQL(sql, dialect), sql).toThrow(keywordError);
  }
  expect(() => checkSQL('select sleep_time from orders', dialect)).not.toThrow();
});

it.each(['mysql', 'mariadb', 'oceanbase'])('matches MySQL keywords as case-insensitive substrings in %s', (dialect) => {
  for (const sql of [
    'select GET_LOCK()',
    'select reporting.`release_lock` ()',
    'select sleep_time from orders',
    "select 'sys_exec' as label",
    'select 1 /* sys_eval */',
    'select 1 /*! + sleep() */',
    'select 1 /*M! + sleep() */',
  ]) {
    expect(() => checkSQL(sql, dialect), sql).toThrow(keywordError);
  }
  expect(() => checkSQL('select nextval_counter from orders', dialect)).not.toThrow();
});

it('keeps SQLite on the original keyword list', () => {
  expect(() => checkSQL('select sleep_time, nextval_counter from orders', 'sqlite')).not.toThrow();
  expect(() => checkSQL('select load_extension()', 'sqlite')).toThrow(keywordError);
});

it.each(['postgres', 'kingbase', 'mysql', 'mariadb', 'oceanbase'])(
  'keeps the original statement and keyword checks in %s',
  (dialect) => {
    expect(() => checkSQL('  select 1; \n', dialect)).not.toThrow();
    expect(() => checkSQL('select 1; select 2', dialect)).toThrow('Only supports SELECT statements or WITH clauses');
    expect(() => checkSQL('select * from information_schema.tables', dialect)).toThrow(keywordError);
  },
);

it.skipIf(!process.env.DB_DIALECT || process.env.DB_DIALECT === 'sqlite')(
  'shares a single pooled connection across SQL collection reads and business writes',
  async () => {
    const db = await createMockDatabase({ pool: { max: 1, min: 0, acquire: 1500 } });
    try {
      const items = db.collection({
        name: 'report_inputs',
        timestamps: false,
        fields: [{ name: 'amount', type: 'integer' }],
      });
      await items.model.sync({ force: true });
      const report = new SQLCollection(
        {
          name: 'amounts',
          sql: `select amount from ${items.quotedTableName()}`,
          fields: [{ name: 'amount', type: 'integer' }],
        },
        { database: db },
      );
      const transaction = await db.sequelize.transaction();
      try {
        await items.model.create({ amount: 70 }, { transaction });
        expect(await report.model.findAll({ raw: true, transaction })).toEqual([{ amount: 70 }]);
        expect(await report.model.sum('amount', { transaction })).toBe(70);

        await items.model.create({ amount: 30 }, { transaction });
        expect(await report.model.count({ transaction })).toBe(2);
      } finally {
        await transaction.rollback();
      }
      expect(await items.model.count()).toBe(0);
    } finally {
      await db.clean({ drop: true });
      await db.close();
    }
  },
);
