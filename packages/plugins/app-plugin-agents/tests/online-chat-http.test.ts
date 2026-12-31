import { fixtureFileInputs } from './helpers/native-files.js';
import { ApiDocsService, CliService } from '@nocobase/app-server/router';
import { appendFile } from 'node:fs/promises';
import { afterEach, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { appUIMessageText } from '../shared/online-agent.js';
import { MockLanguageModelV4 } from 'ai/test';
import type { AuthorizationContext } from '@nocobase/authorization/core';
import type { Knex } from 'knex';
import { z } from 'zod';
import { createSandboxProvider } from '../server/online/sandbox/provider.js';
import { claim, createHarness, type Harness } from './harness.js';
import { addFixtureChatAgent } from './helpers/chat-agents.js';
import {
  createAgentsRouter,
  createAgentsTestApplication,
} from './helpers/api-routes.js';
import { OnlineAgentService } from '../server/online/agent/service.js';
import { createSessionManager } from '../server/online/agent/persistence/manager.js';
import { createChatAttachments } from '../server/core/conversations/attachments.js';
import { startMockOpenAI } from './mock-openai.js';

let h: Harness;
let service: OnlineAgentService;
const onlineContext = (id: string) => ({
  user: { id },
  authorization: {
    identity: { principal: { type: 'user', id } },
  } as AuthorizationContext,
  credentials: { fixture: id },
});
afterEach(async () => {
  await service?.shutdown();
  await h?.close();
});
const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};
const finish = (reason = 'stop') => ({
  type: 'finish' as const,
  usage,
  finishReason: { unified: reason as 'stop', raw: reason },
});
async function fixture() {
  h = await createHarness();
  await addFixtureChatAgent(h);
  let counter = 0,
    step = 0;
  const sql: string[] = [];
  const measurements: { phase: string; durationMs: number }[] = [];
  const client = await h.database.connection().client<Knex>();
  client.on('query', (query: { sql: string }) => sql.push(query.sql));
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: new ReadableStream({
        start(controller) {
          const chunks =
            step++ === 0
              ? [
                  {
                    type: 'tool-call',
                    toolCallId: 'business',
                    toolName: 'business',
                    input: '{}',
                  },
                  finish('tool-calls'),
                ]
              : [
                  { type: 'text-start', id: 'a' },
                  {
                    type: 'text-delta',
                    id: 'a',
                    delta: 'The business result is ready.',
                  },
                  { type: 'text-end', id: 'a' },
                  finish(),
                ];
          for (const chunk of chunks) controller.enqueue(chunk);
          controller.close();
        },
      }),
    }),
  });
  const attachments = createChatAttachments({
    limitForDisk: () => ({ maxFileSizeMb: 20 }),
    tx: h.services.tx,
    basePath: () => '',
    storage: {
      store: async () => {
        throw new Error('Use fixture uploads.');
      },
      bytes: async () => new Uint8Array(),
      stream: async () => new ReadableStream(),
      remove: async () => {},
    },
  });
  const ids = { next: () => `http-${++counter}` };
  const fileInputs = fixtureFileInputs(model, h.services.chatAttachments);
  service = new OnlineAgentService({
    sandboxProvider: createSandboxProvider({ skills: h.services.skills }),
    ids,
    sessions: createSessionManager({
      ids,
      tx: h.services.tx,
      attachments: attachments.links,
      now: () => new Date().toISOString(),
      measure: (phase, durationMs) => measurements.push({ phase, durationMs }),
    }),
    defaultModel: async () => ({ modelService: 'fixture', model: 'chat' }),
    fileInputs,
    model: (ref, id) => fileInputs.model(ref, id),
    onError: () => {},
  });
  let release!: () => void;
  const wait = new Promise<void>((done) => {
    release = done;
  });
  const execute = vi.fn(async (_input, options) => {
    await wait;
    return { actor: options.context.user.id, value: 7 };
  });
  service.configurator.registerTool('business', {
    version: '1',
    definition: { inputSchema: z.object({}), execute },
  });
  const app = await createAgentsRouter(
    createAgentsTestApplication(
      { ...h.services, onlineAgent: service },
      { allowAllChats: true },
    ),
  );
  const request = (
    path: string,
    method = 'GET',
    body?: unknown,
    user = 'alice',
  ) =>
    app.request(`/agents${path}`, {
      method,
      headers: {
        ...(user ? { 'x-test-user': user } : {}),
        'content-type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  return { app, request, execute, release, model, sql, measurements };
}

it('uses standard POST streams for authenticated tools, authorized attachments and trusted continued history', async () => {
  const f = await fixture();
  expect((await f.request('/conversations', 'POST', {}, '')).status).toBe(401);
  expect(
    (await f.request('/conversations', 'POST', { title: 'x'.repeat(201) }))
      .status,
  ).toBe(400);
  service.configurator.registerOnlineAgentScope('business', {
    tool: ['business'],
  });
  const created = await f.request('/conversations', 'POST', {
    config: { scope: ['business'] },
    title: 'Fixture chat',
  });
  expect(created.status).toBe(201);
  const { data: conversation } = await created.json();
  expect(conversation).toMatchObject({
    mode: 'online',
    title: 'Fixture chat',
    source: 'panel',
  });
  expect(
    (
      await f.request(
        `/conversations/${conversation.id}`,
        'GET',
        undefined,
        'bob',
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await f.request(
        `/conversations/${conversation.id}/events`,
        'GET',
        undefined,
        'bob',
      )
    ).status,
  ).toBe(404);
  const upload = async (user: string, name: string) => {
    const form = new FormData();
    form.set('file', new File(['Fixture bytes'], name, { type: 'text/plain' }));
    const response = await f.app.request('/agents/chatAttachments', {
      method: 'POST',
      headers: { 'x-test-user': user },
      body: form,
    });
    expect(response.status).toBe(201);
    return (await response.json()).data.id as string;
  };
  const ownFile = await upload('alice', 'fixture.txt');
  const foreignFile = await upload('bob', 'private.txt');
  expect(
    (
      await f.request(`/conversations/${conversation.id}/messages`, 'POST', {
        message: {
          id: 'refused',
          role: 'user',
          parts: [{ type: 'text', text: 'Refused' }],
        },
        attachmentIds: [ownFile, foreignFile],
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await (
        await f.request(`/conversations/${conversation.id}/messages`)
      ).json()
    ).data,
  ).toHaveLength(0);
  const sent = await f.request(
    `/conversations/${conversation.id}/messages`,
    'POST',
    {
      message: {
        id: 'current',
        role: 'user',
        parts: [{ type: 'text', text: 'Run' }],
      },
      attachmentIds: [ownFile],
      context: { route: '/safe', items: [{ kind: 'secret', id: 'hidden' }] },
    },
  );
  expect(sent.status).toBe(200);
  expect(sent.headers.get('x-vercel-ai-ui-message-stream')).toBe('v1');
  const accepted = (
    await (await f.request(`/conversations/${conversation.id}/messages`)).json()
  ).data;
  expect(accepted[0]).toMatchObject({
    id: 'current',
    role: 'user',
    parts: [
      { type: 'text', text: 'Run' },
      { type: 'file', filename: 'fixture.txt' },
    ],
  });
  expect(
    (
      await f.request(`/conversations/${conversation.id}/messages`, 'POST', {
        message: {
          id: 'duplicate',
          role: 'user',
          parts: [{ type: 'text', text: 'Duplicate' }],
        },
      })
    ).status,
  ).toBe(409);
  expect(
    (
      await f.request(`/conversations/${conversation.id}/config`, 'PATCH', {
        config: { thinking: 'high' },
      })
    ).status,
  ).toBe(409);
  f.release();
  const response = await sent.text();
  expect(response).toContain('[DONE]');
  expect(response).toContain('message-metadata');
  expect(response).not.toContain('event: saved');
  const agent = await service.realtime(
    {
      user: { id: 'alice' },
      authorization: {
        identity: { principal: { type: 'user', id: 'alice' } },
      } as AuthorizationContext,
      credentials: {},
    },
    { sessionId: conversation.id },
  );
  await vi.waitFor(async () => expect(await agent.status()).toBe('idle'));
  const history = await (
    await f.request(`/conversations/${conversation.id}/messages`)
  ).json();
  expect(JSON.stringify(history)).not.toContain('original');
  expect(JSON.stringify(history)).not.toContain('tool-result');
  expect(history.data.map(appUIMessageText)).toContain(
    'The business result is ready.',
  );
  expect(f.execute).toHaveBeenCalledTimes(1);
  expect(
    (await f.request(`/conversations/${conversation.id}/events`)).status,
  ).toBe(204);
  expect(
    (
      await f.request(`/conversations/${conversation.id}/messages`, 'POST', {
        message: {
          id: 'continue',
          role: 'user',
          parts: [{ type: 'text', text: 'Continue' }],
        },
      })
    ).status,
  ).toBe(200);
  await vi.waitFor(async () => expect(await agent.status()).toBe('idle'));
  expect(
    (
      await f.request(`/conversations/${conversation.id}/config`, 'PATCH', {
        config: { thinking: 'high' },
      })
    ).status,
  ).toBe(200);
  expect(
    (await f.request(`/conversations/${conversation.id}/stop`, 'POST')).status,
  ).toBe(200);
  expect((await (await f.request('/conversations')).json()).data).toHaveLength(
    1,
  );
  expect(
    (await (await f.request('/conversations?agentId=online')).json()).data,
  ).toHaveLength(1);
  if (process.env.PM438_HTTP_SQL_REPORT)
    await appendFile(
      process.env.PM438_HTTP_SQL_REPORT,
      JSON.stringify({
        scenario: 'online-chat-http',
        sql: f.sql,
        measurements: f.measurements,
      }) + '\n',
    );
});

it.each(['absent', 'empty'] as const)(
  'preserves an %s restriction through HTTP creation, idle model changes and configuration reads',
  async (restriction) => {
    const f = await fixture();
    if (restriction === 'empty')
      service.configurator.registerOnlineAgentScope('unrestricted', {
        model: [],
      });
    // The person picks Chat Agents in the panel: the model changed to must be one.
    await h.services.models.services.create({
      title: 'alternate',
      provider: 'openai-compatible',
      baseUrl: 'http://alternate.invalid/v1',
      apiKey: 'alternate-key',
      models: [{ value: 'second' }],
    });
    const creation = await f.request(
      '/conversations',
      'POST',
      restriction === 'empty' ? { config: { scope: ['unrestricted'] } } : {},
    );
    expect(creation.status).toBe(201);
    const { data: created } = await creation.json();
    const check = (config: object) => {
      if (restriction === 'absent') expect(config).not.toHaveProperty('model');
      else expect(config).toHaveProperty('model', []);
    };
    check(
      (await (await f.request(`/conversations/${created.id}/config`)).json())
        .data,
    );
    for (const selectedModel of [
      { modelService: 'alternate', model: 'second' },
      { modelService: 'fixture', model: 'chat' },
    ]) {
      const response = await f.request(
        `/conversations/${created.id}/config`,
        'PATCH',
        {
          config: {},
          selectedModel,
        },
      );
      expect(response.status).toBe(200);
      const { data: changed } = await response.json();
      check(changed);
      expect(changed.selectedModel).toEqual(selectedModel);
      const { data: saved } = await (
        await f.request(`/conversations/${created.id}/config`)
      ).json();
      check(saved);
      expect(saved.selectedModel).toEqual(selectedModel);
      const row = await h.database
        .connection()
        .repository('agConversations')
        .findOne({
          filter: { id: created.id },
        });
      check(row!.metadata.onlineAgent.config);
      expect(row).toMatchObject({
        modelService: selectedModel.modelService,
        model: selectedModel.model,
      });
    }
  },
);

it.each(['static', 'provider'])(
  'atomically selects the resolved Scope model through HTTP (%s)',
  async (kind) => {
    const f = await fixture();
    const scope = { model: ['alternate/other'] };
    const provider = vi.fn(() => scope);
    service.configurator.registerOnlineAgentScope(
      'alternate',
      kind === 'static' ? scope : provider,
    );
    const { data: created } = await (
      await f.request('/conversations', 'POST', {})
    ).json();
    const changed = await f.request(
      `/conversations/${created.id}/config`,
      'PATCH',
      { config: { scope: ['alternate'] } },
    );
    expect(changed.status).toBe(200);
    expect((await changed.json()).data).toMatchObject({
      model: ['alternate/other'],
      selectedModel: { modelService: 'alternate', model: 'other' },
    });
    const row = await h.database
      .connection()
      .repository('agConversations')
      .findOne({ filter: { id: created.id } });
    expect(row).toMatchObject({ modelService: 'alternate', model: 'other' });
    expect(row?.metadata.onlineAgent.config.model).toEqual(['alternate/other']);
    expect(
      (
        await f.request(`/conversations/${created.id}/config`, 'PATCH', {
          config: { model: [] },
        })
      ).status,
    ).toBe(400);
    expect(
      (await (await f.request(`/conversations/${created.id}/config`)).json())
        .data.selectedModel,
    ).toEqual({ modelService: 'alternate', model: 'other' });
    expect(provider).toHaveBeenCalledTimes(kind === 'provider' ? 1 : 0);
    expect(f.measurements.map((measurement) => measurement.phase)).toEqual([
      'configure',
    ]);
    if (process.env.PM438_CONFIG_SQL_REPORT)
      await appendFile(
        process.env.PM438_CONFIG_SQL_REPORT,
        JSON.stringify({
          scenario: `configure-${kind}`,
          sql: f.sql,
          measurements: f.measurements,
        }) + '\n',
      );
  },
);

it.each(['deleted', 'disabled', 'exhausted', 'available'] as const)(
  'selects a model when sending to an existing scoped conversation (%s)',
  async (state) => {
    h = await createHarness({ chatAgents: false });
    const upstream = await startMockOpenAI();
    try {
      const services = h.services.models.services;
      for (const [title, value] of [
        ['current', 'chat'],
        ['skipped', 'chat'],
        ['backup', 'org/first'],
        ['another', 'second'],
        ['outside', 'unlisted'],
      ]) {
        await services.create({
          title,
          provider: 'openai-compatible',
          baseUrl: upstream.url,
          models: [{ value }],
        });
      }
      const selectedModel = { modelService: 'current', model: 'chat' };
      const allowed = [
        'skipped/chat',
        'backup/org/first',
        'another/second',
        'current/chat',
      ];
      h.services.onlineAgent.configurator.registerOnlineAgentScope('scoped', {
        model: allowed,
      });
      const created = await h.request('POST', '/agents/conversations', {
        user: 'alice',
        body: { config: { scope: ['scoped'] }, selectedModel },
      });
      expect(created.status).toBe(201);
      const path = `/agents/conversations/${created.body.data.id}`;
      const send = (id: string, text: string, model?: typeof selectedModel) =>
        h.request('POST', `${path}/messages`, {
          user: 'alice',
          body: {
            message: { id, role: 'user', parts: [{ type: 'text', text }] },
            ...(model ? { selectedModel: model } : {}),
          },
        });
      const initial = await send('initial', 'Start the conversation.');
      expect(initial.status).toBe(200);
      expect(initial.body).toContain('Hello.');

      await services.update('skipped', { enabled: false });
      if (state === 'deleted') await services.remove('current');
      if (state === 'disabled' || state === 'exhausted')
        await services.update('current', { enabled: false });
      if (state === 'exhausted') {
        await services.remove('backup');
        await services.update('another', { enabled: false });
      }

      const reply = await send(
        'continue',
        'Continue the conversation.',
        state === 'disabled' ? selectedModel : undefined,
      );
      const config = await h.request('GET', `${path}/config`, {
        user: 'alice',
      });
      expect(config.body.data.model).toEqual(allowed);
      if (state === 'exhausted') {
        expect(reply.status).toBe(400);
        expect(reply.body).toMatchObject({
          error: {
            status: 'FAILED_PRECONDITION',
            reason: 'MODEL_UNAVAILABLE',
            domain: 'agents',
          },
        });
        expect(config.body.data.selectedModel).toEqual(selectedModel);
        expect(upstream.requests.map((request) => request.model)).toEqual([
          'chat',
        ]);
        const history = await h.request('GET', `${path}/messages`, {
          user: 'alice',
        });
        expect(JSON.stringify(history.body)).not.toContain(
          'Continue the conversation.',
        );
      } else {
        expect(reply.status).toBe(200);
        expect(reply.body).toContain('Hello.');
        const expected =
          state === 'available'
            ? selectedModel
            : { modelService: 'backup', model: 'org/first' };
        expect(config.body.data.selectedModel).toEqual(expected);
        expect(upstream.requests.map((request) => request.model)).toEqual([
          'chat',
          expected.model,
        ]);
        expect(upstream.requests[1].messages).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              role: 'user',
              content: 'Start the conversation.',
            }),
          ]),
        );
      }
    } finally {
      await upstream.close();
    }
  },
);

