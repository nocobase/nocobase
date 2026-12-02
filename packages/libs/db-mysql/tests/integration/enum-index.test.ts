import { rawRows } from '@nocobase/db';
import { describeIntegrationDatabases } from '@nocobase/db-testkit';
import type { Knex } from 'knex';
import { expect, it } from 'vitest';

describeIntegrationDatabases('MySQL enum filtering', (context) => {
  it('uses the enum index for a selective repository equality filter', async () => {
    const { db } = context;
    const table = context.table('enumIndexRows');
    const index = context.identifier('enum_status_idx');
    await context.builder.createCollection('enumIndexRows', (collection) => {
      collection.increments('id');
      collection.enum('status', { values: ['done', 'queued', 'QUEUED'] });
      collection.text('payload');
      collection.index(['status'], { name: index });
    });
    const common = { status: 'done', payload: 'x'.repeat(256) };
    await db.batchInsert(
      table,
      Array.from({ length: 20_000 }, () => common),
    );
    await db(table).insert([
      { status: 'queued', payload: 'match' },
      { status: 'QUEUED', payload: 'different case' },
    ]);
    await db.raw('analyze table ??', [table]);

    const queries: { sql: string; bindings: Knex.RawBinding[] }[] = [];
    const capture = (query: (typeof queries)[number]) => {
      if (query.sql.includes('`repository_root`.`status`')) queries.push(query);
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
    const plan = rawRows(await db.raw(`explain ${sql}`, bindings));
    expect(plan).toContainEqual(
      expect.objectContaining({ key: index, type: 'ref' }),
    );
  });
});
