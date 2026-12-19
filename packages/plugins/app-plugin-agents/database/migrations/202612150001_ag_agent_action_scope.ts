import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * How an agent's permitted business actions are bounded: `caller_business` (follows the waking user's non-settings,
 * non-human-only business actions dynamically) or `custom` (intersects the agent's saved `actions` list with the
 * waking user's permissions). Existing agents keep null, which reads as `custom` to preserve their saved actions.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612150001_ag_agent_action_scope',
  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agAgents', (collection) => {
      collection.string('actionScope', { length: 32 }).nullable();
    });
  },
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agAgents', (collection) => {
      collection.dropField('actionScope');
    });
  },
});

export default migration;
