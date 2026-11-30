import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611300003_ag_runner_paused_installed_tools',

  async up({ builder }) {
    const fields = (await builder.getCollection('agRunners'))?.fields ?? [];
    const has = (name: string) => fields.some((field) => field.name === name);
    if (!has('paused'))
      await builder.alterCollection('agRunners', (collection) => {
        // Paused on the web: it takes no new runs or jobs and finishes those it holds.
        collection.boolean('paused').notNull().defaultTo(false);
      });
    if (!has('installedTools'))
      await builder.alterCollection('agRunners', (collection) => {
        // The coding tools whose program it last found on its machine; null when it never reported them.
        collection.json('installedTools').nullable();
      });
  },

  async down({ builder }) {
    const fields = (await builder.getCollection('agRunners'))?.fields ?? [];
    for (const name of ['installedTools', 'paused'])
      if (fields.some((field) => field.name === name))
        await builder.dropField('agRunners', name);
  },
});

export default migration;
