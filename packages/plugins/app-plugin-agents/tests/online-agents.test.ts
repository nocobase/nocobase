/** Online agents: the built-in assistant and the agents people create, from their settings to their conversations. */
import { afterEach, expect, it } from 'vitest';

import { readingOnly } from '../server/online/sandbox/provider.js';
import { createHarness, type Harness } from './harness.js';
import { startMockOpenAI, type MockOpenAI } from './mock-openai.js';

let h: Harness;
let mock: MockOpenAI | undefined;
afterEach(async () => {
  await h?.close();
  await mock?.close();
  mock = undefined;
});
const user = 'alice';
const manager = { user, can: ['agents.agents/manage'] };

async function withModels(): Promise<void> {
  mock = await startMockOpenAI();
  await h.services.models.services.create({
    title: 'Local',
    provider: 'openai-compatible',
    baseUrl: mock.url,
    apiKey: 'test',
    models: [{ value: 'mock-model' }, { value: 'mock-large' }],
  });
}

const writer = {
  name: 'Writer',
  description: 'Drafts announcements.',
  instructions: 'Answer in short sentences.',
  online: {
    modelService: 'local',
    model: 'mock-model',
    appData: 'off',
    attachments: false,
    openers: ['Draft a release note'],
  },
};

it('keeps the default agent list to runner agents and lists online agents only when asked for', async () => {
  h = await createHarness();
  const runner = await h.createAgent({ source: 'runner', name: 'Coder' });
  const plain = await h.request('GET', '/agents', manager);
  expect(plain.status).toBe(200);
  expect(plain.body.data.map((agent: { id: string }) => agent.id)).toEqual([
    runner,
  ]);
  const all = await h.request('GET', '/agents?include=online', manager);
  expect(all.status).toBe(200);
  expect(all.body.data).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: runner, source: 'runner' }),
      expect.objectContaining({
        id: 'online',
        source: 'online',
        name: 'Assistant',
        nameText: {
          key: 'agents.builtin.name',
          ns: '@nocobase/app-plugin-agents',
        },
        online: expect.objectContaining({ builtin: true, appData: 'write' }),
      }),
    ]),
  );
  expect(
    (await h.request('GET', '/agents?include=everything', manager)).status,
  ).toBe(400);
});

it('creates, changes and removes an online agent, and refuses what only managers may do', async () => {
  h = await createHarness();
  await withModels();
  expect(
    (await h.request('POST', '/agents', { user, body: writer })).status,
  ).toBe(403);
  const unknownModel = await h.request('POST', '/agents', {
    ...manager,
    body: { ...writer, online: { ...writer.online, model: 'missing' } },
  });
  expect(unknownModel.status).toBe(400);

  const created = await h.request('POST', '/agents', {
    ...manager,
    body: writer,
  });
  expect(created.status).toBe(201);
  const agent = created.body.data;
  expect(agent.id).toMatch(/^online-/);
  expect(agent).toMatchObject({
    name: 'Writer',
    source: 'online',
    status: 'enabled',
    instructions: 'Answer in short sentences.',
    online: {
      builtin: false,
      modelService: 'local',
      model: 'mock-model',
      allowModelSwitch: false,
      appData: 'off',
      attachments: false,
      webSearch: true,
      openers: ['Draft a release note'],
    },
  });

  const stale = await h.request('PATCH', `/agents/${agent.id}`, {
    ...manager,
    body: { expectedRevision: agent.revision + 5, name: 'Late' },
  });
  expect(stale.status).toBe(409);
  const changed = await h.request('PATCH', `/agents/${agent.id}`, {
    ...manager,
    body: {
      expectedRevision: agent.revision,
      name: 'Editor',
      online: { appData: 'read', allowModelSwitch: true },
    },
  });
  expect(changed.status).toBe(200);
  expect(changed.body.data).toMatchObject({
    name: 'Editor',
    revision: agent.revision + 1,
    online: { appData: 'read', allowModelSwitch: true, model: 'mock-model' },
  });

  expect((await h.request('DELETE', '/agents/online', manager)).status).toBe(
    400,
  );
  expect(
    (await h.request('DELETE', `/agents/${agent.id}`, { user })).status,
  ).toBe(403);
  expect(
    (await h.request('DELETE', `/agents/${agent.id}`, manager)).status,
  ).toBe(204);
  const listed = await h.request('GET', '/agents?include=online', manager);
  expect(
    listed.body.data.some((item: { id: string }) => item.id === agent.id),
  ).toBe(false);
});

