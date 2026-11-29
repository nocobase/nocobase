import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import type { Knex } from 'knex';
import { expect } from 'vitest';

const startedAt = '2026-10-02T01:00:00.000+02:00';
const fixtures = Array.from({ length: 675 }, (_, index) => {
  const id = `run-${String(index).padStart(3, '0')}`;
  const earlierDay = index % 2 === 0;
  let elapsed = 250 + index;
  if (index === 0) elapsed = 0;
  if (index === 2) elapsed = -3_600_000;
  if (index === 334) elapsed = 3_000_000_000;
  const start = index === 333 ? null : startedAt;
  const finish =
    index === 1
      ? null
      : new Date(Date.parse(startedAt) + elapsed).toISOString();
  return {
    id,
    createdAt: earlierDay ? startedAt : '2026-10-02T00:01:00.000Z',
    startedAt: start,
    finishedAt: finish,
    day: earlierDay ? '2026-10-01' : '2026-10-02',
    durationMs: start && finish ? Math.max(0, elapsed) : null,
  };
});

interface BackfillUpdate {
  readonly sql: string;
  readonly bindings: readonly unknown[];
  readonly __knexTxId?: string;
}
const updates: BackfillUpdate[] = [];

describeMigration('202611290001_ag_usage_report_fields', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    const { query } = connection;
    for (let start = 0; start < fixtures.length; start += 50) {
      const batch = fixtures.slice(start, start + 50);
      await query
        .insertInto('agRuns')
        .values(
          batch.map(({ id, createdAt, startedAt, finishedAt }) => ({
            id,
            agentId: 'agent',
            subjectKind: 'example',
            subjectId: 'task',
            threadScope: 'task',
            actorUserId: 'person',
            createdAt,
            updatedAt: createdAt,
            startedAt,
            finishedAt,
          })),
        )
        .execute();
      await query
        .insertInto('agRunUsage')
        .values(
          batch.map(({ id, createdAt }) => ({
            id: `usage-${id}`,
            runId: id,
            tool: 'codex',
            createdAt,
          })),
        )
        .execute();
    }
    const client = await connection.client<Knex>();
    client.on('query', (statement: BackfillUpdate) => {
      if (/^update\s+\W*ag_(?:run_usage|runs)\b/i.test(statement.sql))
        updates.push(statement);
    });
  },
  up: async ({ connection: { query }, expectCollection }) => {
    await expectCollection('agRunUsage').toHaveField('day', { type: 'string' });
    await expectCollection('agRuns').toHaveField('durationMs', {
      type: 'bigInt',
      nullable: true,
    });
    await expectCollection('agRunUsage').toHaveIndex(['createdAt', 'runId']);
    const usage = await query
      .selectFrom('agRunUsage')
      .select(['runId', 'day'])
      .orderBy('id')
      .execute();
    expect(usage).toEqual(fixtures.map(({ id, day }) => ({ runId: id, day })));
    const runs = await query
      .selectFrom('agRuns')
      .select(['id', 'durationMs'])
      .orderBy('id')
      .execute();
    expect(
      runs.map((row) => ({
        id: row.id,
        durationMs: row.durationMs === null ? null : Number(row.durationMs),
      })),
    ).toEqual(fixtures.map(({ id, durationMs }) => ({ id, durationMs })));

    const backfills = updates.splice(0);
    expect(
      backfills.filter(({ sql }) => sql.includes('ag_run_usage')),
    ).toHaveLength(3);
    expect(backfills.filter(({ sql }) => sql.includes('ag_runs'))).toHaveLength(
      3,
    );
    for (const statement of backfills) {
      expect(statement.bindings.length).toBeLessThanOrEqual(999);
      expect(statement.__knexTxId).toBeTruthy();
    }
    expect(
      new Set(backfills.map((statement) => statement.__knexTxId)).size,
    ).toBe(6);
  },
  down: async ({ connection: { query }, expectCollection }) => {
    await expectCollection('agRunUsage').not.toHaveField('day');
    await expectCollection('agRuns').not.toHaveField('durationMs');
    await expectCollection('agRunUsage').toHaveIndex(['createdAt', 'runId']);
    const runIds = await query
      .selectFrom('agRuns')
      .select('id')
      .orderBy('id')
      .pluck('id');
    expect(runIds).toEqual(fixtures.map(({ id }) => id));
    const usageIds = await query
      .selectFrom('agRunUsage')
      .select('runId')
      .orderBy('id')
      .pluck('runId');
    expect(usageIds).toEqual(runIds);
  },
});
