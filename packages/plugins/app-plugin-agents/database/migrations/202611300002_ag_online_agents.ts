import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

const AGENTS = 'agAgents';
const BUILTIN_ID = 'online';
const NS = '@nocobase/app-plugin-agents';

/** The built-in assistant's settings when it is created: those of the one online agent before it had a record. */
const BUILTIN_SETTINGS = {
  builtin: true,
  modelService: null,
  model: null,
  allowModelSwitch: true,
  thinking: null,
  webSearch: true,
  attachments: true,
  appData: 'write',
  skills: [],
  openers: [],
};

/**
 * Agents reached over a model API. `onlineSettings` holds what such an agent works with and may use (its model, whether
 * people may switch it, its thinking level, web search, attachments, application data, skills and opening examples);
 * null for every other agent. The one online agent of earlier versions, which had no record and the id `online`,
 * becomes the built-in assistant: a record with that id, following the default chat model as before, enabled and open
 * to everyone. An earlier record with that id (an online agent an early version kept, removed since) is taken over.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202611300002_ag_online_agents',
  async up({ builder, query }: MigrationContext): Promise<void> {
    const fields = (await builder.getCollection(AGENTS))?.fields ?? [];
    if (!fields.some((field) => field.name === 'onlineSettings'))
      await builder.alterCollection(AGENTS, (collection) => {
        collection.json('onlineSettings').nullable();
      });
    const now = new Date();
    const values = {
      name: 'Assistant',
      description:
        'Answers questions and finds and organizes the data in the application.',
      nameText: JSON.stringify({ key: 'agents.builtin.name', ns: NS }),
      descriptionText: JSON.stringify({
        key: 'agents.builtin.description',
        ns: NS,
      }),
      avatar: null,
      type: 'online',
      source: 'online',
      status: 'enabled',
      tool: null,
      model: null,
      modelEntries: JSON.stringify([]),
      instructions: null,
      runnerIds: JSON.stringify([]),
      actions: JSON.stringify([]),
      access: 'everyone',
      ownerUserId: 'system',
      toolPolicy: null,
      chatRoles: null,
      onlineSettings: JSON.stringify(BUILTIN_SETTINGS),
      archivedAt: null,
      deletedAt: null,
      updatedAt: now,
    };
    const existing = await query
      .selectFrom(AGENTS)
      .select(['id', 'revision'])
      .where('id', '=', BUILTIN_ID)
      .executeTakeFirst();
    if (existing)
      await query
        .updateTable(AGENTS)
        .set({ ...values, revision: Number(existing.revision ?? 1) + 1 })
        .where('id', '=', BUILTIN_ID)
        .execute();
    else
      await query
        .insertInto(AGENTS)
        .values({
          id: BUILTIN_ID,
          ...values,
          confirmChanges: 'larger',
          maxConcurrentRuns: 2,
          maxAttempts: 3,
          lastClaimAt: null,
          lastReportedAt: null,
          revision: 1,
          createdAt: now,
        })
        .execute();
  },
  async down({ builder, query }: MigrationContext): Promise<void> {
    const created = await query
      .selectFrom(AGENTS)
      .select('id')
      .where('source', '=', 'online')
      .where('id', '!=', BUILTIN_ID)
      .limit(1)
      .execute();
    if (created.length)
      throw new Error(
        'Online agents other than the built-in assistant must be removed before rolling back this migration.',
      );
    await query.deleteFrom(AGENTS).where('id', '=', BUILTIN_ID).execute();
    await builder.dropField(AGENTS, 'onlineSettings');
  },
});

export default migration;