it('restores the built-in assistant to its settings and keeps its opening examples', async () => {
  h = await createHarness();
  await withModels();
  const builtin = (
    await h.request('GET', '/agents?include=online', manager)
  ).body.data.find((item: { id: string }) => item.id === 'online');
  const changed = await h.request('PATCH', '/agents/online', {
    ...manager,
    body: {
      expectedRevision: builtin.revision,
      online: {
        modelService: 'local',
        model: 'mock-model',
        webSearch: false,
        openers: ['Summarize this week'],
      },
    },
  });
  expect(changed.status).toBe(200);
  const reset = await h.request('POST', '/agents/online/reset', {
    ...manager,
    body: { expectedRevision: changed.body.data.revision },
  });
  expect(reset.status).toBe(200);
  expect(reset.body.data.online).toMatchObject({
    builtin: true,
    modelService: null,
    model: null,
    webSearch: true,
    openers: ['Summarize this week'],
  });
  const created = await h.request('POST', '/agents', {
    ...manager,
    body: writer,
  });
  expect(
    (
      await h.request('POST', `/agents/${created.body.data.id}/reset`, {
        ...manager,
        body: { expectedRevision: created.body.data.revision },
      })
    ).status,
  ).toBe(400);
});

it('previews an answer with settings not saved yet, storing nothing', async () => {
  h = await createHarness();
  await withModels();
  mock!.answer({ text: ['A short answer.'] });
  const preview = await h.request('POST', '/agents/preview', {
    ...manager,
    body: {
      instructions: 'Be brief.',
      modelService: 'local',
      model: 'mock-model',
      prompt: 'Hello',
    },
  });
  expect(preview.status).toBe(200);
  expect(preview.body.data).toMatchObject({
    text: 'A short answer.',
    modelService: 'local',
    model: 'mock-model',
  });
  expect(JSON.stringify(mock!.requests.at(-1)?.messages)).toContain(
    'Be brief.',
  );
  expect(
    (await h.request('GET', '/agents/conversations', { user })).body.data,
  ).toEqual([]);
});

