import { stringArray } from '../../server/kernel/values.js';
import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import type { DatabaseConnection } from '@nocobase/db';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

const NOW = new Date('2026-10-20T00:00:00.000Z');

describeMigration('202610240020_ag_runner_agents', {
  sources,
  before: async ({ connection }) => {
    for (const [id, type] of [
      ['lead', 'runner'],
      ['assistant', 'online'],
    ] as const)
      await connection.repository('agAgents').createOne({
        values: {
          id,
          name: id,
          type,
          ownerUserId: 'owner',
          createdAt: NOW,
          updatedAt: NOW,
        },
      });
    for (const [id, status] of [
      ['queued-run', 'queued'],
      ['done-run', 'completed'],
    ])
      await connection.repository('agRuns').createOne({
        values: {
          id,
          agentId: 'lead',
          status,
          subjectKind: 'issue',
          subjectId: '1',
          threadScope: 'main',
          actorUserId: 'owner',
          createdAt: NOW,
          updatedAt: NOW,
        },
      });
    await connection.repository('agRunRequests').createOne({
      values: {
        id: 'pending-request',
        agentId: 'lead',
        subjectKind: 'issue',
        subjectId: '1',
        threadScope: 'main',
        responsibleUserId: 'owner',
        requestedByUserId: 'other',
        inputType: 'comment',
        inputActorKind: 'user',
        inputActorId: 'other',
        inputActorName: 'Other',
        inputText: 'Review',
        expiresAt: NOW,
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
    await connection.repository('agChatPreferences').createOne({
      values: { userId: 'owner', defaultAgentId: 'assistant', updatedAt: NOW },
    });
    await connection.repository('agSettings').createOne({
      values: {
        key: 'chat',
        value: {
          defaultAgentId: 'assistant',
          onlineFallbackAgentId: 'assistant',
        },
        updatedAt: NOW,
      },
    });
  },
  up: async ({ connection, expectCollection }) => {
    for (const field of [
      'source',
      'status',
      'tool',
      'model',
      'lastReportedAt',
      'deletedAt',
    ])
      await expectCollection('agAgents').toHaveField(field);
    await expectCollection('agRunners').toHaveField('unavailableModels');
    // Every agent kept so far is removed, its row kept for the names runs show.
    for (const id of ['lead', 'assistant']) {
      const agent = await connection
        .repository('agAgents')
        .findOne({ filter: { id } });
      expect(agent).toMatchObject({ name: id, status: 'disabled' });
      expect(agent?.deletedAt).toBeTruthy();
    }
    expect(
      await connection.repository('agRuns').findOne({
        filter: { id: 'queued-run' },
      }),
    ).toMatchObject({ status: 'cancelled', failureReason: 'cancelled' });
    expect(
      await connection.repository('agRuns').findOne({
        filter: { id: 'done-run' },
      }),
    ).toMatchObject({ status: 'completed' });
    expect(
      await connection.repository('agRunRequests').findOne({
        filter: { id: 'pending-request' },
      }),
    ).toMatchObject({ status: 'withdrawn' });
    expect(
      await connection.repository('agChatPreferences').findOne({
        filter: { userId: 'owner' },
      }),
    ).toMatchObject({ defaultAgentId: null });
    const settings = await connection
      .repository('agSettings')
      .findOne({ filter: { key: 'chat' } });
    const value =
      typeof settings?.value === 'string'
        ? JSON.parse(settings.value)
        : settings?.value;
    expect(value).toEqual({ defaultAgentId: null });
  },
  down: async ({ expectCollection }) => {
    for (const field of ['source', 'status', 'deletedAt'])
      await expectCollection('agAgents').not.toHaveField(field);
    await expectCollection('agRunners').not.toHaveField('unavailableModels');
  },
});

describeMigration('202610240040_ag_discovery_preferences', {
  sources,
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agDiscoveryPreferences').toHaveField('ignored');
    await connection.repository('agDiscoveryPreferences').createOne({
      values: {
        key: 'pi:gpt-6-astra',
        ignored: true,
        revision: 1,
        updatedAt: new Date(),
      },
    });
    expect(
      await connection
        .repository('agDiscoveryPreferences')
        .findOne({ filter: { key: 'pi:gpt-6-astra' } }),
    ).toMatchObject({ ignored: true, revision: 1 });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agDiscoveryPreferences').not.toExist();
  },
});

describeMigration('202610270001_ag_online_agent', {
  sources,
  before: async ({ connection }) => {
    await connection.repository('agConversations').createOne({
      values: {
        id: 'legacy-online',
        userId: 'alice',
        agentId: 'legacy-agent',
        mode: 'online',
        titleSource: 'auto',
        category: 'chat',
        source: 'chat',
        lastMessageAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agConversations').toHaveField('metadata', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agConversations').toHaveField('agentId', {
      type: 'string',
      nullable: false,
    });
    await expectCollection('agChatPreferences').toHaveField('onlineAgent', {
      type: 'json',
      nullable: true,
    });
    const values = {
      id: 'online-default',
      userId: 'alice',
      mode: 'online',
      titleSource: 'auto',
      category: 'chat',
      source: 'chat',
      lastMessageAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    // Use Query so this verifies the database default, independently of Repository default insertion.
    await connection.query
      .insertInto('agConversations')
      .values(values)
      .execute();
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: values.id } }),
    ).toMatchObject({ agentId: '0' });
    await connection.query
      .deleteFrom('agConversations')
      .where('id', '=', values.id)
      .execute();
    const row = await connection
      .repository('agConversations')
      .findOne({ filter: { id: 'legacy-online' } });
    expect(row).toMatchObject({
      id: 'legacy-online',
      agentId: 'legacy-agent',
      metadata: null,
    });
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('agConversations').not.toHaveField('metadata');
    await expectCollection('agConversations').toHaveField('agentId', {
      type: 'string',
      nullable: false,
    });
    expect(
      (
        await connection
          .repository('agConversations')
          .findOne({ filter: { id: 'legacy-online' } })
      )?.agentId,
    ).toBe('legacy-agent');
  },
});

const migration = '202610290001_ag_repair_runner_agents';
const now = '2026-10-22T00:00:00.000Z';

describeMigration(migration, {
  sources,
  before: async ({ connection }) => {
    for (const [
      id,
      source,
      status,
      tool,
      model,
      modelEntries,
      archivedAt,
      deletedAt,
    ] of [
      [
        'deleted-runner',
        'runner',
        'enabled',
        'claude',
        'claude-sonnet-5',
        [{ tool: 'claude', model: 'claude-sonnet-5', effort: 'high' }],
        null,
        now,
      ],
      [
        'archived-runner',
        'runner',
        'disabled',
        'codex',
        'gpt-5-codex',
        [{ tool: 'codex', model: 'gpt-5-codex', effort: 'xhigh' }],
        now,
        null,
      ],
      ['empty-runner', 'runner', 'pending', 'claude', null, [], null, null],
      [
        'combined-runner',
        'runner',
        'disabled',
        'pi',
        'claude-sonnet-5',
        [],
        now,
        now,
      ],
      ['archived-system', 'system', 'enabled', null, null, [], now, null],
      ['archived-legacy', null, 'disabled', null, null, [], now, now],
    ] as const) {
      await connection.repository('agAgents').createOne({
        values: {
          id,
          name: `Keep ${id}`,
          description: `Description for ${id}`,
          type: 'runner',
          source,
          status,
          tool,
          model,
          modelEntries,
          instructions: `Instructions for ${id}`,
          ownerUserId: 'system',
          archivedAt,
          deletedAt,
          createdAt: now,
          updatedAt: now,
        },
      });
    }
    await connection.repository('agAgentChanges').createOne({
      values: {
        id: 'prior-history',
        agentId: 'deleted-runner',
        revision: 1,
        action: 'created',
        actorUserId: null,
        changes: [],
        createdAt: now,
      },
    });
  },
  up: async ({ connection }) => {
    const agents = connection.repository('agAgents');
    expect(
      await agents.findOne({ filter: { id: 'deleted-runner' } }),
    ).toMatchObject({
      status: 'enabled',
      deletedAt: null,
      archivedAt: null,
      modelEntries: [
        { tool: 'claude', model: 'claude-sonnet-5', effort: 'high' },
      ],
    });
    expect(
      await agents.findOne({ filter: { id: 'archived-runner' } }),
    ).toMatchObject({
      status: 'disabled',
      deletedAt: null,
      archivedAt: null,
      modelEntries: [{ tool: 'codex', model: 'gpt-5-codex', effort: 'xhigh' }],
    });
    expect(
      await agents.findOne({ filter: { id: 'empty-runner' } }),
    ).toMatchObject({
      status: 'pending',
      modelEntries: [{ tool: 'claude', model: null, effort: 'medium' }],
    });
    expect(
      await agents.findOne({ filter: { id: 'combined-runner' } }),
    ).toMatchObject({
      status: 'disabled',
      deletedAt: null,
      archivedAt: null,
      modelEntries: [
        { tool: 'pi', model: 'claude-sonnet-5', effort: 'medium' },
      ],
    });
    expect(
      await agents.findOne({ filter: { id: 'archived-system' } }),
    ).toMatchObject({ status: 'enabled', archivedAt: expect.anything() });
    expect(
      await agents.findOne({ filter: { id: 'archived-legacy' } }),
    ).toMatchObject({
      status: 'disabled',
      archivedAt: expect.anything(),
      deletedAt: expect.anything(),
    });
    expect(
      await connection
        .repository('agAgentChanges')
        .findMany({ filter: { agentId: 'deleted-runner' } }),
    ).toHaveLength(1);
  },
  down: async ({ connection }) => {
    // Rolling back the release leaves repaired data and every original status in place.
    expect(
      await connection
        .repository('agAgents')
        .findOne({ filter: { id: 'combined-runner' } }),
    ).toMatchObject({
      status: 'disabled',
      archivedAt: null,
      deletedAt: null,
      modelEntries: [
        { tool: 'pi', model: 'claude-sonnet-5', effort: 'medium' },
      ],
    });
  },
});

interface Grant {
  readonly resource: { readonly type: string; readonly id: string };
  readonly actions: readonly { readonly action: string }[];
}

const settings = (id: string, ...actions: string[]): Grant => ({
  resource: { type: 'settings', id },
  actions: actions.map((action) => ({ action })),
});
const page = (id: string): Grant => ({
  resource: { type: 'page', id },
  actions: [{ action: 'access' }],
});

const SETS: Record<string, readonly Grant[]> = {
  'agent-reader': [settings('agents.agents', 'read'), page('agents')],
  'agent-manager': [settings('agents.agents', 'read', 'manage')],
  'usage-reader': [page('usage'), settings('agents.prices', 'manage')],
  'usage-only': [page('usage')],
  'price-reader': [page('usage'), settings('agents.prices', 'read')],
  unrelated: [settings('agents.runners', 'read'), page('runtimes')],
  'already-upgraded': [
    settings('agents.agents', 'read'),
    settings('agents.skills', 'read'),
  ],
};

async function grantsOf(
  connection: DatabaseConnection,
): Promise<Record<string, { grants: Grant[]; revision: string }>> {
  const rows = await connection.query
    .selectFrom('authorizationPermissionSets')
    .select(['key', 'grants', 'revision'])
    .execute();
  return Object.fromEntries(
    rows.map((row) => [
      row.key as string,
      {
        grants: (typeof row.grants === 'string'
          ? JSON.parse(row.grants)
          : row.grants) as Grant[],
        revision: row.revision as string,
      },
    ]),
  );
}

const actions = (grants: readonly Grant[], type: string, id: string) =>
  grants
    .filter((grant) => grant.resource.type === type && grant.resource.id === id)
    .flatMap((grant) => grant.actions.map((entry) => entry.action))
    .sort();

describeMigration('202611210001_ag_settings_grants', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-authorization',
      directory: path.resolve(
        import.meta.dirname,
        '../../../app-plugin-authorization/database/migrations',
      ),
    },
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    for (const [key, grants] of Object.entries(SETS))
      await connection.query
        .insertInto('authorizationPermissionSets')
        .values({
          id: key,
          key,
          title: null,
          grants: JSON.stringify(grants),
          revision: 'before',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();
  },
  up: async ({ connection }) => {
    const sets = await grantsOf(connection);
    // Skills follow agents at the same actions.
    expect(
      actions(sets['agent-reader'].grants, 'settings', 'agents.skills'),
    ).toEqual(['read']);
    expect(
      actions(sets['agent-manager'].grants, 'settings', 'agents.skills'),
    ).toEqual(['manage', 'read']);
    // Opening the usage page becomes reading usage, added to the prices grant the set holds.
    expect(
      actions(sets['usage-reader'].grants, 'settings', 'agents.prices'),
    ).toEqual(['manage', 'read']);
    expect(
      sets['usage-reader'].grants.filter(
        (grant) => grant.resource.id === 'agents.prices',
      ),
    ).toHaveLength(1);
    expect(
      actions(sets['usage-only'].grants, 'settings', 'agents.prices'),
    ).toEqual(['read']);
    expect(sets['price-reader']).toEqual({
      grants: SETS['price-reader'],
      revision: 'before',
    });
    // The page grants stay; sets with nothing to add are left alone, revision included.
    expect(
      actions(sets['already-upgraded'].grants, 'settings', 'agents.skills'),
    ).toEqual(['read']);
    expect(actions(sets['agent-reader'].grants, 'page', 'agents')).toEqual([
      'access',
    ]);
    expect(sets.unrelated).toEqual({
      grants: SETS.unrelated,
      revision: 'before',
    });
    expect(sets['agent-reader'].revision).not.toBe('before');
  },
  down: async ({ connection }) => {
    const sets = await grantsOf(connection);
    for (const key of ['agent-reader', 'agent-manager', 'already-upgraded'])
      expect(actions(sets[key].grants, 'settings', 'agents.skills')).toEqual(
        [],
      );
    expect(
      actions(sets['agent-manager'].grants, 'settings', 'agents.agents'),
    ).toEqual(['manage', 'read']);
    expect(sets.unrelated.grants).toEqual(SETS.unrelated);
    // Only the prices read it added goes: what a set held before stays as it was.
    expect(sets['usage-only'].grants).toEqual(SETS['usage-only']);
    expect(sets['usage-reader'].grants).toEqual(SETS['usage-reader']);
    expect(sets['price-reader'].grants).toEqual(SETS['price-reader']);
    expect(
      await connection.query
        .selectFrom('agSettings')
        .select(['key'])
        .where('key', '=', '202611210001_ag_settings_grants')
        .execute(),
    ).toEqual([]);
  },
});

