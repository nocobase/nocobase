import type { Knex } from 'knex';
import { afterEach, expect, it, vi } from 'vitest';
import { claim, createHarness, type Harness } from './harness.js';
import type { QuotaMarkTarget } from '../../shared/quota.js';
import type { UnavailableModel } from '../../shared/runners.js';
const targetOf = (mark: UnavailableModel): QuotaMarkTarget => ({
  tool: mark.tool,
  scope: mark.scope ?? 'model',
  target: mark.model,
  window: mark.window ?? 'account',
});
import { quotaBlocks, runsEntry, quotaForAgent } from '../../shared/runners.js';
let h: Harness;
afterEach(async () => {
  vi.restoreAllMocks();
  await h?.close();
});
const known = {
  windows: [
    {
      scope: 'tool' as const,
      target: '',
      window: '5h',
      exhausted: true,
      resetsAt: '2026-10-01T01:00:00.000Z',
      usedPercent: 100,
    },
  ],
};
it('filters quota before claim, permits another machine, and expires without rewriting marks or reviving failures', async () => {
  h = await createHarness();
  const agent = await h.createAgent();
  const a = await h.registerRunner();
  const b = await h.registerRunner();
  const failed = await h.enqueue(agent, 'failed');
  expect((await claim(h, a))[0].run.id).toBe(failed);
  const result = await h.request(
    'POST',
    `/agents/runners/runs/${failed}/fail`,
    { runnerKey: a.key, body: { reason: 'toolQuota', quota: known } },
  );
  expect(result.status).toBe(200);
  const before = await h.services.runners.get(a.runnerId);
  expect(before.unavailableModels?.[0]).toMatchObject({
    reason: 'toolQuota',
    scope: 'tool',
    resetsAt: known.windows[0].resetsAt,
  });
  expect((await h.services.runs.get(failed)).executions?.at(-1)?.quota).toEqual(
    known,
  );
  const next = await h.enqueue(agent, 'other');
  expect(await claim(h, a)).toEqual([]);
  expect((await claim(h, b))[0].run.id).toBe(next);
  const queued = await h.enqueue(agent, 'waiting');
  h.clock.advance(3_600_000);
  expect((await claim(h, a))[0].run.id).toBe(queued);
  expect((await h.services.runners.get(a.runnerId)).quotaRevision).toBe(
    before.quotaRevision,
  );
  expect((await h.services.runs.get(failed)).status).toBe('failed');
});
it('keeps unknown provider marks through model changes, and clears only the selected mark with owner/admin permission without a client revision and idempotently', async () => {
  h = await createHarness();
  const a = await h.registerRunner({
    ownerUserId: 'alice',
    tools: [
      {
        kind: 'pi',
        authenticated: true,
        models: [{ id: 'openrouter/a' }, { id: 'openrouter-other/a' }],
      },
    ],
  });
  const report = {
    windows: [
      {
        scope: 'provider' as const,
        target: 'openrouter',
        window: 'credits',
        exhausted: true,
        resetsAt: null,
      },
    ],
  };
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(
      unit,
      a.runnerId,
      'pi',
      'openrouter/a',
      report,
    ),
  );
  const runner = await h.services.runners.get(a.runnerId);
  expect(
    runsEntry(runner, { tool: 'pi', model: 'openrouter/a' }, Date.now()),
  ).toBe(false);
  expect(
    runsEntry(runner, { tool: 'pi', model: 'openrouter-other/a' }, Date.now()),
  ).toBe(true);
  const target = targetOf(runner.unavailableModels![0]);
  const path = `/me/agents/runners/${a.runnerId}/quota/clear`;
  expect(
    (
      await h.request('POST', path.replace('/me/', '/settings/'), {
        body: target,
      })
    ).status,
  ).toBe(401);
  expect(
    (
      await h.request('POST', path.replace('/me/', '/settings/'), {
        user: 'bob',
        can: ['agents.runners/read'],
        body: target,
      })
    ).status,
  ).toBe(403);
  expect(
    (
      await h.request('POST', path, {
        user: 'alice',
        body: { ...target, revision: 99 },
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await h.request('POST', path.replace('/me/', '/settings/'), {
        user: 'root',
        can: ['agents.runners/manage'],
        body: target,
      })
    ).status,
  ).toBe(204);
  expect((await h.services.runners.get(a.runnerId)).unavailableModels).toEqual(
    [],
  );
  expect(
    (
      await h.request('POST', path.replace('/me/', '/settings/'), {
        user: 'root',
        can: ['agents.runners/manage'],
        body: target,
      })
    ).status,
  ).toBe(204);
});
it('merges independent reports, deduplicates repeated events, and rejects forged provider scope', async () => {
  h = await createHarness();
  const a = await h.registerRunner();
  const quota = {
    windows: [
      {
        scope: 'tool' as const,
        target: '',
        window: 'account',
        exhausted: true,
        resetsAt: null,
      },
    ],
  };
  for (const tool of ['claude', 'codex'] as const)
    await h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, a.runnerId, tool, null, quota),
    );
  const before = await h.services.runners.get(a.runnerId);
  expect(before.unavailableModels).toHaveLength(2);
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(unit, a.runnerId, 'codex', null, quota),
  );
  expect((await h.services.runners.get(a.runnerId)).quotaRevision).toBe(
    before.quotaRevision,
  );
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(unit, a.runnerId, 'pi', 'openrouter/a', {
      windows: [
        {
          scope: 'provider',
          target: 'other',
          window: 'credits',
          exhausted: true,
          resetsAt: null,
        },
      ],
    }),
  );
  expect((await h.services.runners.get(a.runnerId)).quotaRevision).toBe(
    before.quotaRevision,
  );
});

