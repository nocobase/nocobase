/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockDatabase, Database } from '@nocobase/database';
import { Transaction } from 'sequelize';
import { SQLCollection } from '../sql-collection';
import { checkQuery } from '../sql-collection/query-validation';
import { UnsafeSQLError } from '../utils';

it.each([
  ['kingbase', 'postgres'],
  ['oceanbase', 'mysql'],
] as const)('uses the configured %s dialect when sharing a %s driver transaction', async (dialect, driver) => {
  const db = new Database({ dialect: driver, logging: false });
  try {
    Object.assign(db.options, { dialect });
    const query = vi.fn().mockResolvedValue([]);
    db.sequelize.query = query;
    const transaction = new Transaction(db.sequelize, {});
    const report = new SQLCollection({ name: 'report', sql: 'select 1 as total' }, { database: db });
    await report.model.findAll({ attributes: ['*'], raw: true, transaction });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][1].transaction).toBe(transaction);
    const unverified = new SQLCollection({ name: 'other', sql: 'select custom_report(1)' }, { database: db });
    await expect(unverified.model.count({ transaction })).rejects.toBeInstanceOf(UnsafeSQLError);
    expect(query).toHaveBeenCalledTimes(1);
  } finally {
    await db.close();
  }
});

it.each(['postgres', 'mysql', 'mariadb', 'oceanbase', 'kingbase'])('validates nested %s queries', (dialect) => {
  for (const sql of [
    'with totals as (select account, sum(amount) as total from orders group by account) select round(total, 2) from totals order by total desc',
    'select row_number() over (partition by customer order by created_at desc) as rn from orders',
    'select * from orders where exists (select 1 from items where items.order_id = orders.id)',
    'select a.id, count(o.id) from accounts a left join orders o on a.id = o.account_id group by a.id',
    dialect === 'postgres' || dialect === 'kingbase'
      ? "select date_trunc('month', created_at), sum(amount) from orders group by 1"
      : "select date_format(created_at, '%Y-%m'), sum(amount) from orders group by 1",
  ]) {
    expect(() => checkQuery(sql, dialect), sql).not.toThrow();
  }
  for (const sql of [
    'update orders set amount = 1',
    'select 1; select 2',
    'select total from orders for update',
    'select custom_report(total) from orders',
    'select * from (select custom_report(total) from orders) as report',
    'with report as (select custom_report(1) as total) select * from report',
    'select 1 union all select custom_report(2)',
    'select (',
  ]) {
    expect(() => checkQuery(sql, dialect), sql).toThrow(UnsafeSQLError);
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

        const unverified = new SQLCollection({ name: 'unverified', sql: 'select custom_report(1)' }, { database: db });
        await expect(unverified.model.count({ transaction })).rejects.toBeInstanceOf(UnsafeSQLError);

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
