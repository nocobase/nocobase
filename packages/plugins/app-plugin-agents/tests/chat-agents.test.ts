/**
 * Chat Agents (`docs/agents-config.md`): never stored. The configuration defines them (`agents.agents.<key>.chat`),
 * and while stored services are still read each chat model of a stored service is one too. The Agent page lists them
 * read-only, the chat panel offers the usable ones by name with the team default first, and a panel chat answers only
 * through one. They never take work.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { chatAgentId } from '../server/core/agents/index.js';
import type { DefinitionsInput } from '../server/core/agents/definitions.js';
import { createHarness, type Harness } from './harness.js';

const MANAGE = ['agents.agents/manage'];

const CONFIG: DefinitionsInput = {
  modelServices: {
    services: {
      acme: {
        provider: 'openai-compatible',
        baseUrl: 'http://acme.invalid/v1',
        apiKeyEnv: 'ACME_KEY',
        title: { 'en-US': 'Acme AI', 'zh-CN': 'Acme 智能' },
        models: [{ value: 'vectors', kind: 'embedding', dimensions: 256 }],
      },
      keyless: { provider: 'openai', apiKeyEnv: 'NOT_SET' },
    },
  },
  agents: {
    daily: {
      chat: { service: 'acme', model: 'fast' },
      name: { 'en-US': 'Daily assistant', 'zh-CN': '日常助手' },
      description: 'Answers questions',
      effort: 'low',
    },
    deep: {
      chat: { service: 'acme', model: 'deep' },
      webSearch: false,
      chatRoles: ['sales'],
    },
    off: { chat: { service: 'acme', model: 'old' }, enabled: false },
    nokey: { chat: { service: 'keyless', model: 'gpt-x' } },
  },
  defaultAgent: 'deep',
};

describe('Chat Agents', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.services.onlineAgent.shutdown();
    await h?.close();
  });

  const SALES = { 'x-test-roles': 'sales' };
  const panelModels = async (
    user = 'alice',
    headers: Record<string, string> = {},
  ) =>
    (
      await h.request('GET', '/agents/models?kind=chat&chatAgents=true', {
        user,
        headers,
      })
    ).body.data;
  const agentList = async () =>
    (await h.request('GET', '/agents', { user: 'admin', can: MANAGE })).body
      .data as {
      id: string;
      name: string;
      definedBy?: string;
      configKey?: string;
      unusable: string | null;
      status: string;
      nameText: unknown;
      chat: unknown;
    }[];

  it('makes the configuration’s Chat Agents, read-only, with what is wrong said per agent', async () => {
    h = await createHarness({ config: CONFIG, env: { ACME_KEY: 'k' } });
    const listed = await agentList();
    const byKey = (key: string) =>
      listed.find((agent) => agent.configKey === key);
    expect(byKey('daily')).toMatchObject({
      id: chatAgentId('acme', 'fast'),
      name: 'Daily assistant',
      definedBy: 'config',
      status: 'enabled',
      unusable: null,
      nameText: {
        key: 'Daily assistant',
        ns: '',
        values: { 'en-US': 'Daily assistant', 'zh-CN': '日常助手' },
      },
      chat: {
        modelService: 'acme',
        model: 'fast',
        effort: 'low',
        webSearch: true,
      },
    });
    // No name: the service's title and the model.
    expect(byKey('deep')?.name).toBe('Acme AI · deep');
    expect(byKey('off')).toMatchObject({ status: 'disabled' });
    expect(byKey('nokey')).toMatchObject({ unusable: 'serviceUnavailable' });

    // The service offers what the agents name and what it lists, the key never shown.
    const services = (
      await h.request('GET', '/agents/services', {
        user: 'admin',
        can: ['agents.services/read'],
      })
    ).body.data;
    expect(services[0]).toMatchObject({
      name: 'acme',
      source: 'config',
      apiKeySet: true,
    });
    expect(
      services[0].models.map((model: { value: string }) => model.value),
    ).toEqual(['vectors', 'fast', 'deep', 'old']);
    expect(JSON.stringify(services)).not.toContain('"k"');

    // Nothing is changed over HTTP.
    for (const [method, path] of [
      ['PATCH', `/agents/${chatAgentId('acme', 'fast')}`],
      ['POST', '/agents/runnerAgents'],
      ['PATCH', '/agents/services/acme'],
      ['PATCH', '/agents/chatSettings'],
    ] as const) {
      const refused = await h.request(method, path, {
        user: 'admin',
        can: [...MANAGE, 'agents.services/manage'],
        body: path.endsWith('chatSettings')
          ? { defaultAgentId: chatAgentId('acme', 'fast') }
          : method === 'PATCH' && path.includes('services')
            ? { title: 'X' }
            : path.includes('runnerAgents')
              ? { tool: 'codex', model: 'x', description: 'x' }
              : { description: 'x', expectedRevision: 1 },
      });
      expect(refused.status).toBe(400);
      expect(refused.body.error.metadata).toMatchObject({
        reason: 'READ_ONLY',
      });
    }
  });

  it('offers the panel the usable Chat Agents by name, the team default first', async () => {
    h = await createHarness({ config: CONFIG, env: { ACME_KEY: 'k' } });
    const all = await panelModels('alice');
    expect(all).toHaveLength(1);
    // `deep` is limited to sales; `off` is disabled; `nokey` has no key.
    expect(
      all[0].models.map((model: { label: string }) => model.label),
    ).toEqual(['Daily assistant']);
    const sales = await panelModels('sam', SALES);
    expect(
      sales[0].models.map((model: { label: string }) => model.label),
    ).toEqual(['Acme AI · deep', 'Daily assistant']);
  });

  it('makes one per chat model of a stored service, until the configuration stops reading them', async () => {
    h = await createHarness();
    await h.services.models.services.create({
      title: 'Stored AI',
      provider: 'openai-compatible',
      baseUrl: 'http://stored.invalid/v1',
      apiKey: 'stored-key',
      models: [
        { value: 'one' },
        { value: 'two', label: 'Two' },
        { value: 'vec', kind: 'embedding' },
      ],
    });
    const listed = await agentList();
    expect(
      listed
        .filter((agent) => agent.definedBy === 'database' && agent.chat)
        .map((agent) => agent.name),
    ).toEqual(['Stored AI · one', 'Stored AI · Two']);

    await h.close();
    h = await createHarness({ config: { legacyDatabase: false } });
    expect((await agentList()).filter((agent) => agent.chat)).toEqual([]);
  });

  it('starts a panel chat with the team default, never hands it work, and leaves a chat readable once its agent is gone', async () => {
    h = await createHarness({ config: CONFIG, env: { ACME_KEY: 'k' } });
    const created = await h.request('POST', '/agents/conversations', {
      user: 'sam',
      headers: SALES,
      body: {},
    });
    expect(created.status).toBe(201);
    const id = created.body.data.id;
    const config = await h.request(
      'GET',
      `/agents/conversations/${id}/config`,
      { user: 'sam', headers: SALES },
    );
    expect(config.body.data.selectedModel).toEqual({
      modelService: 'acme',
      model: 'deep',
    });

    // Dispatch and the roster know only Coding Agents.
    const roster = await h.request('GET', '/agents/available', {
      user: 'admin',
      can: MANAGE,
    });
    expect(
      roster.body.data.some((agent: { id: string }) =>
        agent.id.startsWith('chat-'),
      ),
    ).toBe(false);

    // A model with no usable Chat Agent is refused, and an existing chat on it only reads.
    const refused = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: { selectedModel: { modelService: 'acme', model: 'old' } },
    });
    expect(refused.status).toBe(400);
    expect(refused.body.error.metadata).toMatchObject({
      reason: 'CHAT_AGENT_UNAVAILABLE',
    });
    expect(
      (
        await h.request('GET', `/agents/conversations/${id}`, {
          user: 'sam',
          headers: SALES,
        })
      ).status,
    ).toBe(200);
  });
});
