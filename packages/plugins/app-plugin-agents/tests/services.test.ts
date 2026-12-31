/**
 * The model services (`agModelServices`): managed through the services and the admin routes behind `agents.services`,
 * keys sealed and never answered, with a local OpenAI-compatible server standing in for the provider.
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthorizationContext } from '@nocobase/authorization/core';
import { createAgents } from '../server/composition.js';
import { nameFrom } from '../server/online/services.js';
import { createHarness, type Harness } from './harness.js';
import { startMockOpenAI, type MockOpenAI } from './mock-openai.js';

const ADMIN = {
  user: 'admin',
  can: ['agents.services/read', 'agents.services/manage'],
};

describe('model services', () => {
  let h: Harness | undefined;
  let mock: MockOpenAI;

  beforeEach(async () => {
    mock = await startMockOpenAI();
  });
  afterEach(async () => {
    await h?.close();
    h = undefined;
    await mock.close();
  });

  const local = () => ({
    title: 'Local',
    provider: 'openai-compatible' as const,
    baseUrl: `${mock.url}/`,
    apiKey: 'test-key',
    models: [{ value: 'mock-model' }, { value: 'mock-model' }],
  });

  it('blocks provider access after restarting against an existing model database', async () => {
    h = await createHarness();
    const original = h.services.models.services;
    const saved = await original.create(local());
    const ref = { modelService: saved.name, model: 'mock-model' };
    const session = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: { agentId: 'online' },
    });
    expect(session.status).toBe(201);
    const restarted = createAgents({
      modelServices: false,
      database: h.database,
      idGenerator: { generateString: () => 'unused' },
    });
    try {
      await restarted.onlineAgent.recoverAtStartup();
      await expect(
        restarted.onlineAgent.realtime(
          {
            user: { id: 'alice' },
            credentials: { kind: 'test-session' },
            authorization: {
              identity: { principal: { type: 'user', id: 'alice' } },
            } as AuthorizationContext,
          },
          { sessionId: String(session.body.data.id) },
        ),
      ).rejects.toThrow('Model services are disabled');
      const { services, gateway } = restarted.models;
      expect(await services.list()).toEqual([]);
      expect((await gateway.catalog()).services).toEqual([]);
      await expect(services.connectionFor(ref)).rejects.toThrow('disabled');
      await expect(services.endpointFor(ref, 'chat')).rejects.toThrow(
        'disabled',
      );
      await expect(
        gateway.generate({ model: ref, prompt: 'hello', source: 'test' }),
      ).rejects.toThrow('disabled');
      await expect(
        gateway.embed({ model: ref, values: ['hello'], source: 'test' }),
      ).rejects.toThrow('disabled');
      await expect(services.remove(saved.name)).rejects.toThrow('disabled');
      expect(mock.seen).toEqual([]);
      expect((await original.list()).map((item) => item.name)).toEqual([
        saved.name,
      ]);
    } finally {
      await restarted.onlineAgent.shutdown();
    }
  });

  it('names a service from its title', () => {
    expect(nameFrom('Team OpenAI', 'openai')).toBe('team-openai');
    expect(nameFrom('团队模型', 'openai')).toBe('openai');
  });

  it('adds services, never answers their keys, and offers their models', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    expect(await services.create(local())).toEqual({
      name: 'local',
      title: 'Local',
      provider: 'openai-compatible',
      baseUrl: mock.url,
      apiKeySet: true,
      enabled: true,
      models: [
        {
          value: 'mock-model',
          label: 'mock-model',
          kind: 'chat',
          capabilities: { webSearch: false },
          dimensions: null,
        },
      ],
    });
    // Several services of one provider, the second named apart.
    expect((await services.create(local())).name).toBe('local-2');
    expect(JSON.stringify(await services.list())).not.toContain('test-key');
    const stored = await h.database
      .connection()
      .repository<{ apiKeyEncrypted: string }>('agModelServices')
      .findMany({});
    expect(stored[0]?.apiKeyEncrypted).not.toContain('test-key');
    expect(await h.services.models.gateway.catalog()).toEqual({
      services: [
        expect.objectContaining({
          name: 'local',
          provider: 'openai-compatible',
        }),
        expect.objectContaining({ name: 'local-2' }),
      ],
      // The first chat model enabled is the default.
      defaultModel: { modelService: 'local', model: 'mock-model' },
    });
  });

  it('replaces and clears the key, switches a service off and deletes it, keeping its prices', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    await services.create(local());
    expect((await services.update('local', { apiKey: null })).apiKeySet).toBe(
      false,
    );
    expect(
      (await services.update('local', { apiKey: 'other' })).apiKeySet,
    ).toBe(true);
    await services.update('local', { enabled: false });
    expect(await h.services.models.gateway.catalog()).toEqual({
      services: [],
      defaultModel: null,
    });
    await h.services.prices.replace({
      prices: [
        {
          tool: 'online',
          modelService: 'local',
          model: 'mock-model',
          inputPerM: 1,
          outputPerM: 2,
        },
      ],
      subscriptions: [],
    });
    await services.remove('local');
    expect(await services.list()).toEqual([]);
    // The usage the service served keeps its cost: its prices stay, listed under a deleted service.
    const prices = await h.services.prices.list();
    expect(prices.items).toEqual([
      expect.objectContaining({ modelService: 'local', model: 'mock-model' }),
    ]);
    expect(prices.online).toEqual([
      expect.objectContaining({
        modelService: 'local',
        model: 'mock-model',
        serviceStatus: 'deleted',
      }),
    ]);
    await expect(services.remove('local')).rejects.toMatchObject({
      code: 'MODEL_SERVICE_NOT_FOUND',
    });
  });

  it('needs a base URL where the provider has no default, and an http(s) one', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    await expect(
      services.create({ title: 'Mine', provider: 'openai-compatible' }),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    await expect(
      services.create({
        title: 'Mine',
        provider: 'openai',
        baseUrl: 'ftp://example.com',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  });

  it('refuses to keep a key without the agents key', async () => {
    h = await createHarness({ secrets: null });
    await expect(
      h.services.models.services.create(local()),
    ).rejects.toMatchObject({ code: 'SECRETS_KEY_MISSING' });
  });

  it('keeps a saved key when only the path changes', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    await services.create(local());
    const baseUrl = mock.url + '/other';
    const draft = { service: 'local', baseUrl };
    expect(await services.models(draft)).toMatchObject({ ok: true });
    mock.answer({ text: ['ok'] });
    expect(
      await services.check({ ...draft, model: 'mock-model' }),
    ).toMatchObject({ ok: true });
    expect(mock.requests.at(-1)?.authorization).toBe('Bearer test-key');
    expect(await services.update('local', { baseUrl })).toMatchObject({
      baseUrl,
    });
  });

  it('compares blank addresses with the provider default origin', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    await services.create({
      ...local(),
      provider: 'openai',
      baseUrl: 'https://api.openai.com:443/custom',
    });
    const draft = { service: 'local', baseUrl: null };
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () =>
        Response.json(
          { error: { message: 'Incorrect API key.' } },
          { status: 401 },
        ),
      );
    try {
      await services.models(draft);
      expect(fetch).toHaveBeenCalled();
      fetch.mockClear();
      await services.check({ ...draft, model: 'gpt-4o' });
      expect(fetch).toHaveBeenCalled();
      expect(await services.update('local', { baseUrl: null })).toMatchObject({
        baseUrl: null,
      });
      for (const baseUrl of [
        'http://api.openai.com',
        'https://api.openai.com:8443',
        'https://other.example.com',
      ]) {
        const changed = { service: 'local', baseUrl };
        await expect(services.models(changed)).rejects.toThrow(/API key/);
        await expect(
          services.check({ ...changed, model: 'gpt-4o' }),
        ).rejects.toThrow(/API key/);
        await expect(services.update('local', { baseUrl })).rejects.toThrow(
          /API key/,
        );
      }
      await services.update('local', {
        baseUrl: mock.url,
        apiKey: 'replacement',
      });
      await expect(services.models(draft)).rejects.toThrow(/API key/);
      await expect(
        services.check({ ...draft, model: 'gpt-4o' }),
      ).rejects.toThrow(/API key/);
      await expect(services.update('local', { baseUrl: null })).rejects.toThrow(
        /API key/,
      );
    } finally {
      fetch.mockRestore();
    }
  });

  it('requires a new key for a different model endpoint or provider', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    await services.create(local());
    const baseUrl = 'https://other.example.com/v1';
    await expect(
      services.models({ service: 'local', baseUrl }),
    ).rejects.toThrow(/API key/);
    await expect(
      services.check({
        service: 'local',
        provider: 'openai',
        model: 'mock-model',
      }),
    ).rejects.toThrow(/API key/);
    await expect(
      services.update('local', { baseUrl, apiKey: null }),
    ).rejects.toThrow(/API key/);
    await expect(services.update('local', { baseUrl })).rejects.toThrow(
      /API key/,
    );
    expect(
      (await services.update('local', { baseUrl, apiKey: 'replacement' }))
        .baseUrl,
    ).toBe(baseUrl);
  });

  it('fetches models and checks one over a connection being edited or saved', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    // Before saving: what is being edited.
    expect(
      await services.models({
        provider: 'openai-compatible',
        baseUrl: mock.url,
        apiKey: 'test-key',
      }),
    ).toEqual({
      ok: true,
      items: [
        { id: 'mock-mini', kind: 'chat' },
        { id: 'mock-model', kind: 'chat' },
      ],
    });
    expect(
      await services.models({
        provider: 'openai-compatible',
        baseUrl: mock.url,
        apiKey: 'bad-key',
      }),
    ).toEqual({ ok: false, message: 'Incorrect API key.', reason: 'auth' });
    await services.create(local());
    // Saved: its key is used without being sent.
    expect(await services.models({ service: 'local' })).toMatchObject({
      ok: true,
    });
    mock.answer({ text: ['ok'] });
    expect(
      await services.check({ service: 'local', model: 'mock-model' }),
    ).toEqual({ ok: true, message: null });
    expect(mock.requests.at(-1)?.authorization).toBe('Bearer test-key');
    mock.answer({ status: 401, error: { message: 'Incorrect API key.' } });
    expect(
      await services.check({
        service: 'local',
        apiKey: 'bad-key',
        model: 'mock-model',
      }),
    ).toEqual({ ok: false, message: 'Incorrect API key.', reason: 'auth' });
  });

  it('rejects redirects and oversized model lists even without a content length', async () => {
    h = await createHarness();
    const server = createServer((request, response) => {
      if (request.url?.startsWith('/redirect')) {
        response.writeHead(307, { location: mock.url + '/models' }).end();
        return;
      }
      response.writeHead(200, { 'content-type': 'application/json' });
      response.write(' '.repeat(8 * 1024 * 1024));
      response.end('{"data":[{"id":"mock-model"}]}');
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    try {
      for (const path of ['redirect', 'large']) {
        const result = await h.services.models.services.models({
          ...local(),
          baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/${path}`,
        });
        expect(result.ok).toBe(false);
      }
    } finally {
      server.close();
    }
  });

  it('says whether the provider refused the key or was never reached, and neither when it is unknown', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    // A server that answers what the case sets, then a port nothing listens on.
    let answer = { status: 200, body: '{}' };
    const server = createServer((_request, response) => {
      response.writeHead(answer.status, {
        'content-type': 'application/json',
        // No kept-alive connection outlives the server, so the last requests are refused rather than cut off.
        connection: 'close',
      });
      response.end(answer.body);
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as AddressInfo;
    const connection = {
      provider: 'openai-compatible',
      baseUrl: `http://127.0.0.1:${port}/v1`,
      apiKey: 'any-key',
    };
    const ask = async (status: number, message: string, extra = {}) => {
      answer = {
        status,
        body: JSON.stringify({ error: { message, ...extra } }),
      };
      return services.models(connection);
    };
    try {
      expect(await ask(401, 'Wrong key.')).toEqual({
        ok: false,
        message: 'Wrong key.',
        reason: 'auth',
      });
      expect(
        await ask(400, 'API key not valid.', {
          details: [{ reason: 'API_KEY_INVALID' }],
        }),
      ).toMatchObject({ reason: 'auth' });
      for (const [status, message] of [
        [403, 'Your region is not supported.'],
        [404, 'No such path.'],
        [503, 'Overloaded.'],
      ] as const)
        expect(await ask(status, message)).toEqual({ ok: false, message });
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
    expect(await services.models(connection)).toEqual({
      ok: false,
      message: 'fetch failed (ECONNREFUSED)',
      // What the page says in the reader's language, beside what stopped the request.
      failure: { reason: 'unreachable' },
      reason: 'network',
    });
    expect(
      await services.check({ ...connection, model: 'any-model' }),
    ).toMatchObject({ ok: false, reason: 'network' });
  });

  it('names why a check or a list failed when the provider gave no words for it', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    let answer: { status: number; body: string } = { status: 503, body: '' };
    const server = createServer((_request, response) => {
      response.writeHead(answer.status).end(answer.body);
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const at = {
      provider: 'openai-compatible',
      baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`,
      apiKey: 'test-key',
    };
    const both = async () => [
      ((await services.models(at)) as { failure?: unknown }).failure,
      (await services.check({ ...at, model: 'm' })).failure,
    ];
    try {
      const status = { reason: 'httpStatus', status: 503 };
      expect(await both()).toEqual([status, status]);
      answer = { status: 200, body: '<html>Sign in</html>' };
      expect(await both()).toEqual([
        { reason: 'invalidModelList' },
        { reason: 'badResponse' },
      ]);
      // A timeout is one only when the time ran out.
      const timeout = vi
        .spyOn(AbortSignal, 'timeout')
        .mockImplementation(() =>
          AbortSignal.abort(new DOMException('Timed out', 'TimeoutError')),
        );
      expect(await both()).toEqual([
        { reason: 'timeout' },
        { reason: 'timeout' },
      ]);
      timeout.mockRestore();
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
    expect(await both()).toEqual([
      { reason: 'unreachable' },
      { reason: 'unreachable' },
    ]);
    expect(
      (await services.check({ provider: 'openai', apiKey: null, model: 'm' }))
        .failure,
    ).toEqual({ reason: 'noApiKey' });
    expect(
      await services.models({ provider: 'openai-compatible', apiKey: 'k' }),
    ).toMatchObject({ failure: { reason: 'baseUrlRequired' } });
    expect(
      await services.check({
        service: (await services.create(local())).name,
        model: 'mock-embed',
        kind: 'embedding',
        dimensions: 6,
        apiKey: 'test-key',
        provider: 'anthropic',
      }),
    ).toMatchObject({
      failure: { reason: 'kindUnsupported', provider: 'Anthropic' },
    });
  });

  it('says a model looks like another kind when it answers as that kind instead', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    await services.create(local());
    // The mock embeds any model: a model that will not chat but embeds looks like an embedding model.
    mock.answer({ status: 404, error: { message: 'Not a chat model.' } });
    const checked = await services.check({
      service: 'local',
      model: 'mock-model',
      kind: 'chat',
    });
    expect(checked).toMatchObject({ ok: false, looksLike: 'embedding' });
    expect(checked).not.toHaveProperty('code');
    // Checked as the kind it is, it answers.
    expect(
      await services.check({
        service: 'local',
        model: 'mock-model',
        kind: 'embedding',
      }),
    ).toEqual({ ok: true, message: null });
    // A key the provider refuses is the connection's problem, not the kind's.
    mock.answer({ status: 401, error: { message: 'Incorrect API key.' } });
    expect(
      await services.check({ service: 'local', model: 'mock-model' }),
    ).toEqual({ ok: false, message: 'Incorrect API key.', reason: 'auth' });
  });

  it('makes the first chat model enabled the default chat model, and keeps the one set', async () => {
    h = await createHarness();
    const services = h.services.models.services;
    expect(await services.defaults()).toEqual({
      chat: null,
      effectiveChat: null,
    });
    await services.create({
      ...local(),
      title: 'Vectors',
      models: [{ value: 'mock-embed', kind: 'embedding' }],
    });
    expect((await services.defaults()).chat).toBeNull();
    await services.update('vectors', {
      models: [
        { value: 'mock-embed', kind: 'embedding' },
        { value: 'mock-mini', label: 'Mini' },
      ],
    });
    expect(await services.defaults()).toEqual({
      chat: { modelService: 'vectors', model: 'mock-mini' },
      effectiveChat: {
        modelService: 'vectors',
        model: 'mock-mini',
        serviceTitle: 'Vectors',
        modelLabel: 'Mini',
      },
    });
    await services.create(local());
    await services.setDefaultChat(
      { modelService: 'local', model: 'mock-model' },
      'admin',
    );
    expect((await h.services.models.gateway.catalog()).defaultModel).toEqual({
      modelService: 'local',
      model: 'mock-model',
    });
    // The one set no longer offered, the first offered is used, until another is set.
    await services.update('local', { enabled: false });
    expect(await services.defaults()).toMatchObject({
      chat: { modelService: 'local', model: 'mock-model' },
      effectiveChat: { modelService: 'vectors', model: 'mock-mini' },
    });
    await expect(
      services.setDefaultChat(
        { modelService: 'vectors', model: 'mock-embed' },
        'admin',
      ),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  });

  it('adds models to what a service offers when updated, keeping what another update added meanwhile', async () => {
    h = await createHarness();
    await h.services.models.services.create(local());
    // Two people each add a model from what they last read: neither drops the other's.
    for (const value of ['review-a', 'review-b'])
      expect(
        (
          await h.request('PATCH', '/agents/services/local', {
            ...ADMIN,
            body: { addModels: [{ value, kind: 'chat' }] },
          })
        ).status,
      ).toBe(200);
    // One already offered keeps its stored label.
    const again = await h.request('PATCH', '/agents/services/local', {
      ...ADMIN,
      body: { addModels: [{ value: 'review-a', label: 'Changed' }] },
    });
    expect(
      (again.body.data.models as { value: string; label: string }[]).map(
        (model) => [model.value, model.label],
      ),
    ).toEqual([
      ['mock-model', 'mock-model'],
      ['review-a', 'review-a'],
      ['review-b', 'review-b'],
    ]);
    expect(
      (
        await h.request('PATCH', '/agents/services/local', {
          user: 'admin',
          can: ['agents.services/read'],
          body: { addModels: [{ value: 'review-c' }] },
        })
      ).status,
    ).toBe(403);
  });

  it('refuses a model’s thinking levels and ignores ones an earlier build saved', async () => {
    h = await createHarness();
    await h.services.models.services.create(local());
    for (const reasoning of [false, { levels: ['off', 'high'] }])
      expect(
        (
          await h.request('PATCH', '/agents/services/local', {
            ...ADMIN,
            body: { models: [{ value: 'mock-model', reasoning }] },
          })
        ).status,
      ).toBe(400);
    expect(
      (
        await h.request('PATCH', '/agents/services/local', {
          ...ADMIN,
          body: { models: [{ value: 'mock-model' }] },
        })
      ).status,
    ).toBe(200);
    await h.database
      .connection()
      .repository('agModelServices')
      .updateMany({
        filter: { name: 'local' },
        values: { models: [{ value: 'mock-model', reasoning: false }] },
      });
    const [service] = await h.services.models.services.list();
    expect(service!.models).toEqual([
      {
        value: 'mock-model',
        label: 'mock-model',
        kind: 'chat',
        capabilities: { webSearch: false },
        dimensions: null,
      },
    ]);
  });

  it('serves the routes behind agents.services read and manage', async () => {
    h = await createHarness();
    const reader = { user: 'bob', can: ['agents.services/read'] };
    expect((await h.request('GET', '/agents/services', reader)).status).toBe(
      200,
    );
    for (const [method, path] of [
      ['POST', '/agents/services'],
      ['PATCH', '/agents/services/local'],
      ['DELETE', '/agents/services/local'],
      ['POST', '/agents/discoverModels'],
      ['POST', '/agents/checkConnection'],
    ] as const)
      expect(
        (await h.request(method, path, { ...reader, body: {} })).status,
      ).toBe(403);
    expect(
      (await h.request('GET', '/agents/services', { user: 'eve' })).status,
    ).toBe(403);

    const created = await h.request('POST', '/agents/services', {
      ...ADMIN,
      body: local(),
    });
    expect(created.status).toBe(201);
    expect(
      await h.request('PATCH', '/agents/services/local', {
        ...ADMIN,
        body: { baseUrl: 'https://other.example.com/v1' },
      }),
    ).toMatchObject({
      status: 400,
      body: { error: { metadata: { reason: 'MODEL_KEY_REQUIRED' } } },
    });
    expect(JSON.stringify(created.body.data)).not.toContain('test-key');
    expect(
      (
        await h.request('POST', '/agents/services', {
          ...ADMIN,
          body: { title: 'X', provider: 'nope' },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await h.request('PATCH', '/agents/services/nope', {
          ...ADMIN,
          body: { title: 'X' },
        })
      ).status,
    ).toBe(404);
    mock.answer({ text: ['ok'] });
    expect(
      (
        await h.request('POST', '/agents/checkConnection', {
          ...ADMIN,
          body: { service: 'local', model: 'mock-model' },
        })
      ).body.data,
    ).toEqual({ ok: true, message: null });
    // Anyone signed in reads the catalog: names only.
    const catalog = await h.request('GET', '/settings/agents/models', {
      can: ['agents.agents/read'],
      user: 'eve',
    });
    expect(catalog.body.data).toEqual([
      {
        name: 'local',
        title: 'Local',
        provider: 'openai-compatible',
        models: [
          {
            value: 'mock-model',
            label: 'mock-model',
            kind: 'chat',
            capabilities: { webSearch: false },
            dimensions: null,
          },
        ],
      },
    ]);
    expect(
      (await h.request('DELETE', '/agents/services/local', ADMIN)).status,
    ).toBe(204);
  });
});
