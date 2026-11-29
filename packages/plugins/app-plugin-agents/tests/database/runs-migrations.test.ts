import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

/** A run as the runs migration left it, started by `actorUserId`. */
function runRow(id: string, actorUserId: string): Record<string, unknown> {
  const now = new Date('2026-10-01T00:00:00.000Z');
  return {
    id,
    agentId: 'agent',
    agentType: 'runner',
    status: 'completed',
    priority: 0,
    attempt: 1,
    maxAttempts: 3,
    subjectKind: 'sample',
    subjectId: '1',
    threadScope: 'main',
    actorUserId,
    requires: '[]',
    acceptsInput: false,
    claimFailures: 0,
    createdAt: now,
    updatedAt: now,
  };
}

describeMigration('202610090002_ag_create_run_requests', {
  sources,
  before: async ({ connection, expectCollection }) => {
    // Applications that already added per-tool runner slots must keep those fields through this migration and its rollback.
    await expectCollection('agRunners').toHaveField('toolSlots');
    await expectCollection('agRunners').toHaveField('load');
    await expectCollection('agRegistrationTokens').toHaveField('toolSlots');
    await connection.query
      .insertInto('agRuns')
      .values([
        runRow('r1', 'alice'),
        runRow('r2', 'bob'),
        runRow('r3', 'alice'),
      ])
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    const requests = expectCollection('agRunRequests');
    await requests.toExist();
    for (const field of [
      'id',
      'agentId',
      'subjectKind',
      'subjectId',
      'threadScope',
      'responsibleUserId',
      'requestedByUserId',
      'priority',
      'requires',
      'inputType',
      'inputActorKind',
      'inputActorId',
      'inputActorName',
      'inputText',
      'status',
      'expiresAt',
      'createdAt',
      'updatedAt',
    ])
      await requests.toHaveField(field, { nullable: false });
    for (const field of [
      'ownerUserId',
      'fireAt',
      'maxAttempts',
      'inputPayload',
      'settledById',
      'settledAt',
      'note',
      'runId',
      'supersededById',
    ])
      await requests.toHaveField(field, { nullable: true });
    await requests.toHaveIndex(['responsibleUserId', 'status']);
    await requests.toHaveIndex(['requestedByUserId', 'status']);
    await requests.toHaveIndex(['subjectKind', 'subjectId', 'status']);
    await requests.toHaveIndex(['status', 'expiresAt']);

    const runs = expectCollection('agRuns');
    await runs.toHaveField('requestedByUserId', { nullable: true });
    await runs.toHaveField('confirmedByUserId', { nullable: true });
    // Existing runs were started by the person they run as.
    const rows = await connection.query
      .selectFrom('agRuns')
      .select(['id', 'requestedByUserId', 'confirmedByUserId'])
      .orderBy('id', 'asc')
      .execute();
    expect(
      rows.map((row) => ({
        id: row.id,
        requestedByUserId: row.requestedByUserId,
        confirmedByUserId: row.confirmedByUserId ?? null,
      })),
    ).toEqual([
      { id: 'r1', requestedByUserId: 'alice', confirmedByUserId: null },
      { id: 'r2', requestedByUserId: 'bob', confirmedByUserId: null },
      { id: 'r3', requestedByUserId: 'alice', confirmedByUserId: null },
    ]);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunRequests').not.toExist();
    await expectCollection('agRuns').not.toHaveField('requestedByUserId');
    await expectCollection('agRuns').not.toHaveField('confirmedByUserId');
    await expectCollection('agRunners').toHaveField('toolSlots');
    await expectCollection('agRunners').toHaveField('load');
    await expectCollection('agRegistrationTokens').toHaveField('toolSlots');
  },
});

describeMigration('202610090003_ag_add_execution_history', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunners').toHaveField('toolSlots', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRuns').toHaveField('executionHistory', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveField('executionHistory');
    await expectCollection('agRunners').toHaveField('toolSlots', {
      type: 'json',
      nullable: true,
    });
  },
});

