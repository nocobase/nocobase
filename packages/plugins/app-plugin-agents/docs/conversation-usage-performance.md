# Measuring conversation usage

`GET /agents/conversations/:id/usage` returns a conversation's token totals, its estimated cost and the latest context window a run reported. The context comes from four nullable `agRuns` columns, `contextUsed`, `contextSize`, `contextUpdatedAt` and `contextSeq`, which hold each conversation run's latest `context` status. Runner event reports keep them current, and migration `202611300002_ag_run_context_snapshot` backfills them; the request does not read `agRunEvents`.

## Which window is the latest

The request picks the conversation's run with the latest `contextUpdatedAt`, then the larger `contextSeq`, the order in which the endpoint used to sort the `context` events themselves. `contextUpdatedAt` is the time the server received the status, not the tool's own timestamp. A report replaces a run's window when it arrived later, or at the same time with a larger sequence; a repeated sequence is a duplicate event and changes nothing. The run's `UPDATE` makes that comparison in its `WHERE` clause against the row as the database holds it, so when two batches of one run overlap, a batch that arrived earlier but commits last cannot replace the window the later batch wrote. A malformed window, such as a size of 0, still replaces the previous one and reads as no context, as before. Deleting events does not restore an earlier window: the run keeps the last one it received, including after the run data cleanup removes its events.

## Shared seed

`tests/performance/run-data-seed.ts` seeds the PostgreSQL scale tiers used by the run data benchmarks and returns a JSON manifest of its IDs, relationships and row counts. It refuses any dialect but PostgreSQL and any schema that already holds runs.

| Tier    | Runs | `toolResult` events per run | Extra events on the first run | Conversations (runs each) |
| ------- | ---: | --------------------------: | ----------------------------: | ------------------------- |
| uniform | 3500 |                          80 |                             0 | 1 × 300, 160 × 20         |
| skewed  |  500 |                          80 |                       140,000 | 1 × 300, 10 × 20          |

The run and event volumes are those of the original cleanup benchmark, with the same run IDs (`bench-00001`...) and the same 1,536-character `toolResult` outputs. Each run also reports one `turnCompleted` and one `context` status right after its last `toolResult`, one usage record and one brief, and belongs, in ID order, to a conversation `bench-conv-NNNN` owned by the ordinary user `bench-alice`. On a schema with the context columns, the seed writes the values the backfill would derive from each run's `context` status. Both tiers analyze every seeded table.

Run, conversation and event IDs, row counts, values, and every timestamp the usage request reads are the same on every call, derived from a fixed finish time. Three things are not: the agent ID is random, and the skewed tier's 140,000 extra events and every brief are stamped with the database's current time. None of them reaches the usage response, but a comparison of two seeds should not expect identical brief or extra-event rows.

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

To measure the baseline, check out the plugin's `server/` and `database/` from the target branch, move `202611300002_ag_run_context_snapshot.ts` out of `database/migrations`, run the benchmark with `BENCH_LABEL=baseline`, then restore both directories and the file. Without the columns the seed writes no context values; the two runs then share the same tiers, the same stable IDs and relationships, and the same rows the usage request reads. The Redis scheduling check in the cleanup benchmark is a separate test that needs `REDIS_PORT`.

## Results

PostgreSQL 16.15 ran locally in its own cluster with `shared_buffers=128MB`; Node.js 24 connected over loopback on a 6-core machine with 17 GB of memory, and the benchmark process peaked at 350 MB. Each case took 50 samples after one warm-up; OS caches were not flushed. The baseline was the target branch at `3969b7e666f`. Both services returned identical responses for every case.

| Tier    |  `ag_run_events` | Runs | Baseline median / p95 | Current median / p95 | Statements | Context statement buffers |
| ------- | ---------------: | ---: | --------------------: | -------------------: | ---------: | ------------------------: |
| uniform | 287,000 / 590 MB |  300 |        26.2 / 27.8 ms |         4.9 / 5.9 ms |      7 → 6 |                  960 → 19 |
| uniform | 287,000 / 590 MB |   20 |          5.4 / 6.8 ms |         4.5 / 9.4 ms |      7 → 6 |                    64 → 6 |
| skewed  | 181,000 / 380 MB |  300 |        25.1 / 27.4 ms |         4.4 / 5.2 ms |      7 → 6 |                  960 → 27 |
| skewed  | 181,000 / 380 MB |   20 |         4.7 / 17.7 ms |         4.0 / 4.6 ms |      7 → 6 |                    64 → 4 |

The baseline issues one `agRunEvents` statement per request, an `OR` over every run ID of the conversation filtered on `type` and the `content` text; the current request issues none and reads `agRuns` once. The buffers column counts the 8 KB pages the context statement touched. With every page cached, a small conversation costs about the same either way, and its p95 is noise from a few slow samples on either side; the baseline grows with the number of runs, which is where the production latency came from. Production served the same reads from a 2.15 GB table under cache pressure, so these warm local timings do not reproduce its 335 ms median; the page counts are the part that carries over.

The context statement's plan is a bitmap scan of the existing `(subjectKind, subjectId)` index on `agRuns`, then a top-N heapsort of the conversation's runs: 0.11 ms for the 300-run conversation. Its index scan also visits the row versions the seed's own update left behind, which vacuum removes. A conversation holds at most a few hundred runs, so an index that includes `contextUpdatedAt` would only replace that sort; the change adds none.

Seeding took about 21 s for the uniform tier and 9 s for the skewed tier.

## Write cost

Runner event reports already end with one `UPDATE` of their run that sets `lastActivityAt`. A batch without a `context` status of a conversation run sends exactly that statement, as before. A batch with one sends it with the four context columns added to its `SET` and the comparison with the stored window added to its `WHERE`, still one statement, on the run row it already locks. Only when that comparison fails, because the stored window is newer, does the report send the original `UPDATE` again without the context columns, so that `lastActivityAt` is still written: two statements, which happens only when an older window arrives after a newer one, for example when two batches overlap. No row or index entry is added. The columns add at most 32 bytes to a run row.
