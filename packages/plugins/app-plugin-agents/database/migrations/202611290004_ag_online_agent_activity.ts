import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * What an agent answering through a model service did and how it changed, for its page's "Conversations and usage" and
 * "Change history" tabs:
 *
 * - `agModelUsage.agentId`: the agent a native online turn answered as (`online` for the built-in one); null for every
 *   other call and for every turn recorded before this, which the tab then leaves out.
 * - `agOnlineAgentChanges`: who changed which of its fields and when, a row per save, removed with the agent.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202611290004_ag_online_agent_activity',

  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('agModelUsage', (collection) => {
      collection.string('agentId', { length: 64 }).nullable();
      collection.index(['agentId', 'createdAt'], {
        name: 'ag_model_usage_agent_created',
      });
    });
    await builder.createCollection('agOnlineAgentChanges', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('agentId', { length: 64 }).notNull();
      // The agent's revision after the change.
      collection.integer('revision').notNull();
      // created | updated | enabled | disabled | restored
      collection.string('action', { length: 32 }).notNull();
      collection.string('actorUserId', { length: 64 }).nullable();
      // [{ field, before, after }]
      collection.json('changes').notNull().defaultTo([]);
      collection.datetimeTz('createdAt').notNull();
      collection.index(['agentId', 'createdAt']);
      collection
        .belongsTo('agent', 'agOnlineAgents')
        .targetKey('id')
        .foreignKey('agentId')
        .constraints(true)
        .onDelete('cascade');
    });
  },

  async down({ builder }: MigrationContext): Promise<void> {
    await builder.dropCollection('agOnlineAgentChanges');
    await builder.dropIndex('agModelUsage', 'ag_model_usage_agent_created');
    await builder.alterCollection('agModelUsage', (collection) => {
      collection.dropField('agentId');
    });
  },
});

export default migration;