it('does not reapply an acknowledged quota event after a manual clear', async () => {
  h = await createHarness();
  const agent = await h.createAgent();
  const runner = await h.registerRunner({ ownerUserId: 'alice' });
  const runId = await h.enqueue(agent);
  await claim(h, runner);
  const quota = {
    windows: [
      {
        scope: 'tool',
        target: '',
        window: 'account',
        exhausted: true,
        resetsAt: null,
      },
    ],
  };
  const body = {
    events: [
      {
        seq: 1,
        at: h.clock.now().toISOString(),
        type: 'status',
        meta: { quota },
      },
    ],
  };
  const path = `/agents/runners/runs/${runId}/events`;
  expect(
    (await h.request('POST', path, { runnerKey: runner.key, body })).status,
  ).toBe(200);
  const marked = await h.services.runners.get(runner.runnerId);
  await h.services.runners.clearQuota(
    runner.runnerId,
    targetOf(marked.unavailableModels![0]),
  );
  expect(
    (await h.request('POST', path, { runnerKey: runner.key, body })).status,
  ).toBe(200);
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toEqual([]);
});
it('keeps a clear across events and final failure, retains history, and accepts a new sequence as a new observation', async () => {
  h = await createHarness();
  const agent = await h.createAgent();
  const runtime = await h.registerRunner({ ownerUserId: 'alice' });
  const quota = {
    windows: [
      {
        scope: 'tool' as const,
        target: '',
        window: 'account',
        exhausted: true,
        resetsAt: null,
      },
    ],
  };
  const failed = await h.enqueue(agent, 'old');
  await claim(h, runtime);
  const post = (suffix: string, body: unknown) =>
    h.request('POST', `/agents/runners/runs/${failed}/${suffix}`, {
      runnerKey: runtime.key,
      body,
    });
  const event = (seq: number) => ({
    events: [
      { seq, at: h.clock.now().toISOString(), type: 'status', meta: { quota } },
    ],
  });
  const clear = async () => {
    const runtimeState = await h.services.runners.get(runtime.runnerId);
    await h.services.runners.clearQuota(
      runtime.runnerId,
      targetOf(runtimeState.unavailableModels![0]),
    );
  };
  expect((await post('events', event(1))).status).toBe(200);
  await clear();
  expect((await post('events', event(2))).status).toBe(200);
  expect(
    (await h.services.runners.get(runtime.runnerId)).unavailableModels,
  ).toHaveLength(1);
  await clear();
  expect((await post('fail', { reason: 'toolQuota', quota })).status).toBe(200);
  expect(
    (await h.services.runners.get(runtime.runnerId)).unavailableModels,
  ).toEqual([]);
  expect((await h.services.runs.get(failed)).executions?.at(-1)?.quota).toEqual(
    quota,
  );
  const next = await h.enqueue(agent, 'new');
  expect((await claim(h, runtime))[0].run.id).toBe(next);
  expect(
    (
      await h.request('POST', `/agents/runners/runs/${next}/fail`, {
        runnerKey: runtime.key,
        body: { reason: 'toolQuota', quota },
      })
    ).status,
  ).toBe(200);
  expect(
    (await h.services.runners.get(runtime.runnerId)).unavailableModels,
  ).toHaveLength(1);
});
it.each([
  ['one window', '5h'],
  ['every window', undefined],
])(
  'clears the usage that reached a pause threshold (%s), keeping the threshold and other targets',
  async (_, window) => {
    h = await createHarness();
    const agent = await h.createAgent();
    const runtime = await h.registerRunner({ ownerUserId: 'alice' });
    const report = (tool: 'claude' | 'codex', window: string) =>
      h.services.tx.run((unit) =>
        h.services.runners.reportQuota(unit, runtime.runnerId, tool, null, {
          windows: [
            {
              scope: 'tool',
              target: '',
              window,
              exhausted: false,
              resetsAt: null,
              usedPercent: 80,
            },
          ],
        }),
      );
    await report('claude', '5h');
    if (!window) await report('claude', '7d');
    await report('codex', '5h');
    await h.services.runners.update(runtime.runnerId, {
      quotaLimits: { claude: 75, codex: 75 },
    });
    const waiting = await h.enqueue(agent, 'waiting');
    expect(await claim(h, runtime)).toEqual([]);
    expect(
      (await h.services.runners.get(runtime.runnerId)).unavailableModels ?? [],
    ).toEqual([]);
    const cleared = await h.request(
      'POST',
      `/me/agents/runners/${runtime.runnerId}/quota/clear`,
      {
        user: 'alice',
        body: { tool: 'claude', scope: 'tool', target: '', window },
      },
    );
    expect(cleared.status).toBe(204);
    const after = await h.services.runners.get(runtime.runnerId);
    expect(after.quotaUsage?.map((u) => u.tool)).toEqual(['codex']);
    expect(after.quotaLimits).toEqual({ claude: 75, codex: 75 });
    expect((await claim(h, runtime))[0].run.id).toBe(waiting);
  },
);
it('clears an exhausted mark together with its usage, so the pause threshold does not hold work back again', async () => {
  h = await createHarness();
  const runtime = await h.registerRunner({ ownerUserId: 'alice' });
  await h.services.runners.update(runtime.runnerId, {
    quotaLimits: { claude: 75 },
  });
  const entry = { tool: 'claude' as const, model: null };
  const report = () =>
    h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, runtime.runnerId, 'claude', null, {
        windows: ['5h', '7d'].map((window) => ({
          scope: 'tool' as const,
          target: '',
          window,
          exhausted: true,
          resetsAt: null,
          usedPercent: 100,
        })),
      }),
    );
  const get = () => h.services.runners.get(runtime.runnerId);
  await report();
  await h.services.runners.clearQuota(runtime.runnerId, {
    tool: 'claude',
    scope: 'tool',
    target: '',
    window: '5h',
  });
  const one = await get();
  expect(one.unavailableModels?.map((m) => m.window)).toEqual(['7d']);
  expect(one.quotaUsage?.map((u) => u.window)).toEqual(['7d']);
  await report();
  await h.services.runners.clearQuota(runtime.runnerId, {
    tool: 'claude',
    scope: 'tool',
    target: '',
  });
  const all = await get();
  expect(all.unavailableModels).toEqual([]);
  expect(quotaBlocks(all, entry, h.clock.now().getTime())).toEqual([]);
  expect(all.quotaLimits).toEqual({ claude: 75 });
});
it('uses the earliest known alternative while preserving unknown windows within each alternative', async () => {
  h = await createHarness();
  const registered = await h.registerRunner({
    tools: ['claude', 'codex'].map((kind) => ({
      kind: kind as 'claude' | 'codex',
      authenticated: true,
      models: [{ id: 'a' }],
    })),
  });
  const reset = '2099-10-17T18:00:00.000Z';
  const report = (
    tool: 'claude' | 'codex',
    window: string,
    resetsAt: string | null,
  ) =>
    h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, registered.runnerId, tool, 'a', {
        windows: [
          { scope: 'tool', target: '', window, exhausted: true, resetsAt },
        ],
      }),
    );
  await report('claude', 'account', null);
  await report('codex', '5h', reset);
  const agent = {
    id: 'alternatives',
    name: 'Alternatives',
    modelEntries: [
      { tool: 'claude' as const, model: 'a', effort: null },
      { tool: 'codex' as const, model: 'a', effort: null },
    ],
  };
  expect(
    quotaForAgent(
      [await h.services.runners.get(registered.runnerId)],
      agent,
      undefined,
      h.clock.now().getTime(),
    )[0].resetsAt,
  ).toBe(reset);
  await report('codex', '7d', '2099-10-20T18:00:00.000Z');
  expect(
    quotaForAgent(
      [await h.services.runners.get(registered.runnerId)],
      agent,
      undefined,
      h.clock.now().getTime(),
    )[0].resetsAt,
  ).toBe('2099-10-20T18:00:00.000Z');
  await report('codex', 'credits', null);
  expect(
    quotaForAgent(
      [await h.services.runners.get(registered.runnerId)],
      agent,
      undefined,
      h.clock.now().getTime(),
    )[0].resetsAt,
  ).toBeNull();
});
it('serves a system candidate quota to its owner without revealing another member’s personal runtime', async () => {
  h = await createHarness();
  const agent = await h.createAgent({ id: 'system-manager' });
  const runtime = await h.registerRunner({
    ownerUserId: 'alice',
    trust: 'ownerOnly',
  });
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(unit, runtime.runnerId, 'claude', null, {
      windows: [
        {
          scope: 'tool',
          target: '',
          window: 'account',
          resetsAt: null,
          exhausted: true,
        },
      ],
    }),
  );
  const owner = await h.request('GET', `/settings/agents/${agent}`, {
    user: 'alice',
    can: ['agents.agents/read'],
  });
  expect(owner.status).toBe(200);
  expect(owner.body.data.source).toBe('system');
  expect(owner.body.data.quota).toHaveLength(1);
  const member = await h.request('GET', `/settings/agents/${agent}`, {
    user: 'bob',
    can: ['agents.agents/read'],
  });
  expect(member.status).toBe(200);
  expect(member.body.data.quota).toEqual([]);
});
it('retains independent tool observations submitted concurrently', async () => {
  h = await createHarness();
  const runner = await h.registerRunner();
  const report = {
    windows: [
      {
        scope: 'tool' as const,
        target: '',
        window: 'account',
        exhausted: true,
        resetsAt: null,
      },
    ],
  };
  const tools = ['claude', 'codex'] as const;
  const results = await Promise.allSettled(
    tools.map((tool) =>
      h.services.tx.run((unit) =>
        h.services.runners.reportQuota(
          unit,
          runner.runnerId,
          tool,
          null,
          report,
        ),
      ),
    ),
  );
  for (const [index, result] of results.entries())
    if (result.status === 'rejected')
      await h.services.tx.run((unit) =>
        h.services.runners.reportQuota(
          unit,
          runner.runnerId,
          tools[index],
          null,
          report,
        ),
      );
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels
      ?.map((mark) => mark.tool)
      .sort(),
  ).toEqual(['claude', 'codex']);
});

