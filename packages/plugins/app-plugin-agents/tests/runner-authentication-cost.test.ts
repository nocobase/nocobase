import { PROTOCOL_VERSION, TIMINGS } from '@nocobase/agent-protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { claim, createHarness, type Harness } from './harness.js';

interface QueryEvents {
  on(event: 'query', listener: (query: { sql: string }) => void): void;
  off(event: 'query', listener: (query: { sql: string }) => void): void;
}

function timestampWrites(queries: readonly string[]) {
  return {
    runner: queries.filter((sql) =>
      /^\s*update\b.*\bag_runners\b.*\blast_seen_at\b/iu.test(sql),
    ).length,
    credential: queries.filter((sql) =>
      /^\s*update\b.*\bag_runner_credentials\b.*\blast_used_at\b/iu.test(sql),
    ).length,
  };
}

describe('runner authentication cost', () => {
  let h: Harness;
  afterEach(async () => {
    vi.restoreAllMocks();
    await h?.close();
  });

  async function measure(work: () => Promise<unknown>) {
    const sql: string[] = [];
    const knex = await h.database.connection().client<QueryEvents>();
    const listener = (query: { sql: string }) => sql.push(query.sql);
    knex.on('query', listener);
    try {
      await work();
    } finally {
      knex.off('query', listener);
    }
    return sql;
  }

  async function timestamps(runnerId: string) {
    const conn = h.database.connection();
    const runner = await conn
      .repository<{ lastSeenAt: string }>('agRunners')
      .findOne({ filter: { id: runnerId } });
    const credential = await conn
      .repository<{ lastUsedAt: string }>('agRunnerCredentials')
      .findOne({ filter: { runnerId } });
    return {
      lastSeenAt: new Date(runner!.lastSeenAt).toISOString(),
      lastUsedAt: new Date(credential!.lastUsedAt).toISOString(),
    };
  }

  it('touches both timestamps without a transaction or notification and skips writes for touch:false', async () => {
    h = await createHarness();
    const registered = await h.registerRunner();
    const events: string[] = [];
    const stop = h.services.events.onAny((event) => events.push(event.type));
    const queries = await measure(() =>
      h.services.runners.authenticate(registered.key),
    );
    stop();
    expect(queries.filter((sql) => /^\s*update\b/iu.test(sql))).toHaveLength(2);
    expect(
      queries.filter((sql) => /^\s*(?:begin|commit|rollback)\b/iu.test(sql)),
    ).toEqual([]);
    expect(events).toEqual([]);
    const now = h.clock.now().toISOString();
    expect(await timestamps(registered.runnerId)).toEqual({
      lastSeenAt: now,
      lastUsedAt: now,
    });
    const readOnly = await measure(() =>
      h.services.runners.authenticate(registered.key, { touch: false }),
    );
    expect(
      readOnly.filter((sql) =>
        /^\s*(?:insert|update|delete|begin|commit|rollback)\b/iu.test(sql),
      ),
    ).toEqual([]);
    const throttled = await measure(() =>
      h.services.runners.authenticate(registered.key),
    );
    expect(throttled).toEqual(readOnly);
    console.info('runner-authentication-cost', {
      statements: queries.length,
      readOnlyStatements: readOnly.length,
    });
  });

  it('writes each timestamp once for a burst of events, leases, and claims', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const runId = await h.enqueue(await h.createAgent());
    expect(await claim(h, runner)).toHaveLength(1);
    const path = `/agents/runners/runs/${runId}`;
    const started = await h.request('POST', `${path}/start`, {
      runnerKey: runner.key,
      body: {
        workDir: '/work',
        adapter: { kind: 'claude' },
        acceptsInput: true,
      },
    });
    expect(started.status).toBe(200);

    const burst = async () => {
      const responses = await Promise.all([
        h.request('POST', `${path}/events`, {
          runnerKey: runner.key,
          body: { events: [] },
        }),
        h.request('POST', `${path}/lease`, {
          runnerKey: runner.key,
          body: {},
        }),
        h.request('POST', '/agents/runners/claim', {
          runnerKey: runner.key,
          body: { free: 0 },
        }),
      ]);
      expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
    };

    h.clock.advance(30_000);
    const firstWrite = h.clock.now().toISOString();
    const queries = await measure(async () => {
      await burst();
      h.clock.advance(29_999);
      await burst();
    });
    console.info('runner-request-burst-cost', {
      statements: queries.length,
      ...timestampWrites(queries),
    });
    expect(timestampWrites(queries)).toEqual({ runner: 1, credential: 1 });
    expect(await timestamps(runner.runnerId)).toEqual({
      lastSeenAt: firstWrite,
      lastUsedAt: firstWrite,
    });

    h.clock.advance(1);
    expect(timestampWrites(await measure(burst))).toEqual({
      runner: 1,
      credential: 1,
    });
    const lastWrite = h.clock.now().toISOString();
    expect(await timestamps(runner.runnerId)).toEqual({
      lastSeenAt: lastWrite,
      lastUsedAt: lastWrite,
    });

    h.clock.advance(TIMINGS.offlineAfterMs);
    expect((await h.sweep()).runnersOffline).toBe(0);
    h.clock.advance(1);
    expect((await h.sweep()).runnersOffline).toBe(1);
    expect((await h.services.runners.get(runner.runnerId)).status).toBe(
      'offline',
    );
    expect(timestampWrites(await measure(() => claim(h, runner, 0)))).toEqual({
      runner: 1,
      credential: 1,
    });
    expect((await h.services.runners.get(runner.runnerId)).status).toBe(
      'online',
    );
  });

  it('persists a heartbeat immediately and uses its timestamp for subsequent authentication', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const requestClaim = () => claim(h, runner, 0);
    await requestClaim();
    h.clock.advance(TIMINGS.heartbeatIntervalMs);
    const heartbeatAt = h.clock.now().toISOString();
    const heartbeat = await measure(async () => {
      const response = await h.request('POST', '/agents/runners/heartbeat', {
        runnerKey: runner.key,
        body: {
          version: '0.0.2',
          features: ['input'],
          tools: [{ kind: 'claude', authenticated: true }],
          active: [],
          load: { slots: 1, free: 1 },
        },
      });
      expect(response.status).toBe(200);
    });
    expect(timestampWrites(heartbeat)).toEqual({ runner: 1, credential: 0 });
    expect(await h.services.runners.get(runner.runnerId)).toMatchObject({
      version: '0.0.2',
      lastSeenAt: heartbeatAt,
    });

    h.clock.advance(30_000 - TIMINGS.heartbeatIntervalMs);
    expect(timestampWrites(await measure(requestClaim))).toEqual({
      runner: 0,
      credential: 1,
    });
    expect(await timestamps(runner.runnerId)).toEqual({
      lastSeenAt: heartbeatAt,
      lastUsedAt: h.clock.now().toISOString(),
    });
  });

  it('revalidates a woken claim without writing timestamps even after the window expires', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    vi.spyOn(performance, 'now').mockReturnValue(0);
    const wait = vi
      .spyOn(h.services.signal, 'wait')
      .mockImplementation(async () => {
        h.clock.advance(30_000);
        return 'notified';
      });
    const queries = await measure(async () => {
      const response = await h.request(
        'POST',
        '/agents/runners/claim?wait=true',
        {
          runnerKey: runner.key,
          body: { free: 1 },
        },
      );
      expect(response.status).toBe(200);
      expect(response.body.data.runs).toEqual([]);
    });
    expect(wait).toHaveBeenCalledOnce();
    expect(timestampWrites(queries)).toEqual({ runner: 1, credential: 1 });
    expect(
      queries.filter((sql) =>
        /^\s*select\b.*\bag_runner_credentials\b/iu.test(sql),
      ),
    ).toHaveLength(2);
  });

  it.each(['RUNNER_OWNER_DISABLED', 'RUNNER_REVOKED'])(
    'refuses a woken claim with %s when authorization changes during the poll',
    async (reason) => {
      h = await createHarness();
      let disabled = false;
      h.services.people.provide({
        names: async () => new Map(),
        list: async () => [],
        inactive: async (_conn, ids) => new Set(disabled ? ids : []),
      });
      const runner = await h.registerRunner();
      vi.spyOn(performance, 'now').mockReturnValue(0);
      const wait = vi
        .spyOn(h.services.signal, 'wait')
        .mockImplementation(async () => {
          if (reason === 'RUNNER_REVOKED') {
            await h.services.runners.revoke(runner.runnerId);
          } else {
            disabled = true;
          }
          return 'notified';
        });
      const response = await h.request(
        'POST',
        '/agents/runners/claim?wait=true',
        {
          runnerKey: runner.key,
          body: { free: 1 },
        },
      );
      expect(wait).toHaveBeenCalledOnce();
      expect(response.status).toBe(401);
      expect(response.body.error.reason).toBe(reason);
    },
  );

  it('commits protocol transitions before announcing upgrade and recovery', async () => {
    h = await createHarness();
    const registered = await h.registerRunner();
    await h.services.runners.authenticate(registered.key);
    const events: { type: string; committed: boolean }[] = [];
    const knex = await h.database.connection().client<QueryEvents>();
    let committed = false;
    const listener = (query: { sql: string }) => {
      if (/^\s*commit\b/iu.test(query.sql)) committed = true;
    };
    knex.on('query', listener);
    const stop = h.services.events.onAny((event) => {
      events.push({ type: event.type, committed });
    });
    try {
      h.clock.advance(1);
      const upgrade = await measure(() =>
        h.services.runners.authenticate(registered.key, { protocolVersion: 0 }),
      );
      expect(timestampWrites(upgrade)).toEqual({ runner: 1, credential: 1 });
      expect(upgrade.filter((sql) => /^\s*begin\b/iu.test(sql))).toHaveLength(
        1,
      );
      expect(events).toEqual([
        { type: 'runner.changed', committed: true },
        { type: 'notice', committed: true },
      ]);
      expect((await h.services.runners.get(registered.runnerId)).status).toBe(
        'upgrade_required',
      );
      committed = false;
      events.length = 0;
      h.clock.advance(1);
      const versionOnly = await measure(() =>
        h.services.runners.authenticate(registered.key, { protocolVersion: 1 }),
      );
      expect(timestampWrites(versionOnly)).toEqual({
        runner: 1,
        credential: 1,
      });
      expect(await h.services.runners.get(registered.runnerId)).toMatchObject({
        status: 'upgrade_required',
        protocolVersion: 1,
      });
      expect(events).toEqual([{ type: 'runner.changed', committed: true }]);
      committed = false;
      events.length = 0;
      h.clock.advance(1);
      const recovery = await measure(() =>
        h.services.runners.authenticate(registered.key, {
          protocolVersion: PROTOCOL_VERSION,
        }),
      );
      expect(timestampWrites(recovery)).toEqual({ runner: 1, credential: 1 });
      expect(recovery.filter((sql) => /^\s*begin\b/iu.test(sql))).toHaveLength(
        1,
      );
      expect(events).toEqual([
        { type: 'runner.changed', committed: true },
        { type: 'notice.cleared', committed: true },
      ]);
      expect((await h.services.runners.get(registered.runnerId)).status).toBe(
        'online',
      );
    } finally {
      stop();
      knex.off('query', listener);
    }
  });
});
