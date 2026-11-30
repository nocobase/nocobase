import { mkdir, writeFile } from 'node:fs/promises';
import { cpus, totalmem } from 'node:os';
import { join } from 'node:path';
import type { Knex } from 'knex';
import { expect, test } from 'vitest';
import { testDatabaseDialect } from '@nocobase/app-testing/server';

import { createHarness } from '../harness.js';
import { RUN_DATA_TIERS, seedRunData } from './run-data-seed.js';

const SAMPLES = Number(process.env.BENCH_SAMPLES ?? 50);
const LABEL = process.env.BENCH_LABEL ?? 'current';

const quantile = (sorted: readonly number[], q: number) =>
  sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)];
const round = (ms: number) => Math.round(ms * 100) / 100;

/**
 * Times the complete `GET /agents/conversations/:id/usage` (routing, the owner's authorization, every query, cost
 * pricing and JSON encoding) for the seeded conversations' ordinary owner. Run it once on the baseline service and
 * once on the change, on the same seed: with NOCOBASE_TEST_DB_DIALECT=postgres, POSTGRES_PORT, BENCH_REPORT_DIR and
 * BENCH_LABEL; BENCH_SAMPLES (default 50) sets the timed requests per conversation after one warm-up.
 */
test('measures the complete conversation usage request on PostgreSQL', async () => {
  expect(testDatabaseDialect()).toBe('postgres');
  const dir = process.env.BENCH_REPORT_DIR;
  if (!dir) throw new Error('Set BENCH_REPORT_DIR.');
  await mkdir(dir, { recursive: true });
  const report: Record<string, unknown> = {
    label: LABEL,
    samples: SAMPLES,
    node: process.version,
    cpu: cpus()[0]?.model,
    logicalCpus: cpus().length,
    memoryBytes: totalmem(),
    cache:
      'Warm: one request per conversation before timing; OS caches were not flushed.',
    tiers: [],
  };
  for (const tier of RUN_DATA_TIERS) {
    const h = await createHarness();
    try {
      const seedStart = performance.now();
      const manifest = await seedRunData(h, tier);
      const seedMs = performance.now() - seedStart;
      await writeFile(
        join(dir, `seed-${tier.name}-${LABEL}.json`),
        JSON.stringify(manifest, null, 2),
      );
      await h.services.prices.replace({
        prices: [
          {
            tool: 'claude',
            model: 'claude-*',
            inputPerM: 4,
            outputPerM: 20,
            cacheReadPerM: 0.2,
            cacheWritePerM: 5,
          },
        ],
        subscriptions: [],
      });
      const knex = await h.database.connection().client<Knex>();
      report.postgres ??= (await knex.raw('select version()')).rows[0].version;
      const q = `"${manifest.schema}"`;
      const sizes = (
        await knex.raw(`select pg_total_relation_size('${q}.ag_run_events') as events_bytes,
          coalesce(pg_total_relation_size(to_regclass('${q}.ag_run_contexts')), 0) as snapshots_bytes`)
      ).rows[0];
      // The largest conversation, and the first one of the ordinary size.
      const targets = [manifest.conversations[0], manifest.conversations[1]];
      const cases: unknown[] = [];
      for (const conversation of targets) {
        const route = `/agents/conversations/${conversation.id}/usage`;
        const queries: { sql: string; bindings: readonly unknown[] }[] = [];
        const capture = (query: {
          sql: string;
          bindings?: readonly unknown[];
        }) => queries.push({ sql: query.sql, bindings: query.bindings ?? [] });
        const get = () =>
          h.request('GET', route, { user: manifest.ownerUserId });
        const warm = await get();
        expect(warm.status).toBe(200);
        const times: number[] = [];
        const statements: number[] = [];
        for (let i = 0; i < SAMPLES; i++) {
          queries.length = 0;
          knex.on('query', capture);
          const start = performance.now();
          const response = await get().finally(() =>
            knex.off('query', capture),
          );
          times.push(performance.now() - start);
          statements.push(queries.length);
          expect(response.status).toBe(200);
          expect(response.body).toEqual(warm.body);
        }
        expect(warm.body.data.runs).toBe(conversation.runs);
        expect(warm.body.data.context).toEqual(conversation.latestContext);
        // Plan of the statement that finds the latest context, as issued.
        const latest = queries.find(({ sql }) =>
          /ag_run_contexts|ag_run_events/i.test(sql),
        );
        const plan = latest
          ? (
              await knex.raw(
                `explain (analyze, buffers, format json) ${latest.sql.replace(/\$\d+/g, '?')}`,
                latest.bindings as Knex.RawBinding[],
              )
            ).rows[0]['QUERY PLAN'][0]
          : null;
        const sorted = [...times].sort((a, b) => a - b);
        cases.push({
          conversationId: conversation.id,
          runs: conversation.runs,
          medianMs: round(quantile(sorted, 0.5)),
          p95Ms: round(quantile(sorted, 0.95)),
          minMs: round(sorted[0]),
          maxMs: round(sorted.at(-1)!),
          statements: [...new Set(statements)],
          eventStatements: queries.filter(({ sql }) =>
            /ag_run_events/i.test(sql),
          ).length,
          snapshotStatements: queries.filter(({ sql }) =>
            /ag_run_contexts/i.test(sql),
          ).length,
          body: warm.body.data,
          latestContextSql: latest?.sql ?? null,
          latestContextPlan: plan
            ? {
                executionMs: plan['Execution Time'],
                sharedHit: plan.Plan['Shared Hit Blocks'],
                sharedRead: plan.Plan['Shared Read Blocks'],
                plan: plan.Plan,
              }
            : null,
          timesMs: times.map(round),
        });
      }
      (report.tiers as unknown[]).push({
        tier: tier.name,
        seedMs: Math.round(seedMs),
        counts: manifest.counts,
        sizes,
        cases,
      });
      await writeFile(
        join(dir, `conversation-usage-${LABEL}.json`),
        JSON.stringify(report, null, 2),
      );
    } finally {
      await h.close();
    }
  }
});
