import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { Command } from '@oclif/core';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import {
  defineCliPlugin,
  defineCliPlugins,
  pluginTopicFor,
} from '../src/plugins/index.ts';
import type { AppCliCommand } from '../src/plugins/types.ts';
import { assembleCli } from '../src/runtime/assemble.ts';
import {
  RESERVED_TOPICS,
  builtinCommandFiles,
  builtinTopicsFor,
  loadBuiltinCommands,
} from '../src/runtime/builtin.ts';
import { matchCommandId } from '../src/runtime/run.ts';

class Fake extends Command {
  public async run(): Promise<void> {}
}

function plugin(name: string) {
  return defineCliPlugin({
    packageName: `@nocobase/app-plugin-${name}`,
    commands: { go: Fake },
  });
}

let builtinCommands: Record<string, AppCliCommand>;

beforeAll(async () => {
  builtinCommands = await loadBuiltinCommands({ kind: 'source' });
});

function assemble(...plugins: ReturnType<typeof plugin>[]) {
  return assembleCli({
    builtinCommands,
    builtinTopics: builtinTopicsFor(Object.keys(builtinCommands)),
    plugins: defineCliPlugins(plugins),
    reservedTopics: RESERVED_TOPICS,
  });
}

describe('built-in commands by location', () => {
  it('registers development commands only in a source checkout', async () => {
    const source = Object.keys(await builtinCommandFiles({ kind: 'source' }));
    const deployment = Object.keys(
      await builtinCommandFiles({ kind: 'deployment' }),
    );

    expect(source).toEqual(expect.arrayContaining(['dev', 'build', 'start']));
    expect(source).toContain('plugin:register');
    expect(deployment).toEqual(
      expect.arrayContaining(['info', 'db:apply', 'config:init']),
    );
    for (const id of deployment) {
      expect(id).not.toMatch(
        /^(build|dev|dist|start|plugin|package|skills)(:|$)/,
      );
    }
  });

  it('registers only flag-targeted commands and the catalog outside an application', async () => {
    const none = Object.keys(
      await builtinCommandFiles({ kind: 'none' }),
    ).sort();

    expect(none).toEqual([
      'authorization:check',
      'commands',
      'package:remove',
      'plugin:eject',
      'plugin:inspect',
      'plugin:register',
      'plugin:remove',
      'plugin:unregister',
      'plugin:update',
      'skills:sync',
    ]);
  });

  it('carries no Hub commands of its own, which @nocobase/hub-cli contributes', async () => {
    for (const kind of ['source', 'deployment', 'none'] as const) {
      for (const id of Object.keys(await builtinCommandFiles({ kind }))) {
        expect(id).not.toMatch(/^(hub|release)(:|$)/);
      }
    }
  });

  it('lists a topic only when one of its commands is registered', () => {
    expect(Object.keys(builtinTopicsFor(['info', 'db:apply']))).toEqual(['db']);
  });
});

describe('dispatching a built-in command', () => {
  const ids = ['db:apply', 'plugin:register', 'build', 'dist:check'];

  it('matches the longest run of leading words', () => {
    expect(matchCommandId(['db', 'apply', '--all'], ids)).toBe('db:apply');
    expect(matchCommandId(['build', '--target', 'linux-x64'], ids)).toBe(
      'build',
    );
    expect(matchCommandId(['dist', 'check'], ids)).toBe('dist:check');
  });

  it('matches nothing for a topic, help, or a command it does not own', () => {
    expect(matchCommandId(['db'], ids)).toBeUndefined();
    expect(matchCommandId([], ids)).toBeUndefined();
    expect(matchCommandId(['--help'], ids)).toBeUndefined();
    expect(matchCommandId(['scheduler', 'sync'], ids)).toBeUndefined();
  });
});