it.each(['recorded', 'historical'])(
  'refreshes scoped models and selects a newly enabled model for a %s conversation',
  async (provenance) => {
    const f = await fixture();
    const models = h.services.models.services;
    const template = vi.fn(() => 'Original instructions');
    let tools = ['business'];
    let allowedServices = ['fixture', 'ollama-cloud'];
    const provider = vi.fn(async () => ({
      model: (await models.catalog()).services
        .filter(({ name }) => allowedServices.includes(name))
        .flatMap(({ name, models }) =>
          models.map(({ value }) => `${name}/${value}`),
        ),
      tool: tools,
      systemPromptTemplate: { template },
      context: { variable: { tools: tools.length } },
    }));
    service.configurator.registerOnlineAgentScope('catalog', provider);
    const created = await f.request('/conversations', 'POST', {
      config: { scope: ['catalog'], thinking: 'high' },
    });
    expect(created.status).toBe(201);
    const id = (await created.json()).data.id as string;
    const path = `/conversations/${id}/config`;
    const repo = h.database.connection().repository('agConversations');
    const readMetadata = async () =>
      (await repo.findOne({ filter: { id } }))!.metadata;
    if (provenance === 'historical') {
      provider.mockClear();
      const metadata = await readMetadata();
      delete metadata.onlineAgent.config.modelFromScope;
      await repo.updateMany({ filter: { id }, values: { metadata } });
    }
    const read = async () => (await (await f.request(path)).json()).data;
    const before = await read();
    expect(before).not.toHaveProperty('modelFromScope');
    expect(before).toMatchObject({
      model: ['fixture/chat'],
      selectedModel: { modelService: 'fixture', model: 'chat' },
      systemPrompt: 'Original instructions',
      tool: ['business'],
      toolVersions: { business: '1' },
      variable: { tools: 1 },
      thinking: 'high',
    });

    await models.create({
      title: 'ollama-cloud',
      provider: 'openai-compatible',
      baseUrl: 'http://ollama-cloud.invalid/v1',
      apiKey: 'fixture-key',
      models: [{ value: 'new-chat' }],
    });
    tools = [];
    template.mockReturnValue('Updated instructions');
    template.mockClear();
    const selectedModel = { modelService: 'ollama-cloud', model: 'new-chat' };
    const refresh = { config: { refreshModels: true }, selectedModel };

    expect(
      (await f.request(path, 'PATCH', { config: {}, selectedModel })).status,
    ).toBe(400);
    expect((await f.request(path, 'PATCH', refresh, 'bob')).status).toBe(404);
    for (const config of [
      { refreshModels: true, model: ['ollama-cloud/new-chat'] },
      { refreshModels: true, scope: ['different-scope'] },
      { modelFromScope: true },
    ]) {
      expect(
        (await f.request(path, 'PATCH', { config, selectedModel })).status,
      ).toBe(400);
    }
    expect(
      (
        await f.request(path, 'PATCH', {
          ...refresh,
          selectedModel: { ...selectedModel, model: 'outside-scope' },
        })
      ).status,
    ).toBe(400);
    expect(await read()).toEqual(before);

    if (provenance === 'historical') {
      expect((await f.request(path, 'PATCH', refresh)).status).toBe(400);
      const metadata = await readMetadata();
      expect(metadata.onlineAgent.config).not.toHaveProperty('modelFromScope');
      const expected = { scope: ['catalog'], model: ['fixture/chat'] };
      await expect(
        service.confirmScopeModelSource(onlineContext('bob'), id, expected),
      ).rejects.toThrow('Conversation');
      await expect(
        service.confirmScopeModelSource(onlineContext('alice'), id, {
          ...expected,
          model: ['fixture/other'],
        }),
      ).rejects.toThrow('changed');
      await service.confirmScopeModelSource(
        onlineContext('alice'),
        id,
        expected,
      );
      expect((await readMetadata()).onlineAgent.config).toEqual({
        ...metadata.onlineAgent.config,
        modelFromScope: true,
      });
      expect(await read()).toEqual(before);
      expect(provider).not.toHaveBeenCalled();
    }

    const refreshed = await f.request(path, 'PATCH', refresh);
    expect(refreshed.status).toBe(200);
    const { data: after } = await refreshed.json();
    expect([...after.model].sort()).toEqual([
      'fixture/chat',
      'ollama-cloud/new-chat',
    ]);
    expect(after).toEqual({ ...before, model: after.model, selectedModel });
    expect(await read()).toEqual(after);
    const refreshOnly = await f.request(path, 'PATCH', {
      config: refresh.config,
    });
    expect(refreshOnly.status).toBe(200);
    expect((await refreshOnly.json()).data).toEqual(after);

    allowedServices = [];
    expect(
      (await f.request(path, 'PATCH', { config: refresh.config })).status,
    ).toBe(400);
    expect(await read()).toEqual(after);
    expect(template).not.toHaveBeenCalled();
  },
);