it('adds no SQL, writes, transactions or locks to heartbeat or an excluded claim', async () => {
  h = await createHarness();
  const registration = await h.registerRunner();
  const agent = await h.createAgent();
  await h.enqueue(agent);
  const client = await h.database.connection().client<Knex>();
  const measure = async (action: () => Promise<unknown>) => {
    const sql: string[] = [];
    const listen = (query: { sql: string }) => sql.push(query.sql);
    client.on('query', listen);
    try {
      await action();
    } finally {
      client.off('query', listen);
    }
    const result = {
      sql,
      reads: sql.filter((q) => /^\s*select\b/i.test(q)).length,
      writes: sql.filter((q) => /^(insert|update|delete)/i.test(q)).length,
      transactions: sql.filter((q) => /^begin/i.test(q)).length,
      locks: sql.filter((q) => /for update|for share/i.test(q)).length,
    };
    return result;
  };
  const runner = await h.services.runners.get(registration.runnerId);
  const heartbeat = {
    version: runner.version,
    features: runner.features,
    tools: runner.tools,
    active: [],
    load: { slots: runner.slots, free: runner.slots },
  };
  const incompatibleRunner = { ...runner, enabledTools: [] };
  // Warm the same paths on both sides so the trace measures quota handling.
  await h.services.runners.heartbeat(runner, heartbeat);
  await h.services.claims.claim(incompatibleRunner, 1);
  const beforeHeartbeat = await measure(() =>
    h.services.runners.heartbeat(runner, heartbeat),
  );
  const beforeClaim = await measure(() =>
    h.services.claims.claim(incompatibleRunner, 1),
  );
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(unit, runner.id, 'claude', null, {
      windows: [
        {
          scope: 'tool',
          target: '',
          window: 'account',
          exhausted: true,
          resetsAt: null,
        },
      ],
    }),
  );
  const marked = await h.services.runners.get(runner.id);
  await h.services.runners.heartbeat(marked, heartbeat);
  await h.services.claims.claim(marked, 1);
  const afterHeartbeat = await measure(() =>
    h.services.runners.heartbeat(marked, heartbeat),
  );
  const afterClaim = await measure(() => h.services.claims.claim(marked, 1));
  expect(afterHeartbeat).toEqual(beforeHeartbeat);
  expect(afterClaim.sql.length).toBeLessThanOrEqual(beforeClaim.sql.length);
  expect(afterClaim.reads).toBeLessThanOrEqual(beforeClaim.reads);
  expect(afterClaim.writes).toBe(0);
  expect(afterClaim.transactions).toBe(0);
  expect(afterClaim.locks).toBe(0);
});
it('saves small usage changes and broadcasts uncapped usage only on mark changes', async () => {
  h = await createHarness();
  const runner = await h.registerRunner();
  const broadcasts: unknown[] = [];
  const stop = h.services.events.on('runner.changed', (event) =>
    broadcasts.push(event),
  );
  const report = (usedPercent: number, exhausted = false) =>
    h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, runner.runnerId, 'claude', null, {
        windows: [
          {
            scope: 'tool',
            target: '',
            window: '5h',
            resetsAt: '2026-10-01T01:00:00.000Z',
            usedPercent,
            exhausted,
          },
        ],
      }),
    );
  await report(62);
  const revision = (await h.services.runners.get(runner.runnerId))
    .quotaRevision;
  for (const percent of [63, 64, 65, 66]) await report(percent);
  expect((await h.services.runners.get(runner.runnerId)).quotaRevision).toBe(
    revision + 4,
  );
  expect(
    (await h.services.runners.get(runner.runnerId)).quotaUsage?.[0]
      ?.usedPercent,
  ).toBe(66);
  expect(broadcasts).toHaveLength(0);
  await report(67);
  expect(
    (await h.services.runners.get(runner.runnerId)).quotaUsage?.[0]
      ?.usedPercent,
  ).toBe(67);
  await report(89);
  await report(90);
  expect(
    (await h.services.runners.get(runner.runnerId)).quotaUsage?.[0]
      ?.usedPercent,
  ).toBe(90);
  expect(broadcasts).toHaveLength(0);
  await report(100, true);
  expect(broadcasts).toHaveLength(1);
  await report(99, true);
  expect(broadcasts).toHaveLength(1);
  stop();
});
it('lets the owner or an administrator clear a known-reset mark so the runtime takes work at once, and marks it again when the quota is still exhausted', async () => {
  h = await createHarness();
  const agent = await h.createAgent();
  const runner = await h.registerRunner({ ownerUserId: 'alice' });
  const cleared: unknown[] = [];
  const notices: unknown[] = [];
  const stops = [
    h.services.events.on('notice.cleared', ({ notice }) =>
      cleared.push(notice),
    ),
    h.services.events.on('notice', ({ notice }) => notices.push(notice)),
  ];
  const exhaust = () =>
    h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, runner.runnerId, 'claude', null, {
        windows: [
          {
            scope: 'model',
            target: 'claude-opus-5-5',
            window: 'seven_day_opus',
            resetsAt: '2026-10-01T01:00:00.000Z',
            exhausted: true,
          },
        ],
      }),
    );
  await exhaust();
  const mark = (await h.services.runners.get(runner.runnerId))
    .unavailableModels![0];
  // A default Claude lease cannot prove the model, so the whole tool is marked.
  expect(mark).toMatchObject({
    scope: 'tool',
    model: '',
    resetsAt: '2026-10-01T01:00:00.000Z',
  });
  expect(notices).toHaveLength(1);
  const queued = await h.enqueue(agent, 'waiting');
  expect(await claim(h, runner)).toEqual([]);
  const path = `/settings/agents/runners/${runner.runnerId}/quota/clear`;
  expect(
    (
      await h.request('POST', path, {
        user: 'bob',
        can: ['agents.runners/read'],
        body: targetOf(mark),
      })
    ).status,
  ).toBe(403);
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toHaveLength(1);
  expect(
    (
      await h.request('POST', path.replace('/settings/', '/me/'), {
        user: 'alice',
        body: targetOf(mark),
      })
    ).status,
  ).toBe(204);
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toEqual([]);
  expect(cleared).toEqual([
    {
      type: 'runner_quota',
      subject: expect.objectContaining({ kind: 'runner', id: runner.runnerId }),
      key: JSON.stringify(['claude', 'tool', '', 'seven_day_opus']),
    },
  ]);
  expect((await claim(h, runner))[0].run.id).toBe(queued);
  await exhaust();
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toEqual([
    expect.objectContaining({ scope: 'tool', window: 'seven_day_opus' }),
  ]);
  expect(notices).toHaveLength(2);
  expect(
    (
      await h.request('POST', path, {
        user: 'root',
        can: ['agents.runners/manage'],
        body: targetOf(mark),
      })
    ).status,
  ).toBe(204);
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toEqual([]);
  for (const stop of stops) stop();
});
it('lifts only the mark of a window later reported with quota left and settles its notice', async () => {
  h = await createHarness();
  const runner = await h.registerRunner({ ownerUserId: 'alice' });
  const cleared: unknown[] = [];
  const stop = h.services.events.on('notice.cleared', ({ notice }) =>
    cleared.push(notice),
  );
  const window = (name: string, exhausted: boolean) => ({
    scope: 'tool' as const,
    target: '',
    window: name,
    resetsAt: '2026-10-01T01:00:00.000Z',
    exhausted,
  });
  const report = (...windows: ReturnType<typeof window>[]) =>
    h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, runner.runnerId, 'codex', null, {
        windows,
      }),
    );
  await report(window('5h', true), window('7d', true));
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(unit, runner.runnerId, 'claude', null, {
      windows: [window('5h', true)],
    }),
  );
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toHaveLength(3);
  await report(window('5h', false));
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels?.map(
      (mark) => [mark.tool, mark.window],
    ),
  ).toEqual([
    ['codex', '7d'],
    ['claude', '5h'],
  ]);
  expect(cleared).toEqual([
    {
      type: 'runner_quota',
      subject: expect.objectContaining({ kind: 'runner', id: runner.runnerId }),
      key: JSON.stringify(['codex', 'tool', '', '5h']),
    },
  ]);
  const revision = (await h.services.runners.get(runner.runnerId))
    .quotaRevision;
  await report(window('5h', false));
  expect(cleared).toHaveLength(1);
  expect((await h.services.runners.get(runner.runnerId)).quotaRevision).toBe(
    revision,
  );
  stop();
});
it('coalesces quota observations in a batch and reads only quota event metadata at final failure', async () => {
  h = await createHarness();
  const agent = await h.createAgent();
  const runtime = await h.registerRunner();
  const runId = await h.enqueue(agent, 'batched');
  await claim(h, runtime);
  const client = await h.database.connection().client<Knex>();
  const sql: string[] = [];
  const listen = (query: { sql: string }) => sql.push(query.sql);
  client.on('query', listen);
  const quota = {
    windows: [
      {
        scope: 'tool' as const,
        target: '',
        window: '5h',
        exhausted: true,
        resetsAt: null,
        usedPercent: 100,
      },
    ],
  };
  try {
    const result = await h.request(
      'POST',
      `/agents/runners/runs/${runId}/events`,
      {
        runnerKey: runtime.key,
        body: {
          events: Array.from({ length: 20 }, (_, i) => ({
            seq: i + 1,
            at: h.clock.now().toISOString(),
            type: 'status',
            meta: i === 19 ? { quota } : { detail: 'ordinary' },
          })),
        },
      },
    );
    expect(result.status).toBe(200);
    expect(
      sql.filter((query) => /^update.*ag_runners.*quota_usage/is.test(query)),
    ).toHaveLength(1);
    sql.length = 0;
    expect(
      (
        await h.request('POST', `/agents/runners/runs/${runId}/fail`, {
          runnerKey: runtime.key,
          body: { reason: 'toolQuota', quota },
        })
      ).status,
    ).toBe(200);
    const observations = sql.filter((query) =>
      /^select.*meta.*ag_run_events/is.test(query),
    );
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatch(
      /json_array_length|jsonb_array_length|json_length/i,
    );
  } finally {
    client.off('query', listen);
  }
  expect((await h.services.runs.get(runId)).executions?.at(-1)?.quota).toEqual(
    quota,
  );
});

