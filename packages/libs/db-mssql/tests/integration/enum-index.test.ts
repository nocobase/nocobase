import { rawRows } from '@nocobase/db';
import { describeIntegrationDatabases } from '@nocobase/db-testkit';
import type { Knex } from 'knex';
import { expect, it } from 'vitest';

describeIntegrationDatabases('SQL Server enum filtering', (context) => {
  it('seeks the enum index for a selective repository equality filter', async () => {
    const { db } = context;
    const table = context.table('enumIndexRows');
    const index = context.identifier('enum_status_idx');
    await context.builder.createCollection('enumIndexRows', (collection) => {
      collection.increments('id');
      collection.enum('status', { values: ['done', 'queued', 'QUEUED'] });
      collection.text('payload');
      collection.index(['status'], { name: index });
    });
    await db.raw(
      `with digits(n) as (
         select n from (values (0), (1), (2), (3), (4), (5), (6), (7), (8), (9)) as v(n)
       )
       insert into ?? (status, payload)
       select ?, replicate(?, 256)
       from digits a cross join digits b cross join digits c cross join digits d
       cross join (values (0), (1)) as copies(n)`,
      [table, 'done', 'x'],
    );
    await db(table).insert([
      { status: 'queued', payload: 'match' },
      { status: 'QUEUED', payload: 'different case' },
    ]);
    await db.raw('update statistics ?? with fullscan', [table]);

    const queries: { sql: string; bindings: Knex.RawBinding[] }[] = [];
    const capture = (query: (typeof queries)[number]) => {
      if (query.sql.includes('[repository_root].[status]')) queries.push(query);
    };
    db.on('query', capture);
    try {
      const rows = await context.database.repository('enumIndexRows').findMany({
        filter: { status: 'queued' },
        select: (select) => select.fields('payload'),
      });
      expect(rows).toEqual([{ payload: 'match' }]);
    } finally {
      db.off('query', capture);
    }

    expect(queries).toHaveLength(1);
    const [{ sql, bindings }] = queries;
    // Run profiling in the same parameterized batch as the captured query.
    const statement = sql.replace(/@p\d+/g, '?');
    const plan = rawRows(
      await db.raw(
        `set statistics profile on; ${statement}; set statistics profile off`,
        bindings,
      ),
    );
    expect(plan).toContainEqual(
      expect.objectContaining({
        PhysicalOp: 'Index Seek',
        Argument: expect.stringContaining(`[${index}]`),
      }),
    );
  });
});
