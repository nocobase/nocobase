import { expect, it } from 'vitest';
import { describeIntegrationDatabases } from '../helpers.js';

const values = {
  day: '2026-09-06',
  clock: '09:30:00.120',
  local: '2026-09-06T09:30:00.120',
  instant: '2026-09-06T01:30:00.120Z',
} as const;

describeIntegrationDatabases('Temporal query values', (context) => {
  async function createCollection(name: string): Promise<void> {
    await context.builder.createCollection(name, (collection) => {
      collection.string('id').primary();
      collection.date('day').nullable();
      collection.time('clock').nullable();
      collection.datetime('local').nullable();
      collection.datetimeTz('instant').nullable();
    });
  }

  it('round-trips and matches timestamp-shaped text with and without milliseconds', async () => {
    await context.builder.createCollection('timestampLabels', (collection) => {
      collection.string('id').primary();
      collection.string('label');
      collection.text('body');
    });
    const rows = ['2026-08-13 10:00:00', '2026-08-13 10:00:00.123'].map(
      (label, i) => ({ id: String(i), label, body: label }),
    );
    const query = context.database.query();
    for (const row of rows)
      await query.insertInto('timestampLabels').values(row).execute();
    await expect(
      query
        .selectFrom('timestampLabels')
        .selectAll()
        .orderBy('id', 'asc')
        .execute(),
    ).resolves.toEqual(rows);
    const repository = context.database.repository('timestampLabels');
    for (const row of rows) {
      for (const field of ['label', 'body'] as const) {
        await expect(
          repository.findOne({
            filter: { [field]: row[field] },
            select: (select) => select.fields('id', 'label', 'body'),
          }),
        ).resolves.toEqual(row);
      }
    }
  });

  it('preserves datetime and datetimeTz across UTC and America/Los_Angeles process time zones', async () => {
    const original = process.env.TZ;
    const zones = ['UTC', 'America/Los_Angeles'];
    const times = {
      local: '2026-08-13T10:00:00.123',
      instant: '2026-08-13T10:00:00.123Z',
    };
    const setZone = (zone: string) => {
      process.env.TZ = zone;
      expect(new Date(times.instant).getTimezoneOffset()).toBe(
        zone === 'UTC' ? 0 : 420,
      );
    };
    await createCollection('processZoneTimes');
    try {
      for (const id of zones) {
        setZone(id);
        await context.database
          .query()
          .insertInto('processZoneTimes')
          .values({ id, ...times })
          .execute();
      }
      for (const zone of zones) {
        setZone(zone);
        for (const id of zones) {
          await expect(
            context.database
              .query()
              .selectFrom('processZoneTimes')
              .select(['local', 'instant'])
              .where('id', '=', id)
              .execute(),
          ).resolves.toEqual([times]);
        }
      }
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });

  it('inserts, selects, and updates temporal values through Query', async () => {
    await createCollection('temporalQueryValues');

    await expect(
      context.database
        .query()
        .insertInto('temporalQueryValues')
        .values([
          { id: 'full', ...values },
          { id: 'empty', day: null, clock: null, local: null, instant: null },
        ])
        .execute(),
    ).resolves.toMatchObject({ insertedCount: 2 });

    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryValues')
        .selectAll()
        .orderBy('id')
        .execute(),
    ).resolves.toEqual([
      { id: 'empty', day: null, clock: null, local: null, instant: null },
      { id: 'full', ...values },
    ]);

    await expect(
      context.database
        .query()
        .updateTable('temporalQueryValues')
        .set({
          day: '2026-09-07',
          clock: '10:00:00',
          local: '2026-09-07T10:00:00',
          instant: '2026-09-07T02:00:00Z',
        })
        .where('id', '=', 'empty')
        .execute(),
    ).resolves.toEqual({ updatedCount: 1 });

    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryValues')
        .select(['day', 'clock', 'local', 'instant'])
        .where('id', '=', 'empty')
        .executeTakeFirst(),
    ).resolves.toEqual({
      day: '2026-09-07',
      clock: '10:00:00.000',
      local: '2026-09-07T10:00:00.000',
      instant: '2026-09-07T02:00:00.000Z',
    });
  });

  it('preserves undefined temporal fields for insert defaults and skipped updates', async () => {
    await createCollection('temporalQueryUndefined');
    await context.database
      .query()
      .insertInto('temporalQueryUndefined')
      .values([
        {
          id: 'empty',
          day: undefined,
          clock: undefined,
          local: undefined,
          instant: undefined,
        },
        { id: 'full', ...values },
      ])
      .execute();
    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryUndefined')
        .selectAll()
        .where('id', '=', 'empty')
        .executeTakeFirst(),
    ).resolves.toEqual({
      id: 'empty',
      day: null,
      clock: null,
      local: null,
      instant: null,
    });
    await context.database
      .query()
      .updateTable('temporalQueryUndefined')
      .set({
        id: 'updated',
        day: undefined,
        clock: undefined,
        local: undefined,
        instant: undefined,
      })
      .where('id', '=', 'full')
      .execute();
    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryUndefined')
        .selectAll()
        .where('id', '=', 'updated')
        .executeTakeFirst(),
    ).resolves.toEqual({ id: 'updated', ...values });
  });

  it('preserves null temporal values through Query mutations', async () => {
    await createCollection('temporalQueryNulls');

    await expect(
      context.database
        .query()
        .insertInto('temporalQueryNulls')
        .values({
          id: 'nulls',
          day: null,
          clock: null,
          local: null,
          instant: null,
        })
        .execute(),
    ).resolves.toMatchObject({ insertedCount: 1 });

    await expect(
      context.database
        .query()
        .updateTable('temporalQueryNulls')
        .set({
          day: null,
          clock: null,
          local: null,
          instant: null,
        })
        .where('id', '=', 'nulls')
        .execute(),
    ).resolves.toEqual({ updatedCount: 1 });

    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryNulls')
        .select(['day', 'clock', 'local', 'instant'])
        .where('id', '=', 'nulls')
        .executeTakeFirst(),
    ).resolves.toEqual({
      day: null,
      clock: null,
      local: null,
      instant: null,
    });
  });

  it('accepts local Date values for date, time, and datetime mutations', async () => {
    await createCollection('temporalQueryLocalDates');
    const created = new Date(2026, 8, 6, 9, 30, 0, 120);

    await expect(
      context.database
        .query()
        .insertInto('temporalQueryLocalDates')
        .values({
          id: 'local-date',
          day: created,
          clock: created,
          local: created,
        })
        .execute(),
    ).resolves.toMatchObject({ insertedCount: 1 });

    const updated = new Date(2026, 8, 7, 10, 45, 1, 456);
    await expect(
      context.database
        .query()
        .updateTable('temporalQueryLocalDates')
        .set({ day: updated, clock: updated, local: updated })
        .where('id', '=', 'local-date')
        .execute(),
    ).resolves.toEqual({ updatedCount: 1 });

    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryLocalDates')
        .select(['day', 'clock', 'local'])
        .where('id', '=', 'local-date')
        .executeTakeFirst(),
    ).resolves.toEqual({
      day: '2026-09-07',
      clock: '10:45:01.456',
      local: '2026-09-07T10:45:01.456',
    });
  });

  it('writes a SQL expression to a temporal column instead of binding it as text', async () => {
    await createCollection('temporalQueryExpression');

    // An expression is SQL the builder composes, not a value. Reaching a dialect's `temporalBinding` would
    // render it with `String(value)` and bind that text as a parameter; MySQL and OceanBase also apply
    // `.replace('T', ' ')` to it, turning `CURRENT_TIMESTAMP` into the unparseable `CURREN _TIMESTAMP`.
    await expect(
      context.database
        .query()
        .insertInto('temporalQueryExpression')
        .values({
          id: 'expression',
          local: context.db.raw('CURRENT_TIMESTAMP'),
        })
        .execute(),
    ).resolves.toMatchObject({ insertedCount: 1 });

    const row = await context.database
      .query()
      .selectFrom('temporalQueryExpression')
      .select(['local'])
      .where('id', '=', 'expression')
      .executeTakeFirst();
    expect(row?.local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}$/);
  });

  it('selects temporal fields through aliases and scalar subqueries', async () => {
    await context.builder.createCollection(
      'temporalQueryParents',
      (collection) => {
        collection.string('id').primary();
        collection.datetimeTz('instant').nullable();
      },
    );
    await context.builder.createCollection(
      'temporalQueryChildren',
      (collection) => {
        collection.increments('id');
        collection.string('parentId').notNull();
        collection.datetime('local').nullable();
      },
    );

    await context.database
      .query()
      .insertInto('temporalQueryParents')
      .values([{ id: 'first', instant: values.instant }])
      .execute();
    await context.database
      .query()
      .insertInto('temporalQueryChildren')
      .values([{ parentId: 'first', local: values.local }])
      .execute();

    await expect(
      context.database
        .query()
        .selectFrom('temporalQueryParents')
        .select((eb) => [
          'instant as parentInstant',
          eb
            .selectFrom('temporalQueryChildren')
            .select('local')
            .whereRef(
              'temporalQueryChildren.parentId',
              '=',
              'temporalQueryParents.id',
            )
            .orderBy('temporalQueryChildren.id')
            .limit(1)
            .as('childLocal'),
        ])
        .execute(),
    ).resolves.toEqual([
      { parentInstant: values.instant, childLocal: values.local },
    ]);
  });
});
