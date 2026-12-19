import {
  createAppFromRuntime,
  resolveAppRuntime,
  defineAppRuntime,
} from '../src/runtime/index.js';
import { defineServerPlugins } from '../src/plugins/index.js';
import { mkdtemp, rm, readdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it, vi } from 'vitest';
import { readJournal } from '@nocobase/logging';
import {
  applyConfigStoreChanges,
  type ConfigStore,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { ServiceProvider } from '@nocobase/service-provider';
import { Application } from '../src/application/index.js';
import {
  AppConfig,
  configStoreRegistryToken,
  createAppPaths,
  defineAppConfig,
} from '../src/config/index.js';
import {
  LoggingProvider,
  loggingToken,
  normalizeRuntimeLogging,
} from '../src/logging/index.js';

it('honors the Host logging policy and writes identities to the persistent App volume', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'app-log-policy-'));
  const config = new AppConfig();
  await config.loadAll();
  config.mergeDefaults({
    app: { name: 'customer' },
    logging: {
      level: 'trace',
      pretty: true,
      file: { enabled: false },
      loggers: {
        system: {
          level: 'trace',
          file: { directory: path.join(root, 'escaped') },
        },
      },
    },
  });
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'logging-fixture' }),
  );
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () => config,
      plugins: defineServerPlugins([]),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'customer',
      basePath: '/customer',
      mode: 'embedded',
      paths: { rootDir: root },
      registerDisposer() {},
      logging: {
        file: { enabled: true },
        level: 'warn',
        console: false,
        bindings: { deploymentId: 'deployment-1', runtimeId: 'runtime-1' },
      },
    },
  );
  const app = createAppFromRuntime(runtime);
  app.addServiceProvider(LoggingProvider);
  try {
    await app.start();
    const logger = app.container.resolve(loggingToken).getLogger('system');
    logger.info('filtered');
    logger.error({ password: 'hidden-value' }, 'visible');
    await app.shutdown();
    const page = await readJournal(path.join(root, 'storage', 'logs'), {
      fromStart: true,
    });
    expect(page.entries).toHaveLength(1);
    expect(page.entries[0]).toMatchObject({
      msg: 'visible',
      appId: 'customer',
      deploymentId: 'deployment-1',
      runtimeId: 'runtime-1',
      password: '[REDACTED]',
    });
  } finally {
    await app.shutdown();
    await rm(root, { recursive: true, force: true });
  }
});

it('normalizes legacy runtime policy over merged defaults without losing console controls', () => {
  expect(
    normalizeRuntimeLogging({
      enabled: false,
      maxSizeMB: 20,
      file: { enabled: true, maxTotalSizeMB: 500 },
      console: false,
    }),
  ).toMatchObject({
    file: { enabled: false, maxTotalSizeMB: 20 },
    console: { enabled: false },
  });
});

it.each([
  { enabled: true, pretty: true, color: false },
  { enabled: true, pretty: false, color: false },
  { enabled: false, pretty: true, color: false },
])(
  'applies the structured Host console policy %j over application defaults',
  async (consolePolicy) => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'host-console-policy-'));
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'main' },
      logging: {
        level: 'info',
        console: { enabled: true, pretty: !consolePolicy.pretty },
        file: { enabled: false },
      },
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
      runtimeLogging: {
        file: { enabled: false },
        console: consolePolicy,
        bindings: { appId: 'app3', runtimeId: 'runtime-1' },
      },
    });
    app.addServiceProvider(LoggingProvider);
    const output = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    try {
      await app.start();
      app.container
        .resolve(loggingToken)
        .getLogger('ai-employee')
        .info({ count: 4 }, 'Resources loaded');
      await app.shutdown();
      expect(output).toHaveBeenCalledTimes(consolePolicy.enabled ? 1 : 0);
      if (consolePolicy.enabled) {
        const line = String(output.mock.calls[0]?.[0]);
        if (consolePolicy.pretty)
          expect(line).toContain(
            'INFO [app3/ai-employee] Resources loaded count=4',
          );
        else
          expect(JSON.parse(line)).toMatchObject({
            appId: 'app3',
            runtimeId: 'runtime-1',
            count: 4,
            level: 30,
          });
      }
    } finally {
      output.mockRestore();
      await app.shutdown();
      await rm(root, { recursive: true, force: true });
    }
  },
);

