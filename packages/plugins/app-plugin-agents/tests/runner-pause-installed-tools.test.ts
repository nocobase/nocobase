import { PROTOCOL_VERSION, RUNNER_ROUTES } from '@nocobase/agent-protocol';
import { afterEach, describe, expect, it } from 'vitest';

import { claim, createHarness, type Harness } from './harness.js';

const api = (route: string) => route.replace(/^\/api/u, '');

const heartbeat = {
  version: '0.0.2',
  features: [],
  tools: [{ kind: 'claude', authenticated: true }],
  active: [],
  load: { slots: 2, free: 2 },
};

describe('pausing a runner', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  it('stops new claims while held work runs to the end, for runners that know nothing of it', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    // Registered the way a runner from before the field does: no installedTools.
    const runner = await h.registerRunner({ ownerUserId: 'alice' });
    const first = await h.enqueue(agentId, '1');
    const [held] = await claim(h, runner, 2);
    expect(held.run.id).toBe(first);
    const second = await h.enqueue(agentId, '2');

    const paused = await h.request(
      'PATCH',
      `/agents/runners/${runner.runnerId}`,
      {
        user: 'alice',
        body: { paused: true },
      },
    );
    expect(paused.status).toBe(200);
    expect(paused.body.data.paused).toBe(true);
    expect(await claim(h, runner, 2)).toEqual([]);
    expect((await h.services.runs.get(second)).status).toBe('queued');

    // The run it already holds keeps going and finishes.
    await h.request('POST', `/agents/runners/runs/${first}/start`, {
      runnerKey: runner.key,
      body: {
        workDir: '/tmp/w',
        adapter: { kind: 'claude' },
        acceptsInput: true,
      },
    });
    const beat = await h.request('POST', api(RUNNER_ROUTES.heartbeat), {
      runnerKey: runner.key,
      body: { ...heartbeat, active: [{ runId: first }] },
    });
    expect(beat.status).toBe(200);
    const done = await h.request(
      'POST',
      `/agents/runners/runs/${first}/complete`,
      {
        runnerKey: runner.key,
        body: {
          summary: 'Done.',
          handledInputIds: held.inputs.map((input: { id: string }) => input.id),
        },
      },
    );
    expect(done.status).toBe(200);
    expect((await h.services.runs.get(first)).status).toBe('completed');

    // Resuming takes queued work again.
    await h.request('PATCH', `/agents/runners/${runner.runnerId}`, {
      user: 'alice',
      body: { paused: false },
    });
    expect((await claim(h, runner, 2)).map((p) => p.run.id)).toEqual([second]);
  });

  it('applies to a runner of an older protocol too', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const token = await h.services.runners.createRegistrationToken('owner', {
      trust: 'team',
    });
    const registered = await h.request('POST', api(RUNNER_ROUTES.register), {
      body: {
        registrationToken: token.token,
        name: 'old',
        hostname: 'old.local',
        os: 'linux',
        arch: 'x64',
        version: '0.0.1',
        protocolVersion: PROTOCOL_VERSION - 1,
        features: [],
        tools: [{ kind: 'claude', authenticated: true }],
      },
    });
    expect(registered.status).toBe(200);
    const runner = {
      runnerId: registered.body.data.runnerId as string,
      key: registered.body.data.runnerKey as string,
    };
    await h.request('POST', api(RUNNER_ROUTES.heartbeat), {
      runnerKey: runner.key,
      body: heartbeat,
    });
    const runId = await h.enqueue(agentId);
    await h.services.runners.update(runner.runnerId, { paused: true });
    expect(await claim(h, runner, 1)).toEqual([]);
    await h.services.runners.update(runner.runnerId, { paused: false });
    expect((await claim(h, runner, 1)).map((p) => p.run.id)).toEqual([runId]);
  });

  it('is open to the owner and managers of runners, not to others', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ trust: 'ownerOnly' });
    const path = `/agents/runners/${runner.runnerId}`;
    const stranger = await h.request('PATCH', path, {
      user: 'mallory',
      can: ['agents.runners/read'],
      body: { paused: true },
    });
    expect(stranger.status).toBe(403);
    const manager = await h.request('PATCH', path, {
      user: 'manager',
      can: ['agents.runners/manage'],
      body: { paused: true },
    });
    expect(manager.status).toBe(200);
    expect((await h.services.runners.get(runner.runnerId)).paused).toBe(true);
    // The manager still may not change other settings of a runner whose owner is active.
    const rename = await h.request('PATCH', path, {
      user: 'manager',
      can: ['agents.runners/manage'],
      body: { paused: false, name: 'renamed' },
    });
    expect(rename.status).toBe(403);
  });
});

