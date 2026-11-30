import type { Knex } from 'knex';
import { testDatabaseDialect } from '@nocobase/app-testing/server';

import type { Harness } from '../harness.js';

/**
 * The PostgreSQL scale tiers shared by the run data benchmarks. `runs`, `perRun` and `oversized` keep the cleanup
 * benchmark's original volumes; `conversations` assigns every run, in id order, to a conversation of that many runs.
 */
export interface RunDataTier {
  readonly name: string;
  readonly runs: number;
  /** Large `toolResult` events per run, seq 1..perRun. */
  readonly perRun: number;
  /** Extra `toolResult` events on the first run only. */
  readonly oversized: number;
  readonly conversations: readonly number[];
}

export const RUN_DATA_TIERS: readonly RunDataTier[] = [
  {
    name: 'uniform',
    runs: 3500,
    perRun: 80,
    oversized: 0,
    conversations: [300, ...Array<number>(160).fill(20)],
  },
  {
    name: 'skewed',
    runs: 500,
    perRun: 80,
    oversized: 140000,
    conversations: [300, ...Array<number>(10).fill(20)],
  },
];

export const SEED_OWNER = 'bench-alice';
export const SEED_FINISHED_AT = '2026-09-01T00:00:00Z';
/** Context window size every seeded `context` status reports. */
export const SEED_CONTEXT_SIZE = 200_000;

export interface SeededConversation {
  readonly id: string;
  readonly runs: number;
  readonly firstRunId: string;
  readonly lastRunId: string;
  /** The context the conversation's last run reported last, which the usage endpoint returns. */
  readonly latestContext: { used: number; size: number };
}

/** The JSON manifest of a seeded tier: ids, relationships and row counts. */
export interface RunDataManifest {
  readonly tier: RunDataTier;
  readonly schema: string;
  readonly ownerUserId: string;
  readonly agentId: string;
  /** The run created through the service; every other run copies it as `bench-NNNNN`. */
  readonly templateRunId: string;
  readonly benchRunIds: { readonly first: string; readonly last: string };
  readonly oversizedRunId: string | null;
  readonly conversations: readonly SeededConversation[];
  /** Each run reports `turnCompleted` then `context` right after its `toolResult` events. */
  readonly statusSeqs: {
    readonly turnCompleted: string;
    readonly context: string;
  };
  readonly counts: {
    readonly runs: number;
    readonly conversations: number;
    readonly events: number;
    readonly contextEvents: number;
    readonly snapshots: number;
    readonly usage: number;
    readonly briefs: number;
  };
  /** False on a schema without the `ag_runs` context columns (a baseline before them). */
  readonly snapshotsSeeded: boolean;
}

const benchId = (index: number) => `bench-${String(index).padStart(5, '0')}`;
const conversationId = (index: number) =>
  `bench-conv-${String(index).padStart(4, '0')}`;
/** The context `used` a run reports; `index` 0 is the template run. */
const contextUsed = (index: number) => 10_000 + (index % 1000) * 100;

/**
 * Seeds a tier into a fresh harness on PostgreSQL: one agent and owner, conversations owned by
 * an ordinary user, completed runs finished at {@link SEED_FINISHED_AT}, large `toolResult` events, one
 * `turnCompleted` and one `context` status per run, one usage record per run, one brief per run, and the run context
 * columns the `202611300002_ag_run_context_snapshot` backfill would write. Run, conversation and event IDs, counts,
 * values and the timestamps conversation usage reads are the same on every call; the agent ID is random, and the
 * skewed tier's extra events and every brief take the database's current time. Refuses anything but an empty agents
 * schema of the test database.
 */
