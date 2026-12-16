import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import type { Knex } from 'knex';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

describeMigration('202610090004_ag_add_runner_workspace_usage', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunners').toHaveField('workspaceUsage', {
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunners').not.toHaveField('workspaceUsage');
  },
});

const fields = ['cacheReadTokens', 'cacheWriteTokens', 'reasoningTokens'];
const legacy = {
  id: '123',
  purpose: 'text',
  source: 'knowledge',
  modelService: 'fixture',
  model: 'chat',
  inputTokens: 20,
  outputTokens: 8,
  units: 1,
  createdAt: '2026-10-01T00:00:00.000Z',
};

describeMigration('202611250001_ag_model_usage_token_details', {
  sources,
  before: async ({ connection }) => {
    await connection.repository('agModelUsage').createOne({ values: legacy });
  },
  up: async ({ connection, expectCollection }) => {
    for (const field of fields)
      await expectCollection('agModelUsage').toHaveField(field, {
        nullable: false,
      });
    const saved = await connection.repository('agModelUsage').findOne({
      filter: { id: legacy.id },
    });
    expect(saved).toMatchObject({ inputTokens: '20', outputTokens: '8' });
    expect(fields.map((field) => saved?.[field])).toEqual(['0', '0', '0']);
  },
  down: async ({ connection, expectCollection }) => {
    for (const field of fields)
      await expectCollection('agModelUsage').not.toHaveField(field);
    const saved = await connection.repository('agModelUsage').findOne({
      filter: { id: legacy.id },
    });
    expect(saved).toMatchObject({ inputTokens: '20', outputTokens: '8' });
  },
});

describeMigration('202611280001_ag_usage_created_run_index', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunUsage').toHaveIndex(['createdAt', 'runId']);
    await expectCollection('agRunUsage').toHaveIndex(['runId']);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunUsage').not.toHaveIndex([
      'createdAt',
      'runId',
    ]);
    await expectCollection('agRunUsage').toHaveIndex(['runId']);
  },
});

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
  sources,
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

const modelCalls = Array.from({ length: 400 }, (_, index) => ({
  id: `call-${String(index).padStart(3, '0')}`,
  purpose: 'embedding',
  source: 'knowledge.indexing',
  modelService: 'fixture',
  model: 'embed',
  inputTokens: 10,
  outputTokens: 0,
  units: 1,
  // Late on 1 October in a zone east of UTC is still 30 September in UTC.
  createdAt:
    index % 2 === 0 ? '2026-10-01T01:00:00.000+02:00' : '2026-10-01T12:00:00Z',
}));

describeMigration('202612110001_ag_model_usage_day', {
  sources,
  before: async ({ connection: { query } }) => {
    for (let start = 0; start < modelCalls.length; start += 100)
      await query
        .insertInto('agModelUsage')
        .values(modelCalls.slice(start, start + 100))
        .execute();
  },
  up: async ({ connection: { query }, expectCollection }) => {
    await expectCollection('agModelUsage').toHaveField('day', {
      type: 'string',
      nullable: true,
    });
    const days = await query
      .selectFrom('agModelUsage')
      .select(['id', 'day'])
      .orderBy('id')
      .execute();
    expect(days).toEqual(
      modelCalls.map(({ id }, index) => ({
        id,
        day: index % 2 === 0 ? '2026-09-30' : '2026-10-01',
      })),
    );
  },
  down: async ({ connection: { query }, expectCollection }) => {
    await expectCollection('agModelUsage').not.toHaveField('day');
    expect(
      await query
        .selectFrom('agModelUsage')
        .select('id')
        .orderBy('id')
        .pluck('id'),
    ).toEqual(modelCalls.map(({ id }) => id));
  },
});
