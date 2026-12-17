import type { Config } from '@oclif/core';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadTestConfig, runCommand } from './helpers.ts';

/**
 * The command surface this package exposes, asserted exactly so adding or renaming a command is a deliberate edit here
 * rather than something that drifts in unnoticed. Commands are found by directory, so a file dropped under
 * `src/commands/` shows up here before it ships.
 */
const EXPECTED_IDS = [
  'authorization:check',
  'backup:capabilities',
  'backup:create',
  'backup:inspect',
  'backup:restore',
  'backup:verify',
  'build',
  'cli:build',
  'cli:link',
  'collections:doctor',
  'collections:generate',
  'commands',
  'config:check',
  'config:manifest',
  'config:env',
  'config:get',
  'config:init',
  'config:list',
  'config:set',
  'config:status',
  'config:store:clear',
  'config:store:export',
  'config:store:import',
  'config:unset',
  'config:variables',
  'db:apply',
  'db:redo',
  'db:repair',
  'db:reset',
  'db:rollback',
  'db:sample',
  'db:unlock',
  'dev',
  'dist:check',
  'dist:retarget',
  'info',
  'locales:check',
  'openapi:check',
  'openapi:export',
  'package:remove',
  'plugin:eject',
  'plugin:inspect',
  'plugin:register',
  'plugin:remove',
  'plugin:unregister',
  'plugin:update',
  'screenshot',
  'secrets:rotate',
  'secrets:status',
  'skills:sync',
  'start',
];

/** The commands that manage an application's packages, and take the application from a flag. */
const PACKAGE_COMMAND_IDS = [
  'package:remove',
  'plugin:eject',
  'plugin:inspect',
  'plugin:register',
  'plugin:remove',
  'plugin:unregister',
  'plugin:update',
  'skills:sync',
];

let config: Config;

beforeAll(async () => {
  config = await loadTestConfig();
});

describe('command tree', () => {
  it('exposes exactly the documented commands', () => {
    expect([...config.commandIDs].sort()).toEqual([...EXPECTED_IDS].sort());
  });

  it('reports the installed backup capabilities without opening the application', async () => {
    const { stdout } = await runCommand(config, 'backup:capabilities', [
      '--json',
    ]);
    expect(JSON.parse(stdout)).toMatchObject({
      command: 'backup capabilities',
      ok: true,
      status: 'success',
      result: {
        postgres: { schemaBackup: true, schemaRestore: true },
        kingbase: { schemaBackup: true, schemaRestore: true },
      },
    });
  });

  it('does not infer KingbaseES support from a PostgreSQL-only library', async () => {
    vi.doMock('@nocobase/backup', () => ({
      getBackupCapabilities: () => ({
        postgres: { schemaBackup: true, schemaRestore: true },
      }),
    }));
    try {
      const { stdout } = await runCommand(config, 'backup:capabilities', [
        '--json',
      ]);
      expect(JSON.parse(stdout).result).toEqual({
        postgres: { schemaBackup: true, schemaRestore: true },
        kingbase: { schemaBackup: false, schemaRestore: false },
      });
    } finally {
      vi.doUnmock('@nocobase/backup');
    }
  });
  it('does not claim schema support for an installed library without the query', async () => {
    vi.doMock('@nocobase/backup', () => ({ getBackupCapabilities: undefined }));
    try {
      const { stdout } = await runCommand(config, 'backup:capabilities', [
        '--json',
      ]);
      expect(JSON.parse(stdout).result.postgres).toEqual({
        schemaBackup: false,
        schemaRestore: false,
      });
    } finally {
      vi.doUnmock('@nocobase/backup');
    }
  });

  it('groups commands under the package, plugin, and skills topics', () => {
    expect(config.topics.map((topic) => topic.name)).toContain('package');
    expect(config.topics.map((topic) => topic.name)).toContain('plugin');
    expect(config.topics.map((topic) => topic.name)).toContain('skills');
  });

  it('gives every command a summary so help output is never blank', () => {
    for (const id of config.commandIDs) {
      const command = config.findCommand(id, { must: true });
      expect(command.summary, `${id} has no summary`).toBeTruthy();
    }
  });

  it('gives every package command at least one example', () => {
    for (const id of PACKAGE_COMMAND_IDS) {
      const command = config.findCommand(id, { must: true });
      expect(command.examples?.length, `${id} has no examples`).toBeGreaterThan(
        0,
      );
    }
  });

  it('describes every flag and argument', () => {
    for (const id of config.commandIDs) {
      const command = config.findCommand(id, { must: true });

      for (const [name, flag] of Object.entries(command.flags ?? {})) {
        expect(
          flag.description ?? flag.summary,
          `${id} --${name} has no description`,
        ).toBeTruthy();
      }

      for (const [name, arg] of Object.entries(command.args ?? {})) {
        expect(
          arg.description,
          `${id} ${name} has no description`,
        ).toBeTruthy();
      }
    }
  });
});

describe('documented argument contract', () => {
  /**
   * `--dir` and `--json` are the two flags the package management commands share: each one has to find the application
   * it acts on, and each may be driven by an agent that needs machine-readable output. A command that quietly drops
   * either flag breaks that shared contract.
   */
  it.each(PACKAGE_COMMAND_IDS)('%s accepts the shared flags', (id) => {
    const flags = Object.keys(
      config.findCommand(id, { must: true }).flags ?? {},
    );

    expect(flags).toContain('dir');
    expect(flags).toContain('json');
  });

  /**
   * `--workspace-root` targets an application inside this monorepo rather than a generated one, which is what the
   * repository root passes as `pnpm nocobase plugin register --workspace-root .`. `update` is the exception: it upgrades an installed package, and
   * a workspace application's plugins are linked from source rather than installed.
   */
  it.each([
    'package:remove',
    'plugin:eject',
    'plugin:inspect',
    'plugin:register',
    'plugin:remove',
    'plugin:unregister',
    'skills:sync',
  ])('%s can target a workspace application', (id) => {
    expect(
      Object.keys(config.findCommand(id, { must: true }).flags ?? {}),
    ).toContain('workspace-root');
  });

  it('names the plugin as an argument where one must be chosen', () => {
    for (const id of [
      'package:remove',
      'plugin:inspect',
      'plugin:register',
      'plugin:remove',
      'plugin:unregister',
    ]) {
      const command = config.findCommand(id, { must: true });
      expect(command.args?.name?.required, `${id} should require a name`).toBe(
        true,
      );
    }
  });
});

describe('argument errors', () => {
  it('rejects a missing required argument', async () => {
    await expect(
      runCommand(config, 'plugin:register', []),
    ).rejects.toMatchObject({
      oclif: { exit: 2 },
    });
  });

  it('rejects an unknown flag', async () => {
    await expect(
      runCommand(config, 'plugin:inspect', ['--nonexistent']),
    ).rejects.toMatchObject({
      oclif: { exit: 2 },
    });
  });
});