export async function seedRunData(
  h: Harness,
  tier: RunDataTier,
): Promise<RunDataManifest> {
  if (testDatabaseDialect() !== 'postgres')
    throw new Error('The run data seed needs PostgreSQL.');
  const total = tier.conversations.reduce((sum, runs) => sum + runs, 0);
  if (total !== tier.runs)
    throw new Error(`Tier ${tier.name} assigns ${total} of ${tier.runs} runs.`);
  const conn = h.database.connection();
  const knex = await conn.client<Knex>();
  const schema = String(
    (await knex.raw('select current_schema() as name')).rows[0].name,
  );
  const q = `"${schema}"`;
  const existing = Number(
    (await knex.raw(`select count(*)::int as n from ${q}.ag_runs`)).rows[0].n,
  );
  if (existing !== 0)
    throw new Error(`Schema ${schema} already holds ${existing} runs.`);

  const agentId = await h.createAgent({ name: 'Bench' });
  const conversationTemplateId = (
    await h.services.conversations.create(SEED_OWNER, { agentId })
  ).id;
  const conversationTemplate = await conn.query
    .selectFrom('agConversations')
    .selectAll()
    .where('id', '=', conversationTemplateId)
    .executeTakeFirstOrThrow();
  const templateRunId = await h.enqueue(agentId);
  const runTemplate = await conn.query
    .selectFrom('agRuns')
    .selectAll()
    .where('id', '=', templateRunId)
    .executeTakeFirstOrThrow();

  // Runs in id order: the template run (index 0), then bench-00001...
  const runIds = [
    templateRunId,
    ...Array.from({ length: tier.runs - 1 }, (_, i) => benchId(i + 1)),
  ];
  const conversations: SeededConversation[] = [];
  const subjectOf = new Map<string, string>();
  let next = 0;
  for (const [index, runs] of tier.conversations.entries()) {
    const id = conversationId(index);
    const ids = runIds.slice(next, next + runs);
    for (const runId of ids) subjectOf.set(runId, id);
    conversations.push({
      id,
      runs,
      firstRunId: ids[0],
      lastRunId: ids.at(-1)!,
      latestContext: {
        used: contextUsed(next + runs - 1),
        size: SEED_CONTEXT_SIZE,
      },
    });
    next += runs;
  }
  await conn.query
    .deleteFrom('agConversations')
    .where('id', '=', conversationTemplateId)
    .execute();
  for (let start = 0; start < conversations.length; start += 100)
    await conn.query
      .insertInto('agConversations')
      .values(
        conversations
          .slice(start, start + 100)
          .map(({ id }) => ({ ...conversationTemplate, id })),
      )
      .execute();
  await conn.query
    .updateTable('agRuns')
    .set({
      status: 'completed',
      finishedAt: SEED_FINISHED_AT,
      subjectKind: 'conversation',
      subjectId: subjectOf.get(templateRunId)!,
    })
    .where('id', '=', templateRunId)
    .execute();
  for (let start = 1; start < tier.runs; start += 100)
    await conn.query
      .insertInto('agRuns')
      .values(
        runIds.slice(start, start + 100).map((id) => ({
          ...runTemplate,
          id,
          status: 'completed',
          finishedAt: SEED_FINISHED_AT,
          subjectKind: 'conversation',
          subjectId: subjectOf.get(id)!,
        })),
      )
      .execute();

  // Index of a run in id order, for deterministic times and values.
  const n = `(case when r.id like 'bench-%' then substr(r.id, 7)::int else 0 end)`;
  const at = `(timestamptz '${SEED_FINISHED_AT}' - interval '30 days' + ${n} * interval '1 minute')`;
  await knex.raw(`insert into ${q}.ag_run_events (id,run_id,seq,at,type,output,created_at)
    select r.id || '-' || s, r.id, s, ${at}, 'toolResult',
      (select string_agg(md5(r.id || '-' || s || '-' || k),'') from generate_series(1,48) k), ${at}
    from ${q}.ag_runs r cross join generate_series(1,${tier.perRun}) s`);
  const oversizedRunId = tier.oversized ? templateRunId : null;
  if (tier.oversized)
    await knex.raw(`insert into ${q}.ag_run_events (id,run_id,seq,at,type,output,created_at)
      select '${templateRunId}-' || s, '${templateRunId}', s, now(), 'toolResult',
        (select string_agg(md5('skew-' || s || '-' || k),'') from generate_series(1,48) k), now()
      from generate_series(${tier.perRun + 1},${tier.perRun + tier.oversized}) s`);
  // Status events follow each run's last toolResult.
  const last = `(${tier.perRun} + case when r.id = '${templateRunId}' then ${tier.oversized} else 0 end)`;
  await knex.raw(`insert into ${q}.ag_run_events (id,run_id,seq,at,type,content,meta,created_at)
    select r.id || '-' || (${last} + 1), r.id, ${last} + 1, ${at}, 'status', 'turnCompleted',
      json_build_object('durationMs', 4200, 'costUsd', 0.01), ${at}
    from ${q}.ag_runs r`);
  await knex.raw(`insert into ${q}.ag_run_events (id,run_id,seq,at,type,content,meta,created_at)
    select r.id || '-' || (${last} + 2), r.id, ${last} + 2, ${at}, 'status', 'context',
      json_build_object('context', json_build_object('used', 10000 + (${n} % 1000) * 100, 'size', ${SEED_CONTEXT_SIZE})),
      ${at}
    from ${q}.ag_runs r`);
  await knex.raw(`insert into ${q}.ag_run_usage (id,run_id,tool,model,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,reasoning_tokens,day,created_at)
    select 'usage-' || r.id, r.id, 'claude', 'claude-x', 100 + ${n} % 7, 20, 1000, 200, 0,
      to_char(${at} at time zone 'UTC', 'YYYY-MM-DD'), ${at}
    from ${q}.ag_runs r`);
  await knex.raw(`insert into ${q}.ag_run_briefs (id,run_id,attempt,system,task,context,agent,turn,prompt,created_at)
    select 'brief-' || r.id,r.id,1,'','','','','',
      (select string_agg(md5(r.id || '-' || k),'') from generate_series(1,1875) k),now() from ${q}.ag_runs r`);
  const snapshotsSeeded = Boolean(
    (
      await knex.raw(
        `select 1 as t from information_schema.columns where table_schema = ? and table_name = 'ag_runs' and column_name = 'context_updated_at'`,
        [schema],
      )
    ).rows.length,
  );
  // What the backfill derives from each run's single context status.
  if (snapshotsSeeded)
    await knex.raw(`update ${q}.ag_runs r set context_used = (e.meta->'context'->>'used')::float8,
        context_size = (e.meta->'context'->>'size')::float8, context_updated_at = e.created_at, context_seq = e.seq
      from ${q}.ag_run_events e where e.run_id = r.id and e.type = 'status' and e.content = 'context'`);
  for (const table of [
    'ag_conversations',
    'ag_runs',
    'ag_run_events',
    'ag_run_usage',
    'ag_run_briefs',
  ])
    await knex.raw(`analyze ${q}.${table}`);
  const count = async (sql: string) =>
    Number((await knex.raw(`select count(*)::int as n from ${sql}`)).rows[0].n);
  return {
    tier,
    schema,
    ownerUserId: SEED_OWNER,
    agentId,
    templateRunId,
    benchRunIds: { first: benchId(1), last: benchId(tier.runs - 1) },
    oversizedRunId,
    conversations,
    statusSeqs: {
      turnCompleted: 'perRun + oversized (first run only) + 1',
      context: 'perRun + oversized (first run only) + 2',
    },
    counts: {
      runs: await count(`${q}.ag_runs`),
      conversations: await count(`${q}.ag_conversations`),
      events: await count(`${q}.ag_run_events`),
      contextEvents: await count(
        `${q}.ag_run_events where type = 'status' and content = 'context'`,
      ),
      snapshots: snapshotsSeeded
        ? await count(`${q}.ag_runs where context_updated_at is not null`)
        : 0,
      usage: await count(`${q}.ag_run_usage`),
      briefs: await count(`${q}.ag_run_briefs`),
    },
    snapshotsSeeded,
  };
}
