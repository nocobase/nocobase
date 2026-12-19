import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppConfig, restartOrchestratorToken } from '../src/config/index.js';
import {
  createAppFromRuntime,
  createAppPaths,
  resolveAppRouting,
  resolveAppScopeEnv,
  resolveAppScopePaths,
  resolveAppScopeRuntime,
  type AppPathOptions,
  type AppRuntimeContext,
  type AppScope,
} from '../src/runtime/index.js';

const tempDirs: string[] = [];

afterEach(() => {
  for (const directory of tempDirs.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('application scope paths', () => {
  it('uses host-resolved paths without applying layout assumptions', () => {
    const paths: AppPathOptions = {
      rootDir: '/srv/apps/main',
      serverDir: '/srv/releases/main/server',
      databaseDir: '/srv/releases/main/database',
      clientDir: '/srv/releases/main/client',
      storageDir: '/data/apps/main',
    };

    expect(resolveAppScopePaths(createScope({ paths }))).toEqual(paths);
  });

  it('adapts legacy granular host paths to the standard dist layout', () => {
    const rootDir = path.resolve('/srv/apps/main');

    expect(
      resolveAppScopePaths(
        createScope({
          rootDir,
          clientDir: '/srv/client/main',
          dataDir: '/data/apps/main',
        }),
      ),
    ).toEqual({
      rootDir,
      serverDir: path.join(rootDir, 'dist/server'),
      databaseDir: path.join(rootDir, 'dist/database'),
      clientDir: '/srv/client/main',
      storageDir: '/data/apps/main',
    });
  });

  it('requires either resolved paths or a legacy root directory', () => {
    expect(() => resolveAppScopePaths(createScope())).toThrow(
      'Application scopes require scope.rootDir or scope.paths.',
    );
  });

  it('creates config path accessors from resolved scope paths', () => {
    const paths = createAppPaths({
      rootDir: '/srv/apps/main',
      serverDir: '/srv/releases/main/server',
      databaseDir: '/srv/releases/main/database',
      storageDir: '/data/apps/main',
    });

    expect(paths.root('config.yml')).toBe('/srv/apps/main/config.yml');
    expect(paths.server('config')).toBe('/srv/releases/main/server/config');
    expect(paths.database('migrations')).toBe(
      '/srv/releases/main/database/migrations',
    );
    expect(paths.storage('uploads')).toBe('/data/apps/main/uploads');
  });
});

describe('application scope environment', () => {
  it('uses the process environment for standalone Apps without an env map', () => {
    const scope = createScope({
      rootDir: createTempDirectory(),
      mode: 'standalone',
    });
    const paths = resolveAppScopePaths(scope);

    expect(resolveAppScopeEnv(scope, paths)).toEqual(process.env);
  });

  it.each(['embedded', undefined] as const)(
    'does not inherit the parent configuration in mode %s',
    (mode) => {
      vi.stubEnv('APP_PUBLIC_ORIGIN', 'http://127.0.0.1:13000');
      vi.stubEnv('AUTH_SECRET', 'parent-only-secret');
      try {
        const scope = createScope({ rootDir: '/srv/apps/a', mode });
        expect(resolveAppScopeRuntime(scope).env).toEqual({});
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );

  it('preserves explicitly supplied embedded configuration', () => {
    const scope = createScope({
      rootDir: '/srv/apps/a',
      mode: 'embedded',
      env: { APP_PUBLIC_ORIGIN: 'https://app.example.com' },
    });
    expect(resolveAppScopeRuntime(scope).env).toEqual({
      APP_PUBLIC_ORIGIN: 'https://app.example.com',
    });
  });

  it('prefers a host env map and applies explicit resolver overrides last', () => {
    const scope = createScope({
      rootDir: '/srv/apps/main',
      env: {
        APP_NAME: 'host',
        SHARED_VALUE: 'host',
      },
    });
    const paths = resolveAppScopePaths(scope);

    expect(
      resolveAppScopeEnv(scope, paths, {
        SHARED_VALUE: 'override',
        CONFIG_ONLY: 'mapped',
      }),
    ).toEqual({
      APP_NAME: 'host',
      SHARED_VALUE: 'override',
      CONFIG_ONLY: 'mapped',
    });
  });
});

describe('application routing', () => {
  it('normalizes routing and derives the public API URL', () => {
    expect(
      resolveAppRouting({
        name: '/main/',
        publicBasePath: '//group/main//',
        internalBasePath: '/',
      }),
    ).toEqual({
      name: 'main',
      publicBasePath: '/group/main',
      internalBasePath: '',
    });
  });

  it('resolves identity, paths, environment, mode, and routing together', () => {
    const paths: AppPathOptions = {
      rootDir: '/srv/apps/main',
      serverDir: '/srv/apps/main/server',
    };

    expect(
      resolveAppScopeRuntime(
        createScope({
          mode: 'standalone',
          appName: 'customer-portal',
          basePath: '/customers',
          env: { FROM_HOST: 'yes' },
          paths,
        }),
        {
          envOverrides: { FROM_CONFIG: 'yes' },
          routing: {
            internalBasePath: '',
          },
        },
      ),
    ).toEqual({
      mode: 'standalone',
      env: {
        FROM_HOST: 'yes',
        FROM_CONFIG: 'yes',
      },
      paths,
      routing: {
        name: 'customer-portal',
        publicBasePath: '/customers',
        internalBasePath: '',
      },
    });
  });
  it('binds scope.restartOrchestrator to restartOrchestratorToken when provided', async () => {
    const rootDir = createTempDirectory();
    const paths = createAppPaths({ rootDir });
    const restart = vi.fn(async () => ({ accepted: true as const }));
    const config = new AppConfig();
    await config.load();
    const runtime: AppRuntimeContext = {
      definition: { plugins: [], routes: [], serviceProviders: [] },
      scope: createScope({ rootDir, restartOrchestrator: { restart } }),
      mode: 'embedded',
      env: {},
      paths,
      routing: { name: 'main', publicBasePath: '', internalBasePath: '' },
      config,
    };

    const app = createAppFromRuntime(runtime);
    expect(app.container.has(restartOrchestratorToken)).toBe(true);
    await app.container.resolve(restartOrchestratorToken).restart({
      scope: 'rolling',
      reason: 'pending config',
      paths: ['feature.label'],
    });
    expect(restart).toHaveBeenCalledWith({
      scope: 'rolling',
      reason: 'pending config',
      paths: ['feature.label'],
    });

    const withoutOrchestrator = createAppFromRuntime({
      ...runtime,
      scope: createScope({ rootDir }),
    });
    expect(withoutOrchestrator.container.has(restartOrchestratorToken)).toBe(
      false,
    );
  });
});

function createScope(values: Partial<AppScope> = {}): AppScope {
  return {
    id: 'main',
    basePath: '/main',
    registerDisposer(): void {},
    ...values,
  };
}

function createTempDirectory(): string {
  const directory = mkdtempSync(
    path.join(tmpdir(), 'nocobase-app-scope-runtime-'),
  );
  tempDirs.push(directory);
  return directory;
}
