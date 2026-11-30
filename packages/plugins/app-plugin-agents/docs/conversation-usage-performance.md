# Measuring conversation usage

`GET /agents/conversations/:id/usage` returns a conversation's token totals, its estimated cost and the latest context window a run reported. The context comes from `agRunContexts`, a narrow snapshot of each `context` status written with the event and backfilled by migration `202611300001_ag_project_run_contexts`; the request does not read `agRunEvents`.

## Shared seed

`tests/performance/run-data-seed.ts` seeds the PostgreSQL scale tiers used by the run data benchmarks and returns a JSON manifest of its IDs, relationships and row counts. It refuses any dialect but PostgreSQL and any schema that already holds runs, and generates the same rows on every call.

| Tier    | Runs | `toolResult` events per run | Extra events on the first run | Conversations (runs each) |
| ------- | ---: | --------------------------: | ----------------------------: | ------------------------- |
| uniform | 3500 |                          80 |                             0 | 1 × 300, 160 × 20         |
| skewed  |  500 |                          80 |                       140,000 | 1 × 300, 10 × 20          |

The run and event volumes are those of the original cleanup benchmark, with the same run IDs (`bench-00001`...) and the same 1,536-character `toolResult` outputs. Each run also reports one `turnCompleted` and one `context` status right after its last `toolResult`, one usage record and one brief, and belongs, in ID order, to a conversation `bench-conv-NNNN` owned by the ordinary user `bench-alice`. On a schema with `ag_run_contexts`, the seed writes the snapshots the backfill would derive from the `context` statuses, so cleanup also exercises their cascade. Both tiers analyze every seeded table.

## Running the benchmarks

Both benchmarks need an isolated PostgreSQL database `nocobase_collection_builder` for the user `nocobase`, and run through the performance configuration:

```bash
cd packages/plugins/app-plugin-agents
NOCOBASE_TEST_DB_DIALECT=postgres POSTGRES_PORT=<port> BENCH_REPORT_DIR=<dir> BENCH_LABEL=current \
  pnpm exec vitest run --config tests/performance/vitest.config.ts tests/performance/conversation-usage.benchmark.ts
NOCOBASE_TEST_DB_DIALECT=postgres POSTGRES_PORT=<port> PM386_REPORT_DIR=<dir> \
  pnpm exec vitest run --config tests/performance/vitest.config.ts tests/performance/run-data-purge.benchmark.ts -t "production cleanup"
```

The usage benchmark seeds each tier into a fresh schema, prices `claude-*`, and sends the complete request through the routes as the conversation's owner, without settings permissions: routing, ownership, every query, pricing and JSON encoding. For the 300-run and the first 20-run conversation it warms once, then times `BENCH_SAMPLES` (default 50) sequential requests and counts statements through the database client's query event. It writes `conversation-usage-<label>.json` with the samples, the response, the statement that finds the latest context and its `EXPLAIN (ANALYZE, BUFFERS)` plan, and `seed-<tier>-<label>.json` with the manifest.

To measure the baseline, check out the plugin's `server/` and `database/` from the target branch, remove `202611300001_ag_project_run_contexts.ts`, run the benchmark with `BENCH_LABEL=baseline`, then restore both directories. Without the table the seed writes no snapshots; every other row is identical. The Redis scheduling check in the cleanup benchmark is a separate test that needs `REDIS_PORT`.

## Results

PostgreSQL 16.16 ran locally with `shared_buffers=128MB`; Node.js 24 connected over loopback on a 6-core machine with 17 GB of memory. Each case took 50 samples after one warm-up; OS caches were not flushed. The baseline was the target branch at `b81561d1440`. Both services returned identical responses for every case.

| Tier    |  `ag_run_events` | Runs | Baseline median / p95 | Current median / p95 | Statements | Context statement buffers |
| ------- | ---------------: | ---: | --------------------: | -------------------: | ---------: | ------------------------: |
| uniform | 287,000 / 590 MB |  300 |        38.2 / 52.0 ms |         6.2 / 8.7 ms |      7 → 6 |                  960 → 47 |
| uniform | 287,000 / 590 MB |   20 |          6.6 / 9.1 ms |         5.3 / 7.5 ms |      7 → 6 |                   64 → 40 |
| skewed  | 181,000 / 380 MB |  300 |        30.8 / 33.1 ms |         5.2 / 6.2 ms |      7 → 6 |                  960 → 19 |
| skewed  | 181,000 / 380 MB |   20 |          5.0 / 5.8 ms |         4.3 / 5.6 ms |      7 → 6 |                     8 → 8 |

The baseline issues one `agRunEvents` statement per request, an `OR` over every run ID of the conversation filtered on `type` and the `content` text; the current request issues none and reads `agRunContexts` once. The buffers column counts the 8 KB pages the context statement touched. With every page cached, a small conversation costs about the same either way; the baseline grows with the number of runs, which is where the production latency came from. Production served the same reads from a 2.15 GB table under cache pressure, so these warm local timings do not reproduce its 335 ms median; the page counts are the part that carries over.

Seeding took about 23 s for the uniform tier and 10 s for the skewed tier. With the snapshots seeded, the cleanup benchmark deleted 2,000 and 500 runs' data and their snapshots, leaving 1,500 and 0 snapshots, with no lock waits.

## Write cost

A batch of runner events that contains `context` statuses adds one multi-row `INSERT` into `agRunContexts` inside the event transaction, one row and its index entries per status. A snapshot row holds an event ID, a run ID, a sequence number, a timestamp and two doubles: the uniform tier's 3,500 snapshots take 760 KB including indexes.
