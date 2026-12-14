import type { ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAppHost,
  IpcHostManagementClient,
  IpcHostManagementServer,
  type AppHost,
  type ArtifactReference,
  type HostDeploymentSet,
  type HostDeploymentSpec,
  type HostManagementService,
  type ResolvedArtifact,
} from '../dist/index.js';

const scope = { id: 'staging' };
const serverDir = fileURLToPath(
  new URL('../fixtures/app-dist/demo/dist/server/', import.meta.url),
);

function deployment(
  appId: string,
  overrides: Partial<HostDeploymentSpec> = {},
): HostDeploymentSpec {
  return {
    id: appId,
    appId,
    artifact: {
      key: `releases/${appId}.tar.gz`,
      appId,
      version: '1.0.0',
      checksum: 'a'.repeat(64),
    },
    backend: 'in-process',
    desiredState: 'running',
    activation: 'eager',
    ...overrides,
  };
}

function connect(service: HostManagementService) {
  const child = new EventEmitter() as ChildProcess;
  Object.defineProperty(child, 'connected', { value: true });
  child.send = ((message: unknown, callback: (error: Error | null) => void) => {
    process.emit('message', JSON.parse(JSON.stringify(message)), undefined);
    callback(null);
    return true;
  }) as ChildProcess['send'];
  const originalSend = Object.getOwnPropertyDescriptor(process, 'send');
  Object.defineProperty(process, 'send', {
    configurable: true,
    value: (message: unknown) =>
      child.emit('message', JSON.parse(JSON.stringify(message))),
  });
  const server = new IpcHostManagementServer(service, 'test');
  server.attach();
  return {
    client: new IpcHostManagementClient(child, { session: 'test' }),
    close() {
      server.close();
      if (originalSend) Object.defineProperty(process, 'send', originalSend);
      else Reflect.deleteProperty(process, 'send');
    },
  };
}

