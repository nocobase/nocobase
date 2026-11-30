import { rawRows } from '@nocobase/db';
import { describeIntegrationDatabases } from '@nocobase/db-testkit';
import type { Knex } from 'knex';
import { expect, it } from 'vitest';

describeIntegrationDatabases('PostgreSQL enum filtering', (context) => {
  it('uses the enum index for a selective repository equality filter', async () => {
    const table = context.table('enumIndexRows');
    const index = context.identifier('enum_status_idx');
    await context.builder.createCollection('enumIndexRows', (collection) => {
      collection.increments('id');
      collection.enum('status', { values: ['done', 'queued', 'QUEUED'] });
      collection.text('payload');
      collection.index(['status'], { name: index });
    });
    await context.db.raw(
      'insert into ?? (status, payload) select ?, repeat(?, 256) from generate_series(1, 20000)',
      [table, 'done', 'x'],
    );
    await context.db(table).insert([
      { status: 'queued', payload: 'match' },
      { status: 'QUEUED', payload: 'different case' },
    ]);
    await context.db.raw('analyze ??', [table]);

    const queries: { sql: string; bindings: Knex.RawBinding[] }[] = [];
    const capture = (query: (typeof queries)[number]) => {
      if (query.sql.includes('"repository_root"."status"')) queries.push(query);
    };
    context.db.on('query', capture);
    try {
      const rows = await context.database.repository('enumIndexRows').findMany({
        filter: { status: 'queued' },
        select: (select) => select.fields('payload'),
      });
      expect(rows).toEqual([{ payload: 'match' }]);
    } finally {
      context.db.off('query', capture);
    }

    expect(queries).toHaveLength(1);
    const [{ sql, bindings }] = queries;
    // The query event sees PostgreSQL's positioned binding after Knex compiles it.
    const plan = rawRows<{ 'QUERY PLAN': string }>(
      await context.db.raw(`explain ${sql.replace('$1', '?')}`, bindings),
    )
      .map((row) => row['QUERY PLAN'])
      .join('\n');
    expect(plan).toMatch(/Index Scan|Bitmap Index Scan/);
    expect(plan).toContain(index);
  });
});
