import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/** When an account was last disabled. Enabling it again keeps the time, so reset links sent before then stay void. */
const migration: MigrationDefinition = defineMigration({
  name: '202612180003_add_user_last_disabled_at',

  async up({ builder, query }: MigrationContext): Promise<void> {
    await builder.alterCollection('user', (collection) => {
      collection.datetime('lastDisabledAt').nullable();
    });
    // An account disabled before this upgrade keeps that time once it is enabled again, so reset links sent before
    // it was disabled stay void. QueryAdapter has no column-assignment expression; bounded batches copy each value.
    let cursor: string | null = null;
    for (;;) {
      let batch = query
        .selectFrom('user')
        .select(['id', 'disabledAt'])
        .where('disabledAt', 'is not', null)
        .orderBy('id')
        .limit(500);
      if (cursor !== null) batch = batch.where('id', '>', cursor);
      const rows = await batch.execute();
      if (rows.length === 0) break;
      for (const row of rows)
        await query
          .updateTable('user')
          .set({ lastDisabledAt: row.disabledAt })
          .where('id', '=', row.id)
          .execute();
      cursor = String(rows.at(-1)!.id);
    }
  },

  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('user', (collection) => {
      collection.dropField('lastDisabledAt');
    });
  },
});

export default migration;