describe('installed tools', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  const register = async (token: string, extra: object = {}) =>
    h.request('POST', api(RUNNER_ROUTES.register), {
      body: {
        registrationToken: token,
        name: 'laptop',
        hostname: 'laptop.local',
        os: 'darwin',
        arch: 'arm64',
        version: '0.0.1',
        protocolVersion: PROTOCOL_VERSION,
        features: [],
        tools: [],
        ...extra,
      },
    });

  it('connects with no tool enabled and keeps the installed tools a new runner reports', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken('owner', {
      enabledTools: [],
    });
    expect(token.enabledTools).toEqual([]);
    const response = await register(token.token, {
      installedTools: ['codex', 'claude', 'some-future-tool'],
    });
    expect(response.status).toBe(200);
    expect(response.body.data.enabledTools).toEqual([]);
    const runnerId = response.body.data.runnerId as string;
    const saved = await h.services.runners.get(runnerId);
    expect(saved.enabledTools).toEqual([]);
    // Known tools only, in the protocol's order.
    expect(saved.installedTools).toEqual(['claude', 'codex']);

    // A heartbeat that reports them replaces them; one that leaves them out keeps them.
    const key = response.body.data.runnerKey as string;
    await h.request('POST', api(RUNNER_ROUTES.heartbeat), {
      runnerKey: key,
      body: { ...heartbeat, tools: [], installedTools: ['opencode'] },
    });
    expect((await h.services.runners.get(runnerId)).installedTools).toEqual([
      'opencode',
    ]);
    await h.request('POST', api(RUNNER_ROUTES.heartbeat), {
      runnerKey: key,
      body: { ...heartbeat, tools: [] },
    });
    expect((await h.services.runners.get(runnerId)).installedTools).toEqual([
      'opencode',
    ]);
    const listed = await h.request('GET', '/agents/runners', { user: 'owner' });
    expect(listed.body.data[0]).toMatchObject({
      installedTools: ['opencode'],
      paused: false,
    });
  });

  it('keeps old registrations working: default tools, and null installed tools', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken('owner', {});
    expect(token.enabledTools).toEqual(['claude', 'codex']);
    const response = await register(token.token);
    expect(response.status).toBe(200);
    expect(response.body.data.enabledTools).toEqual(['claude', 'codex']);
    const saved = await h.services.runners.get(response.body.data.runnerId);
    expect(saved.installedTools).toBeNull();
    expect(saved.paused).toBe(false);
  });

  it('accepts a token request with an empty tool list over HTTP', async () => {
    h = await createHarness();
    const created = await h.request(
      'POST',
      '/agents/runners/registrationTokens',
      { user: 'owner', body: { enabledTools: [] } },
    );
    expect(created.status).toBe(201);
    expect(created.body.data.enabledTools).toEqual([]);
    const legacy = await h.request(
      'POST',
      '/agents/runners/registrationTokens',
      { user: 'owner', body: { enabledTools: ['codex'] } },
    );
    expect(legacy.body.data.enabledTools).toEqual(['codex']);
  });
});

describe('queued runs on the runner list', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  it('counts every queued run for readers and only their own for others', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    await h.registerRunner();
    await h.enqueue(agentId, '1', { actorUserId: 'alice' });
    await h.enqueue(agentId, '2', { actorUserId: 'bob' });
    await h.enqueue(agentId, '3', { actorUserId: 'bob' });
    const reader = await h.request('GET', '/agents/runners', {
      user: 'carol',
      can: ['agents.runners/read'],
    });
    expect(reader.body.meta).toEqual({ total: 1, queuedRuns: 3 });
    const bob = await h.request('GET', '/agents/runners', { user: 'bob' });
    expect(bob.body.meta.queuedRuns).toBe(2);
  });
});
