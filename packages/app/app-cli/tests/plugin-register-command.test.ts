import type { Config } from '@oclif/core';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { runCommand as runPackageManager } from '../src/lib/run-command.ts';
import { loadTestConfig, packageRoot, runCommand } from './helpers.ts';

const created: string[] = [];
const require = createRequire(import.meta.url);
let config: Config;

function moduleDirectory(packageName: string): string {
  return path.dirname(require.resolve(`${packageName}/package.json`));
}

beforeAll(async () => {
  config = await loadTestConfig();
});

afterEach(async () => {
  await Promise.all(
    created
      .splice(0)
      .map((directory) => rm(directory, { force: true, recursive: true })),
  );
});

const AUDIT_LOG_TEMPLATE = `import { auditLogConfig } from '@nocobase/app-plugin-audit-log/server';

// Set values in config.yml (auditLog).
export default auditLogConfig;
`;

async function createAppWithInstalledPlugin({
  client = true,
  server = true,
  skills = true,
  cli = false,
  pluginName = 'audit-log',
  pluginPolicy,
  deprecatedEntries,
  appConfig,
}: {
  client?: boolean;
  server?: boolean;
  cli?: boolean;
  skills?: boolean;
  pluginName?: string;
  pluginPolicy?: string;
  deprecatedEntries?: string[];
  /** The section the plugin declares; its template is written beside the manifest. */
  appConfig?: { namespace: string; configFile: string };
} = {}): Promise<string> {
  const appRoot = await mkdtemp(
    path.join(os.tmpdir(), 'nb3-register-command-'),
  );
  created.push(appRoot);

  await writeFile(
    path.join(appRoot, 'package.json'),
    `${JSON.stringify({ name: 'demo-app', private: true }, null, 2)}\n`,
  );
  await mkdir(path.join(appRoot, 'node_modules'), { recursive: true });
  for (const dependency of ['typescript', 'prettier']) {
    await symlink(
      moduleDirectory(dependency),
      path.join(appRoot, 'node_modules', dependency),
      'junction',
    );
  }

  const pluginRoot = path.join(
    appRoot,
    'node_modules',
    '@nocobase',
    `app-plugin-${pluginName}`,
  );
  await mkdir(pluginRoot, { recursive: true });
  await writeFile(
    path.join(pluginRoot, 'package.json'),
    `${JSON.stringify(
      {
        name: `@nocobase/app-plugin-${pluginName}`,
        version: '1.0.0',
        exports: {
          ...(client ? { './client': './client/index.js' } : {}),
          ...(server ? { './server': './server/index.js' } : {}),
          ...(cli ? { './cli': './cli/index.js' } : {}),
        },
        ...(pluginPolicy === undefined &&
        deprecatedEntries === undefined &&
        appConfig === undefined
          ? {}
          : {
              nocobase: {
                ...(appConfig === undefined ? {} : { appConfig }),
                ...(pluginPolicy === undefined ? {} : { pluginPolicy }),
                ...(deprecatedEntries === undefined
                  ? {}
                  : { deprecatedEntries }),
              },
            }),
      },
      null,
      2,
    )}\n`,
  );
  if (appConfig) {
    const template = path.join(pluginRoot, 'templates', appConfig.configFile);
    await mkdir(path.dirname(template), { recursive: true });
    await writeFile(template, AUDIT_LOG_TEMPLATE);
  }
  if (skills) {
    const skillRoot = path.join(
      pluginRoot,
      'skills',
      'nocobase-app-plugin-audit-log',
    );
    await mkdir(skillRoot, { recursive: true });
    await writeFile(path.join(skillRoot, 'SKILL.md'), '# Audit log\n');
  }

  return appRoot;
}

