/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { createServer } from 'node:http';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { c as createTar } from 'tar';
import type { ArtifactReference } from '../dist/index.js';
import {
  findAvailablePort,
  sanitizeAppHostChildNodeOptions,
} from '../dist/supervisor.js';
import { AppHostSupervisor } from '../dist/supervisor.js';
import {
  AppHostSupervisor as SourceAppHostSupervisor,
  appHostChildForcesColor,
  selectAppHostChildEnv,
} from '../src/supervisor.ts';

describe('AppHostSupervisor', () => {
  it('uses explicit options instead of ambient supervisor configuration', async () => {
    vi.stubEnv('APP_HOST_ENABLED', 'false');
    vi.stubEnv('APP_HOST_MODE', 'invalid');
    vi.stubEnv('APP_HOST_URL', 'http://ambient.invalid');
    vi.stubEnv('APP_HOST_DRIVER', 'tsx');
    vi.stubEnv('APP_REVISIONS_DIR', '/ambient/deployments');
    try {
      const supervisor = AppHostSupervisor.initialize({ mode: 'managed' });
      try {
        expect(supervisor.getInfo()).toMatchObject({
          mode: 'managed',
          driver: 'node',
          status: 'stopped',
          targetUrl: undefined,
          appRevisionsDir: undefined,
        });
      } finally {
        await supervisor.shutdown();
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('removes preserve symlink flags from app-host child NODE_OPTIONS', () => {
    expect(
      sanitizeAppHostChildNodeOptions(
        '--preserve-symlinks --max_old_space_size=4096 --preserve-symlinks-main=true',
      ),
    ).toBe('--max_old_space_size=4096');
  });

  it('removes empty NODE_OPTIONS when only preserve symlink flags are present', () => {
    expect(
      sanitizeAppHostChildNodeOptions(
        '--preserve-symlinks --preserve-symlinks-main',
      ),
    ).toBe('');
  });

  it('tells a managed child about terminal color only when nothing else states an intent', () => {
    expect(appHostChildForcesColor({}, true)).toBe(true);
    expect(appHostChildForcesColor({}, false)).toBe(false);
    expect(appHostChildForcesColor({}, undefined)).toBe(false);
    expect(appHostChildForcesColor({ FORCE_COLOR: '1' }, false)).toBe(false);
    expect(appHostChildForcesColor({ FORCE_COLOR: '0' }, true)).toBe(false);
    expect(appHostChildForcesColor({ NO_COLOR: '1' }, true)).toBe(false);
  });

  it('stops port probing at the requested upper bound', async () => {
    vi.spyOn(net, 'createServer').mockImplementation(() => {
      const server = new EventEmitter() as net.Server;
      server.listen = (() => {
        const error = Object.assign(new Error('occupied'), {
          code: 'EADDRINUSE',
        });
        queueMicrotask(() => server.emit('error', error));
        return server;
      }) as net.Server['listen'];
      return server;
    });

    await expect(findAvailablePort(65_535, '127.0.0.1')).rejects.toThrow(
      'No available app-host port found from 65535 through 65535',
    );
  });

  it('does not treat port binding errors as occupied ports', async () => {
    const error = Object.assign(new Error('permission denied'), {
      code: 'EPERM',
    });
    vi.spyOn(net, 'createServer').mockImplementation(() => {
      const server = new EventEmitter() as net.Server;
      server.listen = (() => {
        queueMicrotask(() => server.emit('error', error));
        return server;
      }) as net.Server['listen'];
      return server;
    });

    await expect(findAvailablePort(13_010, '127.0.0.1')).rejects.toBe(error);
  });

  it('does not probe beyond the TCP port range', async () => {
    await expect(findAvailablePort(65_536, '127.0.0.1')).rejects.toThrow(
      'Invalid app-host port range start: 65536',
    );
  });

  it('uses an explicit singleton lifecycle', async () => {
    expect(() => AppHostSupervisor.getInstance()).toThrow(
      'AppHostSupervisor is not initialized',
    );

    const supervisor = AppHostSupervisor.initialize({ enabled: false });
    expect(AppHostSupervisor.getInstance()).toBe(supervisor);
    expect(() => AppHostSupervisor.initialize({ enabled: false })).toThrow(
      'AppHostSupervisor is already initialized',
    );

    await supervisor.shutdown();
    expect(() => AppHostSupervisor.getInstance()).toThrow(
      'AppHostSupervisor is not initialized',
    );
  });

  it('shares instance shutdown and allows initialization after cleanup', async () => {
    const sigintListeners = process.listenerCount('SIGINT');
    const sigtermListeners = process.listenerCount('SIGTERM');
    const supervisor = AppHostSupervisor.initialize({ enabled: false });
    const stopped = Promise.withResolvers<void>();
    const stop = vi.spyOn(supervisor, 'stop').mockReturnValue(stopped.promise);
    const shutdown = supervisor.shutdown();
    expect(supervisor.shutdown()).toBe(shutdown);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(() => AppHostSupervisor.initialize()).toThrow('already initialized');
    stopped.resolve();
    await shutdown;
    expect(process.listenerCount('SIGINT')).toBe(sigintListeners);
    expect(process.listenerCount('SIGTERM')).toBe(sigtermListeners);
    await expect(supervisor.ensureStarted()).rejects.toThrow('is shut down');

    const next = AppHostSupervisor.initialize({ enabled: false });
    await supervisor.shutdown();
    expect(AppHostSupervisor.getInstance()).toBe(next);
    await next.shutdown();
    stop.mockRestore();
  });

  it('auto-selects the source launcher and manages a host through authenticated IPC', async () => {
    const volumesDir = await mkdtemp(path.join(os.tmpdir(), 'app-host-data-'));
    const fixture = await createManagedFixture(volumesDir);
    const supervisor = SourceAppHostSupervisor.initialize({
      mode: 'managed',
      driver: 'auto',
      appRevisionsDir: fixture.appRevisionsDir,
      appVolumesDir: fixture.appVolumesDir,
      configPath: fixture.configPath,
      startTimeoutMs: 10_000,
    });
    try {
      expect(supervisor.getInfo().driver).toBe('tsx');
      await supervisor.ensureStarted();

      const deployment = {
        id: 'demo',
        appId: 'demo',
        artifact: fixture.artifact,
        desiredState: 'running' as const,
        backend: 'in-process' as const,
        activation: 'eager' as const,
      };
      const result = await supervisor.applyDeploymentSet({
        revision: 1,
        deployments: [deployment],
      });
      expect(result.status.deployments[0]).toMatchObject({
        appId: 'demo',
        observedState: 'running',
      });

      const stopped = await supervisor.stopDeployment('demo');
      expect(stopped.deployments[0]?.observedState).toBe('stopped');
      const started = await supervisor.startDeployment(deployment);
      expect(started.deployments[0]?.observedState).toBe('running');

      supervisor.onReady(() => {
        void supervisor.restoreDeploymentSet({
          revision: 3,
          deployments: [deployment],
        });
      });
      await supervisor.restart('test restart');
      await vi.waitFor(
        async () => {
          const recovered = await (
            await supervisor.getManagementClient()
          ).getStatus();
          expect(recovered).toMatchObject({
            ready: true,
            desiredRevision: 3,
            reconciledRevision: 3,
            // The Host child reports its own runtime across the management IPC.
            runtime: {
              platform: process.platform,
              arch: process.arch,
              nodeAbi: Number(process.versions.modules),
              nodeMajor: Number(process.versions.node.split('.')[0]),
            },
          });
          expect(recovered.deployments[0]).toMatchObject({
            appId: 'demo',
            observedState: 'running',
          });
        },
        { timeout: 10_000, interval: 50 },
      );

      const removed = await supervisor.removeDeployment('demo');
      expect(removed.deployments).toEqual([]);
    } finally {
      await supervisor.shutdown();
      await rm(volumesDir, { recursive: true, force: true });
    }
  });

  it('bounds rotation even when an App shutdown hook never finishes', async () => {
    const rootDir = await mkdtemp(
      path.join(os.tmpdir(), 'app-host-hung-shutdown-'),
    );
    const fixture = await createManagedFixture(rootDir, {
      hangOnShutdown: true,
    });
    const supervisor = SourceAppHostSupervisor.initialize({
      mode: 'managed',
      driver: 'auto',
      appRevisionsDir: fixture.appRevisionsDir,
      appVolumesDir: fixture.appVolumesDir,
      configPath: fixture.configPath,
      startTimeoutMs: 10_000,
    });
    try {
      await supervisor.applyDeploymentSet({
        revision: 1,
        deployments: [
          {
            id: 'demo',
            appId: 'demo',
            artifact: fixture.artifact,
            desiredState: 'running',
            backend: 'in-process',
            activation: 'eager',
          },
        ],
      });
      const oldPid = supervisor.getInfo().pid!;
      await supervisor.restart('bounded rotation', { shutdownTimeoutMs: 25 });
      expect(supervisor.getInfo().status).toBe('ready');
      expect(supervisor.getInfo().pid).not.toBe(oldPid);
      expect(() => process.kill(oldPid, 0)).toThrow();
    } finally {
      await supervisor.shutdown();
      await rm(rootDir, { recursive: true, force: true });
    }
  });

  it('starts concurrent managed Hosts on OS-assigned ports', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'app-host-concurrent-'));
    const supervisors: SourceAppHostSupervisor[] = [];
    try {
      for (let i = 0; i < 3; i++) {
        const fixture = await createManagedFixture(path.join(root, String(i)));
        supervisors.push(
          SourceAppHostSupervisor.create({
            mode: 'managed',
            driver: 'auto',
            host: '0.0.0.0',
            configPath: fixture.configPath,
            appRevisionsDir: fixture.appRevisionsDir,
            appVolumesDir: fixture.appVolumesDir,
            startTimeoutMs: 20_000,
          }),
        );
      }
      const urls = await Promise.all(
        supervisors.map((host) => host.ensureStarted()),
      );
      expect(new Set(urls.map((url) => url.port)).size).toBe(3);
      for (const url of urls) {
        expect(url.hostname).toBe('127.0.0.1');
        expect(Number(url.port)).toBeGreaterThan(0);
        expect((await fetch(new URL('/__live', url))).status).toBe(200);
      }
    } finally {
      await Promise.all(supervisors.map((host) => host.shutdown()));
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rejects an occupied fixed port even if another server answers health checks', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'app-host-conflict-'));
    const unrelated = createServer((_request, response) => response.end('ok'));
    await new Promise<void>((resolve) =>
      unrelated.listen(0, '0.0.0.0', resolve),
    );
    const port = (unrelated.address() as net.AddressInfo).port;
    const fixture = await createManagedFixture(root);
    const supervisor = SourceAppHostSupervisor.create({
      mode: 'managed',
      driver: 'auto',
      host: '0.0.0.0',
      port,
      configPath: fixture.configPath,
      appRevisionsDir: fixture.appRevisionsDir,
      appVolumesDir: fixture.appVolumesDir,
      startTimeoutMs: 10_000,
    });
    try {
      await expect(supervisor.ensureStarted()).rejects.toMatchObject({
        code: 'EADDRINUSE',
      });
      expect(supervisor.getInfo().status).not.toBe('ready');
      expect((await fetch(`http://127.0.0.1:${port}/__live`)).status).toBe(200);
    } finally {
      await supervisor.shutdown();
      await new Promise<void>((resolve) => unrelated.close(() => resolve()));
      await rm(root, { recursive: true, force: true });
    }
  });

  it('runs scoped deployments once and keeps their outcome across restarts', async () => {
    const volumesDir = await mkdtemp(path.join(os.tmpdir(), 'app-host-data-'));
    const fixture = await createManagedFixture(volumesDir);
    const supervisor = SourceAppHostSupervisor.initialize({
      mode: 'managed',
      driver: 'auto',
      appRevisionsDir: fixture.appRevisionsDir,
      appVolumesDir: fixture.appVolumesDir,
      configPath: fixture.configPath,
      startTimeoutMs: 10_000,
    });
    try {
      expect(supervisor.getReadyManagementClient()).toBeNull();
      expect(supervisor.getInfo().port).toBeUndefined();
      const management = await supervisor.getManagementClient();
      expect(supervisor.getReadyManagementClient()).toBe(management);
      const described = await management.describeHost();
      // The child runs untrusted App code: it offers no backend that holds platform credentials.
      expect(described.capabilities?.partialRestore).toBe(true);
      expect(described.backends.map((backend) => backend.name)).toEqual([
        'in-process',
      ]);
      const scope = { id: 'preview' };
      const spec = {
        id: 'demo',
        appId: 'demo',
        operationId: 'd-1',
        artifact: fixture.artifact,
        desiredState: 'running' as const,
        backend: 'in-process' as const,
        activation: 'lazy' as const,
      };
      const logs: unknown[] = [];
      const deployed = await management.applyDeployment(
        { ...spec, scope, activation: 'eager' },
        (entry) => logs.push(entry),
      );
      expect(deployed.deployments).toMatchObject([
        { appId: 'demo', observedState: 'running', operationId: 'd-1' },
      ]);
      expect(logs.length).toBeGreaterThan(0);
      const page = await fetch(
        new URL('/demo/api/info', supervisor.getInfo().targetUrl),
      );
      expect(page.status).toBe(200);
      // A repeat of the same operation is not run again.
      await management.applyDeployment({ ...spec, scope, activation: 'eager' });

      expect(supervisor.getInfo().port).toBe(
        Number(new URL(supervisor.getInfo().targetUrl!).port),
      );
      const previousPort = Number(
        new URL(supervisor.getInfo().targetUrl!).port,
      );
      await supervisor.stop('release old port');
      expect(supervisor.getInfo().port).toBeUndefined();
      expect(supervisor.getReadyManagementClient()).toBeNull();
      const occupied = net.createServer();
      await new Promise<void>((resolve) =>
        occupied.listen(previousPort, '0.0.0.0', resolve),
      );
      try {
        await supervisor.ensureStarted();
        expect(Number(new URL(supervisor.getInfo().targetUrl!).port)).not.toBe(
          previousPort,
        );
      } finally {
        await new Promise<void>((resolve) => occupied.close(() => resolve()));
      }
      const restarted = await supervisor.getManagementClient();
      expect(supervisor.getReadyManagementClient()).toBe(restarted);
      expect(restarted).not.toBe(management);
      expect((await restarted.describeHost()).hostId).not.toBe(
        described.hostId,
      );
      expect(await restarted.getOperation('d-1', { scope })).toMatchObject({
        state: 'succeeded',
        appId: 'demo',
        scopeId: 'preview',
      });
      expect((await restarted.getStatus({ scope: 'preview' })).scope).toBe(
        undefined,
      );
      // The control plane sends the scope's set again; an on-demand App stays stopped until requested.
      const restored = await supervisor.restoreDeploymentSet({
        scope,
        revision: 1,
        partial: true,
        deployments: [
          spec,
          {
            ...spec,
            id: 'invalid',
            appId: 'invalid',
            artifact: { ...spec.artifact, appId: 'invalid' },
            basePath: '/__reserved',
          },
        ],
      });
      expect(restored).toMatchObject({
        accepted: true,
        revision: 1,
        rejected: [
          {
            index: 1,
            appId: 'invalid',
            deploymentId: 'invalid',
            errorCode: 'DEPLOYMENT_SPEC_INVALID',
            field: 'basePath',
          },
        ],
      });
      const status = await restarted.getStatus({ scope: 'preview' });
      expect(status.scope).toEqual({ id: 'preview', revision: 1 });
      expect(status.deployments[0]).toMatchObject({
        appId: 'demo',
        observedState: 'stopped',
      });
      await fetch(new URL('/demo/api/info', supervisor.getInfo().targetUrl));
      expect(
        (await restarted.getStatus({ scope: 'preview' })).deployments[0],
      ).toMatchObject({ observedState: 'running' });
    } finally {
      await supervisor.shutdown();
      await rm(volumesDir, { recursive: true, force: true });
    }
  });

  it('auto-starts a compiled package without source files in development', async () => {
    const rootDir = await mkdtemp(
      path.join(os.tmpdir(), 'app-host-installed-'),
    );
    const packageDir = path.join(rootDir, 'package');
    await cp(
      fileURLToPath(new URL('../dist', import.meta.url)),
      path.join(packageDir, 'dist'),
      { recursive: true },
    );
    await writeFile(
      path.join(packageDir, 'package.json'),
      JSON.stringify({ type: 'module' }),
    );
    await symlink(
      fileURLToPath(new URL('../node_modules', import.meta.url)),
      path.join(packageDir, 'node_modules'),
      'dir',
    );
    const { AppHostSupervisor: InstalledSupervisor } = (await import(
      pathToFileURL(path.join(packageDir, 'dist/supervisor.js')).href
    )) as typeof import('../dist/supervisor.js');
    const fixture = await createManagedFixture(rootDir);
    vi.stubEnv('NODE_ENV', 'development');
    // Only app-host is copied as a compiled package here. Its dependencies
    // still resolve workspace TypeScript exports, which need this loader.
    // app-host itself has no source CLI to fall back to.
    vi.stubEnv(
      'NODE_OPTIONS',
      `${process.env.NODE_OPTIONS ?? ''} --import ${pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href}`.trim(),
    );
    const supervisor = InstalledSupervisor.initialize({
      mode: 'managed',
      driver: 'auto',
      appRevisionsDir: fixture.appRevisionsDir,
      appVolumesDir: fixture.appVolumesDir,
      configPath: fixture.configPath,
      startTimeoutMs: 10_000,
    });
    try {
      expect(supervisor.getInfo().driver).toBe('node');
      await supervisor.ensureStarted();
      expect(supervisor.getInfo()).toMatchObject({
        status: 'ready',
        entrypoint: await realpath(path.join(packageDir, 'dist/cli.js')),
      });
      const { status } = await supervisor.applyDeploymentSet({
        revision: 1,
        deployments: [],
      });
      expect(status.ready).toBe(true);
    } finally {
      await supervisor.shutdown();
      vi.unstubAllEnvs();
      await rm(rootDir, { recursive: true, force: true });
    }
  });

  it('notifies the controller after a crash so it can restore its deployment set', async () => {
    const volumesDir = await mkdtemp(path.join(os.tmpdir(), 'app-host-data-'));
    const fixture = await createManagedFixture(volumesDir);
    const supervisor = AppHostSupervisor.initialize({
      mode: 'managed',
      driver: 'tsx',
      appRevisionsDir: fixture.appRevisionsDir,
      appVolumesDir: fixture.appVolumesDir,
      configPath: fixture.configPath,
      startTimeoutMs: 10_000,
      automaticRestartBaseDelayMs: 10,
      maxAutomaticRestarts: 3,
    });
    try {
      await supervisor.applyDeploymentSet({
        revision: 1,
        deployments: [
          {
            id: 'demo',
            appId: 'demo',
            artifact: fixture.artifact,
            desiredState: 'running',
            backend: 'in-process',
            activation: 'eager',
          },
        ],
      });
      const previousPid = supervisor.getInfo().pid;
      supervisor.onReady(() => {
        void supervisor.restoreDeploymentSet({
          revision: 1,
          deployments: [
            {
              id: 'demo',
              appId: 'demo',
              artifact: fixture.artifact,
              desiredState: 'running',
              backend: 'in-process',
              activation: 'eager',
            },
          ],
        });
      });
      await rm(path.join(volumesDir, 'app-artifacts', fixture.artifact.key));
      if (!previousPid) {
        throw new Error('Managed app-host has no process ID');
      }
      process.kill(previousPid, 'SIGKILL');

      await waitUntil(
        () =>
          supervisor.getStatus() === 'ready' &&
          supervisor.getInfo().pid !== previousPid,
        10_000,
      );
      await vi.waitFor(
        async () => {
          const recovered = await (
            await supervisor.getManagementClient()
          ).getStatus();
          expect(recovered).toMatchObject({
            ready: true,
            desiredRevision: 1,
            reconciledRevision: 1,
            deployments: [
              expect.objectContaining({ observedState: 'running' }),
            ],
          });
        },
        { timeout: 10_000 },
      );
    } finally {
      await supervisor.shutdown();
      await rm(volumesDir, { recursive: true, force: true });
    }
  });
});

async function createManagedFixture(
  rootDir: string,
  options: { hangOnShutdown?: boolean } = {},
): Promise<{
  appRevisionsDir: string;
  appVolumesDir: string;
  configPath: string;
  artifact: ArtifactReference;
}> {
  let sourceDir = fileURLToPath(
    new URL('../fixtures/app-dist/demo', import.meta.url),
  );
  if (options.hangOnShutdown) {
    const copy = path.join(rootDir, 'hung-source');
    await cp(sourceDir, copy, { recursive: true });
    sourceDir = copy;
    const entrypoint = path.join(sourceDir, 'dist/server/embedded.js');
    await writeFile(
      entrypoint,
      (await readFile(entrypoint, 'utf8')).replace(
        'export function createServer(scope) {',
        "export function createServer(scope) { scope.registerDisposer('hung shutdown', () => new Promise(() => {}));",
      ),
    );
  }
  const artifactDir = path.join(rootDir, 'app-artifacts');
  const appRevisionsDir = path.join(rootDir, 'app-deployments');
  const appVolumesDir = path.join(rootDir, 'app-volumes');
  const key = 'releases/demo/0.0.1.tar.gz';
  const archivePath = path.join(artifactDir, key);
  await mkdir(path.dirname(archivePath), { recursive: true });
  await createTar({ cwd: sourceDir, file: archivePath, gzip: true }, ['.']);
  const checksum = createHash('sha256')
    .update(await readFile(archivePath))
    .digest('hex');
  const configPath = path.join(rootDir, 'host.json');
  await writeFile(
    configPath,
    JSON.stringify({
      host: {
        mode: 'managed',
        server: { host: '127.0.0.1', port: 13010 },
        artifact: {
          driver: 'fs',
          location: artifactDir,
          visibility: 'private',
        },
        appRevisionsDir,
        appVolumesDir,
        // The child host inherits this package as its working directory, so
        // the default log directory would land in the package tree.
        logging: { file: { directory: path.join(rootDir, 'host-logs') } },
      },
    }),
  );
  return {
    appRevisionsDir,
    appVolumesDir,
    configPath,
    artifact: { key, appId: 'demo', version: '0.0.1', checksum },
  };
}

async function waitUntil(
  predicate: () => boolean,
  timeoutMs: number,
): Promise<void> {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt >= timeoutMs) {
      throw new Error(`Condition was not met within ${timeoutMs}ms`);
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
  }
}

describe('selectAppHostChildEnv', () => {
  it('inherits the whole environment without an allow list', () => {
    expect(
      selectAppHostChildEnv({ PATH: '/bin', SECRET: 's' }, { set: { A: '1' } }),
    ).toEqual({ PATH: '/bin', SECRET: 's', A: '1' });
  });

  it('keeps only the base and allowed variables with an allow list', () => {
    expect(
      selectAppHostChildEnv(
        { PATH: '/bin', SECRET: 's', DB_URL: 'x', HOME: '/h' },
        { allow: ['DB_URL'], set: { A: '1' } },
      ),
    ).toEqual({ PATH: '/bin', HOME: '/h', DB_URL: 'x', A: '1' });
  });
});