describe('assembly', () => {
  it('mounts app commands under the app topic', () => {
    const { commands, topics } = assembleCli({
      builtinCommands,
      builtinTopics: {},
      commands: { 'sync-orders': Fake },
    });
    expect(commands['app:sync-orders']).toBe(Fake);
    expect(topics.app).toBeDefined();
  });

  it('leaves the app topic out when the app contributes nothing', () => {
    const { topics } = assembleCli({ builtinCommands, builtinTopics: {} });
    expect(topics.app).toBeUndefined();
  });

  it('mounts plugin commands under the topic its package name gives', () => {
    const { commands, topics } = assemble(plugin('audit-log'));
    expect(commands['audit-log:go']).toBe(Fake);
    expect(topics['audit-log']?.description).toContain(
      '@nocobase/app-plugin-audit-log',
    );
  });

  it('nests a colon-separated command name one level deeper', () => {
    const { commands } = assemble(
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-audit-log',
        commands: { 'artifact:build': Fake },
      }),
    );
    expect(commands['audit-log:artifact:build']).toBe(Fake);
  });

  it('describes a nested topic the plugin declares, where one of its commands is contributed', () => {
    const contributed = defineCliPlugins([
      defineCliPlugin({
        packageName: '@nocobase/hub-cli',
        topics: { remote: 'Manage the Hub Apps to deploy to.', auth: 'Keys.' },
        commands: { 'auth:status': Fake },
        devCommands: { 'remote:add': Fake },
      }),
    ]);
    const source = assembleCli({
      builtinCommands: {},
      builtinTopics: {},
      plugins: contributed,
    });
    expect(source.topics['hub:remote']).toEqual({
      description: 'Manage the Hub Apps to deploy to.',
    });
    expect(source.topicOrigins['hub:remote']).toEqual({
      source: 'plugin',
      package: '@nocobase/hub-cli',
    });
    const deployment = assembleCli({
      builtinCommands: {},
      builtinTopics: {},
      plugins: contributed,
      deployment: true,
    });
    // Its only command is development-only, so a deployment has no such topic.
    expect(deployment.topics['hub:remote']).toBeUndefined();
    expect(deployment.topics['hub:auth']).toEqual({ description: 'Keys.' });
  });

  it('rejects a nested topic no command sits under, or one without a description', () => {
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/hub-cli',
        topics: { remote: 'Remotes.' },
        commands: { deploy: Fake },
      }),
    ).toThrow('describes topic "hub remote", but no command is under it');
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/hub-cli',
        topics: { remote: '  ' },
        commands: { 'remote:add': Fake },
      }),
    ).toThrow('needs a one-line description');
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/hub-cli',
        topics: { Remote: 'Remotes.' },
        commands: { 'Remote:add': Fake },
      }),
    ).toThrow();
  });

  it('leaves development commands out of a deployment', () => {
    const contributed = defineCliPlugins([
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-audit-log',
        commands: { run: Fake },
        devCommands: { build: Fake },
      }),
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-source-only',
        devCommands: { check: Fake },
      }),
    ]);
    const source = assembleCli({
      builtinCommands: {},
      builtinTopics: {},
      plugins: contributed,
    });
    const deployment = assembleCli({
      builtinCommands: {},
      builtinTopics: {},
      plugins: contributed,
      deployment: true,
    });

    expect(Object.keys(source.commands).sort()).toEqual([
      'audit-log:build',
      'audit-log:run',
      'source-only:check',
    ]);
    expect(Object.keys(deployment.commands)).toEqual(['audit-log:run']);
    expect(deployment.topics['source-only']).toBeUndefined();
  });
});

describe('topic collisions', () => {
  it('rejects a plugin taking a built-in topic or top-level command', () => {
    for (const name of [
      'plugin',
      'package',
      'skills',
      'db',
      'build',
      'info',
      'commands',
    ]) {
      expect(() => assemble(plugin(name))).toThrow(/built-in/);
    }
  });

  it('reserves built-in names even where their commands are not registered', () => {
    expect(() =>
      assembleCli({
        builtinCommands: {},
        builtinTopics: {},
        plugins: defineCliPlugins([plugin('start')]),
        reservedTopics: RESERVED_TOPICS,
      }),
    ).toThrow(/built-in/);
  });

  it('lets a CLI package claim its topic without importing it', () => {
    const assembled = assembleCli({
      builtinCommands,
      builtinTopics: builtinTopicsFor(Object.keys(builtinCommands)),
      reservedTopics: RESERVED_TOPICS,
      claimedTopics: { hub: '@nocobase/hub-cli' },
    });
    // Claimed, not registered: the topic has no commands in this run.
    expect(assembled.topics).not.toHaveProperty('hub');
    expect(() =>
      assembleCli({
        builtinCommands,
        builtinTopics: builtinTopicsFor(Object.keys(builtinCommands)),
        plugins: defineCliPlugins([plugin('hub')]),
        reservedTopics: RESERVED_TOPICS,
        claimedTopics: { hub: '@nocobase/hub-cli' },
      }),
    ).toThrow(
      /@nocobase\/app-plugin-hub.*@nocobase\/hub-cli|@nocobase\/hub-cli.*@nocobase\/app-plugin-hub/,
    );
  });

  it('rejects a CLI package claiming a built-in topic', () => {
    expect(() =>
      assembleCli({
        builtinCommands,
        builtinTopics: builtinTopicsFor(Object.keys(builtinCommands)),
        reservedTopics: RESERVED_TOPICS,
        claimedTopics: { plugin: '@acme/plugin-cli' },
      }),
    ).toThrow(/built-in/);
  });

  it('rejects a plugin claiming the app topic', () => {
    expect(() => assemble(plugin('app'))).toThrow(/built-in|this app/);
  });

  it('keeps the built-in names clear of every plugin in this repository', () => {
    const packagesRoot = path.resolve(import.meta.dirname, '..', '..', '..');
    const names = ['plugins', 'examples'].flatMap((directory) =>
      readdirSync(path.join(packagesRoot, directory))
        .filter((name) => name.startsWith('app-plugin-'))
        .map((name) => pluginTopicFor(`@nocobase/${name}`)),
    );

    expect(names).toEqual(
      expect.arrayContaining(['agents', 'i18n', 'scheduler']),
    );
    // These packages back built-in topics and must never claim a CLI of their own.
    const shared = names.filter((name) => RESERVED_TOPICS.includes(name));
    expect(shared.sort()).toEqual(['authorization', 'config']);
    for (const name of shared) {
      const manifest = JSON.parse(
        readFileSync(
          path.join(
            packagesRoot,
            'plugins',
            `app-plugin-${name}`,
            'package.json',
          ),
          'utf8',
        ),
      ) as { nocobase?: { cli?: unknown } };
      expect(manifest.nocobase?.cli).toBeUndefined();
    }
  });
});

