// db-test-portability: sqlite-only — the application configuration under test names SQLite
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { defineServerPlugin } from '@nocobase/app-server/plugins';
import { Application } from '@nocobase/app-server/application';
import {
  AppConfig,
  configStoreRegistryToken,
  createAppPaths,
  defaultAppConfigs,
  defineAppConfig,
  defineConfigVariant,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  defineAppDatabaseConfig,
  MissingDatabaseDriversError,
} from '@nocobase/app-server/database';
import sqliteDriver from '@nocobase/db-sqlite';

import AppConfigCheck from '../src/commands/config/check.ts';
import { CommandError } from '../src/command/errors.ts';
import type { AppCommandRuntime } from '../src/context.ts';
import { inspectDatabaseDrivers } from '../src/lib/database-driver-dependencies.ts';
import { runConfigCheck } from '../src/lib/config-check.ts';
import { bindAppCommand } from './app-command.ts';
import { runAppCommand } from './command-output.ts';

const directories: string[] = [];

afterEach(async () => {
  while (directories.length > 0) {
    await rm(directories.pop()!, { recursive: true, force: true });
  }
});

const EXAMPLE = [
  'client:',
  '  app:',
  '    title: NocoBase',
  'secrets:',
  '  keys:',
  '    - version: 1',
  '      key: replace-with-a-unique-secret',
  'auth:',
  '  emailAndPassword:',
  '    enabled: true',
  '',
].join('\n');

interface Setup {
  /** Contents of config.yml; omitted for an application with no configuration file. */
  readonly file?: string;
  /** What the application declares in code, merged below the file. */
  readonly defaults?: Record<string, unknown>;
  /** Sections declared with defineAppConfig, whose rules the check enforces. */
  readonly sections?: Parameters<typeof defaultAppConfigs>[0];
}

/**
 * A runtime built from the real `AppConfig`, loaded from a real file and merged over code defaults the way the
 * application's own runtime does, so the check is asked about exactly the shape it will meet.
 */
async function createRuntime(setup: Setup): Promise<{
  readonly rootDir: string;
  readonly runtime: AppCommandRuntime;
  readonly destroyed: () => boolean;
}> {
  const rootDir = await mkdtemp(
    path.join(os.tmpdir(), 'nocobase-config-check-'),
  );
  directories.push(rootDir);
  await writeFile(
    path.join(rootDir, 'package.json'),
    JSON.stringify({ dependencies: { '@nocobase/db-sqlite': '*' } }),
  );
  await mkdir(path.join(rootDir, 'node_modules/@nocobase/db-sqlite'), {
    recursive: true,
  });
  await mkdir(path.join(rootDir, 'server'), { recursive: true });
  await writeFile(path.join(rootDir, 'server', 'runtime.ts'), 'export {};\n');
  await writeFile(path.join(rootDir, 'config.example.yml'), EXAMPLE);

  const config = new AppConfig();
  const file = path.join(rootDir, 'config.yml');
  if (setup.file !== undefined) await writeFile(file, setup.file);
  config.loadFile(file, { optional: true });
  await config.loadAll();
  config.mergeDefaults({
    auth: {},
    session: { enabled: true },
    database: {
      default: 'main',
      drivers: { sqlite: sqliteDriver },
      connections: {
        main: { dialect: 'sqlite', filename: path.join(rootDir, 'app.sqlite') },
      },
    },
    ...setup.defaults,
  });
  if (setup.sections) {
    const sections = defaultAppConfigs(setup.sections);
    config.mergeDefaults(sections({} as never));
    config.defineSections(sections.sections!);
  }

  let destroyed = false;
  const runtime = {
    config,
    paths: createAppPaths({ rootDir, deploymentRootDir: '.' }),
    scope: {
      destroy: async () => {
        destroyed = true;
      },
    },
  } as unknown as AppCommandRuntime;
  return { rootDir, runtime, destroyed: () => destroyed };
}

