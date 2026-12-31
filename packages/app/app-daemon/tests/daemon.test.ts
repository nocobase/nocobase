import { DaemonSession } from '@nocobase/app-daemon-protocol/server';
import { execFileSync } from 'node:child_process';
import { offeredVersion } from '../src/update.js';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import {
  createServer as createHttpServer,
  type ServerResponse,
} from 'node:http';
import { createServer } from 'node:https';
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  symlink,
  rm,
  writeFile,
} from 'node:fs/promises';
import net from 'node:net';
import { hostname, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { create as tar } from 'tar';
import { expect, test, vi } from 'vitest';
import {
  backupRecordSchema,
  artifactTransferSchema,
  daemonMessageSchema,
  resourceReportHeader,
  updateReportHeader,
  storageReportHeader,
  type InstanceStorageReport,
  type NodeResourceReading,
  protocolVersion,
  type Command,
  type ArtifactTransfer,
} from '@nocobase/app-daemon-protocol';
import { WebSocketServer } from 'ws';
import { nextAttempt, updatePolicy, utcOffset } from '../src/schedule.js';
import * as installer from '@nocobase/app-cli-client/install';
import * as localControl from '../src/control.js';
import * as updates from '../src/update.js';
import { DaemonUpdates } from '../src/updates.js';
import { AppDaemon } from '../src/daemon.js';
import { withHomeLock } from '../src/lock.js';
import metadata from '../package.json' with { type: 'json' };
import { connectMain } from '../src/connection.js';
import {
  ArtifactDownloads,
  mainRequest,
  register,
} from '../src/main-client.js';
import {
  initialize,
  loadIdentity,
  loadSettings,
  prepareInstallation,
  saveIdentity,
  type Settings,
} from '../src/config.js';

function testSettings(home: string): Settings {
  return {
    home,
    main: new URL('https://main.example.test/main/'),
    allowUntrusted: false,
    directory: path.join(home, 'host'),
    artifactRoot: path.join(home, 'cache', 'artifacts'),
    report: {
      name: 'Test node',
      host: '127.0.0.1',
      port: null,
      internalAddress: null,
      publicAddress: null,
    },
  };
}

test.each([
  { name: 'a different hostname', host: hostname() + '-old' },
  { name: 'an unrelated live PID', host: hostname() },
  { name: 'the new child PID', host: null },
])(
  'starts with a stale owner using $name and keeps the volume locked',
  async ({ host }) => {
    const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-'));
    const settings = testSettings(home);
    const nodeId = randomUUID();
    let daemon: AppDaemon | undefined;
    try {
      const control = path.join(settings.directory, 'control');
      await mkdir(control, { recursive: true });
      if (host) {
        await writeFile(
          path.join(control, 'owner.json'),
          JSON.stringify({ hostname: host, pid: process.pid }),
        );
      } else {
        // Only the child knows its PID before the Host opens the operation log.
        const preload = path.join(home, 'previous-owner.mjs');
        await writeFile(
          preload,
          `import { writeFileSync } from 'node:fs';
           import { hostname } from 'node:os';
           writeFileSync(new URL('./host/control/owner.json', import.meta.url),
             JSON.stringify({ hostname: hostname(), pid: process.pid }));`,
        );
        vi.stubEnv('NODE_OPTIONS', '--import=' + pathToFileURL(preload).href);
      }
      daemon = new AppDaemon(settings, {
        nodeId,
        serverId: nodeId,
        credential: randomBytes(32).toString('base64url'),
      });
      await daemon.start();
      expect(daemon.status().hostReady).toBe(true);
      await expect(
        withHomeLock(
          path.join(settings.directory, 'volumes'),
          async () => {},
          '.daemon-host.lock',
        ),
      ).rejects.toThrow('Another process');
    } finally {
      vi.unstubAllEnvs();
      await daemon?.stop();
      await rm(home, { recursive: true, force: true });
    }
  },
);

test('deploys and stops an in-process application through the Host, retaining results until acknowledgement', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-'));
  const settings = testSettings(home);
  const nodeId = 'r4n7k2p9w5mx';
  const identity = {
    nodeId,
    serverId: nodeId,
    credential: randomBytes(32).toString('base64url'),
  };
  let stored = Buffer.alloc(0);
  let corrupt = false;
  const main = createHttpServer(async (req, res) => {
    if (
      req.headers.authorization !== 'Bearer ' + identity.credential ||
      !req.headers['x-deployment-backup-token'] ||
      !req.url?.startsWith('/main/api/deployment/daemons/backups/')
    ) {
      res.writeHead(403).end();
      return;
    }
    if (req.method === 'PUT') {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      stored = Buffer.concat(chunks);
      res.writeHead(204).end();
    } else res.end(corrupt ? Buffer.alloc(stored.length) : stored);
  });
  main.listen(0, '127.0.0.1');
  await once(main, 'listening');
  settings.main = new URL(
    'http://127.0.0.1:' + (main.address() as net.AddressInfo).port + '/main/',
  );
  let daemon = new AppDaemon(settings, identity);
  const scope = { id: `dpl.${nodeId}`, backend: 'in-process' } as const;
  const appId = 'example';
  try {
    await expect(
      daemon.handle(
        { type: 'welcome', protocolVersion: protocolVersion - 1, nodeId },
        () => undefined,
      ),
    ).rejects.toThrow('DAEMON_PROTOCOL_MISMATCH');
    const archive = path.join(home, 'release.tar.gz');
    const source = path.join(home, 'release');
    await mkdir(path.join(source, 'dist/server'), { recursive: true });
    await writeFile(
      path.join(source, 'package.json'),
      JSON.stringify({
        name: 'daemon-acceptance',
        version: '1.0.0',
        type: 'module',
      }),
    );
    await writeFile(
      path.join(source, 'dist/server/embedded.js'),
      'export function createServer() { return { fetch() { return new Response("daemon acceptance"); } }; }',
    );
    await mkdir(path.join(source, 'dist/cli'));
    await copyFile(
      path.resolve(
        import.meta.dirname,
        '../../app-host/tests/fixtures/backup-cli.mjs',
      ),
      path.join(source, 'dist/cli/index.js'),
    );
    await tar({ cwd: source, file: archive, gzip: true }, ['.']);
    const checksum = createHash('sha256')
      .update(await readFile(archive))
      .digest('hex');
    const key = `archives/${checksum}.tar.gz`;
    await mkdir(path.join(settings.artifactRoot, 'archives'), {
      recursive: true,
    });
    await rename(archive, path.join(settings.artifactRoot, key));
    await daemon.start();
    expect(await daemon.execute({ method: 'describeHost' })).toMatchObject({
      ok: true,
      value: {
        mode: 'managed',
        daemonFeatures: [
          'config',
          'backup',
          'filesOnly',
          'checkDatabase',
          'update',
          'volumeClaim',
          'stoppedRestore',
          'startDeployment',
          'stopDeployment',
          'restartApp',
          'backupRetention',
          'recycle',
        ],
        capabilities: { configPublish: 2, configStatus: true },
        backends: [{ name: 'in-process', capabilities: { backup: true } }],
        capacityPolicy: { evictIdleOnCapacity: true },
      },
    });
    expect(
      await daemon.execute({
        method: 'checkDatabase',
        input: { host: '169.254.169.254', port: 80, allowLoopback: true },
      }),
    ).toEqual({
      ok: true,
      value: {
        reachable: false,
        latencyMs: null,
        errorCode: 'TARGET_NOT_ALLOWED',
      },
    });
    // Use a listener local to the Daemon. A node viewer cannot probe it, a node manager can.
    for (const allowLoopback of [false, true]) {
      const result = await daemon.execute({
        method: 'checkDatabase',
        input: {
          host: '127.0.0.1',
          port: Number(settings.main.port),
          allowLoopback,
        },
      });
      expect(result).toMatchObject({
        ok: true,
        value: {
          reachable: allowLoopback,
          errorCode: allowLoopback ? null : 'TARGET_NOT_ALLOWED',
        },
      });
    }
    const send = vi.fn();
    await daemon.handle(
      {
        type: 'command',
        requestId: randomUUID(),
        command: {
          method: 'setCapacityPolicy',
          input: { evictIdleOnCapacity: false },
        },
      },
      send,
    );
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'response',
        outcome: { ok: true, value: { evictIdleOnCapacity: false } },
      }),
    );
    const operationId = randomUUID();
    const apply: Command = {
      method: 'applyDeployment',
      input: {
        id: appId,
        appId,
        operationId,
        scope,
        artifact: { key, appId, version: '1.0.0', checksum },
        desiredState: 'running',
        backend: 'in-process',
        activation: 'eager',
        idleStopMs: 0,
        dormantAfterMs: 0,
        basePath: '/example',
        config: { provider: 'file', revision: '1', content: '{}' },
      },
    };
    await expect(
      daemon.execute({ method: 'getStatus', input: { scope: scope.id } }),
    ).resolves.toMatchObject({
      ok: true,
      value: {
        backupTools: expect.arrayContaining([
          { database: 'sqlite', tools: [] },
          {
            database: 'postgres',
            tools: expect.arrayContaining([
              {
                name: 'pg_dump',
                version: expect.toSatisfy(
                  (v: unknown) => v === null || typeof v === 'string',
                ),
              },
            ]),
          },
        ]),
        counters: {
          startCapacity: {
            canStart: expect.any(Boolean),
            availableMemoryBytes: expect.any(Number),
          },
        },
      },
    });
    // A new copy claims its volume first: one left under the ID, even holding only backups, is refused and kept.
    const volumes = path.join(settings.directory, 'volumes');
    const kept = path.join(volumes, 'leftover', 'backups', 'keep.txt');
    await mkdir(path.dirname(kept), { recursive: true });
    await writeFile(kept, 'earlier');
    const claim = (method: 'claimVolume' | 'releaseVolume', app: string) =>
      daemon.execute({
        method,
        input: { appId: app, scope, claim: operationId },
      });
    expect(await claim('claimVolume', 'leftover')).toEqual({
      ok: false,
      code: 'APP_VOLUME_OCCUPIED',
    });
    expect(await claim('releaseVolume', 'leftover')).toEqual({
      ok: true,
      value: { purged: false },
    });
    expect(await readFile(kept, 'utf8')).toBe('earlier');
    // A volume the claim created is removed with it, even when no copy was registered there.
    expect(await claim('claimVolume', 'unused')).toEqual({
      ok: true,
      value: null,
    });
    expect(await claim('releaseVolume', 'unused')).toEqual({
      ok: true,
      value: { purged: true },
    });
    // A first deployment that fails leaves a copy whose status names no scope yet; the claim still removes it with the
    // volume it created, and the ID can be claimed again.
    expect(await claim('claimVolume', 'broken')).toMatchObject({ ok: true });
    // An artifact the node does not have fails the deployment once the Host has taken it over.
    const missing = '0'.repeat(64);
    const failedOperation = randomUUID();
    expect(
      await daemon.execute({
        ...apply,
        input: {
          ...apply.input,
          id: 'broken',
          appId: 'broken',
          operationId: failedOperation,
          basePath: '/broken',
          artifact: {
            ...apply.input.artifact,
            appId: 'broken',
            key: `archives/${missing}.tar.gz`,
            checksum: missing,
          },
        },
      }),
    ).toMatchObject({
      ok: true,
      value: { deployments: [{ appId: 'broken', observedState: 'failed' }] },
    });
    await daemon.acknowledge(failedOperation);
    expect(await claim('releaseVolume', 'broken')).toEqual({
      ok: true,
      value: { purged: true },
    });
    expect(await claim('claimVolume', 'broken')).toMatchObject({ ok: true });
    expect(await claim('releaseVolume', 'broken')).toEqual({
      ok: true,
      value: { purged: true },
    });
    expect(
      (await readdir(volumes)).filter((name) => !name.startsWith('.')),
    ).toEqual(['leftover']);
    expect(await claim('claimVolume', appId)).toMatchObject({ ok: true });
    // Repeating the claim confirms it; any other claim finds the volume taken.
    expect(await claim('claimVolume', appId)).toMatchObject({ ok: true });
    expect(
      await daemon.execute({
        method: 'claimVolume',
        input: { appId, scope, claim: randomUUID() },
      }),
    ).toEqual({ ok: false, code: 'APP_VOLUME_OCCUPIED' });
    const result = await daemon.execute(apply);
    expect(result).toMatchObject({
      ok: true,
      value: { deployments: [{ observedState: 'running' }] },
    });
    const entryUrl = `http://127.0.0.1:${daemon.status().port}/example/`;
    expect(await (await fetch(entryUrl)).text()).toBe('daemon acceptance');
    await daemon.execute(apply);
    expect(
      await daemon.execute({
        method: 'stopDeployment',
        input: { appId, scope },
      }),
    ).toMatchObject({ ok: true });
    expect(
      await daemon.execute({
        method: 'startDeployment',
        input: { ...apply.input, operationId: randomUUID() },
      }),
    ).toMatchObject({ ok: true });
    expect(
      await daemon.execute({
        method: 'restartApp',
        input: { appId, scope, reason: 'maintenance' },
      }),
    ).toMatchObject({ ok: true });
    expect(await (await fetch(entryUrl)).text()).toBe('daemon acceptance');
    const backupId = randomUUID();
    const create = {
      method: 'createBackup',
      input: { appId, scope, operationId: backupId },
    } as const;
    expect(
      await daemon.execute({
        ...create,
        input: { ...create.input, appId: 'unknown' },
      }),
    ).toMatchObject({ ok: false, code: 'HOST_APP_NOT_FOUND' });
    expect(
      await daemon.execute({
        ...create,
        input: {
          ...create.input,
          scope: { ...scope, id: 'dpl.' + randomUUID() },
        },
      }),
    ).toMatchObject({ ok: false, code: 'DAEMON_INVALID_MESSAGE' });
    const data = path.join(
      settings.directory,
      'volumes',
      appId,
      'storage/data.txt',
    );
    await mkdir(path.dirname(data), { recursive: true });
    await writeFile(data, 'before');
    const taken = await daemon.execute(create);
    expect(taken).toMatchObject({
      ok: true,
      value: { backupId, complete: true },
    });
    const record = backupRecordSchema.parse(taken.ok && taken.value);
    const transfer = {
      scope,
      record,
      grant: '1234567890123.' + 'a'.repeat(43),
    };
    const uploading = daemon.execute({
      method: 'transferBackup',
      input: { ...transfer, direction: 'upload' },
    });
    expect(
      await daemon.execute({
        method: 'deleteBackup',
        input: { scope, appId, backupId },
      }),
    ).toEqual({ ok: false, code: 'BACKUP_IN_USE' });
    expect(await uploading).toMatchObject({ ok: true });
    expect(stored.length).toBe(record.size);
    await daemon.acknowledge(backupId);
    expect(
      await daemon.execute({
        method: 'deleteBackup',
        input: { scope, appId, backupId },
      }),
    ).toMatchObject({ ok: true, value: { deleted: true } });
    const download = {
      method: 'transferBackup',
      input: { ...transfer, direction: 'download', createDatabase: true },
    } as const;
    corrupt = true;
    expect(await daemon.execute(download)).toMatchObject({ ok: false });
    expect(
      await readdir(path.join(settings.directory, 'volumes', appId, 'backups')),
    ).toEqual([]);
    const dbFile = path.join(path.dirname(data), 'database.sqlite');
    await expect(readFile(dbFile)).rejects.toMatchObject({ code: 'ENOENT' });
    corrupt = false;
    expect(await daemon.execute(download)).toMatchObject({ ok: true });
    expect(await readFile(dbFile, 'utf8')).toBe('');
    await writeFile(dbFile, 'keep');
    expect(await daemon.execute(download)).toMatchObject({ ok: true });
    expect(await readFile(dbFile, 'utf8')).toBe('keep');
    await writeFile(data, 'changed');
    const restoreId = randomUUID();
    const restoreBackup = {
      method: 'restoreBackup',
      input: {
        scope,
        appId,
        operationId: restoreId,
        backupId,
        sha256: record.sha256,
        deployment: { ...apply.input, operationId: restoreId },
      },
    } as const;
    expect(await daemon.execute(restoreBackup)).toMatchObject({ ok: true });
    expect(await readFile(data, 'utf8')).toBe('before');
    await writeFile(data, 'after');
    expect(await daemon.execute(restoreBackup)).toMatchObject({ ok: true });
    expect(await readFile(data, 'utf8')).toBe('after');
    expect(
      await daemon.execute({
        method: 'getOperation',
        input: { scope, operationId: restoreId },
      }),
    ).toMatchObject({ ok: true, value: { state: 'succeeded' } });
    expect(
      await new AppDaemon(settings, identity).pendingResults(),
    ).toContainEqual(expect.objectContaining({ operationId: restoreId }));
    await daemon.acknowledge(restoreId);
    // Configuration is forwarded only for an App this node's scope owns; an unchanged file moves the revision.
    expect(
      await daemon.execute({
        method: 'publishAppConfig',
        input: {
          appId,
          scope,
          content: '{}',
          revision: '2',
          mode: 'live-only',
        },
      }),
    ).toMatchObject({ ok: true, value: { ok: true, revision: '2' } });
    expect(
      await daemon.execute({
        method: 'getAppConfigStatus',
        input: { appId, scope },
      }),
    ).toMatchObject({ ok: true });
    expect(
      await daemon.execute({
        method: 'getAppConfigStatus',
        input: { appId: 'unknown', scope },
      }),
    ).toEqual({ ok: false, code: 'HOST_APP_NOT_FOUND' });
    expect(
      await daemon.execute({
        method: 'getOperation',
        input: { operationId, scope },
      }),
    ).toMatchObject({
      ok: true,
      value: { operationId, state: 'succeeded' },
    });
    expect(
      await new AppDaemon(settings, identity).pendingResults(),
    ).toMatchObject([{ operationId, outcome: { ok: true } }]);
    expect(await daemon.updates.reserve()).toBe('DAEMON_UPDATE_BUSY');
    await daemon.acknowledge(operationId);
    expect(await daemon.pendingResults()).toEqual([]);
    expect(
      await daemon.execute({
        ...apply,
        input: {
          ...apply.input,
          operationId: randomUUID(),
          desiredState: 'stopped',
        },
      }),
    ).toMatchObject({
      ok: true,
      value: { deployments: [{ observedState: 'stopped' }] },
    });
    expect(
      await daemon.execute({
        method: 'getStatus',
        input: { scope: `dpl.${randomUUID()}` },
      }),
    ).toMatchObject({ ok: false, code: 'DAEMON_INVALID_MESSAGE' });
    const host = await daemon.execute({ method: 'describeHost' });
    if (!host.ok) throw new Error(host.code);
    const hostId = (host.value as { hostId: string }).hostId;
    const remove = {
      method: 'removeDeploymentKeepingBackups',
      input: { appId, scope },
    } as const;
    expect(
      await daemon.execute({
        ...remove,
        input: { appId, scope: { ...scope, id: `dpl.${randomUUID()}` } },
      }),
    ).toMatchObject({ ok: false, code: 'DAEMON_INVALID_MESSAGE' });
    const file = path.join(
      settings.directory,
      'volumes',
      appId,
      'backups',
      `${backupId}.tar.gz`,
    );
    const archiveBefore = await readFile(file);
    for (let attempt = 0; attempt < 2; attempt++) {
      expect(await daemon.execute(remove)).toMatchObject({
        ok: true,
        value: { deployments: [] },
      });
      await expect(readFile(data)).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(readFile(dbFile)).rejects.toMatchObject({ code: 'ENOENT' });
      expect(await readFile(file)).toEqual(archiveBefore);
      expect(stored).toEqual(archiveBefore);
    }
    expect(
      await daemon.execute({
        method: 'deleteBackup',
        input: { appId, scope, backupId },
      }),
    ).toMatchObject({ ok: true, value: { deleted: true } });
    await expect(readFile(file)).rejects.toMatchObject({ code: 'ENOENT' });
    const policy = {
      method: 'setRecyclePolicy',
      input: { nodeId, hostId, policy: { enabled: true, revision: 2 } },
    } as const;
    expect(await daemon.execute(policy, undefined, () => false)).toMatchObject({
      ok: false,
      code: 'DAEMON_DISCONNECTED',
    });
    expect(await daemon.execute(policy)).toMatchObject({
      ok: true,
      value: { policy: policy.input.policy },
    });
    expect(
      await daemon.execute({
        ...policy,
        input: { ...policy.input, policy: { enabled: false, revision: 2 } },
      }),
    ).toMatchObject({ ok: false, code: 'HOST_RECOVERY_STALE' });
    const fence = { nodeId, hostId, operationId: randomUUID(), sequence: 1 };
    const restart = {
      method: 'recycleHost',
      input: { ...fence, policyRevision: 2 },
    } as const;
    expect(await daemon.execute(restart)).toEqual({
      ok: false,
      code: 'HOST_RESULTS_PENDING',
    });
    expect(await daemon.execute({ method: 'getRecycleState' })).toMatchObject({
      ok: true,
      value: { sequence: 0, attempts: [] },
    });
    const restore = {
      method: 'recoverHost',
      input: {
        ...fence,
        scope,
        revision: 7,
        deployments: [{ ...apply.input, basePath: 'invalid' }],
        revisions: [42],
      },
    } as const;
    const receipt = await daemon.execute(restore);
    expect(receipt).toMatchObject({
      ok: true,
      value: {
        receipt: {
          phase: 'restored',
          restore: {
            items: [
              { appId, revision: 42, errorCode: 'DEPLOYMENT_SPEC_INVALID' },
            ],
          },
        },
      },
    });
    expect(await daemon.execute(restore)).toEqual(receipt);
    expect(
      await daemon.execute({
        ...restore,
        input: { ...restore.input, revision: 8 },
      }),
    ).toMatchObject({ ok: false, code: 'HOST_RECOVERY_STALE' });
    expect(await daemon.execute(apply)).toEqual({
      ok: false,
      code: 'HOST_RECOVERY_BUSY',
    });
    await daemon.stop();
    daemon = new AppDaemon(settings, identity);
    await daemon.start();
    await expect(
      daemon.execute({ method: 'describeHost' }),
    ).resolves.toMatchObject({
      ok: true,
      value: { capacityPolicy: { evictIdleOnCapacity: false } },
    });
    expect(await daemon.execute({ method: 'getRecycleState' })).toEqual(
      receipt,
    );
    expect(await daemon.execute(restore)).toMatchObject({
      ok: false,
      code: 'HOST_RECOVERY_STALE',
    });
    if (!receipt.ok) throw new Error(receipt.code);
    const digest = (
      receipt.value as { receipt: { restore: { digest: string } } }
    ).receipt.restore.digest;
    const confirmed = {
      ok: true,
      value: { nodeId, sequence: 1, policy: policy.input.policy, attempts: [] },
    };
    expect(
      await daemon.execute({
        method: 'confirmRecovery',
        input: { ...fence, digest },
      }),
    ).toStrictEqual(confirmed);
    for (let i = 0; i < 2; i++) {
      expect(await daemon.execute({ method: 'getRecycleState' })).toStrictEqual(
        confirmed,
      );
    }
    expect(
      await daemon.execute({
        method: 'restoreDeploymentSet',
        input: {
          scope,
          partial: true,
          deployments: [apply.input],
          revision: 7,
        },
      }),
    ).toMatchObject({ ok: false, code: 'HOST_RECOVERY_STALE' });
  } finally {
    main.close();
    await daemon.stop();
    await rm(home, { recursive: true, force: true });
  }
}, 20_000);

