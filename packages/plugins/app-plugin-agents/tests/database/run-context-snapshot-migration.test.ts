import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const name = '202611300002_ag_run_context_snapshot';
const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];
const createdAt = '2026-10-01T00:00:00.000Z';
const later = '2026-10-01T00:00:01.000Z';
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
const columns = [
  'contextUsed',
  'contextSize',
  'contextUpdatedAt',
  'contextSeq',
] as const;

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
    // run-001 has no context; every other conversation run reports one at seq 1.
    for (const offset of [0, 50, 100]) {
      await events.createMany({
        values: runIds
          .slice(offset, offset + 50)
          .filter((id) => id !== runIds[1])
          .map((id) => event(id, 1)),
      });
    }
    // run-000: more than a page of other statuses, then a malformed window, which wins.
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
        // run-002: a later receipt time beats a larger sequence.
        {
          ...event(runIds[2]!, 2),
          meta: { context: { used: 7, size: 100 } },
          createdAt: later,
        },
        { ...event(runIds[2]!, 3), meta: { context: { used: 9, size: 100 } } },
        event('other', 1),
      ],
    });
  },
  up: async ({ connection, expectCollection }) => {
    for (const column of columns)
      await expectCollection('agRuns').toHaveField(column, { nullable: true });
    const rows = await connection.query
      .selectFrom('agRuns')
      .select(['id', ...columns])
      .orderBy('id')
      .execute();
    const snapshot = (
      id: string,
      contextUsed: number | null,
      contextSize: number | null,
      contextSeq: number,
      at = createdAt,
    ) => ({ id, contextUsed, contextSize, contextUpdatedAt: at, contextSeq });
    const none = (id: string) => ({
      id,
      contextUsed: null,
      contextSize: null,
      contextUpdatedAt: null,
      contextSeq: null,
    });
    expect(
      rows.map((row) => ({
        ...row,
        contextUsed: row.contextUsed == null ? null : Number(row.contextUsed),
        contextSize: row.contextSize == null ? null : Number(row.contextSize),
        contextSeq: row.contextSeq == null ? null : Number(row.contextSeq),
        contextUpdatedAt:
          row.contextUpdatedAt == null
            ? null
            : new Date(row.contextUpdatedAt as string).toISOString(),
      })),
    ).toEqual([
      none('other'),
      snapshot(runIds[0]!, null, null, 152),
      none(runIds[1]!),
      snapshot(runIds[2]!, 7, 100, 2, later),
      ...runIds.slice(3).map((id) => snapshot(id, 40, 200, 1)),
    ]);
  },
  down: async ({ connection, expectCollection }) => {
    for (const column of columns)
      await expectCollection('agRuns').not.toHaveField(column);
    expect(await connection.repository('agRuns').count()).toBe(102);
    expect(await connection.repository('agRunEvents').count()).toBe(255);
  },
});
