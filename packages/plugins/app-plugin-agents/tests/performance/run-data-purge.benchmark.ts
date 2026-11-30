import { writeFile } from 'node:fs/promises';
import { cpus, totalmem } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { Client } from 'pg';
import type { Knex } from 'knex';
import { expect, test } from 'vitest';
import { testDatabaseDialect } from '@nocobase/app-testing/server';
import { createJobExecutorService } from '@nocobase/jobs';

import { createHarness } from '../harness.js';
import { createRunDataPurge } from '../../server/core/runs/run-data-purge.js';
import { createTxRunner, type TxRunner } from '../../server/kernel/tx.js';
import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { RUN_DATA_TIERS, seedRunData } from './run-data-seed.js';

/** Run with NOCOBASE_TEST_DB_DIALECT=postgres, POSTGRES_PORT and PM386_REPORT_DIR. */
test('measures the production cleanup on synthetic PostgreSQL data', async () => {
  expect(testDatabaseDialect()).toBe('postgres');
  const report: Record<string, unknown> = {
    cpu: cpus()[0]?.model,
    logicalCpus: cpus().length,
    memoryBytes: totalmem(),
    cache: 'Warm after synthetic data insertion; OS caches were not flushed.',
    scenarios: [],
  };
  for (const tier of RUN_DATA_TIERS) {
    const scenario = {
      name: tier.name,
      runs: tier.runs,
      perRun: tier.perRun,
      oversized: tier.oversized,
    };
    const h = await createHarness();
    const monitor = new Client({
      host: process.env.POSTGRES_HOST ?? '127.0.0.1',
      port: Number(process.env.POSTGRES_PORT),
      user: 'nocobase',
      password: 'nocobase',
      database: 'nocobase_collection_builder',
      application_name: 'pm386-lock-monitor',
    });
    try {
      await monitor.connect();
      const conn = h.database.connection();
      const knex = await conn.client<Knex>();
      const schema = String(
        (await knex.raw('select current_schema() as name')).rows[0].name,
      );
      const q = `"${schema}"`;
      report.postgres = (await knex.raw('select version()')).rows[0].version;
      const manifest = await seedRunData(h, tier);
      expect(manifest.counts.snapshots).toBe(tier.runs);
      await writeFile(
        `${process.env.PM386_REPORT_DIR}/seed-${tier.name}.json`,
        JSON.stringify(manifest, null, 2),
      );
      const size = (
        await knex.raw(`select pg_total_relation_size('${q}.ag_run_events') as events_bytes,
        pg_total_relation_size('${q}.ag_run_briefs') as briefs_bytes,
        pg_total_relation_size('${q}.ag_run_contexts') as snapshots_bytes`)
      ).rows[0];
      const plan = (
        await knex.raw(`explain (analyze,buffers,format json) select id,finished_at from ${q}.ag_runs r
        where status in ('completed','failed','cancelled') and finished_at < now() - interval '14 days'
        and (exists(select 1 from ${q}.ag_run_events e where e.run_id=r.id) or exists(select 1 from ${q}.ag_run_briefs b where b.run_id=r.id))
        order by finished_at,id limit 200`)
      ).rows;
      const stats = async () => ({
        database: (
          await monitor.query(
            'select blks_read,blks_hit,temp_bytes,blk_read_time,blk_write_time from pg_stat_database where datname=current_database()',
          )
        ).rows[0],
        wal: (
          await monitor.query(
            'select wal_records,wal_fpi,wal_bytes from pg_stat_wal',
          )
        ).rows[0],
        io: (
          await monitor.query(
            "select backend_type,object,context,reads,writes,writebacks,extends,op_bytes,hits,evictions from pg_stat_io where backend_type='client backend'",
          )
        ).rows,
      });
      const before = await stats();
      let sampling = true;
      let samples = 0;
      const lockWaits: unknown[] = [];
      const sampler = (async () => {
        while (sampling) {
          // This benchmark owns a dedicated PostgreSQL container. The query adapter uses search_path, so
          // production DELETE statements need not contain the schema name.
          const result = await monitor.query(
            "select pid,wait_event,query from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and pid<>pg_backend_pid() and (query like '%ag_run_events%' or query like '%ag_run_briefs%' or query like '%ag_runs%')",
          );
          samples++;
          lockWaits.push(...result.rows);
          await sleep(2);
        }
      })();
      const batches: unknown[] = [];
      const base = createTxRunner(h.database, h.services.events);
      const tx: TxRunner = {
        read: base.read,
        run: async (fn) => {
          const start = performance.now();
          let deletes = 0;
          let ids = 0;
          const onQuery = (query: {
            sql: string;
            bindings?: readonly unknown[];
          }) => {
            if (/^delete /u.test(query.sql)) {
              deletes++;
              ids = query.bindings?.length ?? 0;
            }
          };
          knex.on('query', onQuery);
          try {
            return await base.run(async (unit) => {
              const client = await unit.conn.client<Knex>();
              await client.raw("set local lock_timeout = '100ms'");
              return fn(unit);
            });
          } finally {
            knex.off('query', onQuery);
            batches.push({
              runs: ids,
              deletes,
              transactionMs: performance.now() - start,
            });
          }
        },
      };
      const start = performance.now();
      let count: number;
      try {
        count = await createRunDataPurge({ tx, retentionDays: () => 14 })();
      } finally {
        sampling = false;
        await sampler;
      }
      const roundMs = performance.now() - start;
      await knex.raw('select pg_stat_force_next_flush()');
      await sleep(1000);
      const after = await stats();
      const remaining = await conn.query
        .selectFrom('agRunBriefs')
        .select('id')
        .execute();
      expect(count).toBe(Math.min(2000, scenario.runs));
      expect(remaining).toHaveLength(scenario.runs - count);
      expect(lockWaits).toHaveLength(0);
      // Deleting the events cascades to their context snapshots.
      const snapshots = Number(
        (await knex.raw(`select count(*)::int as n from ${q}.ag_run_contexts`))
          .rows[0].n,
      );
      expect(snapshots).toBe(scenario.runs - count);
      (report.scenarios as unknown[]).push({
        ...scenario,
        events: manifest.counts.events,
        snapshots: { seeded: manifest.counts.snapshots, remaining: snapshots },
        size,
        batches,
        count,
        roundMs,
        samples,
        lockWaits,
        lockTimeoutFailures: 0,
        before,
        after,
        plan,
      });
      await writeFile(
        `${process.env.PM386_REPORT_DIR}/postgres-retention.json`,
        JSON.stringify(report, null, 2),
      );
    } finally {
      await monitor.end();
      await h.close();
    }
  }
});