test('reports a busy Host port while continuing to serve the management connection', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-'));
  const occupied = net.createServer();
  try {
    await new Promise<void>((resolve, reject) => {
      occupied.once('error', reject);
      occupied.listen(0, '127.0.0.1', resolve);
    });
    const { port } = occupied.address() as net.AddressInfo;
    const nodeId = randomUUID();
    const daemon = new AppDaemon(
      {
        home,
        main: new URL('https://main.example.test/main/'),
        allowUntrusted: false,
        directory: path.join(home, 'host'),
        artifactRoot: path.join(home, 'cache', 'artifacts'),
        report: {
          name: 'Occupied port',
          host: '127.0.0.1',
          port,
          internalAddress: null,
          publicAddress: null,
        },
      },
      {
        nodeId,
        serverId: nodeId,
        credential: randomBytes(32).toString('base64url'),
      },
    );
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await daemon.start();
      const send = vi.fn();
      await daemon.handle({ type: 'welcome', protocolVersion, nodeId }, send);
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'report',
          hostReady: false,
          hostErrorCode: 'HOST_PORT_IN_USE',
          config: expect.objectContaining({ port }),
        }),
      );
    } finally {
      log.mockRestore();
      await daemon.stop();
    }
  } finally {
    await new Promise<void>((resolve) => occupied.close(() => resolve()));
    await rm(home, { recursive: true, force: true });
  }
}, 20_000);