it('projects affected discovered agents to the owner without requiring Agent read or revealing application agents', async () => {
  h = await createHarness();
  const runner = await h.registerRunner({
    ownerUserId: 'alice',
    tools: [
      {
        kind: 'opencode',
        authenticated: true,
        models: [{ id: 'openrouter/model-a' }, { id: 'anthropic/model-b' }],
      },
    ],
  });
  const blocked = await h.createAgent({
    name: 'OpenRouter worker',
    source: 'runner',
    modelEntries: [{ tool: 'opencode', model: 'openrouter/model-a' }],
  });
  await h.createAgent({
    name: 'Other provider worker',
    source: 'runner',
    modelEntries: [{ tool: 'opencode', model: 'anthropic/model-b' }],
  });
  await h.createAgent({
    name: 'Private application agent',
    modelEntries: [{ tool: 'opencode', model: 'openrouter/model-a' }],
  });
  const manager = await h.createAgent({
    name: 'Triggering manager',
    modelEntries: [{ tool: 'opencode', model: 'openrouter/model-a' }],
  });
  const notices: unknown[] = [];
  const stop = h.services.events.on('notice', ({ notice }) =>
    notices.push(notice),
  );
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(
      unit,
      runner.runnerId,
      'opencode',
      'openrouter/model-a',
      {
        windows: [
          {
            scope: 'provider',
            target: 'openrouter',
            window: 'credits',
            exhausted: true,
            resetsAt: null,
          },
        ],
      },
      {
        runId: 'trigger',
        agentId: manager,
        subject: { kind: 'issue', id: 'i1' },
      },
    ),
  );
  stop();
  expect(notices).toEqual([
    expect.objectContaining({
      type: 'runner_quota',
      userIds: ['alice'],
      params: expect.objectContaining({
        affectedAgentNames: 'OpenRouter worker, Triggering manager',
      }),
    }),
  ]);
  const owner = await h.request('GET', '/settings/agents', {
    user: 'alice',
    can: ['agents.agents/read'],
  });
  expect(
    owner.body.data.find((agent: { id: string }) => agent.id === blocked)
      .canEdit,
  ).toBe(false);
  expect(await h.services.agents.get(blocked)).toMatchObject({
    source: 'runner',
  });
});