it('chats with an online agent under its own name and model, and lists it until it is removed', async () => {
  h = await createHarness();
  await withModels();
  const agent = (
    await h.request('POST', '/agents', { ...manager, body: writer })
  ).body.data;
  expect(
    (await h.services.conversations.chatAgents(user)).map((item) => item.id),
  ).toEqual(['online', agent.id]);

  mock!.answer({ text: ['Drafted.'] });
  const created = await h.request('POST', '/agents/conversations', {
    user,
    body: { agentId: agent.id },
  });
  expect(created.status).toBe(201);
  const id = created.body.data.id;
  const refused = await h.request('POST', '/agents/conversations', {
    user,
    body: { agentId: agent.id, config: { model: ['local/mock-large'] } },
  });
  expect(refused.status).toBe(400);
  const response = await h.app.request(`/agents/conversations/${id}/messages`, {
    method: 'POST',
    headers: { 'x-test-user': user, 'content-type': 'application/json' },
    body: JSON.stringify({
      message: {
        id: 'first',
        role: 'user',
        parts: [{ type: 'text', text: 'Hello' }],
      },
    }),
  });
  expect(response.status).toBe(200);
  expect(await response.text()).toContain('Drafted.');
  const request = mock!.requests.at(-1);
  expect(request?.model).toBe('mock-model');
  expect(JSON.stringify(request?.messages)).toContain(
    'Answer in short sentences.',
  );

  const detail = await h.request('GET', `/agents/conversations/${id}`, {
    user,
  });
  expect(detail.body.data.agent).toMatchObject({
    id: agent.id,
    name: 'Writer',
    archived: false,
  });
  const byAgent = await h.request(
    'GET',
    `/agents/conversations?agentId=${agent.id}`,
    { user },
  );
  expect(byAgent.body.data.map((item: { id: string }) => item.id)).toEqual([
    id,
  ]);
  const summary = await h.request(
    'GET',
    `/agents/${agent.id}/conversationSummary`,
    { ...manager, user: 'bob', can: ['agents.agents/read'] },
  );
  expect(summary.status).toBe(200);
  expect(summary.body.data).toMatchObject({
    conversations30d: 1,
    members30d: 1,
    recent: [{ id, userId: user }],
  });
  expect(
    (
      await h.request('GET', `/agents/${agent.id}/conversationSummary`, {
        user: 'bob',
      })
    ).status,
  ).toBe(403);
  const online = await h.request('GET', '/agents/conversations?mode=online', {
    user,
  });
  expect(online.body.data.map((item: { id: string }) => item.id)).toEqual([id]);
  expect(
    (await h.request('GET', '/agents/conversations?agentId=online', { user }))
      .body.data,
  ).toEqual([]);

  expect(
    (await h.request('DELETE', `/agents/${agent.id}`, manager)).status,
  ).toBe(204);
  expect(
    (await h.services.conversations.chatAgents(user)).map((item) => item.id),
  ).toEqual(['online']);
  expect(
    (await h.request('GET', `/agents/conversations/${id}`, { user })).body.data
      .agent,
  ).toMatchObject({ id: agent.id, archived: true });
  expect(
    (
      await h.request('POST', '/agents/conversations', {
        user,
        body: { agentId: agent.id },
      })
    ).status,
  ).toBe(400);
});

it('makes an online agent the team default only while it is enabled and open to everyone', async () => {
  h = await createHarness();
  await withModels();
  const agent = (
    await h.request('POST', '/agents', { ...manager, body: writer })
  ).body.data;
  const set = await h.request('PATCH', '/agents/chatSettings', {
    ...manager,
    body: { defaultAgentId: agent.id },
  });
  expect(set.status).toBe(200);
  expect(
    (await h.services.conversations.chatAgents(user)).find(
      (item) => item.id === agent.id,
    ),
  ).toMatchObject({ isSystemDefault: true });
  expect(
    (await h.request('DELETE', `/agents/${agent.id}`, manager)).status,
  ).toBe(400);
});

it('lets an agent that only reads the application data run read commands only', async () => {
  const sent: string[] = [];
  const surface = readingOnly({
    bin: 'app',
    commands: [
      { method: 'GET', path: '/api/items' },
      { method: 'POST', path: '/api/items' },
    ] as never,
    send: async (request) => {
      sent.push(request.method);
      return Response.json({ data: [] });
    },
  } as never);
  expect(surface.commands).toHaveLength(1);
  expect(
    (
      await surface.send(
        new Request('http://app/api/items'),
        undefined as never,
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await surface.send(
        new Request('http://app/api/items', { method: 'POST' }),
        undefined as never,
      )
    ).status,
  ).toBe(403);
  expect(sent).toEqual(['GET']);
});

it('lists an online agent for chat with its own model and opening examples', async () => {
  h = await createHarness();
  await withModels();
  const created = await h.request('POST', '/agents', {
    ...manager,
    body: writer,
  });
  expect(created.status).toBe(201);
  const listed = await h.request('GET', '/agents/chatAgents', manager);
  expect(listed.status).toBe(200);
  const agents: {
    id: string;
    kind?: string;
    model?: string;
    openers?: string[];
  }[] = listed.body.data;
  expect(agents.find((agent) => agent.id === created.body.data.id)).toMatchObject(
    { kind: 'online', model: 'mock-model', openers: ['Draft a release note'] },
  );
  // The built-in assistant follows the default chat model: it names none.
  expect(agents.find((agent) => agent.id === 'online')?.model).toBeUndefined();
});