const appHost = {
  type: 'in-process',
  listen: '127.0.0.1',
  port: 13001,
  directory: 'host',
};
const addresses = {
  internal: 'http://private.example.test:13001',
  public: 'https://apps.example.test',
};
const newConfig = (
  url: string,
  allowUntrusted?: boolean,
  apiPrefix?: string,
) => ({
  schemaVersion: 1,
  server: { url, apiPrefix, tls: { allowUntrusted } },
  node: { name: 'Remote', appHost, addresses },
});

async function archiveDownloads(
  serve: (response: ServerResponse, archive: string) => void,
  run: (fixture: {
    downloads: ArtifactDownloads;
    transfer: (archive: string) => ArtifactTransfer;
    files: () => Promise<string[]>;
    root: string;
  }) => Promise<void>,
  timeouts?: { overall: number; idle: number },
  serveHead?: (response: ServerResponse, archive: string) => void,
) {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-downloads-'));
  const identity = {
    nodeId: 'aabbccddeeff',
    serverId: 'aabbccddeeff',
    credential: randomBytes(32).toString('base64url'),
  };
  const grant = `${Date.now() + 60_000}.${randomBytes(32).toString('base64url')}`;
  const archives = new Map<string, string>();
  const server = createHttpServer((request, response) => {
    const archive = archives.get(request.url ?? '');
    if (archive === undefined) return response.writeHead(404).end();
    if (
      request.headers.authorization !== `Bearer ${identity.credential}` ||
      request.headers['x-deployment-artifact-token'] !== grant
    )
      return response.writeHead(403).end();
    if (request.method === 'HEAD') {
      if (serveHead) return serveHead(response, archive);
      return response
        .writeHead(200, { 'Content-Length': Buffer.byteLength(archive) })
        .end();
    }
    serve(response, archive);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as net.AddressInfo;
  const main = new URL(`http://127.0.0.1:${port}/main/`);
  const root = path.join(home, 'artifacts');
  const downloads = new ArtifactDownloads(
    {
      home,
      main,
      allowUntrusted: false,
      directory: path.join(home, 'host'),
      artifactRoot: root,
      report: {
        name: 'Test',
        host: '127.0.0.1',
        port: null,
        internalAddress: null,
        publicAddress: null,
      },
    },
    identity,
    timeouts,
  );
  try {
    await run({
      downloads,
      transfer(archive) {
        const digest = createHash('sha256').update(archive).digest('hex');
        const url = new URL(`api/deployment/daemons/artifacts/${digest}`, main);
        archives.set(url.pathname, archive);
        return {
          url: url.href,
          digest,
          size: Buffer.byteLength(archive),
          grant,
        };
      },
      files: () => readdir(path.join(root, 'archives')),
      root,
    });
  } finally {
    await downloads.stop();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections();
    });
    await rm(home, { recursive: true, force: true });
  }
}

