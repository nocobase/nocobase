import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

describeMigration('202610070001_ag_create_chat_attachments', {
  sources,
  up: async ({ expectCollection }) => {
    const files = expectCollection('agChatAttachments');
    await files.toExist();
    for (const field of [
      'id',
      'disk',
      'key',
      'filename',
      'ext',
      'mimeType',
      'size',
      'uploaderId',
      'createdAt',
      'updatedAt',
    ])
      await files.toHaveField(field, { nullable: false });
    await files.toHaveField('conversationId', { nullable: true });
    await files.toHaveField('messageId', { nullable: true });
    await files.toHaveIndex(['conversationId', 'messageId']);
    await files.toHaveIndex(['uploaderId', 'createdAt']);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agChatAttachments').not.toExist();
  },
});

describeMigration('202610250001_ag_comment_runner_consent', {
  sources,
  up: async ({ expectCollection }) => {
    for (const name of ['agRuns', 'agRunRequests']) {
      await expectCollection(name).toHaveIndex(['commentRootRunId', 'status']);
      await expectCollection(name).toHaveField('commentRootRunId', {
        nullable: true,
      });
      await expectCollection(name).toHaveField('commentOwnerKey', {
        nullable: true,
      });
    }
    await expectCollection('agRuns').toHaveField('commentExecution', {
      nullable: true,
    });
    await expectCollection('agRunRequests').toHaveField('purpose', {
      nullable: true,
    });
    await expectCollection('agRunRequests').toHaveField('commentRunId', {
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveField('commentRootRunId');
    await expectCollection('agRunRequests').not.toHaveField('commentRootRunId');
  },
});

const legacy = {
  id: 'legacy-chat',
  userId: 'alice',
  agentId: '0',
  mode: 'online',
  titleSource: 'auto',
  category: 'chat',
  source: 'panel',
  lastMessageAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};
describeMigration('202610270002_ag_chat_list_visibility', {
  sources,
  before: async ({ connection }) => {
    await connection
      .repository('agConversations')
      .createOne({ values: legacy });
  },
  up: async ({ connection, expectCollection }) => {
    const field = (
      await connection.collections.get('agConversations')
    )?.fields.find((item) => item.name === 'showInChatList');
    expect(field).toMatchObject({ type: 'boolean', nullable: false });
    // Metadata preserves the dialect's SQL default literal (for example 1 or true).
    expect(['1', 'true']).toContain(
      String(field?.defaultValue).replace(/[()']/gu, '').toLowerCase(),
    );
    await expectCollection('agConversations').toHaveField('showInChatList', {
      type: 'boolean',
      nullable: false,
    });
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: legacy.id } }),
    ).toMatchObject({ showInChatList: true, category: 'chat' });
    // Query verifies the physical default independently from Repository defaults.
    await connection.query
      .insertInto('agConversations')
      .values({ ...legacy, id: 'default-visible' })
      .execute();
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: 'default-visible' } }),
    ).toMatchObject({ showInChatList: true });
    await connection.repository('agConversations').updateMany({
      filter: { id: 'default-visible' },
      values: { showInChatList: false },
    });
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: 'default-visible' } }),
    ).toMatchObject({ showInChatList: false });
    await connection.query
      .deleteFrom('agConversations')
      .where('id', '=', 'default-visible')
      .execute();
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('agConversations').not.toHaveField('showInChatList');
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: legacy.id } }),
    ).toMatchObject({ category: 'chat', userId: 'alice' });
  },
});

const legacyWithoutRunnerAttention = {
  id: 'legacy-chat',
  userId: 'alice',
  agentId: 'agent-1',
  mode: 'runner',
  titleSource: 'auto',
  category: 'chat',
  source: 'panel',
  lastSeq: 3,
  lastMessageAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};
const added = [
  'runnerId',
  'needsYou',
  'needsYouSeq',
  'needsYouText',
  'noticedSeq',
] as const;

describeMigration('202611010001_ag_conversation_runner_attention', {
  sources,
  before: async ({ connection }) => {
    await connection
      .repository('agConversations')
      .createOne({ values: legacyWithoutRunnerAttention });
  },
  up: async ({ connection, expectCollection }) => {
    const conversations = expectCollection('agConversations');
    await conversations.toHaveField('seenSeq', {
      type: 'integer',
      nullable: false,
    });
    for (const field of added)
      await conversations.toHaveField(field, { nullable: true });
    // Existing conversations are bound to no runner and wait for nobody.
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: legacyWithoutRunnerAttention.id } }),
    ).toMatchObject({
      seenSeq: 0,
      runnerId: null,
      needsYou: null,
      lastSeq: 3,
    });
  },
  down: async ({ connection, expectCollection }) => {
    const conversations = expectCollection('agConversations');
    for (const field of [...added, 'seenSeq'])
      await conversations.not.toHaveField(field);
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: legacyWithoutRunnerAttention.id } }),
    ).toMatchObject({ userId: 'alice', lastSeq: 3 });
  },
});

describeMigration('202611010002_ag_create_conversation_links', {
  sources,
  up: async ({ expectCollection }) => {
    const links = expectCollection('agConversationLinks');
    await links.toExist();
    for (const field of [
      'id',
      'conversationId',
      'kind',
      'targetId',
      'origin',
      'createdAt',
    ])
      await links.toHaveField(field, { nullable: false });
    await links.toHaveField('createdById', { nullable: true });
    await links.toHaveIndex(['conversationId', 'kind', 'targetId'], {
      unique: true,
    });
    await links.toHaveIndex(['kind', 'targetId']);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agConversationLinks').not.toExist();
  },
});

describeMigration('202611070001_ag_conversation_project', {
  sources,
  before: async ({ connection }) => {
    await connection.repository('agConversations').createOne({
      values: {
        id: 'old',
        userId: 'alice',
        agentId: 'agent',
        mode: 'runner',
        titleSource: 'auto',
        category: 'chat',
        source: 'panel',
        lastMessageAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agConversations').toHaveField('projectId', {
      type: 'string',
      nullable: true,
    });
    expect(
      await connection
        .repository('agConversations')
        .findOne({ filter: { id: 'old' } }),
    ).toMatchObject({ projectId: null });
    await connection
      .repository('agConversations')
      .updateMany({ filter: { id: 'old' }, values: { projectId: 'project' } });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agConversations').not.toHaveField('projectId');
  },
});

describeMigration('202611080001_ag_conversation_shares', {
  sources,
  up: async ({ expectCollection }) => {
    const shares = expectCollection('agConversationShares');
    await shares.toExist();
    for (const field of [
      'id',
      'conversationId',
      'userId',
      'cutoffSeq',
      'snapshotAt',
      'createdAt',
      'updatedAt',
    ])
      await shares.toHaveField(field, { nullable: false });
    await shares.toHaveField('title', { nullable: true });
    await shares.toHaveIndex(['conversationId', 'userId'], { unique: true });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agConversationShares').not.toExist();
  },
});

describeMigration('202611210002_ag_agent_chat_roles', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agAgents').toHaveField('chatRoles', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agAgents').not.toHaveField('chatRoles');
  },
});

describeMigration('202611210003_ag_chat_preference_effort', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agChatPreferences').toHaveField('effort', {
      type: 'string',
      nullable: true,
    });
    await expectCollection('agChatPreferences').toHaveField('defaultAgentId');
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agChatPreferences').not.toHaveField('effort');
    await expectCollection('agChatPreferences').toHaveField('runnerPreference');
  },
});
