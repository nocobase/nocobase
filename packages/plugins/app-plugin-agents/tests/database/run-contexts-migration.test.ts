import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const name = '202611300001_ag_project_run_contexts';
const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];
const createdAt = '2026-10-01T00:00:00.000Z';
const runIds = Array.from(
  { length: 101 },
  (_, index) => `run-${String(index).padStart(3, '0')}`,
);
const event = (runId: string, seq: number) => ({
  id: `${runId}-${seq}`,
  runId,
  seq,
  type: 'status',
  content: 'context',
  meta: { context: { used: '40', size: 200 } },
  at: createdAt,
  createdAt,
});

describeMigration(name, {
  sources,
  before: async ({ connection }) => {
    const runs = connection.repository('agRuns');
    for (const ids of [runIds.slice(0, 50), runIds.slice(50), ['other']]) {
      await runs.createMany({
        values: ids.map((id) => ({
          id,
          agentId: 'agent',
          actorUserId: 'user',
          requestedByUserId: 'user',
          subjectKind: id === 'other' ? 'issue' : 'conversation',
          subjectId: 'subject',
          threadScope: 'subject',
          createdAt,
          updatedAt: createdAt,
        })),
      });
    }
    const events = connection.repository('agRunEvents');
    for (const offset of [0, 50, 100]) {
      await events.createMany({
        values: runIds.slice(offset, offset + 50).map((id) => event(id, 1)),
      });
    }
    for (const offset of [2, 52, 102]) {
      await events.createMany({
        values: Array.from({ length: 50 }, (_, index) => ({
          ...event(runIds[0]!, offset + index),
          content: 'started',
        })),
      });
    }
    await events.createMany({
      values: [
        { ...event(runIds[0]!, 152), meta: { context: { size: 0 } } },
        { ...event(runIds[0]!, 153), type: 'text' },
        event('other', 1),
      ],
    });
  },
  up: async ({ connection, expectCollection }) => {
    const snapshot = expectCollection('agRunContexts');
    await snapshot.toHaveField('contextUsed', { nullable: true });
    await snapshot.toHaveField('contextSize', { nullable: true });
    await snapshot.toHaveIndex(['runId', 'createdAt', 'seq']);
    await snapshot.toHaveForeignKey(['eventId'], 'agRunEvents', {
      referencedFields: ['id'],
      onDelete: 'cascade',
    });
    const rows = await connection.query
      .selectFrom('agRunContexts')
      .select([
        'eventId',
        'runId',
        'seq',
        'createdAt',
        'contextUsed',
        'contextSize',
      ])
      .orderBy('runId')
      .orderBy('seq')
      .execute();
    expect(
      rows.map((row) => ({
        ...row,
        createdAt: new Date(String(row.createdAt)).toISOString(),
      })),
    ).toEqual([
      ...runIds
        .map((runId) => ({
          eventId: event(runId, 1).id,
          runId,
          seq: 1,
          createdAt,
          contextUsed: 40,
          contextSize: 200,
        }))
        .slice(0, 1),
      {
        eventId: event(runIds[0]!, 152).id,
        runId: runIds[0],
        seq: 152,
        createdAt,
        contextUsed: null,
        contextSize: null,
      },
      ...runIds.slice(1).map((runId) => ({
        eventId: event(runId, 1).id,
        runId,
        seq: 1,
        createdAt,
        contextUsed: 40,
        contextSize: 200,
      })),
    ]);
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('agRunContexts').not.toExist();
    expect(await connection.repository('agRuns').count()).toBe(102);
    expect(await connection.repository('agRunEvents').count()).toBe(254);
  },
});