test('shares a verified download when a waiter leaves and lets another digest progress', async () => {
  const release = Promise.withResolvers<void>();
  const fetchArchive = vi.fn((response: ServerResponse, archive: string) => {
    if (archive === 'first archive') {
      response.write(archive.slice(0, 1));
      void release.promise.then(() => response.end(archive.slice(1)));
    } else response.end(archive);
  });
  await archiveDownloads(
    fetchArchive,
    async ({ downloads, transfer, files, root }) => {
      const first = transfer('first archive');
      const second = transfer('second archive');
      const leave = Promise.withResolvers<void>();
      const firstWaiter = Promise.race([
        downloads.prepare(first),
        leave.promise,
      ]);
      const joined = Promise.withResolvers<void>();
      const join = downloads.prepare(first, (state) => {
        if (state === 'reused') joined.resolve();
      });
      try {
        await joined.promise;
        leave.resolve();
        await expect(firstWaiter).resolves.toBeUndefined();
        await expect(downloads.prepare(second)).resolves.toContain(
          second.digest,
        );
        await expect(
          downloads.prepare({ ...first, size: first.size + 1 }),
        ).rejects.toMatchObject({ code: 'DAEMON_ARTIFACT_INVALID' });
        const forged =
          first.grant.split('.')[0] +
          '.' +
          randomBytes(32).toString('base64url');
        await expect(
          downloads.prepare({ ...first, grant: forged }),
        ).rejects.toMatchObject({ code: 'DAEMON_ARTIFACT_ACCESS_DENIED' });
        expect((await files()).filter((file) => file.endsWith('.tmp'))).toEqual(
          [expect.stringMatching(new RegExp(`^${first.digest}\\.`))],
        );
        expect(fetchArchive).toHaveBeenCalledTimes(2);
      } finally {
        release.resolve();
        await Promise.allSettled([firstWaiter, join]);
      }
      const key = `archives/${first.digest}.tar.gz`;
      await expect(join).resolves.toBe(key);
      const cached = vi.fn();
      await expect(downloads.prepare(first, cached)).resolves.toBe(key);
      expect(cached).toHaveBeenCalledWith('cached');
      expect(fetchArchive).toHaveBeenCalledTimes(2);
      await expect(
        downloads.prepare({ ...first, url: first.url + '?other=1' }),
      ).rejects.toThrow('Unexpected Main artifact URL');
      await expect(
        downloads.prepare({
          ...first,
          grant: first.grant.replace(/^\d{13}/, '1000000000000'),
        }),
      ).rejects.toMatchObject({ code: 'DAEMON_ARTIFACT_ACCESS_DENIED' });
      await writeFile(path.join(root, key), 'x'.repeat(first.size));
      await expect(downloads.prepare(first)).resolves.toBe(key);
      expect(fetchArchive).toHaveBeenCalledTimes(3);
      expect(await readFile(path.join(root, key), 'utf8')).toBe(
        'first archive',
      );
      expect((await files()).filter((file) => file.endsWith('.tmp'))).toEqual(
        [],
      );
    },
  );
});

