/**
 * The UTC day of each model call outside runs (`agModelUsage.day`), so the usage page charts that use day by day the
 * way `agRunUsage.day` charts runs. Existing rows take the day of their `createdAt`.
 */
import {
  defineMigration,
  type MigrationDefinition,
  type MigrationContext,
} from '@nocobase/db';
import type { Knex } from 'knex';

const TABLE = 'agModelUsage';
const MAX_BINDINGS = 999;
// Each row binds an id and a value in CASE and an id in WHERE.
const BATCH_SIZE = Math.floor(MAX_BINDINGS / 3);

async function backfillDays({
  query,
  connection,
}: MigrationContext): Promise<void> {
  const client = await connection.client<Knex>();
  let cursor: string | undefined;
  for (;;) {
    // Page on the primary key alone: the new column has no statistics yet.
    let batch = query.selectFrom(TABLE).select(['id', 'createdAt', 'day']);
    if (cursor !== undefined) batch = batch.where('id', '>', cursor);
    const rows = await batch.orderBy('id').limit(BATCH_SIZE).execute<{
      id: string;
      createdAt: string | Date;
      day: string | null;
    }>();
    if (rows.length === 0) return;
    const ids: string[] = [];
    const bindings: string[] = ['id'];
    for (const row of rows) {
      if (row.day != null) continue;
      ids.push(row.id);
      bindings.push(row.id, new Date(row.createdAt).toISOString().slice(0, 10));
    }
    if (ids.length > 0) {
      // QueryAdapter has no CASE builder: keep its naming and bind every value through Knex.
      const value = client.raw(
        `case ??${' when ? then ?'.repeat(ids.length)} else cast(null as char(10)) end`,
        bindings,
      );
      const update = query
        .updateTable(TABLE)
        .set({ day: value })
        .where('id', 'in', ids)
        .where('day', 'is', null)
        .compile();
      await client.transaction(async (trx) => {
        await trx.raw(update.sql, update.parameters as Knex.RawBinding[]);
      });
    }
    cursor = rows.at(-1)!.id;
  }
}

const migration: MigrationDefinition = defineMigration({
  name: '202612110001_ag_model_usage_day',
  // Each backfill batch commits on its own, so a large table is never held in one transaction.
  transaction: false,
  async up(context) {
    const { builder } = context;
    // The column may already exist when an earlier attempt stopped during the backfill.
    if (
      !(await builder.getCollection(TABLE))?.fields?.some(
        (field) => field.name === 'day',
      )
    )
      await builder.alterCollection(TABLE, (collection) => {
        collection.string('day', { length: 10 }).nullable();
      });
    await backfillDays(context);
  },

  async down({ builder }) {
    if (
      (await builder.getCollection(TABLE))?.fields?.some(
        (field) => field.name === 'day',
      )
    )
      await builder.dropField(TABLE, 'day');
  },
});

export default migration;
