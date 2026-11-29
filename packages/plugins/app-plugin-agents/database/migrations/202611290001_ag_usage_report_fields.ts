import {
  defineMigration,
  type MigrationDefinition,
  type MigrationContext,
} from '@nocobase/db';
import type { Knex } from 'knex';

const MAX_BINDINGS = 999;
// Each row binds an id and value in CASE and an id in WHERE.
const BATCH_SIZE = Math.floor(MAX_BINDINGS / 3);

async function backfill<T extends { id: string }, V extends string | number>(
  { query, connection }: MigrationContext,
  table: string,
  columns: readonly string[],
  field: string,
  valueType: 'varchar(10)' | 'decimal(19, 0)',
  valueOf: (row: T) => V | null,
): Promise<void> {
  const client = await connection.client<Knex>();
  let cursor: string | undefined;
  for (;;) {
    // Page on the primary key alone. The new column has no statistics yet,
    // and filtering on it can turn each page into a table scan.
    let batch = query.selectFrom(table).select(['id', ...columns, field]);
    if (cursor !== undefined) batch = batch.where('id', '>', cursor);
    const rows = await batch
      .orderBy('id')
      .limit(BATCH_SIZE)
      .execute<T & Record<string, unknown>>();
    if (rows.length === 0) return;

    const ids: string[] = [];
    const caseBindings: (string | number)[] = ['id'];
    for (const row of rows) {
      if (row[field] != null) continue;
      const value = valueOf(row);
      if (value === null) continue;
      ids.push(row.id);
      caseBindings.push(row.id, value);
    }
    if (ids.length > 0) {
      // QueryAdapter has no CASE builder. Keep its table and field naming
      // and bind all data through Knex. A typed ELSE resolves the CASE
      // result even on drivers that cannot infer it from parameters.
      const value = client.raw(
        `case ??${' when ? then ?'.repeat(ids.length)} else cast(null as ${valueType}) end`,
        caseBindings,
      );
      const update = query
        .updateTable(table)
        .set({ [field]: value })
        .where('id', 'in', ids)
        .where(field, 'is', null)
        .compile();
      await client.transaction(async (trx) => {
        await trx.raw(update.sql, update.parameters as Knex.RawBinding[]);
      });
    }
    cursor = rows.at(-1)!.id;
  }
}

const migration: MigrationDefinition = defineMigration({
  name: '202611290001_ag_usage_report_fields',
  // Allow SQLite's schema builder to preserve child rows when it drops a
  // column from the run table. It cannot disable foreign keys inside a transaction.
  transaction: false,
  async up(context) {
    const { builder } = context;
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
      context,
      'agRunUsage',
      ['createdAt'],
      'day',
      'varchar(10)',
      ({ createdAt }: { id: string; createdAt: string | Date }) =>
        new Date(createdAt).toISOString().slice(0, 10),
    );
    await backfill(
      context,
      'agRuns',
      ['startedAt', 'finishedAt'],
      'durationMs',
      'decimal(19, 0)',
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