describeMigration('202610110001_ag_add_fresh_sessions', {
  sources,
  before: async ({ connection }) => {
    const now = new Date();
    await connection.repository('agRuns').createOne({
      values: {
        id: 'existing-run',
        agentId: 'agent',
        subjectKind: 'sample',
        subjectId: '1',
        threadScope: 'main',
        actorUserId: 'owner',
        createdAt: now,
        updatedAt: now,
      },
    });
    await connection.repository('agRunRequests').createOne({
      values: {
        id: 'existing-request',
        agentId: 'agent',
        subjectKind: 'sample',
        subjectId: '1',
        threadScope: 'main',
        responsibleUserId: 'owner',
        requestedByUserId: 'other',
        inputType: 'comment',
        inputActorKind: 'user',
        inputActorId: 'other',
        inputActorName: 'Other',
        inputText: 'Review',
        expiresAt: now,
        createdAt: now,
        updatedAt: now,
      },
    });
  },
  up: async ({ connection, expectCollection }) => {
    for (const name of ['agRuns', 'agRunRequests'])
      await expectCollection(name).toHaveField('freshSession', {
        type: 'boolean',
        nullable: false,
      });
    for (const name of ['agRuns', 'agRunRequests'])
      expect(
        (
          await connection.repository(name).findOne({
            filter: {
              id: name === 'agRuns' ? 'existing-run' : 'existing-request',
            },
          })
        )?.freshSession,
      ).toBe(false);
    await expectCollection('agRuns').toHaveField('gitCredentialUrls');
  },
  down: async ({ expectCollection }) => {
    for (const name of ['agRuns', 'agRunRequests'])
      await expectCollection(name).not.toHaveField('freshSession');
    await expectCollection('agRuns').toHaveField('gitCredentialUrls');
  },
});

describeMigration('202610100001_ag_index_run_event_types', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunEvents').toHaveIndex(['runId', 'type', 'seq']);
    await expectCollection('agRunEvents').toHaveIndex(['runId', 'seq'], {
      unique: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunEvents').not.toHaveIndex([
      'runId',
      'type',
      'seq',
    ]);
    await expectCollection('agRunEvents').toHaveIndex(['runId', 'seq'], {
      unique: true,
    });
  },
});

describeMigration('202610100002_ag_add_run_git_credentials', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunners').toHaveField('workspaceUsage', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRuns').toHaveField('executionHistory', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRuns').toHaveField('gitCredentialUrls', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRunRepos').toHaveField('failureReason', {
      type: 'string',
      nullable: true,
    });
    await expectCollection('agRunRepos').toHaveField('failureDetail', {
      type: 'text',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveField('gitCredentialUrls');
    await expectCollection('agRunRepos').not.toHaveField('failureReason');
    await expectCollection('agRunRepos').not.toHaveField('failureDetail');
    await expectCollection('agRunners').toHaveField('workspaceUsage', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRuns').toHaveField('executionHistory', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRunners').toHaveField('toolSlots', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRunners').toHaveField('variables', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRunEvents').toHaveIndex(['runId', 'type', 'seq']);
  },
});

describeMigration('202610120002_ag_add_queue_entered_at', {
  sources,
  before: async ({ connection }) => {
    for (const [id, status, availableAt] of [
      ['queued-now', 'queued', null],
      ['queued-later', 'queued', '2026-10-12T12:05:00Z'],
      ['held', 'running', null],
    ] as const) {
      await connection.repository('agRuns').createOne({
        values: {
          id,
          agentId: 'manager',
          subjectKind: 'sample',
          subjectId: id,
          threadScope: 'main',
          actorUserId: 'owner',
          status,
          availableAt,
          createdAt: new Date('2026-10-12T12:00:00Z'),
          updatedAt: new Date('2026-10-12T12:00:00Z'),
        },
      });
    }
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('agRuns').toHaveField('queueEnteredAt', {
      type: 'datetimeTz',
      nullable: true,
    });
    for (const [id, expected] of [
      ['queued-now', '2026-10-12T12:00:00.000Z'],
      ['queued-later', '2026-10-12T12:05:00.000Z'],
    ] as const) {
      const row = await connection
        .repository('agRuns')
        .findOne({ filter: { id } });
      expect(new Date(row!.queueEnteredAt as string).toISOString()).toBe(
        expected,
      );
    }
    expect(
      (await connection
        .repository('agRuns')
        .findOne({ filter: { id: 'held' } }))!.queueEnteredAt,
    ).toBeNull();
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveField('queueEnteredAt');
  },
});

describeMigration('202610120001_ag_index_run_retries', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRuns').toHaveIndex(['retryOfRunId'], {
      unique: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveIndex(['retryOfRunId']);
  },
});

describeMigration('202611080002_ag_run_failure_params', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRuns').toHaveField('failureParams', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveField('failureParams');
  },
});