it('passes an explicit Host color policy through to the terminal', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'host-color-policy-'));
  const config = new AppConfig();
  await config.loadAll();
  config.mergeDefaults({
    app: { name: 'main' },
    logging: { level: 'info', file: { enabled: false } },
  });
  const app = new Application({
    config,
    paths: createAppPaths({ rootDir: root }),
    runtimeLogging: {
      file: { enabled: false },
      console: { enabled: true, pretty: true, color: true },
      bindings: { appId: 'app3', runtimeId: 'runtime-1' },
    },
  });
  app.addServiceProvider(LoggingProvider);
  const output = vi
    .spyOn(process.stdout, 'write')
    .mockImplementation(() => true);
  try {
    await app.start();
    app.container
      .resolve(loggingToken)
      .getLogger('ai-employee')
      .info({ count: 4 }, 'Resources loaded');
    await app.shutdown();
    expect(String(output.mock.calls[0]?.[0])).toContain(
      '\u001b[32mINFO\u001b[39m [app3/ai-employee] Resources loaded count=4',
    );
  } finally {
    output.mockRestore();
    await app.shutdown();
    await rm(root, { recursive: true, force: true });
  }
});

it.each([true, false])(
  'enforces hosted file capture=%s despite App and source overrides',
  async (enabled) => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'hosted-log-boundary-'));
    const outside = path.join(root, 'outside');
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'customer' },
      logging: {
        enabled: false,
        level: 'silent',
        transport: { target: 'does-not-exist' },
        file: { enabled: !enabled, directory: outside },
        console: { enabled: false },
        loggers: {
          workflow: {
            enabled: false,
            level: 'silent',
            transport: { target: 'does-not-exist' },
            file: {
              enabled: !enabled,
              name: 'tasks',
              directory: outside,
              maxSizeMB: 0.001,
              maxFileSizeMB: 0.001,
            },
          },
        },
      },
    });
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
      runtimeLogging: {
        level: 'info',
        file: { enabled, maxFileSizeMB: 1, maxTotalSizeMB: 10 },
        console: { enabled: true },
        bindings: { deploymentId: 'deployment-1', runtimeId: 'runtime-1' },
      },
    });
    app.addServiceProvider(LoggingProvider);
    const output = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    try {
      await app.start();
      const logging = app.container.resolve(loggingToken);
      logging.getLogger().info('System record');
      const logger = logging.getLogger('workflow');
      for (let index = 0; index < 20; index++)
        logger.info({ index }, 'x'.repeat(300));
      await app.shutdown();
      const directory = path.join(root, 'storage', 'logs');
      const page = await readJournal(directory, { fromStart: true });
      expect(page.entries).toHaveLength(enabled ? 21 : 0);
      expect(output).toHaveBeenCalledTimes(21);
      expect(await readdir(outside).catch(() => [])).toEqual([]);
      if (enabled) {
        expect(await readdir(directory)).toHaveLength(2);
        expect(
          page.entries.find((entry) => entry.logger === 'workflow'),
        ).toMatchObject({
          appId: 'customer',
          deploymentId: 'deployment-1',
          runtimeId: 'runtime-1',
        });
      }
    } finally {
      output.mockRestore();
      await app.shutdown();
      await rm(root, { recursive: true, force: true });
    }
  },
);

