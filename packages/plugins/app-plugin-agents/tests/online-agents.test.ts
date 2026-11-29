/**
 * Agents answering through a model service (`agOnlineAgents`): listed on the Agent page only with `include=online`,
 * created and deleted by managers of agents, the built-in one kept under the online agent's id.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { createHarness, type Harness } from './harness.js';
import { startMockOpenAI } from './mock-openai.js';

const MANAGER = { user: 'admin', can: ['agents.agents/manage'] };

describe('agents answering through a model service', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.services.onlineAgent.shutdown();
    await h?.close();
  });

  it('keeps the default agent list as it was and lists them only with include=online', async () => {
    h = await createHarness();
    await h.createAgent({ name: 'Coder', source: 'runner', status: 'enabled' });
    const plain = await h.request('GET', '/agents', MANAGER);
    expect(plain.status).toBe(200);
    expect(
      plain.body.data.every(
        (agent: { source: string }) => agent.source !== 'online',
      ),
    ).toBe(true);
    const all = await h.request('GET', '/agents?include=online', MANAGER);
    expect(all.body.data[0]).toMatchObject({
      id: 'online',
      source: 'online',
      builtIn: true,
      status: 'enabled',
      name: 'Assistant',
    });
    expect(all.body.meta.total).toBe(plain.body.meta.total + 1);
  });

  it('creates, changes and deletes one; the built-in one is never deleted and restores its defaults', async () => {
    h = await createHarness();
    const created = await h.request('POST', '/agents', {
      ...MANAGER,
      body: {
        name: 'Writer',
        instructions: 'Write plainly.',
        capabilities: { webSearch: true },
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      source: 'online',
      name: 'Writer',
      builtIn: false,
      capabilities: { webSearch: true, attachments: true, appData: true },
    });
    const id = created.body.data.id as string;
    // A model service needs its model.
    const half = await h.request('PATCH', `/agents/${id}`, {
      ...MANAGER,
      body: { modelService: 'openai', expectedRevision: 1 },
    });
    expect(half.status).toBe(400);
    const renamed = await h.request('PATCH', `/agents/${id}`, {
      ...MANAGER,
      body: { name: 'Editor', expectedRevision: 1 },
    });
    expect(renamed.body.data).toMatchObject({ name: 'Editor', revision: 2 });
    const stale = await h.request('PATCH', `/agents/${id}`, {
      ...MANAGER,
      body: { name: 'Late', expectedRevision: 1 },
    });
    expect(stale.status).toBe(409);
    // Only managers of agents.
    const stranger = await h.request('DELETE', `/agents/${id}`, {
      user: 'bob',
    });
    expect(stranger.status).toBe(403);
    expect((await h.request('DELETE', `/agents/${id}`, MANAGER)).status).toBe(
      204,
    );
    expect((await h.request('GET', `/agents/${id}`, MANAGER)).status).toBe(404);

    const builtIn = await h.request('DELETE', '/agents/online', MANAGER);
    expect(builtIn.status).toBe(400);
    expect(
      builtIn.body.error.metadata?.reason ?? builtIn.body.error.reason,
    ).toBe('AGENT_BUILT_IN');
    const changed = await h.request('PATCH', '/agents/online', {
      ...MANAGER,
      body: { name: 'Helper', instructions: 'Be brief.', expectedRevision: 1 },
    });
    expect(changed.body.data).toMatchObject({ name: 'Helper' });
    const restored = await h.request('PATCH', '/agents/online', {
      ...MANAGER,
      body: { restoreDefaults: true, expectedRevision: 2 },
    });
    expect(restored.body.data).toMatchObject({
      name: 'Assistant',
      instructions: null,
      builtIn: true,
    });
  });

  it('refuses their fields on an agent discovered from runners', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ source: 'runner' });
    const refused = await h.request('PATCH', `/agents/${agentId}`, {
      ...MANAGER,
      body: { instructions: 'x', expectedRevision: 1 },
    });
    expect(refused.status).toBe(400);
  });

  it('offers them for chatting and starts a conversation configured as the agent says', async () => {
    h = await createHarness();
    const mock = await startMockOpenAI();
    try {
      await h.services.models.services.create({
        title: 'Local',
        provider: 'openai-compatible',
        baseUrl: `${mock.url}/`,
        apiKey: 'test-key',
        models: [{ value: 'mock-model' }],
      });
      const created = await h.services.onlineAgents.create('admin', {
        name: 'Writer',
        instructions: 'Write plainly.',
        modelService: 'local',
        model: 'mock-model',
      });
      await h.services.onlineAgents.create('admin', {
        name: 'Hidden',
        chatRoles: ['editors'],
      });
      const catalog = await h.request('GET', '/agents/chatAgents', {
        user: 'alice',
      });
      const api = catalog.body.data.filter(
        (agent: { kind?: string }) => agent.kind === 'api',
      );
      expect(api.map((agent: { id: string }) => agent.id)).toEqual([
        'online',
        created.id,
      ]);
      expect(api[1]).toMatchObject({
        name: 'Writer',
        modelService: 'local',
        model: 'mock-model',
      });
      const started = await h.request('POST', '/agents/conversations', {
        user: 'alice',
        body: { agentId: created.id },
      });
      expect(started.status).toBe(201);
      expect(started.body.data.agent).toMatchObject({
        id: 'online',
        name: 'Writer',
      });
      expect(started.body.data.config?.selectedModel ?? null).toEqual(
        started.body.data.config
          ? { modelService: 'local', model: 'mock-model' }
          : null,
      );
    } finally {
      await mock.close();
    }
  });
});
