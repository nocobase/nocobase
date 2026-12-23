import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  AppConfig,
  configStoreRegistryToken,
  createAppPaths,
  defaultAppConfigs,
  defineAppConfig,
  defineConfigVariant,
  envInteger,
  envString,
  type ConfigNodeStatus,
} from '@nocobase/app-server/config';
import { defineMailersConfig } from '@nocobase/app-server/mailers/config';
import { Application } from '@nocobase/app-server/application';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  applyConfigStoreChanges,
  ConfigRevisionConflictError,
  ConfigStoreUnavailableError,
  ConfigStoreError,
  type ConfigStore,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { defineAppDatabaseConfig } from '@nocobase/app-server/database';
import { resolveStandaloneAppRuntime } from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import { configTextRevision } from '@nocobase/config/yaml-editor';

import { configStoreCommandError } from '../src/lib/config-runtime.ts';
import { describeForDebugging } from '../src/command/diagnostics.ts';
import AppConfigGet from '../src/commands/config/get.ts';
import AppConfigList from '../src/commands/config/list.ts';
import AppConfigStatus from '../src/commands/config/status.ts';
import AppConfigStoreClear from '../src/commands/config/store/clear.ts';
import AppConfigStoreExport from '../src/commands/config/store/export.ts';
import AppConfigStoreImport from '../src/commands/config/store/import.ts';
import AppConfigUnset from '../src/commands/config/unset.ts';
import AppConfigSet from '../src/commands/config/set.ts';
import type { AppCommandRuntime } from '../src/context.ts';
import { ConfigSetError, runConfigSet } from '../src/lib/config-set.ts';
import { runConfigUnset } from '../src/lib/config-unset.ts';
import { bindAppCommand } from './app-command.ts';
import { runAppCommand } from './command-output.ts';

const directories: string[] = [];

afterEach(async () => {
  vi.unstubAllEnvs();
  while (directories.length > 0) {
    await rm(directories.pop()!, { recursive: true, force: true });
  }
});

const FILE = [
  '# The application configuration.',
  'server:',
  '  # The port the server listens on.',
  '  port: 13000',
  'database:',
  '  connections:',
  '    main:',
  '      dialect: postgres',
  '      host: localhost',
  'notification:',
  '  channels:',
  '    - type: in-app',
  '',
].join('\n');

/**
 * An application whose runtime loads the configuration file for real, with `environment` layered over it the way the
 * application's environment mappings layer it, so an override is visible exactly as it would be at startup.
 */
async function createApplication(
  options: {
    readonly file?: string | null;
    readonly environment?: Record<string, string>;
    readonly loads?: boolean;
    /** Sections added beside the fixture's own. */
    readonly sections?: Record<string, ReturnType<typeof defineAppConfig>>;
  } = {},
) {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), 'nocobase-config-set-'));
  directories.push(rootDir);
  await mkdir(path.join(rootDir, 'server'), { recursive: true });
  await writeFile(path.join(rootDir, 'server', 'runtime.ts'), 'export {};\n');
  await writeFile(
    path.join(rootDir, 'config.example.yml'),
    'client:\n  app: {}\n',
  );
  const configFile = path.join(rootDir, 'config.yml');
  if (options.file !== null) await writeFile(configFile, options.file ?? FILE);

  const loadRuntime = async (): Promise<AppCommandRuntime> => {
    if (options.loads === false)
      throw new Error(
        'The configuration does not load: private-runtime-value.',
      );
    const env = options.environment ?? {};
    const file = env.APP_CONFIG_FILE
      ? path.resolve(rootDir, env.APP_CONFIG_FILE)
      : configFile;
    const config = new AppConfig().loadFile(file, { optional: true });
    await config.loadAll();
    const sections = defaultAppConfigs({
      server: defineAppConfig({
        defaults: { port: 13000 },
        env: {
          APP_SERVER_PORT: envInteger('port'),
          APP_SERVER_NAME: envString('name'),
          APP_PRIVATE_VALUE: envString('privateValue', { secret: true }),
        },
      }),
      logging: defineAppConfig({
        defaults: { level: 'info' },
        writable: ['level'],
        apply: { level: 'live' },
        env: { APP_LOG_LEVEL: envString('level') },
        validate: (value: { level?: string }, context) => {
          // Stands in for the runtime's level check, which refuses startup on an unsupported level.
          if (value.level === 'loud')
            context.error('level', 'Use a supported logging level.', {
              fix: 'Set logging.level to info or debug.',
            });
        },
      }),
      mailers: defineAppConfig({ defaults: {} }),
      ...options.sections,
      drive: defineAppConfig({
        defaults: { main: { driver: 'local' } },
        variants: { '*': { by: 'driver', fields: { local: ['location'] } } },
      }),
      caching: defineAppConfig({
        defaults: { providers: { main: { driver: 'memory' } } },
        variants: {
          'providers.*': { by: 'driver', fields: { memory: ['maxSize'] } },
        },
      }),
      database: defineAppDatabaseConfig(() => ({
        connections: {
          main: { dialect: 'postgres', database: 'example' },
        },
      })),
      notification: defineAppConfig({ defaults: {} }),
      i18n: defineAppConfig({ defaults: {} }),
    });
    config.mergeDefaults(sections({} as never));
    config.defineSections(sections.sections!);
    await config.loadSectionEnvironment(env);
    const runtime = {
      config,
      env,
      paths: createAppPaths({ rootDir, deploymentRootDir: '.' }),
      scope: { destroy: async () => undefined },
    };
    return runtime as unknown as AppCommandRuntime;
  };

  return { rootDir, configFile, loadRuntime };
}

describe('runConfigSet', () => {
  it('writes a child under an empty YAML section and preserves comments', async () => {
    const file = FILE + '# Mail settings\nmailers: # Named senders\n';
    const fixture = await createApplication({ file });
    const output = await runAppCommand(bindAppCommand(AppConfigSet, fixture), [
      'mailers.system.transport=smtp',
      '--json',
    ]);
    expect(output.json()).toMatchObject({
      status: 'success',
      result: { data: { created: ['mailers.system.transport'] } },
    });
    const updated = await readFile(fixture.configFile, 'utf8');
    expect(updated.startsWith(FILE)).toBe(true);
    expect(updated).toContain('# Mail settings');
    expect(updated).toContain('# Named senders');
    expect(updated).toContain('  system:\n    transport: smtp\n');
  });

  it('sets several values in one write and keeps every comment', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication();

    const result = await runConfigSet({
      rootDir,
      assignments: [
        'server.port=14000',
        'database.connections.main.host=db.internal',
      ],
      loadRuntime,
      environment: {},
    });

    expect(result.changed).toEqual([
      'server.port',
      'database.connections.main.host',
    ]);
    expect(result.warnings).toEqual([]);
    const written = await readFile(configFile, 'utf8');
    expect(written).toContain(
      '# The port the server listens on.\n  port: 14000',
    );
    expect(written).toContain('host: db.internal');
    expect(written).toContain('# The application configuration.');
  });

  it('reads values the way YAML does, and keeps quoted text as text', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication();

    await runConfigSet({
      rootDir,
      assignments: [
        'server.port=14000',
        'server.startLog=false',
        'i18n.defaultLocale="zh-CN"',
        'server.name="13000"',
      ],
      loadRuntime,
      environment: {},
    });

    const written = await readFile(configFile, 'utf8');
    expect(written).toContain('port: 14000');
    expect(written).toContain('startLog: false');
    expect(written).toContain('name: "13000"');
    expect(written).toMatch(/i18n:\n {2}defaultLocale: "?zh-CN"?/u);
  });

  /** A typo fails here instead of being written into a section nothing reads. */
  it('refuses a section the application does not know, and names the one meant', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication();

    const error = await runConfigSet({
      rootDir,
      assignments: ['server.port=14000', 'databse.connections.main.host=x'],
      loadRuntime,
      environment: {},
    }).catch((cause: unknown) => cause as ConfigSetError);

    expect(error).toBeInstanceOf(ConfigSetError);
    expect(error.reason).toBe('unknown-key');
    expect(error.message).toContain('Did you mean "database"?');
    // Nothing was written, not even the valid assignment before it.
    expect(await readFile(configFile, 'utf8')).toBe(FILE);
  });

  it('knows the sections config.example.yml documents', async () => {
    const { rootDir, loadRuntime } = await createApplication();

    await expect(
      runConfigSet({
        rootDir,
        assignments: ['client.app.title=Mine'],
        loadRuntime,
        environment: {},
      }),
    ).resolves.toMatchObject({ changed: ['client.app.title'] });
  });

  /** Setting a value is also how a broken configuration is repaired, so a runtime that does not load cannot block it. */
  it('still sets values when the configuration does not load', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication({
      loads: false,
    });

    const result = await runConfigSet({
      rootDir,
      assignments: ['database.connections.main.host=db.internal'],
      loadRuntime,
      environment: {},
    });

    expect(await readFile(configFile, 'utf8')).toContain('host: db.internal');
    expect(result.unconfirmed).toEqual(['database.connections.main.host']);
    expect(result.warnings.join('\n')).toContain('does not load');
    expect(JSON.stringify(result)).not.toContain('private-runtime-value');
  });

  it('reads a value from the environment with --from-env and never echoes it', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication();

    const result = await runConfigSet({
      rootDir,
      assignments: ['database.connections.main.password=MAIN_DB_PASSWORD'],
      fromEnv: true,
      loadRuntime,
      environment: { MAIN_DB_PASSWORD: 's3cret' },
    });

    expect(await readFile(configFile, 'utf8')).toContain('password: s3cret');
    expect(JSON.stringify(result)).not.toContain('s3cret');
  });

  it('refuses --from-env when the variable is not set', async () => {
    const { rootDir, loadRuntime } = await createApplication();

    await expect(
      runConfigSet({
        rootDir,
        assignments: ['database.connections.main.password=MAIN_DB_PASSWORD'],
        fromEnv: true,
        loadRuntime,
        environment: {},
      }),
    ).rejects.toMatchObject({ reason: 'environment-variable-missing' });
  });

  it('blocks an existing environment variable name on a sensitive path unless explicitly literal', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication();
    const options = {
      rootDir,
      loadRuntime,
      assignments: ['database.connections.main.password=MAIN_DB_PASSWORD'],
      environment: { MAIN_DB_PASSWORD: 'fixture-private-value' },
    };
    await expect(runConfigSet(options)).rejects.toMatchObject({
      reason: 'invalid-assignment',
      message: expect.stringContaining('--literal'),
    });
    expect(await readFile(configFile, 'utf8')).toBe(FILE);
    const written = await runConfigSet({ ...options, literal: true });
    expect(await readFile(configFile, 'utf8')).toContain(
      'password: MAIN_DB_PASSWORD',
    );
    expect(JSON.stringify(written)).not.toContain('fixture-private-value');
  });

  it('validates a JSON file batch atomically and keeps comments on a valid write', async () => {
    const fixture = await createApplication();
    const patch = path.join(fixture.rootDir, 'patch.json');
    const command = bindAppCommand(AppConfigSet, fixture);
    const value = { provider: 'resend', from: 'App <a@b.example>' };
    await writeFile(
      patch,
      JSON.stringify({ 'mailers.system': value, 'logging.level': 'loud' }),
    );
    const invalid = await runAppCommand(command, [
      '--from-file',
      patch,
      '--json',
    ]);
    expect(invalid.exitCode).toBe(2);
    expect(invalid.json()).toMatchObject({
      error: {
        code: 'CONFIG_INVALID',
        details: {
          paths: [expect.objectContaining({ path: 'logging.level' })],
        },
      },
    });
    expect(await readFile(fixture.configFile, 'utf8')).toBe(FILE);
    await writeFile(patch, JSON.stringify([{ path: 'mailers.system', value }]));
    const valid = await runAppCommand(command, [
      '--from-file',
      patch,
      '--json',
    ]);
    expect(valid.json()).toMatchObject({
      result: { data: { target: 'file', takesEffect: 'restart' } },
    });
    const written = await readFile(fixture.configFile, 'utf8');
    expect(written).toContain('# The application configuration.');
    expect(written).toContain('from: App <a@b.example>');
  });

  it('warns when a secret is given on the command line', async () => {
    const { rootDir, loadRuntime } = await createApplication();

    const result = await runConfigSet({
      rootDir,
      assignments: ['database.connections.main.password=hunter2'],
      loadRuntime,
      environment: {},
    });

    expect(result.warnings.join('\n')).toContain('--from-env');
  });

  /** Written, and changing nothing: the one outcome that looks like success. */
  it('reports a key the environment overrides', async () => {
    const { rootDir, loadRuntime } = await createApplication({
      environment: { APP_SERVER_PORT: '15000' },
    });

    const result = await runConfigSet({
      rootDir,
      assignments: ['server.port=16000'],
      loadRuntime,
      environment: {},
    });

    expect(result.warnings).toEqual([
      expect.stringContaining(
        'server.port was changed in config.yml, but environment variable APP_SERVER_PORT overrides it',
      ),
    ]);
  });

  it.each([
    ['server.port=[1,2]', 'invalid-assignment'],
    ['server.port={port: 1}', 'invalid-assignment'],
    ['server.port', 'invalid-assignment'],
    ['server..port=1', 'invalid-assignment'],
    ['notification.channels.type=im', 'not-a-section'],
  ])('refuses %s', async (assignment, reason) => {
    const { rootDir, loadRuntime } = await createApplication();

    await expect(
      runConfigSet({
        rootDir,
        assignments: [assignment],
        loadRuntime,
        environment: {},
      }),
    ).rejects.toMatchObject({ reason });
  });

  it('sends an unconfigured application to config:init', async () => {
    const { rootDir, loadRuntime } = await createApplication({ file: null });

    await expect(
      runConfigSet({
        rootDir,
        assignments: ['server.port=1'],
        loadRuntime,
        environment: {},
      }),
    ).rejects.toMatchObject({
      reason: 'not-configured',
      suggestion: {
        run: { command: 'pnpm', args: ['nocobase', 'config', 'init'] },
      },
    });
  });

  it('writes to the file APP_CONFIG_FILE names', async () => {
    const { rootDir, loadRuntime } = await createApplication();
    const elsewhere = path.join(rootDir, 'etc.yml');
    await writeFile(elsewhere, 'server:\n  port: 1\n');

    const result = await runConfigSet({
      rootDir,
      assignments: ['server.port=2'],
      loadRuntime,
      environment: { APP_CONFIG_FILE: 'etc.yml' },
    });

    expect(result.configFile).toBe(elsewhere);
    expect(await readFile(elsewhere, 'utf8')).toContain('port: 2');
  });
});

