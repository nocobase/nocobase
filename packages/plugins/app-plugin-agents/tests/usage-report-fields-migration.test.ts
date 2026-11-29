import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const createdAt = '2026-10-02T01:00:00.000+02:00';
const startedAt = '2026-10-02T01:00:00.000+02:00';
const finishedAt = '2026-10-01T23:00:00.250Z';
const ids = Array.from(
  { length: 275 },
  (_, i) => `run-${String(i).padStart(3, '0')}`,
);

describeMigration('202611290001_ag_usage_report_fields', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../database/migrations'),
    },
  ],
  before: async ({ connection: { query } }) => {
    for (let start = 0; start < ids.length; start += 50) {
      const batch = ids.slice(start, start + 50);
      await query
        .insertInto('agRuns')
        .values(
          batch.map((id) => ({
            id,
            agentId: 'agent',
            subjectKind: 'example',
            subjectId: 'task',
            threadScope: 'task',
            actorUserId: 'person',
            createdAt,
            updatedAt: createdAt,
            startedAt: id === ids[1] ? null : startedAt,
            finishedAt: id === ids[0] ? startedAt : finishedAt,
          })),
        )
        .execute();
      await query
        .insertInto('agRunUsage')
        .values(
          batch.map((runId, i) => ({
            id: `usage-${runId}`,
            runId,
            tool: 'codex',
            createdAt: i % 2 === 0 ? createdAt : '2026-10-02T00:01:00.000Z',
          })),
        )
        .execute();
    }
    await query
      .updateTable('agRuns')
      .set({ finishedAt: '2026-10-01T22:00:00.000Z' })
      .where('id', '=', ids[2])
      .execute();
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
      .select('day')
      .orderBy('id')
      .execute();
    expect(usage.map((row) => row.day)).toEqual(
      ids.map((_, i) => (i % 2 === 0 ? '2026-10-01' : '2026-10-02')),
    );
    const runs = await query
      .selectFrom('agRuns')
      .select('durationMs')
      .orderBy('id')
      .execute();
    expect(
      runs.map((row) =>
        row.durationMs === null ? null : Number(row.durationMs),
      ),
    ).toEqual([0, null, 0, ...ids.slice(3).map(() => 250)]);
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
    expect(runIds).toEqual(ids);
    const usageIds = await query
      .selectFrom('agRunUsage')
      .select('runId')
      .orderBy('id')
      .pluck('runId');
    expect(usageIds).toEqual(ids);
  },
});