/** Run with REDIS_PORT and PM386_REPORT_DIR. */
test('fires the cleanup schedule once per interval across instances sharing Redis', async () => {
  const services = [0, 1].map(() =>
    createJobExecutorService(
      {
        default: 'redis',
        backends: {
          redis: {
            adapter: 'redis',
            connection: {
              host: '127.0.0.1',
              port: Number(process.env.REDIS_PORT),
            },
            namespace: `pm386-${process.pid}`,
          },
        },
      },
      { appName: 'pm386', storagePath: process.env.PM386_REPORT_DIR! },
    ),
  );
  const firings: { instance: number; jobId: string }[] = [];
  try {
    for (const [index, service] of services.entries()) {
      const executor = service.getScheduleExecutor(ACCESS_NAMESPACE);
      await executor.addJob({
        name: 'RunDataPurge',
        options: { every: 300 },
        payload: {},
        execute: async ({ jobId }) => {
          firings.push({ instance: index, jobId });
        },
      });
      await executor.setup();
    }
    const deadline = Date.now() + 10_000;
    while (firings.length < 8 && Date.now() < deadline) await sleep(50);
    expect(firings.length).toBeGreaterThanOrEqual(8);
  } finally {
    await Promise.all(services.map((s) => s.shutdown()));
  }
  expect(new Set(firings.map((f) => f.jobId)).size).toBe(firings.length);
  await writeFile(
    `${process.env.PM386_REPORT_DIR}/redis-firings.json`,
    JSON.stringify(firings, null, 2),
  );
});
