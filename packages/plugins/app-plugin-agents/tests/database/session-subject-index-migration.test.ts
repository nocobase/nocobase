import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const subject = { subjectKind: 'issue', subjectId: '42' };

describeMigration('202611300001_ag_session_subject_index', {
  sources: [
    {
      packageName: '@nocobase/app-plugin-agents',
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
    },
  ],
  before: async ({ connection }) => {
    await connection.query
      .insertInto('agSessions')
      .values({
        ...subject,
        id: 'row',
        agentId: 'agent',
        runnerId: 'runner',
        threadScope: 'thread',
        sessionId: 'saved-session',
        updatedAt: new Date('2026-11-29T00:00:00Z'),
      })
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agSessions').toHaveIndex([
      'subjectKind',
      'subjectId',
    ]);
    const sessions = await connection.repository('agSessions').findMany({
      filter: subject,
      select: (select) => select.fields('sessionId'),
    });
    expect(sessions).toEqual([{ sessionId: 'saved-session' }]);
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('agSessions').not.toHaveIndex([
      'subjectKind',
      'subjectId',
    ]);
    expect(
      await connection.repository('agSessions').count({ filter: subject }),
    ).toBe(1);
  },
});