it.each(['explicit at creation', 'explicit after creation', 'legacy'])(
  'rejects an HTTP refresh for a model restriction with %s provenance',
  async (provenance) => {
    const f = await fixture();
    const scoped = vi.fn(() => ({ model: ['fixture/chat', 'fixture/second'] }));
    service.configurator.registerOnlineAgentScope('catalog', scoped);
    const actor = onlineContext('alice');
    const restriction = { model: ['fixture/chat'] };
    const conversation = await service.realtime(actor, {
      scope: ['catalog'],
      ...(provenance === 'explicit at creation' ? restriction : {}),
    });
    const id = conversation.sessionId;
    if (provenance === 'explicit after creation')
      await service.configure(actor, id, restriction);
    if (provenance === 'legacy') {
      const repo = h.database.connection().repository('agConversations');
      const row = await repo.findOne({ filter: { id } });
      const metadata = structuredClone(row!.metadata);
      delete metadata.onlineAgent.config.modelFromScope;
      metadata.onlineAgent.config.model = restriction.model;
      await repo.updateMany({ filter: { id }, values: { metadata } });
    }
    const path = `/conversations/${id}/config`;
    const read = async () => (await (await f.request(path)).json()).data;
    const before = await read();
    expect(before.model).toEqual(restriction.model);
    scoped.mockClear();
    if (provenance !== 'legacy')
      await expect(
        service.confirmScopeModelSource(actor, id, {
          scope: ['catalog'],
          ...restriction,
        }),
      ).rejects.toThrow('no eligible model list');
    const refresh = await f.request(path, 'PATCH', {
      config: { refreshModels: true },
      selectedModel: { modelService: 'fixture', model: 'second' },
    });
    expect(refresh.status).toBe(400);
    expect((await refresh.json()).error.message).toContain('scope-derived');
    expect(await read()).toEqual(before);
    expect(scoped).not.toHaveBeenCalled();
  },
);

