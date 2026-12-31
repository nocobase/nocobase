/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { fork } from 'node:child_process';
import { PassThrough, Readable } from 'node:stream';
import type { NocoBaseDriveDisk } from '@nocobase/drive';
import { DriveArtifactResolver } from '../dist/artifact-resolver.js';
import { createHash } from 'node:crypto';
import * as fsPromises from 'node:fs/promises';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { c as createTar } from 'tar';
import { DeploymentCatalog } from '../dist/deployment/catalog.js';
import { AppVolumeManager } from '../dist/deployment/volume-manager.js';
import {
  compareRevisions,
  readPublishedRecord,
} from '../dist/management/config-publish.js';
import {
  createAppHost,
  type AppHost,
  type HostDeploymentSet,
  type ArtifactReference,
} from '../dist/index.js';

const tempDirs: string[] = [];
vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return { ...actual, readdir: vi.fn(actual.readdir) };
});
vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:child_process')>();
  return { ...actual, fork: vi.fn(actual.fork) };
});
const hosts: AppHost[] = [];

afterEach(async () => {
  vi.useRealTimers();
  await Promise.all(hosts.splice(0).map((host) => host.close('test cleanup')));
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

describe('managed host reconciliation', () => {
  it('fails a stalled read after one retry, cleans partial files and automatically advances the queue', async () => {
    const fixture = await createFixture();
    const streams: PassThrough[] = [];
    const entered = Promise.withResolvers<void>();
    const getStream = vi.fn().mockImplementation(async () => {
      if (streams.length < 2) {
        const stream = new PassThrough();
        streams.push(stream);
        stream.write('partial');
        entered.resolve();
        return stream;
      }
      return Readable.from(
        await readFile(path.join(fixture.artifactDir, fixture.artifact.key)),
      );
    });
    const catalog = new DeploymentCatalog({
      deploymentsDir: fixture.deploymentsDir,
      volumesDir: fixture.volumesDir,
    });
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifactResolver: new DriveArtifactResolver(
        { getStream } as unknown as NocoBaseDriveDisk,
        catalog,
        {
          appRevisionsDir: fixture.deploymentsDir,
          artifactRead: { idleTimeoutMs: 50, timeoutMs: 500 },
        },
      ),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const logs: Record<string, unknown>[] = [];
    const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
    const first = host.management
      .applyDeployment({ ...spec, operationId: 'timeout-read' }, (entry) =>
        logs.push(entry),
      )
      .catch((error: unknown) => error);
    await entered.promise;
    const second = host.management.applyDeployment({
      ...spec,
      operationId: 'after-timeout-read',
    });
    await vi.advanceTimersByTimeAsync(50);
    await vi.waitFor(() => expect(getStream).toHaveBeenCalledTimes(2));
    await vi.advanceTimersByTimeAsync(50);
    await first;
    vi.useRealTimers();
    expect(await host.management.getOperation('timeout-read')).toMatchObject({
      state: 'failed',
    });
    expect(
      JSON.stringify(await host.management.getOperation('timeout-read')),
    ).toContain('ARTIFACT_READ_TIMEOUT');
    expect(
      logs.filter((entry) => entry.msg === 'Release artifact read failed'),
    ).toEqual([
      expect.objectContaining({
        attempt: 1,
        reason: 'idle',
        bytes: 7,
        readDurationMs: expect.any(Number),
      }),
      expect.objectContaining({
        attempt: 2,
        reason: 'idle',
        bytes: 7,
        readDurationMs: expect.any(Number),
      }),
    ]);
    await second;
    expect(
      await host.management.getOperation('after-timeout-read'),
    ).toMatchObject({ state: 'succeeded' });
    expect(streams.every((stream) => stream.destroyed)).toBe(true);
    expect(
      (await readdir(path.join(fixture.deploymentsDir, 'customer'))).filter(
        (name) => name.endsWith('.tar.gz') || name.endsWith('.staging'),
      ),
    ).toEqual([]);
  });

  it('cancels a pending getStream within a second, advances the queue and destroys the late stream', async () => {
    const fixture = await createFixture();
    const entered = Promise.withResolvers<void>();
    const pending = Promise.withResolvers<PassThrough>();
    const getStream = vi
      .fn()
      .mockImplementationOnce(() => {
        entered.resolve();
        return pending.promise;
      })
      .mockImplementation(async () =>
        Readable.from(
          await readFile(path.join(fixture.artifactDir, fixture.artifact.key)),
        ),
      );
    const catalog = new DeploymentCatalog({
      deploymentsDir: fixture.deploymentsDir,
      volumesDir: fixture.volumesDir,
    });
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifactResolver: new DriveArtifactResolver(
        { getStream } as unknown as NocoBaseDriveDisk,
        catalog,
        { appRevisionsDir: fixture.deploymentsDir },
      ),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
    const first = host.management
      .applyDeployment({ ...spec, operationId: 'pending-read' })
      .catch((error: unknown) => error);
    await entered.promise;
    const second = host.management.applyDeployment({
      ...spec,
      operationId: 'after-pending-read',
    });
    const started = Date.now();
    expect(
      await host.management.cancelDeployment('pending-read', 'customer'),
    ).toBe('cancelling');
    expect(await first).toMatchObject({ code: 'DEPLOYMENT_CANCELLED' });
    expect(await host.management.getOperation('pending-read')).toMatchObject({
      state: 'cancelled',
    });
    expect(Date.now() - started).toBeLessThan(1000);
    const late = new PassThrough();
    pending.resolve(late);
    await second;
    expect(late.destroyed).toBe(true);
    expect(
      await host.management.getOperation('after-pending-read'),
    ).toMatchObject({ state: 'succeeded' });
  });

  it('cancels a stalled artifact stream, cleans its files and lets the next deployment continue', async () => {
    const fixture = await createFixture();
    const entered = Promise.withResolvers<void>();
    const stream = new PassThrough();
    const disk = {
      getStream: vi
        .fn()
        .mockImplementationOnce(async () => {
          entered.resolve();
          return stream;
        })
        .mockImplementation(async () =>
          Readable.from(
            await readFile(
              path.join(fixture.artifactDir, fixture.artifact.key),
            ),
          ),
        ),
    } as unknown as NocoBaseDriveDisk;
    const catalog = new DeploymentCatalog({
      deploymentsDir: fixture.deploymentsDir,
      volumesDir: fixture.volumesDir,
    });
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifactResolver: new DriveArtifactResolver(disk, catalog, {
        appRevisionsDir: fixture.deploymentsDir,
      }),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
    const first = host.management
      .applyDeployment({ ...spec, operationId: 'stream' })
      .catch((error: unknown) => error);
    await entered.promise;
    stream.write('partial');
    const started = Date.now();
    expect(await host.management.cancelDeployment('stream', 'customer')).toBe(
      'cancelling',
    );
    expect(await first).toMatchObject({ code: 'DEPLOYMENT_CANCELLED' });
    expect(await host.management.getOperation('stream')).toMatchObject({
      state: 'cancelled',
    });
    expect(Date.now() - started).toBeLessThan(1000);
    expect(stream.destroyed).toBe(true);
    expect(
      await readdir(path.join(fixture.deploymentsDir, 'customer')),
    ).toEqual([]);
    await host.management.applyDeployment({
      ...spec,
      operationId: 'after-stream',
    });
    expect(await host.management.getOperation('after-stream')).toMatchObject({
      state: 'succeeded',
    });
  });

  it('atomically gates ingress after a streamed request ends, without interrupting that request', async () => {
    const fixture = await createFixture();
    await writeFile(
      path.join(fixture.appRoot, 'dist/server/embedded.js'),
      `export function createServer() { return { fetch() { return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('open')); } })); } }; }`,
    );
    const artifact = await createArtifact(fixture, '1.2.4');
    const host = createAppHost({
      mode: 'managed',
      host: '127.0.0.1',
      port: 0,
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    await host.start();
    await host.management.applyDeployment({
      ...deploymentSet(1, artifact).deployments[0]!,
      activation: 'eager',
    });
    const address = host.server.address();
    if (!address || typeof address === 'string')
      throw new Error('Missing listener');
    const url = `http://127.0.0.1:${address.port}/customer`;
    const abort = new AbortController();
    const response = await fetch(url, { signal: abort.signal });
    expect(response.status).toBe(200);
    expect(await host.management.prepareRotation!({})).toBe(false);
    abort.abort();
    await vi.waitFor(async () =>
      expect(await host.management.prepareRotation!({})).toBe(true),
    );
    const gated = await fetch(url);
    expect(gated.status).toBe(503);
    expect(gated.headers.get('retry-after')).toBe('2');
    await host.management.prepareRotation!({ resume: true });
    expect(host.registry.isRotating()).toBe(false);
  });

  it.each(['complete', 'deadline'] as const)(
    'gates new requests and drains a real streamed response until %s',
    async (ending) => {
      const fixture = await createFixture();
      await writeFile(
        path.join(fixture.appRoot, 'dist/server/embedded.js'),
        `export function createServer() { return { fetch() { return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('open')); } })); } }; }`,
      );
      const artifact = await createArtifact(fixture, '1.2.4');
      const host = createAppHost({
        mode: 'managed',
        host: '127.0.0.1',
        port: 0,
        appRevisionsDir: fixture.deploymentsDir,
        appVolumesDir: fixture.volumesDir,
        artifact: fsArtifact(fixture.artifactDir),
        evictionIntervalMs: 0,
      });
      hosts.push(host);
      await host.start();
      const spec = {
        ...deploymentSet(1, artifact).deployments[0]!,
        activation: 'eager' as const,
      };
      await host.management.applyDeployment(spec);
      const address = host.server.address();
      if (!address || typeof address === 'string')
        throw new Error('Missing listener');
      const url = `http://127.0.0.1:${address.port}/customer`;
      const abort = new AbortController();
      const response = await fetch(url, { signal: abort.signal });
      const reader = response.body!.getReader();
      expect(new TextDecoder().decode((await reader.read()).value)).toBe(
        'open',
      );
      const streamEnded = reader.read().catch((error: unknown) => error);
      let drained = false;
      const draining = host.management.prepareRotation!({
        ignoreConnections: true,
        drainTimeoutMs: ending === 'deadline' ? 200 : 5000,
      }).then((ok) => {
        drained = true;
        return ok;
      });
      expect(host.registry.isRotating()).toBe(true);
      for (let i = 0; i < 3; i++) {
        const retry = await fetch(url);
        expect(retry.status).toBe(503);
        expect(retry.headers.get('retry-after')).toBe('2');
        await retry.text();
      }
      expect(drained).toBe(false);
      expect(() => host.management.startDeployment(spec)).toThrow(
        expect.objectContaining({ code: 'HOST_DRAINING' }),
      );
      if (ending === 'complete') abort.abort();
      expect(await draining).toBe(true);
      expect(await streamEnded).toBeInstanceOf(Error);
    },
  );

  it('retries a recorded capacity failure only when explicitly requested and never reruns a successful operation', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const memory = host.registry.memoryUsage.bind(host.registry);
    const sampler = vi.spyOn(host.registry, 'memoryUsage').mockReturnValue({
      heapUsed: 1000,
      heapLimit: 1000,
      rss: 1000,
      available: 0,
    });
    const spec = {
      ...deploymentSet(1, fixture.artifact).deployments[0]!,
      operationId: 'capacity-retry',
      scope: { id: 'preview', backend: 'in-process' },
      activation: 'eager' as const,
    };
    expect(
      (await host.management.applyDeployment(spec)).deployments[0],
    ).toMatchObject({
      observedState: 'failed',
      errorCode: 'APP_CAPACITY_EXCEEDED',
    });
    sampler.mockImplementation(memory);
    await host.management.applyDeployment({
      ...spec,
      operationId: 'healthy-other-operation',
    });
    expect(host.registry.isActive('customer')).toBe(true);
    expect(
      (await host.management.applyDeployment(spec)).deployments[0]
        ?.observedState,
    ).toBe('failed');
    expect(
      (await host.management.applyDeployment({ ...spec, retryCapacity: true }))
        .deployments[0]?.observedState,
    ).toBe('running');
    const active = host.registry.getMetrics().activations;
    await host.management.applyDeployment({ ...spec, retryCapacity: true });
    expect(host.registry.getMetrics().activations).toBe(active);
    expect(
      await host.management.getOperation('capacity-retry', {
        scope: spec.scope,
      }),
    ).toMatchObject({ state: 'succeeded' });
  });

  it('keeps the expanded revision after a capacity refusal and reuses it after the Host restarts', async () => {
    const fixture = await createFixture();
    const options = {
      mode: 'managed' as const,
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    };
    const host = createAppHost(options);
    hosts.push(host);
    vi.spyOn(host.registry, 'memoryUsage').mockReturnValue({
      heapUsed: 1000,
      heapLimit: 1000,
      rss: 1000,
      available: 0,
    });
    const spec = {
      ...deploymentSet(1, fixture.artifact).deployments[0]!,
      operationId: 'capacity-reuse',
      scope: { id: 'preview', backend: 'in-process' },
      activation: 'eager' as const,
    };
    const refused = (await host.management.applyDeployment(spec))
      .deployments[0];
    expect(refused).toMatchObject({
      observedState: 'failed',
      errorCode: 'APP_CAPACITY_EXCEEDED',
    });
    // No configured limit: the internal sentinel never reaches the message people read.
    expect(refused?.error).not.toContain('maxActiveApps');
    expect(refused?.error).not.toContain(String(Number.MAX_SAFE_INTEGER));
    expect(await revisionNames(fixture.deploymentsDir, 'customer')).toEqual([
      fixture.artifact.checksum,
    ]);

    // A retry on the same Host, still short of memory, reuses the revision instead of extracting it again.
    const again = await host.management.applyDeployment({
      ...spec,
      retryCapacity: true,
    });
    expect(again.deployments[0]).toMatchObject({
      errorCode: 'APP_CAPACITY_EXCEEDED',
    });
    expect(await revisionNames(fixture.deploymentsDir, 'customer')).toEqual([
      fixture.artifact.checksum,
    ]);

    // The Host restarts to recycle memory; the archive is gone, so only the kept revision can satisfy the retry.
    await host.close('rotation');
    await rm(path.join(fixture.artifactDir, fixture.artifact.key));
    const restarted = createAppHost(options);
    hosts.push(restarted);
    const retried = await restarted.management.applyDeployment({
      ...spec,
      retryCapacity: true,
    });
    expect(retried.deployments[0]).toMatchObject({
      observedState: 'running',
      cacheHit: true,
    });
    expect(restarted.registry.definition('customer')?.rootDir).toBe(
      revisionDirectory(fixture.deploymentsDir, fixture.artifact),
    );
  });

  it('removes the expanded revision when the application itself fails to start', async () => {
    const fixture = await createFixture();
    await writeFile(
      path.join(fixture.appRoot, 'dist', 'server', 'embedded.js'),
      'throw new Error("broken release");',
    );
    const broken = await createArtifact(fixture, '1.2.9');
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const result = await host.management.applyDeployment({
      ...deploymentSet(1, broken).deployments[0]!,
      operationId: 'broken-start',
      scope: { id: 'preview', backend: 'in-process' },
      activation: 'eager' as const,
    });
    expect(result.deployments[0]?.observedState).toBe('failed');
    expect(result.deployments[0]?.errorCode).not.toBe('APP_CAPACITY_EXCEEDED');
    expect(await revisionNames(fixture.deploymentsDir, 'customer')).toEqual([]);
  });

  it.each(['cancel', 'timeout', 'exit'] as const)(
    'cleans a stalled extraction on %s and lets the next deployment finish',
    async (outcome) => {
      const fixture = await createFixture();
      const host = createAppHost({
        mode: 'managed',
        appRevisionsDir: fixture.deploymentsDir,
        appVolumesDir: fixture.volumesDir,
        artifact: fsArtifact(fixture.artifactDir),
        evictionIntervalMs: 0,
      });
      hosts.push(host);
      const actual =
        await vi.importActual<typeof import('node:child_process')>(
          'node:child_process',
        );
      let child!: ReturnType<typeof fork>;
      const ready = Promise.withResolvers<void>();
      let intercept = true;
      const spy = vi
        .mocked(fork)
        .mockImplementation((worker, args, options) => {
          if (args?.[0] === 'extract' && intercept) {
            intercept = false;
            child = actual.fork(
              new URL(
                './fixtures/stalled-artifact-worker.mjs',
                import.meta.url,
              ),
              args,
              options,
            );
            child.once('message', () => ready.resolve());
            return child;
          }
          return actual.fork(worker, args, options);
        });
      const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
      const logs: Record<string, unknown>[] = [];
      const first = host.management.applyDeployment(
        { ...spec, operationId: 'stalled' },
        (entry) => {
          logs.push(entry);
          if (outcome === 'timeout' && entry.phase === 'extracting')
            vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        },
      );
      const firstResult = first.catch((error: unknown) => error);
      await ready.promise;
      const second = host.management.applyDeployment({
        ...spec,
        operationId: 'next',
      });
      if (outcome === 'cancel') {
        expect(
          await host.management.cancelDeployment('stalled', 'customer'),
        ).toBe('cancelling');
      } else if (outcome === 'timeout') {
        await vi.advanceTimersByTimeAsync(121_000);
        vi.useRealTimers();
      } else child.kill('SIGKILL');
      await firstResult;
      expect(child.signalCode).toBe('SIGKILL');
      expect(() => process.kill(child.pid!, 0)).toThrow();
      const operation = await host.management.getOperation('stalled');
      expect(operation).toMatchObject({
        state: outcome === 'cancel' ? 'cancelled' : 'failed',
      });
      if (outcome === 'timeout')
        expect(JSON.stringify(operation)).toContain('timed out');
      await second;
      expect(await host.management.getOperation('next')).toMatchObject({
        state: 'succeeded',
      });
      expect(
        await readdir(path.join(fixture.deploymentsDir, 'customer')),
      ).toEqual([
        '.active-revision',
        '.lifecycle.json',
        fixture.artifact.checksum,
      ]);
      expect(logs.some((entry) => entry.phase === 'extracting')).toBe(true);
      spy.mockRestore();
    },
  );

  it('cancels while the Host is recording admission, before it can enter the queue', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
    const deployment = host.management.applyDeployment({
      ...spec,
      operationId: 'admission',
    });
    const rejection = deployment.catch((error: unknown) => error);
    expect(
      await host.management.cancelDeployment('admission', 'customer', {
        queuedOnly: true,
      }),
    ).toBe('cancelled');
    expect(await rejection).toMatchObject({ code: 'DEPLOYMENT_CANCELLED' });
    expect(await host.management.getOperation('admission')).toMatchObject({
      state: 'cancelled',
    });
    expect(host.registry.has('customer')).toBe(false);
  });

  it('reports queue positions and cancels queued work without waiting for the running deployment', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const resolve = host.artifactResolver.resolve.bind(host.artifactResolver);
    let entered!: () => void;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const spy = vi
      .spyOn(host.artifactResolver, 'resolve')
      .mockImplementationOnce(async (reference) => {
        entered();
        await gate;
        return resolve(reference);
      });
    const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
    const first = host.management.applyDeployment({
      ...spec,
      operationId: 'first',
    });
    await started;
    const logs: Record<string, unknown>[] = [];
    const second = host.management.applyDeployment(
      { ...spec, operationId: 'second' },
      (entry) => logs.push(entry),
    );
    const rejected = second.catch((error: unknown) => error);
    await vi.waitFor(async () =>
      expect(
        await host.management.deploymentProgress('second', 'customer'),
      ).toMatchObject({ state: 'queued', queueAhead: 1 }),
    );
    expect(logs.some((entry) => entry.phase === 'resolving')).toBe(false);
    expect(await host.management.cancelDeployment('second', 'other')).toBe(
      'notFound',
    );
    expect(
      await host.management.cancelDeployment('first', 'customer', {
        queuedOnly: true,
      }),
    ).toBe('tooLate');
    expect(await host.management.cancelDeployment('second', 'customer')).toBe(
      'cancelled',
    );
    expect(await rejected).toMatchObject({ code: 'DEPLOYMENT_CANCELLED' });
    expect(await host.management.getOperation('second')).toMatchObject({
      state: 'cancelled',
    });
    release();
    await first;
    spy.mockRestore();
    expect(await host.management.getOperation('first')).toMatchObject({
      state: 'succeeded',
    });
  });

  it.each(['resolving', 'verifying', 'extracting', 'preparing'])(
    'cancels at the %s step boundary and removes candidate files',
    async (phase) => {
      const fixture = await createFixture();
      const host = createAppHost({
        mode: 'managed',
        appRevisionsDir: fixture.deploymentsDir,
        appVolumesDir: fixture.volumesDir,
        artifact: fsArtifact(fixture.artifactDir),
        evictionIntervalMs: 0,
      });
      hosts.push(host);
      const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
      let requested = false;
      const deployment = host.management.applyDeployment(
        { ...spec, operationId: 'cancel-at-step' },
        (entry) => {
          if (entry.phase === phase && !requested) {
            requested = true;
            void host.management.cancelDeployment('cancel-at-step', 'customer');
          }
        },
      );
      await expect(deployment).rejects.toMatchObject({
        code: 'DEPLOYMENT_CANCELLED',
      });
      expect(requested).toBe(true);
      expect(
        await host.management.getOperation('cancel-at-step'),
      ).toMatchObject({ state: 'cancelled' });
      const entries = await readdir(
        path.join(fixture.deploymentsDir, 'customer'),
      );
      expect(
        entries.filter(
          (name) =>
            name.endsWith('.staging') ||
            name.endsWith('.tar.gz') ||
            /^[a-f0-9]{64}$/.test(name),
        ),
      ).toEqual([]);
      expect(host.registry.has('customer')).toBe(false);
    },
  );

  it('keeps the previous runtime, configuration and selected revision after cancellation', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const first = deploymentSet(1, fixture.artifact, {
      activation: 'eager',
      operationId: 'previous',
      config: {
        provider: 'file',
        revision: 'previous',
        content: 'title: previous',
      },
    }).deployments[0]!;
    await host.management.applyDeployment(first);
    const before = host.registry.definition('customer');
    const next = await createArtifact(fixture, '2.0.0');
    await expect(
      host.management.applyDeployment(
        {
          ...first,
          operationId: 'candidate',
          artifact: next,
          config: {
            provider: 'file',
            revision: 'candidate',
            content: 'title: candidate',
          },
        },
        (entry) => {
          if (entry.phase === 'preparing')
            void host.management.cancelDeployment('candidate', 'customer');
        },
      ),
    ).rejects.toMatchObject({ code: 'DEPLOYMENT_CANCELLED' });
    expect(host.registry.definition('customer')).toEqual(before);
    expect(await readFile(before!.configPath!, 'utf8')).toBe('title: previous');
    expect(
      await readFile(
        path.join(fixture.deploymentsDir, 'customer', '.active-revision'),
        'utf8',
      ),
    ).toContain(fixture.artifact.checksum);
    await expect(
      readFile(
        path.join(
          fixture.deploymentsDir,
          'customer',
          next.checksum,
          'package.json',
        ),
      ),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('closes cancellation before switching and preserves the actual successful outcome', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const spec = deploymentSet(1, fixture.artifact).deployments[0]!;
    let cancellation: Promise<string> | undefined;
    await host.management.applyDeployment(
      { ...spec, operationId: 'switching' },
      (entry) => {
        if (entry.phase === 'switching')
          cancellation = host.management.cancelDeployment(
            'switching',
            'customer',
          );
      },
    );
    expect(await cancellation).toBe('tooLate');
    expect(await host.management.getOperation('switching')).toMatchObject({
      state: 'succeeded',
    });
  });

  it.each(['deploy', 'restore'] as const)(
    'waits for revision pruning before %s reads a revision',
    async (operation) => {
      const fixture = await createFixture();
      const host = createAppHost({
        mode: 'managed',
        appRevisionsDir: fixture.deploymentsDir,
        appVolumesDir: fixture.volumesDir,
        artifact: fsArtifact(fixture.artifactDir),
        evictionIntervalMs: 0,
      });
      hosts.push(host);
      let releasePruning!: () => void;
      const gate = new Promise<void>((resolve) => {
        releasePruning = resolve;
      });
      const original = (
        await vi.importActual<typeof import('node:fs/promises')>(
          'node:fs/promises',
        )
      ).readdir;
      let pruningStarted = false;
      const spy = vi
        .spyOn(fsPromises, 'readdir')
        .mockImplementation(async (...args: Parameters<typeof original>) => {
          if (
            String(args[0]) === path.join(fixture.deploymentsDir, 'customer')
          ) {
            pruningStarted = true;
            await gate;
          }
          return original(...args);
        });
      try {
        const set = deploymentSet(1, fixture.artifact, { activation: 'lazy' });
        await host.management.applyDeploymentSet(set);
        await vi.waitFor(() => expect(pruningStarted).toBe(true));
        const discover = vi.spyOn(DeploymentCatalog.prototype, 'discoverAt');
        try {
          const next =
            operation === 'deploy'
              ? host.management.applyDeployment(set.deployments[0]!)
              : host.management.restoreDeploymentSet({ ...set, revision: 2 });
          await new Promise((resolve) => setTimeout(resolve, 20));
          expect(discover).not.toHaveBeenCalled();
          releasePruning();
          await next;
          expect(discover).toHaveBeenCalled();
        } finally {
          discover.mockRestore();
        }
      } finally {
        releasePruning();
        spy.mockRestore();
      }
    },
  );

  it('captures deployment stages and initialization errors before restoring the running app', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const entries: Array<Record<string, unknown>> = [];
    const first = deploymentSet(1, fixture.artifact, { activation: 'eager' })
      .deployments[0]!;
    await host.management.applyDeployment(
      { ...first, operationId: 'first-operation' },
      (entry) => entries.push(entry),
    );
    expect(entries.some((entry) => entry.phase === 'extracting')).toBe(true);
    expect(
      entries.every((entry) => entry.deploymentId === 'first-operation'),
    ).toBe(true);
    await writeFile(
      path.join(fixture.appRoot, 'dist', 'server', 'embedded.js'),
      'export function createServer() { throw new Error("session.secret is still set to the default value"); }',
    );
    const artifact = await createArtifact(fixture, '1.2.4');
    entries.length = 0;
    const result = await host.management.applyDeployment(
      { ...first, artifact, operationId: 'failed-operation' },
      (entry) => entries.push(entry),
    );
    expect(result.deployments[0]?.observedState).toBe('failed');
    expect(JSON.stringify(entries)).toContain('session.secret');
    expect(
      entries.some(
        (entry) => entry.err && JSON.stringify(entry.err).includes('stack'),
      ),
    ).toBe(true);
    expect(host.registry.isActive('customer')).toBe(true);
    const directory = path.join(
      fixture.volumesDir,
      'customer',
      'storage',
      'logs',
    );
    const files = await readdir(directory);
    const content = (
      await Promise.all(
        files.map((file) => readFile(path.join(directory, file), 'utf8')),
      )
    ).join('');
    expect(content).toContain('Application initialization failed');
    expect(content).toContain('failed-operation');
  });

  it('refuses configuration publishing to an App that does not run or whose file it does not manage', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    await expect(
      host.management.publishAppConfig('customer', 'feature: true'),
    ).resolves.toEqual({ ok: false, reason: 'APP_NOT_RUNNING' });
    const set = deploymentSet(1, fixture.artifact, { activation: 'eager' });
    set.deployments[0]!.config = undefined;
    await host.management.applyDeploymentSet(set);
    await expect(
      host.management.publishAppConfig('customer', 'feature: true'),
    ).resolves.toEqual({ ok: false, reason: 'CONFIG_NOT_HOST_MANAGED' });
  });

  it('owns runtime config files and cleans up replaced configurations', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const first = deploymentSet(1, fixture.artifact, { activation: 'lazy' });
    first.deployments[0]!.config = {
      provider: 'file',
      revision: 'first',
      content: 'feature: old\n',
    };
    await host.management.applyDeploymentSet(first);
    const oldPath = host.registry.definition('customer')!.configPath!;
    expect(await readFile(oldPath, 'utf8')).toBe('feature: old\n');
    const second = {
      ...first.deployments[0]!,
      config: {
        provider: 'file' as const,
        revision: 'second',
        content: 'feature: new\n',
      },
    };
    await host.management.applyDeployment(second);
    const nextPath = host.registry.definition('customer')!.configPath!;
    expect(nextPath).not.toBe(oldPath);
    await expect(readFile(oldPath)).rejects.toMatchObject({ code: 'ENOENT' });
    // Only a running App can check and reload what is published.
    await expect(
      host.management.publishAppConfig('customer', 'feature: published\n'),
    ).resolves.toEqual({ ok: false, reason: 'APP_NOT_RUNNING' });
    expect(await readFile(nextPath, 'utf8')).toBe('feature: new\n');
    expect(host.registry.isActive('customer')).toBe(false);
  });

  it('publishes configuration before starting a registered stopped deployment', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const deployment = deploymentSet(1, fixture.artifact, {
      activation: 'lazy',
      config: {
        provider: 'file',
        revision: 'start',
        content: 'auth:\n  secret: test-auth-secret-at-least-32-characters\n',
      },
    }).deployments[0]!;

    await host.management.applyDeployment(deployment);
    const originalConfigPath =
      host.registry.definition('customer')!.configPath!;
    await rm(originalConfigPath);
    expect(host.registry.isActive('customer')).toBe(false);

    const started = await host.management.startDeployment(deployment);
    expect(started.deployments[0]).toMatchObject({
      appId: 'customer',
      observedState: 'running',
    });
    const startedConfigPath = host.registry.definition('customer')!.configPath!;
    expect(await readFile(startedConfigPath, 'utf8')).toBe(
      deployment.config!.content,
    );
  });

  it('deploys, restores and removes a flat managed revision without changing the volume layout', async () => {
    const fixture = await createFixture();
    const options = {
      mode: 'managed' as const,
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    };
    const host = createAppHost(options);
    hosts.push(host);
    const set = deploymentSet(1, fixture.artifact, { activation: 'eager' });
    await host.management.applyDeploymentSet(set);
    const revision = path.join(
      fixture.deploymentsDir,
      fixture.artifact.appId,
      fixture.artifact.checksum,
    );
    expect(await readdir(revision)).toContain('dist');
    await host.close();
    hosts.pop();
    await rm(path.join(fixture.artifactDir, fixture.artifact.key));
    const restored = createAppHost(options);
    hosts.push(restored);
    expect(
      (await restored.management.restoreDeploymentSet(set)).status
        .deployments[0]?.observedState,
    ).toBe('running');
    await restored.management.removeDeployment(fixture.artifact.appId);
    await expect(readdir(revision)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('purges an in-process App and its revisions while preserving its backups on every attempt', async () => {
    const fixture = await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const appId = fixture.artifact.appId;
    const deployment = deploymentSet(1, fixture.artifact, {
      activation: 'eager',
    }).deployments[0]!;
    expect(
      (await host.management.applyDeployment(deployment)).deployments,
    ).toMatchObject([{ appId, observedState: 'running' }]);

    const volume = path.join(fixture.volumesDir, appId);
    const backups = path.join(volume, 'backups');
    await mkdir(backups);
    await writeFile(path.join(backups, 'backup.tar.gz'), 'archive');
    await writeFile(path.join(backups, 'backup.json'), '{"complete":true}');
    expect(await readdir(volume)).toContain('storage');

    for (let attempt = 0; attempt < 2; attempt++) {
      const status =
        await host.management.removeDeploymentKeepingBackups!(appId);
      expect(status.deployments).toEqual([]);
      expect(host.registry.definition(appId)).toBeUndefined();
      await expect(
        readdir(path.join(fixture.deploymentsDir, appId)),
      ).rejects.toMatchObject({ code: 'ENOENT' });
      expect(await readdir(volume)).toEqual(['backups']);
      expect(await readFile(path.join(backups, 'backup.tar.gz'), 'utf8')).toBe(
        'archive',
      );
      expect(await readFile(path.join(backups, 'backup.json'), 'utf8')).toBe(
        '{"complete":true}',
      );
    }
  });

  it('restores local revisions without reading artifacts and fails when the revision is missing', async () => {
    const fixture = await createFixture();
    const options = {
      mode: 'managed' as const,
      appRevisionsDir: fixture.deploymentsDir,
      appVolumesDir: fixture.volumesDir,
      artifact: fsArtifact(fixture.artifactDir),
      evictionIntervalMs: 0,
    };
    const initial = createAppHost(options);
    const set = deploymentSet(1, fixture.artifact, { activation: 'eager' });
    await initial.management.applyDeploymentSet(set);
    await initial.close();
    await rm(path.join(fixture.artifactDir, fixture.artifact.key));
    const restored = createAppHost(options);
    hosts.push(restored);
    const discover = vi.spyOn(DeploymentCatalog.prototype, 'discoverAt');
    try {
      expect(
        (await restored.management.restoreDeploymentSet(set)).status
          .deployments[0]?.observedState,
      ).toBe('running');
      expect(discover).toHaveBeenCalledWith(
        fixture.artifact.appId,
        revisionDirectory(fixture.deploymentsDir, fixture.artifact),
        { fingerprint: fixture.artifact.checksum.toLowerCase() },
      );
    } finally {
      discover.mockRestore();
    }
    await restored.close();
    hosts.pop();
    await rm(revisionDirectory(fixture.deploymentsDir, fixture.artifact), {
      recursive: true,
    });
    const missing = createAppHost(options);
    hosts.push(missing);
    const result = await missing.management.restoreDeploymentSet(set);
    expect(result.status.deployments[0]).toMatchObject({
      observedState: 'failed',
      error: expect.stringContaining('Deploy the release again'),
    });
  });

  it('reports pending while startup is in progress and other Apps are queued', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const gate = Promise.withResolvers<void>();
    const entered = Promise.withResolvers<void>();
    const replace = host.registry.replaceDefinition.bind(host.registry);
    vi.spyOn(host.registry, 'replaceDefinition').mockImplementationOnce(
      async (...args) => {
        entered.resolve();
        await gate.promise;
        return replace(...args);
      },
    );
    const set = deploymentSet(1, artifact, { activation: 'eager' });
    set.deployments.push({
      ...set.deployments[0]!,
      id: 'second',
      appId: 'second',
      artifact: { ...artifact, appId: 'second' },
      basePath: '/second',
    });
    const pending = host.management.applyDeploymentSet(set);
    try {
      await Promise.race([entered.promise, pending]);
      const status = await host.management.getStatus();
      expect(status.deployments.map((item) => item.observedState)).toEqual([
        'pending',
        'pending',
      ]);
    } finally {
      gate.resolve();
      await pending;
    }
    expect(
      (await host.management.getStatus()).deployments.every(
        (item) => item.observedState === 'running',
      ),
    ).toBe(true);
  });

  it('resolves a local artifact and reconciles eager, idempotent, and stopped states', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);

    const firstDeploymentSet = deploymentSet(1, artifact, {
      activation: 'eager',
      config: { provider: 'file' },
    });
    const first = await host.management.applyDeploymentSet(firstDeploymentSet);
    expect(first.accepted).toBe(true);
    expect(first.status.deployments[0]).toMatchObject({
      appId: 'customer',
      observedState: 'running',
      revision: 1,
    });
    expect(host.registry.isActive('customer')).toBe(true);
    expect(host.registry.definition('customer')?.rootDir).toBe(
      revisionDirectory(deploymentsDir, artifact),
    );
    expect(host.registry.definition('customer')?.dataDir).toBe(
      path.join(volumesDir, 'customer', 'storage'),
    );
    const configPath = host.registry.definition('customer')?.configPath;
    expect(configPath).toBe(path.join(volumesDir, 'customer', 'config'));

    const repeated =
      await host.management.applyDeploymentSet(firstDeploymentSet);
    expect(repeated.accepted).toBe(false);
    expect(host.registry.snapshot('customer')?.version).toBe(1);

    const sharedConfigPath = path.join(volumesDir, 'shared', 'customer');
    const replaced = await host.management.applyDeploymentSet(
      deploymentSet(2, artifact, {
        activation: 'lazy',
        config: { provider: 'file', path: sharedConfigPath },
      }),
    );
    expect(replaced.status.deployments[0]).toMatchObject({
      observedState: 'running',
    });
    expect(host.registry.definition('customer')?.configPath).toBe(
      sharedConfigPath,
    );
    expect(host.registry.snapshot('customer')?.version).toBe(2);

    const stopped = await host.management.applyDeploymentSet(
      deploymentSet(3, artifact, { desiredState: 'stopped' }),
    );
    expect(stopped.status.deployments[0]?.observedState).toBe('stopped');
    expect(host.registry.has('customer')).toBe(false);
    await expect(host.registry.ensureActive('customer')).rejects.toThrow();
    expect(host.registry.isActive('customer')).toBe(false);

    const started = await host.management.startDeployment({
      ...firstDeploymentSet.deployments[0]!,
      desiredState: 'running',
    });
    expect(started.deployments[0]?.observedState).toBe('running');
    expect(host.registry.isActive('customer')).toBe(true);
    await host.management.stopDeployment('customer');
    expect(host.registry.has('customer')).toBe(false);
    await expect(host.registry.ensureActive('customer')).rejects.toThrow();
  });

  it('applies and removes one managed deployment without a complete set', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const deployment = deploymentSet(1, artifact, {
      activation: 'eager',
    }).deployments[0]!;

    const deployed = await host.management.applyDeployment(deployment);
    expect(deployed.deployments[0]).toMatchObject({
      appId: 'customer',
      observedState: 'running',
    });

    const removed = await host.management.removeDeployment('customer');
    expect(removed.deployments).toEqual([]);
    expect(host.registry.has('customer')).toBe(false);
  });

  it('reuses an installed artifact with the same release identity', async () => {
    const fixture = await createFixture();
    const { deploymentsDir, volumesDir, artifact, artifactDir } = fixture;
    const replacement = await createArtifact(fixture, '1.2.4');
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const deployment = deploymentSet(1, artifact).deployments[0]!;

    await host.management.applyDeployment(deployment);
    await host.management.applyDeployment(
      deploymentSet(1, replacement).deployments[0]!,
    );
    await rm(path.join(artifactDir, artifact.key));

    const repeated = await host.management.applyDeployment(deployment);
    expect(repeated.deployments[0]).toMatchObject({
      appId: 'customer',
      observedState: 'stopped',
      cacheHit: true,
    });
    expect(host.registry.definition('customer')?.rootDir).toBe(
      revisionDirectory(deploymentsDir, artifact),
    );
  });

  it('keeps immutable revisions and retains the three most recently used builds', async () => {
    const fixture = await createFixture();
    const { deploymentsDir, volumesDir, artifactDir } = fixture;
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const artifacts = [fixture.artifact];
    for (const version of ['1.2.4', '1.2.5', '1.2.6']) {
      artifacts.push(await createArtifact(fixture, version));
    }

    for (const artifact of artifacts) {
      await host.management.applyDeployment(
        deploymentSet(1, artifact).deployments[0]!,
      );
      expect(host.registry.definition('customer')?.rootDir).toBe(
        revisionDirectory(deploymentsDir, artifact),
      );
    }

    await vi.waitFor(
      async () => {
        expect(
          await revisionNames(deploymentsDir, fixture.artifact.appId),
        ).toHaveLength(3);
      },
      { timeout: 2_000 },
    );
    const retained = await revisionNames(
      deploymentsDir,
      fixture.artifact.appId,
    );
    expect(retained).not.toContain(fixture.artifact.checksum);
    expect(retained).toContain(artifacts.at(-1)?.checksum);

    const rollback = await host.management.applyDeployment(
      deploymentSet(1, fixture.artifact).deployments[0]!,
    );
    expect(rollback.deployments[0]?.observedState).toBe('stopped');
    expect(rollback.deployments[0]?.cacheHit).toBe(false);
    expect(host.registry.definition('customer')?.rootDir).toBe(
      revisionDirectory(deploymentsDir, fixture.artifact),
    );
  });

  it('rejects identity collisions in targeted deployment operations', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const deployment = deploymentSet(1, artifact).deployments[0]!;
    await host.management.applyDeployment(deployment);

    await expect(
      host.management.applyDeployment({
        ...deployment,
        appId: 'another-app',
        artifact: { ...deployment.artifact, appId: 'another-app' },
      }),
    ).rejects.toThrow('cannot change app ID');
    await expect(
      host.management.applyDeployment({
        ...deployment,
        id: 'another-deployment',
      }),
    ).rejects.toThrow('already managed by deployment');

    expect((await host.management.getStatus()).desiredRevision).toBe(1);
  });

  it('keeps the previous runtime when a new artifact cannot be resolved', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);

    await host.management.applyDeploymentSet(
      deploymentSet(1, artifact, { activation: 'eager' }),
    );
    const activeVersion = host.registry.snapshot('customer')?.version;
    const failed = await host.management.applyDeploymentSet(
      deploymentSet(2, artifact, {
        activation: 'eager',
        artifact: { ...artifact, version: '9.9.9' },
      }),
    );

    expect(failed.status.deployments[0]).toMatchObject({
      observedState: 'failed',
      revision: 2,
    });
    expect(failed.status.deployments[0]?.error).toContain('version mismatch');
    expect(host.registry.snapshot('customer')?.version).toBe(activeVersion);
  });

  it('removes deployments omitted from a newer complete deployment set', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    await host.management.applyDeploymentSet(
      deploymentSet(1, artifact, { activation: 'eager' }),
    );

    const result = await host.management.applyDeploymentSet({
      revision: 2,
      deployments: [],
    });
    expect(result.status.deployments).toEqual([]);
    expect(host.registry.has('customer')).toBe(false);
  });

  it('registers lazy deployments without starting them', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const result = await host.management.applyDeploymentSet(
      deploymentSet(1, artifact),
    );
    expect(result.status.deployments[0]?.observedState).toBe('stopped');
    expect(host.registry.has('customer')).toBe(true);
    expect(host.registry.isActive('customer')).toBe(false);
    expect(host.registry.definition('customer')?.configPath).toBeUndefined();
    await expect(host.management.restartApp('customer')).rejects.toThrow(
      'App "customer" is not running',
    );
  });

  it('restarts only a running deployment', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);

    await host.management.applyDeploymentSet(
      deploymentSet(1, artifact, { activation: 'eager' }),
    );
    const before = host.registry.snapshot('customer');
    const status = await host.management.restartApp('customer');
    const after = host.registry.snapshot('customer');

    expect(before).toBeDefined();
    expect(after).toBeDefined();
    expect(after?.version).toBeGreaterThan(before?.version ?? 0);
    expect(status.deployments[0]).toMatchObject({
      appId: 'customer',
      observedState: 'running',
    });
  });

  it.each(['/workspace', '/workspace/customer'])(
    'routes a managed deployment at %s',
    async (basePath) => {
      const { deploymentsDir, volumesDir, artifact, artifactDir } =
        await createFixture();
      const host = createAppHost({
        mode: 'managed',
        host: '127.0.0.1',
        port: 0,
        appRevisionsDir: deploymentsDir,
        appVolumesDir: volumesDir,
        artifact: fsArtifact(artifactDir),
        evictionIntervalMs: 0,
      });
      hosts.push(host);
      await host.start();
      await host.management.applyDeploymentSet(
        deploymentSet(1, artifact, {
          activation: 'eager',
          basePath,
        }),
      );

      const address = host.server.address();
      if (!address || typeof address !== 'object') {
        throw new Error('App host did not expose a TCP address');
      }
      const response = await fetch(
        `http://127.0.0.1:${address.port}${basePath}/api/health`,
      );
      expect(response.status).toBe(200);
      await expect(response.text()).resolves.toBe('ok');

      await host.management.stopDeployment('customer');
      const stopped = await fetch(
        `http://127.0.0.1:${address.port}${basePath}/`,
      );
      expect(stopped.status).toBe(404);
      expect(await stopped.json()).toEqual({ error: 'Not found' });
    },
  );

  it('rejects changed payloads that reuse a revision', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    await host.management.applyDeploymentSet(deploymentSet(1, artifact));
    await expect(
      host.management.applyDeploymentSet(
        deploymentSet(1, artifact, { activation: 'eager' }),
      ),
    ).rejects.toThrow('revision 1 cannot be changed');
  });

  it('rejects capabilities that are declared but not implemented', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);

    await expect(
      host.management.applyDeploymentSet(
        deploymentSet(1, artifact, {
          restartPolicy: 'always',
        } as Partial<HostDeploymentSet['deployments'][number]>),
      ),
    ).rejects.toThrow('Restart policy is not supported');
    await expect(
      host.management.applyDeploymentSet(
        deploymentSet(1, artifact, {
          backend: 'worker',
        } as unknown as Partial<HostDeploymentSet['deployments'][number]>),
      ),
    ).rejects.toThrow('backend "worker" is not supported');
    await expect(
      host.management.applyDeploymentSet(
        deploymentSet(1, artifact, {
          config: { provider: 'file', path: 'relative/config' },
        }),
      ),
    ).rejects.toThrow('Invalid file config');
    expect((await host.management.getStatus()).desiredRevision).toBe(0);
  });

  it('does not expose managed definitions on the application HTTP server', async () => {
    const { deploymentsDir, volumesDir, artifact, artifactDir } =
      await createFixture();
    const host = createAppHost({
      mode: 'managed',
      host: '127.0.0.1',
      port: 0,
      appRevisionsDir: deploymentsDir,
      appVolumesDir: volumesDir,
      artifact: fsArtifact(artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    await host.start();

    const address = host.server.address();
    if (!address || typeof address !== 'object') {
      throw new Error('App host did not expose a TCP address');
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const appsResponse = await fetch(`${baseUrl}/__apps`);
    expect(appsResponse.status).toBe(404);
    const healthResponse = await fetch(`${baseUrl}/__health`);
    expect(healthResponse.status).toBe(503);
    expect(await healthResponse.json()).toEqual({ status: 'not-ready' });

    await host.management.applyDeploymentSet(deploymentSet(1, artifact));
    const readyResponse = await fetch(`${baseUrl}/__ready`);
    expect(readyResponse.status).toBe(200);
    expect(await readyResponse.json()).toEqual({ status: 'ready' });
  });
});

it('deploys a release artifact into immutable revisions in standalone mode', async () => {
  const { deploymentsDir, volumesDir, artifact, artifactDir } =
    await createFixture();
  const host = createAppHost({
    mode: 'standalone',
    host: '127.0.0.1',
    port: 0,
    appRevisionsDir: deploymentsDir,
    appVolumesDir: volumesDir,
    artifact: fsArtifact(artifactDir),
    evictionIntervalMs: 0,
  });
  hosts.push(host);
  await host.start();

  const address = host.server.address();
  if (!address || typeof address !== 'object') {
    throw new Error('App host did not expose a TCP address');
  }
  const response = await fetch(
    `http://127.0.0.1:${address.port}/__apps/customer/deploy`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ artifact }),
    },
  );

  expect(response.status).toBe(200);
  expect(host.registry.isActive('customer')).toBe(true);
  expect(host.registry.definition('customer')?.rootDir).toBe(
    revisionDirectory(deploymentsDir, artifact),
  );
  const catalog = new DeploymentCatalog({ deploymentsDir, volumesDir });
  expect((await catalog.discover())[0]?.rootDir).toBe(
    revisionDirectory(deploymentsDir, artifact),
  );
});