describe.each(['in-process', 'IPC'])('partial restore over %s', (channel) => {
  let directory: string;
  let host: AppHost;
  let management: HostManagementService;
  let closeIpc: (() => void) | undefined;
  const restoreArtifact = vi.fn(
    (reference: ArtifactReference): Promise<ResolvedArtifact> => {
      if (reference.appId === 'missing')
        return Promise.reject(new Error('Release is missing'));
      return Promise.resolve({
        reference,
        definition: {
          id: reference.appId,
          basePath: `/${reference.appId}`,
          enabled: true,
          backend: 'in-process',
          isolation: 'in-process',
          tier: 'warm',
          configVersion: 'v1',
          desiredVersion: reference.version,
          server: { rootDir: serverDir, entrypoint: 'embedded.js' },
        },
        cacheHit: true,
        commit: () => Promise.resolve(),
        rollback: () => Promise.resolve(),
      });
    },
  );

  beforeEach(async () => {
    restoreArtifact.mockClear();
    directory = await mkdtemp(path.join(os.tmpdir(), 'partial-restore-'));
    host = createAppHost({
      mode: 'managed',
      appRevisionsDir: path.join(directory, 'revisions'),
      appVolumesDir: path.join(directory, 'volumes'),
      artifactResolver: { restore: restoreArtifact, resolve: restoreArtifact },
      evictionIntervalMs: 0,
    });
    management = host.management;
    if (channel === 'IPC') {
      const { client, close } = connect(management);
      management = client;
      closeIpc = close;
    }
  });

  afterEach(async () => {
    closeIpc?.();
    await host?.close('test cleanup');
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  it('advertises support and rejects malformed entries with their original position and IDs', async () => {
    expect(await management.describeHost()).toMatchObject({
      capabilities: { partialRestore: true },
    });
    const malformed: [unknown, string | undefined][] = [
      [null, undefined],
      [deployment('bad-id', { id: 'invalid/id' }), 'id'],
      [{ ...deployment('bad-type'), appId: 42 }, 'appId'],
      [deployment('bad/app-id', { id: 'bad-app-id' }), 'appId'],
      [deployment('bad-path', { basePath: 'relative' }), 'basePath'],
      [deployment('reserved', { basePath: '/__host' }), 'basePath'],
      [deployment('bad-env', { env: { 'INVALID.NAME': 'sample' } }), 'env'],
      [{ ...deployment('bad-state'), desiredState: 'invalid' }, 'desiredState'],
      [{ ...deployment('bad-backend'), backend: 'invalid' }, 'backend'],
      [deployment('bad-hostname', { hostname: '.invalid' }), 'hostname'],
      [{ ...deployment('bad-activation'), activation: true }, 'activation'],
      [deployment('bad-idle', { idleStopMs: -1 }), 'idleStopMs'],
      [deployment('bad-dormancy', { dormantAfterMs: 0.5 }), 'dormantAfterMs'],
      [{ ...deployment('bad-restart'), restartPolicy: {} }, 'restartPolicy'],
      [{ ...deployment('bad-artifact'), artifact: {} }, 'artifact'],
      [
        deployment('bad-config', {
          config: { provider: 'file', path: './relative' },
        }),
        'config',
      ],
    ];
    const result = await management.restoreDeploymentSet({
      scope,
      revision: 1,
      partial: true,
      deployments: [
        deployment('valid'),
        ...(malformed.map(([spec]) => spec) as HostDeploymentSpec[]),
        deployment('missing'),
      ],
    });
    expect(result).toMatchObject({ accepted: true, revision: 1 });
    expect(result.status.deployments).toMatchObject([
      {
        appId: 'missing',
        observedState: 'failed',
        error: 'Release is missing',
      },
      { appId: 'valid', observedState: 'running' },
    ]);
    expect(result.rejected).toHaveLength(malformed.length);
    expect(result.rejected).toMatchObject(
      malformed.map(([input, field], index) => {
        const spec = input as Partial<HostDeploymentSpec> | null;
        return {
          index: index + 1,
          appId: typeof spec?.appId === 'string' ? spec.appId : null,
          deploymentId: typeof spec?.id === 'string' ? spec.id : null,
          errorCode: 'DEPLOYMENT_SPEC_INVALID',
          ...(field && { field }),
          error: expect.any(String),
        };
      }),
    );
    expect(restoreArtifact).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['id', deployment('left', { id: 'right' }), deployment('right')],
    [
      'appId',
      deployment('same', { id: 'left' }),
      deployment('same', { id: 'right' }),
    ],
    [
      'basePath',
      deployment('left', { basePath: '/right' }),
      deployment('right'),
    ],
  ] as const)(
    'rejects both sides of a duplicate %s in either order',
    async (field, left, right) => {
      for (const [index, ordered] of [
        [left, right],
        [right, left],
      ].entries()) {
        const result = await management.restoreDeploymentSet({
          scope,
          revision: index + 1,
          partial: true,
          deployments: [...ordered, deployment('valid')],
        });
        expect(result.status.deployments).toMatchObject([
          { appId: 'valid', observedState: 'running' },
        ]);
        expect(result.rejected).toMatchObject(
          ordered.map((spec, position) => ({
            index: position,
            appId: spec.appId,
            deploymentId: spec.id,
            errorCode: 'DEPLOYMENT_DUPLICATE',
            field,
          })),
        );
      }
    },
  );

  it('keeps rejected existing Apps running under their original scope', async () => {
    const other = { id: 'production' };
    await management.restoreDeploymentSet({
      scope: other,
      revision: 1,
      deployments: [deployment('owned')],
    });
    const initial = await management.restoreDeploymentSet({
      scope,
      revision: 1,
      deployments: [
        deployment('keep-by-app'),
        deployment('keep-by-id'),
        deployment('omit'),
      ],
    });
    expect(initial).not.toHaveProperty('rejected');

    const result = await management.restoreDeploymentSet({
      scope,
      revision: 2,
      partial: true,
      deployments: [
        deployment('valid'),
        deployment('keep-by-app', {
          id: 'different-id',
          desiredState: 'stopped',
        }),
        deployment('different-app', {
          id: 'keep-by-id',
          desiredState: 'stopped',
        }),
        deployment('backend', { backend: 'external-service' }),
        deployment('artifact', { artifact: deployment('wrong').artifact }),
        deployment('owned', { desiredState: 'stopped' }),
      ],
    });
    expect(result.rejected).toMatchObject([
      { appId: 'keep-by-app', errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT' },
      { appId: 'different-app', errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT' },
      { appId: 'backend', errorCode: 'DEPLOYMENT_BACKEND_MISMATCH' },
      { appId: 'artifact', errorCode: 'ARTIFACT_APP_MISMATCH' },
      { appId: 'owned', errorCode: 'APP_OWNED_BY_OTHER_SCOPE' },
    ]);
    expect(result.status.deployments).toMatchObject([
      {
        appId: 'keep-by-app',
        scopeId: scope.id,
        observedState: 'running',
        revision: initial.status.desiredRevision,
      },
      {
        appId: 'keep-by-id',
        scopeId: scope.id,
        observedState: 'running',
        revision: initial.status.desiredRevision,
      },
      { appId: 'valid', scopeId: scope.id, observedState: 'running' },
    ]);
    expect(
      (await management.getStatus({ scope: other.id })).deployments,
    ).toMatchObject([
      { appId: 'owned', scopeId: other.id, observedState: 'running' },
    ]);
  });

  it('preserves rejected Apps in whole-Host sets and ignores repeated or stale requests', async () => {
    await management.restoreDeploymentSet({
      revision: 1,
      deployments: [deployment('kept'), deployment('omitted')],
    });
    const set = {
      revision: 2,
      partial: true,
      deployments: [deployment('kept', { id: 'bad/id' }), deployment('valid')],
    };
    const result = await management.restoreDeploymentSet(set);
    expect(result.status.deployments).toMatchObject([
      { appId: 'kept', observedState: 'running', revision: 1 },
      { appId: 'valid', observedState: 'running', revision: 2 },
    ]);
    expect(result.rejected).toMatchObject([
      {
        appId: 'kept',
        deploymentId: 'bad/id',
        errorCode: 'DEPLOYMENT_SPEC_INVALID',
      },
    ]);
    expect(await management.restoreDeploymentSet(set)).toMatchObject({
      accepted: false,
      rejected: [],
    });
    expect(
      await management.restoreDeploymentSet({ ...set, revision: 1 }),
    ).toMatchObject({ accepted: false, rejected: [] });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        deployments: [deployment('valid')],
      }),
    ).rejects.toMatchObject({ code: 'DEPLOYMENT_SET_REVISION_CONFLICT' });
    expect(restoreArtifact).toHaveBeenCalledTimes(3);
  });

  it.each([false, true])(
    'replaces an omitted whole-Host deployment ID with partial=%s',
    async (partial) => {
      await management.restoreDeploymentSet({
        revision: 1,
        deployments: [deployment('app', { id: 'old' })],
      });
      const result = await management.restoreDeploymentSet({
        revision: 2,
        ...(partial && { partial: true }),
        deployments: [deployment('app', { id: 'new' })],
      });
      expect(result.accepted).toBe(true);
      expect(result.rejected).toEqual(partial ? [] : undefined);
      expect(result.status.deployments).toMatchObject([
        { id: 'new', appId: 'app', observedState: 'running', revision: 2 },
      ]);
    },
  );

  it('keeps the old deployment when a rejected entry references its ID', async () => {
    await management.restoreDeploymentSet({
      revision: 1,
      deployments: [deployment('app', { id: 'old' })],
    });
    const result = await management.restoreDeploymentSet({
      revision: 2,
      partial: true,
      deployments: [
        deployment('app', { id: 'new' }),
        deployment('other-app', { id: 'old' }),
        deployment('valid'),
      ],
    });
    expect(result.rejected).toMatchObject([
      {
        index: 0,
        deploymentId: 'new',
        appId: 'app',
        errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT',
      },
      {
        index: 1,
        deploymentId: 'old',
        appId: 'other-app',
        errorCode: 'DEPLOYMENT_IDENTITY_CONFLICT',
      },
    ]);
    expect(result.status.deployments).toMatchObject([
      { id: 'old', appId: 'app', observedState: 'running', revision: 1 },
      { id: 'valid', appId: 'valid', observedState: 'running', revision: 2 },
    ]);
  });

  it('reports whole-set errors and treats concurrent same-revision restores as a repeat', async () => {
    const set = {
      scope,
      revision: 2,
      partial: true,
      deployments: [
        deployment('valid'),
        deployment('invalid', { basePath: 'bad' }),
      ],
    };
    const results = await Promise.all([
      management.restoreDeploymentSet(set),
      management.restoreDeploymentSet(set),
    ]);
    expect(results[0]).toMatchObject({
      accepted: true,
      rejected: [{ appId: 'invalid' }],
    });
    expect(results[1]).toMatchObject({ accepted: false, rejected: [] });
    expect(
      await management.restoreDeploymentSet({ ...set, revision: 1 }),
    ).toMatchObject({ accepted: false, revision: 2, rejected: [] });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        deployments: [deployment('valid')],
      }),
    ).rejects.toMatchObject({ code: 'DEPLOYMENT_SET_REVISION_CONFLICT' });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        scope: { id: 'bad/scope' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_SCOPE' });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        scope: null as unknown as HostDeploymentSet['scope'],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_SCOPE' });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        scope: { id: 'other', backend: 'missing' },
      }),
    ).rejects.toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        revision: 0,
      }),
    ).rejects.toMatchObject({ code: 'DEPLOYMENT_SET_INVALID' });
    await expect(
      management.restoreDeploymentSet({
        ...set,
        scope: undefined,
        deployments: null as unknown as HostDeploymentSpec[],
      }),
    ).rejects.toMatchObject({ code: 'DEPLOYMENT_SET_INVALID' });
    expect(restoreArtifact).toHaveBeenCalledTimes(1);
    expect(await management.prepareRotation({})).toBe(true);
    await expect(
      management.restoreDeploymentSet({ ...set, revision: 3 }),
    ).rejects.toMatchObject({ code: 'HOST_DRAINING' });
  });

  it('keeps healthy Apps on targeted rotation recovery', async () => {
    const set = {
      scope,
      partial: true,
      rotationRecovery: true,
      revision: 1,
      deployments: [deployment('healthy')],
    };
    const first = await management.restoreDeploymentSet(set);
    const second = await management.restoreDeploymentSet({
      ...set,
      revision: 2,
      deployments: [deployment('other')],
    });
    expect(second.status.hostId).toBe((await management.describeHost()).hostId);
    expect(
      second.status.deployments.find((item) => item.appId === 'healthy'),
    ).toMatchObject({
      observedState: 'running',
      revision: first.status.deployments[0].revision,
    });
  });

  it('keeps the legacy errors and ignores partial on apply', async () => {
    const set = { scope, revision: 1, deployments: [deployment('valid')] };
    const badPath = {
      ...set,
      deployments: [
        ...set.deployments,
        deployment('invalid', { basePath: '/__invalid' }),
      ],
    };
    const error = await management
      .restoreDeploymentSet(badPath)
      .catch((error: unknown) => error);
    expect(error).toMatchObject({
      message: 'Invalid deployment base path "/__invalid"',
    });
    expect((error as { code?: unknown }).code).toBeUndefined();
    await expect(
      management.applyDeploymentSet({ ...badPath, partial: true }),
    ).rejects.toThrow('Invalid deployment base path "/__invalid"');
    await expect(
      management.restoreDeploymentSet({
        ...set,
        deployments: [
          ...set.deployments,
          deployment('external', { backend: 'external-service' }),
        ],
      }),
    ).rejects.toMatchObject({
      code: 'INVALID_SCOPE',
      message:
        'Deployment "external" runs on "external-service", but its scope "staging" runs on "in-process"',
    });
    expect((await management.getStatus()).deployments).toEqual([]);
    expect(
      await management.applyDeploymentSet({ ...set, partial: true }),
    ).not.toHaveProperty('rejected');
    expect(await management.applyDeploymentSet(set)).toMatchObject({
      accepted: false,
    });
    await expect(
      management.restoreDeploymentSet({ ...set, scope: { id: 'other' } }),
    ).rejects.toMatchObject({
      code: 'APP_OWNED_BY_OTHER_SCOPE',
      message: 'App "valid" belongs to scope "staging" on this Host',
    });
  });
});