test('requires a fresh authorization after a HEAD timeout or reset without repeating the GET', async () => {
  const release = Promise.withResolvers<void>();
  const timeoutController = new AbortController();
  let checks = 0;
  const fetchArchive = vi.fn((response: ServerResponse, archive: string) => {
    response.write(archive.slice(0, 1));
    void release.promise.then(() => response.end(archive.slice(1)));
  });
  await archiveDownloads(
    fetchArchive,
    async ({ downloads, transfer, files }) => {
      const input = transfer('deployment archive');
      await expect(
        downloads.prepare(input, undefined, 100),
      ).rejects.toMatchObject({
        code: 'DAEMON_ARTIFACT_PREPARING',
      });
      const onProgress = vi.fn();
      const timeout = vi
        .spyOn(AbortSignal, 'timeout')
        .mockReturnValueOnce(timeoutController.signal);
      try {
        await expect(
          downloads.prepare(input, onProgress, 100),
        ).rejects.toMatchObject({
          code: 'DAEMON_ARTIFACT_AUTH_TIMEOUT',
        });
      } finally {
        timeout.mockRestore();
      }
      await expect(
        downloads.prepare(input, onProgress, 100),
      ).rejects.toMatchObject({
        code: 'DAEMON_ARTIFACT_AUTH_UNREACHABLE',
      });
      await expect(
        downloads.prepare(input, onProgress, 100),
      ).rejects.toMatchObject({
        code: 'DAEMON_ARTIFACT_ACCESS_DENIED',
      });
      expect(onProgress).not.toHaveBeenCalled();
      expect(
        (await files()).filter((file) => file.endsWith('.tmp')),
      ).toHaveLength(1);
      const authorized = Promise.withResolvers<void>();
      const ready = downloads.prepare(input, (state) => {
        if (state === 'reused') authorized.resolve();
      });
      try {
        await Promise.race([authorized.promise, ready]);
      } finally {
        release.resolve();
      }
      await expect(ready).resolves.toBe(`archives/${input.digest}.tar.gz`);
      expect(fetchArchive).toHaveBeenCalledOnce();
    },
    undefined,
    (response, archive) => {
      switch (++checks) {
        case 2:
          timeoutController.abort(
            new DOMException('Timed out', 'TimeoutError'),
          );
          return;
        case 3:
          response.destroy();
          return;
        case 4:
          response.writeHead(403).end();
          return;
        default:
          response
            .writeHead(200, { 'Content-Length': Buffer.byteLength(archive) })
            .end();
      }
    },
  );
});

test('reports a detached download failure on the next check and then retries', async () => {
  const fail = Promise.withResolvers<void>();
  const fetchArchive = vi.fn((response: ServerResponse, archive: string) => {
    if (fetchArchive.mock.calls.length > 1) return response.end(archive);
    response.write(archive.slice(0, 1));
    void fail.promise.then(() => response.end('x'.repeat(archive.length - 1)));
  });
  await archiveDownloads(
    fetchArchive,
    async ({ downloads, transfer, files }) => {
      const input = transfer('deployment archive');
      try {
        await expect(
          downloads.prepare(input, undefined, 100),
        ).rejects.toMatchObject({
          code: 'DAEMON_ARTIFACT_PREPARING',
        });
        await expect(
          downloads.prepare(input, undefined, 100),
        ).rejects.toMatchObject({
          code: 'DAEMON_ARTIFACT_PREPARING',
        });
        expect(fetchArchive).toHaveBeenCalledTimes(1);
      } finally {
        fail.resolve();
      }
      await vi.waitFor(async () =>
        expect(downloads.prepare(input, undefined, 100)).rejects.toMatchObject({
          code: 'DAEMON_ARTIFACT_INVALID',
        }),
      );
      expect(await files()).toEqual([]);
      await expect(downloads.prepare(input)).resolves.toBe(
        `archives/${input.digest}.tar.gz`,
      );
      expect(fetchArchive).toHaveBeenCalledTimes(2);
    },
  );
});

test.each([
  ['stall', 'DAEMON_ARTIFACT_DOWNLOAD_STALLED'],
  ['deadline', 'DAEMON_ARTIFACT_DOWNLOAD_DEADLINE'],
  ['disconnect', 'DAEMON_ARTIFACT_DOWNLOAD_FAILED'],
  ['checksum', 'DAEMON_ARTIFACT_INVALID'],
  ['short', 'DAEMON_ARTIFACT_INVALID'],
  ['oversize', 'DAEMON_ARTIFACT_INVALID'],
])(
  'cleans up after a download %s and allows a new attempt',
  async (mode, code) => {
    let gets = 0;
    const closed = Promise.withResolvers<void>();
    const serve = (response: ServerResponse, archive: string) => {
      if (++gets === 2) return response.end(archive);
      response.once('close', closed.resolve);
      switch (mode) {
        case 'stall':
          response.write(archive[0]);
          break;
        case 'deadline': {
          response.write(archive[0]);
          const updates = setInterval(() => response.write(archive[0]), 20);
          response.once('close', () => clearInterval(updates));
          break;
        }
        case 'disconnect':
          response.write(archive[0], () => response.destroy());
          break;
        case 'checksum':
          response.end('x'.repeat(archive.length));
          break;
        case 'short':
          response.end(archive.slice(1));
          break;
        case 'oversize':
          response.end(archive + 'x');
          break;
      }
    };
    await archiveDownloads(
      serve,
      async ({ downloads, transfer, files }) => {
        const input = transfer('deployment archive'.repeat(10));
        await expect(downloads.prepare(input)).rejects.toMatchObject({ code });
        await closed.promise;
        expect(await files()).toEqual([]);
        const key = `archives/${input.digest}.tar.gz`;
        await expect(downloads.prepare(input)).resolves.toBe(key);
        expect(await files()).toEqual([path.basename(key)]);
        expect(gets).toBe(2);
      },
      mode === 'deadline'
        ? { overall: 250, idle: 2000 }
        : { overall: 2000, idle: 250 },
    );
  },
);

