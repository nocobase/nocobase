import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { chatAgentId } from '../../server/core/agents/agent.service.js';

const at = new Date('2026-12-01T00:00:00Z');

const service = (
  name: string,
  enabled: boolean,
  models: readonly Record<string, unknown>[],
) => ({
  name,
  title: name === 'deepseek' ? 'DeepSeek' : 'Bailian',
  provider: 'openai-compatible',
  baseUrl: null,
  apiKeyEncrypted: null,
  enabled,
  models: JSON.stringify(models),
  sort: 0,
  createdAt: at,
  updatedAt: at,
});

describeMigration('202612020001_ag_chat_agents', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    await connection.query
      .insertInto('agModelServices')
      .values([
        service('deepseek', true, [
          { value: 'deepseek-flash', label: 'deepseek-flash', kind: 'chat' },
          { value: 'deepseek-v4' },
          { value: 'embed-1', kind: 'embedding' },
        ]),
        service('bailian', false, [{ value: 'qwen3-max', kind: 'chat' }]),
      ])
      .execute();
  },
  up: async ({ connection }) => {
    const rows = await connection.query
      .selectFrom('agAgents')
      .select(['id', 'name', 'source', 'type', 'status', 'model'])
      .where('source', '=', 'service')
      .orderBy('name')
      .execute();
    expect(rows).toEqual([
      {
        id: chatAgentId('deepseek', 'deepseek-flash'),
        name: 'DeepSeek · deepseek-flash',
        source: 'service',
        type: 'online',
        status: 'enabled',
        model: 'deepseek-flash',
      },
      {
        id: chatAgentId('deepseek', 'deepseek-v4'),
        name: 'DeepSeek · deepseek-v4',
        source: 'service',
        type: 'online',
        status: 'enabled',
        model: 'deepseek-v4',
      },
    ]);
  },
  down: async ({ connection }) => {
    expect(
      await connection.query
        .selectFrom('agAgents')
        .select(['id'])
        .where('source', '=', 'service')
        .execute(),
    ).toEqual([]);
  },
});