it('reports a variant residual as a warning with no database connection', async () => {
  const { rootDir, runtime } = await createRuntime({
    file: 'database:\n  connections:\n    main:\n      dialect: mysql\n      filename: leftover.sqlite\n',
    sections: {
      database: defineAppDatabaseConfig(() => ({ connections: {} })),
    },
  });
  const result = await runConfigCheck({
    rootDir,
    loadRuntime: async () => runtime,
    connect: 'never',
  });
  expect(result.findings).toContainEqual(
    expect.objectContaining({
      level: 'warning',
      key: 'database.connections.main.filename',
      message:
        'database.connections.main.filename does not belong to dialect=mysql.',
    }),
  );
});

const SECRETS = `secrets:\n  keys:\n    - version: 1\n      key: ${'a'.repeat(64)}\n`;

async function check(
  setup: Setup,
  connect: 'auto' | 'always' | 'never' = 'never',
) {
  const { rootDir, runtime, destroyed } = await createRuntime(setup);
  const result = await runConfigCheck({
    rootDir,
    loadRuntime: async () => runtime,
    connect,
    environment: {},
  });
  return { result, destroyed, rootDir };
}

describe('runConfigCheck', () => {
  it('checks plugin and provider requirements once without creating services', async () => {
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS,
      sections: { configured: defineAppConfig({ defaults: {} }) },
    });
    class Provider extends ServiceProvider {
      static readonly requiredConfigSections = [
        'readingList',
        'configured',
        'books',
      ];
      readonly name = 'reader';
      override register() {
        throw new Error('unexpected registration');
      }
    }
    const definition = defineServerPlugin({
      baseDir: rootDir,
      packageName: '@example/reader',
      requiredConfigSections: ['readingList'],
      serviceProviders: [Provider],
    });
    const createApp = vi.fn();
    const result = await runConfigCheck({
      rootDir,
      createApp,
      loadRuntime: async () => ({
        ...runtime,
        plugins: {
          appPackageName: 'fixture',
          plugins: [
            {
              definition,
              metadata: {
                packageName: definition.packageName,
                rootDir,
                baseDir: rootDir,
                version: '1.0.0',
                jobLocations: [],
              },
            },
          ],
        },
      }),
      connect: 'never',
    });
    expect(createApp).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.findings).toEqual(
      ['readingList', 'books'].map((section) =>
        expect.objectContaining({
          code: 'config-section-missing',
          plugin: '@example/reader',
          section,
          fix: expect.stringContaining('server/config/index.ts'),
        }),
      ),
    );
  });

  it('suggests registering a plugin again when that adds the missing section', async () => {
    const { rootDir, runtime } = await createRuntime({ file: SECRETS });
    const plugins = ['@nocobase/app-plugin-mail', '@acme/app-plugin-reader'];
    const definitions = await Promise.all(
      plugins.map(async (packageName) => {
        const directory = path.join(rootDir, 'node_modules', packageName);
        await mkdir(directory, { recursive: true });
        await writeFile(
          path.join(directory, 'package.json'),
          JSON.stringify({
            nocobase: {
              appConfig: {
                namespace: 'mail',
                configFile: 'server/config/mail.ts',
              },
            },
          }),
        );
        return defineServerPlugin({
          baseDir: rootDir,
          packageName,
          requiredConfigSections: ['mail'],
        });
      }),
    );
    const result = await runConfigCheck({
      rootDir,
      loadRuntime: async () => ({
        ...runtime,
        plugins: {
          appPackageName: 'fixture',
          plugins: definitions.map((definition) => ({
            definition,
            metadata: {
              packageName: definition.packageName,
              rootDir,
              baseDir: rootDir,
              version: '1.0.0',
              jobLocations: [],
            },
          })),
        },
      }),
      connect: 'never',
    });
    expect(result.findings).toEqual([
      expect.objectContaining({ fix: 'pnpm nocobase plugin register mail' }),
      expect.objectContaining({
        fix: 'pnpm nocobase plugin register @acme/app-plugin-reader',
      }),
    ]);
  });

  it('reports what the sections declare and what the browser receives', async () => {
    const { result } = await check({
      file: `${SECRETS}billing:\n  trialDays: -1\n`,
      sections: {
        billing: defineAppConfig({
          defaults: { currency: 'USD', trialDays: 14 },
          validate(value, context) {
            if (value.trialDays < 0) {
              context.error('trialDays', 'must not be negative.', {
                fix: 'Set billing.trialDays to 0 or more.',
              });
            }
          },
          public: ['currency'],
        }),
      },
    });

    expect(result.ok).toBe(false);
    expect(result.findings).toContainEqual({
      level: 'error',
      code: 'invalid',
      key: 'billing.trialDays',
      message: 'billing.trialDays must not be negative.',
      fix: 'Set billing.trialDays to 0 or more.',
    });
    expect(result.public).toEqual({ billing: { currency: 'USD' } });
  });

  it('checks every effective connection offline and keeps the declared range in the repair', async () => {
    const { rootDir, runtime } = await createRuntime({
      file:
        SECRETS +
        'database:\n  connections:\n    reporting:\n      dialect: mysql\n    archive:\n      dialect: mysql\n',
    });
    await writeFile(
      path.join(rootDir, 'config.example.yml'),
      'database:\n  connections:\n    main:\n      dialect: oracle\n',
    );
    await writeFile(
      path.join(rootDir, 'package.json'),
      JSON.stringify({
        dependencies: { '@nocobase/db-sqlite': '*' },
        devDependencies: { '@nocobase/db-mysql': '~1.2.3' },
      }),
    );
    const result = await runConfigCheck({
      rootDir,
      loadRuntime: async () => runtime,
      connect: 'never',
    });
    expect(result.connections).toEqual([]);
    expect(
      result.findings.filter((f) => f.code === 'driver-dependency'),
    ).toEqual([
      expect.objectContaining({
        dialect: 'mysql',
        state: 'development',
        connections: ['reporting', 'archive'],
        fix: expect.stringContaining('@nocobase/db-mysql@~1.2.3'),
        retry: 'pnpm nocobase config check',
      }),
    ]);
  });

  it.each(['kingbase', 'dameng', 'oceanbase'])(
    'identifies the Pro registry for a missing %s dependency',
    async (dialect) => {
      const { result } = await check({
        file:
          SECRETS +
          `database:\n  connections:\n    reports:\n      dialect: ${dialect}\n`,
      });
      expect(result.findings).toContainEqual(
        expect.objectContaining({
          code: 'driver-dependency',
          dialect,
          state: 'missing',
          message: expect.stringContaining('https://pkg-v3.nocobase.com/'),
          fix: expect.stringContaining(
            `pnpm add --save-prod @nocobase/db-${dialect}`,
          ),
        }),
      );
    },
  );

  it('distinguishes indirect, missing and uninstalled drivers and points a deployment to its sources', async () => {
    const { rootDir, runtime } = await createRuntime({
      file:
        SECRETS +
        'database:\n  connections:\n    reports:\n      dialect: mysql\n    archive:\n      dialect: postgres\n',
    });
    await writeFile(
      path.join(rootDir, 'package.json'),
      JSON.stringify({ dependencies: { '@nocobase/db-postgres': '1.2.3' } }),
    );
    const { findings } = inspectDatabaseDrivers(
      runtime,
      'deployment',
      'node dist/cli/index.js config check',
    );
    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ dialect: 'sqlite', state: 'indirect' }),
        expect.objectContaining({ dialect: 'mysql', state: 'missing' }),
        expect.objectContaining({
          dialect: 'postgres',
          state: 'not-installed',
        }),
      ]),
    );
    for (const finding of findings) {
      expect(finding.fix).toContain('application sources');
      expect(finding.fix).toContain('rebuild and redeploy');
      expect(finding.retry).toBe('node dist/cli/index.js config check');
    }
  });

  it('accepts an explicitly disabled database without production drivers', async () => {
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS + 'database:\n  default: none\n',
    });
    await writeFile(path.join(rootDir, 'package.json'), '{}');
    const result = await runConfigCheck({
      rootDir,
      loadRuntime: async () => runtime,
      connect: 'always',
    });
    expect(result).toMatchObject({ ok: true, findings: [], connections: [] });
  });

  it('passes a complete configuration and releases the runtime', async () => {
    const { result, destroyed, rootDir } = await check({ file: SECRETS });

    expect(result).toMatchObject({ ok: true, findings: [] });
    expect(result.configFile).toBe(path.join(rootDir, 'config.yml'));
    expect(destroyed()).toBe(true);
  });

  it('sends an unconfigured application to config:init', async () => {
    const { result } = await check({});

    expect(result.ok).toBe(false);
    expect(result.configFile).toBeUndefined();
    expect(result.findings).toContainEqual(
      expect.objectContaining({
        code: 'secrets-missing',
        key: 'secrets.keys',
        fix: 'pnpm nocobase config init',
      }),
    );
  });

  it('rejects secrets still at the placeholder', async () => {
    const { result } = await check({
      file: `${SECRETS}auth:\n  secret: replace-with-a-unique-secret\nsession:\n  secret: replace-with-a-unique-secret\n`,
    });

    expect(
      result.findings
        .filter((finding) => finding.code === 'secret-placeholder')
        .map((finding) => finding.key),
    ).toEqual(['auth.secret', 'session.secret']);
  });

  it('requires secrets keys even beside auth.secret, and warns that sessions would end at every start', async () => {
    const { result } = await check({
      file: 'auth:\n  secret: a-real-secret\n',
    });

    expect(result.ok).toBe(false);
    expect(result.findings).toEqual([
      expect.objectContaining({ level: 'error', code: 'secrets-missing' }),
      expect.objectContaining({
        level: 'warning',
        code: 'session-secret-ephemeral',
      }),
    ]);
  });

  it('does not ask for a session secret when the session key is derived or sessions are off', async () => {
    expect((await check({ file: SECRETS })).result.findings).toEqual([]);
    const { result } = await check({
      file: 'auth:\n  secret: a-real-secret\nsession:\n  enabled: false\n',
    });

    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'secrets-missing' }),
    ]);
  });

  it('flags a misspelt section and suggests the one that was meant', async () => {
    const { result } = await check({ file: `${SECRETS}databse:\n  x: 1\n` });

    expect(result.findings).toEqual([
      expect.objectContaining({
        level: 'warning',
        code: 'unknown-key',
        key: 'databse',
        message: expect.stringContaining('Did you mean "database"?'),
      }),
    ]);
  });

  /** A section the example documents is known even when nothing in code defaults it. */
  it('knows the sections config.example.yml documents', async () => {
    const { result } = await check({
      file: `${SECRETS}client:\n  app:\n    title: Mine\n`,
    });

    expect(result.findings).toEqual([]);
  });

  it('flags a ${NAME} reference used as literal text in every section', async () => {
    const { result } = await check({
      file: [
        SECRETS.trimEnd(),
        'database:',
        '  connections:',
        '    main:',
        '      password: ${MAIN_DB_PASSWORD}',
        'ai:',
        '  llmServices:',
        '    openai:',
        '      options:',
        '        apiKey: ${OPENAI_API_KEY}',
        '',
      ].join('\n'),
      defaults: {
        ai: {},
        database: {
          default: 'main',
          drivers: { sqlite: sqliteDriver },
          connections: { main: { dialect: 'sqlite', filename: ':memory:' } },
        },
      },
    });

    expect(
      result.findings
        .filter((finding) => finding.code === 'unexpanded-reference')
        .map((finding) => finding.key),
    ).toEqual([
      'database.connections.main.password',
      'ai.llmServices.openai.options.apiKey',
    ]);
  });

  describe('when the configuration does not load', () => {
    const load = async (error: unknown) => {
      const { rootDir } = await createRuntime({ file: SECRETS });
      return runConfigCheck({
        rootDir,
        loadRuntime: async () => {
          throw error;
        },
        environment: {},
      });
    };

    it('reports each connection missing its driver, with the command that installs it', async () => {
      const result = await load(
        new MissingDatabaseDriversError([
          {
            connection: 'main',
            dialect: 'postgres',
            packageName: '@nocobase/db-postgres',
          },
          {
            connection: 'analytics',
            dialect: 'mysql',
            packageName: '@nocobase/db-mysql',
          },
          {
            connection: 'reports',
            dialect: 'kingbase',
            packageName: '@nocobase/db-kingbase',
          },
        ]),
      );

      expect(result.ok).toBe(false);
      expect(result.findings).toEqual([
        expect.objectContaining({
          code: 'driver-missing',
          key: 'database.connections.main',
          message: expect.not.stringContaining('https://pkg-v3.nocobase.com/'),
          fix: 'pnpm add @nocobase/db-postgres',
        }),
        expect.objectContaining({
          code: 'driver-missing',
          key: 'database.connections.analytics',
          fix: 'pnpm add @nocobase/db-mysql',
        }),
        expect.objectContaining({
          code: 'driver-missing',
          key: 'database.connections.reports',
          message: expect.stringContaining('https://pkg-v3.nocobase.com/'),
          fix: 'pnpm add @nocobase/db-kingbase',
        }),
      ]);
    });

    it('finds the missing drivers when the runtime wraps the error', async () => {
      const result = await load(
        new Error('Startup failed', {
          cause: new MissingDatabaseDriversError([
            {
              connection: 'main',
              dialect: 'postgres',
              packageName: '@nocobase/db-postgres',
            },
          ]),
        }),
      );

      expect(result.findings.map((finding) => finding.code)).toEqual([
        'driver-missing',
      ]);
    });

    it('reports anything else as a failed load, with its message', async () => {
      const result = await load(
        new Error('bad indentation of a mapping entry'),
      );

      expect(result.findings).toEqual([
        expect.objectContaining({
          code: 'load-failed',
          message: expect.stringContaining('bad indentation'),
        }),
      ]);
    });
  });

  describe('connections', () => {
    /** SQLite is a local file: there is nothing to reach, and opening it would create it. */
    it('leaves SQLite alone by default', async () => {
      const { result } = await check({ file: SECRETS }, 'auto');

      expect(result.connections).toEqual([
        { name: 'main', dialect: 'sqlite', status: 'skipped' },
      ]);
    });

    it('connects to SQLite too when asked', async () => {
      const { result } = await check({ file: SECRETS }, 'always');

      expect(result.connections).toEqual([
        { name: 'main', dialect: 'sqlite', status: 'ok' },
      ]);
    });

    it('reports a database it cannot open as an error', async () => {
      const { result } = await check(
        {
          file: SECRETS,
          defaults: {
            database: {
              default: 'main',
              drivers: { sqlite: sqliteDriver },
              connections: {
                main: {
                  dialect: 'sqlite',
                  filename: path.join(
                    os.tmpdir(),
                    'missing-directory-xyz',
                    'nested',
                    'app.sqlite',
                  ),
                },
              },
            },
          },
        },
        'always',
      );

      expect(result.ok).toBe(false);
      expect(result.connections[0]).toMatchObject({
        name: 'main',
        status: 'failed',
      });
      expect(result.findings).toContainEqual(
        expect.objectContaining({
          code: 'connection-failed',
          key: 'database.connections.main',
        }),
      );
    });
  });
});