function deploymentSet(
  revision: number,
  artifact: ArtifactReference,
  overrides: Partial<HostDeploymentSet['deployments'][number]> = {},
): HostDeploymentSet {
  return {
    revision,
    deployments: [
      {
        id: 'customer',
        appId: 'customer',
        artifact,
        desiredState: 'running',
        backend: 'in-process',
        activation: 'lazy',
        ...overrides,
      },
    ],
  };
}

async function createFixture(): Promise<{
  deploymentsDir: string;
  volumesDir: string;
  artifactDir: string;
  appRoot: string;
  artifact: ArtifactReference;
}> {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), 'nocobase-managed-'));
  tempDirs.push(rootDir);
  const deploymentsDir = path.join(rootDir, 'apps');
  const volumesDir = path.join(rootDir, 'app-volumes');
  const artifactDir = path.join(rootDir, 'artifacts');
  const sourceDir = path.join(rootDir, 'source');
  const appRoot = path.join(sourceDir, 'customer');
  await mkdir(path.join(appRoot, 'dist', 'server'), { recursive: true });
  await writeFile(
    path.join(appRoot, 'package.json'),
    JSON.stringify({
      name: '@example/customer',
      version: '1.2.3',
      type: 'module',
    }),
  );
  await writeFile(
    path.join(appRoot, 'dist', 'server', 'embedded.js'),
    'export function createServer() { return { fetch() { return new Response("ok"); } }; }',
  );
  await writeFile(path.join(appRoot, 'config.yaml'), 'enabled: true\n');
  await mkdir(path.join(appRoot, 'storage'), { recursive: true });
  await writeFile(path.join(appRoot, 'storage', 'seed.txt'), 'seed\n');
  await mkdir(path.join(artifactDir, 'releases', 'customer'), {
    recursive: true,
  });
  const fixture = {
    deploymentsDir,
    volumesDir,
    artifactDir,
    appRoot,
    artifact: {} as ArtifactReference,
  };
  fixture.artifact = await createArtifact(fixture, '1.2.3');
  return fixture;
}

