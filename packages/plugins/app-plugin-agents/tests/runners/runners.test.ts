import {
  MIN_PROTOCOL_VERSION,
  PROTOCOL_VERSION,
} from '@nocobase/agent-protocol';
import { afterEach, describe, expect, it } from 'vitest';

import type { AgentsNotice } from '../../server/tokens.js';
import { claim, createHarness, type Harness } from './harness.js';

const registration = (token: string) => ({
  registrationToken: token,
  name: 'laptop',
  hostname: 'laptop.local',
  os: 'darwin',
  arch: 'arm64',
  version: '0.0.1',
  protocolVersion: PROTOCOL_VERSION,
  features: ['input'],
  tools: [{ kind: 'claude', authenticated: true }],
});

const heartbeat = {
  version: '0.0.2',
  features: ['input', 'steer'],
  tools: [{ kind: 'claude', authenticated: true }],
  active: [],
  load: { slots: 1, free: 1 },
};

describe('runners', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  it('revokes every prior registration and key for the same owner, name and host', async () => {
    h = await createHarness();
    const register = async (owner: string, overrides = {}) => {
      const token = await h.services.runners.createRegistrationToken(owner, {});
      return h.services.runners.register({
        ...registration(token.token),
        features: [],
        tools: [],
        ...overrides,
      });
    };
    const otherOwner = await register('bob');
    const otherHost = await register('alice', { hostname: 'other.local' });
    const otherName = await register('alice', { name: 'other' });
    const old = await register('alice');
    const runId = await h.enqueue(await h.createAgent());
    await h.services.runners.update(old.runnerId, { trust: 'team' });
    // Install a usable tool before the old runtime claims work.
    await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: old.runnerKey,
      body: heartbeat,
    });
    const claimed = await h.request('POST', '/agents/runners/claim', {
      runnerKey: old.runnerKey,
      body: { free: 1 },
    });
    expect(claimed.body.data.runs[0].run.id).toBe(runId);
    const fresh = await register('alice');
    expect(fresh.runnerId).not.toBe(old.runnerId);
    expect((await h.services.runners.get(old.runnerId)).status).toBe('revoked');
    for (const request of ['/heartbeat', '/claim']) {
      const refused = await h.request('POST', `/agents/runners${request}`, {
        runnerKey: old.runnerKey,
        body: request === '/heartbeat' ? heartbeat : { free: 1 },
      });
      expect(refused.status).toBe(401);
      expect(refused.body.error.reason).toBe('RUNNER_REVOKED');
    }
    await h.services.sweeper.sweep();
    expect((await h.services.runs.get(runId)).status).toBe('queued');
    for (const kept of [otherOwner, otherHost, otherName, fresh])
      expect((await h.services.runners.get(kept.runnerId)).status).toBe(
        'online',
      );
  });

  it('repeatedly replaces the current registration without changing already revoked records', async () => {
    h = await createHarness();
    const register = async () => {
      const token = await h.services.runners.createRegistrationToken(
        'alice',
        {},
      );
      return h.services.runners.register({
        ...registration(token.token),
        features: [],
        tools: [],
      });
    };
    const first = await register();
    h.clock.advance(1000);
    const second = await register();
    const revoked = await h.services.runners.get(first.runnerId);
    h.clock.advance(1000);
    const third = await register();
    expect(await h.services.runners.get(first.runnerId)).toEqual(revoked);
    for (const old of [first, second]) {
      expect((await h.services.runners.get(old.runnerId)).status).toBe(
        'revoked',
      );
      await expect(
        h.services.runners.authenticate(old.runnerKey),
      ).rejects.toMatchObject({
        code: 'RUNNER_REVOKED',
      });
    }
    expect((await h.services.runners.authenticate(third.runnerKey)).id).toBe(
      third.runnerId,
    );
  });

  it('cleans up multiple active records and all their keys on the next registration', async () => {
    h = await createHarness();
    const register = async (name = 'laptop') => {
      const token = await h.services.runners.createRegistrationToken(
        'alice',
        {},
      );
      return h.services.runners.register({
        ...registration(token.token),
        name,
        features: [],
        tools: [],
      });
    };
    const first = await register();
    const second = await register('temporary');
    // Reproduce the records simultaneous registrations can leave behind without relying on a race.
    await h.database
      .connection()
      .repository('agRunners')
      .updateMany({
        filter: { id: second.runnerId },
        values: { name: 'laptop' },
      });
    for (const old of [first, second])
      expect((await h.services.runners.authenticate(old.runnerKey)).id).toBe(
        old.runnerId,
      );
    const fresh = await register();
    for (const old of [first, second]) {
      expect((await h.services.runners.get(old.runnerId)).status).toBe(
        'revoked',
      );
      const keys = await h.database
        .connection()
        .repository('agRunnerCredentials')
        .findMany({
          filter: { runnerId: old.runnerId },
        });
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) expect(key.revokedAt).toBeTruthy();
      await expect(
        h.services.runners.authenticate(old.runnerKey),
      ).rejects.toMatchObject({
        code: 'RUNNER_REVOKED',
      });
    }
    expect((await h.services.runners.authenticate(fresh.runnerKey)).id).toBe(
      fresh.runnerId,
    );
  });

  it('leaves the current runner usable when a replacement token is invalid', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken('alice', {});
    const current = await h.services.runners.register({
      ...registration(token.token),
      features: [],
      tools: [],
    });
    await expect(
      h.services.runners.register({
        ...registration(token.token),
        features: [],
        tools: [],
      }),
    ).rejects.toMatchObject({ code: 'REGISTRATION_TOKEN_INVALID' });
    const expired = await h.services.runners.createRegistrationToken(
      'alice',
      {},
    );
    h.clock.advance(11 * 60_000);
    await expect(
      h.services.runners.register({
        ...registration(expired.token),
        features: [],
        tools: [],
      }),
    ).rejects.toMatchObject({ code: 'REGISTRATION_TOKEN_INVALID' });
    expect((await h.services.runners.authenticate(current.runnerKey)).id).toBe(
      current.runnerId,
    );
  });

  it('advertises the protocol it speaks in every heartbeat answer', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const beat = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect(beat.status).toBe(200);
    expect(beat.body.data.protocolVersion).toBe(PROTOCOL_VERSION);
  });

  it('replaces installation and login status from heartbeats in the stored runner and page query', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    for (const tools of [
      [],
      [
        {
          kind: 'opencode',
          version: '2.0.28',
          path: '/first/opencode',
          authenticated: false,
        },
      ],
      [
        {
          kind: 'opencode',
          version: '2.0.29',
          path: '/first/opencode',
          authenticated: true,
        },
      ],
      [
        {
          kind: 'opencode',
          version: '2.0.30',
          path: '/second/opencode',
          authenticated: false,
        },
      ],
      [],
    ]) {
      const beat = await h.request('POST', '/agents/runners/heartbeat', {
        runnerKey: runner.key,
        body: { ...heartbeat, tools },
      });
      expect(beat.status).toBe(200);
      expect((await h.services.runners.get(runner.runnerId)).tools).toEqual(
        tools,
      );
      const read = await h.request(
        'GET',
        `/settings/agents/runners/${runner.runnerId}`,
        { user: 'reader', can: ['agents.runners/read'] },
      );
      expect(read.status).toBe(200);
      expect(read.body.data.tools).toEqual(
        tools.map(({ path: _path, ...tool }) => tool),
      );
    }
  });

  it('merges heartbeat disk readings with directory diagnostics, blocks claims while low, and resumes after recovery', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const agent = await h.createAgent();
    const runId = await h.enqueue(agent);
    const disk = { freeBytes: 1, totalBytes: 1000, minFreeBytes: 100 };
    await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: { ...heartbeat, disk },
    });
    expect(await h.services.runners.get(runner.runnerId)).toMatchObject({
      status: 'online',
      workspaceUsage: { disk, measuredAt: null, workspaces: [] },
    });
    const directory = {
      workDir: '/work/SMP-1',
      subjectKey: 'SMP-1',
      lastUsedAt: h.clock.now().toISOString(),
      unpushed: true,
      sizeBytes: 321,
    };
    const report = await h.request('POST', '/agents/runners/workspaces', {
      runnerKey: runner.key,
      body: {
        workspaces: [],
        reportId: 'directory-report',
        directories: [directory],
        disk: { ...disk, freeBytes: 500 },
      },
    });
    expect(report.status).toBe(200);
    expect(await h.services.runners.get(runner.runnerId)).toMatchObject({
      workspaceUsage: {
        disk,
        workspaces: [
          expect.objectContaining({ sizeBytes: 321, subjectKey: 'SMP-1' }),
        ],
      },
    });
    expect(await claim(h, runner)).toEqual([]);
    const second = await h.registerRunner();
    const [payload] = await claim(h, second);
    expect(payload.run.id).toBe(runId);
    await h.request('POST', `/agents/runners/runs/${runId}/fail`, {
      runnerKey: second.key,
      body: { reason: 'runnerDiskFull' },
    });
    await h.enqueue(agent);
    await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: { ...heartbeat, disk: { ...disk, freeBytes: 200 } },
    });
    expect(await h.services.runners.get(runner.runnerId)).toMatchObject({
      workspaceUsage: {
        disk: { freeBytes: 200 },
        workspaces: [expect.objectContaining({ sizeBytes: 321 })],
      },
    });
    expect(await claim(h, runner)).toHaveLength(1);
  });

  it('registers and heartbeats old runners and the current output-block capability', async () => {
    h = await createHarness();
    for (const [protocolVersion, features] of [
      [8, ['input', 'npm']],
      [PROTOCOL_VERSION - 1, ['input', 'npm', 'gitCredentials']],
      [PROTOCOL_VERSION, ['input', 'npm', 'gitCredentials', 'outputBlocks']],
    ] as const) {
      const token = await h.services.runners.createRegistrationToken(null, {});
      const response = await h.request('POST', '/agents/runners/register', {
        headers: { 'x-nocobase-protocol': String(protocolVersion) },
        body: { ...registration(token.token), protocolVersion, features },
      });
      expect(response.status).toBe(200);
      expect(
        await h.services.runners.get(response.body.data.runnerId),
      ).toMatchObject({
        protocolVersion,
        features: [...features],
      });
      const beat = await h.request('POST', '/agents/runners/heartbeat', {
        runnerKey: response.body.data.runnerKey,
        headers: { 'x-nocobase-protocol': String(protocolVersion) },
        body: { ...heartbeat, features },
      });
      expect(beat.status).toBe(200);
      expect(beat.body.data.compatibility).toBeUndefined();
    }
  });

  it('persists per-runner capabilities from heartbeats and exposes suggestions through existing visibility', async () => {
    h = await createHarness();
    // No agent may be given work yet, so a reader of agents is no one who may use one.
    const agentId = await h.createAgent({ status: 'disabled' });
    const agentBefore = await h.services.agents.get(agentId);
    const first = await h.registerRunner();
    const other = await h.registerRunner({
      tools: [
        {
          kind: 'pi',
          authenticated: true,
          models: [{ id: 'other-model' }],
          modelsDetectionStatus: 'detected',
        },
      ],
    });
    const reported = {
      kind: 'pi',
      authenticated: true,
      path: '/private/bin/pi',
      models: [
        {
          id: 'gpt-6-sol',
          efforts: ['high'],
          config: { token: 'must-be-stripped' },
        },
      ],
      modelsDetectedAt: '2026-10-09T10:00:00.000Z',
      modelsDetectionStatus: 'detected',
    };
    const response = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: first.key,
      body: {
        ...heartbeat,
        tools: [
          reported,
          {
            kind: 'claude',
            authenticated: true,
            modelsDetectionStatus: 'unsupported',
          },
        ],
      },
    });
    expect(response.status).toBe(200);
    const stored = await h.services.runners.get(first.runnerId);
    expect(stored.tools[0]).toMatchObject({
      models: [{ id: 'gpt-6-sol', efforts: ['high'] }],
      modelsDetectedAt: reported.modelsDetectedAt,
    });
    expect(JSON.stringify(stored.tools)).not.toContain('must-be-stripped');
    const reader = await h.request(
      'GET',
      `/settings/agents/runners/${first.runnerId}`,
      {
        user: 'reader',
        can: ['agents.runners/read'],
      },
    );
    expect(reader.status).toBe(200);
    expect(reader.body.data.tools).toEqual([
      {
        kind: 'pi',
        authenticated: true,
        models: [{ id: 'gpt-6-sol', efforts: ['high'] }],
        modelsDetectedAt: reported.modelsDetectedAt,
        modelsDetectionStatus: 'detected',
      },
      {
        kind: 'claude',
        authenticated: true,
        modelsDetectionStatus: 'unsupported',
      },
    ]);
    expect(reader.body.data.hostname).toBeNull();
    expect(JSON.stringify(reader.body.data)).not.toContain('/private');
    const denied = await h.request(
      'GET',
      `/me/agents/runners/${first.runnerId}`,
      {
        user: 'stranger',
      },
    );
    expect(denied.status).toBe(404);
    expect(
      (await h.services.runners.get(other.runnerId)).tools[0]?.models,
    ).toEqual([{ id: 'other-model' }]);
    expect(
      (
        await h.request('POST', '/agents/runners/heartbeat', {
          runnerKey: first.key,
          body: {
            ...heartbeat,
            tools: [
              {
                kind: 'pi',
                authenticated: true,
                modelsDetectionStatus: 'failed',
                modelsDetectionError: 'Model listing command failed',
                modelsDetectionDetail: 'pi --list-models exited with code 1',
              },
            ],
          },
        })
      ).status,
    ).toBe(200);
    expect(
      (await h.services.runners.get(first.runnerId)).tools[0]?.models,
    ).toBeUndefined();
    const failed = await h.request(
      'GET',
      `/me/agents/runners/${first.runnerId}`,
      {
        user: 'owner',
      },
    );
    expect(failed.body.data.tools).toMatchObject([
      {
        kind: 'pi',
        modelsDetectionStatus: 'failed',
        modelsDetectionError: 'Model listing command failed',
        modelsDetectionDetail: 'pi --list-models exited with code 1',
      },
    ]);
    expect(
      (
        await h.request('POST', '/agents/runners/heartbeat', {
          runnerKey: first.key,
          body: heartbeat,
        })
      ).status,
    ).toBe(200);
    expect(
      (await h.services.runners.get(first.runnerId)).tools[0]
        ?.modelsDetectionStatus,
    ).toBeUndefined();
    expect(await h.services.agents.get(agentId)).toEqual(agentBefore);
  });

  it('discards invalid capability suggestions without disrupting registration, heartbeats or claims', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken('owner', {
      trust: 'team',
    });
    const reported = {
      kind: 'claude',
      authenticated: true,
      models: [
        { id: 'https://private.example/model' },
        { id: 'sk-1' + 'x'.repeat(48) },
        { id: 'invalid model id' },
        {
          id: 'claude-sonnet-4@20250514',
          config: { token: 'must-be-stripped' },
        },
      ],
      modelsDetectedAt: 'invalid-date',
      modelsDetectionStatus: 'future-status',
      modelsDetectionError: 'future-error',
      modelsDetectionDetail: 'password=synthetic-secret',
    };
    const registered = await h.request('POST', '/agents/runners/register', {
      body: { ...registration(token.token), tools: [reported] },
    });
    expect(registered.status).toBe(200);
    const runnerId = registered.body.data.runnerId as string;
    const key = registered.body.data.runnerKey as string;
    const expected = [
      {
        kind: 'claude',
        authenticated: true,
        models: [{ id: 'claude-sonnet-4@20250514' }],
      },
    ];
    expect((await h.services.runners.get(runnerId)).tools).toEqual(expected);
    const beat = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: key,
      body: {
        ...heartbeat,
        tools: [{ ...reported, modelsDetectionStatus: 'failed' }],
      },
    });
    expect(beat.status).toBe(200);
    expect((await h.services.runners.get(runnerId)).tools).toEqual([
      { ...expected[0], modelsDetectionStatus: 'failed' },
    ]);
    const runId = await h.enqueue(await h.createAgent());
    const claimed = await h.request('POST', '/agents/runners/claim', {
      runnerKey: key,
      body: { free: 1 },
    });
    expect(claimed.status).toBe(200);
    expect(claimed.body.data.runs).toEqual([
      expect.objectContaining({ run: expect.objectContaining({ id: runId }) }),
    ]);
    expect(
      (
        await h.request('POST', '/agents/runners/heartbeat', {
          runnerKey: key,
          body: {
            ...heartbeat,
            tools: [{ kind: 'claude', authenticated: 'yes' }],
          },
        })
      ).status,
    ).toBe(400);
  });

  it('registers once with a one-time token, keeping its trust, owner and reported tools', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken('alice', {
      trust: 'ownerOnly',
    });
    const first = await h.request('POST', '/agents/runners/register', {
      body: registration(token.token),
    });
    expect(first.status).toBe(200);
    expect(first.body.data.runnerKey).toMatch(/^fgk_/u);
    const runner = await h.services.runners.get(first.body.data.runnerId);
    expect(runner).toMatchObject({
      trust: 'ownerOnly',
      ownerUserId: 'alice',
      tools: [{ kind: 'claude', authenticated: true }],
      status: 'online',
    });
    expect(runner).not.toHaveProperty('labels');

    const again = await h.request('POST', '/agents/runners/register', {
      body: registration(token.token),
    });
    expect(again.status).toBe(401);
    expect(again.body.error.reason).toBe('REGISTRATION_TOKEN_INVALID');
  });

  it('gives the runner the coding tools its token enables, whatever it reports', async () => {
    h = await createHarness();
    const register = async (input: {
      enabledTools?: readonly ('claude' | 'codex' | 'opencode' | 'pi')[] | null;
    }) => {
      const token = await h.services.runners.createRegistrationToken(
        'alice',
        input,
      );
      const response = await h.request('POST', '/agents/runners/register', {
        body: {
          ...registration(token.token),
          tools: [
            { kind: 'claude', authenticated: true },
            { kind: 'codex', authenticated: true },
          ],
        },
      });
      return { token, runnerId: response.body.data.runnerId as string };
    };

    const only = await register({ enabledTools: ['codex'] });
    expect(only.token.enabledTools).toEqual(['codex']);
    const runner = await h.services.runners.get(only.runnerId);
    expect(runner.enabledTools).toEqual(['codex']);
    // Every reported tool stays visible, enabled or not.
    expect(runner.tools.map((tool) => tool.kind)).toEqual(['codex']);

    // New tokens default to the two common tools; explicit selections never grow with the catalog.
    const plain = await h.services.runners.createRegistrationToken('alice', {});
    expect(plain.enabledTools).toEqual(['claude', 'codex']);
    expect(
      (await h.services.runners.get((await register({})).runnerId))
        .enabledTools,
    ).toEqual(['claude', 'codex']);
    expect(
      (
        await h.services.runners.get(
          (
            await register({
              enabledTools: ['pi', 'opencode', 'codex', 'claude'],
            })
          ).runnerId,
        )
      ).enabledTools,
    ).toEqual(['claude', 'codex', 'opencode', 'pi']);
  });

  it('uses only online registration slots, defaulting to three', async () => {
    h = await createHarness();
    const register = async (
      tokenSlots: number | null | undefined,
      slots?: number,
    ) => {
      const token = await h.services.runners.createRegistrationToken(
        'alice',
        tokenSlots === undefined ? {} : { slots: tokenSlots },
      );
      expect(token.slots).toBe(tokenSlots ?? null);
      const response = await h.request('POST', '/agents/runners/register', {
        body: {
          ...registration(token.token),
          ...(slots === undefined ? {} : { slots }),
        },
      });
      expect(response.body.data.slots).toBeDefined();
      const runner = await h.services.runners.get(response.body.data.runnerId);
      expect(response.body.data.slots).toBe(runner.slots);
      return runner.slots;
    };
    expect(await register(4)).toBe(4);
    expect(await register(4, 2)).toBe(4);
    expect(await register(null)).toBe(3);
    expect(await register(undefined, 9)).toBe(3);

    const created = await h.request(
      'POST',
      '/me/agents/runners/registrationTokens',
      { user: 'alice', body: { slots: 5 } },
    );
    expect(created.status).toBe(201);
    expect(created.body.data.slots).toBe(5);
    for (const slots of [0, 65, 1.5])
      expect(
        (
          await h.request('POST', '/me/agents/runners/registrationTokens', {
            user: 'alice',
            body: { slots },
          })
        ).status,
      ).toBe(400);
  });

  it('keeps the tool choice across heartbeats and changes it on request', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ enabledTools: ['codex'] });
    await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect(
      (await h.services.runners.get(runner.runnerId)).enabledTools,
    ).toEqual(['codex']);
    const updated = await h.services.runners.update(runner.runnerId, {
      enabledTools: ['codex', 'claude'],
    });
    expect(updated.enabledTools).toEqual(['claude', 'codex']);
    expect(
      (await h.services.runners.update(runner.runnerId, { enabledTools: [] }))
        .enabledTools,
    ).toEqual([]);
    expect(
      (await h.services.runners.update(runner.runnerId, { enabledTools: null }))
        .enabledTools,
    ).toEqual(['claude', 'codex', 'opencode', 'pi']);
  });

  it('keeps the variable names a runner reports it provides, names only', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken('alice', {});
    const registered = await h.request('POST', '/agents/runners/register', {
      body: { ...registration(token.token), variables: ['PI_KEY'] },
    });
    const { runnerId, runnerKey } = registered.body.data as {
      runnerId: string;
      runnerKey: string;
    };
    expect((await h.services.runners.get(runnerId)).variables).toEqual([
      'PI_KEY',
    ]);
    const beat = (variables?: unknown) =>
      h.request('POST', '/agents/runners/heartbeat', {
        runnerKey,
        body: {
          ...heartbeat,
          ...(variables === undefined ? {} : { variables }),
        },
      });
    expect((await beat(['ZED', 'HTTPS_PROXY', 'ZED'])).status).toBe(200);
    expect((await h.services.runners.get(runnerId)).variables).toEqual([
      'HTTPS_PROXY',
      'ZED',
    ]);
    // A value is never a name.
    expect((await beat(['KEY=value'])).status).toBe(400);
    // A runner from before they were reported leaves them out: unknown.
    await beat();
    expect((await h.services.runners.get(runnerId)).variables).toBeNull();
    const page = await h.request('GET', `/me/agents/runners/${runnerId}`, {
      user: 'alice',
    });
    expect(page.body.data.variables).toBeNull();
  });

  it('shows whoever sees a runner what it takes work for and what it holds', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId);
    await claim(h, runner);
    const list = await h.request('GET', '/me/agents/runners', {
      user: 'owner',
    });
    expect(list.body.data[0].takes).toEqual([{ id: agentId, name: 'Coder' }]);
    const work = await h.request(
      'GET',
      `/me/agents/runners/${runner.runnerId}/work`,
      { user: 'owner' },
    );
    expect(work.body.data).toEqual([
      expect.objectContaining({
        id: runId,
        kind: 'run',
        path: '/samples/1',
      }),
    ]);
    expect(
      (
        await h.request('GET', `/me/agents/runners/${runner.runnerId}/work`, {
          user: 'stranger',
        })
      ).status,
    ).toBe(404);
  });

  it('shows the host name and tool paths to the owner, the managers of runners and those who may use an agent', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ status: 'disabled' });
    const runner = await h.registerRunner({
      tools: [
        {
          kind: 'claude',
          version: '2.1.0',
          path: '/Users/alice/.local/bin/claude',
          authenticated: true,
        },
      ],
    });
    const view = async (user: string, can: readonly string[] = []) =>
      (
        await h.request(
          'GET',
          `/${can.length ? 'settings' : 'me'}/agents/runners/${runner.runnerId}`,
          {
            user,
            can,
          },
        )
      ).body.data;

    for (const manager of [
      await view('owner'),
      await view('admin', ['agents.runners/manage']),
    ]) {
      expect(manager.hostname).toBe('host');
      expect(manager.tools).toEqual([
        expect.objectContaining({ path: '/Users/alice/.local/bin/claude' }),
      ]);
    }
    const reader = await view('reader', ['agents.runners/read']);
    expect(reader).toMatchObject({ name: 'runner', canManage: false });
    expect(reader.hostname).toBeNull();
    expect(reader.tools).toEqual([
      { kind: 'claude', version: '2.1.0', authenticated: true },
    ]);
    expect(JSON.stringify(reader)).not.toContain('/Users/alice');
    const list = await h.request('GET', '/settings/agents/runners', {
      user: 'reader',
      can: ['agents.runners/read'],
    });
    expect(list.body.data[0].hostname).toBeNull();
    expect(JSON.stringify(list.body.data)).not.toContain('/Users/alice');
    // Once an agent may be given work, everyone signed in may use it, and sees where it runs.
    await h.enableAgent(agentId);
    const usersList = await h.request('GET', '/settings/agents/runners', {
      user: 'user',
      can: ['agents.runners/read'],
    });
    expect(usersList.body.data[0].hostname).toBe('host');
  });

  it('lists a runner’s latest runs, newest first, whatever their status', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId);
    await claim(h, runner);
    const runs = await h.request(
      'GET',
      `/me/agents/runners/${runner.runnerId}/runs`,
      { user: 'owner' },
    );
    expect(runs.status).toBe(200);
    expect(runs.body.data).toEqual([
      expect.objectContaining({
        id: runId,
        title: 'Coder',
        status: 'dispatched',
        path: '/samples/1',
      }),
    ]);
    expect(
      (
        await h.request('GET', `/me/agents/runners/${runner.runnerId}/runs`, {
          user: 'stranger',
        })
      ).status,
    ).toBe(404);
  });

  it('says whether the application gives runners jobs', async () => {
    h = await createHarness();
    const { runnerId: id } = await h.registerRunner();
    const offers = async () =>
      (await h.request('GET', `/me/agents/runners/${id}`, { user: 'owner' }))
        .body.data.offersJobs;
    expect(await offers()).toBe(false);
    h.services.jobs.register('preview.build', { executor: 'build' });
    expect(await offers()).toBe(true);
  });

  it('refuses an expired token', async () => {
    h = await createHarness();
    const token = await h.services.runners.createRegistrationToken(null, {});
    h.clock.advance(11 * 60_000);
    const late = await h.request('POST', '/agents/runners/register', {
      body: registration(token.token),
    });
    expect(late.status).toBe(401);
  });

  it.each([MIN_PROTOCOL_VERSION - 1, PROTOCOL_VERSION + 1])(
    'keeps unsupported protocol %s connected as upgrade_required, gives it no work, and tells its owner once',
    async (old) => {
      h = await createHarness();
      const notices: AgentsNotice[] = [];
      h.services.events.on('notice', (event) => notices.push(event.notice));
      const cleared: unknown[] = [];
      h.services.events.on('notice.cleared', (event) =>
        cleared.push(event.notice),
      );
      await h.enqueue(await h.createAgent());
      const headers = { 'x-nocobase-protocol': String(old) };

      // It registers, with features this application does not know dropped rather than refused.
      const token = await h.services.runners.createRegistrationToken('alice', {
        trust: 'team',
      });
      const registered = await h.request('POST', '/agents/runners/register', {
        headers,
        body: {
          ...registration(token.token),
          protocolVersion: old,
          features: ['input', 'environments'],
          labels: ['gpu'],
        },
      });
      expect(registered.status).toBe(200);
      const key = registered.body.data.runnerKey as string;
      const id = registered.body.data.runnerId as string;
      expect(await h.services.runners.get(id)).toMatchObject({
        status: 'upgrade_required',
        protocolVersion: old,
        features: ['input'],
      });
      expect(notices).toEqual([
        expect.objectContaining({
          type: 'runner_upgrade_required',
          userIds: ['alice'],
          subject: { kind: 'runner', id, label: 'laptop' },
          params: expect.objectContaining({
            protocolVersion: old,
            minProtocolVersion: MIN_PROTOCOL_VERSION,
            maxProtocolVersion: PROTOCOL_VERSION,
            runnerVersion: '0.0.1',
          }),
        }),
      ]);

      // Heartbeats are answered with the verdict; whatever it holds is released.
      const beat = await h.request('POST', '/agents/runners/heartbeat', {
        runnerKey: key,
        headers,
        body: { ...heartbeat, active: [{ runId: 'r1' }], extra: true },
      });
      expect(beat.status).toBe(200);
      expect(beat.body.data).toMatchObject({
        ok: true,
        compatibility: {
          status: 'upgradeRequired',
          runnerProtocolVersion: old,
          minProtocolVersion: MIN_PROTOCOL_VERSION,
          protocolVersion: PROTOCOL_VERSION,
        },
        release: ['r1'],
      });
      // Claims find no work, and run reports are refused.
      const claimed = await h.request('POST', '/agents/runners/claim', {
        runnerKey: key,
        headers,
        body: { free: 1 },
      });
      expect(claimed.body.data).toEqual({ runs: [] });
      const report = await h.request('POST', '/agents/runners/runs/r1/lease', {
        runnerKey: key,
        headers,
        body: {},
      });
      expect(report.status).toBe(400);
      expect(report.body.error.reason).toBe('PROTOCOL_UNSUPPORTED');
      // The runtimes page says what it needs.
      const listed = await h.request('GET', `/me/agents/runners/${id}`, {
        user: 'alice',
      });
      expect(listed.body.data).toMatchObject({
        status: 'upgrade_required',
        protocolVersion: old,
        requiredProtocol: { min: MIN_PROTOCOL_VERSION, max: PROTOCOL_VERSION },
      });
      // Silent, it goes offline; calling again it is still told, but its owner is not told twice.
      h.clock.advance(200_000);
      await h.services.runners.markOffline(
        new Date(h.clock.now().getTime() - 150_000),
      );
      expect((await h.services.runners.get(id)).status).toBe('offline');
      await h.request('POST', '/agents/runners/heartbeat', {
        runnerKey: key,
        headers,
        body: heartbeat,
      });
      expect((await h.services.runners.get(id)).status).toBe(
        'upgrade_required',
      );
      expect(new Set(notices.map((notice) => notice.key)).size).toBe(1);

      // Upgraded, it is online and takes the queued run.
      const upgraded = await h.request('POST', '/agents/runners/claim', {
        runnerKey: key,
        body: { free: 1 },
      });
      expect(upgraded.body.data.runs).toHaveLength(1);
      expect(await h.services.runners.get(id)).toMatchObject({
        status: 'online',
        protocolVersion: PROTOCOL_VERSION,
      });
      // Its owner's notice is over, once.
      expect(cleared).toEqual([
        {
          type: 'runner_upgrade_required',
          subject: { kind: 'runner', id, label: 'laptop' },
        },
      ]);
      await h.request('POST', '/agents/runners/heartbeat', {
        runnerKey: key,
        body: heartbeat,
      });
      expect(cleared).toHaveLength(1);
    },
  );

  it('refuses a runner whose owner can no longer act, until they can again', async () => {
    h = await createHarness();
    const disabled = new Set<string>(['alice']);
    h.services.people.provide({
      names: () => Promise.resolve(new Map()),
      list: () => Promise.resolve([]),
      inactive: (_conn, ids) =>
        Promise.resolve(new Set(ids.filter((id) => disabled.has(id)))),
    });
    const runner = await h.registerRunner({ ownerUserId: 'alice' });
    const refused = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect(refused.status).toBe(401);
    expect(refused.body.error.reason).toBe('RUNNER_OWNER_DISABLED');
    disabled.clear();
    const accepted = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect(accepted.status).toBe(200);
  });

  it('takes heartbeats, then refuses a revoked runner', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const beat = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect(beat.status).toBe(200);
    expect(beat.body.data).toMatchObject({
      ok: true,
      cancelRequested: [],
      release: [],
    });
    expect(await h.services.runners.get(runner.runnerId)).toMatchObject({
      version: '0.0.2',
      features: ['input', 'steer'],
    });

    const unknown = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: 'fgk_nope',
      body: heartbeat,
    });
    expect(unknown.status).toBe(401);
    expect(unknown.body.error.reason).toBe('RUNNER_KEY_INVALID');

    await h.services.runners.revoke(runner.runnerId);
    const revoked = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect(revoked.status).toBe(401);
    expect(revoked.body.error.reason).toBe('RUNNER_REVOKED');
  });

  it('marks silent runners offline and brings them back when they call', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    h.clock.advance(151_000);
    expect((await h.services.sweeper.sweep()).runnersOffline).toBe(1);
    expect((await h.services.runners.get(runner.runnerId)).status).toBe(
      'offline',
    );
    await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: heartbeat,
    });
    expect((await h.services.runners.get(runner.runnerId)).status).toBe(
      'online',
    );
  });
});