describe('config check --json', () => {
  const run = async (
    setup: Setup,
    argv: readonly string[] = [],
    json = true,
  ) => {
    const { rootDir, runtime, destroyed } = await createRuntime(setup);
    const output = await runAppCommand(
      bindAppCommand(AppConfigCheck, {
        rootDir,
        loadRuntime: async () => runtime,
      }),
      [...(json ? ['--json'] : []), '--no-connect', ...argv],
      rootDir,
    );
    return { output, destroyed, rootDir };
  };

  const memoryStoreProvider = (
    name: string,
    entries: Record<string, unknown>,
    options?: { readonly requiresDatabase?: boolean },
  ) =>
    class TestStoreProvider extends ServiceProvider<Application<AppConfig>> {
      public readonly name: string = `test/${name}-store`;
      public override register(): void {
        this.app.container.resolve(configStoreRegistryToken).register(
          name,
          () => ({
            name,
            shared: false,
            read: () => Promise.resolve({ revision: '1', entries }),
            write: () => Promise.reject(new Error('read-only')),
          }),
          options,
        );
      }
    };

  it('lists saved restart paths and orphaned store records without starting providers', async () => {
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS + '\nconfig:\n  store:\n    type: memory\n',
      sections: {
        feature: defineAppConfig({
          defaults: { enabled: false },
          writable: true,
        }),
      },
    });
    const result = await runConfigCheck({
      rootDir,
      loadRuntime: async () => runtime,
      createApp: ({ config, paths }) => {
        const app = new Application({ config, paths });
        app.addServiceProvider(
          memoryStoreProvider('memory', {
            'feature.enabled': true,
            'feature.removed': true,
          }),
        );
        return app;
      },
    });
    expect(result).toMatchObject({
      pendingRestart: ['feature.enabled'],
      pendingRestartAll: [],
      findings: expect.arrayContaining([
        expect.objectContaining({
          code: 'CONFIG_STORE_ORPHAN',
          key: 'feature.removed',
        }),
      ]),
    });
  });

  it('lists stored values the secrets keys cannot open with the command that resolves them', async () => {
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS + '\nconfig:\n  store:\n    type: database\n',
      sections: {
        feature: defineAppConfig({
          defaults: {
            token: null as string | null,
            password: null as string | null,
          },
          writable: true,
          secret: ['token', 'password'],
        }),
      },
    });
    // A sealing store that could not decrypt one entry, as the database store reports after a key change.
    const store = {
      name: 'database',
      shared: true,
      read: async () => ({
        revision: '3',
        entries: {},
        unsealable: [
          { path: 'feature.token', reason: 'keyMismatch' as const },
          // Plain text a migration moved to the secret path.
          { path: 'feature.password', reason: 'plaintext' as const },
        ],
      }),
      write: () => Promise.reject(new Error('read-only')),
    };
    class UnsealableStoreProvider extends ServiceProvider<
      Application<AppConfig>
    > {
      public readonly name: string = 'test/unsealable-store';
      public override register(): void {
        this.app.container
          .resolve(configStoreRegistryToken)
          .register('database', () => store);
      }
    }
    const result = await runConfigCheck({
      rootDir,
      loadRuntime: async () => runtime,
      createApp: ({ config, paths }) => {
        const app = new Application({ config, paths });
        app.addServiceProvider(UnsealableStoreProvider);
        return app;
      },
    });
    expect(result.ok).toBe(true);
    expect(result.findings).toContainEqual({
      level: 'warning',
      code: 'CONFIG_STORE_UNSEALABLE',
      key: 'feature.token',
      message: expect.stringContaining('unset it to restore the default'),
      fix: 'pnpm nocobase config unset feature.token --target store',
    });
    expect(result.findings).toContainEqual({
      level: 'warning',
      code: 'CONFIG_STORE_UNSEALABLE',
      key: 'feature.password',
      message: expect.stringContaining('kept unencrypted'),
      fix: 'pnpm nocobase config unset feature.password --target store',
    });
  });

  it('validates with the stored values startup applies', async () => {
    const check = async (entries: Record<string, unknown>) => {
      const { rootDir, runtime } = await createRuntime({
        file:
          SECRETS +
          '\nfeature:\n  level: loud\nconfig:\n  store:\n    type: memory\n',
        sections: {
          feature: defineAppConfig({
            defaults: { level: 'info' },
            writable: true,
            validate: (value: { level: string }, context) => {
              if (!['info', 'debug'].includes(value.level))
                context.error('level', 'is not a supported level.');
            },
          }),
        },
      });
      return runConfigCheck({
        rootDir,
        loadRuntime: async () => runtime,
        createApp: ({ config, paths }) => {
          const app = new Application({ config, paths });
          app.addServiceProvider(memoryStoreProvider('memory', entries));
          return app;
        },
      });
    };
    // A valid stored value replaces the invalid deployment value, so the application starts.
    const corrected = await check({ 'feature.level': 'debug' });
    expect(corrected.findings).not.toContainEqual(
      expect.objectContaining({ key: 'feature.level' }),
    );
    expect(corrected.ok).toBe(true);
    // Without the stored value the deployment value still stops startup.
    const invalid = await check({});
    expect(invalid.ok).toBe(false);
    expect(invalid.findings).toContainEqual(
      expect.objectContaining({
        level: 'error',
        key: 'feature.level',
        message: expect.stringContaining('is not a supported level.'),
      }),
    );
    expect(invalid.findings).not.toContainEqual(
      expect.objectContaining({ code: 'CONFIG_STORE_UNAVAILABLE' }),
    );
  });

  it('warns with CONFIG_STORE_DISABLED and registered backends when config.store.type is unregistered', async () => {
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS + '\nconfig:\n  store:\n    type: nacos\n',
    });
    const result = await runConfigCheck({
      rootDir,
      connect: 'never',
      loadRuntime: async () => runtime,
      createApp: ({ config, paths }) => {
        const app = new Application({ config, paths });
        app.addServiceProvider(memoryStoreProvider('memory', {}));
        return app;
      },
    });
    expect(result.ok).toBe(true);
    expect(result.findings).toContainEqual(
      expect.objectContaining({
        level: 'warning',
        code: 'CONFIG_STORE_DISABLED',
        key: 'config.store.type',
        message: expect.stringContaining('(registered: memory)'),
      }),
    );
  });

  it('skips reading a non-database configuration store when connect is never', async () => {
    const read = vi.fn(async () => ({
      revision: '1',
      entries: { 'feature.enabled': true },
    }));
    class ExternalStoreProvider extends ServiceProvider<
      Application<AppConfig>
    > {
      public readonly name: string = 'test/external-store';
      public override register(): void {
        this.app.container.resolve(configStoreRegistryToken).register(
          'nacos',
          () => ({
            name: 'nacos',
            shared: true,
            read,
            write: () => Promise.reject(new Error('read-only')),
          }),
          { requiresDatabase: false },
        );
      }
    }
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS + '\nconfig:\n  store:\n    type: nacos\n',
      sections: {
        feature: defineAppConfig({
          defaults: { enabled: false },
          writable: true,
        }),
      },
    });
    const result = await runConfigCheck({
      rootDir,
      connect: 'never',
      loadRuntime: async () => runtime,
      createApp: ({ config, paths }) => {
        const app = new Application({ config, paths });
        app.addServiceProvider(ExternalStoreProvider);
        return app;
      },
    });
    expect(result.ok).toBe(true);
    expect(read).not.toHaveBeenCalled();
  });

  it('returns findings, connections and what the browser receives', async () => {
    const { output, destroyed, rootDir } = await run({
      file: `${SECRETS}databse:\n  x: 1\n`,
    });

    expect(output.exitCode).toBeUndefined();
    expect(output.json()).toMatchObject({
      schemaVersion: 1,
      ok: true,
      status: 'success',
      result: {
        mode: 'source',
        configFile: path.join(rootDir, 'config.yml'),
        // A warning does not fail the check, and stays in the result.
        findings: [
          expect.objectContaining({
            level: 'warning',
            code: 'unknown-key',
          }),
        ],
        connections: [],
        public: {},
      },
    });
    expect(output.json().result).not.toHaveProperty('ok');
    expect(destroyed()).toBe(true);
  });

  it('reports entries of a group the section does not declare as CONFIG_INVALID', async () => {
    const { rootDir, runtime } = await createRuntime({
      file: SECRETS,
      sections: {
        delivery: defineAppConfig({
          defaults: { providers: { main: { provider: 'custom' } } },
        }),
      },
    });
    runtime.config.registerConfigVariants([
      defineConfigVariant({
        section: 'delivery',
        group: 'providers.*',
        variant: 'custom',
        fields: {},
      }),
    ]);
    const output = await runAppCommand(
      bindAppCommand(AppConfigCheck, {
        rootDir,
        loadRuntime: async () => runtime,
      }),
      ['--json', '--no-connect'],
      rootDir,
    );
    expect(output.json()).toMatchObject({
      error: {
        code: 'CONFIG_INVALID',
        details: {
          findings: expect.arrayContaining([
            expect.objectContaining({
              level: 'error',
              key: 'delivery.providers',
            }),
          ]),
        },
      },
    });
  });

  it('fails with CONFIG_INVALID and keeps every finding in details', async () => {
    const { output, destroyed } = await run({
      file: `${SECRETS}auth:\n  secret: replace-with-a-unique-secret\ndatabse:\n  x: 1\n`,
    });

    expect(output.exitCode).toBe(1);
    const json = output.json();
    expect(json).toMatchObject({
      ok: false,
      status: 'failure',
      error: {
        code: 'CONFIG_INVALID',
        message: expect.stringContaining('1 error'),
        suggestions: [
          { message: expect.stringContaining('openssl rand -hex 32') },
          { message: expect.stringContaining('Retry:') },
        ],
        details: { mode: 'source', connections: [], public: {} },
      },
    });
    const { findings } = (json.error as { details: { findings: unknown[] } })
      .details;
    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          level: 'error',
          code: 'secret-placeholder',
          key: 'auth.secret',
          fix: expect.any(String),
        }),
        expect.objectContaining({ level: 'warning', code: 'unknown-key' }),
      ]),
    );
    expect(destroyed()).toBe(true);
  });

  it('fails on warnings with --strict', async () => {
    const { output } = await run({ file: `${SECRETS}databse:\n  x: 1\n` }, [
      '--strict',
    ]);

    expect(output.exitCode).toBe(1);
    expect(output.json()).toMatchObject({
      ok: false,
      error: {
        code: 'CONFIG_INVALID',
        message: expect.stringContaining('--strict'),
        details: {
          findings: [expect.objectContaining({ code: 'unknown-key' })],
        },
      },
    });
  });

  it('reports a configuration that does not load as findings, not as its own error', async () => {
    const { rootDir } = await createRuntime({ file: SECRETS });
    const output = await runAppCommand(
      bindAppCommand(AppConfigCheck, {
        rootDir,
        loadRuntime: async () => {
          throw new MissingDatabaseDriversError([
            {
              connection: 'main',
              dialect: 'postgres',
              packageName: '@nocobase/db-postgres',
            },
          ]);
        },
      }),
      ['--json'],
      rootDir,
    );

    expect(output.json()).toMatchObject({
      ok: false,
      error: {
        code: 'CONFIG_INVALID',
        details: {
          findings: [
            expect.objectContaining({
              code: 'driver-missing',
              fix: 'pnpm add @nocobase/db-postgres',
            }),
          ],
        },
      },
    });
  });

  it('refuses a directory that holds no application with APPLICATION_NOT_FOUND and exit 2', async () => {
    const rootDir = await mkdtemp(path.join(os.tmpdir(), 'nocobase-empty-'));
    directories.push(rootDir);

    const output = await runAppCommand(
      bindAppCommand(AppConfigCheck, { rootDir }),
      ['--json'],
      rootDir,
    );

    expect(output.exitCode).toBe(2);
    expect(output.json()).toMatchObject({
      ok: false,
      error: { code: 'APPLICATION_NOT_FOUND' },
    });
  });

  it('prints the findings for people before failing', async () => {
    const { output } = await run(
      { file: `${SECRETS}auth:\n  secret: replace-with-a-unique-secret\n` },
      [],
      false,
    );

    expect(output.stdout).toContain(
      '✗ auth.secret: auth.secret is still the placeholder',
    );
    expect(output.error).toBeInstanceOf(CommandError);
    expect(output.error).toMatchObject({ oclif: { exit: 1 } });
  });
});