async function createArtifact(
  fixture: { artifactDir: string; appRoot: string },
  version: string,
): Promise<ArtifactReference> {
  await writeFile(
    path.join(fixture.appRoot, 'package.json'),
    JSON.stringify({
      name: '@example/customer',
      version,
      type: 'module',
    }),
  );
  const key = `releases/customer/${version}.tar.gz`;
  const archivePath = path.join(fixture.artifactDir, key);
  await createTar({ cwd: fixture.appRoot, file: archivePath, gzip: true }, [
    '.',
  ]);
  const checksum = createHash('sha256')
    .update(await readFile(archivePath))
    .digest('hex');
  return { key, appId: 'customer', version, checksum };
}

function revisionDirectory(
  deploymentsDir: string,
  artifact: ArtifactReference,
): string {
  return path.join(
    deploymentsDir,
    artifact.appId,
    artifact.checksum.toLowerCase(),
  );
}

async function revisionNames(
  deploymentsDir: string,
  appId: string,
): Promise<string[]> {
  return (
    await readdir(path.join(deploymentsDir, appId), {
      withFileTypes: true,
    })
  )
    .filter((entry) => entry.isDirectory() && /^[a-f0-9]{64}$/.test(entry.name))
    .map((entry) => entry.name);
}

function fsArtifact(location: string) {
  return { driver: 'fs' as const, location, visibility: 'private' as const };
}

