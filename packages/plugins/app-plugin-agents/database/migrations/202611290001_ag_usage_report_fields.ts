import {
  defineMigration,
  type MigrationDefinition,
  type QueryAdapter,
} from '@nocobase/db';

const BATCH_SIZE = 250;

async function backfill<T extends { id: string }, V extends string | number>(
  query: QueryAdapter,
  table: string,
  columns: readonly string[],
  field: string,
  valueOf: (row: T) => V | null,
): Promise<void> {
  let cursor: string | undefined;
  for (;;) {
    let batch = query
      .selectFrom(table)
      .select(['id', ...columns])
      .where(field, 'is', null);
    if (cursor !== undefined) batch = batch.where('id', '>', cursor);
    const rows: T[] = await batch.orderBy('id').limit(BATCH_SIZE).execute<T>();
    if (rows.length === 0) return;

    const byValue = new Map<V, string[]>();
    for (const row of rows) {
      const value = valueOf(row);
      if (value === null) continue;
      const ids = byValue.get(value) ?? [];
      ids.push(row.id);
      byValue.set(value, ids);
    }
    for (const [value, ids] of byValue)
      await query
        .updateTable(table)
        .set({ [field]: value })
        .where('id', 'in', ids)
        .execute();
    cursor = rows.at(-1)!.id;
  }
}

const migration: MigrationDefinition = defineMigration({
  name: '202611290001_ag_usage_report_fields',
  // Allow SQLite's schema builder to preserve child rows when it drops a
  // column from the run table. It cannot disable foreign keys inside a transaction.
  transaction: false,
  async up({ builder, query }) {
    // DDL may already have finished before an interrupted backfill.
    if (
      !(await builder.getCollection('agRunUsage'))?.fields?.some(
        (field) => field.name === 'day',
      )
    )
      await builder.alterCollection('agRunUsage', (collection) => {
        collection.string('day', { length: 10 }).nullable();
      });
    if (
      !(await builder.getCollection('agRuns'))?.fields?.some(
        (field) => field.name === 'durationMs',
      )
    )
      await builder.alterCollection('agRuns', (collection) => {
        collection.bigInt('durationMs').nullable();
      });
    await backfill(
      query,
      'agRunUsage',
      ['createdAt'],
      'day',
      ({ createdAt }: { id: string; createdAt: string | Date }) =>
        new Date(createdAt).toISOString().slice(0, 10),
    );
    await backfill(
      query,
      'agRuns',
      ['startedAt', 'finishedAt'],
      'durationMs',
      ({
        startedAt,
        finishedAt,
      }: {
        id: string;
        startedAt: string | Date | null;
        finishedAt: string | Date | null;
      }) =>
        startedAt && finishedAt
          ? Math.max(
              0,
              new Date(finishedAt).getTime() - new Date(startedAt).getTime(),
            )
          : null,
    );
  },

  async down({ builder }) {
    if (
      (await builder.getCollection('agRuns'))?.fields?.some(
        (field) => field.name === 'durationMs',
      )
    )
      await builder.dropField('agRuns', 'durationMs');
    if (
      (await builder.getCollection('agRunUsage'))?.fields?.some(
        (field) => field.name === 'day',
      )
    )
      await builder.dropField('agRunUsage', 'day');
  },
});

export default migration;
