import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * Agents that answer through a model service rather than a runner (`agOnlineAgents`): a name, instructions, a model
 * (null: the default chat model), what they may do (`capabilities`: `{ webSearch, attachments, appData }`), the skills
 * they read (`skillIds`) and who may chat with them (`chatRoles`). The online agent conversations always had (`online`)
 * becomes the built-in one, `builtIn`, kept under that id so every conversation and preference naming it still does:
 * it may be renamed and given another model, never deleted.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202611290003_ag_online_agents',

  async up({ builder, query }: MigrationContext): Promise<void> {
    await builder.createCollection('agOnlineAgents', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('name', { length: 200 }).notNull();
      collection.text('description').nullable();
      collection.text('instructions').nullable();
      collection.string('modelService', { length: 64 }).nullable();
      collection.string('model', { length: 200 }).nullable();
      collection.json('capabilities').nullable();
      collection.json('skillIds').nullable();
      collection.json('chatRoles').nullable();
      collection.boolean('builtIn').notNull().defaultTo(false);
      collection.boolean('enabled').notNull().defaultTo(true);
      collection.integer('revision').notNull().defaultTo(1);
      collection.string('createdById', { length: 64 }).nullable();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
    });
    const now = new Date().toISOString();
    await query
      .insertInto('agOnlineAgents')
      .values({
        id: 'online',
        name: 'Assistant',
        description: null,
        instructions: null,
        modelService: null,
        model: null,
        capabilities: null,
        skillIds: null,
        chatRoles: null,
        builtIn: true,
        enabled: true,
        revision: 1,
        createdById: null,
        createdAt: now,
        updatedAt: now,
      })
      .execute();
  },

  async down({ builder }: MigrationContext): Promise<void> {
    await builder.dropCollection('agOnlineAgents');
  },
});

export default migration;
