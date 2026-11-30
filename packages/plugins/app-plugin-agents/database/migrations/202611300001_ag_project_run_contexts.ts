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

// Freeze the legacy usage endpoint's conversion, including null snapshots.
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

const migration: MigrationDefinition = defineMigration({
  name: '202611300001_ag_project_run_contexts',
  async up({ builder, query }) {
    await builder.createCollection('agRunContexts', (collection) => {
      // Name the key: its default name is the foreign key index's name.
      collection
        .string('eventId', { length: 64 })
        .primary({ name: 'pk_ag_run_contexts' })
        .notNull();
      collection.string('runId', { length: 64 }).notNull();
      collection.integer('seq').notNull();
      collection.datetimeTz('createdAt').notNull();
      collection.double('contextUsed').nullable();
      collection.double('contextSize').nullable();
      collection.index(['runId', 'createdAt', 'seq']);
      collection
        .belongsTo('event', 'agRunEvents')
        .targetKey('id')
        .foreignKey('eventId')
        .constraints(true)
        .onDelete('cascade');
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
        .selectFrom('agRunEvents as event')
        .leftJoin('agRunContexts as snapshot', 'snapshot.eventId', 'event.id')
        .where('snapshot.eventId', 'is', null)
        .where('event.runId', 'in', ids)
        .where('event.type', '=', 'status')
        .select([
          'event.id',
          'event.runId',
          'event.seq',
          'event.createdAt',
          'event.content',
          'event.meta',
        ])
        .orderBy('event.runId')
        .orderBy('event.seq')
        .limit(PAGE_SIZE);
      let after: { runId: string; seq: number } | undefined;
      for (;;) {
        const cursor = after;
        const page = cursor
          ? statuses.where((eb) =>
              eb.or([
                eb('event.runId', '>', cursor.runId),
                eb.and([
                  eb('event.runId', '=', cursor.runId),
                  eb('event.seq', '>', cursor.seq),
                ]),
              ]),
            )
          : statuses;
        const rows = await page.execute<{
          id: string;
          runId: string;
          seq: number;
          createdAt: string | Date;
          content: string | null;
          meta: unknown;
        }>();
        const snapshots = rows
          .filter((event) => event.content === 'context')
          .map((event) => ({
            eventId: event.id,
            runId: event.runId,
            seq: event.seq,
            createdAt: event.createdAt,
            ...contextValues(event.meta),
          }));
        if (snapshots.length)
          await query.insertInto('agRunContexts').values(snapshots).execute();
        if (rows.length < PAGE_SIZE) break;
        after = rows.at(-1)!;
      }

      if (ids.length < PAGE_SIZE) break;
      lastRunId = ids.at(-1);
    }
  },
  async down({ builder }) {
    await builder.dropCollection('agRunContexts');
  },
});

export default migration;
