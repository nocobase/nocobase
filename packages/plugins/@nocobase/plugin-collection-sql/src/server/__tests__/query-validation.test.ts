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

const functionError = 'This SQL query uses a restricted function';

it.each(['postgres', 'kingbase'])('checks PostgreSQL function calls in %s', (dialect) => {
  for (const sql of [
    'select LO_IMPORT()',
    'select reporting."lo_export" ()',
    'select query_to_xml /* report */ ()',
    'select 1 union all select lo_create()',
    'with totals as (select lo_put() as total) select total from totals',
    'with nextval(counter) as (select nextval(id) from orders) select counter from nextval',
    'with nextval(counter) as (select 1) select count(*), nextval(counter) from nextval group by counter',
    'select * from nextval(counter) as rows(counter)',
    "select string_agg(title, ',' order by query_to_xml()) from orders",
  ]) {
    expect(() => checkSQL(sql, dialect), sql).toThrow(functionError);
  }

  for (const sql of [
    'select 1 as lo_import',
    'select "query_to_xml" from orders',
    'with recursive "nextval"(counter, total) as (select 1, 2) select counter from "nextval"',
    'with inputs as (select 1), nextval(counter) as (select * from inputs) select counter from nextval',
    'select counter from (select 1) as /* alias */ "nextval"(counter)',
    "select 'don''t call lo_import()' as label",
    "select E'example\\' lo_import()' as label",
    'select $$lo_import()$$ as label, $note$query_to_xml()$note$ as note',
    'select 1 /* example /* nested */ lo_import() */',
    'select reporting.custom_report(amount) from orders -- query_to_xml()',
    'select customer_id from orders intersect select order_id from items',
    'select customer_id, sum(amount) from orders group by grouping sets ((customer_id), ())',
  ]) {
    expect(() => checkSQL(sql, dialect), sql).not.toThrow();
  }
});

it.each(['mysql', 'mariadb', 'oceanbase'])('checks MySQL function calls in %s', (dialect) => {
  for (const sql of [
    'select GET_LOCK()',
    'select reporting.`release_lock` ()',
    'select count(distinct status, get_lock()) from orders',
    'with sleep(hours) as (select 1) select sleep(hours) from sleep',
    'select sleep(hours) from (select 1) as sleep(hours)',
    'select hours from (select sleep(amount) from orders) as sleep(hours)',
    'select 1 except select reporting.sleep()',
    'select 1 /*! + sleep() */',
    'select 1 /*M! + sleep() */',
  ]) {
    expect(() => checkSQL(sql, dialect), sql).toThrow(functionError);
  }
  for (const sql of [
    'select `sleep`, sleep_time from orders',
    'with /* alias */ `sleep`(hours) as (select 8) select hours from `sleep`',
    'select hours from (with sleep(hours) as (select 8) select hours from sleep) as totals',
    "select 'get_lock()' as label, 'don\\'t call sleep()' as note",
    'select "get_lock()" as label # sleep()',
    'select 1 /* sleep() */',
    'select 1 /*! + 1 */',
    'select count(distinct status, code) as variants from orders group by customer_id',
    'select 0 as id, 0 as n union all select order_id, count(*) from items group by order_id with rollup',
    'select extract(hour_minute from created_at) as period, sum(amount) from orders group by period with rollup limit 10',
  ]) {
    expect(() => checkSQL(sql, dialect), sql).not.toThrow();
  }
});

it.each(['postgres', 'kingbase', 'mysql', 'mariadb', 'oceanbase'])(
  'keeps the original statement and keyword checks in %s',
  (dialect) => {
    expect(() => checkSQL('  select 1; \n', dialect)).not.toThrow();
    expect(() => checkSQL('select 1; select 2', dialect)).toThrow('Only supports SELECT statements or WITH clauses');
    expect(() => checkSQL('select * from information_schema.tables', dialect)).toThrow(
      'SQL statements contain dangerous keywords',
    );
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