describe('config set --json', () => {
  const run = async (
    argv: readonly string[],
    options: Parameters<typeof createApplication>[0] = {},
  ) => {
    const { rootDir, configFile, loadRuntime } =
      await createApplication(options);
    const output = await runAppCommand(
      bindAppCommand(AppConfigSet, { rootDir, loadRuntime }),
      argv,
      rootDir,
    );
    return { output, configFile };
  };

  it('returns what it changed, and carries what it could not confirm as warnings', async () => {
    const { output, configFile } = await run(
      ['--json', 'server.port=16000', 'database.connections.main.password=x'],
      { environment: { APP_SERVER_PORT: '15000' } },
    );

    expect(output.exitCode).toBeUndefined();
    expect(output.json()).toEqual({
      schemaVersion: 1,
      ok: true,
      command: expect.any(String),
      status: 'success',
      result: {
        configFile,
        changed: ['server.port', 'database.connections.main.password'],
        data: {
          configFile,
          revision: configTextRevision(await readFile(configFile, 'utf8')),
          changed: ['server.port', 'database.connections.main.password'],
          created: ['database.connections.main.password'],
          unknownToDefaults: [],
          unchanged: [],
          shadowed: [{ path: 'server.port', variable: 'APP_SERVER_PORT' }],
          target: 'file',
          storeName: 'none',
          takesEffect: 'shadowed',
          suggestions: [
            { message: expect.stringContaining('APP_SERVER_PORT') },
          ],
          unconfirmed: [],
        },
      },
      warnings: [
        expect.stringContaining('looks like a secret'),
        expect.stringContaining(
          'server.port was changed in config.yml, but environment variable APP_SERVER_PORT overrides it',
        ),
      ],
    });
  });

  it('prints the warnings for people on stderr', async () => {
    const { output } = await run(['server.port=16000'], {
      environment: { APP_SERVER_PORT: '15000' },
    });

    expect(output.stdout).toContain('Updated ');
    expect(output.stdout).not.toContain('server.port was changed');
    // oclif wraps a warning to the terminal width, so only its start is compared.
    expect(output.stderr).toContain('Warning: server.port was changed');
  });

  it('sends an unconfigured application to config init, as a command it can run', async () => {
    const { output } = await run(['--json', 'server.port=1'], { file: null });

    expect(output.exitCode).toBe(1);
    expect(output.json()).toMatchObject({
      ok: false,
      error: {
        code: 'NOT_CONFIGURED',
        suggestions: [
          {
            message: 'Write one first:',
            run: { command: 'pnpm', args: ['nocobase', 'config', 'init'] },
          },
        ],
      },
    });
  });

  it('refuses an unknown section as invalid usage, with the nearest one in details', async () => {
    const { output } = await run(['--json', 'databse.connections.main.host=x']);

    expect(output.exitCode).toBe(2);
    expect(output.json()).toMatchObject({
      ok: false,
      error: {
        code: 'UNKNOWN_KEY',
        message: expect.stringContaining('Did you mean "database"?'),
        details: {
          key: 'databse.connections.main.host',
          suggestion: 'database',
        },
      },
    });
  });
});

function createMemoryStore(
  options: {
    readonly name?: string;
    readonly shared?: boolean;
    readonly supportsSecrets?: boolean;
    readonly entries?: Record<string, unknown>;
    readonly nodes?: () => readonly ConfigNodeStatus[];
  } = {},
) {
  const name = options.name ?? 'memory';
  let snapshot: ConfigStoreSnapshot = {
    revision: '0',
    entries: { ...options.entries },
  };
  const store: ConfigStore = {
    name,
    shared: options.shared ?? false,
    ...(options.supportsSecrets === undefined
      ? {}
      : { supportsSecrets: options.supportsSecrets }),
    read: () => Promise.resolve(snapshot),
    write(changes, writeOptions) {
      if (writeOptions.expectedRevision !== snapshot.revision)
        return Promise.reject(new ConfigRevisionConflictError());
      snapshot = {
        revision: String(Number(snapshot.revision) + 1),
        entries: applyConfigStoreChanges(snapshot.entries, changes),
      };
      return Promise.resolve(snapshot);
    },
  };
  class MemoryStoreProvider extends ServiceProvider<Application<AppConfig>> {
    public readonly name: string = `test/${name}-store`;
    public override register(): void {
      this.app.container.resolve(configStoreRegistryToken).register(
        name,
        () => store,
        options.nodes
          ? {
              createNodeStatusReader: () => ({
                storeRevision: () => Promise.resolve(snapshot.revision),
                nodes: () => Promise.resolve(options.nodes!()),
              }),
            }
          : undefined,
      );
    }
  }
  return {
    store,
    provider: MemoryStoreProvider,
    snapshot: () => snapshot,
    seed: (next: ConfigStoreSnapshot) => {
      snapshot = next;
    },
  };
}