test.each([
  [
    'https://main.example.test:8443/main',
    undefined,
    'https://main.example.test:8443/main/',
  ],
  ['https://127.0.0.1:15469/main', true, 'https://127.0.0.1:15469/main/'],
  ['https://127.0.0.1:15469/main', false, 'https://127.0.0.1:15469/main/'],
  [
    'http://192.168.1.10:15469/main',
    undefined,
    'http://192.168.1.10:15469/main/',
  ],
  ['http://127.0.0.1:15469/main', true, 'http://127.0.0.1:15469/main/'],
  ['ftp://127.0.0.1:15469/main', true, null],
  ['https://main.example.test/main?key=x', true, null],
  ['not a URL', undefined, null],
] as const)(
  'reads server.url %s with TLS opt-in %s',
  async (url, allowUntrusted, expected) => {
    const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-config-'));
    try {
      await writeFile(
        path.join(home, 'config.yml'),
        JSON.stringify(newConfig(url, allowUntrusted)),
      );
      if (!expected) {
        await expect(loadSettings(home)).rejects.toThrow(
          'Invalid Daemon config.yml.',
        );
        return;
      }
      expect(await loadSettings(home)).toMatchObject({
        main: new URL(expected),
        allowUntrusted: url.startsWith('https://') && Boolean(allowUntrusted),
        directory: path.join(home, 'host'),
        report: {
          host: appHost.listen,
          port: appHost.port,
          internalAddress: addresses.internal,
          publicAddress: addresses.public,
        },
      });
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  },
);

test('initializes the current config and retains the identity when an original v1 file is renamed', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-config-'));
  try {
    const file = path.join(home, 'config.yml');
    await initialize(home);
    expect(await loadSettings(home)).toMatchObject({
      main: new URL('https://main.example.com/main/'),
      allowUntrusted: false,
      directory: path.join(home, 'hosts/default'),
      report: { host: '127.0.0.1', port: null },
    });
    const url = 'https://main.example.test:8443/main';
    const { type, ...host } = appHost;
    await writeFile(
      file,
      JSON.stringify({
        schemaVersion: 1,
        main: { url },
        node: {
          name: 'Remote',
          type,
          host,
          access: {
            internalAddress: addresses.internal,
            publicAddress: addresses.public,
          },
        },
      }),
    );
    await initialize(home); // init must not overwrite the original file.
    const original = await loadSettings(home);
    expect(original.main.href).toBe(url + '/');
    const identity = {
      nodeId: randomUUID(),
      serverId: randomUUID(),
      credential: randomBytes(32).toString('base64url'),
    };
    await saveIdentity(original, identity);
    await writeFile(file, JSON.stringify(newConfig(url)));
    const renamed = await loadSettings(home);
    expect(renamed).toEqual(original);
    expect(await loadIdentity(renamed)).toEqual(identity);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});

test.each([undefined, '/api/releases'])(
  '%s scopes the untrusted certificate option to Main HTTPS and reuses it on WSS reconnect',
  async (prefix) => {
    const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-tls-'));
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-keyout',
        'test-key.pem',
        '-out',
        'test-cert.pem',
        '-subj',
        '/CN=localhost',
        '-days',
        '1',
      ],
      { cwd: home, stdio: 'ignore' },
    );
    const fixture = (name: string) => readFile(path.join(home, name + '.pem'));
    const server = createServer(
      { key: await fixture('test-key'), cert: await fixture('test-cert') },
      (request, response) => {
        response.writeHead(request.url === '/main/health' ? 204 : 404).end();
      },
    );
    const sockets = new WebSocketServer({
      server,
      path: `/main${prefix ?? '/api/deployment'}/daemons/connect`,
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let disconnect: (() => void) | undefined;
    try {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const listener = server.address() as net.AddressInfo;
      const base = `https://127.0.0.1:${listener.port}/main/`;
      const configFile = path.join(home, 'config.yml');
      await writeFile(configFile, JSON.stringify(newConfig(base)));
      const strict = await loadSettings(home);
      const check = new URL('health', strict.main);
      await expect(mainRequest(strict, check, {})).rejects.toMatchObject({
        code: 'DEPTH_ZERO_SELF_SIGNED_CERT',
      });
      await writeFile(
        configFile,
        JSON.stringify(newConfig(base, true, prefix)),
      );
      const optedIn = await loadSettings(home);
      await expect(
        mainRequest(optedIn, new URL('https://example.test/'), {}),
      ).rejects.toThrow('Unexpected Main request URL');
      const response = await mainRequest(optedIn, check, {});
      expect(response.statusCode).toBe(204);
      response.resume();

      const identity = {
        nodeId: randomUUID(),
        serverId: randomUUID(),
        credential: randomBytes(32).toString('base64url'),
      };
      const daemon = new AppDaemon(optedIn, identity);
      let reports = 0;
      const agents: (string | undefined)[] = [];
      sockets.on('connection', (socket, request) => {
        agents.push(request.headers['user-agent']);
        new DaemonSession(socket, {
          nodeId: identity.nodeId,
          serverId: identity.serverId,
          onMessage(message) {
            if (message.type === 'report' && ++reports === 1)
              socket.terminate();
          },
        });
      });
      disconnect = connectMain(daemon, strict, identity);
      await vi.waitFor(() =>
        expect(warn).toHaveBeenCalledWith(
          'Could not connect to Main. Retrying.',
        ),
      );
      expect(reports).toBe(0);
      disconnect();
      disconnect = connectMain(daemon, optedIn, identity);
      await vi.waitFor(() => expect(reports).toBe(2), { timeout: 5000 });
      expect(agents).toEqual(
        Array(2).fill(`nocobase-daemon/${metadata.version}`),
      );
    } finally {
      disconnect?.();
      warn.mockRestore();
      for (const socket of sockets.clients) socket.terminate();
      await new Promise<void>((resolve) => sockets.close(() => resolve()));
      server.closeAllConnections();
      if (server.listening)
        await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(home, { recursive: true, force: true });
    }
  },
  10_000,
);

test('prepares and saves installer defaults and options without changing an existing Main or identity', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-install-'));
  try {
    const server = 'https://127.0.0.1:15469/main';
    const first = await prepareInstallation(home, {
      apiPrefix: '/api/releases',
      server,
      allowUntrusted: true,
    });
    expect(first.settings).toMatchObject({
      main: new URL(server + '/'),
      allowUntrusted: true,
      directory: path.join(home, 'hosts/default'),
      report: {
        host: '127.0.0.1',
        port: null,
        internalAddress: null,
        publicAddress: null,
      },
    });
    await first.save();
    const identity = {
      nodeId: randomUUID(),
      serverId: randomUUID(),
      credential: randomBytes(32).toString('base64url'),
    };
    await saveIdentity(first.settings, identity);
    const reconnect = await prepareInstallation(home, {
      server,
      allowUntrusted: true,
      name: "Ops 'west'",
      listen: '0.0.0.0',
      port: '13001',
      internal: 'http://127.0.0.1:13001',
      public: '',
    });
    await reconnect.save();
    expect((await loadSettings(home)).apiPrefix).toBe('/api/releases');
    await expect(
      prepareInstallation(home, {
        server,
        allowUntrusted: false,
        apiPrefix: '/../other',
      }),
    ).rejects.toThrow('Invalid Daemon');
    const settings = await loadSettings(home);
    expect(settings.report).toMatchObject({
      name: "Ops 'west'",
      host: '0.0.0.0',
      port: 13001,
      internalAddress: 'http://127.0.0.1:13001',
      publicAddress: null,
    });
    expect(await loadIdentity(settings)).toEqual(identity);
    await expect(
      prepareInstallation(home, {
        server: 'https://other.example.test/main',
        allowUntrusted: false,
      }),
    ).rejects.toThrow('belongs to a different Main');
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});

test.each([undefined, '/api/releases'])(
  '%s registers and downloads artifacts over HTTP and reconnects over WS',
  async (prefix) => {
    const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-http-'));
    const archive = 'a test deployment artifact';
    const digest = createHash('sha256').update(archive).digest('hex');
    const token = randomBytes(32).toString('base64url');
    const identity = {
      nodeId: randomUUID(),
      serverId: randomUUID(),
      credential: randomBytes(32).toString('base64url'),
    };
    const grant = `1796640000000.${token}`;
    const archivePath = `/main${prefix ?? '/api/deployment'}/daemons/artifacts/${digest}`;
    const server = createHttpServer((request, response) => {
      if (
        request.method === 'POST' &&
        request.url ===
          `/main${prefix ?? '/api/deployment'}/daemons/register` &&
        request.headers.authorization === `Bearer ${token}`
      ) {
        request.resume();
        response.writeHead(201).end(JSON.stringify({ data: identity }));
      } else if (
        request.url?.startsWith(
          `/main${prefix ?? '/api/deployment'}/daemon/dist/`,
        )
      ) {
        response.writeHead(503).end();
      } else if (
        request.url === archivePath &&
        request.headers.authorization === `Bearer ${identity.credential}` &&
        request.headers['x-deployment-artifact-token'] === grant
      ) {
        response.setHeader('Content-Length', Buffer.byteLength(archive));
        response.end(archive);
      } else response.writeHead(404).end();
    });
    const sockets = new WebSocketServer({
      server,
      path: `/main${prefix ?? '/api/deployment'}/daemons/connect`,
    });
    let disconnect: (() => void) | undefined;
    try {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const { port } = server.address() as net.AddressInfo;
      await writeFile(
        path.join(home, 'config.yml'),
        JSON.stringify(
          newConfig(`http://127.0.0.1:${port}/main`, false, prefix),
        ),
      );
      const settings = await loadSettings(home);
      expect(await register(settings, token)).toEqual(identity);
      await expect(offeredVersion(settings, identity)).rejects.toThrow(
        'HTTP 503',
      );
      expect(await loadIdentity(settings)).toEqual(identity);
      const transfer = artifactTransferSchema.parse({
        url: new URL(archivePath, settings.main).href,
        size: archive.length,
        digest,
        grant,
      });
      // Main can advertise a different public origin without changing how Daemon connects.
      const downloads = new ArtifactDownloads(settings, identity);
      const archiveKey = await downloads.prepare({
        ...transfer,
        url: `https://public.example.test${archivePath}`,
      });
      expect(
        await readFile(path.join(settings.artifactRoot, archiveKey), 'utf8'),
      ).toBe(archive);
      await expect(
        downloads.prepare({
          ...transfer,
          url: new URL('/unexpected', settings.main).href,
        }),
      ).rejects.toThrow('Unexpected Main artifact URL');
      let reports = 0;
      let reading: NodeResourceReading | undefined;
      sockets.on('connection', (socket, request) => {
        if (request.headers.authorization !== `Bearer ${identity.credential}`) {
          socket.terminate();
          return;
        }
        expect(request.headers[resourceReportHeader]).toBe('1');
        socket.on('message', (raw) => {
          const message = daemonMessageSchema.parse(JSON.parse(raw.toString()));
          if (message.type === 'hello')
            socket.send(
              JSON.stringify({
                type: 'welcome',
                protocolVersion,
                nodeId: identity.nodeId,
                ...(reports > 0 ? { resourceReports: true } : {}),
              }),
            );
          else if (message.type === 'report' && ++reports === 1)
            socket.terminate();
          else if (message.type === 'resources') reading = message.reading;
        });
      });
      await mkdir(path.join(settings.home, 'operations'));
      disconnect = connectMain(
        new AppDaemon(settings, identity),
        settings,
        identity,
      );
      await vi.waitFor(
        () => {
          expect(reports).toBe(2);
          // This Daemon has no Host directory, so statfs fails independently.
          expect(reading).toMatchObject({
            sampledAt: expect.any(String),
            cpuPercent: expect.any(Number),
            memory: {
              totalBytes: expect.any(Number),
              availableBytes: expect.any(Number),
            },
            disk: null,
            loadAverage: {
              one: expect.any(Number),
              five: expect.any(Number),
              fifteen: expect.any(Number),
            },
          });
        },
        { timeout: 5000 },
      );
    } finally {
      disconnect?.();
      for (const socket of sockets.clients) socket.terminate();
      await new Promise<void>((resolve) => sockets.close(() => resolve()));
      server.closeAllConnections();
      if (server.listening)
        await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(home, { recursive: true, force: true });
    }
  },
  10_000,
);

test('reports each volume on connection and refreshes storage without following links', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-storage-'));
  const settings = testSettings(home);
  const nodeId = randomUUID();
  const identity = {
    nodeId,
    serverId: nodeId,
    credential: randomBytes(32).toString('base64url'),
  };
  const volumes = path.join(settings.directory, 'volumes');
  const first = path.join(volumes, 'first', 'storage');
  const second = path.join(volumes, 'second', 'storage');
  const sockets = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  let disconnect: (() => void) | undefined;
  try {
    await once(sockets, 'listening');
    const { port } = sockets.address() as net.AddressInfo;
    settings.main = new URL(`http://127.0.0.1:${port}/main/`);
    await mkdir(path.join(home, 'operations'));
    await mkdir(path.join(first, 'uploads'), { recursive: true });
    await mkdir(second, { recursive: true });
    await mkdir(path.join(volumes, 'unavailable'));
    await writeFile(path.join(first, 'db.sqlite'), Buffer.alloc(4096));
    await writeFile(path.join(first, 'uploads', 'doc'), 'abc');
    await writeFile(path.join(volumes, 'second', 'config.yml'), 'ignored');
    await symlink(first, path.join(second, 'link'), 'dir');
    await symlink(first, path.join(volumes, 'unavailable', 'storage'), 'dir');
    const reports: InstanceStorageReport[] = [];
    const updates: string[] = [];
    sockets.on('connection', (socket, request) => {
      expect(request.headers[updateReportHeader]).toBe('1');
      expect(request.headers[storageReportHeader]).toBe('1');
      socket.on('message', (raw) => {
        const message = daemonMessageSchema.parse(JSON.parse(raw.toString()));
        if (message.type === 'hello')
          socket.send(
            JSON.stringify({
              type: 'welcome',
              protocolVersion,
              nodeId,
              storageReports: true,
              updateReports: true,
            }),
          );
        if (message.type === 'update') updates.push(message.autoUpdate.mode);
        if (message.type === 'storage') reports.push(message.reading);
      });
    });
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    disconnect = connectMain(
      new AppDaemon(settings, identity),
      settings,
      identity,
    );
    await vi.waitFor(() =>
      expect(reports[0]?.bytesByApp).toEqual({ first: 4099, second: 0 }),
    );
    expect(updates).toEqual(['unavailable']);
    await rm(path.join(first, 'db.sqlite'));
    await writeFile(path.join(second, 'file'), 'abcde');
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    await vi.waitFor(() =>
      expect(reports[1]?.bytesByApp).toEqual({ first: 3, second: 5 }),
    );
  } finally {
    disconnect?.();
    vi.useRealTimers();
    for (const socket of sockets.clients) socket.terminate();
    await new Promise<void>((resolve) => sockets.close(() => resolve()));
    await rm(home, { recursive: true, force: true });
  }
});