it('pauses claims at a configured ceiling, keeps active work and resumes when raised, disabled or reset', async () => {
  h = await createHarness();
  const agent = await h.createAgent();
  const runner = await h.registerRunner({ ownerUserId: 'alice', slots: 2 });
  const active = await h.enqueue(agent, 'active');
  expect((await claim(h, runner))[0].run.id).toBe(active);
  const report = (usedPercent: number) =>
    h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, runner.runnerId, 'claude', null, {
        windows: [
          {
            window: 'five_hour',
            scope: 'tool',
            target: '',
            usedPercent,
            exhausted: false,
            resetsAt: '2026-10-01T01:00:00.000Z',
          },
        ],
      }),
    );
  await h.services.runners.update(runner.runnerId, {
    quotaLimits: { claude: 80 },
  });
  await report(79);
  expect(
    (await h.services.runners.get(runner.runnerId)).unavailableModels,
  ).toEqual([]);
  await report(80);
  const queued = await h.enqueue(agent, 'queued');
  expect(await claim(h, runner)).toEqual([]);
  expect((await h.services.runs.get(active)).status).toBe('dispatched');
  const saved = await h.services.runners.get(runner.runnerId);
  expect(
    runsEntry(saved, { tool: 'claude', model: null }, h.clock.now().getTime()),
  ).toBe(false);
  expect(
    quotaForAgent(
      [saved],
      await h.services.agents.get(agent),
      undefined,
      h.clock.now().getTime(),
    ),
  ).toHaveLength(1);
  await h.services.runners.update(runner.runnerId, {
    quotaLimits: { claude: 90 },
  });
  expect(
    runsEntry(
      await h.services.runners.get(runner.runnerId),
      { tool: 'claude', model: null },
      h.clock.now().getTime(),
    ),
  ).toBe(true);
  await h.services.runners.update(runner.runnerId, { quotaLimits: null });
  expect(
    runsEntry(
      await h.services.runners.get(runner.runnerId),
      { tool: 'claude', model: null },
      h.clock.now().getTime(),
    ),
  ).toBe(true);
  await h.services.runners.update(runner.runnerId, {
    quotaLimits: { claude: 80 },
  });
  h.clock.advance(3_600_000);
  expect(
    runsEntry(
      await h.services.runners.get(runner.runnerId),
      { tool: 'claude', model: null },
      h.clock.now().getTime(),
    ),
  ).toBe(true);
  expect((await h.services.runs.get(queued)).status).toBe('queued');
});
it('validates quota ceilings and protects settings from other users and anonymous callers', async () => {
  h = await createHarness();
  const runner = await h.registerRunner({ ownerUserId: 'alice' });
  const url = `/me/agents/runners/${runner.runnerId}`;
  for (const value of [0, 101, 80.5, '80']) {
    expect(
      (
        await h.request('PATCH', url, {
          user: 'alice',
          body: { quotaLimits: { claude: value } },
        })
      ).status,
    ).toBe(400);
  }
  expect(
    (
      await h.request('PATCH', url, {
        user: 'bob',
        body: { quotaLimits: { claude: 80 } },
      })
    ).status,
  ).toBe(404);
  expect(
    (await h.request('PATCH', url, { body: { quotaLimits: { claude: 80 } } }))
      .status,
  ).toBe(401);
  expect(
    (
      await h.request('PATCH', url, {
        user: 'alice',
        body: { quotaLimits: { claude: 80 } },
      })
    ).status,
  ).toBe(200);
});
it('lists current tool quota with each visible runtime, as its own read shows it, and drops what has reset', async () => {
  h = await createHarness();
  const runner = await h.registerRunner({
    ownerUserId: 'alice',
    tools: [{ kind: 'claude', authenticated: true }],
  });
  await h.services.tx.run((unit) =>
    h.services.runners.reportQuota(unit, runner.runnerId, 'claude', null, {
      windows: [
        {
          scope: 'tool',
          target: '',
          window: 'five_hour',
          resetsAt: '2026-10-01T01:00:00.000Z',
          usedPercent: 100,
          exhausted: true,
        },
        {
          scope: 'tool',
          target: '',
          window: 'seven_day',
          resetsAt: '2026-10-08T00:00:00.000Z',
          usedPercent: 40,
          exhausted: false,
        },
      ],
    }),
  );
  await h.services.tx.run((unit) =>
    h.services.runners.markModelUnavailable(
      unit,
      runner.runnerId,
      'claude',
      'claude-retired',
    ),
  );
  await h.services.runners.update(runner.runnerId, {
    quotaLimits: { claude: 80 },
  });
  const listed = async (user: string, can: string[] = []) =>
    (
      await h.request(
        'GET',
        can.length ? '/settings/agents/runners' : '/me/agents/runners',
        { user, can },
      )
    ).body.data as {
      id: string;
      unavailableModels: { reason?: string; window?: string }[];
      quotaUsage: { window: string; usedPercent?: number }[];
      quotaLimits: Record<string, number> | null;
    }[];
  const reader = ['agents.runners/read'];
  const [own] = await listed('alice');
  expect(own?.unavailableModels).toEqual([
    expect.objectContaining({ reason: 'toolQuota', window: 'five_hour' }),
  ]);
  expect(own?.quotaUsage.map((u) => [u.window, u.usedPercent])).toEqual([
    ['five_hour', 100],
    ['seven_day', 40],
  ]);
  expect(own?.quotaLimits).toEqual({ claude: 80 });
  // A reader of runners sees the same quota as the runtime's own read; someone who may not see the runtime gets none.
  const detail = (
    await h.request('GET', `/settings/agents/runners/${runner.runnerId}`, {
      user: 'bob',
      can: reader,
    })
  ).body.data;
  const [read] = await listed('bob', reader);
  expect(read?.quotaUsage).toEqual(detail.quotaUsage);
  expect(read?.unavailableModels).toEqual(
    detail.unavailableModels.filter(
      (mark: { reason?: string }) => mark.reason === 'toolQuota',
    ),
  );
  expect(await listed('carol')).toEqual([]);
  // Once a window resets, its mark and usage no longer count.
  h.clock.advance(3_600_000);
  const [later] = await listed('alice');
  expect(later?.unavailableModels).toEqual([]);
  expect(later?.quotaUsage.map((u) => u.window)).toEqual(['seven_day']);
});