describe('configuration file commands', () => {
  it('reports the store source and detects it shadowing a YAML edit', async () => {
    const memory = createMemoryStore({
      entries: { 'logging.level': 'debug' },
    });
    const fixture = await createApplication({
      file: FILE + '\nconfig:\n  store:\n    type: memory\n',
    });
    const context = {
      ...fixture,
      createApp: (runtime: AppCommandRuntime) => {
        const app = new Application({
          config: runtime.config,
          paths: runtime.paths,
        });
        app.addServiceProvider(memory.provider);
        return app;
      },
    };
    const get = await runAppCommand(bindAppCommand(AppConfigGet, context), [
      'logging.level',
      '--json',
    ]);
    expect(get.json()).toMatchObject({
      result: {
        data: {
          items: [
            {
              path: 'logging.level',
              source: 'store',
              value: 'debug',
              provenance: { source: 'store' },
            },
          ],
        },
      },
    });
    const edit = await runAppCommand(bindAppCommand(AppConfigSet, context), [
      'logging.level=trace',
      '--target',
      'file',
      '--json',
    ]);
    expect(edit.json()).toMatchObject({
      result: { data: { shadowed: [{ path: 'logging.level', by: 'store' }] } },
    });
    expect(await readFile(fixture.configFile, 'utf8')).toContain(
      'level: trace',
    );
    expect(memory.snapshot().entries['logging.level']).toBe('debug');
  });

  it('fixes an invalid YAML value while a store is configured', async () => {
    const memory = createMemoryStore();
    const fixture = await createApplication({
      file:
        FILE + 'logging:\n  level: loud\nconfig:\n  store:\n    type: memory\n',
    });
    expect(await readFile(fixture.configFile, 'utf8')).toContain('level: loud');
    const context = {
      ...fixture,
      createApp: (runtime: AppCommandRuntime) => {
        const app = new Application({
          config: runtime.config,
          paths: runtime.paths,
        });
        app.addServiceProvider(memory.provider);
        return app;
      },
    };
    const edit = await runAppCommand(bindAppCommand(AppConfigSet, context), [
      'logging.level=info',
      '--target',
      'file',
      '--json',
    ]);
    expect(edit.json()).toMatchObject({ ok: true });
    expect(await readFile(fixture.configFile, 'utf8')).toContain('level: info');
  });

  it('recognizes new caching providers without application variant declarations', async () => {
    const { rootDir, configFile } = await createApplication({
      file: 'caching:\n  providers: {}\n',
    });
    await writeFile(
      path.join(rootDir, 'package.json'),
      JSON.stringify({ name: '@example/config-set' }),
    );
    const command = bindAppCommand(AppConfigSet, {
      rootDir,
      loadRuntime: () =>
        resolveStandaloneAppRuntime(
          {
            createAppConfig: () => new AppConfig().loadFile(configFile),
            plugins: defineServerPlugins([]),
            serviceProviders: [],
            routes: [],
          },
          { rootDir, prepareDatabaseDrivers: false },
        ),
    });
    const assignments = [
      'caching.providers.local.driver=memory',
      'caching.providers.local.maxSize=50',
      'caching.providers.remote.driver=redis',
      'caching.providers.remote.host=cache.internal',
    ];

    for (const flags of [['--dry-run'], []]) {
      const output = await runAppCommand(command, [
        ...assignments,
        ...flags,
        '--json',
      ]);
      expect(output.json()).toMatchObject({ ok: true, warnings: [] });
    }
    expect(await readFile(configFile, 'utf8')).toContain('maxSize: 50');
  });

  it('uses the requested dialect for a batch preview and the effective dialect for a write', async () => {
    const fixture = await createApplication({
      file: FILE.replace('postgres', 'mysql'),
    });
    const actual = await runConfigSet({
      ...fixture,
      assignments: [
        'database.connections.main.host=x',
        'database.connections.main.filename=x',
      ],
    });
    expect(actual.warnings).toEqual([
      'database.connections.main.filename does not belong to dialect=mysql.',
    ]);
    const preview = await runConfigSet({
      ...fixture,
      dryRun: true,
      assignments: [
        'database.connections.main.database=x',
        'database.connections.main.dialect=sqlite',
        'database.connections.main.filename=y',
      ],
    });
    expect(preview.warnings).toEqual([]);
    expect(await readFile(fixture.configFile, 'utf8')).toContain(
      'dialect: mysql',
    );
  });

  it('warns only about new keys outside the effective config, open maps and variants', async () => {
    const fixture = await createApplication({
      environment: { APP_SERVER_NAME: 'environment-name' },
      file: FILE.replace('postgres', 'mysql').concat(
        'logging:\n  format: console\n',
      ),
    });
    const result = await runConfigSet({
      ...fixture,
      assignments: [
        'logging.format=json',
        'logging.level=debug',
        'logging.levle=debug',
        'server.name=file-name',
        'database.connections.main.host=mysql.internal',
        'database.connections.main.poolSize=5',
        'drive.backup.region=x',
        'caching.providers.redis.host=x',
        'mailers.primary.host=x',
      ],
    });
    expect(result.created).toEqual([
      'logging.level',
      'logging.levle',
      'server.name',
      'database.connections.main.poolSize',
      'drive.backup.region',
      'caching.providers.redis.host',
      'mailers.primary.host',
    ]);
    expect(result.unknownToDefaults).toEqual(['logging.levle']);
    expect(
      result.warnings.filter((warning) =>
        warning.includes('new configuration key'),
      ),
    ).toEqual([expect.stringContaining('logging.levle')]);
    expect(result.shadowed).toEqual([
      { path: 'server.name', variable: 'APP_SERVER_NAME' },
    ]);
  });

  it('previews a set with a usable revision, then reports an unchanged repeat', async () => {
    const { rootDir, configFile, loadRuntime } = await createApplication();
    const command = bindAppCommand(AppConfigSet, { rootDir, loadRuntime });
    const assignment = 'server.port=14500';
    const revision = configTextRevision(FILE);
    const preview = await runAppCommand(command, [
      assignment,
      '--dry-run',
      '--if-revision',
      revision,
      '--json',
    ]);
    expect(preview.json()).toMatchObject({
      ok: true,
      status: 'success-noop',
      result: {
        data: {
          revision,
          planned: [{ path: 'server.port', op: 'set', created: false }],
        },
      },
    });
    expect(await readFile(configFile, 'utf8')).toBe(FILE);
    const update = await runAppCommand(command, [
      assignment,
      '--if-revision',
      revision,
      '--json',
    ]);
    expect(update.json()).toMatchObject({ status: 'success' });
    const written = await readFile(configFile, 'utf8');
    const repeat = await runAppCommand(command, [assignment, '--json']);
    expect(repeat.json()).toMatchObject({
      status: 'success-noop',
      result: {
        data: {
          changed: [],
          unchanged: ['server.port'],
          revision: configTextRevision(written),
        },
      },
    });
    expect(await readFile(configFile, 'utf8')).toBe(written);
  });

  it.each([AppConfigSet, AppConfigUnset])(
    'reports an existing configuration lock without changing the file',
    async (type) => {
      const fixture = await createApplication();
      const lockPath = `${fixture.configFile}.lock`;
      await writeFile(lockPath, '');
      const output = await runAppCommand(bindAppCommand(type, fixture), [
        type === AppConfigSet ? 'server.port=14500' : 'server.port',
        '--json',
      ]);
      expect(output.exitCode).toBe(1);
      expect(output.json()).toMatchObject({
        error: {
          code: 'CONFIG_FILE_LOCKED',
          message: expect.stringContaining('configuration file is locked'),
          details: { lockPath },
        },
      });
      expect(await readFile(fixture.configFile, 'utf8')).toBe(FILE);
      expect(await readFile(lockPath, 'utf8')).toBe('');
    },
  );

  it.each([AppConfigSet, AppConfigUnset])(
    'rejects a stale revision before writing',
    async (type) => {
      const { rootDir, configFile, loadRuntime } = await createApplication();
      const command = bindAppCommand(type, { rootDir, loadRuntime });
      const output = await runAppCommand(command, [
        type === AppConfigSet ? 'server.port=14500' : 'server.port',
        '--if-revision',
        '0000000000000000',
        '--json',
      ]);
      expect(output.exitCode).toBe(1);
      expect(output.json()).toMatchObject({
        ok: false,
        error: {
          code: 'REVISION_CONFLICT',
          details: { currentRevision: configTextRevision(FILE) },
          suggestions: [
            {
              run: {
                command: 'pnpm',
                args: ['nocobase', 'config', 'get', '--json'],
              },
            },
          ],
        },
      });
      expect(await readFile(configFile, 'utf8')).toBe(FILE);
    },
  );

  it('does not quote YAML parser diagnostics or a from-env value on failure', async () => {
    const file = 'server:\n  privateValue: [not-for-output\n';
    const { rootDir, configFile, loadRuntime } = await createApplication({
      file,
    });
    vi.stubEnv('CONFIG_TEST_VALUE', 'not-for-output-either');
    const output = await runAppCommand(
      bindAppCommand(AppConfigSet, { rootDir, loadRuntime }),
      ['logging.level=CONFIG_TEST_VALUE', '--from-env', '--json'],
    );
    expect(output.exitCode).toBe(2);
    expect(output.json()).toMatchObject({
      error: { code: 'INVALID_ASSIGNMENT' },
    });
    expect(output.stdout + output.stderr).not.toContain('not-for-output');
    expect(await readFile(configFile, 'utf8')).toBe(file);
  });

  it('uses the public parent in file unset shadow diagnostics for an environment-mapped secret key', async () => {
    const secretKey = 'sk-marker-secret';
    const fixture = await createApplication({
      file: `vault:\n  apiKeys:\n    ${secretKey}: file\n`,
      environment: { APP_VAULT_VALUE: 'from-env-value' },
      sections: {
        vault: defineAppConfig({
          defaults: { apiKeys: { [secretKey]: '' } },
          env: { APP_VAULT_VALUE: envString(`apiKeys.${secretKey}`) },
        }),
      },
    });
    const output = await runAppCommand(
      bindAppCommand(AppConfigUnset, fixture),
      [`vault.apiKeys.${secretKey}`, '--target', 'file', '--json'],
    );
    expect(output.json()).toMatchObject({
      result: {
        data: {
          shadowed: [{ path: 'vault.apiKeys', variable: 'APP_VAULT_VALUE' }],
          suggestions: [{ message: expect.stringContaining('vault.apiKeys') }],
        },
      },
    });
    const envelope = JSON.parse(output.stdout);
    const { shadowed, suggestions } = envelope.result.data;
    expect(
      JSON.stringify({ shadowed, suggestions, warnings: envelope.warnings }),
    ).not.toContain(secretKey);
    expect(output.stderr).not.toContain(secretKey);
  });

  it('distinguishes unset fixed settings from unknown paths in config get', async () => {
    const fixture = await createApplication({
      sections: {
        api: defineAppConfig({ defaults: {}, writable: ['timeout'] }),
      },
    });
    const output = await runAppCommand(bindAppCommand(AppConfigGet, fixture), [
      'api.timeout',
      'api.unknown',
      '--explain',
      '--json',
    ]);
    expect(output.json()).toMatchObject({
      result: {
        data: {
          items: [{ path: 'api.timeout', value: null, apply: 'restart' }],
          missing: ['api.unknown'],
        },
      },
    });
  });

  it('unsets leaves with default, env and absent fallbacks and keeps surrounding text', async () => {
    const file =
      '# Settings\nlogging:\n  level: debug\n  # Keep formatting\n  format: pretty\nserver:\n  port: 13000\nunknown:\n  typo: null\n';
    const fixture = await createApplication({
      file,
      environment: { APP_SERVER_PORT: '15000' },
    });
    const command = bindAppCommand(AppConfigUnset, fixture);
    const paths = ['logging.level', 'server.port', 'unknown.typo'];
    const preview = await runAppCommand(command, [
      ...paths,
      '--dry-run',
      '--json',
    ]);
    expect(preview.json()).toMatchObject({
      status: 'success-noop',
      result: {
        data: {
          revision: configTextRevision(file),
          planned: paths.map((path) => ({ path, op: 'unset', created: false })),
        },
      },
    });
    expect(await readFile(fixture.configFile, 'utf8')).toBe(file);
    const output = await runAppCommand(command, [...paths, '--json']);
    expect(output.json()).toMatchObject({
      schemaVersion: 1,
      ok: true,
      status: 'success',
      result: {
        data: {
          configFile: fixture.configFile,
          revision: configTextRevision(
            await readFile(fixture.configFile, 'utf8'),
          ),
          removed: paths,
          missing: [],
          fallback: {
            'logging.level': 'default',
            'server.port': 'env',
            'unknown.typo': 'none',
          },
          shadowed: [{ path: 'server.port', variable: 'APP_SERVER_PORT' }],
          unconfirmed: [],
        },
      },
    });
    const written = await readFile(fixture.configFile, 'utf8');
    expect(written).toBe(
      '# Settings\nlogging:\n  # Keep formatting\n  format: pretty\nserver: {}\nunknown: {}\n',
    );
    const repeat = await runAppCommand(command, [...paths, '--json']);
    expect(repeat.json()).toMatchObject({
      status: 'success-noop',
      result: {
        data: {
          removed: [],
          missing: paths,
          fallback: {},
          revision: configTextRevision(written),
        },
      },
    });
    expect(await readFile(fixture.configFile, 'utf8')).toBe(written);
  });

  it('requires --entry for a map and rejects the whole batch without it', async () => {
    const file = FILE + 'drive:\n  backup:\n    driver: local\n';
    const fixture = await createApplication({ file });
    const command = bindAppCommand(AppConfigUnset, fixture);
    const refused = await runAppCommand(command, [
      'server.port',
      'drive.backup',
      '--json',
    ]);
    expect(refused.exitCode).toBe(2);
    expect(refused.json()).toMatchObject({
      error: {
        code: 'NOT_A_LEAF',
        suggestions: [
          {
            run: {
              command: 'pnpm',
              args: ['nocobase', 'config', 'unset', 'drive.backup', '--entry'],
            },
          },
        ],
      },
    });
    expect(await readFile(fixture.configFile, 'utf8')).toBe(file);
    const removed = await runAppCommand(command, [
      'drive.backup',
      '--entry',
      '--json',
    ]);
    expect(removed.json()).toMatchObject({
      status: 'success',
      result: { data: { removed: ['drive.backup'] } },
    });
    expect(await readFile(fixture.configFile, 'utf8')).toBe(
      FILE + 'drive: {}\n',
    );
  });

  it('edits a writable file in a read-only deployment directory', async () => {
    const fixture = await createApplication();
    await chmod(fixture.rootDir, 0o500);
    try {
      const result = await runConfigSet({
        ...fixture,
        assignments: ['server.port=14500'],
        ifRevision: configTextRevision(FILE),
      });
      expect(result.changed).toEqual(['server.port']);
      expect(await readFile(fixture.configFile, 'utf8')).toBe(
        FILE.replace('13000', '14500'),
      );
    } finally {
      await chmod(fixture.rootDir, 0o700);
    }
  });

  it('uses APP_CONFIG_FILE and leaves unsupported formats untouched', async () => {
    const fixture = await createApplication();
    const alternate = path.join(fixture.rootDir, 'alternate.yaml');
    await writeFile(alternate, 'logging:\n  level: debug\n');
    await expect(
      runConfigUnset({
        ...fixture,
        paths: ['logging.level'],
        environment: { APP_CONFIG_FILE: 'alternate' },
      }),
    ).resolves.toMatchObject({
      configFile: alternate,
      removed: ['logging.level'],
    });
    expect(await readFile(alternate, 'utf8')).toBe('logging: {}\n');
    expect(await readFile(fixture.configFile, 'utf8')).toBe(FILE);

    const jsonFile = path.join(fixture.rootDir, 'alternate.json');
    await writeFile(jsonFile, '{"logging":{"level":"warn"}}\n');
    await expect(
      runConfigUnset({
        ...fixture,
        paths: ['logging.level'],
        environment: { APP_CONFIG_FILE: 'alternate.json' },
      }),
    ).rejects.toMatchObject({ reason: 'unsupported-format' });
    expect(await readFile(jsonFile, 'utf8')).toBe(
      '{"logging":{"level":"warn"}}\n',
    );
  });

  it.each([AppConfigUnset, AppConfigGet])(
    'reports an application without a config file',
    async (type) => {
      const fixture = await createApplication({ file: null });
      const command = bindAppCommand(type, fixture);
      const output = await runAppCommand(command, ['logging.level', '--json']);
      expect(output.exitCode).toBe(1);
      expect(output.json()).toMatchObject({
        error: {
          code: 'NOT_CONFIGURED',
          suggestions: [
            { run: { command: 'pnpm', args: ['nocobase', 'config', 'init'] } },
          ],
        },
      });
    },
  );

  it.each([AppConfigUnset, AppConfigGet])(
    'rejects invalid paths',
    async (type) => {
      const fixture = await createApplication();
      const output = await runAppCommand(bindAppCommand(type, fixture), [
        'server.constructor',
        '--json',
      ]);
      expect(output.exitCode).toBe(2);
      expect(output.json()).toMatchObject({ error: { code: 'INVALID_PATH' } });
    },
  );

  it('gets effective leaves with their sources and redacts secrets in JSON and human output', async () => {
    const file =
      FILE +
      'auth:\n  password: file-private-value\n  credentials:\n    hidden-map-key: nested-private-value\n  endpoints:\n    - token: nested-private-value\n      host: internal\n';
    const fixture = await createApplication({
      file,
      environment: {
        APP_SERVER_PORT: '15000',
        APP_PRIVATE_VALUE: 'env-private-value',
      },
    });
    const command = bindAppCommand(AppConfigGet, fixture);
    const paths = [
      'logging',
      'server',
      'database.connections.main.host',
      'auth',
      'absent',
    ];
    const output = await runAppCommand(command, [...paths, '--json']);
    expect(output.json()).toMatchObject({
      schemaVersion: 1,
      ok: true,
      status: 'success',
      result: {
        data: {
          revision: configTextRevision(file),
          missing: ['absent'],
          items: [
            { path: 'logging.level', value: 'info', source: 'defaults' },
            {
              path: 'server.port',
              value: 15000,
              source: 'env',
              variable: 'APP_SERVER_PORT',
            },
            {
              path: 'server.privateValue',
              value: '[redacted]',
              source: 'env',
              variable: 'APP_PRIVATE_VALUE',
              secret: true,
            },
            {
              path: 'database.connections.main.host',
              value: 'localhost',
              source: 'deployment',
              sourceName: 'config.yml',
              provenance: { source: 'deployment', sourceName: 'config.yml' },
            },
            {
              path: 'auth.password',
              value: '[redacted]',
              source: 'deployment',
              secret: true,
            },
            {
              path: 'auth.credentials',
              value: '[redacted]',
              source: 'deployment',
              secret: true,
            },
            {
              path: 'auth.endpoints',
              value: [{ token: '[redacted]', host: 'internal' }],
              source: 'deployment',
            },
          ],
        },
      },
      warnings: [],
    });
    const human = await runAppCommand(command, paths);
    expect(human.stdout).toContain('server.privateValue = "[redacted]"');
    expect(
      output.stdout + output.stderr + human.stdout + human.stderr,
    ).not.toMatch(/private-value|hidden-map-key/u);
  });

  it('redacts URL passwords in scalar and list values in both output formats', async () => {
    const fixture = await createApplication({
      file:
        FILE +
        [
          'integrations:',
          '  url: postgresql://reader:pg-private%40example@db.example.test:5432,replica.example.test:5432/app',
          '  endpoint: https://api.example.test',
          '  pools:',
          '    - connectionString: redis://:redis-private@example.test/0',
          '      name: cache',
          '',
        ].join('\n'),
    });
    const command = bindAppCommand(AppConfigGet, fixture);
    const output = await runAppCommand(command, ['integrations', '--json']);
    expect(output.json()).toMatchObject({
      ok: true,
      result: {
        data: {
          items: [
            {
              path: 'integrations.url',
              value: '[redacted]',
              source: 'deployment',
              secret: true,
            },
            {
              path: 'integrations.endpoint',
              value: 'https://api.example.test',
            },
            {
              path: 'integrations.pools',
              value: [{ connectionString: '[redacted]', name: 'cache' }],
            },
          ],
        },
      },
    });
    const human = await runAppCommand(command, ['integrations']);
    expect(human.stdout).toContain('integrations.url = "[redacted]"');
    expect(human.stdout).toContain('"connectionString":"[redacted]"');
    expect(human.stdout).toContain('https://api.example.test');
    expect(
      output.stdout + output.stderr + human.stdout + human.stderr,
    ).not.toMatch(/pg-private|redis-private/u);
  });

  it.each([
    {
      value:
        'postgres://db.test/app?sslmode=require&P%61sSword=cli%20fixture&password=second-fixture#options',
      masked:
        'postgres://db.test/app?sslmode=require&P%61sSword=[redacted]&password=[redacted]#options',
      copies: ['cli fixture', 'cli%20fixture', 'second-fixture'],
    },
    {
      value:
        'redis://db.test?AUTH=cache-fixture&name=cache%2Bmain&API_KEY=key-fixture',
      masked:
        'redis://db.test?AUTH=[redacted]&name=cache%2Bmain&API_KEY=[redacted]',
      copies: ['cache-fixture', 'key-fixture'],
    },
    {
      value:
        'Server=db.test;User Id=sa;;Password="cli;""fixture";Application Name=keep;',
      masked:
        'Server=db.test;User Id=sa;;Password=[redacted];Application Name=keep;',
      copies: ['cli;"fixture'],
    },
    {
      value: "host=db.test user=reader pwd='cli\\' fixture' sslmode=require",
      masked: 'host=db.test user=reader pwd=[redacted] sslmode=require',
      copies: ["cli' fixture"],
    },
  ])(
    'redacts connection properties and their exact copies in both output formats',
    async ({ value, masked, copies }) => {
      const fixture = await createApplication({
        file:
          FILE +
          'integrations:\n  connectionString: ' +
          JSON.stringify(value) +
          '\n' +
          '  copies: ' +
          JSON.stringify(copies) +
          '\n',
      });
      const command = bindAppCommand(AppConfigGet, fixture);
      const output = await runAppCommand(command, ['integrations', '--json']);
      const maskedCopies = copies.map(() => '[redacted]');
      expect(output.json()).toMatchObject({
        status: 'success',
        result: {
          data: {
            items: [
              { path: 'integrations.connectionString', value: masked },
              { path: 'integrations.copies', value: maskedCopies },
            ],
          },
        },
      });
      const human = await runAppCommand(command, ['integrations']);
      expect(human.stdout).toContain(
        'integrations.connectionString = ' + JSON.stringify(masked),
      );
      expect(human.stdout).toContain(
        'integrations.copies = ' + JSON.stringify(maskedCopies),
      );
    },
  );

  it('redacts copies of unselected secret strings and preserves ordinary numbers and booleans', async () => {
    const fixture = await createApplication({
      file:
        FILE +
        [
          'integrations:',
          '  label: file-fixture',
          '  labels: [env-fixture, public]',
          '  retries: 1',
          '  enabled: true',
          '  credentials:',
          '    password: file-fixture',
          '    version: 1',
          '    enabled: true',
          '',
        ].join('\n'),
      environment: { APP_PRIVATE_VALUE: 'env-fixture' },
    });
    const command = bindAppCommand(AppConfigGet, fixture);
    const paths = [
      'integrations.label',
      'integrations.labels',
      'integrations.retries',
      'integrations.enabled',
    ];
    const output = await runAppCommand(command, [...paths, '--json']);
    expect(output.json()).toMatchObject({
      status: 'success',
      result: {
        data: {
          items: [
            { path: 'integrations.label', value: '[redacted]', secret: true },
            { path: 'integrations.labels', value: ['[redacted]', 'public'] },
            { path: 'integrations.retries', value: 1 },
            { path: 'integrations.enabled', value: true },
          ],
        },
      },
    });
    const human = await runAppCommand(command, paths);
    expect(human.stdout).toContain('integrations.label = "[redacted]"');
    expect(human.stdout).toContain(
      'integrations.labels = ["[redacted]","public"]',
    );
    expect(human.stdout).toContain('integrations.retries = 1 (config.yml)');
    expect(human.stdout).toContain('integrations.enabled = true (config.yml)');
    expect(output.stdout + human.stdout).not.toMatch(
      /file-fixture|env-fixture/u,
    );
  });

  it('directs an unloadable config to config check without exposing its diagnostic', async () => {
    const fixture = await createApplication({ loads: false });
    const output = await runAppCommand(bindAppCommand(AppConfigGet, fixture), [
      '--json',
    ]);
    expect(output.exitCode).toBe(1);
    expect(output.json()).toMatchObject({
      error: {
        code: 'CONFIG_NOT_LOADABLE',
        details: { revision: configTextRevision(FILE) },
        suggestions: [
          { run: { command: 'pnpm', args: ['nocobase', 'config', 'check'] } },
        ],
      },
    });
    expect(output.stdout + output.stderr).not.toContain(
      'private-runtime-value',
    );
  });
});