it('lets only the owner stop an unbound historical run even after its agent becomes unavailable', async () => {
  const f = await fixture();
  const runner = await h.registerRunner();
  const agentId = await h.createAgent({ source: 'runner' });
  const old = await h.services.conversations.create('alice', {
    agentId,
    source: 'panel',
  });
  await h.services.conversations.send('alice', old.id, {
    content: 'Upgrade-era work',
  });
  const [payload] = await claim(h, runner);
  const runId = payload.run.id;
  await h.request('POST', `/agents/runners/runs/${runId}/start`, {
    runnerKey: runner.key,
    body: {
      workDir: '/work/old',
      adapter: { kind: 'claude' },
      acceptsInput: true,
    },
  });
  await h.disableAgent(agentId);
  const path = `/conversations/${old.id}`;
  expect((await f.request(`${path}/stop`, 'POST', {}, '')).status).toBe(401);
  expect((await f.request(`${path}/stop`, 'POST', {}, 'bob')).status).toBe(404);
  expect((await h.services.runs.detail(runId)).cancelRequestedAt).toBeNull();
  const stopped = await f.request(`${path}/stop`, 'POST', {});
  expect(stopped.status).toBe(200);
  const detail = (await stopped.json()).data;
  expect(detail.execution).toBeUndefined();
  expect(detail.run.id).toBe(runId);
  expect(
    (await h.services.runs.detail(runId)).cancelRequestedAt,
  ).not.toBeNull();
  expect(
    (await f.request(`${path}/messages`, 'POST', { content: 'Continue' }))
      .status,
  ).toBe(400);
  expect((await f.request(`${path}/stop`, 'POST', {})).status).toBe(200);
  const idle = await h.services.conversations.create('alice', {
    agentId: await h.createAgent({ source: 'runner' }),
    source: 'panel',
  });
  expect(
    (await f.request(`/conversations/${idle.id}/stop`, 'POST', {})).status,
  ).toBe(200);
  expect(
    (
      await f.request(`/conversations/${idle.id}/messages`, 'POST', {
        content: 'Continue',
      })
    ).status,
  ).toBe(400);
});