it('sends console records to the stream the scope names, keeping the configured console settings', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'app-log-stream-'));
  const config = new AppConfig();
  await config.loadAll();
  config.mergeDefaults({
    app: { name: 'customer' },
    logging: {
      level: 'info',
      file: { enabled: false },
      console: { enabled: true, pretty: false },
    },
  });
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'logging-fixture' }),
  );
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () => config,
      plugins: defineServerPlugins([]),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'customer',
      basePath: '/customer',
      mode: 'standalone',
      paths: { rootDir: root },
      registerDisposer() {},
      consoleLogStream: 'stderr',
    },
  );
  const app = createAppFromRuntime(runtime);
  app.addServiceProvider(LoggingProvider);
  const stdout = vi
    .spyOn(process.stdout, 'write')
    .mockImplementation(() => true);
  const stderr = vi
    .spyOn(process.stderr, 'write')
    .mockImplementation(() => true);
  try {
    expect(app.consoleLogStream).toBe('stderr');
    await app.start();
    app.container.resolve(loggingToken).getLogger('database').warn('stale');
    await app.shutdown();
    expect(stdout).not.toHaveBeenCalled();
    expect(String(stderr.mock.calls[0]?.[0])).toContain('"msg":"stale"');
  } finally {
    stdout.mockRestore();
    stderr.mockRestore();
    await rm(root, { recursive: true, force: true });
  }
});

it.each([undefined, 'warn'])(
  'applies live logging or reports Host policy shadowing (%s)',
  async (level) => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'app-log-reconcile-'));
    const config = new AppConfig();
    await config.loadAll();
    config.mergeDefaults({
      app: { name: 'live-logging' },
      config: { store: { type: 'memory' } },
      logging: {
        level: 'info',
        file: { enabled: true },
        console: { enabled: false },
      },
    });
    config.defineSections(
      new Map([
        [
          'logging',
          defineAppConfig({
            defaults: {},
            writable: ['level'],
            apply: { level: 'live' },
          }).rules!,
        ],
      ]),
    );
    const app = new Application({
      config,
      paths: createAppPaths({ rootDir: root }),
      runtimeLogging: level ? { level, console: false } : undefined,
    });
    app.addServiceProvider(
      class MemoryStoreProvider extends ServiceProvider<Application> {
        public readonly name = 'test-memory-store';
        public override register(): void {
          let snapshot: ConfigStoreSnapshot = { revision: '0', entries: {} };
          const store: ConfigStore = {
            name: 'memory',
            shared: false,
            read: async () => snapshot,
            write: async (changes) => {
              snapshot = {
                revision: String(Number(snapshot.revision) + 1),
                entries: applyConfigStoreChanges(snapshot.entries, changes),
              };
              return snapshot;
            },
          };
          this.app.container
            .resolve(configStoreRegistryToken)
            .register('memory', () => store);
        }
      },
    );
    app.addServiceProvider(LoggingProvider);
    try {
      await app.start();
      const logging = app.container.resolve(loggingToken);
      const logger = logging.getLogger('system');
      logger.debug('before-update');
      const result = await config.update(
        [{ op: 'set', path: 'logging.level', value: 'debug' }],
        { expectedRevision: config.status().revision },
      );
      expect(result.shadowed).toEqual(
        level ? [{ path: 'logging.level', variable: 'hostedPolicy' }] : [],
      );
      expect(result.applied).toEqual(level ? [] : ['logging.level']);
      expect(logger.level).toBe(level ?? 'debug');
      expect(logging.getLogger('later').level).toBe(level ?? 'debug');
      logger.debug('after-update');
      await app.shutdown();
      const output = await readJournal(app.paths.storage('logs'), {
        fromStart: true,
      });
      expect(
        output.entries.filter(({ msg }) => msg === 'after-update'),
      ).toHaveLength(level ? 0 : 1);
      expect(output.entries.some(({ msg }) => msg === 'before-update')).toBe(
        false,
      );
    } finally {
      await app.shutdown();
      await rm(root, { recursive: true, force: true });
    }
  },
);
