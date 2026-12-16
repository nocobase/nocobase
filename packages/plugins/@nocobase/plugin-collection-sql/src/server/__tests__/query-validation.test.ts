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

it.each(['postgres', 'kingbase'])('checks PostgreSQL calls and ordered aggregates in %s definitions', (dialect) => {
  for (const sql of [
    'select 1 as lo_import',
    "select 'lo_import()' as label",
    "select jsonb_build_object('code', split_part(code, '-', 1)) from orders",
    'select jsonb_agg(code), age(current_date, created_at) from orders group by created_at',
    'select percent_rank() over (order by amount), cume_dist() over (order by amount) from orders',
    "with labels as (select position('x' in title) as x from orders) select * from labels",
    "select string_agg(title, ',' order by title) from orders",
  ]) {
    expect(() => checkSQLDefinition(sql, dialect), sql).not.toThrow();
  }
  for (const sql of [
    'select LO_IMPORT()',
    'select lo_export()',
    'select query_to_xml()',
    "select string_agg(title, ',' order by query_to_xml()) from orders",
    "select position('x' in title) from orders for update",
  ]) {
    expect(() => checkSQLDefinition(sql, dialect), sql).toThrow();
  }
});

it.each(['mysql', 'mariadb', 'oceanbase'])('checks MySQL calls and date units in %s definitions', (dialect) => {
  for (const sql of [
    "select convert_tz(created_at, '+00:00', '+08:00') from orders",
    "select dayname(str_to_date('2026-12-01', '%Y-%m-%d'))",
    "select json_contains(meta, '1', '$.id') from orders",
    'select variance(amount) from orders',
    'select timestampdiff(day, created_at, paid_at), timestampdiff(minute, created_at, paid_at) from orders',
    'select timestampadd(day, 1, created_at) from orders',
  ]) {
    expect(() => checkSQLDefinition(sql, dialect), sql).not.toThrow();
  }
  expect(() => checkSQLDefinition('select variance(get_lock()) from orders', dialect)).toThrow();
  expect(() => checkSQLDefinition('select timestampdiff(day, get_lock(), paid_at) from orders', dialect)).toThrow();
});

it.each(['postgres', 'mysql', 'mariadb', 'oceanbase', 'kingbase'])('validates nested %s SQL definitions', (dialect) => {
  const postgres = dialect === 'postgres' || dialect === 'kingbase';
  const blocked = postgres ? 'lo_import' : 'get_lock';
  for (const sql of [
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
    expect(() => checkSQLDefinition(sql, dialect), sql).not.toThrow();
  }
  for (const sql of [
    'update orders set amount = 1',
    'select 1; select 2',
    'select total from orders for update',
    'with report as (select 1 as total) update orders set amount = 1',
    `select ${blocked.toUpperCase()}()`,
    `select reporting.${blocked}()`,
    `select * from (select ${blocked}() as total) as report`,
    `with report as (select ${blocked}() as total) select * from report`,
    `select 1 union all select ${blocked}()`,
    'select (',
  ]) {
    expect(() => checkSQLDefinition(sql, dialect), sql).toThrow();
  }
});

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
