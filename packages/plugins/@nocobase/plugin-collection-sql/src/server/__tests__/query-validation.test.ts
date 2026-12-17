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
import { checkSQLDefinition } from '../sql-collection/query-validation';

it.each(['postgres', 'kingbase'])(
  'checks PostgreSQL calls and ordered aggregates in %s definitions',
  async (dialect) => {
    for (const sql of [
      'SELECT customer_id, status, SUM(amount) FROM orders GROUP BY GROUPING SETS ((customer_id), (status), ())',
      'SELECT customer_id FROM orders INTERSECT SELECT order_id FROM items',
      'SELECT customer_id FROM orders EXCEPT SELECT order_id FROM items',
      'select 1 as lo_import',
      "select 'lo_import()' as label",
      "select jsonb_build_object('code', split_part(code, '-', 1)) from orders",
      'select jsonb_agg(code), age(current_date, created_at) from orders group by created_at',
      'select percent_rank() over (order by amount), cume_dist() over (order by amount) from orders',
      "with labels as (select position('x' in title) as x from orders) select * from labels",
      "select string_agg(title, ',' order by title) from orders",
    ]) {
      await expect(checkSQLDefinition(sql, dialect), sql).resolves.toBeUndefined();
    }
    for (const sql of [
      'select 1 intersect select lo_import()',
      'select 1 except select lo_import()',
      'select LO_IMPORT()',
      'select lo_export()',
      'select query_to_xml()',
      "select string_agg(title, ',' order by query_to_xml()) from orders",
    ]) {
      await expect(checkSQLDefinition(sql, dialect), sql).rejects.toThrow('This SQL query uses a restricted function');
    }
    for (const sql of [
      "select position('x' in title) from orders for update",
      'with report as (update orders set amount = 1 returning id) select id from report',
    ]) {
      await expect(checkSQLDefinition(sql, dialect), sql).rejects.toThrow('Only a single read-only query is allowed');
    }
  },
);

it.each(['mysql', 'mariadb', 'oceanbase'])('checks MySQL calls and date units in %s definitions', async (dialect) => {
  for (const sql of [
    "select convert_tz(created_at, '+00:00', '+08:00') from orders",
    "select dayname(str_to_date('2026-12-01', '%Y-%m-%d'))",
    "select json_contains(meta, '1', '$.id') from orders",
    'SELECT customer_id, SUM(amount) FROM orders GROUP BY customer_id WITH ROLLUP',
    "select '/*M! report */' as label, 'variance(amount)' as formula",
    'select variance(amount) from orders',
    'select timestampdiff(day, created_at, paid_at), timestampdiff(minute, created_at, paid_at) from orders',
    'select timestampadd(day, 1, created_at) from orders',
    'select extract(year_month from created_at) as month_key, sum(amount) from orders group by month_key',
  ]) {
    await expect(checkSQLDefinition(sql, dialect), sql).resolves.toBeUndefined();
  }
  for (const sql of ['select 1 /*! + 1 */', 'select 1 /*M! + 1 */']) {
    await expect(checkSQLDefinition(sql, dialect)).rejects.toThrow('Executable SQL comments are not allowed');
  }
  await expect(checkSQLDefinition('select 1 with rollup', dialect)).rejects.toThrow(
    'Invalid or unsupported SQL syntax',
  );
  for (const sql of [
    'select variance(get_lock()) from orders',
    'select timestampdiff(day, get_lock(), paid_at) from orders',
    'select get_lock() from orders group by customer_id with rollup',
    'select count(distinct status, get_lock()) from orders',
    'select customer_id from orders except select reporting.get_lock() from items',
  ]) {
    await expect(checkSQLDefinition(sql, dialect), sql).rejects.toThrow('This SQL query uses a restricted function');
  }
});

it.each(['mysql', 'mariadb', 'oceanbase'])('checks the full reporting query in %s definitions', async (dialect) => {
  const rollup = 'select customer_id, sum(amount) as total from orders group by customer_id with rollup';
  for (const sql of [
    `with totals as (${rollup}) select total from totals`,
    `select total from (${rollup}) as totals`,
    `${rollup} having sum(amount) > 0 limit 10`,
    'select extract(year_month from created_at) as period, variance(amount) from orders group by period',
    'select extract(year_month from created_at) as period, sum(amount) from orders group by period with rollup limit 10',
    'select count(distinct status, extract(year_month from created_at)) from orders',
    'select customer_id, count(distinct status, code) as variants from orders group by customer_id',
    "select o.id, j.city from orders as o join json_table(o.meta, '$' columns(city varchar(20) path '$.city')) as j on true",
    'select customer_id as id from orders except select order_id as id from items',
  ]) {
    await expect(checkSQLDefinition(sql, dialect), sql).resolves.toBeUndefined();
  }
  await expect(checkSQLDefinition(`${rollup} having`, dialect)).rejects.toThrow('Invalid or unsupported SQL syntax');
  await expect(checkSQLDefinition(`${rollup} for update`, dialect)).rejects.toThrow(
    'Only a single read-only query is allowed',
  );
});

it.each(['postgres', 'mysql', 'mariadb', 'oceanbase', 'kingbase'])(
  'validates nested %s SQL definitions',
  async (dialect) => {
    const postgres = dialect === 'postgres' || dialect === 'kingbase';
    const blocked = postgres ? 'lo_import' : 'get_lock';
    for (const sql of [
      "SELECT '/*!' AS display_text FROM orders",
      '  select 1 as total;\n',
      'with totals as (select account, sum(amount) as total from orders group by account) select round(total, 2) from totals order by total desc',
      'select row_number() over (partition by customer order by created_at desc) as rn from orders',
      'select * from orders where exists (select 1 from items where items.order_id = orders.id)',
      'select a.id, count(o.id) from accounts a left join orders o on a.id = o.account_id group by a.id',
      'select custom_report(total) from orders',
      'select reporting.custom_report(total) from orders',
      "select ascii('A'), regexp_replace(title, 'x', 'y') from orders",
      postgres
        ? "select date_trunc('month', created_at), sum(amount) from orders group by 1"
        : "select date_format(created_at, '%Y-%m'), sum(amount) from orders group by 1",
    ]) {
      await expect(checkSQLDefinition(sql, dialect), sql).resolves.toBeUndefined();
    }
    for (const sql of [
      'update orders set amount = 1',
      'select 1; select 2',
      'select total from orders for update',
      'with report as (select 1 as total) update orders set amount = 1',
      'select (',
    ]) {
      await expect(checkSQLDefinition(sql, dialect), sql).rejects.toThrow();
    }
    for (const sql of [
      `select ${blocked.toUpperCase()}()`,
      `select reporting.${blocked}()`,
      `select * from (select ${blocked}() as total) as report`,
      `with report as (select ${blocked}() as total) select * from report`,
      `select 1 union all select ${blocked}()`,
    ]) {
      await expect(checkSQLDefinition(sql, dialect), sql).rejects.toThrow('This SQL query uses a restricted function');
    }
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