test('validates local five-field schedules and preserves custom updates on setup', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'app-daemon-cron-'));
  try {
    await initialize(home);
    const file = path.join(home, 'config.yml');
    const config = await readFile(file, 'utf8');
    for (const cron of [
      '0 0 2 * * *',
      '@reboot',
      '61 * * * *',
      '* * * *',
      '0 2 30 2 *',
    ]) {
      await writeFile(file, config + 'update: ' + JSON.stringify({ cron }));
      await expect(loadSettings(home)).rejects.toThrow('update.cron');
    }
    expect(() => updatePolicy({ timeZone: 'Mars/Orbit' })).toThrow(
      'update.timeZone',
    );
    const update = { cron: '30 3 * * 0', timeZone: 'Asia/Shanghai' };
    await writeFile(file, config + 'update: ' + JSON.stringify(update));
    const setup = await prepareInstallation(home, {
      server: 'https://main.example.com/main',
      allowUntrusted: false,
    });
    await setup.save();
    expect((await loadSettings(home)).update).toEqual({
      ...update,
      auto: 'cron',
    });
    expect(utcOffset(update.timeZone)).toBe('+08:00');
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});
test('staggers Cron from the scheduled time in the node zone and skips missing spring hours', () => {
  const now = Date.parse('2026-03-08T05:00:00Z');
  const policy = updatePolicy({ timeZone: 'America/New_York' });
  const trigger = Date.parse('2026-03-09T06:00:00Z');
  const attempt = nextAttempt(policy, 'first', now)!;
  expect(attempt.at).toBeGreaterThanOrEqual(trigger);
  expect(attempt.at).toBeLessThan(trigger + 3600000);
  expect(attempt.deadline).toBe(trigger + 7200000);
  expect(nextAttempt(policy, 'first', now + 1000)).toEqual(attempt);
  expect(nextAttempt(policy, 'second', now)).not.toEqual(attempt);
  const immediate = nextAttempt(
    updatePolicy({ auto: 'immediate', cron: 'ignored' }),
    'first',
    now,
  )!;
  expect(immediate.at - now).toBeGreaterThanOrEqual(0);
  expect(immediate.at - now).toBeLessThanOrEqual(600000);
  expect(
    nextAttempt(updatePolicy({ auto: 'off' }), 'first', now),
  ).toBeUndefined();
});