it('accepts declared business variables but rejects browser policy overrides on create and configure', async () => {
  const f = await fixture();
  const actors: unknown[] = [];
  service.configurator.registerOnlineAgentScope('business-input', (actor) => {
    actors.push(actor);
    return {
      tool: ['business'],
      model: ['fixture/chat', 'fixture/second'],
      context: { variable: { count: 0 } },
      systemPromptTemplate: {
        variableSchema: z.strictObject({ count: z.number().int().min(0) }),
        template: (value) =>
          `Count ${(value.variable as { count: number }).count}`,
      },
    };
  });
  const configuration = {
    scope: ['business-input'],
    context: { variable: { count: 2 } },
    thinking: 'high',
  };
  const created = await f.request('/conversations', 'POST', {
    config: configuration,
  });
  expect(created.status).toBe(201);
  const id = (await created.json()).data.id;
  const path = `/conversations/${id}/config`;
  expect((await (await f.request(path)).json()).data).toMatchObject({
    systemPrompt: 'Count 2',
    variable: { count: 2 },
    tool: ['business'],
    thinking: 'high',
  });
  const savedBeforeRefusals = (await (await f.request(path)).json()).data;
  const conversationsBeforeRefusals = await h.database
    .connection()
    .repository('agConversations')
    .count();
  for (const config of [
    { tool: [] },
    { model: ['fixture/forged'] },
    { systemPromptTemplate: 'forged' },
    { context: { systemPrompt: 'forged' } },
    { permissions: [] },
    { unknown: true },
    { scope: ['business-input'], context: { variable: { count: '2' } } },
    {
      scope: ['business-input'],
      context: { variable: { count: 2, isAdmin: true } },
    },
    { scope: [], context: { variable: {} } },
    { scope: ['not-registered'] },
    { context: { variable: null } },
  ]) {
    expect((await f.request('/conversations', 'POST', { config })).status).toBe(
      400,
    );
    expect((await f.request(path, 'PATCH', { config })).status).toBe(400);
  }
  expect((await (await f.request(path)).json()).data).toEqual(
    savedBeforeRefusals,
  );
  expect(
    await h.database.connection().repository('agConversations').count(),
  ).toBe(conversationsBeforeRefusals);
  const denied = await f.request(
    path,
    'PATCH',
    { config: { scope: ['business-input'] } },
    'bob',
  );
  expect(denied.status).toBe(404);
  expect(
    (
      await f.request(path, 'PATCH', {
        config: {},
        selectedModel: { modelService: 'fixture', model: 'forged' },
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await f.request(path, 'PATCH', {
        config: { context: { variable: { count: 3 } } },
        selectedModel: { modelService: 'fixture', model: 'second' },
      })
    ).status,
  ).toBe(200);
  expect((await (await f.request(path)).json()).data).toMatchObject({
    systemPrompt: 'Count 3',
    variable: { count: 3 },
    selectedModel: { modelService: 'fixture', model: 'second' },
  });
  expect(actors).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        user: { id: 'alice' },
        credentials: { user: { id: 'alice' } },
      }),
    ]),
  );
});

