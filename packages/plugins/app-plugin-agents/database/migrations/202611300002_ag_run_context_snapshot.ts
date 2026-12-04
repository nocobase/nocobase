import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const PAGE_SIZE = 100;

function jsonObject(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') {
    try {
      return jsonObject(JSON.parse(value) as unknown);
    } catch {
      return {};
    }
  }
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

// Freeze the legacy usage endpoint's conversion: a malformed latest report reads as no context.
function contextValues(meta: unknown) {
  const context = jsonObject(jsonObject(meta).context);
  try {
    const used = Number(context.used);
    const size = Number(context.size);
    if (Number.isFinite(used) && Number.isFinite(size) && size > 0)
      return { contextUsed: used, contextSize: size };
  } catch {
    // An arbitrary JSON object need not be coercible to a number.
  }
  return { contextUsed: null, contextSize: null };
}

type Snapshot = {
  readonly at: number;
  readonly seq: number;
  readonly createdAt: string | Date;
  readonly meta: unknown;
};

const migration: MigrationDefinition = defineMigration({
  name: '202611300002_ag_run_context_snapshot',
  // Allow SQLite's schema builder to preserve child rows when `down` drops a
  // column from the run table. It cannot disable foreign keys inside a transaction.
  transaction: false,
  async up({ builder, query }) {
    // DDL may already have finished before an interrupted backfill; the backfill
    // writes the same values again.
    if (
      !(await builder.getCollection('agRuns'))?.fields?.some(
        (field) => field.name === 'contextSeq',
      )
    )
      await builder.alterCollection('agRuns', (collection) => {
        collection.double('contextUsed').nullable();
        collection.double('contextSize').nullable();
        collection.datetimeTz('contextUpdatedAt').nullable();
        collection.integer('contextSeq').nullable();
      });

    const runs = query
      .selectFrom('agRuns')
      .select('id')
      .where('subjectKind', '=', 'conversation')
      .orderBy('id')
      .limit(PAGE_SIZE);
    let lastRunId: string | undefined;
    for (;;) {
      const ids = await (
        lastRunId ? runs.where('id', '>', lastRunId) : runs
      ).pluck<string>('id');
      if (!ids.length) break;

      // Page through status rows using (runId, type, seq). Match the status
      // text in JS so this backfill also works when content is a CLOB.
      const statuses = query
        .selectFrom('agRunEvents')
        .where('runId', 'in', ids)
        .where('type', '=', 'status')
        .select(['runId', 'seq', 'createdAt', 'content', 'meta'])
        .orderBy('runId')
        .orderBy('seq')
        .limit(PAGE_SIZE);
      const latest = new Map<string, Snapshot>();
      let after: { runId: string; seq: number } | undefined;
      for (;;) {
        const cursor = after;
        const page = cursor
          ? statuses.where((eb) =>
              eb.or([
                eb('runId', '>', cursor.runId),
                eb.and([
                  eb('runId', '=', cursor.runId),
                  eb('seq', '>', cursor.seq),
                ]),
              ]),
            )
          : statuses;
        const rows = await page.execute<{
          runId: string;
          seq: number;
          createdAt: string | Date;
          content: string | null;
          meta: unknown;
        }>();
        for (const event of rows) {
          if (event.content !== 'context') continue;
          // The usage endpoint read the latest by receipt time, then sequence.
          const at = new Date(event.createdAt).getTime();
          const seq = Number(event.seq);
          const current = latest.get(event.runId);
          if (
            !current ||
            at > current.at ||
            (at === current.at && seq > current.seq)
          )
            latest.set(event.runId, {
              at,
              seq,
              createdAt: event.createdAt,
              meta: event.meta,
            });
        }
        if (rows.length < PAGE_SIZE) break;
        after = rows.at(-1)!;
      }
      for (const [runId, snapshot] of latest)
        await query
          .updateTable('agRuns')
          .set({
            ...contextValues(snapshot.meta),
            contextUpdatedAt: snapshot.createdAt,
            contextSeq: snapshot.seq,
          })
          .where('id', '=', runId)
          .execute();

      if (ids.length < PAGE_SIZE) break;
      lastRunId = ids.at(-1);
    }
  },
  async down({ builder }) {
    await builder.alterCollection('agRuns', (collection) => {
      collection.dropField('contextUsed');
      collection.dropField('contextSize');
      collection.dropField('contextUpdatedAt');
      collection.dropField('contextSeq');
    });
  },
});

export default migration;