describe('app plugin register command', () => {
  it('keeps every registration surface unchanged during a dry run', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const manifestPath = path.join(appRoot, 'package.json');
    const originalManifest = await readFile(manifestPath, 'utf8');
    const clientPath = path.join(appRoot, 'client', 'plugins.ts');
    const serverPath = path.join(appRoot, 'server', 'plugins.ts');
    const synchronizedSkillPath = path.join(
      appRoot,
      '.agents',
      'skills',
      'nocobase-app-plugin-audit-log',
      'SKILL.md',
    );

    const result = await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--dry-run',
    ]);

    expect(result.stdout).toContain(
      'Would register @nocobase/app-plugin-audit-log as enabled',
    );
    expect(await readFile(manifestPath, 'utf8')).toBe(originalManifest);
    expect(existsSync(clientPath)).toBe(false);
    expect(existsSync(serverPath)).toBe(false);
    expect(existsSync(synchronizedSkillPath)).toBe(false);
  });

  it('returns structured register and unregister dry-run plans', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const registered = await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--dry-run',
      '--json',
    ]);
    const registerResponse = JSON.parse(registered.stdout) as {
      status: string;
      result: {
        plan: { clientPluginsChanged: boolean; serverPluginsChanged: boolean };
      };
    };
    expect(registerResponse).toMatchObject({
      ok: true,
      command: 'plugin register',
      status: 'success-noop',
    });
    expect(registerResponse.result.plan).toMatchObject({
      clientPluginsChanged: true,
      serverPluginsChanged: true,
    });

    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    // Run outside the application without Vitest's module loader, as a workspace caller does.
    const unregistered = execFileSync(
      process.execPath,
      [
        path.join(packageRoot, 'bin/run.js'),
        'plugin',
        'remove',
        'audit-log',
        '--dir',
        appRoot,
        '--no-install',
        '--dry-run',
        '--json',
      ],
      { cwd: packageRoot, encoding: 'utf8' },
    );
    const unregisterResponse = JSON.parse(unregistered) as {
      result: { skillRemovals: string[]; plan: { removedFrom: string[] } };
    };
    expect(unregisterResponse).toMatchObject({
      ok: true,
      command: 'plugin remove',
      status: 'success-noop',
    });
    expect(unregisterResponse.result.skillRemovals).toEqual([
      'nocobase-app-plugin-audit-log',
    ]);
    expect(unregisterResponse.result.plan.removedFrom).toEqual(
      expect.arrayContaining(['client/plugins.ts', 'server/plugins.ts']),
    );
  });

  it.each([
    ['pnpm', ['add', '--save-prod']],
    ['npm', ['install', '--save-prod']],
    ['yarn', ['add']],
  ] as const)(
    'previews a production dependency installation with %s',
    async (packageManager, installArgs) => {
      const appRoot = await mkdtemp(
        path.join(os.tmpdir(), 'nb3-register-command-'),
      );
      created.push(appRoot);
      await writeFile(
        path.join(appRoot, 'package.json'),
        JSON.stringify({
          name: 'demo-app',
          private: true,
          packageManager: `${packageManager}@1.0.0`,
        }),
      );

      const result = await runCommand(config, 'plugin:register', [
        'audit-log',
        '--dir',
        appRoot,
        '--dry-run',
        '--json',
      ]);

      expect(JSON.parse(result.stdout)).toMatchObject({
        schemaVersion: 1,
        ok: true,
        command: 'plugin register',
        // The preview stops at the install: the plugin's exports decide the rest of the plan.
        status: 'success-noop',
        result: {
          state: 'requires-installation',
          commands: [
            {
              command: packageManager,
              args: [...installArgs, '@nocobase/app-plugin-audit-log'],
            },
          ],
        },
      });
    },
  );

  it('reports idempotent register and unregister operations as JSON no-ops', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const args = ['audit-log', '--dir', appRoot, '--no-install'];
    await runCommand(config, 'plugin:register', args);

    const registered = await runCommand(config, 'plugin:register', [
      ...args,
      '--json',
    ]);
    expect(JSON.parse(registered.stdout)).toMatchObject({
      ok: true,
      command: 'plugin register',
      status: 'success-noop',
    });

    await runCommand(config, 'plugin:remove', args);
    const unregistered = await runCommand(config, 'plugin:remove', [
      ...args,
      '--json',
    ]);
    expect(JSON.parse(unregistered.stdout)).toMatchObject({
      ok: true,
      command: 'plugin remove',
      status: 'success-noop',
    });
  });

  it('removes an orphaned synchronized Skill even when registration is absent', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const skillDirectory = path.join(
      appRoot,
      '.agents',
      'skills',
      'nocobase-app-plugin-audit-log',
    );
    await mkdir(skillDirectory, { recursive: true });
    await writeFile(path.join(skillDirectory, 'SKILL.md'), '# Orphaned\n');

    const result = await runCommand(config, 'plugin:remove', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--json',
    ]);

    expect(JSON.parse(result.stdout)).toMatchObject({
      ok: true,
      command: 'plugin remove',
      status: 'success',
      result: {
        removedSkills: ['nocobase-app-plugin-audit-log'],
      },
    });
    expect(existsSync(skillDirectory)).toBe(false);
  });

  it('returns a structured update dry run and update no-op', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const empty = await runCommand(config, 'plugin:update', [
      '--dir',
      appRoot,
      '--dry-run',
      '--json',
    ]);
    expect(JSON.parse(empty.stdout)).toMatchObject({
      ok: true,
      command: 'plugin update',
      status: 'success-noop',
      result: { packageNames: [], commands: [] },
    });

    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    const planned = await runCommand(config, 'plugin:update', [
      'audit-log',
      '--dir',
      appRoot,
      '--dry-run',
      '--json',
    ]);
    expect(JSON.parse(planned.stdout)).toMatchObject({
      ok: true,
      command: 'plugin update',
      status: 'success-noop',
      result: {
        mode: 'dry-run',
        packageNames: ['@nocobase/app-plugin-audit-log'],
        commands: [
          {
            command: 'pnpm',
            args: ['update', '@nocobase/app-plugin-audit-log'],
          },
        ],
      },
    });
  });

  it('inspects a consistent registration without writing it', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    const manifestBefore = await readFile(
      path.join(appRoot, 'package.json'),
      'utf8',
    );

    const inspected = await runCommand(config, 'plugin:inspect', [
      'audit-log',
      '--dir',
      appRoot,
      '--json',
    ]);
    const response = JSON.parse(inspected.stdout) as {
      result: {
        issues: unknown[];
        composition: {
          client: { registered: boolean };
          server: { registered: boolean };
        };
        skills: { contentMatches: boolean };
      };
    };
    expect(response).toMatchObject({
      ok: true,
      command: 'plugin inspect',
      status: 'success',
    });
    expect(response.result.issues).toEqual([]);
    expect(response.result.composition.client.registered).toBe(true);
    expect(response.result.composition.server.registered).toBe(true);
    expect(response.result.skills.contentMatches).toBe(true);
    expect(await readFile(path.join(appRoot, 'package.json'), 'utf8')).toBe(
      manifestBefore,
    );
  });

  it('reports where the plugin comes from, in a source checkout and in a deployment', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const packageName = '@nocobase/app-plugin-audit-log';
    const manifestPath = path.join(appRoot, 'package.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as object;
    const source = async (changes: object) => {
      await writeFile(
        manifestPath,
        JSON.stringify({ ...manifest, ...changes }),
      );
      const { stdout } = await runCommand(config, 'plugin:inspect', [
        'audit-log',
        '--dir',
        appRoot,
        '--json',
      ]);
      return (JSON.parse(stdout) as { result: { plugin: { source: string } } })
        .result.plugin.source;
    };
    const builtAt = '2026-12-22T00:00:00.000Z';

    expect(await source({})).toBe('official');
    expect(
      await source({
        nocobase: { builtAt, pluginSources: { [packageName]: 'custom' } },
      }),
    ).toBe('custom');
    expect(await source({ nocobase: { builtAt } })).toBe('unknown');
  });

  it('reports inconsistent runtime composition and stale Skills without writing', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    const manifestPath = path.join(appRoot, 'package.json');
    await writeFile(
      path.join(
        appRoot,
        '.agents',
        'skills',
        'nocobase-app-plugin-audit-log',
        'SKILL.md',
      ),
      '# Locally changed\n',
    );
    const before = await readFile(manifestPath, 'utf8');

    const inspected = await runCommand(config, 'plugin:inspect', [
      'audit-log',
      '--dir',
      appRoot,
      '--json',
    ]);
    const response = JSON.parse(inspected.stdout) as {
      result: {
        consistent: boolean;
        issues: Array<{ code: string }>;
        suggestions: Array<{ command: string; args: string[] }>;
      };
    };
    expect(response.result.consistent).toBe(false);
    expect(response.result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(['SKILLS_OUT_OF_DATE']),
    );
    // The full package name through `--package`, not the compatibility `--plugin` that `skills sync` steers away from.
    expect(response.result.suggestions).toContainEqual({
      command: 'pnpm',
      args: [
        'nocobase',
        'skills',
        'sync',
        '--package',
        '@nocobase/app-plugin-audit-log',
        '--dir',
        appRoot,
      ],
    });
    expect(await readFile(manifestPath, 'utf8')).toBe(before);
  });

  it('registers several plugins in the order given', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const second = path.join(
      appRoot,
      'node_modules',
      '@nocobase',
      'app-plugin-knowledge',
    );
    await mkdir(second, { recursive: true });
    await writeFile(
      path.join(second, 'package.json'),
      JSON.stringify({
        name: '@nocobase/app-plugin-knowledge',
        version: '1.0.0',
        exports: { './server': './server/index.js' },
      }),
    );

    const result = await runCommand(config, 'plugin:register', [
      'audit-log',
      'knowledge',
      '--dir',
      appRoot,
      '--no-install',
      '--no-skills',
      '--json',
    ]);
    const response = JSON.parse(result.stdout) as {
      status: string;
      result: { plugins: Array<{ packageName: string; mode: string }> };
    };
    expect(response.status).toBe('success');
    expect(
      response.result.plugins.map(({ packageName, mode }) => [
        packageName,
        mode,
      ]),
    ).toEqual([
      ['@nocobase/app-plugin-audit-log', 'register'],
      ['@nocobase/app-plugin-knowledge', 'register'],
    ]);
    const manifest = JSON.parse(
      await readFile(path.join(appRoot, 'package.json'), 'utf8'),
    ) as { dependencies: Record<string, string> };
    expect(Object.keys(manifest.dependencies)).toEqual(
      expect.arrayContaining([
        '@nocobase/app-plugin-audit-log',
        '@nocobase/app-plugin-knowledge',
      ]),
    );
    const server = await readFile(
      path.join(appRoot, 'server', 'plugins.ts'),
      'utf8',
    );
    expect(server.indexOf('app-plugin-audit-log')).toBeLessThan(
      server.indexOf('app-plugin-knowledge'),
    );
  });

  it('refuses to enable a plugin whose required plugins are not registered, unless the command names them', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const knowledge = path.join(
      appRoot,
      'node_modules',
      '@nocobase',
      'app-plugin-knowledge',
    );
    await mkdir(knowledge, { recursive: true });
    await writeFile(
      path.join(knowledge, 'package.json'),
      JSON.stringify({
        name: '@nocobase/app-plugin-knowledge',
        version: '1.0.0',
        exports: { './server': './server/index.js' },
        peerDependencies: {
          '@nocobase/app-plugin-audit-log': '*',
          '@nocobase/app-plugin-agents': '*',
        },
        peerDependenciesMeta: {
          '@nocobase/app-plugin-agents': { optional: true },
        },
      }),
    );
    const previousExitCode = process.exitCode;
    let refused: string;
    try {
      ({ stdout: refused } = await runCommand(config, 'plugin:register', [
        'knowledge',
        '--dir',
        appRoot,
        '--no-install',
        '--no-skills',
        '--json',
      ]));
    } finally {
      process.exitCode = previousExitCode;
    }
    expect(JSON.parse(refused)).toMatchObject({
      ok: false,
      error: {
        code: 'PLUGIN_REQUIREMENT_MISSING',
        message: expect.stringContaining(
          'requires @nocobase/app-plugin-audit-log, which is not registered; nothing was registered.',
        ),
      },
    });
    expect(
      JSON.parse(await readFile(path.join(appRoot, 'package.json'), 'utf8'))
        .dependencies ?? {},
    ).not.toHaveProperty('@nocobase/app-plugin-knowledge');

    // The optional peer is never required; the required one may follow in the same command.
    const { stdout } = await runCommand(config, 'plugin:register', [
      'knowledge',
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--no-skills',
      '--json',
    ]);
    expect(JSON.parse(stdout)).toMatchObject({ ok: true, status: 'success' });
  });

  it('requires the plugins a plugin depends on, and counts a declared Skills-only plugin as enabled', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const install = async (name: string, manifest: Record<string, unknown>) => {
      const directory = path.join(appRoot, 'node_modules', '@nocobase', name);
      await mkdir(directory, { recursive: true });
      await writeFile(
        path.join(directory, 'package.json'),
        JSON.stringify({
          name: `@nocobase/${name}`,
          version: '1.0.0',
          ...manifest,
        }),
      );
    };
    await install('app-plugin-reports', {
      exports: { './server': './server/index.js' },
      dependencies: { '@nocobase/app-plugin-audit-log': '^1.0.0' },
      peerDependencies: { '@nocobase/app-plugin-print': '*' },
    });
    // Ships only Skills: no entry to register, enabled by being declared.
    await install('app-plugin-print', { exports: { './client': null } });
    const run = async (...names: string[]) => {
      const previousExitCode = process.exitCode;
      try {
        const { stdout } = await runCommand(config, 'plugin:register', [
          ...names,
          '--dir',
          appRoot,
          '--no-install',
          '--no-skills',
          '--json',
        ]);
        return JSON.parse(stdout) as {
          ok: boolean;
          error?: { code: string; message: string };
        };
      } finally {
        process.exitCode = previousExitCode;
      }
    };

    const refused = await run('reports');
    expect(refused).toMatchObject({
      ok: false,
      error: { code: 'PLUGIN_REQUIREMENT_MISSING' },
    });
    expect(refused.error?.message).toContain(
      'requires @nocobase/app-plugin-audit-log, @nocobase/app-plugin-print, which are not registered',
    );

    const manifestPath = path.join(appRoot, 'package.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    await writeFile(
      manifestPath,
      JSON.stringify({
        ...manifest,
        dependencies: { '@nocobase/app-plugin-print': '^1.0.0' },
      }),
    );
    expect(await run('audit-log', 'reports')).toMatchObject({ ok: true });
  });

  it('keeps what it registered when a later plugin fails, and checks every name before writing', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const previousExitCode = process.exitCode;
    let stdout: string;
    let invalid: string;
    try {
      ({ stdout: invalid } = await runCommand(config, 'plugin:register', [
        'audit-log',
        'Not A Name',
        '--dir',
        appRoot,
        '--no-install',
        '--no-skills',
        '--json',
      ]));
      expect(
        JSON.parse(await readFile(path.join(appRoot, 'package.json'), 'utf8'))
          .dependencies ?? {},
      ).not.toHaveProperty('@nocobase/app-plugin-audit-log');
      ({ stdout } = await runCommand(config, 'plugin:register', [
        'audit-log',
        'not-installed',
        'knowledge',
        '--dir',
        appRoot,
        '--no-install',
        '--no-skills',
        '--json',
      ]));
    } finally {
      process.exitCode = previousExitCode;
    }
    expect(JSON.parse(invalid)).toMatchObject({ ok: false });
    const response = JSON.parse(stdout) as {
      ok: boolean;
      error: {
        code: string;
        message: string;
        details: {
          registered: Array<{ packageName: string }>;
          failed: string;
          skipped: string[];
        };
      };
    };
    expect(response.ok).toBe(false);
    expect(response.error.code).toBe('PLUGIN_NOT_INSTALLED');
    expect(response.error.message).toContain(
      'Registering stopped at @nocobase/app-plugin-not-installed after registering @nocobase/app-plugin-audit-log',
    );
    expect(response.error.details).toMatchObject({
      registered: [{ packageName: '@nocobase/app-plugin-audit-log' }],
      failed: '@nocobase/app-plugin-not-installed',
      skipped: ['@nocobase/app-plugin-knowledge'],
    });
    expect(
      JSON.parse(await readFile(path.join(appRoot, 'package.json'), 'utf8'))
        .dependencies,
    ).toHaveProperty('@nocobase/app-plugin-audit-log');
  });

  it('reports a plugin registered on only one of its Client and Server sides', async () => {
    const appRoot = await createAppWithInstalledPlugin({ client: false });
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    // The package gains a client entry the application never registered.
    const manifestPath = path.join(
      appRoot,
      'node_modules',
      '@nocobase',
      'app-plugin-audit-log',
      'package.json',
    );
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as {
      exports: Record<string, string>;
    };
    manifest.exports['./client'] = './client/index.js';
    await writeFile(manifestPath, JSON.stringify(manifest));

    const inspected = await runCommand(config, 'plugin:inspect', [
      'audit-log',
      '--dir',
      appRoot,
      '--json',
    ]);
    const response = JSON.parse(inspected.stdout) as {
      result: {
        state: string;
        issues: Array<{ code: string; severity: string }>;
        suggestions: Array<{ command: string; args: string[] }>;
      };
    };
    expect(response.result.state).toBe('inconsistent');
    expect(response.result.issues).toContainEqual(
      expect.objectContaining({
        code: 'PARTIALLY_REGISTERED',
        severity: 'error',
      }),
    );
    expect(response.result.suggestions).toContainEqual({
      command: 'pnpm',
      args: [
        'nocobase',
        'plugin',
        'register',
        'audit-log',
        '--no-install',
        '--dir',
        appRoot,
      ],
    });
  });

  it('neither writes nor requires a deprecated entry, and accepts an application that still registers it', async () => {
    const appRoot = await createAppWithInstalledPlugin({
      cli: true,
      deprecatedEntries: ['cli'],
    });
    const cliPluginsPath = path.join(appRoot, 'cli', 'plugins.ts');
    const registered = await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    expect(registered.stdout).toContain(
      "cli/plugins.ts: skipped, this plugin's entry is deprecated",
    );
    expect(existsSync(cliPluginsPath)).toBe(false);

    const inspect = async () =>
      (
        JSON.parse(
          (
            await runCommand(config, 'plugin:inspect', [
              'audit-log',
              '--dir',
              appRoot,
              '--json',
            ])
          ).stdout,
        ) as {
          result: {
            state: string;
            consistent: boolean;
            issues: unknown[];
            plugin: { deprecatedEntries: string[] };
            composition: { cli: { registered: boolean } };
          };
        }
      ).result;
    expect(await inspect()).toMatchObject({
      state: 'registered',
      issues: [],
      plugin: { deprecatedEntries: ['cli'] },
      composition: { cli: { registered: false } },
    });

    // An application that registered the entry before it was deprecated keeps it and stays consistent.
    const manifestPath = path.join(
      appRoot,
      'node_modules',
      '@nocobase',
      'app-plugin-audit-log',
      'package.json',
    );
    const manifest = await readFile(manifestPath, 'utf8');
    const legacy = JSON.parse(manifest) as { nocobase?: unknown };
    delete legacy.nocobase;
    await writeFile(manifestPath, JSON.stringify(legacy));
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    await writeFile(manifestPath, manifest);
    const legacyCliPlugins = await readFile(cliPluginsPath, 'utf8');
    expect(legacyCliPlugins).toContain('@nocobase/app-plugin-audit-log/cli');
    expect(await inspect()).toMatchObject({
      state: 'registered',
      issues: [],
      composition: { cli: { registered: true } },
    });
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    expect(await readFile(cliPluginsPath, 'utf8')).toBe(legacyCliPlugins);
  });

  it('reports a Skills-only plugin in dependencies as registered', async () => {
    const appRoot = await createAppWithInstalledPlugin({
      client: false,
      server: false,
    });
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);

    const inspected = await runCommand(config, 'plugin:inspect', [
      'audit-log',
      '--dir',
      appRoot,
      '--json',
    ]);
    const response = JSON.parse(inspected.stdout) as {
      result: {
        state: string;
        registration: { enabled: boolean; skillsOnly: boolean };
        dependency: { field: string };
      };
    };
    expect(response.result.dependency.field).toBe('dependencies');
    expect(response.result.state).toBe('registered');
    expect(response.result.registration).toEqual({
      enabled: false,
      skillsOnly: true,
    });
  });

  it('suggests commands that target the same workspace application the inspection did', async () => {
    // The form the repository's own Skills use, against a workspace of its own: the real repository's `packages/` holds
    // other tests' temporary applications while they run, and the workspace scan would read them mid-write.
    const repositoryRoot = await mkdtemp(
      path.join(os.tmpdir(), 'nb3-inspect-workspace-'),
    );
    created.push(repositoryRoot);
    const hub = path.join(
      repositoryRoot,
      'packages',
      'templates',
      'app-template-hub',
    );
    await mkdir(hub, { recursive: true });
    await writeFile(
      path.join(hub, 'package.json'),
      `${JSON.stringify({ name: '@nocobase/app-template-hub', private: true })}\n`,
    );
    const inspected = await runCommand(config, 'plugin:inspect', [
      'not-installed',
      '--workspace-root',
      repositoryRoot,
      '--app',
      'app-template-hub',
      '--json',
    ]);
    const response = JSON.parse(inspected.stdout) as {
      result: { suggestions: Array<{ command: string; args: string[] }> };
    };
    expect(response.result.suggestions).toEqual([
      {
        command: 'pnpm',
        args: [
          'nocobase',
          'plugin',
          'register',
          'not-installed',
          '--workspace-root',
          repositoryRoot,
          '--app',
          'app-template-hub',
        ],
      },
    ]);
  });

  it('does not report stale Skills when an uninstalled plugin cannot be inspected', async () => {
    const appRoot = await createAppWithInstalledPlugin();

    const inspected = await runCommand(config, 'plugin:inspect', [
      'not-installed',
      '--dir',
      appRoot,
      '--json',
    ]);
    const response = JSON.parse(inspected.stdout) as {
      result: {
        issues: Array<{ code: string }>;
        skills: { checked: boolean; reason?: string };
        suggestions: Array<{ command: string; args: string[] }>;
      };
    };

    expect(response.result.skills).toMatchObject({
      checked: false,
      reason: 'plugin-not-installed',
    });
    expect(response.result.issues.map(({ code }) => code)).toEqual([
      'PLUGIN_NOT_INSTALLED',
      'DEPENDENCY_MISSING',
    ]);
    // A suggestion is a command that exists and targets the same App the inspection did.
    expect(response.result.suggestions).toEqual([
      {
        command: 'pnpm',
        args: [
          'nocobase',
          'plugin',
          'register',
          'not-installed',
          '--dir',
          appRoot,
        ],
      },
    ]);
  });

  it.each([
    ['client-only', { client: true, server: false }, true, false],
    ['server-only', { client: false, server: true }, false, true],
    ['full-stack', { client: true, server: true }, true, true],
  ] as const)(
    'registers a %s plugin only in the composition roots it exports',
    async (_name, plugin, clientExpected, serverExpected) => {
      const appRoot = await createAppWithInstalledPlugin(plugin);

      await runCommand(config, 'plugin:register', [
        'audit-log',
        '--dir',
        appRoot,
        '--no-install',
      ]);

      const manifest = JSON.parse(
        await readFile(path.join(appRoot, 'package.json'), 'utf8'),
      ) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        nocobase?: { plugins?: Record<string, { enabled: boolean }> };
      };
      expect(manifest.dependencies).toEqual({
        '@nocobase/app-plugin-audit-log': '^1.0.0',
      });
      expect(manifest.devDependencies).toBeUndefined();
      expect(manifest.nocobase?.plugins).toBeUndefined();
      expect(existsSync(path.join(appRoot, 'client', 'plugins.ts'))).toBe(
        clientExpected,
      );
      expect(existsSync(path.join(appRoot, 'server', 'plugins.ts'))).toBe(
        serverExpected,
      );
      expect(
        existsSync(
          path.join(
            appRoot,
            '.agents',
            'skills',
            'nocobase-app-plugin-audit-log',
            'SKILL.md',
          ),
        ),
      ).toBe(true);
    },
  );

  it.each([
    ['development only', undefined, '~1.0.0', '~1.0.0'],
    ['matching duplicate', '^1.0.0', '^1.0.0', '^1.0.0'],
    ['stale development duplicate', '^2.0.0', '^1.0.0', '^2.0.0'],
  ] as const)(
    'repairs %s declarations without installing or changing the declared range',
    async (_name, productionRange, developmentRange, expectedRange) => {
      const appRoot = await createAppWithInstalledPlugin();
      const manifestPath = path.join(appRoot, 'package.json');
      const packageName = '@nocobase/app-plugin-audit-log';
      const original = JSON.stringify({
        name: 'demo-app',
        dependencies: {
          ...(productionRange ? { [packageName]: productionRange } : {}),
          'other-runtime': '^1.0.0',
        },
        devDependencies: {
          [packageName]: developmentRange,
          'other-tool': '^1.0.0',
        },
      });
      await writeFile(manifestPath, original);
      const args = ['audit-log', '--dir', appRoot, '--no-install'];

      await runCommand(config, 'plugin:register', [...args, '--dry-run']);
      expect(await readFile(manifestPath, 'utf8')).toBe(original);

      await runCommand(config, 'plugin:register', args);
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as {
        dependencies: Record<string, string>;
        devDependencies: Record<string, string>;
      };
      expect(manifest.dependencies).toEqual({
        [packageName]: expectedRange,
        'other-runtime': '^1.0.0',
      });
      expect(manifest.devDependencies).toEqual({ 'other-tool': '^1.0.0' });
      const repeated = await runCommand(config, 'plugin:register', args);
      expect(repeated.stdout).toContain('is already registered');
    },
  );

  it.each(['npm', 'pnpm'] as const)(
    'migrates an installed development plugin with %s and synchronizes its lockfile',
    async (packageManager) => {
      const appRoot = await mkdtemp(
        path.join(os.tmpdir(), 'nb3-register-install-'),
      );
      created.push(appRoot);
      const packageName = '@nocobase/app-plugin-audit-log';
      const range = 'file:vendor/audit-log';
      const vendorRoot = path.join(appRoot, 'vendor', 'audit-log');
      await mkdir(vendorRoot, { recursive: true });
      await writeFile(
        path.join(vendorRoot, 'package.json'),
        JSON.stringify({ name: packageName, version: '1.0.0' }),
      );
      await writeFile(
        path.join(appRoot, 'package.json'),
        JSON.stringify({
          name: 'demo-app',
          private: true,
          ...(packageManager === 'npm' ? { packageManager: 'npm@11.0.0' } : {}),
        }),
      );
      await writeFile(
        path.join(appRoot, '.npmrc'),
        'audit=false\nfund=false\nignore-scripts=true\noffline=true\n',
      );
      await runPackageManager(
        packageManager,
        [
          packageManager === 'npm' ? 'install' : 'add',
          '--save-dev',
          `${packageName}@${range}`,
        ],
        { cwd: appRoot },
      );

      const result = await runCommand(config, 'plugin:register', [
        'audit-log',
        '--dir',
        appRoot,
        '--json',
      ]);
      expect(JSON.parse(result.stdout)).toMatchObject({ ok: true });
      const manifest = JSON.parse(
        await readFile(path.join(appRoot, 'package.json'), 'utf8'),
      ) as {
        dependencies: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      expect(manifest.dependencies).toEqual({ [packageName]: range });
      expect(manifest.devDependencies?.[packageName]).toBeUndefined();

      if (packageManager === 'npm') {
        const lockfile = JSON.parse(
          await readFile(path.join(appRoot, 'package-lock.json'), 'utf8'),
        ) as {
          packages: Record<
            string,
            {
              dependencies?: Record<string, string>;
              devDependencies?: Record<string, string>;
            }
          >;
        };
        expect(lockfile.packages['']?.dependencies).toEqual({
          [packageName]: range,
        });
        expect(lockfile.packages['']?.devDependencies).toBeUndefined();
      } else {
        const lockfile = await readFile(
          path.join(appRoot, 'pnpm-lock.yaml'),
          'utf8',
        );
        expect(lockfile).toContain('dependencies:');
        expect(lockfile).not.toContain('devDependencies:');
        expect(lockfile).toContain(`specifier: ${range}`);
        await runPackageManager('pnpm', ['install', '--frozen-lockfile'], {
          cwd: appRoot,
        });
      }

      await runCommand(config, 'plugin:unregister', [
        'audit-log',
        '--dir',
        appRoot,
      ]);
      const retained = JSON.parse(
        await readFile(path.join(appRoot, 'package.json'), 'utf8'),
      );
      expect(retained.devDependencies?.[packageName]).toBe(range);
      expect(retained.dependencies?.[packageName]).toBeUndefined();
      if (packageManager === 'pnpm')
        await runPackageManager('pnpm', ['install', '--frozen-lockfile'], {
          cwd: appRoot,
        });
      else
        expect(
          JSON.parse(
            await readFile(path.join(appRoot, 'package-lock.json'), 'utf8'),
          ).packages[''].devDependencies[packageName],
        ).toBe(range);
    },
    30_000,
  );

  it('installs a disabled plugin without metadata or runtime entries', async () => {
    const appRoot = await createAppWithInstalledPlugin();

    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--disabled',
    ]);

    const manifest = JSON.parse(
      await readFile(path.join(appRoot, 'package.json'), 'utf8'),
    ) as {
      devDependencies?: Record<string, string>;
      nocobase?: { plugins?: Record<string, { enabled: boolean }> };
    };
    expect(manifest.devDependencies).toEqual({
      '@nocobase/app-plugin-audit-log': '^1.0.0',
    });
    expect(manifest.nocobase?.plugins).toBeUndefined();
    expect(existsSync(path.join(appRoot, 'client', 'plugins.ts'))).toBe(false);
    expect(existsSync(path.join(appRoot, 'server', 'plugins.ts'))).toBe(false);
  });

  it('keeps the plugin and its Skills after removing the runtime entries', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const pkg = '@nocobase/app-plugin-audit-log';
    const args = [pkg, '--dir', appRoot, '--no-install'];
    const manifest = async () =>
      JSON.parse(await readFile(path.join(appRoot, 'package.json'), 'utf8'));
    await runCommand(config, 'plugin:register', [...args, '--disabled']);
    expect((await manifest()).devDependencies[pkg]).toBe('^1.0.0');
    await runCommand(config, 'plugin:register', args);
    expect((await manifest()).dependencies[pkg]).toBe('^1.0.0');
    const consumer = path.join(appRoot, 'server', 'consumer.ts');
    await writeFile(consumer, `export {default} from '${pkg}/server';`);
    await expect(runCommand(config, 'plugin:unregister', args)).rejects.toThrow(
      'server/consumer.ts',
    );
    expect((await manifest()).dependencies[pkg]).toBe('^1.0.0');
    await rm(consumer);
    await runCommand(config, 'plugin:unregister', args);
    expect((await manifest()).devDependencies[pkg]).toBe('^1.0.0');
    expect((await manifest()).dependencies[pkg]).toBeUndefined();
    for (const side of ['server', 'client'])
      expect(
        await readFile(path.join(appRoot, side, 'plugins.ts'), 'utf8'),
      ).not.toContain(pkg);
    expect(
      existsSync(
        path.join(
          appRoot,
          '.agents/skills/nocobase-app-plugin-audit-log/SKILL.md',
        ),
      ),
    ).toBe(true);
    await runCommand(config, 'plugin:register', args);
    expect((await manifest()).dependencies[pkg]).toBe('^1.0.0');
  });

  it('skips Skill synchronization when --no-skills is explicit', async () => {
    const appRoot = await createAppWithInstalledPlugin();

    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--no-skills',
    ]);

    expect(existsSync(path.join(appRoot, '.agents', 'skills'))).toBe(false);
  });

  it('is idempotent after registration and unregisters every owned surface', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const args = ['audit-log', '--dir', appRoot, '--no-install'];

    await runCommand(config, 'plugin:register', args);
    const manifestPath = path.join(appRoot, 'package.json');
    const clientPath = path.join(appRoot, 'client', 'plugins.ts');
    const serverPath = path.join(appRoot, 'server', 'plugins.ts');
    const before = await Promise.all(
      [manifestPath, clientPath, serverPath].map((file) =>
        readFile(file, 'utf8'),
      ),
    );

    const repeated = await runCommand(config, 'plugin:register', args);
    expect(repeated.stdout).toContain('is already registered');
    await expect(
      Promise.all(
        [manifestPath, clientPath, serverPath].map((file) =>
          readFile(file, 'utf8'),
        ),
      ),
    ).resolves.toEqual(before);

    // Like unregister, remove refuses while the application's own code still imports the plugin.
    const consumer = path.join(appRoot, 'client', 'consumer.ts');
    await writeFile(
      consumer,
      `export * from '@nocobase/app-plugin-audit-log/client';`,
    );
    await expect(runCommand(config, 'plugin:remove', args)).rejects.toThrow(
      'client/consumer.ts',
    );
    await rm(consumer);

    await runCommand(config, 'plugin:remove', args);
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as {
      dependencies?: Record<string, string>;
      nocobase?: { plugins?: Record<string, unknown> };
    };
    expect(manifest.dependencies).toEqual({});
    expect(manifest.nocobase?.plugins).toBeUndefined();
    expect(await readFile(clientPath, 'utf8')).not.toContain('audit-log');
    expect(await readFile(serverPath, 'utf8')).not.toContain('audit-log');
    expect(existsSync(path.join(appRoot, '.agents', 'skills'))).toBe(true);
    expect(
      existsSync(
        path.join(
          appRoot,
          '.agents',
          'skills',
          'nocobase-app-plugin-audit-log',
        ),
      ),
    ).toBe(false);
  });

  it('keeps every registered surface unchanged during unregister dry-run', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const args = ['audit-log', '--dir', appRoot, '--no-install'];
    await runCommand(config, 'plugin:register', args);
    const paths = [
      path.join(appRoot, 'package.json'),
      path.join(appRoot, 'client', 'plugins.ts'),
      path.join(appRoot, 'server', 'plugins.ts'),
      path.join(
        appRoot,
        '.agents',
        'skills',
        'nocobase-app-plugin-audit-log',
        'SKILL.md',
      ),
    ];
    const before = await Promise.all(
      paths.map((file) => readFile(file, 'utf8')),
    );

    const result = await runCommand(config, 'plugin:remove', [
      ...args,
      '--dry-run',
    ]);

    expect(result.stdout).toContain('Would remove');
    await expect(
      Promise.all(paths.map((file) => readFile(file, 'utf8'))),
    ).resolves.toEqual(before);
  });

  it('updates plugin-owned Skills explicitly without touching app-owned Skills', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const args = ['audit-log', '--dir', appRoot, '--no-install'];
    await runCommand(config, 'plugin:register', args);

    const installedSkill = path.join(
      appRoot,
      'node_modules',
      '@nocobase',
      'app-plugin-audit-log',
      'skills',
      'nocobase-app-plugin-audit-log',
      'SKILL.md',
    );
    const synchronizedSkill = path.join(
      appRoot,
      '.agents',
      'skills',
      'nocobase-app-plugin-audit-log',
      'SKILL.md',
    );
    const appSkill = path.join(
      appRoot,
      '.agents',
      'skills',
      'my-app-skill',
      'SKILL.md',
    );
    await writeFile(installedSkill, '# Updated upstream\n');
    await mkdir(path.dirname(appSkill), { recursive: true });
    await writeFile(appSkill, '# App owned\n');

    const dryRun = await runCommand(config, 'skills:sync', [
      '--dir',
      appRoot,
      '--plugin',
      'audit-log',
      '--dry-run',
      '--json',
    ]);
    const response = JSON.parse(dryRun.stdout) as {
      schemaVersion: number;
      ok: boolean;
      command: string;
      status: string;
      result: {
        dryRun: boolean;
        copies: Array<{ skillName: string }>;
      };
    };
    expect(response).toMatchObject({
      schemaVersion: 1,
      ok: true,
      command: 'skills sync',
      status: 'success-noop',
    });
    expect(response.result.dryRun).toBe(true);
    expect(response.result.copies).toEqual([
      expect.objectContaining({
        skillName: 'nocobase-app-plugin-audit-log',
      }),
    ]);
    expect(await readFile(synchronizedSkill, 'utf8')).toBe('# Audit log\n');

    await runCommand(config, 'skills:sync', [
      '--dir',
      appRoot,
      '--plugin',
      'audit-log',
    ]);
    expect(await readFile(synchronizedSkill, 'utf8')).toBe(
      '# Updated upstream\n',
    );
    expect(await readFile(appSkill, 'utf8')).toBe('# App owned\n');
  });

  it.each([
    { scope: 'all registered plugins', flags: [] },
    {
      scope: 'one full package name',
      flags: ['--package', '@nocobase/app-plugin-audit-log'],
    },
  ])('synchronizes $scope through the general command', async ({ flags }) => {
    const appRoot = await createAppWithInstalledPlugin();
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);

    const synchronized = await runCommand(config, 'skills:sync', [
      '--dir',
      appRoot,
      ...flags,
      '--dry-run',
      '--json',
    ]);

    expect(JSON.parse(synchronized.stdout)).toMatchObject({
      schemaVersion: 1,
      ok: true,
      command: 'skills sync',
      status: 'success-noop',
      result: {
        dryRun: true,
        copies: [
          {
            packageName: '@nocobase/app-plugin-audit-log',
            skillName: 'nocobase-app-plugin-audit-log',
          },
        ],
      },
    });
  });

  it('prints one JSON error document on stdout when Skills synchronization fails', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const lines: string[] = [];
    const errors: string[] = [];
    const originalLog = console.log;
    const originalError = console.error;
    const originalExitCode = process.exitCode;
    console.log = (...args: unknown[]): void => {
      lines.push(args.map((argument) => String(argument)).join(' '));
    };
    console.error = (...args: unknown[]): void => {
      errors.push(args.map((argument) => String(argument)).join(' '));
    };

    try {
      await expect(
        config.runCommand('skills:sync', [
          '--dir',
          appRoot,
          '--plugin',
          'missing',
          '--dry-run',
          '--json',
        ]),
      ).resolves.toBeUndefined();
      expect(process.exitCode).toBe(1);
    } finally {
      console.log = originalLog;
      console.error = originalError;
      process.exitCode = originalExitCode;
    }

    expect(errors).toEqual([]);
    expect(lines).toHaveLength(1);
    const response = JSON.parse(lines[0]) as {
      schemaVersion: number;
      ok: boolean;
      command: string;
      status: string;
      error: {
        code: string;
        message: string;
        suggestions: { message: string }[];
      };
    };
    expect(response).toMatchObject({
      schemaVersion: 1,
      ok: false,
      command: 'skills sync',
      status: 'failure',
      error: {
        code: 'PLUGIN_NOT_INSTALLED',
        message: expect.any(String),
        suggestions: [
          {
            message:
              'Run the App package manager install, then retry the sync.',
          },
        ],
      },
    });
  });

  it('reports a --json failure with its code and suggestion, and exits 1', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const previousExitCode = process.exitCode;
    let exitCode: typeof process.exitCode;
    let stdout: string;
    try {
      ({ stdout } = await runCommand(config, 'plugin:register', [
        'not-installed',
        '--dir',
        appRoot,
        '--no-install',
        '--json',
      ]));
      exitCode = process.exitCode;
    } finally {
      process.exitCode = previousExitCode;
    }

    expect(JSON.parse(stdout)).toEqual({
      schemaVersion: 1,
      ok: false,
      command: 'plugin register',
      status: 'failure',
      error: {
        code: 'PLUGIN_NOT_INSTALLED',
        message: `@nocobase/app-plugin-not-installed is not installed in ${appRoot} and --no-install was given.`,
        suggestions: [{ message: 'Install dependencies and retry.' }],
      },
      warnings: [],
    });
    expect(exitCode).toBe(1);
  });

  it('reports invalid usage under --json with exit code 2', async () => {
    const previousExitCode = process.exitCode;
    let exitCode: typeof process.exitCode;
    let stdout: string;
    try {
      ({ stdout } = await runCommand(config, 'skills:sync', [
        '--package',
        '@nocobase/app-skills',
        '--plugin',
        'audit-log',
        '--json',
      ]));
      exitCode = process.exitCode;
    } finally {
      process.exitCode = previousExitCode;
    }

    expect(JSON.parse(stdout)).toMatchObject({
      ok: false,
      command: 'skills sync',
      status: 'failure',
    });
    expect(exitCode).toBe(2);
  });

  it('keeps the package manager exit code when an install fails', async () => {
    const appRoot = await mkdtemp(
      path.join(os.tmpdir(), 'nb3-register-command-'),
    );
    created.push(appRoot);
    await writeFile(
      path.join(appRoot, 'package.json'),
      JSON.stringify({ name: 'demo-app', packageManager: 'pnpm@11.0.0' }),
    );
    const binRoot = path.join(appRoot, 'fake-bin');
    await mkdir(binRoot, { recursive: true });
    await writeFile(path.join(binRoot, 'pnpm'), '#!/bin/sh\nexit 17\n');
    await chmod(path.join(binRoot, 'pnpm'), 0o755);
    const previousPath = process.env.PATH;
    process.env.PATH = `${binRoot}${path.delimiter}${previousPath ?? ''}`;
    try {
      await expect(
        runCommand(config, 'plugin:register', ['audit-log', '--dir', appRoot]),
      ).rejects.toMatchObject({
        message: 'pnpm exited with code 17. Nothing was registered.',
        errorCode: 'PLUGIN_COMMAND_FAILED',
        oclif: { exit: 17 },
      });
    } finally {
      process.env.PATH = previousPath;
    }
  });

  it('unregisters as a partial success, with an issue and a warning, when the package manager fails', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    const manifestPath = path.join(appRoot, 'package.json');
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<
      string,
      unknown
    >;
    await writeFile(
      manifestPath,
      JSON.stringify({ ...manifest, packageManager: 'pnpm@11.0.0' }),
    );
    const binRoot = path.join(appRoot, 'fake-bin');
    await mkdir(binRoot, { recursive: true });
    await writeFile(path.join(binRoot, 'pnpm'), '#!/bin/sh\nexit 17\n');
    await chmod(path.join(binRoot, 'pnpm'), 0o755);
    const previousPath = process.env.PATH;
    process.env.PATH = `${binRoot}${path.delimiter}${previousPath ?? ''}`;
    let stdout: string;
    try {
      ({ stdout } = await runCommand(config, 'plugin:remove', [
        'audit-log',
        '--dir',
        appRoot,
        '--json',
      ]));
    } finally {
      process.env.PATH = previousPath;
    }

    expect(JSON.parse(stdout)).toMatchObject({
      ok: true,
      command: 'plugin remove',
      status: 'partial-success',
      result: {
        mode: 'remove',
        removedSkills: ['nocobase-app-plugin-audit-log'],
        issues: [
          {
            code: 'PACKAGE_MANAGER_FAILED',
            suggestions: [
              {
                message:
                  'Remove the package dependency manually and reinstall dependencies.',
              },
            ],
          },
        ],
      },
      warnings: [
        'pnpm exited with code 17; the package may still be installed. Continuing to unregister it.',
      ],
    });
    expect(
      await readFile(path.join(appRoot, 'client', 'plugins.ts'), 'utf8'),
    ).not.toContain('audit-log');
  });

  it('prints the same summary for the flagless sync every template postinstall runs', async () => {
    const appRoot = await createAppWithInstalledPlugin();
    await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
    ]);
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(appRoot);
    let stdout: string;
    try {
      ({ stdout } = await runCommand(config, 'skills:sync'));
    } finally {
      cwd.mockRestore();
    }

    expect(stdout).toBe(
      [
        'Synchronized NocoBase package skills for demo-app',
        '  copy nocobase-app-plugin-audit-log (@nocobase/app-plugin-audit-log)',
      ].join('\n'),
    );
  });

  it.each([
    {
      pluginName: 'approval',
      replacement: 'Register @nocobase/app-plugin-approvals for new approvals.',
    },
    {
      pluginName: 'task-center',
      replacement: 'Register @nocobase/app-plugin-approvals for new approvals.',
    },
    {
      pluginName: 'organization',
      replacement: 'Use @nocobase/app-plugin-department for new applications.',
    },
    {
      pluginName: 'organization-pro',
      replacement: 'Use @nocobase/app-plugin-department for new applications.',
    },
  ])(
    'refuses first registration of deprecated $pluginName and recommends replacement',
    async ({ pluginName, replacement }) => {
      const appRoot = await createAppWithInstalledPlugin({
        pluginName,
        pluginPolicy: 'deprecated',
        skills: false,
      });
      const packageName = `@nocobase/app-plugin-${pluginName}`;
      const manifest = path.join(appRoot, 'package.json');
      // Installation alone does not count as a runtime registration.
      const original = JSON.stringify({
        dependencies: { [packageName]: '^1.0.0' },
      });
      await writeFile(manifest, original);
      const args = [packageName, '--dir', appRoot, '--no-install', '--json'];
      const previousExitCode = process.exitCode;
      try {
        const refused = await runCommand(config, 'plugin:register', args);
        expect(JSON.parse(refused.stdout)).toMatchObject({
          ok: false,
          error: {
            code: 'PLUGIN_DEPRECATED',
            suggestions: [
              {
                message: expect.stringContaining(replacement),
              },
              { message: expect.stringContaining('--allow-deprecated') },
            ],
          },
        });
      } finally {
        process.exitCode = previousExitCode;
      }
      expect(await readFile(manifest, 'utf8')).toBe(original);
      expect(existsSync(path.join(appRoot, 'server/plugins.ts'))).toBe(false);
      const allowed = await runCommand(config, 'plugin:register', [
        ...args,
        '--allow-deprecated',
      ]);
      expect(JSON.parse(allowed.stdout)).toMatchObject({ status: 'success' });
      const repeated = await runCommand(config, 'plugin:register', args);
      expect(JSON.parse(repeated.stdout)).toMatchObject({
        status: 'success-noop',
      });
    },
  );

  it.each([
    { name: 'approval', disabled: false, preinstalled: false },
    { name: 'approval', disabled: true, preinstalled: false },
    { name: 'task-center', disabled: false, preinstalled: false },
    { name: 'task-center', disabled: false, preinstalled: true },
  ])(
    'restores dependencies after rejecting $name (disabled=$disabled, preinstalled=$preinstalled)',
    async ({ name, disabled, preinstalled }) => {
      const appRoot = await mkdtemp(
        path.join(os.tmpdir(), 'nb3-register-install-'),
      );
      created.push(appRoot);
      const packageName = `@nocobase/app-plugin-${name}`;
      const skill = `nocobase-app-plugin-${name}`;
      const vendor = path.join(appRoot, 'vendor', name);
      const range = `file:vendor/${name}`;
      await mkdir(path.join(vendor, 'skills', skill), { recursive: true });
      await writeFile(
        path.join(vendor, 'skills', skill, 'SKILL.md'),
        '# Legacy',
      );
      await writeFile(
        path.join(vendor, 'package.json'),
        JSON.stringify({
          name: packageName,
          version: '1.0.0',
          exports: name === 'approval' ? { './server': './server.js' } : {},
          nocobase: { pluginPolicy: 'deprecated' },
        }),
      );
      const manifest = path.join(appRoot, 'package.json');
      const lockfile = path.join(appRoot, 'pnpm-lock.yaml');
      await writeFile(
        manifest,
        JSON.stringify({ name: 'demo-app', private: true }),
      );
      if (preinstalled) {
        await runPackageManager(
          'pnpm',
          ['add', '--save-dev', `${packageName}@${range}`],
          { cwd: appRoot },
        );
      }
      const original = await readFile(manifest, 'utf8');
      const lock = preinstalled ? await readFile(lockfile, 'utf8') : undefined;
      const args = [packageName, '--dir', appRoot, '--version', range];
      if (disabled) args.push('--disabled');
      const expectRefusal = async () => {
        await expect(
          runCommand(config, 'plugin:register', args),
        ).rejects.toMatchObject({
          errorCode: 'PLUGIN_DEPRECATED',
        });
        expect(await readFile(manifest, 'utf8')).toBe(original);
        if (lock === undefined) expect(existsSync(lockfile)).toBe(false);
        else expect(await readFile(lockfile, 'utf8')).toBe(lock);
      };
      await expectRefusal();
      if (name === 'task-center') await expectRefusal();
      const syncedSkill = path.join(
        appRoot,
        '.agents',
        'skills',
        skill,
        'SKILL.md',
      );
      await runCommand(config, 'skills:sync', ['--dir', appRoot]);
      expect(existsSync(syncedSkill)).toBe(preinstalled);
      if (name === 'task-center' && !preinstalled) {
        const allowed = await runCommand(config, 'plugin:register', [
          ...args,
          '--allow-deprecated',
          '--json',
        ]);
        expect(JSON.parse(allowed.stdout)).toMatchObject({ status: 'success' });
        expect(existsSync(syncedSkill)).toBe(true);
        const repeated = await runCommand(config, 'plugin:register', [
          name,
          '--dir',
          appRoot,
          '--no-install',
          '--json',
        ]);
        expect(JSON.parse(repeated.stdout)).toMatchObject({
          status: 'success-noop',
        });
      }
    },
    30_000,
  );

  it('warns when registering or inspecting a deprecated plugin', async () => {
    const appRoot = await createAppWithInstalledPlugin({
      pluginPolicy: 'deprecated',
    });
    const expectedWarning =
      '@nocobase/app-plugin-audit-log is deprecated (nocobase.pluginPolicy: deprecated). Existing applications can continue using it, but it is not recommended for new applications or features.';

    const dryRun = await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--allow-deprecated',
      '--dry-run',
      '--json',
    ]);
    expect(JSON.parse(dryRun.stdout)).toMatchObject({
      ok: true,
      command: 'plugin register',
      status: 'success-noop',
      warnings: [expectedWarning],
    });

    const registered = await runCommand(config, 'plugin:register', [
      'audit-log',
      '--dir',
      appRoot,
      '--no-install',
      '--allow-deprecated',
      '--json',
    ]);
    expect(JSON.parse(registered.stdout)).toMatchObject({
      ok: true,
      command: 'plugin register',
      status: 'success',
      warnings: [expectedWarning],
    });

    const inspected = await runCommand(config, 'plugin:inspect', [
      'audit-log',
      '--dir',
      appRoot,
      '--json',
    ]);
    expect(JSON.parse(inspected.stdout)).toMatchObject({
      ok: true,
      command: 'plugin inspect',
      status: 'success',
      result: {
        consistent: true,
        plugin: {
          packageName: '@nocobase/app-plugin-audit-log',
          pluginPolicy: 'deprecated',
        },
      },
      warnings: [expectedWarning],
    });
  });
});