it('refuses a thinking level other than the seven, of any type, on create and configure, and saves each as it is', async () => {
  const f = await fixture();
  const created = await f.request('/conversations', 'POST', {});
  expect(created.status).toBe(201);
  const path = `/conversations/${(await created.json()).data.id}/config`;
  for (const thinking of [
    'bogus',
    'default',
    'off',
    'max',
    false,
    1,
    null,
    ['high'],
    { level: 'high' },
  ]) {
    for (const response of [
      await f.request('/conversations', 'POST', { config: { thinking } }),
      await f.request(path, 'PATCH', { config: { thinking } }),
    ]) {
      // The ordinary validation error, naming the field.
      expect(response.status).toBe(400);
      expect(JSON.stringify(await response.json())).toContain('thinking');
    }
  }
  for (const thinking of ['provider-default', 'none', 'xhigh']) {
    const saved = await f.request(path, 'PATCH', { config: { thinking } });
    expect(saved.status).toBe(200);
    expect((await saved.json()).data.thinking).toBe(thinking);
    expect((await (await f.request(path)).json()).data.thinking).toBe(thinking);
  }
  const fresh = await f.request('/conversations', 'POST', {
    config: { thinking: 'none' },
  });
  expect(fresh.status).toBe(201);
  const freshId = (await fresh.json()).data.id as string;
  expect(
    (await (await f.request(`/conversations/${freshId}/config`)).json()).data
      .thinking,
  ).toBe('none');
});

