import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { Knex } from 'knex';
import {
  USAGE_GROUP_BYS,
  type ModelPrice,
  type PriceBook,
} from '../shared/reports.js';
import {
  costOf,
  modelNames,
  percentile,
  priceFor,
  reliability,
  reportRange,
  type ReportCaller,
} from '../server/core/reports/index.js';
import { aggregateUsage, type UsageRecord } from './usage-reference.js';
import { listPrices } from '../server/core/reports/prices.js';
import {
  claim,
  createHarness,
  type Harness,
  type RegisteredRunner,
} from './harness.js';

function price(model: string, overrides: Partial<ModelPrice> = {}): ModelPrice {
  return {
    id: model,
    tool: 'claude',
    modelService: null,
    model,
    inputPerM: 3,
    outputPerM: 15,
    cacheReadPerM: 0.3,
    cacheWritePerM: 3.75,
    currency: 'USD',
    note: null,
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

function record(overrides: Partial<UsageRecord> = {}): UsageRecord {
  return {
    runId: 'r1',
    agentId: 'a1',
    userId: 'alice',
    tool: 'claude',
    modelService: null,
    model: 'claude-sonnet-4-5-20250929',
    subjectKind: 'sample',
    subjectId: 'i1',
    groupId: 'g1',
    day: '2026-10-01',
    durationMs: 60_000,
    inputTokens: 1_000_000,
    outputTokens: 100_000,
    cacheReadTokens: 2_000_000,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    ...overrides,
  };
}

/** The prices of `prices`, nothing paid by subscription unless named. */
function book(
  prices: readonly ModelPrice[],
  subscriptions: readonly string[] = [],
): PriceBook {
  return { prices, subscriptions };
}

const claude = (model: string | null) => ({
  tool: 'claude',
  modelService: null,
  model,
});

describe('model prices', () => {
  it('picks the most specific matching price of the coding tool', () => {
    const prices = book([
      price('claude-sonnet-4*'),
      price('claude-sonnet-4-5*', { inputPerM: 1 }),
      price('claude-sonnet-4-5-20250929', { inputPerM: 2 }),
      price('gpt-5*', { inputPerM: 9 }),
      price('gpt-5-mini*', { inputPerM: 0.25 }),
    ]);
    expect(
      priceFor(prices, claude('claude-sonnet-4-5-20250929'))?.inputPerM,
    ).toBe(2);
    expect(priceFor(prices, claude('claude-sonnet-4-5'))?.inputPerM).toBe(1);
    expect(priceFor(prices, claude('Claude-Sonnet-4-6'))?.inputPerM).toBe(3);
    expect(priceFor(prices, claude('gpt-5-mini-2025-08-07'))?.inputPerM).toBe(
      0.25,
    );
    expect(priceFor(prices, claude('openai/gpt-5-mini'))?.inputPerM).toBe(0.25);
    expect(priceFor(prices, claude('claude-haiku-4-5'))).toBeNull();
    expect(priceFor(prices, claude(null))).toBeNull();
  });

  it('prices a model by its source and never falls back across sources', () => {
    const prices = book([
      price('gpt-5*', { tool: 'codex', inputPerM: 1 }),
      price('gpt-5', { tool: 'online', modelService: 'team', inputPerM: 2 }),
      price('gpt-5', { tool: 'online', modelService: 'azure', inputPerM: 3 }),
    ]);
    expect(
      priceFor(prices, { tool: 'codex', modelService: null, model: 'gpt-5' })
        ?.inputPerM,
    ).toBe(1);
    expect(
      priceFor(prices, { tool: 'online', modelService: 'team', model: 'GPT-5' })
        ?.inputPerM,
    ).toBe(2);
    expect(
      priceFor(prices, {
        tool: 'online',
        modelService: 'azure',
        model: 'gpt-5',
      })?.inputPerM,
    ).toBe(3);
    // An online model matches exactly, within its service only.
    expect(
      priceFor(prices, {
        tool: 'online',
        modelService: 'team',
        model: 'gpt-5-mini',
      }),
    ).toBeNull();
    expect(
      priceFor(prices, {
        tool: 'online',
        modelService: 'other',
        model: 'gpt-5',
      }),
    ).toBeNull();
    expect(
      priceFor(prices, {
        tool: 'opencode',
        modelService: null,
        model: 'gpt-5',
      }),
    ).toBeNull();
  });

  it('charges nothing for a coding tool paid by subscription', () => {
    const prices = book([price('claude-*', { inputPerM: 9 })], ['claude']);
    expect(priceFor(prices, claude('claude-opus-5'))).toMatchObject({
      inputPerM: 0,
      outputPerM: 0,
    });
    expect(
      priceFor(prices, { tool: 'codex', modelService: null, model: 'gpt-5' }),
    ).toBeNull();
  });

  it('matches a provider-prefixed or suffixed model without its decoration', () => {
    expect(modelNames('anthropic/claude-opus-5-5[1m]')).toEqual([
      'anthropic/claude-opus-5-5[1m]',
      'claude-opus-5-5[1m]',
      'anthropic/claude-opus-5-5',
      'claude-opus-5-5',
    ]);
    expect(
      priceFor(book([price('claude-opus-5-5*')]), claude('claude-opus-5-5[1m]'))
        ?.model,
    ).toBe('claude-opus-5-5*');
  });

  it('charges each kind of token at its own rate, per million', () => {
    expect(
      costOf(price('m'), {
        inputTokens: 1_000_000,
        outputTokens: 200_000,
        cacheReadTokens: 3_000_000,
        cacheWriteTokens: 400_000,
      }),
    ).toBeCloseTo(3 + 3 + 0.9 + 1.5, 10);
  });
});

describe('usage aggregation', () => {
  it('groups records, counts each run once and adds cost per currency', () => {
    const prices = book([
      price('claude-sonnet-4*'),
      price('gpt-5*', {
        tool: 'codex',
        inputPerM: 1,
        outputPerM: 10,
        currency: 'EUR',
      }),
    ]);
    const records = [
      record(),
      // The same run on a second model: one run, one duration.
      record({ model: 'claude-haiku-9', inputTokens: 10, outputTokens: 0 }),
      record({
        runId: 'r2',
        agentId: 'a2',
        userId: 'bob',
        tool: 'codex',
        model: 'gpt-5-codex',
        day: '2026-09-30',
        durationMs: 30_000,
        inputTokens: 2_000_000,
        outputTokens: 100_000,
        cacheReadTokens: 0,
        reasoningTokens: 50_000,
      }),
    ];
    const byAgent = aggregateUsage(records, 'agent', prices);
    expect(byAgent.rows.map((row) => row.key)).toEqual(['a1', 'a2']);
    expect(byAgent.rows[0]).toMatchObject({
      runs: 1,
      durationMs: 60_000,
      inputTokens: 1_000_010,
      cost: { USD: 3 + 1.5 + 0.6 },
      // The haiku record had no price, so the run is not fully priced.
      pricedRuns: 0,
    });
    expect(byAgent.rows[1]).toMatchObject({
      runs: 1,
      cost: { EUR: 3 },
      pricedRuns: 1,
      reasoningTokens: 50_000,
    });
    expect(byAgent.totals).toMatchObject({
      runs: 2,
      durationMs: 90_000,
      cost: { USD: 5.1, EUR: 3 },
      pricedRuns: 1,
    });
    expect(byAgent.unpricedModels).toEqual(['claude-haiku-9 (claude)']);
    expect(byAgent.daily.map((point) => point.day)).toEqual([
      '2026-09-30',
      '2026-10-01',
    ]);

    const byDay = aggregateUsage(records, 'day', prices);
    expect(byDay.rows.map((row) => row.key)).toEqual([
      '2026-09-30',
      '2026-10-01',
    ]);
    expect(
      aggregateUsage(records, 'person', prices).rows.map((row) => row.key),
    ).toEqual(['alice', 'bob']);
    expect(
      aggregateUsage(records, 'tool', prices).rows.map((row) => row.key),
    ).toEqual(['claude', 'codex']);
    expect(
      aggregateUsage(records, 'subject', prices).rows.map((row) => row.key),
    ).toEqual(['sample:i1']);
    expect(
      aggregateUsage(records, 'group', prices).rows.map((row) => row.key),
    ).toEqual(['g1']);
    const unpriced = aggregateUsage(records, 'model', book([]));
    expect(unpriced.totals.cost).toBeNull();
    expect(byAgent.daily[0]?.series).toBeUndefined();
  });

  it('breaks each day down by group when asked for series', () => {
    const records = [
      record(),
      record({ runId: 'r2', agentId: 'a2', inputTokens: 5, outputTokens: 1 }),
      record({ runId: 'r3', agentId: 'a2', day: '2026-09-30' }),
    ];
    const report = aggregateUsage(
      records,
      'agent',
      book([price('claude-sonnet-4*')]),
      new Map(),
      true,
    );
    expect(
      report.daily.map((point) => [
        point.day,
        point.series?.map((cell) => cell.key),
      ]),
    ).toEqual([
      ['2026-09-30', ['a2']],
      ['2026-10-01', ['a2', 'a1']],
    ]);
    expect(report.daily[1]?.series?.[1]).toMatchObject({
      key: 'a1',
      inputTokens: 1_000_000,
    });
  });
});

describe('metric arithmetic', () => {
  it('reads ranges and percentiles', () => {
    const now = new Date('2026-10-01T12:00:00Z');
    expect(reportRange({}, now)).toMatchObject({
      from: '2026-09-02',
      to: '2026-10-01',
    });
    expect(reportRange({ from: '2026-09-01', to: '2026-09-01' }, now)).toEqual({
      from: '2026-09-01',
      to: '2026-09-01',
      start: new Date('2026-09-01T00:00:00Z'),
      end: new Date('2026-09-02T00:00:00Z'),
    });
    expect(() =>
      reportRange({ from: '2026-10-02', to: '2026-10-01' }, now),
    ).toThrow(/from must not be after to/u);
    expect(() => reportRange({ from: '2026-02-30' }, now)).toThrow(/date/u);
    expect(() => reportRange({ from: '2020-01-01' }, now)).toThrow(/366/u);

    expect(percentile([], 0.5)).toBeNull();
    expect(percentile([5, 1, 3, 2, 4], 0.5)).toBe(3);
    expect(percentile([5, 1, 3, 2, 4], 0.95)).toBe(5);
  });

  it('measures runs: failures, claim latency, duration and lost runs', () => {
    const now = new Date('2026-10-01T12:00:00Z');
    const result = reliability(
      [
        {
          status: 'completed',
          failureReason: null,
          createdAt: '2026-10-01T00:00:00Z',
          dispatchedAt: '2026-10-01T00:00:02Z',
          startedAt: '2026-10-01T00:00:03Z',
          finishedAt: '2026-10-01T00:10:03Z',
          lastActivityAt: null,
        },
        {
          status: 'failed',
          failureReason: 'toolAuth',
          createdAt: '2026-10-01T01:00:00Z',
          dispatchedAt: '2026-10-01T01:00:04Z',
          startedAt: '2026-10-01T01:00:05Z',
          finishedAt: '2026-10-01T01:00:35Z',
          lastActivityAt: null,
        },
        {
          status: 'running',
          failureReason: null,
          createdAt: '2026-10-01T02:00:00Z',
          dispatchedAt: '2026-10-01T02:00:01Z',
          startedAt: '2026-10-01T02:00:01Z',
          finishedAt: null,
          lastActivityAt: '2026-10-01T03:00:00Z',
        },
        {
          status: 'queued',
          failureReason: null,
          createdAt: '2026-10-01T11:00:00Z',
          dispatchedAt: null,
          startedAt: null,
          finishedAt: null,
          lastActivityAt: null,
        },
      ],
      now,
    );
    expect(result).toEqual({
      runs: 4,
      completedRuns: 1,
      failedRuns: 1,
      failuresByReason: { toolAuth: 1 },
      claimLatencyP50Ms: 2_000,
      claimLatencyP95Ms: 4_000,
      runDurationP50Ms: 30_000,
      lostRuns: 1,
    });
  });
});

const ALL: ReportCaller = { userId: 'carol', allRuns: true };

describe('reporting service', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  const post = (
    runner: RegisteredRunner,
    runId: string,
    action: string,
    body: unknown = {},
  ) =>
    h.request('POST', `/agents/runners/runs/${runId}/${action}`, {
      runnerKey: runner.key,
      body,
    });

  /** Runs one queued run on `runner` to completion with `usage`. */
  async function complete(
    runner: RegisteredRunner,
    usage: readonly Record<string, unknown>[],
  ): Promise<string> {
    const [payload] = await claim(h, runner);
    const runId = payload.run.id as string;
    await post(runner, runId, 'start', {
      workDir: '/w',
      adapter: { kind: 'claude' },
      acceptsInput: false,
    });
    h.clock.advance(120_000);
    const done = await post(runner, runId, 'complete', {
      summary: 'Done.',
      handledInputIds: payload.inputs.map((input: { id: string }) => input.id),
      usage,
    });
    expect(done.status).toBe(200);
    const { query } = h.database.connection();
    const run = await query
      .selectFrom('agRuns')
      .select('durationMs')
      .where('id', '=', runId)
      .executeTakeFirstOrThrow();
    expect(Number(run.durationMs)).toBe(120_000);
    const usageDays = await query
      .selectFrom('agRunUsage')
      .select('day')
      .where('runId', '=', runId)
      .pluck('day');
    expect(usageDays).toEqual(
      usage.map(() => h.clock.now().toISOString().slice(0, 10)),
    );
    return runId;
  }

  async function seed(): Promise<{ agentId: string }> {
    const agentId = await h.createAgent({ name: 'Coder' });
    const runner = await h.registerRunner();
    await h.enqueue(agentId, '1', { actorUserId: 'alice' });
    await complete(runner, [
      {
        tool: 'claude',
        model: 'claude-sonnet-4-5',
        inputTokens: 1_000_000,
        outputTokens: 100_000,
        cacheReadTokens: 1_000_000,
      },
    ]);
    await h.enqueue(agentId, '2', { actorUserId: 'bob' });
    await complete(runner, [
      {
        tool: 'claude',
        model: 'claude-haiku-4-5',
        inputTokens: 500_000,
        outputTokens: 0,
      },
    ]);
    return { agentId };
  }

  it('counts everyone’s runs only for a caller who may see them all', async () => {
    h = await createHarness();
    await seed();
    const all = await h.services.reporting.usage(ALL, { groupBy: 'person' });
    expect(all.rows.map((row) => row.key)).toEqual(['alice', 'bob']);
    expect(all.totals).toMatchObject({ runs: 2, durationMs: 240_000 });

    // Not every run: only the runs bob started.
    const own = await h.services.reporting.usage(
      { userId: 'bob', allRuns: false },
      { groupBy: 'person' },
    );
    expect(own.rows.map((row) => row.key)).toEqual(['bob']);

    await expect(
      h.services.reporting.usage(ALL, { groupBy: 'nope' as 'agent' }),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    expect(() =>
      h.services.reporting.range({ from: '2026-10-05', to: '2026-10-01' }),
    ).toThrow(/from must not be after to/u);
  });

  it('matches detail aggregation in every dimension with and without daily series', async () => {
    h = await createHarness();
    const conn = h.database.connection();
    const agentId = await h.createAgent();
    const first = await h.enqueue(agentId, '1', { actorUserId: 'alice' });
    const second = await h.enqueue(agentId, '2', { actorUserId: 'bob' });
    const third = await h.enqueue(agentId, '3', { actorUserId: 'alice' });
    await conn.query
      .updateTable('agRuns')
      .set({
        startedAt: '2026-10-01T23:59:59.011Z',
        finishedAt: '2026-10-02T00:00:00.022Z',
        durationMs: 1011,
      })
      .where('id', '=', first)
      .execute();
    await conn.query
      .updateTable('agRuns')
      .set({
        startedAt: '2026-10-02T00:00:01.000Z',
        finishedAt: '2026-10-02T00:00:00.000Z',
        durationMs: 0,
      })
      .where('id', '=', second)
      .execute();
    const data = [
      record({
        runId: first,
        agentId,
        subjectId: '1',
        groupId: null,
        type: 'runner',
        model: 'anthropic/claude-sonnet-4-5[1m]',
        durationMs: 1011,
      }),
      record({
        runId: first,
        agentId,
        subjectId: '1',
        groupId: null,
        type: 'runner',
        day: '2026-10-02',
        tool: 'codex',
        model: "unpriced?'model",
        durationMs: 1011,
      }),
      record({
        runId: second,
        agentId,
        subjectId: '2',
        groupId: null,
        type: 'runner',
        userId: 'bob',
        tool: 'codex',
        model: 'subscribed',
        durationMs: 0,
      }),
      record({
        runId: third,
        agentId,
        subjectId: '3',
        groupId: null,
        type: 'runner',
        model: null,
        durationMs: 0,
      }),
      record({
        runId: third,
        agentId,
        subjectId: '3',
        groupId: null,
        type: 'runner',
        day: '2026-10-02',
        model: '',
        durationMs: 0,
      }),
    ];
    await conn.query
      .insertInto('agRunUsage')
      .values(
        data.map((row, index) => ({
          id: String(index),
          runId: row.runId,
          tool: row.tool,
          model: row.model,
          modelService: row.modelService,
          inputTokens: row.inputTokens,
          outputTokens: row.outputTokens,
          cacheReadTokens: row.cacheReadTokens,
          cacheWriteTokens: row.cacheWriteTokens,
          reasoningTokens: row.reasoningTokens,
          day: row.day,
          createdAt: `${row.day}T00:00:00.000Z`,
        })),
      )
      .execute();
    await h.services.prices.replace({
      prices: [
        {
          tool: 'claude',
          model: 'claude-sonnet-*',
          inputPerM: 3,
          outputPerM: 15,
          currency: 'USD',
        },
        {
          tool: 'codex',
          model: 'subscribed',
          inputPerM: 1,
          outputPerM: 5,
          currency: 'EUR',
        },
      ],
      subscriptions: [],
    });
    const prices = await listPrices(conn);
    const dates = { from: '2026-10-01', to: '2026-10-02' };
    for (const groupBy of USAGE_GROUP_BYS) {
      for (const series of [false, true]) {
        const {
          from,
          to,
          groupBy: grouping,
          rows,
          ...totals
        } = await h.services.reporting.usage(ALL, {
          ...dates,
          groupBy,
          series,
        });
        const expected = aggregateUsage(
          data,
          groupBy,
          prices,
          undefined,
          series,
        );
        expect({ from, to, grouping }).toEqual({ ...dates, grouping: groupBy });
        expect({
          rows: rows.map((row) => ({ ...row, name: null })),
          ...totals,
        }).toEqual(expected);
      }
    }

    // A NULL model service must match the unpriced coding-tool row. The mixed run
    // counts as priced in its priced model bucket and as unpriced in the overall total.
    const coverage = await h.services.reporting.usage(ALL, {
      ...dates,
      groupBy: 'model',
    });
    expect(coverage.totals).toMatchObject({ runs: 3, pricedRuns: 1 });
    expect(coverage.rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: "codex||unpriced?'model",
          runs: 1,
          pricedRuns: 0,
        }),
        expect.objectContaining({
          key: 'claude||anthropic/claude-sonnet-4-5[1m]',
          runs: 1,
          pricedRuns: 1,
        }),
      ]),
    );

    const client = await conn.client<Knex>();
    const statements: string[] = [];
    const track = (statement: { sql: string }) =>
      statements.push(statement.sql);
    client.on('query', track);
    try {
      const report = await h.services.reporting.usage(ALL, {
        ...dates,
        groupBy: 'agent',
        agentId,
        userId: 'alice',
        series: true,
      });
      expect(report.totals).toMatchObject({
        runs: 2,
        pricedRuns: 0,
        durationMs: 1011,
      });
      expect(
        statements.filter((sql) => sql.includes('ag_run_usage')),
      ).toHaveLength(3);
    } finally {
      client.off('query', track);
    }

    await conn.query
      .insertInto('agRunUsage')
      .values(
        Array.from({ length: 251 }, (_, i) => ({
          id: `extra-${i}`,
          runId: first,
          tool: 'claude',
          model: `unpriced-extra-${i}`,
          inputTokens: 1,
          day: '2026-10-02',
          createdAt: '2026-10-02T00:00:00.000Z',
        })),
      )
      .execute();
    const manySources = await h.services.reporting.usage(ALL, {
      ...dates,
      groupBy: 'agent',
      series: true,
    });
    expect(manySources.totals).toMatchObject({
      runs: 3,
      pricedRuns: 1,
      inputTokens: coverage.totals.inputTokens + 251,
    });
    expect(manySources.unpricedModels).toContain('unpriced-extra-250 (claude)');
  });

  it('keeps bucketed costs within one millionth of historical rounding', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId);
    const conn = h.database.connection();
    const data = Array.from({ length: 150 }, () =>
      record({
        runId,
        agentId,
        type: 'runner',
        durationMs: 0,
        model: 'boundary',
        inputTokens: 1,
        outputTokens: 0,
        cacheReadTokens: 0,
      }),
    );
    await conn.query
      .insertInto('agRunUsage')
      .values(
        data.map((row, index) => ({
          id: String(index),
          runId: row.runId,
          tool: row.tool,
          model: row.model,
          inputTokens: 1,
          day: row.day,
          createdAt: `${row.day}T00:00:00.000Z`,
        })),
      )
      .execute();
    await h.services.prices.replace({
      prices: [
        { tool: 'claude', model: 'boundary', inputPerM: 0.01, outputPerM: 0 },
      ],
      subscriptions: [],
    });
    const result = await h.services.reporting.usage(ALL, {
      from: '2026-10-01',
      to: '2026-10-01',
      groupBy: 'agent',
      series: true,
    });
    const expected = aggregateUsage(
      data,
      'agent',
      await listPrices(conn),
      undefined,
      true,
    );
    // Summing tokens before pricing can change the last place at a half-millionth.
    expect(expected.totals.cost).toEqual({ USD: 0.000001 });
    expect(result.totals.cost).toEqual({ USD: 0.000002 });
    expect(result.daily[0]?.cost).toEqual(result.totals.cost);
    expect(result.daily[0]?.series?.[0]?.cost).toEqual(result.totals.cost);
  });

  it('narrows usage to one subject, and to one person on it', async () => {
    h = await createHarness();
    const { agentId } = await seed();
    const runner = await h.registerRunner();
    await h.enqueue(agentId, '1', { actorUserId: 'bob' });
    await complete(runner, [
      {
        tool: 'claude',
        model: 'claude-haiku-4-5',
        inputTokens: 10,
        outputTokens: 20,
        cacheReadTokens: 30,
        cacheWriteTokens: 40,
      },
    ]);
    const subject = { subjectKind: 'sample', subjectId: '1' };
    const byModel = await h.services.reporting.usage(ALL, {
      groupBy: 'model',
      ...subject,
    });
    // A model reads with its source: the coding tool here.
    expect(byModel.rows.map((row) => row.key)).toEqual([
      'claude||claude-sonnet-4-5',
      'claude||claude-haiku-4-5',
    ]);
    expect(byModel.totals).toMatchObject({
      runs: 2,
      inputTokens: 1_000_010,
      outputTokens: 100_020,
      cacheReadTokens: 1_000_030,
      cacheWriteTokens: 40,
    });
    // The subject's model rows add up to what the subject row of the whole report says.
    const bySubject = await h.services.reporting.usage(ALL, {
      groupBy: 'subject',
    });
    expect(bySubject.rows.find((row) => row.key === 'sample:1')).toMatchObject({
      runs: 2,
      inputTokens: byModel.totals.inputTokens,
      cacheWriteTokens: byModel.totals.cacheWriteTokens,
    });
    // Each person's subjects count only the runs that person woke.
    const bobs = await h.services.reporting.usage(ALL, {
      groupBy: 'subject',
      userId: 'bob',
    });
    expect(
      bobs.rows.map((row) => [row.key, row.runs, row.inputTokens]),
    ).toEqual([
      ['sample:2', 1, 500_000],
      ['sample:1', 1, 10],
    ]);

    const response = await h.app.request(
      '/me/agents/usage?groupBy=model&subjectId=1',
      { headers: { 'x-test-user': 'carol' } },
    );
    expect(response.status).toBe(400);
  });

  it('reports one subject over its whole life unless a start is asked', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    await h.enqueue(agentId, '1', { actorUserId: 'alice' });
    await complete(runner, [
      {
        tool: 'claude',
        model: 'claude-sonnet-4-5',
        inputTokens: 1_000,
        outputTokens: 100,
        cacheReadTokens: 10,
        cacheWriteTokens: 1,
      },
    ]);
    const firstDay = h.clock.now().toISOString().slice(0, 10);
    h.clock.advance(400 * 24 * 3600 * 1000);
    await h.enqueue(agentId, '1', { actorUserId: 'bob' });
    await complete(runner, [
      {
        tool: 'claude',
        model: 'unpriced-model',
        inputTokens: 2_000,
        outputTokens: 200,
        cacheReadTokens: 20,
        cacheWriteTokens: 2,
      },
    ]);
    const subject = { subjectKind: 'sample', subjectId: '1' };
    const life = await h.services.reporting.usage(ALL, {
      groupBy: 'model',
      ...subject,
    });
    expect(life.from).toBe(firstDay);
    expect(life.totals).toMatchObject({
      runs: 2,
      inputTokens: 3_000,
      outputTokens: 300,
      cacheReadTokens: 30,
      cacheWriteTokens: 3,
      pricedRuns: 0,
    });
    expect(life.unpricedModels).toEqual([
      'claude-sonnet-4-5 (claude)',
      'unpriced-model (claude)',
    ]);
    // A start asked keeps the report's limit; the last 30 days hold the later run only.
    const recent = await h.services.reporting.usage(ALL, {
      groupBy: 'model',
      ...subject,
      from: h.clock.now().toISOString().slice(0, 10),
    });
    expect(recent.rows.map((row) => row.key)).toEqual([
      'claude||unpriced-model',
    ]);
    const all = await h.services.reporting.usage(ALL, { groupBy: 'subject' });
    expect(all.totals.runs).toBe(1);
  });

  it('names no subject the caller may no longer see, but keeps their totals', async () => {
    h = await createHarness();
    h.services.subjects.register({
      kind: 'doc',
      context: h.services.subjects.get('sample')!.context,
      // As Studio's issues: a member removed from a project keeps the runs they woke, not the issue.
      visibleSubjects: (_conn, userId) =>
        Promise.resolve(
          userId === 'carol'
            ? null
            : (eb, column) => eb(column, '!=', 'revoked'),
        ),
      reports: {
        describe(_conn, userId, ids) {
          return Promise.resolve(
            new Map(
              ids.map((id) => [
                id,
                {
                  label: `DOC-${id}`,
                  visible: id !== 'revoked' || userId === 'carol',
                  group: { id: `g-${id}`, name: `Group ${id}` },
                },
              ]),
            ),
          );
        },
      },
    });
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    for (const id of ['open', 'revoked']) {
      await h.services.runs.enqueue({
        agentId,
        subject: { kind: 'doc', id },
        actorUserId: 'bob',
        input: {
          type: 'comment',
          actor: { kind: 'user', id: 'bob', name: 'Bob' },
          text: 'Go.',
        },
      });
      await complete(runner, [
        { tool: 'claude', model: 'm', inputTokens: 10, outputTokens: 1 },
      ]);
    }
    for (const allRuns of [true, false]) {
      const bob: ReportCaller = { userId: 'bob', allRuns };
      const people = await h.services.reporting.usage(bob, {
        groupBy: 'person',
      });
      expect(people.rows.map((row) => [row.key, row.runs])).toEqual([
        ['bob', 2],
      ]);
      const subjects = await h.services.reporting.usage(bob, {
        groupBy: 'subject',
        userId: 'bob',
      });
      expect(subjects.rows.map((row) => [row.key, row.name, row.runs])).toEqual(
        [
          ['doc:open', 'DOC-open', 1],
          ['', null, 1],
        ],
      );
      const groups = await h.services.reporting.usage(bob, {
        groupBy: 'group',
      });
      expect(groups.rows.map((row) => [row.key, row.name]).sort()).toEqual([
        ['', null],
        ['g-open', 'Group open'],
      ]);
      const revoked = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'doc',
        subjectId: 'revoked',
      });
      expect(revoked.rows).toEqual([]);
      expect(revoked.totals.runs).toBe(0);
      // The group the caller no longer sees the subject in is never matched: neither the person total nor their
      // subjects under it link the run to that group.
      for (const groupBy of ['person', 'subject'] as const) {
        const inRevokedGroup = await h.services.reporting.usage(bob, {
          groupBy,
          groupId: 'g-revoked',
        });
        expect(inRevokedGroup.rows).toEqual([]);
        expect(inRevokedGroup.totals.runs).toBe(0);
      }
      const inOpenGroup = await h.services.reporting.usage(bob, {
        groupBy: 'subject',
        groupId: 'g-open',
      });
      expect(inOpenGroup.rows.map((row) => row.key)).toEqual(['doc:open']);
    }
    const carol = await h.services.reporting.usage(ALL, {
      groupBy: 'model',
      subjectKind: 'doc',
      subjectId: 'revoked',
    });
    expect(carol.totals.runs).toBe(1);
    const carolsGroup = await h.services.reporting.usage(ALL, {
      groupBy: 'subject',
      groupId: 'g-revoked',
    });
    expect(carolsGroup.rows.map((row) => row.key)).toEqual(['doc:revoked']);
  });

  it('reports a subject over its whole life and merges the ones the caller no longer sees into one unnamed row', async () => {
    h = await createHarness();
    h.services.subjects.register({
      kind: 'doc',
      context: h.services.subjects.get('sample')!.context,
      visibleSubjects: (_conn, userId) =>
        Promise.resolve(
          userId === 'carol'
            ? null
            : // As Studio's issues, the bound reads other tables through `exists`.
              (eb, column) =>
                eb.and([
                  eb(column, 'not in', ['gone', 'lost']),
                  eb.exists(
                    eb
                      .selectFrom('agAgents as agent')
                      .select('agent.id')
                      .where('agent.id', 'is not', null),
                  ),
                ]),
        ),
      reports: {
        describe(_conn, _userId, ids) {
          return Promise.resolve(
            new Map(
              ids.map((id) => [
                id,
                { label: `DOC-${id}`, visible: true, group: null },
              ]),
            ),
          );
        },
      },
    });
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    const run = async (id: string) => {
      await h.services.runs.enqueue({
        agentId,
        subject: { kind: 'doc', id },
        actorUserId: 'bob',
        input: {
          type: 'comment',
          actor: { kind: 'user', id: 'bob', name: 'Bob' },
          text: 'Go.',
        },
      });
      // Two usage records each, from two models.
      await complete(runner, [
        { tool: 'claude', model: 'a', inputTokens: 10, outputTokens: 1 },
        { tool: 'claude', model: 'b', inputTokens: 100, outputTokens: 2 },
      ]);
    };
    await run('open');
    await run('gone');
    const firstDay = h.clock.now().toISOString().slice(0, 10);
    h.clock.advance(400 * 24 * 3600 * 1000);
    for (const id of ['open', 'gone', 'lost']) await run(id);
    for (const allRuns of [true, false]) {
      const bob: ReportCaller = { userId: 'bob', allRuns };
      const open = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'doc',
        subjectId: 'open',
      });
      expect(open.from).toBe(firstDay);
      expect(open.rows.map((row) => [row.key, row.runs])).toEqual([
        ['claude||b', 2],
        ['claude||a', 2],
      ]);
      expect(open.totals).toMatchObject({
        runs: 2,
        inputTokens: 220,
        outputTokens: 6,
      });
      const gone = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'doc',
        subjectId: 'gone',
      });
      expect(gone.rows).toEqual([]);
      expect(gone.totals.runs).toBe(0);
      // The two subjects bob no longer sees, two runs and four usage records, are one row with no name.
      const subjects = await h.services.reporting.usage(bob, {
        groupBy: 'subject',
        userId: 'bob',
      });
      expect(
        subjects.rows.map((row) => [
          row.key,
          row.name,
          row.runs,
          row.inputTokens,
        ]),
      ).toEqual([
        ['', null, 2, 220],
        ['doc:open', 'DOC-open', 1, 110],
      ]);
      expect(subjects.totals.runs).toBe(3);
    }
    const carol = await h.services.reporting.usage(ALL, {
      groupBy: 'model',
      subjectKind: 'doc',
      subjectId: 'gone',
    });
    expect(carol.from).toBe(firstDay);
    expect(carol.totals).toMatchObject({ runs: 2, inputTokens: 220 });
  });

  it('names no subject outside the visibility its kind alone bounds', async () => {
    // A kind with current visibility and no report descriptions: every subject reads as visible but for the bound.
    h = await createHarness();
    h.services.subjects.register({
      kind: 'note',
      context: h.services.subjects.get('sample')!.context,
      visibleSubjects: (_conn, userId) =>
        Promise.resolve(
          userId === 'carol'
            ? null
            : (eb, column) => eb(column, '!=', 'revoked'),
        ),
    });
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    for (const id of ['open', 'revoked']) {
      await h.services.runs.enqueue({
        agentId,
        subject: { kind: 'note', id },
        actorUserId: 'bob',
        input: {
          type: 'comment',
          actor: { kind: 'user', id: 'bob', name: 'Bob' },
          text: 'Go.',
        },
      });
      await complete(runner, [
        { tool: 'claude', model: 'm', inputTokens: 10, outputTokens: 1 },
      ]);
    }
    for (const allRuns of [true, false]) {
      const bob: ReportCaller = { userId: 'bob', allRuns };
      const people = await h.services.reporting.usage(bob, {
        groupBy: 'person',
      });
      expect(people.rows.map((row) => [row.key, row.runs])).toEqual([
        ['bob', 2],
      ]);
      const subjects = await h.services.reporting.usage(bob, {
        groupBy: 'subject',
      });
      expect(subjects.rows.map((row) => [row.key, row.name])).toEqual([
        ['note:open', 'open'],
        ['', null],
      ]);
      const revoked = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'note',
        subjectId: 'revoked',
      });
      expect(revoked.totals.runs).toBe(0);
    }
    const carol = await h.services.reporting.usage(ALL, {
      groupBy: 'model',
      subjectKind: 'note',
      subjectId: 'revoked',
    });
    expect(carol.totals.runs).toBe(1);
  });

  it('names a private subject to the people of its runs only, and counts it unnamed for a reader of every run', async () => {
    h = await createHarness();
    h.services.subjects.register({
      kind: 'chat',
      private: true,
      context: h.services.subjects.get('sample')!.context,
    });
    // A bounded kind beside it, as Studio's issues, so the report reads the bound.
    h.services.subjects.register({
      kind: 'doc',
      context: h.services.subjects.get('sample')!.context,
      visibleSubjects: (_conn, userId) =>
        Promise.resolve(
          userId === 'carol'
            ? null
            : (eb, column) => eb(column, '!=', 'revoked'),
        ),
    });
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    for (const [kind, id, actor] of [
      ['chat', 'mine', 'bob'],
      ['chat', 'theirs', 'dave'],
      ['doc', 'revoked', 'bob'],
    ] as const) {
      await h.services.runs.enqueue({
        agentId,
        subject: { kind, id },
        actorUserId: actor,
        input: {
          type: 'comment',
          actor: { kind: 'user', id: actor, name: actor },
          text: 'Go.',
        },
      });
      await complete(runner, [
        { tool: 'claude', model: 'm', inputTokens: 10, outputTokens: 1 },
      ]);
    }
    for (const allRuns of [true, false]) {
      const bob: ReportCaller = { userId: 'bob', allRuns };
      const subjects = await h.services.reporting.usage(bob, {
        groupBy: 'subject',
      });
      // Bob's own conversation by name; the issue he lost, unnamed; Dave's conversation counted, unnamed, only for a
      // reader of every run.
      expect(subjects.rows.map((row) => [row.key, row.runs])).toEqual(
        allRuns
          ? [
              ['', 2],
              ['chat:mine', 1],
            ]
          : [
              ['chat:mine', 1],
              ['', 1],
            ],
      );
      const mine = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'chat',
        subjectId: 'mine',
      });
      expect(mine.totals.runs).toBe(1);
      const theirs = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'chat',
        subjectId: 'theirs',
      });
      expect(theirs.totals.runs).toBe(0);
      const revoked = await h.services.reporting.usage(bob, {
        groupBy: 'model',
        subjectKind: 'doc',
        subjectId: 'revoked',
      });
      expect(revoked.totals.runs).toBe(0);
      const people = await h.services.reporting.usage(bob, {
        groupBy: 'person',
      });
      expect(people.rows.map((row) => [row.key, row.runs])).toEqual(
        allRuns
          ? [
              ['bob', 2],
              ['dave', 1],
            ]
          : [['bob', 2]],
      );
    }
    // Someone who sees every run counts everyone's conversations but names none of them.
    const carol = await h.services.reporting.usage(ALL, { groupBy: 'subject' });
    expect(carol.rows.map((row) => [row.key, row.runs])).toEqual([
      ['', 2],
      ['doc:revoked', 1],
    ]);
    expect(carol.rows.find((row) => row.key === '')?.name).toBeNull();
  });

  it('lets the application’s usage policy decide who sees every run', async () => {
    // As Studio does: every run only for a reader of both usage and agents.
    h = await createHarness({
      usagePolicy: {
        coversAllRuns: async (who) =>
          (await who.can('agents.prices', 'read')) &&
          (await who.can('agents.agents', 'read')),
      },
    });
    await seed();
    const runs = async (can: string, user: string) => {
      const [report, models] = await Promise.all(
        ['/me/agents/usage?groupBy=person', '/me/agents/usage/models'].map(
          async (path) =>
            (
              await h.app.request(
                can.includes('agents.prices/read')
                  ? path.replace('/me/', '/settings/')
                  : path,
                {
                  headers: { 'x-test-user': user, 'x-test-can': can },
                },
              )
            ).json(),
        ),
      );
      expect(models.data).toBeDefined();
      return report.data.rows.map((row: { key: string }) => row.key);
    };
    expect(await runs('agents.prices/read', 'alice')).toEqual(['alice']);
    expect(await runs('agents.agents/read', 'bob')).toEqual(['bob']);
    expect(
      await runs('agents.prices/read,agents.agents/read', 'carol'),
    ).toEqual(['alice', 'bob']);
  });

  it('works costs out from the prices as they are when read', async () => {
    h = await createHarness();
    const { agentId } = await seed();
    const read = () => h.services.reporting.usage(ALL, { groupBy: 'model' });
    const before = await read();
    expect(before.totals.cost).toBeNull();
    expect(before.unpricedModels).toEqual([
      'claude-haiku-4-5 (claude)',
      'claude-sonnet-4-5 (claude)',
    ]);

    // Prices: reading needs agents.prices read, replacing needs manage.
    expect(
      (
        await h.request('GET', '/agents/prices', {
          user: 'carol',
          can: ['agents.agents/read'],
        })
      ).status,
    ).toBe(403);
    const body = {
      subscriptions: [],
      prices: [
        {
          tool: 'claude',
          model: 'claude-sonnet-4*',
          inputPerM: 3,
          outputPerM: 15,
          cacheReadPerM: 0.3,
          cacheWritePerM: 3.75,
        },
        {
          tool: 'claude',
          model: 'claude-haiku-4-5*',
          inputPerM: 1,
          outputPerM: 5,
        },
      ],
    };
    expect(
      (
        await h.request('PUT', '/agents/prices', {
          user: 'carol',
          can: ['agents.prices/read'],
          body,
        })
      ).status,
    ).toBe(403);
    const saved = await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body,
    });
    expect(saved.status).toBe(200);
    expect(saved.body.data.items).toHaveLength(2);
    expect(saved.body.data.items[0]).toMatchObject({
      tool: 'claude',
      modelService: null,
      model: 'claude-haiku-4-5*',
      cacheReadPerM: 0,
      currency: 'USD',
    });
    // The models the coding tools reported, to be priced.
    expect(saved.body.data.seen).toEqual([
      { tool: 'claude', model: 'claude-haiku-4-5' },
      { tool: 'claude', model: 'claude-sonnet-4-5' },
    ]);
    const duplicate = await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body: { subscriptions: [], prices: [body.prices[0], body.prices[0]] },
    });
    expect(duplicate.status).toBe(400);
    const negative = await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body: {
        subscriptions: [],
        prices: [{ tool: 'claude', model: 'x', inputPerM: -1, outputPerM: 0 }],
      },
    });
    expect(negative.status).toBe(400);
    // A chat price names its model service.
    const serviceless = await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body: {
        subscriptions: [],
        prices: [{ tool: 'online', model: 'x', inputPerM: 1, outputPerM: 1 }],
      },
    });
    expect(serviceless.status).toBe(400);

    const after = await read();
    // 3 + 1.5 + 0.3 for sonnet, 0.5 for haiku.
    expect(after.totals.cost).toEqual({ USD: 5.3 });
    expect(after.unpricedModels).toEqual([]);
    expect(after.totals.pricedRuns).toBe(2);

    // A changed price changes the report; nothing was stored with the runs.
    const listed = await h.request('GET', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/read'],
    });
    await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body: {
        subscriptions: [],
        prices: listed.body.data.items.map(
          ({ id: _id, updatedAt: _updatedAt, ...item }: ModelPrice) =>
            item.model === 'claude-haiku-4-5*'
              ? { ...item, inputPerM: 2 }
              : item,
        ),
      },
    });
    expect((await read()).totals.cost).toEqual({ USD: 5.8 });
    // Paid by subscription, Claude Code's runs cost nothing.
    await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body: { subscriptions: ['claude'], prices: [] },
    });
    const subscribed = await read();
    expect(subscribed.totals.cost).toEqual({ USD: 0 });
    expect(subscribed.totals.pricedRuns).toBe(2);
    await h.request('PUT', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/manage'],
      body: {
        subscriptions: [],
        prices: listed.body.data.items.map(
          ({ id: _id, updatedAt: _updatedAt, ...item }: ModelPrice) =>
            item.model === 'claude-haiku-4-5*'
              ? { ...item, inputPerM: 2 }
              : item,
        ),
      },
    });

    const figures = await h.services.reporting.runFigures(ALL, {
      ...h.services.reporting.range({}),
      groupId: null,
    });
    expect(figures).toMatchObject({
      runs: 2,
      completedRuns: 2,
      failedRuns: 0,
      lostRuns: 0,
      inputTokens: 1_500_000,
      outputTokens: 100_000,
      estimatedCost: { USD: 5.8 },
      costByAgent: [{ agentId, name: 'Coder', cost: { USD: 5.8 } }],
      activityDays: ['2026-10-01'],
    });
    expect(figures.actorIds.toSorted()).toEqual(['alice', 'bob']);
    // Each day of the range, with the runs started that day by outcome and the day's cost by agent type.
    expect(figures.daily).toHaveLength(30);
    expect(
      figures.daily.find((point) => point.day === '2026-10-01'),
    ).toMatchObject({
      completed: 2,
      failed: 0,
      open: 0,
      onlineCost: null,
      runnerCost: { USD: 5.8 },
    });
    // Anyone signed in reads usage: every run for a reader of usage (`agents.prices`), else their own; reading agents
    // alone does not show other people's runs.
    const usage = (can: string, user = 'carol') =>
      h.app.request(
        can.includes('agents.prices/read')
          ? '/settings/agents/usage?groupBy=type'
          : '/me/agents/usage?groupBy=type',
        {
          headers: { 'x-test-user': user, 'x-test-can': can },
        },
      );
    const served = await usage('agents.prices/read');
    expect(served.status).toBe(200);
    expect(await served.json()).toMatchObject({
      data: { groupBy: 'type', totals: { runs: 2, cost: { USD: 5.8 } } },
    });
    for (const can of ['', 'agents.agents/read', 'agents.agents/manage']) {
      const own = await usage(can);
      expect(own.status).toBe(200);
      expect(await own.json()).toMatchObject({
        data: { groupBy: 'type', totals: { runs: 0 } },
      });
    }
    // Alice, who started one of the two, sees hers alone.
    const alice = await usage('agents.agents/read', 'alice');
    expect(await alice.json()).toMatchObject({
      data: { groupBy: 'type', totals: { runs: 1 } },
    });
    expect(
      (
        await h.app.request('/me/agents/usage?groupBy=nope', {
          headers: { 'x-test-user': 'carol' },
        })
      ).status,
    ).toBe(400);
  });

  it('replaces the prices only at the revision they were read at', async () => {
    h = await createHarness();
    const manage = { user: 'carol', can: ['agents.prices/manage'] };
    const price = (model: string) => ({
      tool: 'claude',
      model,
      inputPerM: 2,
      outputPerM: 1,
    });
    const { revision } = (await h.request('GET', '/agents/prices', manage)).body
      .data;
    const first = await h.request('PUT', '/agents/prices', {
      ...manage,
      body: { subscriptions: [], prices: [price('first')], revision },
    });
    expect(first.status).toBe(200);
    expect(first.body.data.revision).not.toBe(revision);
    // A change made from the table as it was before the first is refused, and loses nothing.
    const stale = await h.request('PUT', '/agents/prices', {
      ...manage,
      body: { subscriptions: [], prices: [price('second')], revision },
    });
    expect(stale.status).toBe(409);
    expect(stale.body).toMatchObject({
      error: { reason: 'REVISION_CONFLICT' },
    });
    const kept = (await h.request('GET', '/agents/prices', manage)).body.data;
    expect(kept.items.map((item: ModelPrice) => item.model)).toEqual(['first']);
    expect(kept.revision).toBe(first.body.data.revision);
    // Without a revision, the table is replaced as before.
    const blind = await h.request('PUT', '/agents/prices', {
      ...manage,
      body: { subscriptions: [], prices: [price('third')] },
    });
    expect(blind.body.data.items.map((item: ModelPrice) => item.model)).toEqual(
      ['third'],
    );
  });

  it('offers every model of every model service for pricing, used and deleted ones included', async () => {
    h = await createHarness();
    await h.services.models.services.create({
      title: 'Search',
      provider: 'openai',
      apiKey: 'key',
      models: [{ value: 'chat-1' }, { value: 'embed-1', kind: 'embedding' }],
    });
    const off = await h.services.models.services.create({
      title: 'Spare',
      provider: 'openai',
      apiKey: 'key',
      models: [{ value: 'chat-2' }],
    });
    await h.services.models.services.update(off.name, { enabled: false });
    const conn = h.database.connection();
    // A reranker the knowledge base used at a service that is gone since.
    await conn.repository('agModelUsage').createOne({
      values: {
        id: 'rerank',
        purpose: 'rerank',
        source: 'knowledge',
        modelService: 'gone',
        model: 'rerank-1',
        day: '2026-10-01',
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    });
    const read = await h.request('GET', '/agents/prices', {
      user: 'carol',
      can: ['agents.prices/read'],
    });
    expect(read.body.data.online).toEqual([
      {
        modelService: 'search',
        serviceTitle: 'Search',
        serviceStatus: 'enabled',
        model: 'chat-1',
        kind: 'chat',
      },
      {
        modelService: 'search',
        serviceTitle: 'Search',
        serviceStatus: 'enabled',
        model: 'embed-1',
        kind: 'embedding',
      },
      {
        modelService: 'spare',
        serviceTitle: 'Spare',
        serviceStatus: 'disabled',
        model: 'chat-2',
        kind: 'chat',
      },
      {
        modelService: 'gone',
        serviceTitle: null,
        serviceStatus: 'deleted',
        model: 'rerank-1',
        kind: 'rerank',
      },
    ]);
  });

  it('leaves out runs on subjects the caller may not see, and filters by group', async () => {
    h = await createHarness();
    h.services.subjects.register({
      kind: 'doc',
      context: h.services.subjects.get('sample')!.context,
      reports: {
        describe(_conn, userId, ids) {
          return Promise.resolve(
            new Map(
              ids.map((id) => [
                id,
                {
                  label: `DOC-${id}`,
                  visible: id !== 'secret' || userId === 'alice',
                  group: { id: `g-${id}`, name: `Group ${id}` },
                },
              ]),
            ),
          );
        },
      },
    });
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    for (const id of ['open', 'secret']) {
      await h.services.runs.enqueue({
        agentId,
        subject: { kind: 'doc', id },
        actorUserId: 'alice',
        input: {
          type: 'comment',
          actor: { kind: 'user', id: 'alice', name: 'Alice' },
          text: 'Go.',
        },
      });
      await complete(runner, [
        { tool: 'claude', model: 'm', inputTokens: 10, outputTokens: 1 },
      ]);
    }
    const subjects = async (userId: string, groupId?: string) =>
      (
        await h.services.reporting.usage(
          { userId, allRuns: true },
          { groupBy: 'subject', ...(groupId ? { groupId } : {}) },
        )
      ).rows.map((row) => row.name);
    expect(await subjects('alice')).toEqual(['DOC-open', 'DOC-secret']);
    expect(await subjects('carol')).toEqual(['DOC-open']);
    expect(await subjects('alice', 'g-secret')).toEqual(['DOC-secret']);
    const groups = await h.services.reporting.usage(
      { userId: 'alice', allRuns: true },
      { groupBy: 'group' },
    );
    expect(groups.rows.map((row) => row.name).sort()).toEqual([
      'Group open',
      'Group secret',
    ]);

    const usageGroups = '/me/agents/usage/groups';
    expect((await h.app.request(usageGroups)).status).toBe(401);
    await expect(
      (
        await h.app.request(usageGroups, {
          headers: { 'x-test-user': 'bob' },
        })
      ).json(),
    ).resolves.toEqual({ data: [] });
    await expect(
      (
        await h.app.request(usageGroups.replace('/me/', '/settings/'), {
          headers: {
            'x-test-user': 'carol',
            'x-test-can': 'agents.prices/read',
          },
        })
      ).json(),
    ).resolves.toEqual({ data: [{ id: 'g-open', name: 'Group open' }] });
    expect(
      (
        await h.app.request(`${usageGroups}?from=2026-02-30`, {
          headers: { 'x-test-user': 'carol' },
        })
      ).status,
    ).toBe(400);

    const range = h.services.reporting.range({});
    expect(
      await h.services.reporting.runFigures(ALL, { ...range, groupId: null }),
    ).toMatchObject({ runs: 1, actorIds: ['alice'] });
    expect(
      await h.services.reporting.runFigures(
        { userId: 'alice', allRuns: true },
        { ...range, groupId: 'g-secret' },
      ),
    ).toMatchObject({ runs: 1 });

    // The runs themselves, by range or by subject, only those the caller may see.
    const alice: ReportCaller = { userId: 'alice', allRuns: true };
    const records = await h.services.reporting.runRecords(alice, {
      start: range.start,
      end: range.end,
      groupId: null,
    });
    expect(records.map((run) => [run.subjectId, run.status])).toEqual([
      ['open', 'completed'],
      ['secret', 'completed'],
    ]);
    expect(records[0]).toMatchObject({
      agentId,
      subjectKind: 'doc',
      failureReason: null,
      retryOfRunId: null,
    });
    expect(records[0].dispatchedAt).not.toBeNull();
    expect(records[0].finishedAt).not.toBeNull();
    const bySubject = (caller: ReportCaller, ids: string[]) =>
      h.services.reporting.runRecords(caller, {
        subjects: { kind: 'doc', ids },
        groupId: null,
      });
    expect(
      (await bySubject(ALL, ['open', 'secret'])).map((run) => run.subjectId),
    ).toEqual(['open']);
    expect(await bySubject(alice, [])).toEqual([]);
    expect(
      await h.services.reporting.runRecords(alice, {
        start: range.end,
        groupId: null,
      }),
    ).toEqual([]);
  });

  it('seeds default coding tool prices on a fresh database', async () => {
    h = await createHarness();
    const seeder = () =>
      h.database
        .createSeeder({
          directory: path.resolve(import.meta.dirname, '../database/seeds'),
          packageName: '@nocobase/app-plugin-agents',
        })
        .run();
    await seeder();
    const prices = await listPrices(h.database.connection());
    expect(prices.prices.length).toBeGreaterThan(40);
    const codex = (model: string) => ({
      tool: 'codex',
      modelService: null,
      model,
    });
    expect(
      priceFor(prices, claude('claude-sonnet-4-5-20250929')),
    ).toMatchObject({
      inputPerM: 3,
      outputPerM: 15,
      cacheReadPerM: 0.3,
      cacheWritePerM: 3.75,
      currency: 'USD',
    });
    expect(priceFor(prices, claude('claude-opus-4-20250514'))?.inputPerM).toBe(
      15,
    );
    expect(priceFor(prices, claude('claude-opus-4-6'))?.inputPerM).toBe(5);
    expect(priceFor(prices, codex('gpt-5-codex'))?.outputPerM).toBe(10);
    expect(priceFor(prices, codex('gpt-5.4-mini'))?.inputPerM).toBe(0.75);
    expect(priceFor(prices, codex('o3-mini'))?.inputPerM).toBe(1.1);
    expect(
      priceFor(prices, claude('anthropic/claude-haiku-4-5'))?.inputPerM,
    ).toBe(1);
    // Claude Code is not priced at OpenAI's models.
    expect(priceFor(prices, claude('gpt-5-codex'))).toBeNull();

    for (const tool of ['codex', 'opencode', 'pi'] as const) {
      expect(
        priceFor(prices, {
          tool,
          modelService: null,
          model: 'openai/gpt-6.2-astra-2026-11-17',
        }),
      ).toMatchObject({
        inputPerM: 8,
        outputPerM: 40,
        cacheReadPerM: 0.4,
        cacheWritePerM: 10,
        currency: 'USD',
      });
      expect(
        priceFor(prices, { tool, modelService: null, model: 'gpt-6.2-sol' }),
      ).toMatchObject({
        inputPerM: 2,
        outputPerM: 10,
        cacheReadPerM: 0.1,
        cacheWritePerM: 2.5,
        currency: 'USD',
      });
    }
    expect(priceFor(prices, claude('gpt-6.2-astra'))).toBeNull();
  });

  it('adds GPT-6.2 prices on upgrade while preserving an existing price rule', async () => {
    h = await createHarness();
    const previousSeed = '202610020007_ag_default_model_prices';
    const nextSeed = '202611210010_ag_gpt_62_model_prices';
    const seeder = (taskFilter?: (task: { name: string }) => boolean) =>
      h.database.createSeeder({
        directory: path.resolve(import.meta.dirname, '../database/seeds'),
        packageName: '@nocobase/app-plugin-agents',
        onChecksumMismatch: 'error',
        taskFilter,
      });
    await seeder(({ name }) => name === previousSeed).run();

    const connection = h.database.connection();
    const repository = connection.repository('agModelPrices');
    const filter = { id: 'custom-astra' };
    const now = new Date();
    await repository.createOne({
      values: {
        ...filter,
        tool: 'codex',
        modelService: null,
        model: 'gpt-6.2-astra*',
        inputPerM: 3,
        outputPerM: 7,
        cacheReadPerM: 0.2,
        cacheWritePerM: 4,
        currency: 'USD',
        note: 'Custom price',
        createdAt: now,
        updatedAt: now,
      },
    });
    const saved = await repository.findOne({ filter });
    expect(saved).toMatchObject({ inputPerM: 3, note: 'Custom price' });
    const before = await listPrices(connection);
    const upgrade = seeder(({ name }) => name === nextSeed);
    await upgrade.run();
    const after = await listPrices(connection);
    expect(after.prices).toHaveLength(before.prices.length + 5);
    expect(after.prices).toEqual(expect.arrayContaining(before.prices));
    expect(await repository.findOne({ filter })).toEqual(saved);

    await upgrade.run();
    expect(await listPrices(connection)).toEqual(after);
  });

  it('records the usage a lost runner reported before it went silent', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxAttempts: 1 });
    await h.enqueue(agentId);
    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    const runId = payload.run.id as string;
    await post(runner, runId, 'start', {
      workDir: '/w',
      adapter: { kind: 'claude' },
      acceptsInput: false,
    });
    const usage = (inputTokens: number) => [
      { tool: 'claude', model: 'm', inputTokens, outputTokens: 7 },
    ];
    await post(runner, runId, 'events', {
      events: [
        {
          seq: 1,
          at: '2026-10-01T00:00:01Z',
          type: 'usage',
          meta: { usage: usage(100) },
        },
        {
          seq: 2,
          at: '2026-10-01T00:00:02Z',
          type: 'usage',
          meta: { usage: usage(250) },
        },
      ],
    });
    h.clock.advance(151_000);
    await h.sweep();
    const detail = await h.services.runs.detail(runId);
    expect(detail.status).toBe('failed');
    expect(detail.usage).toMatchObject([
      { tool: 'claude', model: 'm', inputTokens: 250, outputTokens: 7 },
    ]);
    const { query } = h.database.connection();
    const stored = await query
      .selectFrom('agRunUsage')
      .select('day')
      .where('runId', '=', runId)
      .executeTakeFirstOrThrow();
    expect(stored.day).toBe('2026-10-01');
    const ended = await query
      .selectFrom('agRuns')
      .select('durationMs')
      .where('id', '=', runId)
      .executeTakeFirstOrThrow();
    expect(Number(ended.durationMs)).toBe(151_000);
  });
});
