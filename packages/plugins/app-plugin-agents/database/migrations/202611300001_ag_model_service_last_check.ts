import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611300001_ag_model_service_last_check',

  async up({ builder }) {
    const fields =
      (await builder.getCollection('agModelServices'))?.fields ?? [];
    const has = (name: string) => fields.some((field) => field.name === name);
    if (!has('lastCheckedAt'))
      await builder.alterCollection('agModelServices', (collection) => {
        // When a person last tested the service's connection, or a run last found its key rejected; null: never.
        collection.datetimeTz('lastCheckedAt').nullable();
      });
    if (!has('lastCheckError'))
      await builder.alterCollection('agModelServices', (collection) => {
        // What the provider said at that time; null when it answered.
        collection.string('lastCheckError', { length: 500 }).nullable();
      });
  },

  async down({ builder }) {
    const fields =
      (await builder.getCollection('agModelServices'))?.fields ?? [];
    for (const name of ['lastCheckError', 'lastCheckedAt'])
      if (fields.some((field) => field.name === name))
        await builder.dropField('agModelServices', name);
  },
});

export default migration;