/**
 * A stand-in App whose configuration file holds `path: value` lines: `logging.level` takes effect at once, every other
 * path waits for a restart, an unknown level is invalid, and `reload: fail` (or the file `$FAIL_RELOAD`) makes a
 * reload fail. It answers its effective level and runtime ID, and `/restart` asks its Host to restart it.
 */
const CONFIG_APP = `
import { existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const levels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
const parse = (file) => Object.fromEntries(readFileSync(file, 'utf8').split('\\n')
  .filter((line) => line.includes(': ')).map((line) => line.split(': ').map((part) => part.trim())));
// CONFIG_RUNTIME picks an older App: \`pr2b\` previews without classifying changes, \`none\` cannot preview.
const runtime = (scope) => scope.env?.CONFIG_RUNTIME;
const flag = (scope, name) => Boolean(scope.env?.[name] && existsSync(scope.env[name]));
export function createServer(scope) {
  if (flag(scope, 'FAIL_START')) throw new Error('start failed');
  const runtimeId = randomUUID();
  let current = parse(scope.configPath);
  let pending = [];
  const diff = (next) => {
    const changed = [...new Set([...Object.keys(current), ...Object.keys(next)])]
      .filter((key) => current[key] !== next[key]).sort();
    return {
      applied: changed.filter((key) => key === 'logging.level'),
      // mail.from comes from the environment, so its file value changes nothing.
      pendingRestart: changed.filter((key) => !['logging.level', 'reload', 'mail.from'].includes(key)),
    };
  };
  // Like the App's own validators, the message quotes the value it refuses.
  const issues = (next) => next['logging.level'] && !levels.includes(next['logging.level'])
    ? [{ path: 'logging.level', message: '"' + next['logging.level'] + '" is not one of ' + levels.join(', '), level: 'error' }]
    : [];
  const config = {
    async preview(file) {
      const next = parse(file);
      if (runtime(scope) === 'pr2b') return { desired: next, issues: issues(next) };
      return {
        desired: {}, pendingRestartAll: [], ...diff(next), issues: issues(next),
        shadowed: next['mail.from'] ? [{ path: 'mail.from', by: 'env', variable: 'MAIL_FROM', value: next['mail.from'] }] : [],
      };
    },
    async reload() {
      const next = parse(scope.configPath);
      if (issues(next).length > 0)
        throw Object.assign(new Error('invalid'), { issues: issues(next) });
      // An App may report errors without a level.
      if (next.reload === 'errors' || flag(scope, 'RELOAD_ERRORS'))
        return { changedNamespaces: [], errors: [{ path: 'logging', message: 'listener failed' }] };
      const failing = flag(scope, 'FAIL_RELOAD');
      if (next.reload === 'fail' || failing)
        throw Object.assign(new Error('listener failed'), {
          issues: [{ path: 'logging', message: 'listener failed', level: 'error' }],
        });
      const { applied, pendingRestart } = diff(next);
      current = next;
      pending = [...new Set([...pending, ...pendingRestart])];
      return { changedNamespaces: [...new Set(applied.map((key) => key.split('.')[0]))] };
    },
    status: () => ({
      revision: '8', store: { name: 'database', shared: true }, pendingRestart: pending, pendingRestartAll: [],
      errors: current['database.default'] ? [{ path: 'database.default', level: 'error',
        message: 'names the connection "' + current['database.default'] + '", but no connection is configured.' }] : [],
      warnings: [{ level: 'warning', code: 'CONFIG_STORE_ORPHAN', path: 'old.path', message: 'ignored' }],
    }),
    layers: () => ({ defaults: {}, overrides: {}, deployment: [{ name: 'config', kind: 'file', values: {
      logging: { level: '[redacted]' }, mail: { from: '[redacted]', transport: '[redacted]' } } }] }),
    provenance: (key) => key === 'mail.from' ? { source: 'env', variable: 'MAIL_FROM' }
      : key === 'logging.level' ? { source: 'store' } : { source: 'deployment', sourceName: 'config' },
    get: (key) => current[key], raw: () => ({}), mergeDefaults() {}, subscribe: () => () => {},
  };
  if (runtime(scope) === 'none') delete config.preview;
  return {
    config,
    async fetch(request) {
      if (new URL(request.url).pathname.endsWith('/restart'))
        return Response.json(scope.restartOrchestrator
          ? await scope.restartOrchestrator.restart({ scope: 'auto', paths: pending })
          : { unavailable: true });
      return Response.json({ level: current['logging.level'], runtimeId });
    },
  };
}
`;