test('checks on welcome only, defers locally until the Cron deadline and skips failed releases', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'daemon-updates-'));
  const settings = {
    ...testSettings(home),
    update: updatePolicy({ timeZone: 'UTC' }),
  };
  const nodeId = randomUUID();
  const identity = {
    nodeId,
    serverId: nodeId,
    credential: randomBytes(32).toString('base64url'),
  };
  const detect = vi.spyOn(installer, 'detectInstallation').mockReturnValue({
    version: '1.0.0',
    prefix: home,
    mode: 'runner',
    versionDir: home,
    current: home,
  });
  const check = vi.spyOn(updates, 'offeredVersion').mockResolvedValue('1.1.0');
  const busy = vi.fn(async () => true);
  const controller = new AbortController();
  const scheduler = new DaemonUpdates(settings, identity, busy);
  try {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T01:00:00Z'));
    await scheduler.welcome(() => {}, controller.signal);
    const due = Date.parse(scheduler.report().autoUpdate.nextAttemptAt!);
    await vi.advanceTimersByTimeAsync(due - Date.now() + 300000);
    expect(busy).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(
      Date.parse('2026-12-10T04:00:00Z') - Date.now(),
    );
    expect(scheduler.report().autoUpdate.nextAttemptAt).toMatch(
      /^2026-12-11T02:/,
    );
    expect(check).toHaveBeenCalledOnce();
    controller.abort();
    await updates.saveUpdateState(home, {
      activity: null,
      skippedVersion: '1.1.0',
    });
    const restarted = new DaemonUpdates(settings, identity, busy);
    await restarted.open();
    await restarted.welcome(() => {}, new AbortController().signal);
    expect(restarted.report().autoUpdate.nextAttemptAt).toBeNull();
    expect(check).toHaveBeenCalledTimes(2);
    check.mockResolvedValue('1.2.0');
    await restarted.welcome(() => {}, new AbortController().signal);
    expect(restarted.report().autoUpdate.nextAttemptAt).toBeTruthy();
    restarted.stop();
  } finally {
    scheduler.stop();
    detect.mockRestore();
    check.mockRestore();
    vi.useRealTimers();
    await rm(home, { recursive: true, force: true });
  }
});

test.each([undefined, '/api/releases'])(
  '%s verifies the download before stopping and restores the previous launcher on startup failure',
  async (prefix) => {
    const home = await mkdtemp(path.join(tmpdir(), 'daemon-rollback-'));
    const settings = testSettings(home);
    settings.apiPrefix = prefix;
    const nodeId = randomUUID();
    const identity = {
      nodeId,
      serverId: nodeId,
      credential: randomBytes(32).toString('base64url'),
    };
    const archive = Buffer.from('test archive');
    const artifact = {
      product: 'nocobase-daemon',
      version: '1.1.0',
      channel: 'stable',
      target: 'linux-x64',
      url: (prefix ?? '/api/deployment') + '/daemon/dist/test.tar.gz',
      sha256: '0'.repeat(64),
      size: archive.length,
    };
    const server = createHttpServer((request, response) => {
      response.end(
        request.url === '/main' + artifact.url
          ? archive
          : JSON.stringify({ data: artifact }),
      );
    });
    const control = vi
      .spyOn(localControl, 'control')
      .mockResolvedValue({ running: true, hostReady: true, port: 8123 });
    try {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const { port } = server.address() as net.AddressInfo;
      settings.main = new URL(`http://127.0.0.1:${port}/main/`);
      // Use the installer's already-unpacked versions, without replacing the test process's Node.
      for (const version of ['1.0.0', '1.1.0']) {
        const bin = path.join(home, 'versions', version, 'bin');
        await mkdir(bin, { recursive: true });
        await writeFile(path.join(bin, 'node'), '');
        await writeFile(
          path.join(bin, artifact.product),
          '#!/bin/sh\nexit ' + (version === '1.0.0' ? 0 : 1) + '\n',
          { mode: 0o700 },
        );
      }
      const current = path.join(home, 'current');
      await symlink('versions/1.0.0', current);
      const entry = pathToFileURL(
        path.join(home, 'versions/1.0.0/dist/cli.js'),
      ).href;
      const install = () =>
        updates.update(settings, identity, entry, false, 'auto');
      await expect(install()).rejects.toThrow('SHA-256');
      expect(control).not.toHaveBeenCalledWith(home, 'stop');
      expect((await updates.readUpdateState(home)).activity?.code).toBe(
        'DAEMON_DOWNLOAD_FAILED',
      );
      artifact.sha256 = installer.sha256Of(archive);
      await expect(install()).rejects.toThrow();
      expect(await installer.currentVersion({ current })).toBe('1.0.0');
      expect(await updates.readUpdateState(home)).toMatchObject({
        activity: {
          status: 'failed',
          code: 'DAEMON_HOST_START_FAILED',
          trigger: 'auto',
        },
        skippedVersion: '1.1.0',
      });
      control.mockClear();
      await install();
      expect(control).not.toHaveBeenCalled();
    } finally {
      control.mockRestore();
      server.close();
      await rm(home, { recursive: true, force: true });
    }
  },
);