describe('configuration store commands', () => {
  async function storeApplication(
    environment: Record<string, string> = {},
    store = 'config:\n  store:\n    type: memory\n',
    options: Omit<Parameters<typeof createApplication>[0], 'environment'> = {},
  ) {
    const memory = createMemoryStore({
      name: 'memory',
      shared: false,
      supportsSecrets: false,
    });
    const fixture = await createApplication({
      file: FILE + store,
      environment,
      ...options,
    });
    return {
      ...fixture,
      snapshot: memory.snapshot,
      seed: memory.seed,
      createApp: (runtime: AppCommandRuntime) => {
        const app = new Application({
          config: runtime.config,
          paths: runtime.paths,
        });
        app.addServiceProvider(memory.provider);
        return app;
      },
    };
  }
  const run = (
    command: Parameters<typeof bindAppCommand>[0],
    context: Parameters<typeof bindAppCommand>[1],
    argv: readonly string[],
  ) => runAppCommand(bindAppCommand(command, context), [...argv, '--json']);

  async function variantApplication() {
    const fixture = await storeApplication(
      {},
      'config: {store: {type: memory}, locked: [delivery.providers.fixed]}\ndelivery: {providers: {work: {type: alpha, token: public-label, pin: v7}}}\n',
      {
        sections: {
          delivery: defineAppConfig({
            defaults: {},
            writable: ['providers.*.type'],
            dynamicEntries: { 'providers.*': { keyPattern: '^[a-z-]+$' } },
            variants: { 'providers.*': { by: 'type', fields: {} } },
          }),
        },
      },
    );
    return {
      ...fixture,
      loadRuntime: async () => {
        const runtime = await fixture.loadRuntime();
        runtime.config.registerConfigVariants([
          defineConfigVariant({
            section: 'delivery',
            group: 'providers.*',
            variant: 'alpha',
            fields: {
              token: { secret: false, writable: true },
              pin: { secret: true, writable: true },
            },
          }),
          defineConfigVariant({
            section: 'delivery',
            group: 'providers.*',
            variant: 'beta',
            fields: {
              token: { secret: true, writable: true },
              pin: { secret: false, writable: true },
            },
          }),
        ]);
        return runtime;
      },
    };
  }

  it('shows the settings of an entry whose name reads like a secret, except its secrets', async () => {
    const context = await variantApplication();
    const root = 'delivery.providers.corp-token';
    const saved = await run(AppConfigSet, context, [
      root,
      '--json-value',
      JSON.stringify({
        type: 'alpha',
        token: 'public-text',
        pin: 'pin-marker',
      }),
      '--target',
      'file',
    ]);
    expect(saved.json()).toMatchObject({ ok: true });
    const shown = await run(AppConfigGet, context, [root]);
    expect(shown.stdout).not.toContain('pin-marker');
    expect(shown.json()).toMatchObject({
      result: {
        data: {
          items: expect.arrayContaining([
            expect.objectContaining({ path: root + '.type', value: 'alpha' }),
            expect.objectContaining({
              path: root + '.token',
              value: 'public-text',
            }),
            expect.objectContaining({
              path: root + '.pin',
              value: '[redacted]',
            }),
          ]),
        },
      },
    });
  });

  it.each(['scalar', 'json'])(
    'protects newly sensitive settings on a %s type switch',
    async (format) => {
      const context = await variantApplication();
      const root = 'delivery.providers.work';
      const args = (token: string) =>
        format === 'scalar'
          ? [root + '.token=' + token, root + '.type=beta']
          : [root, '--json-value', JSON.stringify({ type: 'beta', token })];
      const preview = await run(AppConfigSet, context, [
        ...args('private-marker'),
        '--target',
        'file',
        '--dry-run',
      ]);
      expect(preview.json()).toMatchObject({
        ok: true,
        warnings: expect.arrayContaining([
          expect.stringMatching(/shell history.*--from-env/u),
        ]),
      });
      expect(preview.stdout + preview.stderr).not.toContain('private-marker');
      vi.stubEnv('DELIVERY_VALUE', 'fixture-value');
      for (const target of ['file', 'store', 'auto']) {
        const refused = await run(AppConfigSet, context, [
          ...args('DELIVERY_VALUE'),
          '--target',
          target,
        ]);
        expect(refused.json()).toMatchObject({
          error: {
            code: 'INVALID_ASSIGNMENT',
            message: expect.stringContaining('--from-env'),
          },
        });
      }
    },
  );

  it('checks batched entries against the new type without a shell history warning', async () => {
    const context = await variantApplication();
    const file = path.join(context.rootDir, 'changes.json');
    const args = ['--from-file', file, '--target', 'file', '--dry-run'];
    vi.stubEnv('DELIVERY_VALUE', 'fixture-value');
    const batch = (field: string) =>
      writeFile(
        file,
        JSON.stringify({
          'delivery.providers.work': {
            type: 'beta',
            [field]: 'DELIVERY_VALUE',
          },
        }),
      );
    await batch('token');
    expect((await run(AppConfigSet, context, args)).json()).toMatchObject({
      error: { code: 'INVALID_ASSIGNMENT' },
    });
    await batch('pin');
    const allowed = await run(AppConfigSet, context, args);
    expect(allowed.json()).toMatchObject({ ok: true });
    expect(allowed.stdout + allowed.stderr).not.toContain('shell history');
  });

  it('probes dynamic groups and new names, preserving scoped redaction and deployment locks', async () => {
    const context = await variantApplication();
    const output = await run(AppConfigGet, context, [
      'delivery.providers',
      'delivery.providers.new-name',
      'delivery.providers.fixed',
      '--explain',
    ]);
    expect(output.stdout + output.stderr).not.toContain('v7');
    expect(output.json()).toMatchObject({
      result: {
        data: {
          missing: [],
          revisions: { store: context.snapshot().revision },
          items: expect.arrayContaining([
            expect.objectContaining({
              path: 'delivery.providers.work.token',
              value: 'public-label',
            }),
            expect.objectContaining({
              path: 'delivery.providers.work.pin',
              value: '[redacted]',
              secret: true,
            }),
          ]),
          namedEntries: [
            {
              path: 'delivery.providers',
              recommendedTarget: 'store',
              keyPattern: '^[a-z-]+$',
              discriminator: 'type',
              variants: ['alpha', 'beta'],
              locked: false,
            },
            {
              path: 'delivery.providers.new-name',
              recommendedTarget: 'store',
              locked: false,
            },
            {
              path: 'delivery.providers.fixed',
              recommendedTarget: 'file',
              locked: true,
            },
          ],
        },
      },
    });
    const created = await run(AppConfigSet, context, [
      'delivery.providers.new-name',
      '--json-value',
      JSON.stringify({ type: 'alpha', token: 'plain' }),
    ]);
    expect(created.json()).toMatchObject({
      result: { data: { target: 'store', revision: '1' } },
    });
    expect(
      (
        await run(AppConfigUnset, context, ['delivery.providers.new-name'])
      ).json(),
    ).toMatchObject({ result: { data: { target: 'store', revision: '2' } } });
  });

  it('routes named JSON, leaf edits and resets to the store before a deployment entry exists', async () => {
    const context = await storeApplication({}, undefined, {
      sections: { mailers: defineMailersConfig() },
    });
    const root = 'mailers.system';
    const value = { provider: 'smtp', host: 'test', port: 25 };
    const create = [
      root,
      '--json-value',
      JSON.stringify(value),
      '--target',
      'auto',
    ];
    expect(
      (await run(AppConfigSet, context, [...create, '--dry-run'])).json(),
    ).toMatchObject({ result: { data: { target: 'store', dryRun: true } } });
    expect((await run(AppConfigSet, context, create)).json()).toMatchObject({
      result: { data: { revision: '1', takesEffect: 'now' } },
    });
    const update = await run(AppConfigSet, context, [
      root + '.port=465',
      root + '.secure=true',
    ]);
    expect(update.json()).toMatchObject({
      result: { data: { revision: '2', target: 'store' } },
    });
    const refused = await run(AppConfigSet, context, [
      root,
      '--json-value',
      JSON.stringify({
        provider: 'resend',
        apiKey: 'synthetic-private',
        from: 'ops@example.org',
      }),
      '--target',
      'store',
    ]);
    expect(refused.stdout + refused.stderr).not.toContain('synthetic-private');
    expect(refused.json()).toMatchObject({
      error: { code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' },
    });
    const stale = await run(AppConfigUnset, context, [
      root,
      '--target',
      'store',
      '--if-revision',
      '1',
    ]);
    expect(stale.json()).toMatchObject({
      error: { code: 'CONFIG_REVISION_CONFLICT' },
    });
    expect(
      (await run(AppConfigUnset, context, [root, '--target', 'store'])).json(),
    ).toMatchObject({ result: { data: { revision: '3' } } });
    expect(context.snapshot().entries).toEqual({});
    expect(await readFile(context.configFile, 'utf8')).not.toContain('mailers');
  });

  it('uses the probe revision to set and reset the store without removing the file baseline', async () => {
    const context = await storeApplication(
      {},
      'config:\n  store:\n    type: memory\nlogging:\n  level: warn\n',
    );
    const probe = await run(AppConfigGet, context, [
      'logging.level',
      '--explain',
    ]);
    const revision = String(context.snapshot().revision);
    expect(probe.json()).toMatchObject({
      result: { data: { revisions: { store: revision } } },
    });
    const written = await run(AppConfigSet, context, [
      'logging.level=debug',
      '--if-revision',
      revision,
    ]);
    expect(written.json()).toMatchObject({
      result: {
        data: { target: 'store', storeName: 'memory', takesEffect: 'now' },
      },
    });
    const stale = await run(AppConfigSet, context, [
      'logging.level=trace',
      '--if-revision',
      revision,
    ]);
    expect(stale.exitCode).toBe(2);
    expect(stale.json()).toMatchObject({
      error: { code: 'CONFIG_REVISION_CONFLICT' },
    });
    expect(context.snapshot().entries).toMatchObject({
      'logging.level': 'debug',
    });
    await run(AppConfigUnset, context, ['logging.level']);
    const repeat = await run(AppConfigUnset, context, ['logging.level']);
    expect(repeat.json()).toMatchObject({
      result: {
        data: {
          target: 'store',
          takesEffect: 'unchanged',
          hint: expect.stringContaining('--target file'),
        },
      },
    });
    expect(await readFile(context.configFile, 'utf8')).toContain('level: warn');
    expect(context.snapshot().entries).toEqual({});
  });

  it('rejects an unchanged Store write in strict mode when an environment variable still wins', async () => {
    const context = await storeApplication({ APP_LOG_LEVEL: 'warn' });
    context.seed({ revision: '1', entries: { 'logging.level': 'debug' } });
    const revision = context.snapshot().revision;
    const assignment = ['logging.level=debug'];
    const shadowing = {
      changed: false,
      revision,
      takesEffect: 'shadowed',
      shadowed: [{ path: 'logging.level', variable: 'APP_LOG_LEVEL' }],
      hint: expect.stringContaining('APP_LOG_LEVEL'),
    };

    const normal = await run(AppConfigSet, context, assignment);
    expect(normal.json()).toMatchObject({
      status: 'success-noop',
      result: { data: shadowing },
    });
    const strict = await run(AppConfigSet, context, [
      ...assignment,
      '--fail-on-shadowed',
    ]);
    expect(strict.exitCode).toBe(2);
    expect(strict.json()).toMatchObject({
      error: { code: 'CONFIG_SHADOWED', details: shadowing },
    });
    expect(context.snapshot().revision).toBe(revision);
    expect(context.snapshot().entries['logging.level']).toBe('debug');

    await run(AppConfigUnset, context, ['logging.level']);
    const repeatedReset = await run(AppConfigUnset, context, ['logging.level']);
    expect(repeatedReset.json()).toMatchObject({
      status: 'success-noop',
      result: {
        data: {
          changed: false,
          takesEffect: 'shadowed',
          hint: expect.stringMatching(/APP_LOG_LEVEL.*--target file/u),
        },
      },
    });
  });

  it('edits bootstrap paths offline and refuses mixed batches before opening the store', async () => {
    const fixture = await storeApplication(
      {},
      'config:\n  store:\n    type: memory\n  locked: [logging.level]\n',
    );
    const context = { ...fixture, createApp: vi.fn(fixture.createApp) };
    const written = await run(AppConfigSet, context, [
      'database.connections.main.host=db.internal',
    ]);
    expect(written.json()).toMatchObject({
      result: {
        data: { target: 'file', storeName: 'memory', takesEffect: 'restart' },
      },
    });
    const locked = await readFile(context.configFile, 'utf8');
    expect(locked).toContain('host: db.internal');
    const unlocked = FILE + 'config:\n  store:\n    type: memory\n';
    await writeFile(context.configFile, unlocked);
    const mixed = await run(AppConfigSet, context, [
      'logging.level=trace',
      'database.connections.main.host=elsewhere',
    ]);
    expect(mixed.exitCode).toBe(2);
    expect(mixed.json()).toMatchObject({
      error: {
        code: 'CONFIG_MIXED_TARGET',
        details: {
          filePaths: ['database.connections.main.host'],
          storePaths: ['logging.level'],
        },
      },
    });
    expect(await readFile(context.configFile, 'utf8')).toBe(unlocked);
    expect(context.createApp).not.toHaveBeenCalled();
  });

  it('reports a locked store override for automatic file edits', async () => {
    const context = await storeApplication();
    await run(AppConfigSet, context, ['logging.level=debug']);
    await run(AppConfigSet, context, [
      '--json-value',
      'config.locked=["logging"]',
    ]);

    const options = ['logging.level=warn', '--fail-on-shadowed'];
    const preview = await run(AppConfigSet, context, [...options, '--dry-run']);
    expect(preview.exitCode).toBe(2);
    expect(await readFile(context.configFile, 'utf8')).not.toContain('warn');

    const result = await run(AppConfigSet, context, options);
    expect(result.exitCode).toBe(2);
    expect(result.json()).toMatchObject({
      error: {
        code: 'CONFIG_SHADOWED',
        details: {
          target: 'file',
          takesEffect: 'shadowed',
          shadowed: [{ path: 'logging.level', by: 'store' }],
        },
        suggestions: [
          { message: expect.stringContaining('Remove the matching lock') },
        ],
      },
    });
    expect(await readFile(context.configFile, 'utf8')).toContain('level: warn');

    const repeat = await run(AppConfigSet, context, options);
    expect(repeat.json()).toMatchObject({
      error: {
        message: 'No change was saved. The value is still shadowed.',
        details: { changed: [] },
      },
    });
    const unset = await run(AppConfigUnset, context, ['logging.level']);
    expect(unset.json()).toMatchObject({
      result: {
        data: {
          target: 'file',
          removed: ['logging.level'],
          takesEffect: 'shadowed',
        },
      },
    });
    expect(context.snapshot().entries['logging.level']).toBe('debug');
  });

  it('validates a scalar file assignment before saving any of the batch', async () => {
    const context = await storeApplication({}, '');
    const result = await run(AppConfigSet, context, [
      'server.port=14000',
      'logging.level=loud',
    ]);
    expect(result.exitCode).toBe(2);
    expect(result.json()).toMatchObject({
      error: {
        code: 'CONFIG_INVALID',
        details: {
          paths: [
            {
              path: 'logging.level',
              message: 'Use a supported logging level.',
              fix: 'Set logging.level to info or debug.',
            },
          ],
        },
      },
    });
    expect(await readFile(context.configFile, 'utf8')).toBe(FILE);
  });

  it('reports the saved file edit on a strict shadowing failure', async () => {
    const context = await storeApplication();
    await run(AppConfigSet, context, ['logging.level=debug']);
    const result = await run(AppConfigSet, context, [
      'logging.level=warn',
      '--target',
      'file',
      '--fail-on-shadowed',
    ]);
    expect(result.exitCode).toBe(2);
    expect(result.json()).toMatchObject({
      error: {
        code: 'CONFIG_SHADOWED',
        details: {
          target: 'file',
          storeName: 'memory',
          takesEffect: 'shadowed',
        },
        suggestions: expect.arrayContaining([
          {
            message: expect.stringContaining(
              'config set logging.level=<value> --target store',
            ),
          },
          expect.objectContaining({
            run: {
              command: 'pnpm',
              args: [
                'nocobase',
                'config',
                'unset',
                'logging.level',
                '--target',
                'store',
              ],
            },
          }),
        ]),
      },
    });
    expect(await readFile(context.configFile, 'utf8')).toContain('level: warn');
    expect(context.snapshot().entries['logging.level']).toBe('debug');
  });

  it('writes, previews and resets stored values without starting the application', async () => {
    const context = await storeApplication();
    const preview = await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
      '--dry-run',
    ]);
    expect(preview.json()).toMatchObject({
      status: 'success-noop',
      result: {
        data: {
          dryRun: true,
          changed: true,
          changedPaths: ['logging.level'],
          takesEffect: 'now',
        },
      },
    });
    const written = await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    expect(written.json()).toMatchObject({
      status: 'success',
      result: {
        data: {
          target: 'store',
          changed: true,
          changedPaths: ['logging.level'],
          takesEffect: 'now',
        },
      },
    });
    expect(context.snapshot().entries['logging.level']).toBe('debug');
    expect(await readFile(context.configFile, 'utf8')).not.toContain('debug');
    const revision = (written.json().result as { data: { revision: string } })
      .data.revision;

    const again = await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    expect(again.json()).toMatchObject({
      status: 'success-noop',
      result: { data: { changed: false, changedPaths: [], revision } },
    });
    const equal = await run(AppConfigSet, context, [
      'logging.level=info',
      '--target',
      'store',
    ]);
    expect(equal.json()).toMatchObject({
      result: {
        data: {
          warnings: [
            expect.objectContaining({ code: 'CONFIG_STORE_EQUALS_BASE' }),
          ],
        },
      },
    });
    const listed = await run(AppConfigList, context, [
      '--status',
      'customized',
    ]);
    expect(listed.json()).toMatchObject({
      result: {
        data: {
          items: [
            {
              path: 'logging.level',
              value: 'info',
              baseValue: 'info',
              baseSource: { source: 'defaults' },
              status: 'customized',
              actions: ['set', 'reset'],
            },
          ],
        },
      },
    });
    const explained = await run(AppConfigGet, context, [
      'logging.level',
      '--explain',
    ]);
    expect(explained.json()).toMatchObject({
      result: {
        data: {
          explain: [
            {
              path: 'logging.level',
              layers: [
                { layer: 'defaults', value: 'info' },
                { layer: 'store', value: 'info' },
              ],
              effective: { source: 'store', status: 'customized' },
            },
          ],
        },
      },
    });

    const stale = await run(AppConfigSet, context, [
      'logging.level=warn',
      '--target',
      'store',
      '--if-revision',
      revision,
    ]);
    expect(stale.json()).toMatchObject({
      ok: false,
      error: { code: 'CONFIG_REVISION_CONFLICT' },
    });
    expect(stale.exitCode).toBe(2);
    const refused = await run(AppConfigSet, context, [
      'server.port=14000',
      '--target',
      'store',
    ]);
    expect(refused.json()).toMatchObject({
      error: {
        code: 'CONFIG_PATH_NOT_WRITABLE',
        details: { paths: [{ path: 'server.port', reason: 'notWritable' }] },
      },
    });
    expect(refused.exitCode).toBe(2);

    const reset = await run(AppConfigUnset, context, [
      'logging.level',
      '--target',
      'store',
    ]);
    expect(reset.json()).toMatchObject({
      result: { data: { changed: true, changedPaths: ['logging.level'] } },
    });
    const after = await run(AppConfigGet, context, ['logging.level']);
    expect(after.json()).toMatchObject({
      result: {
        data: {
          items: [{ value: 'info', source: 'defaults', status: 'default' }],
        },
      },
    });
  });

  it('reads values from the environment and reports a stored value an environment variable shadows', async () => {
    vi.stubEnv('NEXT_LEVEL', 'trace');
    const context = await storeApplication({ APP_LOG_LEVEL: 'warn' });
    const written = await run(AppConfigSet, context, [
      'logging.level=NEXT_LEVEL',
      '--from-env',
      '--target',
      'store',
    ]);
    expect(written.json()).toMatchObject({
      result: {
        data: {
          takesEffect: 'shadowed',
          shadowed: [{ path: 'logging.level', variable: 'APP_LOG_LEVEL' }],
          hint: expect.stringContaining('APP_LOG_LEVEL'),
        },
      },
    });
    expect(context.snapshot().entries['logging.level']).toBe('trace');
    const shown = await run(AppConfigGet, context, ['logging.level']);
    expect(shown.json()).toMatchObject({
      result: {
        data: {
          items: [
            {
              value: 'warn',
              variable: 'APP_LOG_LEVEL',
              storeValue: 'trace',
              status: 'lockedByEnv',
            },
          ],
        },
      },
    });
  });

  it('reports the file and store revisions separately and accepts the probe’s store revision', async () => {
    const context = await storeApplication({ APP_LOG_LEVEL: 'warn' });
    const probe = await run(AppConfigGet, context, [
      'logging.level',
      '--explain',
    ]);
    const revision = configTextRevision(
      await readFile(context.configFile, 'utf8'),
    );
    expect(probe.json()).toMatchObject({
      result: {
        data: {
          revision,
          revisions: { file: revision, store: '0' },
          store: { name: 'memory', shared: false },
          items: [
            {
              source: 'env',
              editable: false,
              readonlyReason: 'shadowedByEnv',
              storeWritable: true,
              apply: 'live',
              recommendedTarget: 'env',
            },
          ],
        },
      },
    });
    const {
      data: {
        revisions: { store: storeRevision },
      },
    } = probe.json().result as { data: { revisions: { store: string } } };
    const written = await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
      '--if-revision',
      storeRevision,
    ]);
    expect(written.json()).toMatchObject({
      ok: true,
      result: { data: { revision: '1' } },
    });
  });

  it('gives a recovery suggestion for a write refusal without paths', () => {
    const error = configStoreCommandError(
      new ConfigStoreError('CONFIG_PATH_NOT_WRITABLE', 'Write refused.', []),
    );
    expect(error.commandSuggestions).toEqual(
      expect.arrayContaining([
        { message: expect.stringContaining('--target file') },
      ]),
    );
  });

  it('keeps a safe call site for unexpected failures without treating them as backend outages', async () => {
    const unexpected = () =>
      new Error('Fixture configuration payload\n    at private-fixture-value');
    const error = configStoreCommandError(unexpected());
    expect(error.errorCode).toBe('CONFIG_STORE_FAILED');
    const diagnostic = await describeForDebugging(error);
    expect(diagnostic).toContain(
      'Caused by: Unexpected configuration store exception.',
    );
    expect(diagnostic).toContain('at unexpected');
    expect(diagnostic).not.toMatch(
      /Fixture configuration payload|private-fixture-value/u,
    );
  });

  it('filters list items by repeatable sections and path prefixes as well as write policy', async () => {
    const context = await storeApplication();
    const listed = await run(AppConfigList, context, [
      '--section',
      'logging',
      '--section',
      'server',
      '--path',
      'logging',
      '--path',
      'server.port',
      '--editable',
      'true',
    ]);
    expect(listed.json()).toMatchObject({
      result: { data: { items: [{ path: 'logging.level' }] } },
    });
  });

  it('reports validation messages and fixes for refused writes', async () => {
    const context = await storeApplication();
    const refused = await run(AppConfigSet, context, [
      'logging.level=loud',
      '--target',
      'store',
    ]);
    expect(refused.json()).toMatchObject({
      error: {
        code: 'CONFIG_INVALID',
        details: {
          paths: [
            {
              path: 'logging.level',
              reason: 'invalid',
              message: 'Use a supported logging level.',
              fix: 'Set logging.level to info or debug.',
            },
          ],
        },
      },
    });
    expect(context.snapshot().revision).toBe('0');
  });

  it('points to the selected external store and offline file edits when the store cannot be read', async () => {
    const context = await storeApplication(
      {},
      'config:\n  store:\n    type: nacos\n',
    );
    class UnavailableStore extends ServiceProvider<Application<AppConfig>> {
      public readonly name: string = 'test/unavailable-store';
      public override register(): void {
        this.app.container.resolve(configStoreRegistryToken).register(
          'nacos',
          () => ({
            name: 'nacos',
            shared: true,
            read: () =>
              Promise.reject(
                new ConfigStoreUnavailableError('private backend diagnostic'),
              ),
            write: () => Promise.reject(new Error('Unexpected write.')),
          }),
          { requiresDatabase: false },
        );
      }
    }
    const refused = await run(
      AppConfigSet,
      {
        ...context,
        createApp(runtime) {
          const app = context.createApp(runtime);
          app.addServiceProvider(UnavailableStore);
          return app;
        },
      },
      ['logging.level=debug', '--target', 'store'],
    );
    expect(refused.json()).toMatchObject({
      error: {
        code: 'CONFIG_STORE_UNAVAILABLE',
        suggestions: [
          { message: 'Check the "nacos" configuration store connection.' },
          { message: expect.stringContaining('--target file') },
        ],
      },
    });
    expect(refused.stdout + refused.stderr).not.toMatch(
      /db apply|database|private backend diagnostic/u,
    );
  });

  it('refuses store commands without a store and points to the file', async () => {
    const context = await storeApplication(
      {},
      'config:\n  store:\n    type: none\n',
    );
    const refused = await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    expect(refused.json()).toMatchObject({
      ok: false,
      error: {
        code: 'CONFIG_STORE_DISABLED',
        suggestions: [
          {
            message: expect.stringContaining('--target file'),
            run: expect.objectContaining({
              args: expect.arrayContaining(['config', 'set', '--help']),
            }),
          },
          { message: expect.stringContaining('available: memory') },
        ],
      },
    });
    const status = await run(AppConfigStatus, context, []);
    expect(status.json()).toMatchObject({
      result: {
        data: { store: { name: 'none' }, hint: expect.any(String) },
      },
    });
    expect(
      (
        await run(AppConfigUnset, context, [
          'logging.level',
          '--target',
          'store',
          '--entry',
        ])
      ).exitCode,
    ).toBe(2);
  });

  it('round-trips a named store entry without allowing its discriminator to be cleared alone', async () => {
    const context = await storeApplication({}, undefined, {
      sections: { mailers: defineMailersConfig() },
    });
    const root = 'mailers.ops';
    const file = path.join(context.rootDir, 'export.json');
    await run(AppConfigSet, context, [
      root,
      '--json-value',
      JSON.stringify({ provider: 'smtp', host: 'example.org', port: 25 }),
    ]);
    const entries = context.snapshot().entries;
    expect(entries[root + '.provider']).toBe('smtp');
    await run(AppConfigStoreExport, context, ['--file', file]);
    expect(
      (
        await run(AppConfigStoreClear, context, ['--path', root + '.provider'])
      ).json(),
    ).toMatchObject({ error: { code: 'CONFIG_PATH_NOT_WRITABLE' } });
    await run(AppConfigStoreClear, context, []);
    expect(context.snapshot().entries).toEqual({});
    await run(AppConfigStoreImport, context, [file]);
    expect(context.snapshot().entries).toEqual(entries);
  });

  it('exports, clears and imports the store', async () => {
    const context = await storeApplication();
    await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    const file = path.join(context.rootDir, 'export.json');
    const exported = await run(AppConfigStoreExport, context, ['--file', file]);
    expect(exported.json()).toMatchObject({
      result: { data: { entries: { 'logging.level': 'debug' }, omitted: [] } },
    });
    const cleared = await run(AppConfigStoreClear, context, []);
    expect(cleared.json()).toMatchObject({
      result: { data: { changed: true, changedPaths: ['logging.level'] } },
    });
    const imported = await run(AppConfigStoreImport, context, [file]);
    expect(imported.json()).toMatchObject({
      result: {
        data: {
          changed: true,
          changedPaths: ['logging.level'],
          takesEffect: 'now',
        },
      },
    });
    expect(context.snapshot().entries['logging.level']).toBe('debug');
    await writeFile(file, '{"format":"other"}');
    expect(
      (await run(AppConfigStoreImport, context, [file])).json(),
    ).toMatchObject({ error: { code: 'CONFIG_EXPORT_INVALID' } });

    // A store with supportsSecrets: false cannot seal, so it refuses a credential in an ordinary field as it refuses a secret path.
    const refused = await run(AppConfigSet, context, [
      'logging.level=postgres://reader:pw-marker@db.example.test/app',
      '--target',
      'store',
    ]);
    expect(refused.exitCode).toBe(2);
    expect(refused.stdout).not.toContain('pw-marker');
    expect(refused.json()).toMatchObject({
      error: { code: 'CONFIG_SECRET_REQUIRES_SEALED_STORE' },
    });
    expect(JSON.stringify(context.snapshot().entries)).not.toContain(
      'pw-marker',
    );
  });

  /**
   * An application with a sealed store, as the database store is, so sensitive values can be written, and stand-in
   * secrets keys. `snapshot()` reads what the store holds; `seed()` replaces it, unsealable entries included.
   */
  async function sealedStoreApplication(
    options: Parameters<typeof createApplication>[0] = {},
  ) {
    let snapshot: ConfigStoreSnapshot = { revision: '0', entries: {} };
    const store: ConfigStore = {
      name: 'database',
      shared: false,
      read: () => Promise.resolve(snapshot),
      write(changes, writeOptions) {
        if (writeOptions.expectedRevision !== snapshot.revision)
          return Promise.reject(new ConfigRevisionConflictError());
        const unsealable = snapshot.unsealable?.filter(
          ({ path }) => !changes.some((change) => change.path === path),
        );
        snapshot = {
          revision: String(Number(snapshot.revision) + 1),
          entries: applyConfigStoreChanges(snapshot.entries, changes),
          ...(unsealable?.length ? { unsealable } : {}),
        };
        return Promise.resolve(snapshot);
      },
    };
    const encode = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString('base64');
    const secrets = {
      ready: true,
      seal: (text: string, sealOptions: { purpose: string; aad: string[] }) =>
        `sealed:${encode({ text, ...sealOptions })}`,
      open: (
        sealed: string,
        openOptions: { purpose: string; aad: string[] },
      ) => {
        const opened = JSON.parse(
          Buffer.from(sealed.slice('sealed:'.length), 'base64').toString(),
        ) as { text: string; purpose: string; aad: string[] };
        expect(opened).toMatchObject(openOptions);
        return opened.text;
      },
    };
    const fixture = await createApplication({
      file: FILE + 'config:\n  store:\n    type: database\n',
      ...options,
    });
    return {
      ...fixture,
      secrets,
      snapshot: () => snapshot,
      seed: (next: ConfigStoreSnapshot) => {
        snapshot = next;
      },
      createApp: (runtime: AppCommandRuntime) => {
        const app = new Application({
          config: runtime.config,
          paths: runtime.paths,
        });
        class SealedStoreProvider extends ServiceProvider<
          Application<AppConfig>
        > {
          public readonly name: string = 'test/sealed-store';
          public override register(): void {
            this.app.container
              .resolve(configStoreRegistryToken)
              .register('database', () => store);
          }
        }
        app.addServiceProvider(SealedStoreProvider);
        app.container.instance(secretsServiceToken, secrets as never);
        return app;
      },
    };
  }

  it('seals keys below a sensitive name in an export and restores them, and never shows a hidden connection string', async () => {
    const context = await sealedStoreApplication({
      environment: { APP_LOG_LEVEL: 'warn' },
      sections: {
        vault: defineAppConfig({
          defaults: { apiKeys: { 'sk-marker-key-name': 'off' } },
          writable: true,
          apply: { '*': 'live' },
        }),
        // A section that is itself a sensitive mapping: its direct keys are as private as the values.
        apiKeys: defineAppConfig({
          defaults: { 'sk-marker-section-key': 'off' },
          writable: true,
          apply: { '*': 'live' },
        }),
      },
    });
    const fixture = context;
    const { secrets } = context;
    const written = await run(AppConfigSet, context, [
      'vault.apiKeys.sk-marker-key-name=on',
      'apiKeys.sk-marker-section-key=on',
      'logging.level=postgres://reader:pw-marker-hidden@db.example.test/app',
      '--target',
      'store',
    ]);
    expect(written.json()).toMatchObject({
      result: { data: { changed: true, takesEffect: 'shadowed' } },
    });

    const file = path.join(fixture.rootDir, 'export.json');
    await run(AppConfigStoreExport, context, ['--file', file]);
    const exported = await readFile(file, 'utf8');
    expect(exported).not.toMatch(/marker/u);
    expect(JSON.parse(exported)).toMatchObject({
      entries: {},
      sealed: {
        'vault.apiKeys': expect.any(String),
        apiKeys: expect.any(String),
        'logging.level': expect.any(String),
      },
      omitted: [],
    });
    expect(Object.keys(JSON.parse(exported).sealed)).toHaveLength(3);
    const cleared = await run(AppConfigStoreClear, context, []);
    expect(cleared.stdout).not.toMatch(/marker/u);
    expect(context.snapshot().entries).toEqual({});

    // A target that locks a sealed path refuses the import, naming the path only by its public parent.
    await writeFile(
      fixture.configFile,
      FILE +
        'config:\n  store:\n    type: database\n  locked:\n    - vault.apiKeys\n',
    );
    const refused = await run(AppConfigStoreImport, context, [file]);
    expect(refused.exitCode).toBe(2);
    expect(refused.stdout + refused.stderr).not.toMatch(/marker/u);
    expect(refused.json()).toMatchObject({
      ok: false,
      error: {
        code: 'CONFIG_PATH_NOT_WRITABLE',
        details: { paths: [{ path: 'vault.apiKeys', reason: 'locked' }] },
      },
    });
    expect(context.snapshot().entries).toEqual({});
    await writeFile(
      fixture.configFile,
      FILE + 'config:\n  store:\n    type: database\n',
    );
    const imported = await run(AppConfigStoreImport, context, [file]);
    expect(imported.stdout).not.toMatch(/marker/u);
    expect(imported.json()).toMatchObject({
      result: {
        data: {
          changed: true,
          changedPaths: expect.arrayContaining([
            'vault.apiKeys',
            'apiKeys',
            'logging.level',
          ]),
        },
      },
    });
    expect(context.snapshot().entries).toEqual({
      'vault.apiKeys.sk-marker-key-name': 'on',
      'apiKeys.sk-marker-section-key': 'on',
      'logging.level': 'postgres://reader:pw-marker-hidden@db.example.test/app',
    });

    // Without secrets keys only the public parent paths are reported as left out.
    secrets.ready = false;
    const unsealed = await run(AppConfigStoreExport, context, []);
    expect(unsealed.stdout).not.toMatch(/marker/u);
    expect(unsealed.json()).toMatchObject({
      result: {
        data: {
          sealed: {},
          omitted: expect.arrayContaining([
            'vault.apiKeys',
            'apiKeys',
            'logging.level',
          ]),
        },
      },
    });
  });

  it('clears entries the store cannot open and entries the configuration ignores, and checks its flags with nothing to clear', async () => {
    const context = await sealedStoreApplication();
    context.seed({
      revision: '4',
      entries: { 'logging.level': 'debug', 'retired.section.value': 'old' },
      unsealable: [{ path: 'mailers.smtp.password', reason: 'keyMismatch' }],
    });
    // An export says what it could not carry, whether it prints or writes a file.
    const exported = await run(AppConfigStoreExport, context, []);
    expect(exported.json()).toMatchObject({
      result: { data: { unsealable: ['mailers.smtp.password'] } },
      warnings: [expect.stringContaining('mailers.smtp.password')],
    });

    const stale = await run(AppConfigStoreClear, context, [
      '--path',
      'notification',
      '--if-revision',
      '3',
    ]);
    expect(stale.exitCode).toBe(2);
    expect(stale.json()).toMatchObject({
      error: { code: 'CONFIG_REVISION_CONFLICT', details: { current: '4' } },
    });
    const invalid = await run(AppConfigStoreClear, context, [
      '--path',
      'logging..level',
    ]);
    expect(invalid.exitCode).toBe(2);
    expect(invalid.json()).toMatchObject({
      error: { code: 'CONFIG_PATH_INVALID' },
    });

    const cleared = await run(AppConfigStoreClear, context, [
      '--if-revision',
      '4',
    ]);
    expect(cleared.json()).toMatchObject({
      result: {
        data: {
          changed: true,
          changedPaths: expect.arrayContaining([
            'logging.level',
            'retired.section.value',
            'mailers.smtp.password',
          ]),
        },
      },
    });
    expect(context.snapshot()).toEqual({ revision: '5', entries: {} });
  });

  it('repairs, clears and reports a store whose values make the configuration invalid', async () => {
    const context = await storeApplication();
    await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    // A value the validation refuses, as an edit by hand or another release's rules can leave behind.
    context.seed({
      ...context.snapshot(),
      entries: { 'logging.level': 'loud' },
    });
    const status = await run(AppConfigStatus, context, []);
    expect(status.json()).toMatchObject({
      ok: true,
      result: {
        data: {
          store: { name: 'memory' },
          errors: [{ path: 'logging.level' }],
        },
      },
    });
    const unrelated = await run(AppConfigStoreClear, context, [
      '--path',
      'notification',
    ]);
    expect(unrelated.json()).toMatchObject({
      ok: true,
      result: { data: { changed: false } },
    });
    const repaired = await run(AppConfigSet, context, [
      'logging.level=warn',
      '--target',
      'store',
    ]);
    expect(repaired.json()).toMatchObject({
      ok: true,
      result: { data: { changed: true, changedPaths: ['logging.level'] } },
    });
    context.seed({
      ...context.snapshot(),
      entries: { 'logging.level': 'loud' },
    });
    const cleared = await run(AppConfigStoreClear, context, []);
    expect(cleared.json()).toMatchObject({
      ok: true,
      result: { data: { changed: true, changedPaths: ['logging.level'] } },
    });
    expect(
      (await run(AppConfigStatus, context, [])).json().result,
    ).not.toHaveProperty('data.errors');
  });

  it('conceals a copy of a deployment secret an environment variable overrides', async () => {
    const copied = 'deployed-marker-secret-value';
    const context = await storeApplication(
      { APP_VAULT_TOKEN: 'environment-token-value' },
      `config:\n  store:\n    type: memory\nvault:\n  token: ${copied}\n  label: ${copied}\n`,
      {
        sections: {
          vault: defineAppConfig({
            defaults: { token: '', label: 'plain' },
            writable: true,
            apply: { '*': 'live' },
            env: { APP_VAULT_TOKEN: envString('token', { secret: true }) },
          }),
        },
      },
    );
    const shown = await run(AppConfigGet, context, ['vault', '--explain']);
    const listed = await run(AppConfigList, context, []);
    expect(shown.stdout + listed.stdout).not.toMatch(/marker/u);
    expect(shown.json()).toMatchObject({
      result: {
        data: {
          items: expect.arrayContaining([
            expect.objectContaining({
              path: 'vault.label',
              value: '[redacted]',
            }),
          ]),
        },
      },
    });
  });

  it('expands only declared safe leaves of a secret-looking group in config get auth', async () => {
    const context = await storeApplication({}, undefined, {
      sections: {
        auth: defineAppConfig({
          defaults: {
            emailAndPassword: {
              enabled: true,
              autoSignIn: true,
              pepper: 'private-marker',
              custom: 'private-custom',
            },
            displayKey: { 'private-key-name': true },
          },
          fields: {
            displayKey: { type: 'string', secret: false },
            'emailAndPassword.autoSignIn': { type: 'boolean', secret: false },
            'emailAndPassword.disableSignUp': { type: 'boolean' },
            'emailAndPassword.custom': { secret: false },
          },
          public: [
            'emailAndPassword.enabled',
            'emailAndPassword.disableSignUp',
          ],
          secret: ['emailAndPassword.custom'],
          writable: [
            'emailAndPassword.autoSignIn',
            'emailAndPassword.disableSignUp',
          ],
        }),
      },
    });
    const shown = await run(AppConfigGet, context, ['auth', '--explain']);
    expect(shown.stdout).not.toMatch(
      /private-|pepper|emailAndPassword\.custom/u,
    );
    expect(shown.json()).toMatchObject({
      result: {
        data: {
          items: [
            { path: 'auth.displayKey', value: '[redacted]' },
            { path: 'auth.emailAndPassword.enabled', value: true },
            {
              path: 'auth.emailAndPassword.autoSignIn',
              value: true,
              baseValue: true,
              editable: true,
            },
            { path: 'auth.emailAndPassword.disableSignUp', value: null },
          ],
        },
      },
    });
  });

  it('shows published leaves below a secret-looking name and names stored keys of a section with secrets by their own path', async () => {
    const sections = {
      auth: defineAppConfig({
        defaults: { emailAndPassword: { enabled: true } },
        writable: true,
        apply: { '*': 'live' },
        public: ['emailAndPassword.enabled'],
      }),
      files: defineAppConfig({
        defaults: { main: { region: 'east', accessKey: '' } },
        writable: true,
        apply: { '*': 'live' },
        secret: ['*.accessKey'],
      }),
    };
    const unsealedStore = await storeApplication({}, undefined, { sections });
    const context = await sealedStoreApplication({ sections });
    const shown = await run(AppConfigGet, unsealedStore, [
      'auth.emailAndPassword.enabled',
    ]);
    expect(shown.json()).toMatchObject({
      result: {
        data: {
          items: [
            {
              path: 'auth.emailAndPassword.enabled',
              value: true,
              status: 'default',
              actions: ['set'],
            },
          ],
        },
      },
    });
    const written = await run(AppConfigSet, context, [
      'files.main.region=west',
      'files.main.accessKey=secret-access-key',
      '--target',
      'store',
    ]);
    expect(written.json()).toMatchObject({
      result: {
        data: {
          changedPaths: ['files.main.region', 'files.main.accessKey'],
        },
      },
    });
    const exported = await run(AppConfigStoreExport, context, []);
    expect(exported.json()).toMatchObject({
      result: {
        data: {
          entries: { 'files.main.region': 'west' },
          sealed: { 'files.main.accessKey': expect.any(String) },
        },
      },
    });
  });

  it('reports a stored value that still decides a path unset from the file, and lists what an instance starting now runs', async () => {
    const context = await storeApplication();
    await writeFile(
      context.configFile,
      FILE + 'config:\n  store:\n    type: memory\nlogging:\n  level: warn\n',
    );
    await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    const unset = await run(AppConfigUnset, context, [
      'logging.level',
      '--target',
      'file',
    ]);
    expect(unset.json()).toMatchObject({
      result: {
        data: { shadowed: [{ path: 'logging.level', by: 'store' }] },
      },
      warnings: expect.arrayContaining([
        expect.stringContaining('--target store'),
      ]),
    });
    const listed = await run(AppConfigList, context, []);
    expect(listed.json()).toMatchObject({
      result: {
        data: {
          items: expect.arrayContaining([
            expect.objectContaining({
              path: 'logging.level',
              value: 'debug',
              status: 'customized',
            }),
          ]),
        },
      },
    });
  });

  it('replaces an existing export file readable by its owner only', async () => {
    const context = await storeApplication();
    await run(AppConfigSet, context, [
      'logging.level=debug',
      '--target',
      'store',
    ]);
    const file = path.join(context.rootDir, 'export.json');
    await writeFile(file, 'old', { mode: 0o644 });
    await chmod(file, 0o644);
    await run(AppConfigStoreExport, context, ['--file', file]);
    expect((await stat(file)).mode & 0o777).toBe(0o600);
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({
      entries: { 'logging.level': 'debug' },
    });
  });

  it('reports cluster status from any registered store that pairs a node-status reader', async () => {
    const now = new Date().toISOString();
    const remote = createMemoryStore({
      name: 'remote',
      shared: true,
      nodes: () => [
        {
          nodeId: 'remote-1',
          startedAt: now,
          heartbeatAt: now,
          storeRevision: remote.snapshot().revision,
          deploymentRevision: 'dep-1',
          envRevision: 'env-1',
          pendingRestart: [],
          pendingRestartAll: [],
          errors: [],
        },
      ],
    });
    const fixture = await createApplication({
      file: FILE + 'config:\n  store:\n    type: remote\n',
    });
    const context = {
      ...fixture,
      createApp: (runtime: AppCommandRuntime) => {
        const app = new Application({
          config: runtime.config,
          paths: runtime.paths,
        });
        app.addServiceProvider(remote.provider);
        return app;
      },
    };
    const status = await run(AppConfigStatus, context, []);
    expect(status.json()).toMatchObject({
      ok: true,
      result: {
        data: {
          store: { name: 'remote', shared: true },
          cluster: {
            storeRevision: '0',
            nodes: { total: 1, online: 1, applied: 1 },
            items: [expect.objectContaining({ nodeId: 'remote-1' })],
          },
        },
      },
    });
  });
});