describeMigration('202612130003_agent_access', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-authorization',
      directory: path.resolve(
        import.meta.dirname,
        '../../../app-plugin-authorization/database/migrations',
      ),
    },
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    for (const [key, grants] of Object.entries(SETS))
      await connection.query
        .insertInto('authorizationPermissionSets')
        .values({
          id: key,
          key,
          title: null,
          grants: JSON.stringify(grants),
          revision: 'before',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .execute();

    await connection.repository('agAgents').createOne({
      values: {
        id: 'assistant',
        name: 'Assistant',
        type: 'runner',
        source: 'runner',
        ownerUserId: 'owner',
        actions: [
          'agents.agents/edit.related',
          'agents.services/manage',
          'agents.skills/manage',
          'other/read',
        ],
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
  },
  up: async ({ connection }) => {
    const sets = await grantsOf(connection);
    expect(
      actions(sets['agent-manager'].grants, 'resource', 'agents.agents'),
    ).toEqual(['manage', 'read']);
    expect(
      actions(sets['agent-manager'].grants, 'page', 'settings.agents'),
    ).toEqual(['access']);
    expect(
      actions(sets['usage-reader'].grants, 'page', 'settings.usage'),
    ).toEqual([]);
    expect(
      stringArray(
        (
          await connection
            .repository('agAgents')
            .findOne({ filter: { id: 'assistant' } })
        )?.actions,
      ),
    ).toEqual([
      'agents.workspace/edit.related',
      'agents.skills/manage',
      'other/read',
    ]);
  },
  down: async ({ connection }) => {
    expect((await grantsOf(connection))['agent-manager'].grants).toEqual(
      SETS['agent-manager'],
    );
    expect(
      stringArray(
        (
          await connection
            .repository('agAgents')
            .findOne({ filter: { id: 'assistant' } })
        )?.actions,
      ),
    ).toEqual([
      'agents.agents/edit.related',
      'agents.services/manage',
      'agents.skills/manage',
      'other/read',
    ]);
  },
});

describeMigration('202612150001_ag_agent_action_scope', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    await connection.repository('agAgents').createOne({
      values: {
        id: 'legacy-agent',
        name: 'Legacy',
        type: 'runner',
        source: 'runner',
        ownerUserId: 'owner',
        actions: ['crm.deals/view'],
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
  },
  up: async ({ connection }) => {
    const legacy = await connection
      .repository('agAgents')
      .findOne({ filter: { id: 'legacy-agent' } });
    expect(legacy).toBeTruthy();
    expect(legacy?.actionScope ?? null).toBeNull();
    await connection.repository('agAgents').updateMany({
      filter: { id: 'legacy-agent' },
      values: { actionScope: 'caller_business' },
    });
    const updated = await connection
      .repository('agAgents')
      .findOne({ filter: { id: 'legacy-agent' } });
    expect(updated?.actionScope).toBe('caller_business');
    await connection.repository('agAgents').updateMany({
      filter: { id: 'legacy-agent' },
      values: { actionScope: null },
    });
  },
  down: async ({ connection }) => {
    const legacy = await connection
      .repository('agAgents')
      .findOne({ filter: { id: 'legacy-agent' } });
    expect(legacy).toBeTruthy();
    expect(
      Object.hasOwn(legacy as Record<string, unknown>, 'actionScope'),
    ).toBe(false);
  },
});

const resource = (id: string, ...names: string[]): Grant => ({
  resource: { type: 'resource', id },
  actions: names.map((action) => ({ action })),
});
const oldUse = resource('agents.mcp', 'use');
const use = resource('agents.mcpClient', 'use');
const read = resource('agents.mcp', 'read');
const configure = resource('agents.mcp', 'read', 'manage');
const oldRoles = {
  client: [oldUse],
  viewer: [read],
  manager: [page('settings.mcp'), configure],
  combined: [resource('agents.mcp', 'read', 'use', 'manage')],
  'system-key-service': [oldUse],
};
const oldKeys = {
  personal: [resource('agents.mcp', 'read', 'use')],
  system: [oldUse],
  reader: [read],
};
async function keyGrants(connection: DatabaseConnection) {
  const rows = await connection.query
    .selectFrom('apikey')
    .select(['id', 'permissions'])
    .execute();
  return Object.fromEntries(
    rows.map(({ id, permissions }) => [id, JSON.parse(String(permissions))]),
  );
}

describeMigration('202612170001_ag_mcp_client_access', {
  sources: [
    ...sources,
    ...['authorization', 'api-keys'].map((plugin) => ({
      packageName: '@nocobase/app-plugin-' + plugin,
      directory: path.resolve(
        import.meta.dirname,
        '../../../app-plugin-' + plugin + '/database/migrations',
      ),
    })),
  ],
  before: async ({ connection }) => {
    const { query } = connection;
    const dates = { createdAt: NOW, updatedAt: NOW };
    for (const [key, grants] of Object.entries(oldRoles))
      await query
        .insertInto('authorizationPermissionSets')
        .values({
          ...dates,
          id: key,
          key,
          grants: JSON.stringify(grants),
          revision: 'before',
        })
        .execute();
    for (const [id, grants] of Object.entries(oldKeys))
      await query
        .insertInto('apikey')
        .values({
          ...dates,
          id,
          key: 'unused-' + id,
          referenceId: id === 'system' ? 'service' : 'user',
          permissions: JSON.stringify({ $v: '2', grants }),
        })
        .execute();
    await query
      .insertInto('apiKeySystemKeys')
      .values({ ...dates, identityId: 'service', keyId: 'system' })
      .execute();
  },
  up: async ({ connection }) => {
    const roles = await grantsOf(connection);
    expect(roles.client.grants).toEqual([use]);
    expect(roles.combined.grants).toEqual([configure, use]);
    expect(roles.viewer).toEqual({
      grants: oldRoles.viewer,
      revision: 'before',
    });
    expect(roles.manager).toEqual({
      grants: oldRoles.manager,
      revision: 'before',
    });
    expect(roles['system-key-service'].grants).toEqual([use]);
    expect(await keyGrants(connection)).toEqual({
      personal: { $v: '2', grants: [read, use] },
      system: { $v: '2', grants: [use] },
      reader: { $v: '2', grants: [read] },
    });
  },
  down: async ({ connection }) => {
    const roles = await grantsOf(connection);
    for (const [key, grants] of Object.entries(oldRoles))
      expect(roles[key].grants).toEqual(grants);
    const keys = await keyGrants(connection);
    for (const [id, grants] of Object.entries(oldKeys))
      expect(keys[id]).toEqual({ $v: '2', grants });
  },
});
