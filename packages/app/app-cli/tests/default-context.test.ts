import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { AppConfig } from '@nocobase/app-server/config';
import { databaseManagerToken } from '@nocobase/db';
import { DatabaseProvider } from '@nocobase/app-server/database';
import {
  JobExecutorServiceProvider,
  jobExecutorServiceToken,
} from '@nocobase/app-server/jobs';
import { LoggingProvider, loggingToken } from '@nocobase/app-server/logging';
import { resolveStandaloneAppRuntime } from '@nocobase/app-server/node';
import {
  QueueServiceProvider,
  queueServiceToken,
} from '@nocobase/app-server/queue';
import { healthCheckApiRoutes } from '@nocobase/app-server/router';
import { createAppFromRuntime } from '@nocobase/app-server/runtime';
import { ServiceProvider } from '@nocobase/service-provider';
import type { Application } from '@nocobase/app-server';
import OpenApiCheck from '../src/commands/openapi/check.ts';
import OpenApiExport from '../src/commands/openapi/export.ts';
import { bindAppCommand, runAppCommand } from '../src/testing.ts';
import {
  createDefaultCommandContext,
  type AppCommandContextOptions,
} from '../src/default-context.ts';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});
function fixture(extension: string, prefix = 'context-') {
  const parent = path.resolve('tests/.tmp');
  mkdirSync(parent, { recursive: true });
  const root = mkdtempSync(path.join(parent, prefix));
  roots.push(root);
  mkdirSync(path.join(root, 'server'));
  writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'context-test', version: '1.0.0', type: 'module' }),
  );
  writeFileSync(
    path.join(root, 'server', `runtime.${extension}`),
    `
    import { AppConfig } from '@nocobase/app-server/config';
    export default { createAppConfig: () => new AppConfig(), plugins: { plugins: [] }, serviceProviders: [], routes: [] };
  `,
  );
  writeFileSync(
    path.join(root, 'server', `app.${extension}`),
    `
    import { createAppFromRuntime } from '@nocobase/app-server/runtime';
    export const createApp = (runtime) => createAppFromRuntime(runtime);
  `,
  );
  return root;
}

it.each(['ts', 'js'])(
  'loads the conventional %s runtime and application lazily',
  async (extension) => {
    const rootDir = fixture(extension);
    const context = createDefaultCommandContext({ rootDir });
    const runtime = await context.loadRuntime();
    try {
      const app = await context.createApp(runtime);
      expect(app.config).toBe(runtime.config);
      expect(app.paths.rootDir).toBe(rootDir);
      expect(runtime.app).toBe(app);
      await app.shutdown();
    } finally {
      await runtime.scope.destroy();
    }
  },
);

it('hands a configuration file to the application the way APP_CONFIG_FILE does', async () => {
  const rootDir = fixture('ts', 'config-path-');
  writeFileSync(
    path.join(rootDir, 'server', 'runtime.ts'),
    `
    import { AppConfig } from '@nocobase/app-server/config';
    export default {
      createAppConfig: (context) => {
        const config = new AppConfig();
        if (context.configPath) config.loadFile(context.paths.root(context.configPath));
        return config;
      },
      plugins: { plugins: [] }, serviceProviders: [], routes: [],
    };
  `,
  );
  writeFileSync(
    path.join(rootDir, 'test-config.json'),
    JSON.stringify({ fixture: { source: 'test-config' } }),
  );
  const runtime = await createDefaultCommandContext({
    rootDir,
    configPath: 'test-config.json',
  }).loadRuntime();
  try {
    expect(runtime.config.get('fixture.source')).toBe('test-config');
  } finally {
    await runtime.scope.destroy();
  }
});

it('prefers source and propagates import errors instead of falling back to JavaScript', async () => {
  const rootDir = fixture('js');
  writeFileSync(
    path.join(rootDir, 'server/runtime.ts'),
    "throw new Error('source module failed');",
  );
  const context = createDefaultCommandContext({ rootDir });
  await expect(context.loadRuntime()).rejects.toThrow('source module failed');
});

it.each(['relative', 'absolute'])(
  'overrides configured storage with a %s path without changing the process environment',
  async (kind) => {
    const rootDir = fixture('ts', 'storage-path-');
    writeFileSync(
      path.join(rootDir, '.env'),
      'APP_STORAGE_DIR=development-storage\n',
    );
    const previous = process.env.APP_STORAGE_DIR;
    const runtime = await createDefaultCommandContext({
      rootDir,
      storageDir:
        kind === 'absolute'
          ? path.join(rootDir, 'test-storage')
          : 'test-storage',
    }).loadRuntime();
    try {
      expect(runtime.paths.storage()).toBe(path.join(rootDir, 'test-storage'));
      expect(process.env.APP_STORAGE_DIR).toBe(previous);
    } finally {
      await runtime.scope.destroy();
    }
  },
);

it('reports missing modules only when needed and supports explicit overrides', async () => {
  const loadRuntime = vi.fn();
  const createApp = vi.fn();
  const context = createDefaultCommandContext({
    rootDir: '/missing-app',
    storageDir: '/test-storage',
    loadRuntime,
    createApp,
  });
  expect(context.loadRuntime).toBe(loadRuntime);
  expect(context.createApp).toBe(createApp);
  expect(loadRuntime).not.toHaveBeenCalled();
  await expect(
    createDefaultCommandContext({ rootDir: '/missing-app' }).loadRuntime(),
  ).rejects.toThrow('Application module not found');
});

it('reports an invalid application export', async () => {
  const rootDir = fixture('js');
  writeFileSync(path.join(rootDir, 'server/app.js'), 'export default {};');
  const context = createDefaultCommandContext({ rootDir });
  const runtime = await context.loadRuntime();
  try {
    await expect(context.createApp(runtime)).rejects.toThrow(
      'must export createApp',
    );
  } finally {
    await runtime.scope.destroy();
  }
});

