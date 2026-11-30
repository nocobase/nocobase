import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const TABLE = 'agModelUsage';

/**
 * Who a model call outside a run was for: an online agent's conversation turn records its agent and the person who
 * talked to it, and the UTC day it happened, so the usage report can count conversations by agent, person and day.
 * Earlier records stay null: nothing is backfilled.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202611300004_ag_model_usage_agent',

  async up({ builder }) {
    const fields = (await builder.getCollection(TABLE))?.fields ?? [];
    const has = (name: string) => fields.some((field) => field.name === name);
    if (!has('agentId'))
      await builder.alterCollection(TABLE, (collection) => {
        collection.string('agentId', { length: 64 }).nullable();
      });
    if (!has('userId'))
      await builder.alterCollection(TABLE, (collection) => {
        collection.string('userId', { length: 64 }).nullable();
      });
    if (!has('day'))
      await builder.alterCollection(TABLE, (collection) => {
        // `YYYY-MM-DD` (UTC) of `createdAt`.
        collection.string('day', { length: 10 }).nullable();
      });
  },

  async down({ builder }) {
    const fields = (await builder.getCollection(TABLE))?.fields ?? [];
    for (const name of ['day', 'userId', 'agentId'])
      if (fields.some((field) => field.name === name))
        await builder.dropField(TABLE, name);
  },
});

export default migration;
