/**
 * Chat Agents: one per chat model of a model service, added on the Agent page (`POST agents/chatAgents`), edited and
 * removed there, offered by name in the chat panel (`GET agents/models?chatAgents=true`), and the only way a panel
 * chat reaches a model. They never take work: dispatch and the roster know only Runner agents.
 */
import type { AuthorizationContext } from '@nocobase/authorization/core';
import { startMockOpenAI } from './mock-openai.js';
import { afterEach, describe, expect, it } from 'vitest';

import { chatAgentId } from '../server/core/agents/index.js';
import { conversationsRepo } from '../server/core/conversations/conversation.store.js';
import { agentsRepo } from '../server/core/agents/agent.store.js';
import { createHarness, type Harness } from './harness.js';

const MANAGE = ['agents.agents/manage'];

describe('Chat Agents', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.services.onlineAgent.shutdown();
    await h?.close();
  });

  async function setUp() {
    h = await createHarness({ chatAgents: false });
    await h.services.models.services.create({
      title: 'Acme AI',
      provider: 'openai-compatible',
      baseUrl: 'http://acme.invalid/v1',
      apiKey: 'acme-key',
      models: [
        { value: 'fast', label: 'Fast' },
        { value: 'deep', label: 'Deep' },
        { value: 'vectors', kind: 'embedding' },
      ],
    });
  }
  const add = (body: unknown, can = MANAGE) =>
    h.request('POST', '/agents/chatAgents', { user: 'admin', can, body });
  const panelModels = async (user = 'alice') =>
    (
      await h.request('GET', '/agents/models?kind=chat&chatAgents=true', {
        user,
      })
    ).body.data;

  it('creates native conversations by Chat Agent ID with the same binding and permissions as the panel', async () => {
    await setUp();
    await add({
      modelService: 'acme-ai',
      agents: [{ model: 'fast' }, { model: 'deep', effort: 'high' }],
    });
    const agentId = chatAgentId('acme-ai', 'deep');
    const selectedModel = { modelService: 'acme-ai', model: 'deep' };
    const create = (body: unknown, role = 'sales') =>
      h.request('POST', '/agents/conversations', {
        user: 'alice',
        headers: { 'x-test-roles': role },
        body,
      });
    const patch = await h.request('PATCH', '/agents/' + agentId, {
      user: 'admin',
      can: MANAGE,
      body: {
        chatRoles: ['sales'],
        webSearch: false,
        expectedRevision: (await h.services.agents.get(agentId)).revision,
      },
    });
    expect(patch.status).toBe(200);
    expect((await create({ agentId }, 'other')).status).toBe(403);
    for (const body of [
      { agentId, selectedModel: { ...selectedModel, model: 'fast' } },
      { agentId, projectId: 'project' },
    ]) {
      expect((await create(body)).status).toBe(400);
    }
    for (const body of [
      { agentId },
      { config: { agentId, webSearch: true }, selectedModel },
      { agentId: 'online', selectedModel },
    ]) {
      const response = await create(body);
      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({
        mode: 'online',
        agent: { id: agentId },
      });
      const config = await h.request(
        'GET',
        '/agents/conversations/' + response.body.data.id + '/config',
        { user: 'alice' },
      );
      expect(config.body.data).toMatchObject({
        agentId: 'online',
        selectedModel,
        thinking: 'high',
        webSearch: false,
        scope: ['agents.chatAgent'],
      });
    }
    await h.services.agents.update(agentId, 'admin', {
      enabled: false,
      expectedRevision: (await h.services.agents.get(agentId)).revision,
    });
    const denied = await create({ agentId });
    expect(denied.status).toBe(400);
    expect(denied.body.error.metadata).toMatchObject({
      reason: 'CHAT_AGENT_UNAVAILABLE',
    });
  });

  it('starts an application conversation with the trusted owner and a named Chat Agent', async () => {
    h = await createHarness({ chatAgents: false });
    const upstream = await startMockOpenAI();
    try {
      await h.services.models.services.create({
        title: 'Local',
        provider: 'openai-compatible',
        baseUrl: upstream.url,
        models: [{ value: 'chat' }],
      });
      await add({ modelService: 'local', agents: [{ model: 'chat' }] });
      const agentId = chatAgentId('local', 'chat');
      const owner = {
        user: { id: 'alice' },
        authorization: {
          identity: { principal: { type: 'user', id: 'alice' } },
        } as AuthorizationContext,
        credentials: { kind: 'test-session' },
      };
      h.services.conversations.sources.register({
        key: 'record',
        title: { key: 'Record', ns: '' },
      });
      const started = await h.services.conversations.start(owner, {
        source: 'record',
        agentId,
        text: 'Review this record',
      });
      expect(started.conversation).toMatchObject({
        source: 'record',
        mode: 'online',
        agent: { id: agentId },
      });
      expect(started.message.content.content).toBe('Review this record');
      const session = await h.services.onlineAgent.realtime(owner, {
        sessionId: started.conversation.id,
      });
      const stream = await session.receive();
      await stream?.pipeTo(new WritableStream());
      expect(upstream.requests[0]?.model).toBe('chat');
    } finally {
      await upstream.close();
    }
  });

  it('adds one per chat model, named after the service and model, and refuses a second or a model the service lacks', async () => {
    await setUp();
    expect(
      (await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] }, []))
        .status,
    ).toBe(403);
    const created = await add({
      modelService: 'acme-ai',
      agents: [
        { model: 'fast', description: 'Quick answers', effort: 'low' },
        { model: 'deep' },
      ],
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toEqual([
      expect.objectContaining({
        id: chatAgentId('acme-ai', 'fast'),
        name: 'Acme AI · Fast',
        description: 'Quick answers',
        source: 'service',
        chat: {
          modelService: 'acme-ai',
          model: 'fast',
          effort: 'low',
          webSearch: true,
        },
      }),
      expect.objectContaining({ name: 'Acme AI · Deep' }),
    ]);
    expect(
      (await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] })).body
        .error.metadata,
    ).toMatchObject({ reason: 'AGENT_EXISTS' });
    expect(
      (await add({ modelService: 'acme-ai', agents: [{ model: 'vectors' }] }))
        .body.error.metadata,
    ).toMatchObject({ reason: 'MODEL_UNAVAILABLE' });
    expect(
      (await add({ modelService: 'nowhere', agents: [{ model: 'fast' }] })).body
        .error.metadata,
    ).toMatchObject({ reason: 'SERVICE_UNAVAILABLE' });

    // A model added by its id joins the service's models first: only who manages model services may, so managing
    // agents alone neither changes the service nor adds an agent for a model it does not offer.
    const preview = {
      models: [
        { value: 'fast', label: 'Fast' },
        { value: 'deep', label: 'Deep' },
        { value: 'vectors', kind: 'embedding' },
        { value: 'preview-2', label: 'preview-2', kind: 'chat' },
      ],
    };
    const patch = (can: string[]) =>
      h.request('PATCH', '/agents/services/acme-ai', {
        user: 'admin',
        can,
        body: preview,
      });
    expect((await patch(MANAGE)).status).toBe(403);
    expect(
      (await add({ modelService: 'acme-ai', agents: [{ model: 'preview-2' }] }))
        .body.error.metadata,
    ).toMatchObject({ reason: 'MODEL_UNAVAILABLE' });
    expect((await patch([...MANAGE, 'agents.services/manage'])).status).toBe(
      200,
    );
    expect(
      (await add({ modelService: 'acme-ai', agents: [{ model: 'preview-2' }] }))
        .body.data,
    ).toEqual([expect.objectContaining({ name: 'Acme AI · preview-2' })]);

    const page = await h.request('GET', '/settings/agents', {
      user: 'admin',
      can: MANAGE,
    });
    const fast = page.body.data.find(
      (agent: { id: string }) => agent.id === chatAgentId('acme-ai', 'fast'),
    );
    expect(fast).toMatchObject({ canDelete: true, unusable: null });
  });

  it('tells why a Chat Agent cannot answer: its model not a chat model, its service off, without a key or deleted', async () => {
    await setUp();
    await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] });
    const view = async (id = chatAgentId('acme-ai', 'fast')) =>
      (
        await h.request('GET', '/settings/agents', {
          user: 'admin',
          can: MANAGE,
        })
      ).body.data.find((agent: { id: string }) => agent.id === id);
    const services = h.services.models.services;
    expect(await view()).toMatchObject({
      unusable: null,
      serviceProblem: null,
    });
    await services.update('acme-ai', {
      models: [{ value: 'fast', kind: 'embedding' }, { value: 'deep' }],
    });
    expect(await view()).toMatchObject({
      unusable: 'modelUnavailable',
      serviceProblem: null,
    });
    await services.update('acme-ai', {
      models: [{ value: 'fast' }],
      enabled: false,
    });
    expect(await view()).toMatchObject({
      unusable: 'serviceUnavailable',
      serviceProblem: 'off',
    });
    await services.update('acme-ai', { enabled: true });
    // A provider that needs a key, once its key is cleared.
    const keyed = await services.create({
      title: 'Keyed',
      provider: 'openai',
      apiKey: 'keyed-key',
      models: [{ value: 'gpt-x', kind: 'chat' }],
    });
    await add({ modelService: keyed.name, agents: [{ model: 'gpt-x' }] });
    await services.update(keyed.name, { apiKey: null });
    expect(await view(chatAgentId(keyed.name, 'gpt-x'))).toMatchObject({
      unusable: 'serviceUnavailable',
      serviceProblem: 'noKey',
    });
    await services.remove('acme-ai');
    expect(await view()).toMatchObject({
      unusable: 'serviceUnavailable',
      serviceProblem: 'gone',
      serviceTitle: null,
    });
  });

  it('adds Chat Agents for the chat models a model service save makes it offer, only for who manages agents', async () => {
    await setUp();
    const SERVICES = ['agents.services/manage'];
    await add({
      modelService: 'acme-ai',
      agents: [{ model: 'fast' }, { model: 'deep', enabled: false }],
    });
    const models = (...extra: { value: string; kind?: string }[]) => [
      { value: 'fast', label: 'Fast' },
      { value: 'deep', label: 'Deep' },
      { value: 'vectors', kind: 'embedding' },
      ...extra,
    ];
    const save = (body: Record<string, unknown>, can: string[]) =>
      h.request('PATCH', '/agents/services/acme-ai', {
        user: 'admin',
        can,
        body: { addChatAgents: true, ...body },
      });
    const agentOf = (model: string) =>
      h.services.agents.get(chatAgentId('acme-ai', model)).catch(() => null);

    // Without managing agents the service is saved alone.
    const alone = await save(
      { models: models({ value: 'quiet', kind: 'chat' }) },
      SERVICES,
    );
    expect(alone.status).toBe(200);
    expect(alone.body.data.chatAgents).toEqual({
      status: 'forbidden',
      added: [],
      existing: [],
      failed: [],
    });
    expect(
      alone.body.data.models.map((m: { value: string }) => m.value),
    ).toContain('quiet');
    expect(await agentOf('quiet')).toBeNull();

    // Only the chat models this save adds count: not those offered before, not an embedding model.
    const saved = await save(
      {
        models: models(
          { value: 'quiet', kind: 'chat' },
          { value: 'fresh', kind: 'chat' },
          { value: 'more-vectors', kind: 'embedding' },
        ),
      },
      [...SERVICES, ...MANAGE],
    );
    expect(saved.body.data.chatAgents).toEqual({
      status: 'done',
      added: ['fresh'],
      existing: [],
      failed: [],
    });
    expect(await agentOf('fresh')).toMatchObject({
      status: 'enabled',
      description: null,
      chatRoles: null,
    });
    expect(await agentOf('deep')).toMatchObject({ status: 'disabled' });

    // A model checked again keeps its disabled agent as it is.
    await save({ models: models() }, SERVICES);
    const again = await save(
      {
        models: [
          { value: 'fast', label: 'Fast' },
          { value: 'deep', label: 'Deep' },
        ],
      },
      [...SERVICES, ...MANAGE],
    );
    expect(again.body.data.chatAgents).toMatchObject({
      added: [],
      existing: [],
    });
    await save({ models: [{ value: 'fast', label: 'Fast' }] }, SERVICES);
    expect(
      (
        await save(
          {
            models: [
              { value: 'fast', label: 'Fast' },
              { value: 'deep', label: 'Deep' },
            ],
          },
          [...SERVICES, ...MANAGE],
        )
      ).body.data.chatAgents,
    ).toMatchObject({ added: [], existing: ['deep'] });
    expect(await agentOf('deep')).toMatchObject({ status: 'disabled' });

    // A service saved off adds none; one added with agents gets one per chat model.
    expect(
      (
        await save(
          {
            enabled: false,
            models: models({ value: 'off-model', kind: 'chat' }),
          },
          [...SERVICES, ...MANAGE],
        )
      ).body.data.chatAgents,
    ).toMatchObject({ status: 'serviceOff', added: [] });
    const created = await h.request('POST', '/agents/services', {
      user: 'admin',
      can: [...SERVICES, ...MANAGE],
      body: {
        title: 'Beta AI',
        provider: 'openai-compatible',
        baseUrl: 'http://beta.invalid/v1',
        apiKey: 'beta-key',
        models: [
          { value: 'one', kind: 'chat' },
          { value: 'two', kind: 'chat' },
          { value: 'beta-vectors', kind: 'embedding' },
        ],
        addChatAgents: true,
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      name: 'beta-ai',
      chatAgents: { status: 'done', added: ['one', 'two'], failed: [] },
    });
  });

  it('edits only what a Chat Agent has, removes it, and adds it again', async () => {
    await setUp();
    await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] });
    const id = chatAgentId('acme-ai', 'fast');
    const patch = async (body: Record<string, unknown>) =>
      h.request('PATCH', `/agents/${id}`, {
        user: 'admin',
        can: MANAGE,
        body: {
          ...body,
          expectedRevision: (await h.services.agents.get(id)).revision,
        },
      });
    const edited = await patch({
      name: 'Helper',
      effort: 'high',
      webSearch: false,
    });
    expect(edited.status).toBe(200);
    expect(edited.body.data).toMatchObject({
      name: 'Helper',
      chat: { effort: 'high', webSearch: false },
    });
    expect(
      (await patch({ permissionMode: 'bypass' })).body.error.metadata,
    ).toMatchObject({ reason: 'FIELD_UNSUPPORTED' });
    // An empty name goes back to the one made from the service and model.
    expect((await patch({ name: '' })).body.data.name).toBe('Acme AI · Fast');

    const removed = await h.request('DELETE', `/agents/${id}`, {
      user: 'admin',
      can: MANAGE,
    });
    expect(removed.status).toBe(204);
    expect(await panelModels()).toEqual([]);
    expect(
      (await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] }))
        .status,
    ).toBe(201);
    expect((await panelModels())[0].models).toHaveLength(1);
  });

  it('offers the panel its Chat Agents by name, never takes work, and leaves a chat readable once its agent is gone', async () => {
    await setUp();
    expect(await panelModels()).toEqual([]);
    expect(
      (
        await h.request('POST', '/agents/conversations', {
          user: 'alice',
          body: {},
        })
      ).body.error.metadata,
    ).toMatchObject({ reason: 'NO_CHAT_AGENT' });

    await add({
      modelService: 'acme-ai',
      agents: [{ model: 'deep', description: 'Thinks it through' }],
    });
    const [service] = await panelModels();
    expect(service.models).toEqual([
      expect.objectContaining({
        value: 'deep',
        label: 'Acme AI · Deep',
        agent: expect.objectContaining({
          id: chatAgentId('acme-ai', 'deep'),
          description: 'Thinks it through',
        }),
      }),
    ]);

    // Dispatch and the roster know only Runner agents.
    const roster = await h.request('GET', '/agents/available', {
      user: 'admin',
      can: MANAGE,
    });
    expect(
      roster.body.data.some(
        (agent: { id: string }) => agent.id === chatAgentId('acme-ai', 'deep'),
      ),
    ).toBe(false);

    const created = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: {},
    });
    expect(created.status).toBe(201);
    const id = created.body.data.id;
    const config = await h.request(
      'GET',
      `/agents/conversations/${id}/config`,
      {
        user: 'alice',
      },
    );
    expect(config.body.data.selectedModel).toEqual({
      modelService: 'acme-ai',
      model: 'deep',
    });

    await h.disableAgent(chatAgentId('acme-ai', 'deep'));
    const refused = await h.request(
      'POST',
      `/agents/conversations/${id}/messages`,
      {
        user: 'alice',
        body: {
          message: {
            id: 'question',
            role: 'user',
            parts: [{ type: 'text', text: 'Still there?' }],
          },
        },
      },
    );
    expect(refused.status).toBe(400);
    expect(refused.body.error.metadata).toMatchObject({
      reason: 'CHAT_AGENT_UNAVAILABLE',
    });
    expect(
      (await h.request('GET', `/agents/conversations/${id}`, { user: 'alice' }))
        .status,
    ).toBe(200);

    // Another model does not reopen it: neither choosing one nor sending with one.
    await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] });
    const fast = { modelService: 'acme-ai', model: 'fast' };
    const switched = await h.request(
      'PATCH',
      `/agents/conversations/${id}/config`,
      { user: 'alice', body: { config: {}, selectedModel: fast } },
    );
    expect(switched.body.error.metadata).toMatchObject({
      reason: 'CHAT_AGENT_UNAVAILABLE',
    });
    const sent = await h.request(
      'POST',
      `/agents/conversations/${id}/messages`,
      {
        user: 'alice',
        body: {
          selectedModel: fast,
          message: {
            id: 'elsewhere',
            role: 'user',
            parts: [{ type: 'text', text: 'Somewhere else?' }],
          },
        },
      },
    );
    expect(sent.body.error.metadata).toMatchObject({
      reason: 'CHAT_AGENT_UNAVAILABLE',
    });
    expect(
      (
        await h.request('GET', `/agents/conversations/${id}/config`, {
          user: 'alice',
        })
      ).body.data.selectedModel,
    ).toEqual({ modelService: 'acme-ai', model: 'deep' });
  });

  it('names a chat by its Chat Agent, renamed, disabled or removed, and by its service and model without one', async () => {
    await setUp();
    await add({ modelService: 'acme-ai', agents: [{ model: 'deep' }] });
    const agentId = chatAgentId('acme-ai', 'deep');
    const created = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: {},
    });
    const id = created.body.data.id;
    // Shared with Bob, who sees the agent as Alice does.
    h.services.conversations.shares.provideScope(async () => [
      { id: 'bob', name: 'Bob' },
    ]);
    expect(
      (
        await h.request('PUT', `/agents/conversations/${id}/shares/bob`, {
          user: 'alice',
        })
      ).status,
    ).toBeLessThan(300);
    const shown = async () => {
      const detail = (
        await h.request('GET', `/agents/conversations/${id}`, { user: 'alice' })
      ).body.data.agent;
      const listed = (
        await h.request('GET', '/agents/conversations', { user: 'alice' })
      ).body.data.find((item: { id: string }) => item.id === id).agent;
      const shared = await h.request('GET', `/agents/conversations/${id}`, {
        user: 'bob',
      });
      expect(shared.body.data.snapshot).toBeTruthy();
      expect(listed).toEqual(detail);
      expect(shared.body.data.agent).toEqual(detail);
      return detail;
    };
    expect(created.body.data.agent).toMatchObject({
      id: agentId,
      name: 'Acme AI · Deep',
      archived: false,
    });
    await agentsRepo(h.services.tx.read()).updateMany({
      filter: { id: agentId },
      values: { avatar: 'robot' },
    });
    expect(await shown()).toMatchObject({
      id: agentId,
      name: 'Acme AI · Deep',
      avatar: 'robot',
      archived: false,
    });

    const patch = async (body: Record<string, unknown>) =>
      h.request('PATCH', `/agents/${agentId}`, {
        user: 'admin',
        can: MANAGE,
        body: {
          ...body,
          expectedRevision: (await h.services.agents.get(agentId)).revision,
        },
      });
    await patch({ name: 'Thinker' });
    expect(await shown()).toMatchObject({ name: 'Thinker', archived: false });
    expect((await patch({ enabled: false })).status).toBe(200);
    expect(await shown()).toMatchObject({ name: 'Thinker', archived: true });
    expect(
      (
        await h.request('DELETE', `/agents/${agentId}`, {
          user: 'admin',
          can: MANAGE,
        })
      ).status,
    ).toBe(204);
    expect(await shown()).toMatchObject({
      id: agentId,
      name: 'Thinker',
      avatar: 'robot',
      archived: true,
    });

    // A chat from before Chat Agents: its model never had one.
    await conversationsRepo(h.services.tx.read()).updateMany({
      filter: { id },
      values: { model: 'legacy' },
    });
    expect(await shown()).toEqual({
      id: chatAgentId('acme-ai', 'legacy'),
      name: 'Acme AI · legacy',
      nameText: null,
      avatar: null,
      archived: false,
    });
  });

  it('switches a chat to another Chat Agent with that agent’s web search and thinking level', async () => {
    h = await createHarness({ chatAgents: false });
    await h.services.models.services.create({
      title: 'Open',
      provider: 'openai',
      apiKey: 'open-key',
      models: [
        { value: 'gpt-a', label: 'A' },
        { value: 'gpt-b', label: 'B' },
      ],
    });
    await add({
      modelService: 'open',
      agents: [
        { model: 'gpt-a', effort: 'low' },
        { model: 'gpt-b', effort: 'high' },
      ],
    });
    const b = chatAgentId('open', 'gpt-b');
    await h.request('PATCH', `/agents/${b}`, {
      user: 'admin',
      can: MANAGE,
      body: {
        webSearch: false,
        expectedRevision: (await h.services.agents.get(b)).revision,
      },
    });
    const a = { modelService: 'open', model: 'gpt-a' };
    const created = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: { selectedModel: a },
    });
    const id = created.body.data.id;
    const configure = async (body: Record<string, unknown>) => {
      const answer = await h.request(
        'PATCH',
        `/agents/conversations/${id}/config`,
        { user: 'alice', body: { config: {}, ...body } },
      );
      expect(answer.status).toBe(200);
      return answer.body.data;
    };
    expect(await configure({ config: { webSearch: true } })).toMatchObject({
      thinking: 'low',
      webSearch: true,
    });

    // B allows no web search and thinks harder: switching brings both.
    expect(
      await configure({
        selectedModel: { modelService: 'open', model: 'gpt-b' },
      }),
    ).toMatchObject({ thinking: 'high', webSearch: false });
    // Web search cannot be turned back on while B answers.
    expect((await configure({ config: { webSearch: true } })).webSearch).toBe(
      false,
    );
    // Back to A: its own level, unless the change names one.
    expect((await configure({ selectedModel: a })).thinking).toBe('low');
    await configure({
      selectedModel: { modelService: 'open', model: 'gpt-b' },
    });
    expect(
      (await configure({ selectedModel: a, config: { thinking: 'minimal' } }))
        .thinking,
    ).toBe('minimal');
  });

  it('saves a Chat Agent as a person’s default while it can answer them', async () => {
    await setUp();
    await add({
      modelService: 'acme-ai',
      agents: [{ model: 'fast' }, { model: 'deep' }],
    });
    const [deep, fast] = ['deep', 'fast'].map((model) =>
      chatAgentId('acme-ai', model),
    );
    const choose = (defaultAgentId: string, role = 'member') =>
      h.request('PATCH', '/agents/chatPreferences', {
        user: 'alice',
        headers: { 'x-test-roles': role },
        body: { defaultAgentId },
      });
    const update = async (id: string, body: object) =>
      h.request('PATCH', '/agents/' + id, {
        user: 'admin',
        can: MANAGE,
        body: {
          ...body,
          expectedRevision: (await h.services.agents.get(id)).revision,
        },
      });

    // The one that is not the system default, so that only the saved choice can mark it.
    expect((await choose(fast)).status).toBe(200);
    const listed = await h.request('GET', '/agents/chatAgents', {
      user: 'alice',
    });
    expect(
      listed.body.data.filter(
        (agent: { isMyDefault: boolean }) => agent.isMyDefault,
      ),
    ).toEqual([expect.objectContaining({ id: fast, isSystemDefault: false })]);

    // Neither one limited to roles the person has none of, nor a disabled one.
    expect((await update(deep, { chatRoles: ['sales'] })).status).toBe(200);
    expect((await choose(deep)).status).toBe(403);
    expect((await choose(deep, 'sales')).status).toBe(200);
    expect((await choose(fast)).status).toBe(200);
    expect((await update(deep, { enabled: false })).status).toBe(200);
    expect((await choose(deep, 'sales')).status).toBe(403);
    expect(
      (await h.request('GET', '/agents/chatPreferences', { user: 'alice' }))
        .body.data.defaultAgentId,
    ).toBe(fast);
  });

  it('finds a person’s chats by the Chat Agent that answers them', async () => {
    await setUp();
    await add({
      modelService: 'acme-ai',
      agents: [{ model: 'fast' }, { model: 'deep' }],
    });
    const create = async (model: string) =>
      (
        await h.request('POST', '/agents/conversations', {
          user: 'alice',
          body: { selectedModel: { modelService: 'acme-ai', model } },
        })
      ).body.data.id as string;
    const fast = await create('fast');
    const deep = await create('deep');
    const listed = async (agentId: string) =>
      (
        await h.request(
          'GET',
          `/agents/conversations?agentId=${encodeURIComponent(agentId)}`,
          { user: 'alice' },
        )
      ).body.data.map((item: { id: string }) => item.id);
    expect(await listed(chatAgentId('acme-ai', 'fast'))).toEqual([fast]);
    expect(await listed(chatAgentId('acme-ai', 'deep'))).toEqual([deep]);
    expect(new Set(await listed('online'))).toEqual(new Set([fast, deep]));
  });

  it('lets a scope that gives a panel chat its models create it, without a Chat Agent for them', async () => {
    await setUp();
    await add({ modelService: 'acme-ai', agents: [{ model: 'fast' }] });
    h.services.onlineAgent.configurator.registerOnlineAgentScope('deep-only', {
      model: ['acme-ai/deep'],
    });
    const created = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: { config: { scope: ['deep-only'] } },
    });
    expect(created.status).toBe(201);
    expect(
      (
        await h.request(
          'GET',
          `/agents/conversations/${created.body.data.id}/config`,
          { user: 'alice' },
        )
      ).body.data,
    ).toMatchObject({
      model: ['acme-ai/deep'],
      selectedModel: { modelService: 'acme-ai', model: 'deep' },
    });
  });
});