const BASE_CONFIG = 'logging.level: info\nmail.transport: smtp\n';

describe('configuration publishing', () => {
  async function configHost(
    fixture?: Awaited<ReturnType<typeof createFixture>>,
    env: Record<string, string> = {},
  ) {
    const base = fixture ?? (await createFixture());
    if (!fixture) {
      await writeFile(
        path.join(base.appRoot, 'dist', 'server', 'embedded.js'),
        CONFIG_APP,
      );
      base.artifact = await createArtifact(base, '2.0.0');
    }
    const host = createAppHost({
      mode: 'managed',
      appRevisionsDir: base.deploymentsDir,
      appVolumesDir: base.volumesDir,
      artifact: fsArtifact(base.artifactDir),
      evictionIntervalMs: 0,
    });
    hosts.push(host);
    const set = deploymentSet(1, base.artifact, {
      activation: 'eager',
      config: { provider: 'file', revision: '15', content: BASE_CONFIG },
      env: {
        FAIL_RELOAD: path.join(base.volumesDir, 'fail-reload'),
        FAIL_START: path.join(base.volumesDir, 'fail-start'),
        RELOAD_ERRORS: path.join(base.volumesDir, 'reload-errors'),
        ...env,
      },
    });
    const file = path.join(
      base.volumesDir,
      'customer',
      'configs',
      'config.15.yml',
    );
    const record = path.join(
      base.deploymentsDir,
      'customer',
      'config-published.json',
    );
    const app = async () =>
      (await (
        await host.registry.dispatch(
          'customer',
          new Request('http://localhost/customer/'),
        )
      ).json()) as { level: string; runtimeId: string };
    return { fixture: base, host, set, file, record, app };
  }

  it('checks configuration before writing it and applies a live change without a restart', async () => {
    const { host, set, file, record, app, fixture } = await configHost();
    await host.management.applyDeploymentSet(set);
    const before = await app();
    const preflight = path.join(fixture.volumesDir, 'customer', 'preflight');

    // An invalid level is refused: the file, the running App and the preflight directory stay as they were. The
    // App's message quotes the value, so only a fixed one is answered.
    const invalid = await host.management.publishAppConfig(
      'customer',
      'logging.level: verbose\nmail.transport: smtp\n',
      { revision: '16', mode: 'live-only' },
    );
    expect(invalid).toEqual({
      ok: false,
      reason: 'CONFIG_INVALID',
      issues: [
        {
          path: 'logging.level',
          message: 'The value is not valid',
          level: 'error',
        },
      ],
    });
    expect(JSON.stringify(invalid)).not.toContain('verbose');
    expect(await readFile(file, 'utf8')).toBe(BASE_CONFIG);
    expect(await readdir(preflight)).toEqual([]);

    // A change that needs a restart is refused in live-only mode.
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: ses\n',
        { revision: '16', mode: 'live-only' },
      ),
    ).toEqual({
      ok: false,
      reason: 'CONFIG_REQUIRES_RESTART',
      paths: ['mail.transport'],
    });
    expect(await readFile(file, 'utf8')).toBe(BASE_CONFIG);

    const published =
      'logging.level: debug\nmail.transport: smtp\nmail.from: sender@example.com\n';
    const answer = await host.management.publishAppConfig(
      'customer',
      published,
      { revision: '16', mode: 'live-only' },
    );
    // The App's shadowed entry also carries the value, which the Host drops.
    expect(JSON.stringify(answer)).not.toContain('sender@example.com');
    expect(answer).toEqual({
      ok: true,
      revision: '16',
      applied: ['logging.level'],
      pendingRestart: [],
      pendingRestartAll: [],
      shadowed: [{ path: 'mail.from', by: 'env', variable: 'MAIL_FROM' }],
      changedNamespaces: ['logging'],
    });
    // Same file, new content, the previous one kept; the App took it without restarting.
    expect(await readFile(file, 'utf8')).toBe(published);
    expect(await readFile(`${file}.bak.15`, 'utf8')).toBe(BASE_CONFIG);
    expect(host.registry.definition('customer')?.configPath).toBe(file);
    expect(await app()).toEqual({
      level: 'debug',
      runtimeId: before.runtimeId,
    });
    expect(JSON.parse(await readFile(record, 'utf8'))).toMatchObject({
      formatVersion: 1,
      revision: '16',
      sha256: createHash('sha256').update(published).digest('hex'),
      configPath: file,
      baseSpecRevision: '15',
    });

    // Publishing it again changes nothing.
    expect(
      await host.management.publishAppConfig('customer', published),
    ).toMatchObject({ ok: true, applied: [] });
  });

  it('queues a publish behind a deployment of the same App', async () => {
    const { host, set, file } = await configHost();
    await host.management.applyDeploymentSet(set);
    const spec = set.deployments[0]!;
    // The deployment is queued first, so the publish sees its file and is refused as older than it.
    const deployment = host.management.applyDeployment({
      ...spec,
      config: { provider: 'file', revision: '20', content: BASE_CONFIG },
    });
    const publish = host.management.publishAppConfig(
      'customer',
      'logging.level: debug\nmail.transport: smtp\n',
      { revision: '16', mode: 'live-only' },
    );
    await deployment;
    expect(await publish).toEqual({ ok: false, reason: 'REVISION_NOT_NEWER' });
    expect(host.registry.definition('customer')?.configPath).toBe(
      file.replace('config.15.yml', 'config.20.yml'),
    );
  });

  it('orders revisions, writes nothing for unchanged content and keeps three backups', async () => {
    const { host, set, file, record } = await configHost();
    await host.management.applyDeploymentSet(set);
    const publish = (content: string, revision?: string) =>
      host.management.publishAppConfig('customer', content, {
        ...(revision ? { revision } : {}),
      });
    const level = (value: string) =>
      `logging.level: ${value}\nmail.transport: smtp\n`;

    expect(await publish(level('debug'), '16')).toMatchObject({ ok: true });
    const written = (await fsPromises.stat(file)).mtimeMs;
    expect(await publish(level('debug'), '16')).toMatchObject({
      ok: true,
      applied: [],
    });
    expect((await fsPromises.stat(file)).mtimeMs).toBe(written);
    expect(await publish(level('warn'), '16')).toEqual({
      ok: false,
      reason: 'REVISION_NOT_NEWER',
    });
    expect(await publish(level('warn'), '14')).toEqual({
      ok: false,
      reason: 'REVISION_NOT_NEWER',
    });
    // A newer revision of the same content only moves the record forward.
    expect(await publish(level('debug'), '17')).toMatchObject({
      ok: true,
      revision: '17',
      applied: [],
    });
    expect((await fsPromises.stat(file)).mtimeMs).toBe(written);
    expect(JSON.parse(await readFile(record, 'utf8'))).toMatchObject({
      revision: '17',
    });
    // Numbers compare as numbers.
    expect(await publish(level('warn'), '100')).toMatchObject({
      ok: true,
      revision: '100',
    });
    expect(await publish(level('error'), '101')).toMatchObject({ ok: true });
    expect(await publish(level('trace'), '102')).toMatchObject({ ok: true });
    expect(await publish(level('fatal'), '103')).toMatchObject({ ok: true });
    const backups = (await readdir(path.dirname(file)))
      .filter((name) => name.includes('.bak.'))
      .sort();
    expect(backups).toEqual([
      'config.15.yml.bak.100',
      'config.15.yml.bak.101',
      'config.15.yml.bak.102',
    ]);
    // A publish without a revision (an older control plane) is checked the same way, and keeps the revision the App
    // had: an older one is still refused afterwards.
    expect(await publish('logging.level: verbose\n')).toMatchObject({
      ok: false,
      reason: 'CONFIG_INVALID',
    });
    expect(await publish(level('info'))).toMatchObject({
      ok: true,
      revision: '103',
      changedNamespaces: ['logging'],
    });
    expect(JSON.parse(await readFile(record, 'utf8'))).toMatchObject({
      revision: '103',
      baseSpecRevision: '15',
    });
    expect(await publish(level('warn'), '102')).toEqual({
      ok: false,
      reason: 'REVISION_NOT_NEWER',
    });
    // Two publishes at the same revision keep both earlier files.
    expect(await publish(level('debug'))).toMatchObject({
      ok: true,
      revision: '103',
    });
    expect(
      (await readdir(path.dirname(file)))
        .filter((name) => name.includes('.bak.'))
        .sort(),
    ).toEqual([
      'config.15.yml.bak.102',
      'config.15.yml.bak.103',
      'config.15.yml.bak.103-2',
    ]);
    expect(await readFile(`${file}.bak.103`, 'utf8')).toBe(level('fatal'));
    expect(await readFile(`${file}.bak.103-2`, 'utf8')).toBe(level('info'));
    expect(await publish(level('trace'), '104')).toMatchObject({
      ok: true,
      revision: '104',
    });
  });

  it('orders revisions and backups, trusts only valid records and keeps configuration copies in use', async () => {
    // Counted revisions compare as numbers and are newer than a deployment id a spec without a revision falls back to.
    expect(compareRevisions('10', '9')).toBe(1);
    expect(compareRevisions('1', 'dep-1')).toBe(1);
    expect(compareRevisions('dep-1', '1')).toBe(-1);
    expect(compareRevisions('dep-2', 'dep-1')).toBe(1);
    expect(compareRevisions('dep-1', 'dep-1')).toBe(0);

    const dir = await mkdtemp(path.join(os.tmpdir(), 'config-publish-'));
    try {
      const volumes = new AppVolumeManager(dir);
      const file = await volumes.writeConfig('customer', '15', BASE_CONFIG);
      // Backups written within the same clock tick keep their revision order.
      const tick = new Date('2026-01-01T00:00:00Z');
      for (const revision of ['8', '9', '10', '10-2']) {
        await writeFile(`${file}.bak.${revision}`, revision);
        await utimes(`${file}.bak.${revision}`, tick, tick);
      }
      await volumes.pruneConfigBackups('customer', file, 3);
      expect(
        (await readdir(path.dirname(file)))
          .filter((name) => name.includes('.bak.'))
          .sort(),
      ).toEqual([
        'config.15.yml.bak.10',
        'config.15.yml.bak.10-2',
        'config.15.yml.bak.9',
      ]);

      const record = path.join(dir, 'customer', 'config-published.json');
      const published = {
        formatVersion: 1,
        sha256: 'x',
        configPath: file,
        publishedAt: tick.toISOString(),
        baseSpecRevision: '15',
      };
      await writeFile(record, JSON.stringify({ ...published, revision: '16' }));
      expect(await readPublishedRecord(dir, 'customer')).toMatchObject({
        revision: '16',
      });
      await writeFile(
        record,
        JSON.stringify({ ...published, revision: '../16' }),
      );
      expect(await readPublishedRecord(dir, 'customer')).toBeNull();

      // A restore clears leftover copies, never one a backup still uses.
      const preflight = path.join(dir, 'customer', 'preflight');
      const inUse = await volumes.writeIsolatedConfig('customer', 'a: 1\n');
      const leftover = path.join(
        preflight,
        'config.00000000-0000-0000-0000-000000000000.yml',
      );
      await writeFile(leftover, 'a: 0\n');
      await volumes.removeIsolatedConfigs('customer');
      expect(await readdir(preflight)).toEqual([path.basename(inUse)]);
      await volumes.releaseIsolatedConfig(inUse);
      expect(await readdir(preflight)).toEqual([]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('checks configuration with an App from before changes were classified', async () => {
    // An App whose check only validates: it guards a publish, but cannot tell live changes from ones needing a restart.
    const older = await configHost(undefined, { CONFIG_RUNTIME: 'pr2b' });
    await older.host.management.applyDeploymentSet(older.set);
    expect(
      await older.host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\n',
        { revision: '16', mode: 'live-only' },
      ),
    ).toEqual({
      ok: false,
      reason: 'CONFIG_REQUIRES_RESTART',
      issues: [
        {
          path: '',
          message: 'The App cannot tell which changes apply without a restart',
          level: 'warning',
        },
      ],
    });
    expect(
      await older.host.management.publishAppConfig(
        'customer',
        'logging.level: verbose\n',
      ),
    ).toMatchObject({ ok: false, reason: 'CONFIG_INVALID' });
    expect(await readFile(older.file, 'utf8')).toBe(BASE_CONFIG);
    expect(
      await older.host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\n',
      ),
    ).toEqual({
      ok: true,
      revision: '15',
      applied: ['logging'],
      pendingRestart: [],
      pendingRestartAll: [],
      shadowed: [],
      changedNamespaces: ['logging'],
    });
    expect((await older.app()).level).toBe('debug');

    // An App that cannot check at all is refused in either mode before anything is written: the caller deploys.
    const oldest = await configHost(undefined, { CONFIG_RUNTIME: 'none' });
    await oldest.host.management.applyDeploymentSet(oldest.set);
    const reload = vi.spyOn(oldest.host.registry, 'reloadAppConfig');
    const refused = {
      ok: false,
      reason: 'CONFIG_REQUIRES_RESTART',
      issues: [
        {
          path: '',
          message: 'The App cannot check configuration before it is published',
          level: 'warning',
        },
      ],
    };
    for (const options of [
      { mode: 'live-only' as const },
      { mode: 'any' as const },
      undefined,
    ])
      expect(
        await oldest.host.management.publishAppConfig(
          'customer',
          'logging.level: verbose\n',
          options,
        ),
      ).toEqual(refused);
    expect(reload).not.toHaveBeenCalled();
    expect(await readFile(oldest.file, 'utf8')).toBe(BASE_CONFIG);
    expect(
      (await readdir(path.dirname(oldest.file))).filter((name) =>
        name.includes('.bak.'),
      ),
    ).toEqual([]);
    expect((await oldest.app()).level).toBe('info');
  });

  it('puts the previous file back when the App cannot reload the published one', async () => {
    const { host, set, file, app, fixture } = await configHost();
    await host.management.applyDeploymentSet(set);
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\nreload: fail\n',
        { revision: '16' },
      ),
    ).toEqual({
      ok: false,
      reason: 'CONFIG_PUBLISH_FAILED',
      issues: [
        { path: 'logging', message: 'The value is not valid', level: 'error' },
      ],
    });
    expect(await readFile(file, 'utf8')).toBe(BASE_CONFIG);
    expect((await app()).level).toBe('info');
    expect(
      (await host.management.getStatus()).deployments[0]?.needsAttention,
    ).toBeUndefined();

    // When the previous file cannot be reloaded either, the App is marked until it restarts.
    await writeFile(path.join(fixture.volumesDir, 'fail-reload'), '');
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\n',
        { revision: '16' },
      ),
    ).toMatchObject({ ok: false, reason: 'CONFIG_PUBLISH_FAILED' });
    expect(await readFile(file, 'utf8')).toBe(BASE_CONFIG);
    expect((await host.management.getStatus()).deployments[0]).toMatchObject({
      needsAttention: true,
      errorCode: 'CONFIG_ROLLBACK_FAILED',
    });
    await rm(path.join(fixture.volumesDir, 'fail-reload'));
    await host.management.restartApp('customer', { reason: 'operator' });
    expect((await host.management.getStatus()).deployments[0]).toMatchObject({
      error: null,
    });
    expect(
      (await host.management.getStatus()).deployments[0]?.needsAttention,
    ).toBeUndefined();
  });

  it('puts the previous file back when the App reports errors or the publish cannot be recorded', async () => {
    const { host, set, file, record, app, fixture } = await configHost();
    await host.management.applyDeploymentSet(set);
    const failed = {
      ok: false,
      reason: 'CONFIG_PUBLISH_FAILED',
    };
    // A reload that answers with errors is a failed one.
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\nreload: errors\n',
        { revision: '16' },
      ),
    ).toEqual({
      ...failed,
      issues: [
        { path: 'logging', message: 'The value is not valid', level: 'error' },
      ],
    });
    expect(await readFile(file, 'utf8')).toBe(BASE_CONFIG);
    await expect(readFile(record)).rejects.toMatchObject({ code: 'ENOENT' });

    // The App took the file, but its record cannot be written: the App goes back to what it had.
    await mkdir(record);
    await writeFile(path.join(record, 'blocker'), '');
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\n',
        { revision: '16' },
      ),
    ).toEqual({
      ...failed,
      issues: [
        {
          path: '',
          message: 'The Host could not record the published configuration',
          level: 'error',
        },
      ],
    });
    expect(await readFile(file, 'utf8')).toBe(BASE_CONFIG);
    expect((await app()).level).toBe('info');
    expect(
      (await host.management.getStatus()).deployments[0]?.needsAttention,
    ).toBeUndefined();
    await rm(record, { recursive: true });

    // When the previous file cannot be put back, the App is marked.
    const restore = vi
      .spyOn(AppVolumeManager.prototype, 'restoreConfigBackup')
      .mockRejectedValueOnce(new Error('disk failed'));
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: debug\nmail.transport: smtp\nreload: fail\n',
        { revision: '16' },
      ),
    ).toMatchObject(failed);
    restore.mockRestore();
    expect((await host.management.getStatus()).deployments[0]).toMatchObject({
      needsAttention: true,
      errorCode: 'CONFIG_ROLLBACK_FAILED',
    });
    await host.management.restartApp('customer');

    // The same when the previous file is back but its reload answers errors too.
    await writeFile(path.join(fixture.volumesDir, 'reload-errors'), '');
    const before = await readFile(file, 'utf8');
    expect(
      await host.management.publishAppConfig(
        'customer',
        'logging.level: warn\nmail.transport: smtp\n',
        { revision: '17' },
      ),
    ).toMatchObject(failed);
    expect(await readFile(file, 'utf8')).toBe(before);
    expect((await host.management.getStatus()).deployments[0]).toMatchObject({
      needsAttention: true,
      errorCode: 'CONFIG_ROLLBACK_FAILED',
    });
    // A stopped App reads its file when it starts again: nothing needs attention any more.
    const [stopped] = (await host.management.stopDeployment('customer'))
      .deployments;
    expect(stopped).toMatchObject({ observedState: 'stopped', error: null });
    expect(stopped?.needsAttention).toBeUndefined();
    expect(stopped?.errorCode).toBeUndefined();
  });

  it('keeps a published file it reused when the App fails to start after a Host restart', async () => {
    const first = await configHost();
    await first.host.management.applyDeploymentSet(first.set);
    const published = 'logging.level: debug\nmail.transport: smtp\n';
    await first.host.management.publishAppConfig('customer', published, {
      revision: '16',
    });
    await first.host.close('restart');
    hosts.splice(hosts.indexOf(first.host), 1);

    // The restarted Host keeps the published file, then the App fails to start: the file and its backup stay.
    const failStart = path.join(first.fixture.volumesDir, 'fail-start');
    await writeFile(failStart, '');
    const second = await configHost(first.fixture);
    await second.host.management
      .restoreDeploymentSet(second.set)
      .catch(() => undefined);
    expect(
      (await second.host.management.getStatus()).deployments[0],
    ).toMatchObject({
      observedState: 'failed',
    });
    expect(await readFile(second.file, 'utf8')).toBe(published);
    expect(await readFile(`${second.file}.bak.15`, 'utf8')).toBe(BASE_CONFIG);
    await second.host.close('restart');
    hosts.splice(hosts.indexOf(second.host), 1);

    // Once the fault is gone, the next restart still runs what was published.
    await rm(failStart);
    const third = await configHost(first.fixture);
    await third.host.management.restoreDeploymentSet(third.set);
    expect((await third.app()).level).toBe('debug');
    expect(
      await third.host.management.getAppConfigStatus('customer'),
    ).toMatchObject({ published: { revision: '16' } });
  });

  it('keeps the published configuration across a Host restart until a newer deployment replaces it', async () => {
    const first = await configHost();
    await first.host.management.applyDeploymentSet(first.set);
    const published = 'logging.level: debug\nmail.transport: smtp\n';
    await first.host.management.publishAppConfig('customer', published, {
      revision: '16',
    });
    const spec = first.set.deployments[0]!;
    await first.host.close('restart');
    hosts.splice(hosts.indexOf(first.host), 1);

    // The restarted Host is given the deployment it ran (revision 15) and keeps what was published (16).
    const second = await configHost(first.fixture);
    await second.host.management.restoreDeploymentSet(second.set);
    expect(await readFile(second.file, 'utf8')).toBe(published);
    expect((await second.app()).level).toBe('debug');
    expect(
      await second.host.management.getAppConfigStatus('customer'),
    ).toMatchObject({
      published: { revision: '16' },
    });

    // A file changed behind the Host's back no longer matches the record: the deployment is written again.
    await writeFile(second.file, 'logging.level: warn\nmail.transport: smtp\n');
    await second.host.close('restart');
    hosts.splice(hosts.indexOf(second.host), 1);
    const third = await configHost(first.fixture);
    await third.host.management.restoreDeploymentSet(third.set);
    expect(await readFile(third.file, 'utf8')).toBe(BASE_CONFIG);
    await expect(readFile(third.record)).rejects.toMatchObject({
      code: 'ENOENT',
    });

    // A deployment of a newer revision replaces the published file, its record and its backups.
    await third.host.management.publishAppConfig('customer', published, {
      revision: '16',
    });
    await third.host.management.applyDeployment({
      ...spec,
      config: { provider: 'file', revision: '17', content: BASE_CONFIG },
    });
    await expect(readFile(third.record)).rejects.toMatchObject({
      code: 'ENOENT',
    });
    expect(
      (await readdir(path.dirname(third.file))).filter((name) =>
        name.includes('config.15'),
      ),
    ).toEqual([]);
    expect((await third.app()).level).toBe('info');
  });

  it('reports configuration status without values and restarts an App that asks', async () => {
    const { host, set, app } = await configHost();
    await host.management.applyDeploymentSet(set);
    expect(await host.management.getAppConfigStatus('other')).toBeNull();
    const content =
      'logging.level: info\nmail.transport: ses\ndatabase.default: secretdb\n';
    await host.management.publishAppConfig('customer', content, {
      revision: '16',
    });
    const status = await host.management.getAppConfigStatus('customer');
    expect(status).toEqual({
      appId: 'customer',
      backend: 'in-process',
      liveReload: true,
      published: { revision: '16', publishedAt: expect.any(String) },
      storeRevision: '8',
      deploymentRevision: createHash('sha256').update(content).digest('hex'),
      pendingRestart: ['database.default', 'mail.transport'],
      pendingRestartAll: [],
      shadowedDeploymentPaths: [
        { path: 'logging.level', by: 'store' },
        { path: 'mail.from', by: 'env', variable: 'MAIL_FROM' },
      ],
      orphans: ['old.path'],
      // The App's message names the connection; the Host answers a fixed reason.
      errors: [{ path: 'database.default', reason: 'The value is not valid' }],
    });
    expect(JSON.stringify(status)).not.toContain('ses');
    expect(JSON.stringify(status)).not.toContain('secretdb');
    expect((await host.management.describeHost()).capabilities).toEqual({
      partialRestore: true,
      configPublish: 2,
      configStatus: true,
      appRestart: true,
    });

    // The App asks its Host to restart it, is answered at once, and comes back with the pending change applied.
    const before = await app();
    const reload = vi.spyOn(host.registry, 'reload');
    const ask = async () =>
      (
        await host.registry.dispatch(
          'customer',
          new Request('http://localhost/customer/restart', { method: 'POST' }),
        )
      ).json();
    // Asked twice at once, the App is restarted once.
    expect(await Promise.all([ask(), ask()])).toEqual([
      { accepted: true },
      { accepted: true },
    ]);
    await vi.waitFor(async () =>
      expect((await app()).runtimeId).not.toBe(before.runtimeId),
    );
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledWith('customer', {
      reason: 'host app restart: config: database.default, mail.transport',
      runtimeVersion: expect.any(Number),
    });
    expect(
      (await host.management.getAppConfigStatus('customer'))?.pendingRestart,
    ).toEqual([]);
  });

  it('never restarts the runtime that replaced the one asking for a restart', async () => {
    const { host, set, app } = await configHost();
    await host.management.applyDeploymentSet(set);
    const before = await app();
    // The next deployment waits while preparing, with the previous runtime still serving.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const preparing = vi
      .spyOn(AppVolumeManager.prototype, 'prepareStorageDir')
      .mockImplementationOnce(async function (
        this: AppVolumeManager,
        appId: string,
      ) {
        await gate;
        preparing.mockRestore();
        return this.prepareStorageDir(appId);
      });
    const deployed = host.management.applyDeployment({
      ...set.deployments[0]!,
      config: { provider: 'file', revision: '16', content: BASE_CONFIG },
    });
    await vi.waitFor(() => expect(preparing).toHaveBeenCalled());
    const restart = vi.spyOn(host.management, 'restartApp');
    // The previous runtime asks; its restart queues behind the deployment.
    expect(
      await (
        await host.registry.dispatch(
          'customer',
          new Request('http://localhost/customer/restart', { method: 'POST' }),
        )
      ).json(),
    ).toEqual({ accepted: true });
    await vi.waitFor(() => expect(restart).toHaveBeenCalledTimes(1));
    let started = 0;
    host.registry.onLifecycle((event) => {
      if (event.kind === 'activated') started += 1;
    });
    release();
    await deployed;
    await restart.mock.results[0]!.value;
    // Only the deployment started a runtime: the queued restart found its runtime replaced and did nothing.
    expect(started).toBe(1);
    expect((await app()).runtimeId).not.toBe(before.runtimeId);
  });
});