describe('definition validation', () => {
  it('derives the topic from the package name', () => {
    expect(pluginTopicFor('@nocobase/app-plugin-scheduler')).toBe('scheduler');
    expect(pluginTopicFor('@acme/app-plugin-audit-log')).toBe('audit-log');
    expect(pluginTopicFor('@acme/app-portal-inventory')).toBe('inventory');
    expect(pluginTopicFor('@nocobase/app-portal-sales')).toBe('sales');
    expect(pluginTopicFor('@acme/app-module-inventory')).toBe(
      'app-module-inventory',
    );
    expect(pluginTopicFor('@acme/reports')).toBe('reports');
  });

  it('drops a -cli suffix from a package that is not an application plugin', () => {
    expect(pluginTopicFor('@nocobase/hub-cli')).toBe('hub');
    expect(pluginTopicFor('@acme/audit-log-cli')).toBe('audit-log');
    // An application plugin keeps its whole name after the prefix, suffix included.
    expect(pluginTopicFor('@acme/app-plugin-audit-cli')).toBe('audit-cli');
    expect(pluginTopicFor('@nocobase/app-plugin-cli-example')).toBe(
      'cli-example',
    );
  });

  it('rejects a declared topic that is not the derived one', () => {
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-scheduler',
        topic: 'schedule',
        commands: { sync: Fake },
      }),
    ).toThrow(/"scheduler"/);
  });

  it('accepts a declared topic that matches', () => {
    expect(
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-scheduler',
        topic: 'scheduler',
        commands: { sync: Fake },
      }).topic,
    ).toBe('scheduler');
  });

  it('rejects a command declared in both commands and devCommands', () => {
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-a',
        commands: { go: Fake },
        devCommands: { go: Fake },
      }),
    ).toThrow(/both commands and devCommands/);
  });

  it('rejects the same plugin registered twice', () => {
    expect(() => defineCliPlugins([plugin('a'), plugin('a')])).toThrow(
      /registered more than once/,
    );
  });

  it('rejects a command that is not an oclif Command', () => {
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-a',
        commands: { go: {} as typeof Command },
      }),
    ).toThrow(/not an oclif Command/);
  });

  it('warns about a plugin declaring neither commands nor hooks', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/app-plugin-a',
        commands: {},
      }),
    ).not.toThrow();
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/neither commands nor hooks/),
    );

    warn.mockRestore();
  });

  it('accepts a plugin contributing hooks alone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const build = defineCliPlugin({
      packageName: '@nocobase/app-plugin-a',
      buildHooks: { beforeBuild: [{ command: ['node', '-e', ''] }] },
    });
    const dev = defineCliPlugin({
      packageName: '@nocobase/app-plugin-b',
      devHooks: { beforeDev: [{ command: ['node', '-e', ''] }] },
    });

    expect(build.commands).toEqual({});
    expect(dev.commands).toEqual({});
    expect(warn).not.toHaveBeenCalled();

    warn.mockRestore();
  });
});

