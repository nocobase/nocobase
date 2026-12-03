import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * Where an agent's definition comes from: `config` for a Coding Agent the application's configuration defines
 * (`agents.agents`), written here at boot so its runs, quotas and runtimes' reports have a row; null for one stored
 * before. Existing agents keep null. Nothing looks agents up by it, so it needs no index.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612030001_ag_agent_defined_by',
  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agAgents', (collection) => {
      collection.string('definedBy', { length: 16 }).nullable();
    });
  },
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agAgents', (collection) => {
      collection.dropField('definedBy');
    });
  },
});

export default migration;