it('keeps the saved thinking level when a configuration update leaves it out, and resets it on an explicit provider-default', async () => {
  const f = await fixture();
  const created = await f.request('/conversations', 'POST', {
    config: { thinking: 'xhigh' },
  });
  const path = `/conversations/${(await created.json()).data.id}/config`;
  const thinking = async () =>
    (await (await f.request(path)).json()).data.thinking;
  expect(await thinking()).toBe('xhigh');
  expect(
    (await f.request(path, 'PATCH', { config: { webSearch: false } })).status,
  ).toBe(200);
  expect(await thinking()).toBe('xhigh');
  expect(
    (
      await f.request(path, 'PATCH', {
        config: { thinking: 'provider-default' },
      })
    ).status,
  ).toBe(200);
  expect(await thinking()).toBe('provider-default');
});

it('filters visibility before pagination for HTTP and its derived CLI, preserving owned direct reads', async () => {
  const f = await fixture();
  const create = async (visible?: boolean) => {
    const response = await f.request('/conversations', 'POST', {
      title: 'Needle',
      ...(visible === undefined ? {} : { showInChatList: visible }),
    });
    expect(response.status).toBe(201);
    const row = (await response.json()).data;
    expect(row.showInChatList).toBe(visible ?? true);
    return row.id as string;
  };
  const first = await create();
  const hidden = await create(false);
  const second = await create(true);
  const repo = h.database.connection().repository('agConversations');
  for (const [index, id] of [first, second, hidden].entries())
    await repo.updateMany({
      filter: { id },
      values: { lastMessageAt: new Date(1000 + index * 1000) },
    });
  for (const suffix of [
    '',
    '&q=needle',
    '&agentId=online',
    '&source=panel',
    '&archived=all',
  ]) {
    const page = await (
      await f.request(`/conversations?pageSize=1${suffix}`)
    ).json();
    expect(page.data.map((row: { id: string }) => row.id)).toEqual([second]);
    const next = await (
      await f.request(
        `/conversations?pageSize=1${suffix}&pageToken=${encodeURIComponent(page.meta.nextPageToken)}`,
      )
    ).json();
    expect(next.data.map((row: { id: string }) => row.id)).toEqual([first]);
    expect(next.meta.nextPageToken).toBeUndefined();
  }
  expect((await f.request(`/conversations/${hidden}`)).status).toBe(200);
  expect((await f.request(`/conversations/${hidden}/messages`)).status).toBe(
    200,
  );
  expect(
    (await f.request(`/conversations/${hidden}`, 'GET', undefined, 'bob'))
      .status,
  ).toBe(404);
  expect(
    (
      await f.request(`/conversations/${hidden}`, 'PATCH', {
        showInChatList: true,
      })
    ).status,
  ).toBe(400);
  for (const id of [first, hidden])
    await f.request(`/conversations/${id}`, 'PATCH', { archived: true });
  expect(
    (
      await (
        await f.request(
          '/conversations?archived=true&q=needle&agentId=online&source=panel',
        )
      ).json()
    ).data.map((row: { id: string }) => row.id),
  ).toEqual([first]);
  const docs = new ApiDocsService();
  docs.attach({
    api: f.app,
    describe: () => ({ info: { title: 'Chat', version: 'test' } }),
  });
  const cli = new CliService();
  const manifest = cli.manifestFor(await docs.getDocument(), {
    kind: 'person',
    userId: 'alice',
    displayName: 'Alice',
  });
  const command = manifest.commands.find(
    (item) => item.id === 'conversation:list',
  )!;
  expect(command.method).toBe('GET');
  const cliApp = new Hono().route('/api', f.app);
  const page = await cliApp.request(`${command.path}?pageSize=1&archived=all`, {
    headers: { 'x-test-user': 'alice' },
  });
  const cliPage = await page.json();
  expect(cliPage.data.map((row: { id: string }) => row.id)).toEqual([second]);
  const cliNext = await cliApp.request(
    `${command.path}?pageSize=1&archived=all&pageToken=${encodeURIComponent(cliPage.meta.nextPageToken)}`,
    { headers: { 'x-test-user': 'alice' } },
  );
  expect(
    (await cliNext.json()).data.map((row: { id: string }) => row.id),
  ).toEqual([first]);
  const createCommand = manifest.commands.find(
    (item) => item.id === 'conversation:create',
  )!;
  expect(createCommand.parameters).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: 'show-in-chat-list',
        field: 'showInChatList',
        type: 'boolean',
      }),
    ]),
  );
  const cliCreated = await cliApp.request(createCommand.path, {
    method: createCommand.method,
    headers: { 'x-test-user': 'alice', 'content-type': 'application/json' },
    body: JSON.stringify({ showInChatList: false }),
  });
  expect(cliCreated.status).toBe(201);
  expect((await cliCreated.json()).data.showInChatList).toBe(false);
});