describe('plugin topic root commands', () => {
  it('dispatches a topic root alongside subcommands and excludes development roots from production', () => {
    const plugins = defineCliPlugins([
      defineCliPlugin({
        packageName: '@nocobase/deploy-cli',
        devRootCommand: Fake,
        devCommands: { init: Fake },
      }),
    ]);
    const source = assembleCli({
      builtinCommands: {},
      builtinTopics: {},
      plugins,
    });
    expect(source.commands.deploy).toBe(Fake);
    expect(source.commands['deploy:init']).toBe(Fake);
    expect(source.commandOrigins.deploy).toMatchObject({
      developmentOnly: true,
    });
    expect(
      matchCommandId(
        ['deploy', '--target', 'dev'],
        Object.keys(source.commands),
      ),
    ).toBe('deploy');
    const runtime = assembleCli({
      builtinCommands: {},
      builtinTopics: {},
      plugins,
      deployment: true,
    });
    expect(runtime.commands.deploy).toBeUndefined();
    expect(runtime.topics.deploy).toBeUndefined();
  });
  it('supports a runtime root without subcommands and refuses ambiguous duplicate roots', () => {
    const plugins = defineCliPlugins([
      defineCliPlugin({
        packageName: '@nocobase/example-cli',
        rootCommand: Fake,
      }),
    ]);
    expect(
      assembleCli({
        builtinCommands: {},
        builtinTopics: {},
        plugins,
        deployment: true,
      }).commands.example,
    ).toBe(Fake);
    expect(() =>
      defineCliPlugin({
        packageName: '@nocobase/example-cli',
        rootCommand: Fake,
        devRootCommand: Fake,
      }),
    ).toThrow();
  });

  it('merges extendsTopic subcommands regardless of plugin order and rejects collisions', () => {
    class ProPull extends Fake {}
    const base = defineCliPlugin({
      packageName: '@nocobase/app-plugin-approvals',
      description: 'Approval commands',
      commands: { check: Fake },
    });
    const pro = defineCliPlugin({
      packageName: '@nocobase/app-plugin-approvals-pro',
      extendsTopic: 'approvals',
      topics: { data: 'Data helpers' },
      commands: { pull: ProPull, 'data:options': Fake },
    });

    for (const order of [
      [base, pro],
      [pro, base],
    ]) {
      const assembled = assembleCli({
        builtinCommands: {},
        builtinTopics: {},
        plugins: defineCliPlugins(order),
      });
      expect(assembled.commands['approvals:check']).toBe(Fake);
      expect(assembled.commands['approvals:pull']).toBe(ProPull);
      expect(assembled.commands['approvals:data:options']).toBe(Fake);
      expect(assembled.topics['approvals:data']?.description).toBe(
        'Data helpers',
      );
      expect(assembled.commandOrigins['approvals:pull']?.package).toBe(
        '@nocobase/app-plugin-approvals-pro',
      );
    }

    const colliding = defineCliPlugin({
      packageName: '@nocobase/app-plugin-approvals-pro',
      extendsTopic: 'approvals',
      commands: { check: ProPull },
    });
    expect(() =>
      assembleCli({
        builtinCommands: {},
        builtinTopics: {},
        plugins: defineCliPlugins([base, colliding]),
      }),
    ).toThrow(/approvals check/);
  });

  it('leaves an extension dormant when its owner was not selected for this command', () => {
    const extension = defineCliPlugin({
      packageName: '@nocobase/extra-cli',
      extendsTopic: 'audit',
      commands: { pull: Fake },
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const result = assembleCli({
        builtinCommands: {},
        builtinTopics: {},
        claimedTopics: { audit: '@nocobase/audit-cli' },
        plugins: defineCliPlugins([extension]),
      });
      expect(result.commands).toEqual({});
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it.each(['missing', 'plugin', 'app'])(
    'warns and skips an extension when no plugin owns "%s"',
    (extendsTopic) => {
      const extension = defineCliPlugin({
        packageName: '@nocobase/extra-cli',
        extendsTopic,
        commands: { pull: Fake },
      });
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const result = assembleCli({
          builtinCommands: { 'plugin:list': Fake },
          builtinTopics: { plugin: { description: 'Plugins' } },
          commands: { check: Fake },
          plugins: defineCliPlugins([extension]),
        });
        expect(warn).toHaveBeenCalledWith(
          expect.stringContaining(
            `Skipping CLI plugin @nocobase/extra-cli because no plugin owns topic "${extendsTopic}"`,
          ),
        );
        expect(result.commands).toEqual({
          'plugin:list': Fake,
          'app:check': Fake,
        });
        expect(Object.keys(result.topics)).toEqual(['plugin', 'app']);
      } finally {
        warn.mockRestore();
      }
    },
  );
});
