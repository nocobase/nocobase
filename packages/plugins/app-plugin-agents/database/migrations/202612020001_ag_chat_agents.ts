import { createHash } from 'node:crypto';

import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

// Chat Agents: a model service's chat model becomes an agent people pick in chat (`source` `service`), where the
// panel used to offer every model of every enabled service. So that nobody loses a model they chatted with, this adds
// one Chat Agent, enabled and open to everyone, for each chat model of each enabled service. Its id is fixed by the
// service and model (`chat-<hash>`), the same id the application gives one added later, so a model that already has
// one is left alone and running this twice adds nothing.
//
// No column changes: `agAgents` has held online agents (`type` `online`, `modelEntries` `[{ modelService, model,
// effort }]`) since it was created. Conversations are not touched: an online conversation keeps naming its model,
// and the application finds its Chat Agent by it.
//
// `down` removes the Chat Agents this added and their history, unless someone changed them since.
//
// Self-contained on purpose: nothing is imported from server/ or shared/.

function chatAgentId(modelService: string, model: string): string {
  const hash = createHash('sha256')
    .update(`${modelService}\u0000${model}`)
    .digest('hex')
    .slice(0, 24);
  return `chat-${hash}`;
}

function parse(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

const enabled = (value: unknown): boolean =>
  value === true || value === 1 || value === '1' || value === 'true';

const migration: MigrationDefinition = defineMigration({
  name: '202612020001_ag_chat_agents',

  async up({ query }: MigrationContext): Promise<void> {
    const services = await query
      .selectFrom('agModelServices')
      .select(['name', 'title', 'enabled', 'models'])
      .orderBy('sort')
      .orderBy('name')
      .execute();
    const now = new Date().toISOString();
    for (const service of services) {
      if (!enabled(service.enabled)) continue;
      const models = parse(service.models);
      for (const raw of Array.isArray(models) ? (models as unknown[]) : []) {
        if (!raw || typeof raw !== 'object') continue;
        const model = raw as Record<string, unknown>;
        if (typeof model.value !== 'string' || !model.value) continue;
        if (model.kind !== undefined && model.kind !== 'chat') continue;
        const id = chatAgentId(String(service.name), model.value);
        const exists = await query
          .selectFrom('agAgents')
          .select(['id'])
          .where('id', '=', id)
          .executeTakeFirst();
        if (exists) continue;
        const label =
          typeof model.label === 'string' && model.label
            ? model.label
            : model.value;
        await query
          .insertInto('agAgents')
          .values({
            id,
            name: `${String(service.title)} · ${label}`.slice(0, 200),
            description: null,
            nameText: null,
            descriptionText: null,
            avatar: null,
            type: 'online',
            source: 'service',
            status: 'enabled',
            tool: null,
            model: model.value,
            modelEntries: JSON.stringify([
              {
                modelService: String(service.name),
                model: model.value,
                effort: null,
                webSearch: true,
              },
            ]),
            instructions: null,
            runnerIds: JSON.stringify([]),
            actions: JSON.stringify([]),
            confirmChanges: 'larger',
            access: 'everyone',
            ownerUserId: 'system',
            maxConcurrentRuns: 100,
            maxAttempts: 3,
            toolPolicy: null,
            chatRoles: null,
            lastClaimAt: null,
            lastReportedAt: null,
            archivedAt: null,
            deletedAt: null,
            revision: 1,
            createdAt: now,
            updatedAt: now,
          })
          .execute();
        await query
          .insertInto('agAgentChanges')
          .values({
            id: `${id}-added`,
            agentId: id,
            revision: 1,
            action: 'created',
            actorUserId: null,
            changes: JSON.stringify([]),
            createdAt: now,
          })
          .execute();
      }
    }
  },

  async down({ query }: MigrationContext): Promise<void> {
    const added = await query
      .selectFrom('agAgentChanges')
      .select(['agentId'])
      .where('id', 'like', 'chat-%-added')
      .execute();
    const ids = added.map((row) => String(row.agentId));
    if (ids.length === 0) return;
    const untouched = (
      await query
        .selectFrom('agAgents')
        .select(['id'])
        .where('id', 'in', ids)
        .where('revision', '=', 1)
        .execute()
    ).map((row) => String(row.id));
    if (untouched.length === 0) return;
    await query
      .deleteFrom('agAgentChanges')
      .where('agentId', 'in', untouched)
      .execute();
    await query.deleteFrom('agAgents').where('id', 'in', untouched).execute();
  },
});

export default migration;
