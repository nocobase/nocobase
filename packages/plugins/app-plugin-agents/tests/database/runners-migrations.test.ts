import path from 'node:path';

import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../../database/migrations'),
  },
];

describeMigration('202610090001_ag_add_team_runner_variables', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agSecrets').toHaveField('teamRunnersOnly', {
      type: 'boolean',
      nullable: false,
    });
    await expectCollection('agRuns').toHaveField('teamOnlyVariables', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agSecrets').not.toHaveField('teamRunnersOnly');
    await expectCollection('agRuns').not.toHaveField('teamOnlyVariables');
  },
});

describeMigration('202610090005_ag_add_runner_variables', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunners').toHaveField('workspaceUsage', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRunnerVariables').toExist();
    await expectCollection('agRunnerVariables').toHaveField('name', {
      nullable: false,
    });
    await expectCollection('agRunnerVariables').toHaveIndex(
      ['scope', 'scopeId', 'name'],
      { unique: true },
    );
    await expectCollection('agRunners').toHaveField('variables', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunnerVariables').not.toExist();
    await expectCollection('agRunners').not.toHaveField('variables');
    await expectCollection('agRunners').toHaveField('workspaceUsage', {
      type: 'json',
      nullable: true,
    });
  },
});

describeMigration('202610080001_ag_add_runner_tool_slots', {
  sources,
  up: async ({ expectCollection }) => {
    const runners = expectCollection('agRunners');
    await runners.toHaveField('toolSlots', { nullable: true });
    await runners.toHaveField('load', { nullable: true });
    await expectCollection('agRegistrationTokens').toHaveField('toolSlots', {
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunners').not.toHaveField('toolSlots');
    await expectCollection('agRunners').not.toHaveField('load');
    await expectCollection('agRegistrationTokens').not.toHaveField('toolSlots');
  },
});

describeMigration('202610170001_ag_runner_quota', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunners').toHaveField('quotaUsage', {
      type: 'json',
      nullable: true,
    });
    await expectCollection('agRunners').toHaveField('quotaRevision', {
      type: 'integer',
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunners').not.toHaveField('quotaUsage');
    await expectCollection('agRunners').not.toHaveField('quotaRevision');
  },
});

const native = ['claude', 'codex', 'opencode', 'pi'];
describeMigration('202610280001_ag_explicit_runner_tools', {
  sources,
  before: async ({ connection }) => {
    for (const [id, enabledTools] of [
      ['implicit', null],
      ['limited', ['codex']],
      ['none', []],
    ] as const) {
      await connection.repository('agRunners').createOne({
        values: {
          id,
          name: id,
          hostname: id,
          os: 'linux',
          arch: 'x64',
          version: 'test',
          protocolVersion: 12,
          features: [],
          tools: [],
          enabledTools,
          trust: 'team',
          status: 'offline',
          slots: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
      await connection.repository('agRegistrationTokens').createOne({
        values: {
          id,
          tokenHash: id,
          createdById: 'owner',
          trust: 'team',
          enabledTools,
          expiresAt: new Date(),
          createdAt: new Date(),
        },
      });
    }
  },
  up: async ({ connection }) => {
    for (const collection of ['agRunners', 'agRegistrationTokens']) {
      expect(
        (
          await connection
            .repository(collection)
            .findOne({ filter: { id: 'implicit' } })
        )?.enabledTools,
      ).toEqual(native);
      expect(
        (
          await connection
            .repository(collection)
            .findOne({ filter: { id: 'limited' } })
        )?.enabledTools,
      ).toEqual(['codex']);
      expect(
        (
          await connection
            .repository(collection)
            .findOne({ filter: { id: 'none' } })
        )?.enabledTools,
      ).toEqual([]);
    }
  },
});

describeMigration('202611010003_ag_runner_run_history_index', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRuns').toHaveIndex([
      'runnerId',
      'startedAt',
      'id',
    ]);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveIndex([
      'runnerId',
      'startedAt',
      'id',
    ]);
  },
});

describeMigration('202611070001_ag_run_runner_pin', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRuns').toHaveField('runnerPinId', {
      type: 'string',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRuns').not.toHaveField('runnerPinId');
  },
});

describeMigration('202611090001_ag_runner_preference', {
  sources,
  up: async ({ expectCollection }) => {
    for (const name of ['agChatPreferences', 'agRuns'])
      await expectCollection(name).toHaveField('runnerPreference', {
        type: 'string',
        nullable: true,
      });
  },
  down: async ({ expectCollection }) => {
    for (const name of ['agChatPreferences', 'agRuns'])
      await expectCollection(name).not.toHaveField('runnerPreference');
  },
});

describeMigration('202611110001_ag_runner_quota_limits', {
  sources,
  up: async ({ expectCollection }) => {
    await expectCollection('agRunners').toHaveField('quotaLimits', {
      type: 'json',
      nullable: true,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('agRunners').not.toHaveField('quotaLimits');
  },
});