it('loads paths containing spaces and URL characters through native Node imports', () => {
  const rootDir = fixture('js', 'context space#');
  const moduleUrl = pathToFileURL(path.resolve('src/default-context.ts')).href;
  const script = `
    import { createDefaultCommandContext } from ${JSON.stringify(moduleUrl)};
    const context = createDefaultCommandContext({ rootDir: ${JSON.stringify(rootDir)} });
    const runtime = await context.loadRuntime();
    try { const app = await context.createApp(runtime); await app.shutdown(); }
    finally { await runtime.scope.destroy(); }
  `;
  expect(() =>
    execFileSync(
      process.execPath,
      ['--import', 'tsx', '--input-type=module', '-e', script],
      { timeout: 15000, stdio: 'pipe' },
    ),
  ).not.toThrow();
});

it('checks and exports OpenAPI with PostgreSQL and Redis unavailable', async () => {
  const rootDir = fixture('ts', 'context-openapi-');
  const file = path.join(rootDir, 'config.json');
  const output = path.join(rootDir, 'openapi.json');
  const logDir = path.join(rootDir, 'configured-logs');
  const workloadLogDir = path.join(rootDir, 'workload-logs');
  const address = { host: '127.0.0.1', port: 1 };
  const backend = { adapter: 'redis', connection: address };
  writeFileSync(
    file,
    JSON.stringify({
      database: {
        default: 'main',
        connections: {
          main: {
            dialect: 'postgres',
            database: 'offline_fixture',
            ...address,
          },
        },
      },
      queue: { default: 'remote', backends: { remote: backend } },
      jobs: { default: 'remote', backends: { remote: backend } },
      realtime: { broker: { adapter: 'redis', url: 'redis://127.0.0.1:1' } },
      logging: {
        level: 'info',
        console: { enabled: false },
        file: { enabled: true, directory: logDir },
        loggers: {
          workload: {
            level: 'warn',
            file: { enabled: true, directory: workloadLogDir },
          },
        },
      },
    }),
  );

  class WorkloadProvider extends ServiceProvider<Application> {
    override async boot(): Promise<void> {
      const logger = this.app.container
        .resolve(loggingToken)
        .getLogger('workload');
      logger.warn('Workload startup warning');
      logger.error('Workload startup error');
      await this.app.container
        .resolve(databaseManagerToken)
        .connection()
        .schemaInspector.listPhysicalCollections();
      this.app.container
        .resolve(queueServiceToken)
        .consumer('fixture', 'remote')
        .consume(async () => {});
      await this.app.container
        .resolve(jobExecutorServiceToken)
        .getJobExecutor('fixture', 'remote')
        .setup();
    }
  }

  const context: AppCommandContextOptions = {
    rootDir,
    loadRuntime: (options) =>
      resolveStandaloneAppRuntime(
        {
          createAppConfig: () => new AppConfig().loadFile(file),
          defaultConfigs: () => ({
            app: {
              name: 'offline-fixture',
              publicBasePath: '/main',
              internalBasePath: '',
              publicApiUrl: '/main/api',
            },
          }),
          plugins: { plugins: [] },
          serviceProviders: [],
          routes: [],
        },
        { rootDir, ...options, consoleLogStream: 'stderr' },
      ),
    createApp: (runtime) => {
      const app = createAppFromRuntime(runtime);
      app.addServiceProvider(LoggingProvider);
      app.addServiceProvider(DatabaseProvider);
      app.addServiceProvider(QueueServiceProvider, { nodeEnv: 'development' });
      app.addServiceProvider(JobExecutorServiceProvider, {
        nodeEnv: 'development',
      });
      app.addServiceProvider(WorkloadProvider);
      app.addRoutes(healthCheckApiRoutes);
      return app;
    },
  };

  const check = await runAppCommand(bindAppCommand(OpenApiCheck, context), [
    '--all',
    '--json',
  ]);
  expect(check.exitCode).toBeUndefined();
  expect(check.json()).toMatchObject({ ok: true, result: { problems: [] } });
  expect(check.stderr).not.toContain('Workload startup warning');
  expect(check.stderr).toContain('Workload startup error');

  const verboseCheck = await runAppCommand(
    bindAppCommand(OpenApiCheck, context),
    ['--verbose'],
  );
  expect(verboseCheck.error).toBeUndefined();
  expect(verboseCheck.stdout.trim()).toBe(
    'OpenAPI documentation check passed.',
  );
  expect(verboseCheck.stderr).toContain('Workload startup warning');

  const verboseExport = await runAppCommand(
    bindAppCommand(OpenApiExport, context),
    ['--verbose'],
  );
  expect(verboseExport.error).toBeUndefined();
  expect(JSON.parse(verboseExport.stdout)).toMatchObject({ openapi: '3.1.0' });
  expect(verboseExport.stderr).toContain('Workload startup warning');

  const exported = await runAppCommand(bindAppCommand(OpenApiExport, context), [
    '--output',
    output,
    '--json',
  ]);
  expect(exported.exitCode).toBeUndefined();
  expect(exported.stderr).not.toContain('Workload startup warning');
  expect(exported.json()).toMatchObject({ ok: true, result: { output } });
  expect(JSON.parse(readFileSync(output, 'utf8'))).toMatchObject({
    openapi: '3.1.0',
    paths: { '/api/healthz': { get: { operationId: 'checkHealth' } } },
  });
  expect(existsSync(logDir)).toBe(false);
  expect(existsSync(workloadLogDir)).toBe(false);
});