it('retires missing Codex windows after a complete snapshot, including earlier samples in the same batch', async () => {
  h = await createHarness();
  const runner = await h.registerRunner({
    tools: [{ kind: 'codex', authenticated: true }],
  });
  const agent = await h.createAgent({
    modelEntries: [{ tool: 'codex', model: null }],
  });
  const runId = await h.enqueue(agent);
  expect((await claim(h, runner))[0].run.id).toBe(runId);
  const monthly = {
    scope: 'tool' as const,
    target: '',
    window: '43200m',
    usedPercent: 52,
    exhausted: false,
    resetsAt: null,
  };
  const weekly = { ...monthly, window: '10080m', usedPercent: 0 };
  for (const tool of ['codex', 'claude'] as const) {
    await h.services.tx.run((unit) =>
      h.services.runners.reportQuota(unit, runner.runnerId, tool, null, {
        windows: [monthly],
      }),
    );
  }
  const events = [
    { windows: [monthly, weekly] },
    { replacesUsage: true, windows: [weekly] },
  ].map((quota, i) => ({
    seq: i + 1,
    at: h.clock.now().toISOString(),
    type: 'status',
    content: 'quota',
    meta: { quota },
  }));
  const post = () =>
    h.request('POST', `/agents/runners/runs/${runId}/events`, {
      runnerKey: runner.key,
      body: { events },
    });
  expect((await post()).status).toBe(200);
  const after = await h.services.runners.get(runner.runnerId);
  expect(
    after.quotaUsage?.map(({ tool, window, usedPercent }) => [
      tool,
      window,
      usedPercent,
    ]),
  ).toEqual([
    ['claude', '43200m', 52],
    ['codex', '10080m', 0],
  ]);
  expect((await post()).status).toBe(200);
  expect((await h.services.runners.get(runner.runnerId)).quotaRevision).toBe(
    after.quotaRevision,
  );
});
