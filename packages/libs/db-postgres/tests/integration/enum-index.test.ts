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

    const { rows, plan } = await explainRepositoryRead(context.db, () =>
      context.database.repository('enumIndexRows').findMany({
        filter: { status: 'queued' },
        select: (select) => select.fields('payload'),
      }),
    );
    expect(rows).toEqual([{ payload: 'match' }]);
    expect(plan).toMatch(/Index(?: Only)? Scan/);
    expect(plan).toContain(index);
  });

  it('uses indexed status conditions for the runner queue OR filter', async () => {
    const table = context.table('enumQueueRows');
    const index = context.identifier('enum_runner_status_idx');
    await context.builder.createCollection('enumQueueRows', (collection) => {
      collection.increments('id');
      collection.string('runnerId');
      collection.enum('status', { values: ['done', 'queued', 'running'] });
      collection.text('payload');
      collection.index(['runnerId', 'status'], { name: index });
    });
    await context.db.raw(
      'insert into ?? (runner_id, status, payload) select ?, ?, repeat(?, 256) from generate_series(1, 20000)',
      [table, 'runner-1', 'done', 'x'],
    );
    await context.db(table).insert([
      { runner_id: 'runner-1', status: 'queued' },
      { runner_id: 'runner-1', status: 'running' },
      { runner_id: 'runner-2', status: 'queued' },
    ]);
    await context.db.raw('analyze ??', [table]);

    const { rows, plan } = await explainRepositoryRead(context.db, () =>
      context.database.repository('enumQueueRows').findMany({
        filter: (filter) =>
          filter.and([
            filter.string('runnerId').eq('runner-1'),
            filter.or([
              filter.string('status').eq('queued'),
              filter.string('status').eq('running'),
            ]),
          ]),
        select: (select) => select.fields('status'),
      }),
    );
    expect(rows).toEqual([{ status: 'queued' }, { status: 'running' }]);
    expect(plan).toMatch(/Index(?: Only)? Scan/);
    expect(plan).toContain(index);
    const indexConditions = plan
      .split('\n')
      .filter((line) => line.includes('Index Cond:'))
      .join('\n');
    expect(indexConditions).toContain('runner_id');
    expect(indexConditions).toMatch(/status.*'queued'/);
    expect(indexConditions).toMatch(/status.*'running'/);
  });
});

async function explainRepositoryRead(
  db: Knex,
  read: () => PromiseLike<readonly unknown[]>,
) {
  const queries: { sql: string; bindings: Knex.RawBinding[] }[] = [];
  const capture = (query: (typeof queries)[number]) => {
    if (query.sql.includes('"repository_root"."status"')) queries.push(query);
  };
  db.on('query', capture);
  let rows: readonly unknown[];
  try {
    rows = await read();
  } finally {
    db.off('query', capture);
  }
  expect(queries).toHaveLength(1);
  const [{ sql, bindings }] = queries;
  // The query event has native placeholders. Knex will position them again.
  const plan = rawRows<{ 'QUERY PLAN': string }>(
    await db.raw(`explain ${sql.replace(/\$\d+/g, '?')}`, bindings),
  )
    .map((row) => row['QUERY PLAN'])
    .join('\n');
  return { rows, plan };
}