it('admits open UI JSON through HTTP and public history, while rejecting invalid UI envelopes before admission', async () => {
  const f = await fixture();
  f.release();
  const created = await f.request('/conversations', 'POST', {});
  const id = (await created.json()).data.id;
  const ui = {
    version: 1,
    items: [
      {
        kind: 'unknown.widget',
        id: 'one',
        extra: { values: [false, 0, '', null] },
      },
    ],
  };
  const message = {
    id: 'browser-ui-input',
    role: 'user',
    parts: [{ type: 'text', text: 'Explain the selected UI' }],
  };
  for (const bad of [
    { ...ui, items: [...ui.items, ...ui.items] },
    { ...ui, extra: true },
    {
      ...ui,
      items: [
        { ...ui.items[0], nested: JSON.parse('{"__proto__":{"x":true}}') },
      ],
    },
  ]) {
    expect(
      (
        await f.request(`/conversations/${id}/messages`, 'POST', {
          message,
          context: { route: '/', items: [], ui: bad },
        })
      ).status,
    ).toBe(400);
  }
  expect(
    (await (await f.request(`/conversations/${id}/messages`)).json()).data,
  ).toHaveLength(0);
  const sent = await f.request(`/conversations/${id}/messages`, 'POST', {
    message,
    context: { route: '/', items: [], ui },
  });
  expect(sent.status).toBe(200);
  await sent.text();
  const history = (
    await (await f.request(`/conversations/${id}/messages`)).json()
  ).data;
  expect(
    history.find((entry: { role: string }) => entry.role === 'user').metadata
      .context.ui,
  ).toEqual(ui);
  const modelUI = f.model.doStreamCalls
    .flatMap((call) => call.prompt)
    .filter((entry) =>
      JSON.stringify(entry.content).includes('unknown.widget'),
    );
  expect(modelUI.length).toBeGreaterThan(0);
  expect(modelUI.every((entry) => entry.role === 'user')).toBe(true);
});

it('exposes create then send without the removed start or executor-switch routes and commands', async () => {
  const f = await fixture();
  const created = await f.request('/conversations', 'POST', {});
  const id = (await created.json()).data.id;
  for (const path of [
    '/conversations/start',
    `/conversations/${id}/fallback`,
    `/conversations/${id}/restore`,
  ]) {
    expect((await f.request(path, 'POST', {})).status).toBe(404);
  }
  for (const context of [
    {
      route: '/',
      items: Array.from({ length: 11 }, (_, n) => ({
        kind: 'ticket',
        id: String(n),
      })),
    },
    { route: 'x'.repeat(501), items: [] },
    {
      route: '/',
      items: [],
      filter: {
        page: 'tickets',
        params: Object.fromEntries(
          Array.from({ length: 21 }, (_, n) => [`k${n}`, 'v']),
        ),
      },
    },
    { route: '/', items: [], selection: { text: 'x'.repeat(2001) } },
  ]) {
    expect(
      (
        await f.request(`/conversations/${id}/messages`, 'POST', {
          content: 'Check this page',
          context,
        })
      ).status,
    ).toBe(400);
  }
  const docs = new ApiDocsService();
  docs.attach({
    api: f.app,
    describe: () => ({ info: { title: 'Chat', version: 'test' } }),
  });
  const document = await docs.getDocument();
  const cli = new CliService();
  const ids = cli
    .manifestFor(document, {
      kind: 'person',
      userId: 'alice',
      displayName: 'Alice',
    })
    .commands.map((x) => x.id);
  expect(ids).toEqual(
    expect.arrayContaining([
      'conversation:create',
      'conversation:message:send',
    ]),
  );
  for (const id of [
    'conversation:start',
    'conversation:fallback',
    'conversation:restore',
  ])
    expect(ids).not.toContain(id);
  for (const path of Object.keys(document.paths ?? {}))
    expect(path).not.toMatch(
      /conversations\/(?:start|[^/]+\/(?:fallback|restore))$/,
    );
});