describe('a plugin with a configuration section', () => {
  const configFile = 'server/config/audit-log.ts';
  const indexFile = 'server/config/index.ts';
  const index = `import { defaultAppConfigs } from '@nocobase/app-server/config';
import app from './app.js';

export default defaultAppConfigs({
  app,
});
`;

  async function createApp(root: string | null = index): Promise<string> {
    const appRoot = await createAppWithInstalledPlugin({
      appConfig: { namespace: 'auditLog', configFile },
    });
    // The application's own Prettier configuration formats what the commands write.
    await writeFile(path.join(appRoot, '.prettierrc'), '{"singleQuote":true}');
    if (root !== null) {
      await mkdir(path.join(appRoot, 'server/config'), { recursive: true });
      await writeFile(path.join(appRoot, indexFile), root);
    }
    return appRoot;
  }

  async function run(
    command: string,
    appRoot: string,
    ...flags: string[]
  ): Promise<Record<string, unknown>> {
    // A failure is reported in the document and through the exit code, which is this process's own.
    const previousExitCode = process.exitCode;
    try {
      const { stdout } = await runCommand(config, `plugin:${command}`, [
        'audit-log',
        '--dir',
        appRoot,
        '--no-install',
        '--json',
        ...flags,
      ]);
      return JSON.parse(stdout) as Record<string, unknown>;
    } finally {
      process.exitCode = previousExitCode;
    }
  }

  const read = (appRoot: string, file: string) =>
    readFile(path.join(appRoot, file), 'utf8');

  it.each(['unregister', 'remove'])(
    'registers the section and restores the application on %s',
    async (command) => {
      const appRoot = await createApp();
      const preview = await run('register', appRoot, '--dry-run');
      expect(preview).toMatchObject({
        status: 'success-noop',
        result: {
          plan: { configChanged: true, configFiles: [configFile, indexFile] },
        },
      });
      expect(JSON.stringify(preview)).not.toContain('auditLogConfig');
      expect(existsSync(path.join(appRoot, configFile))).toBe(false);

      expect(await run('register', appRoot)).toMatchObject({
        status: 'success',
        result: { plan: { configSection: 'auditLog' } },
      });
      expect(await read(appRoot, configFile)).toBe(AUDIT_LOG_TEMPLATE);
      expect(await read(appRoot, indexFile)).toBe(
        index
          .replace(
            "'./app.js';",
            "'./app.js';\nimport auditLog from './audit-log.js';",
          )
          .replace('  app,', '  app,\n  auditLog,'),
      );
      expect(await run('register', appRoot)).toMatchObject({
        status: 'success-noop',
      });

      expect(await run(command, appRoot, '--dry-run')).toMatchObject({
        status: 'success-noop',
        result: { plan: { configFiles: [indexFile, configFile] } },
      });
      expect(existsSync(path.join(appRoot, configFile))).toBe(true);
      expect(await run(command, appRoot)).toMatchObject({ status: 'success' });
      expect(await read(appRoot, indexFile)).toBe(index);
      expect(existsSync(path.join(appRoot, configFile))).toBe(false);
    },
  );

  it('adds a section that is missing from a registered plugin', async () => {
    const appRoot = await createApp();
    await run('register', appRoot);
    await writeFile(path.join(appRoot, indexFile), index);
    await rm(path.join(appRoot, configFile));
    expect(await run('register', appRoot)).toMatchObject({
      status: 'success',
      result: { plan: { serverPluginsChanged: false, configChanged: true } },
    });
    expect(await read(appRoot, indexFile)).toContain('auditLog,');
  });

  it('refuses --disabled while the section of a removed registration is left', async () => {
    const appRoot = await createApp();
    await run('register', appRoot);
    await rm(path.join(appRoot, 'server/plugins.ts'));
    await rm(path.join(appRoot, 'client/plugins.ts'));
    const manifest = await read(appRoot, 'package.json');
    expect(await run('register', appRoot, '--disabled')).toMatchObject({
      ok: false,
      error: {
        code: 'PLUGIN_CONFIG_STILL_REGISTERED',
        suggestions: [
          {
            run: {
              args: [
                'nocobase',
                'plugin',
                'unregister',
                '@nocobase/app-plugin-audit-log',
                '--dir',
                appRoot,
              ],
            },
          },
        ],
      },
    });
    expect(await read(appRoot, 'package.json')).toBe(manifest);
    expect(await run('unregister', appRoot)).toMatchObject({
      status: 'success',
    });
    expect(await read(appRoot, indexFile)).toBe(index);
  });

  it('reports a changed file that is all that is left of the plugin', async () => {
    const appRoot = await createApp();
    await run('register', appRoot);
    await writeFile(
      path.join(appRoot, configFile),
      `${AUDIT_LOG_TEMPLATE}export const extra = 1;\n`,
    );
    for (const side of ['client', 'server'])
      await rm(path.join(appRoot, side, 'plugins.ts'));
    const manifest = JSON.parse(await read(appRoot, 'package.json')) as {
      dependencies?: object;
    };
    const { dependencies, ...others } = manifest;
    await writeFile(
      path.join(appRoot, 'package.json'),
      JSON.stringify({ ...others, devDependencies: dependencies }),
    );
    expect(await run('unregister', appRoot)).toMatchObject({
      ok: false,
      error: { code: 'PLUGIN_STILL_REFERENCED' },
    });
    // Without a declared dependency `plugin remove` is the command suggested, so it reports the file as well.
    await writeFile(path.join(appRoot, 'package.json'), JSON.stringify(others));
    expect(await run('remove', appRoot)).toMatchObject({
      ok: false,
      error: { code: 'PLUGIN_STILL_REFERENCED' },
    });
    expect(
      existsSync(
        path.join(appRoot, '.agents/skills/nocobase-app-plugin-audit-log'),
      ),
    ).toBe(true);
    expect(await run('register', appRoot, '--disabled')).toMatchObject({
      ok: false,
      error: { code: 'PLUGIN_CONFIG_STILL_REGISTERED' },
    });
  });

  it('unregisters as planned when the package manager installs another template', async () => {
    const appRoot = await createApp();
    await run('register', appRoot);
    // Stands in for a package manager that moves the plugin to a version with another comment in its template.
    const bin = path.join(appRoot, 'bin');
    await mkdir(bin);
    await writeFile(
      path.join(bin, 'pnpm'),
      `#!/bin/sh\necho '// Another version.\nexport default 1;' > "${path.join(appRoot, 'node_modules/@nocobase/app-plugin-audit-log/templates', configFile)}"\n`,
    );
    await chmod(path.join(bin, 'pnpm'), 0o755);
    vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env.PATH}`);
    try {
      await runCommand(config, 'plugin:unregister', [
        'audit-log',
        '--dir',
        appRoot,
        '--json',
      ]);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(
      await read(
        appRoot,
        'node_modules/@nocobase/app-plugin-audit-log/templates/' + configFile,
      ),
    ).toContain('Another version');
    expect(await read(appRoot, indexFile)).toBe(index);
    expect(existsSync(path.join(appRoot, configFile))).toBe(false);
  });

  it('adds no section with --disabled', async () => {
    const appRoot = await createApp();
    expect(await run('register', appRoot, '--disabled')).toMatchObject({
      status: 'success',
      result: { plan: { configChanged: false, skippedConfig: 'disabled' } },
    });
    expect(await read(appRoot, indexFile)).toBe(index);
  });

  it.each([
    ['missing', null],
    ['written in another form', 'export default combine(sections);\n'],
  ])(
    'registers the plugin and says what to add when the root is %s',
    async (_name, root) => {
      const appRoot = await createApp(root);
      const expected = {
        status: 'partial-success',
        result: {
          issues: [
            {
              code: 'PLUGIN_CONFIG_NOT_REGISTERED',
              suggestions: [
                { message: expect.stringContaining(AUDIT_LOG_TEMPLATE) },
                {
                  message: expect.stringContaining(
                    "import auditLog from './audit-log.js';",
                  ),
                },
                { message: expect.stringContaining('config check') },
              ],
            },
          ],
        },
      };
      expect(await run('register', appRoot)).toMatchObject(expected);
      expect(await read(appRoot, 'server/plugins.ts')).toContain('auditLog');
      expect(existsSync(path.join(appRoot, configFile))).toBe(false);
      // Asking again, as config check suggests, repeats what is left to do.
      expect(await run('register', appRoot)).toMatchObject(expected);
    },
  );

  it('changes nothing when the name is bound to something else', async () => {
    const appRoot = await createApp(`${index}\nconst auditLog = 1;\n`);
    expect(await run('register', appRoot)).toMatchObject({
      ok: false,
      error: { code: 'PLUGIN_CONFIG_CONFLICT' },
    });
    expect(existsSync(path.join(appRoot, 'server/plugins.ts'))).toBe(false);
    expect(existsSync(path.join(appRoot, configFile))).toBe(false);
  });

  it.each(['unregister', 'remove'])(
    'refuses to %s while the file holds changes, until it is deleted',
    async (command) => {
      const appRoot = await createApp();
      await run('register', appRoot);
      const own = `${AUDIT_LOG_TEMPLATE}export const retention = 30;\n`;
      await writeFile(path.join(appRoot, configFile), own);
      const before = await Promise.all(
        [indexFile, 'server/plugins.ts', 'package.json'].map((file) =>
          read(appRoot, file),
        ),
      );

      expect(await run(command, appRoot)).toMatchObject({
        ok: false,
        error: {
          code: 'PLUGIN_STILL_REFERENCED',
          message: expect.stringContaining(configFile),
          suggestions: [
            { message: expect.stringContaining(`${configFile} holds changes`) },
          ],
        },
      });
      expect(await read(appRoot, configFile)).toBe(own);
      expect(
        await Promise.all(
          [indexFile, 'server/plugins.ts', 'package.json'].map((file) =>
            read(appRoot, file),
          ),
        ),
      ).toEqual(before);

      await rm(path.join(appRoot, configFile));
      expect(await run(command, appRoot)).toMatchObject({ status: 'success' });
      expect(await read(appRoot, indexFile)).toBe(index);
    },
  );
});
