import knex from 'knex';
import { it, expect } from 'vitest';
import { DefaultNamingStrategy } from '../../../src/naming/default-strategy.js';
import { KnexQueryAdapter } from '../../../src/query/internal/knex/adapter.js';

it.each(['oracledb', 'mssql', 'mysql2', 'pg', 'better-sqlite3'])(
  'compiles escaped patterns and folded sets on %s',
  async (dialect) => {
    const client = knex({ client: dialect, useNullAsDefault: true });
    try {
      const adapter = new KnexQueryAdapter(
        () => client,
        new DefaultNamingStrategy({ tablePrefix: 'app_' }),
      );
      const { sql, parameters } = adapter
        .selectFrom('user')
        .select('id')
        .where((eb) =>
          eb.and([
            eb.fn.escapedLike(
              eb.fn.lower('displayName'),
              eb.fn.lower(eb.val('%!_%')),
            ),
            eb(
              eb.fn.lower('email'),
              'not in',
              ['A', 'B'].map((v) => eb.fn.lower(eb.val(v))),
            ),
          ]),
        )
        .compile();
      expect(sql).toContain('app_user');
      expect(sql).toContain('display_name');
      expect(sql).toContain("like lower(?) escape '!'");
      expect(sql).toContain('not in (lower(?), lower(?))');
      expect(parameters).toEqual(['%!_%', 'A', 'B']);
    } finally {
      await client.destroy();
    }
  },
);

it('orders by aggregates inside and outside a subquery and clears outer pagination', async () => {
  const client = knex({ client: 'pg' });
  try {
    const adapter = new KnexQueryAdapter(
      () => client,
      new DefaultNamingStrategy({ tablePrefix: 'app_' }),
    );
    const query = adapter
      .selectFrom('orders')
      .select((eb) => [eb.fn.sum<number>('orderAmount').as('total')])
      .where((eb) =>
        eb.exists(
          eb
            .selectFrom('payments')
            .select((sub) => [sub.fn.countAll<number>().as('paid')])
            .orderBy('paid', 'desc')
            .limit(2),
        ),
      )
      .orderBy('total', 'asc')
      .limit(5)
      .offset(1);
    const { sql, parameters } = query.clearLimit().clearOffset().compile();
    expect(sql).toBe(
      'select cast(sum("order_amount") as text) as "total" from "app_orders" where exists (select count(*) as "paid" from "app_payments" order by count(*) desc limit ?) order by sum("order_amount") asc',
    );
    expect(parameters).toEqual([2]);
  } finally {
    await client.destroy();
  }
});
