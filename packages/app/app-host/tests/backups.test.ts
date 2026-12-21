/**
 * Backups and restores on a managed Host, through its child process and IPC channel, with a stand-in for a release's
 * `backup` commands (`fixtures/backup-cli.mjs`): what the Host runs and with which environment, how it answers a
 * repeated or concurrent operation, a restore refused before the App stops, a failure with the command's code and
 * report, a release without the commands, and a Host killed while a backup runs or after a restore put the data back.
 * Each case takes the backups it needs. `backup-integration.test.ts` runs the same against a real release.
 */
import { createHash } from 'node:crypto';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { c as createTar } from 'tar';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type {
  ArtifactReference,
  HostDeploymentSpec,
  HostManagementService,
  HostScope,
  HostStatus,
} from '../src/index.ts';
import { createAppHost } from '../src/index.ts';
import type { OperationLog } from '../src/management/operation-log.ts';
import { MemoryOperationLog } from '../src/management/operation-log.ts';
import { AppHostSupervisor } from '../src/supervisor.ts';
import { HostBackups, isComplete } from '../src/management/backups.ts';
import type { ManagedReconciler } from '../src/management/managed-reconciler.ts';
import type { AppRuntimeRegistry } from '../src/app-registry.ts';

// Only Vitest's in-memory Hosts see this replacement. The supervised Host loads
// the real runner in its own process, including for all crash and IPC checks.
vi.mock(import('../src/management/app-command.ts'), async (original) => {
  const { InProcessCommandRunner } = await original();
  const { backupCommand } = await import('./fixtures/backup-cli.mjs');
  return {
    InProcessCommandRunner: class extends InProcessCommandRunner {
      constructor(
        ...args: ConstructorParameters<typeof InProcessCommandRunner>
      ) {
        super(...args);
        const [definition, directory] = args;
        if (definition.env?.BACKUP_CLI_INLINE !== '1') return;
        this.run = async (command) => {
          await mkdir(directory, { recursive: true });
          return backupCommand(command, {
            ...definition.env,
            APP_STORAGE_DIR: definition.dataDir,
            APP_CONFIG_FILE: definition.configPath,
          });
        };
      }
    },
  };
});

const scope: HostScope = { id: 'backups' };

let root: string;
let volumesDir: string;
let supervisor: AppHostSupervisor;
let host: HostManagementService;
let withCli: ArtifactReference;
let withoutCli: ArtifactReference;
let otherCli: ArtifactReference;
let log: string;

async function artifact(
  artifactDir: string,
  name: string,
  cli: boolean,
): Promise<ArtifactReference> {
  const source = path.join(root, 'sources', name);
  await cp(
    fileURLToPath(new URL('../fixtures/app-dist/demo', import.meta.url)),
    source,
    { recursive: true },
  );
  if (cli) {
    // Its server waits while `$DEMO_START_HOLD` exists, having written `$DEMO_START_MARK`: a deployment held there.
    // It fails to start while `$DEMO_START_FAIL` exists, and it checks and takes published configuration.
    const server = path.join(source, 'dist', 'server');
    await rename(
      path.join(server, 'embedded.js'),
      path.join(server, 'embedded-base.js'),
    );
    await writeFile(
      path.join(server, 'embedded.js'),
      [
        "import { existsSync, writeFileSync } from 'node:fs';",
        "import { createServer as base } from './embedded-base.js';",
        `// ${name}`,
        'export async function createServer(scope) {',
        '  const hold = scope.env?.DEMO_START_HOLD;',
        '  if (hold && existsSync(hold)) {',
        "    writeFileSync(scope.env.DEMO_START_MARK, '');",
        '    while (existsSync(hold)) await new Promise((resolve) => setTimeout(resolve, 20));',
        '  }',
        '  const fail = scope.env?.DEMO_START_FAIL;',
        "  if (fail && existsSync(fail)) throw new Error('The demo App was told not to start');",
        '  const app = await base(scope);',
        '  const preview = async () => ({ desired: {}, issues: [], applied: [], pendingRestart: [], pendingRestartAll: [], shadowed: [] });',
        '  return { ...app, config: { preview, reload: async () => ({ changedNamespaces: [] }) } };',
        '}',
        '',
      ].join('\n'),
    );
    await mkdir(path.join(source, 'dist', 'cli'), { recursive: true });
    await cp(
      fileURLToPath(new URL('./fixtures/backup-cli.mjs', import.meta.url)),
      path.join(source, 'dist', 'cli', 'backup-cli.mjs'),
    );
    await writeFile(
      path.join(source, 'dist', 'cli', 'index.js'),
      [
        "import { backupCommand } from './backup-cli.mjs';",
        'const result = await backupCommand(process.argv.slice(2), process.env);',
        'process.stdout.write(result.stdout);',
        'process.exitCode = result.exitCode;',
      ].join('\n'),
    );
  }
  const key = `${name}.tar.gz`;
  const file = path.join(artifactDir, key);
  await createTar({ cwd: source, file, gzip: true }, ['.']);
  const checksum = createHash('sha256')
    .update(await readFile(file))
    .digest('hex');
  return { key, appId: 'demo', version: '0.0.1', checksum };
}

function spec(
  operationId: string,
  release: ArtifactReference,
  env: Record<string, string> = {},
): HostDeploymentSpec {
  return {
    id: 'demo',
    appId: 'demo',
    operationId,
    scope,
    artifact: release,
    desiredState: 'running',
    backend: 'in-process',
    activation: 'eager',
    config: {
      provider: 'file',
      content: 'demo: true\n',
      revision: operationId,
    },
    env: { BACKUP_CLI_LOG: log, ...env },
  };
}

async function startSupervisor(): Promise<void> {
  supervisor = AppHostSupervisor.create({
    // Restarts launch the same Host source in fresh processes. Keep compiled code local to this suite.
    env: {
      set: {
        NODE_ENV: 'development',
        NODE_COMPILE_CACHE: path.join(root, 'compile-cache'),
      },
    },
    mode: 'managed',
    driver: 'node',
    entrypoint: fileURLToPath(
      new URL('./fixtures/managed-host.mjs', import.meta.url),
    ),
    appRevisionsDir: path.join(root, 'revisions'),
    appVolumesDir: volumesDir,
    configPath: path.join(root, 'host.json'),
    startTimeoutMs: 20_000,
    autoRestart: false,
  });
  host = await supervisor.getManagementClient();
}

async function data(value?: string, directory = volumesDir): Promise<string> {
  const file = path.join(directory, 'demo', 'storage', 'data.txt');
  if (value !== undefined) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, value);
  }
  return await readFile(file, 'utf8');
}

async function commands(file = log): Promise<string[]> {
  const text = await readFile(file, 'utf8').catch(() => '');
  await writeFile(file, '');
  return text.split('\n').filter(Boolean);
}

async function waitFor(
  predicate: () => Promise<boolean> | boolean,
  timeoutMs = 20_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!(await predicate())) {
    if (Date.now() > deadline) throw new Error('Condition was not met in time');
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

it('accepts only complete local disks and remote references for files-only backups', () => {
  const manifest = {
    connections: [],
    disks: [{ mode: 'reference', driver: 'oss' }],
    limitations: [],
  };
  expect(isComplete(manifest)).toBe(false);
  expect(isComplete(manifest, true)).toBe(true);
  expect(
    isComplete(
      { ...manifest, disks: [{ mode: 'excluded', driver: 'fs' }] },
      true,
    ),
  ).toBe(false);
  expect(
    isComplete({ ...manifest, connections: [{ mode: 'dump' }] }, true),
  ).toBe(false);
  expect(isComplete({ ...manifest, limitations: ['incomplete'] }, true)).toBe(
    false,
  );
});

// Each policy case gets its own deployment, operation log and backup volume.
// Only the immutable application artifacts are reused.
function policyHost(directory: string) {
  const volumes = path.join(directory, 'volumes');
  const commandLog = path.join(directory, 'commands.log');
  const instance = createAppHost({
    mode: 'managed',
    appRevisionsDir: path.join(directory, 'revisions'),
    appVolumesDir: volumes,
    artifact: {
      driver: 'fs',
      location: path.join(root, 'artifacts'),
      visibility: 'private',
    },
    operations: new MemoryOperationLog(),
    evictionIntervalMs: 0,
  });
  return {
    instance,
    host: instance.management,
    volumesDir: volumes,
    commands: () => commands(commandLog),
    data: (value?: string) => data(value, volumes),
    running: () => running(instance.management),
    archive: (id: string) => archive(id, volumes),
    spec: (
      id: string,
      release: ArtifactReference,
      env?: Record<string, string>,
    ) =>
      spec(id, release, {
        ...env,
        BACKUP_CLI_LOG: commandLog,
        BACKUP_CLI_INLINE: '1',
      }),
  };
}

const policy = it.extend<{ local: ReturnType<typeof policyHost> }>({
  local: async ({ task }, use) => {
    const directory = await mkdtemp(path.join(root, 'policy-'));
    // Copy only verified releases, never a catalog selection or an active deployment.
    for (const { checksum } of [withCli, otherCli]) {
      const revision = path.join('revisions', 'demo', checksum);
      await cp(
        path.join(root, 'expanded', revision),
        path.join(directory, revision),
        { recursive: true },
      );
    }
    const local = policyHost(directory);
    try {
      await local.data(task.id);
      await use(local);
    } finally {
      await local.instance.close('test cleanup');
      await rm(directory, { recursive: true, force: true });
    }
  },
});

describe('backups on a managed Host', () => {
  beforeAll(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'app-host-backups-'));
    volumesDir = path.join(root, 'volumes');
    log = path.join(root, 'commands.log');
    const artifactDir = path.join(root, 'artifacts');
    await mkdir(artifactDir, { recursive: true });
    withCli = await artifact(artifactDir, 'with-cli', true);
    withoutCli = await artifact(artifactDir, 'without-cli', false);
    otherCli = await artifact(artifactDir, 'other-cli', true);
    await writeFile(
      path.join(root, 'host.json'),
      JSON.stringify({
        host: {
          mode: 'managed',
          server: { host: '127.0.0.1', port: 0 },
          artifact: {
            driver: 'fs',
            location: artifactDir,
            visibility: 'private',
          },
          appRevisionsDir: path.join(root, 'revisions'),
          appVolumesDir: volumesDir,
          controlDir: path.join(root, 'control'),
          logging: { file: { directory: path.join(root, 'host-logs') } },
        },
      }),
    );
    // Expand the two immutable releases once instead of forking artifact workers per case.
    const cache = policyHost(path.join(root, 'expanded'));
    try {
      for (const release of [withCli, otherCli]) {
        await (await cache.instance.artifactResolver.resolve(release)).commit();
      }
    } finally {
      await cache.instance.close('test cleanup');
    }
    await startSupervisor();
  }, 60_000);

  afterAll(async () => {
    await supervisor?.shutdown();
    if (root) await rm(root, { recursive: true, force: true });
  }, 60_000);

  it('backs an App up with its own release, configuration and environment, once per operation', async () => {
    await host.applyDeployment(spec('create-d', withCli));
    await data('first');
    await commands();

    const backup = await host.createBackup!('demo', {
      operationId: 'create-b',
      scope,
    });
    expect(backup).toMatchObject({
      backupId: 'create-b',
      appId: 'demo',
      version: '0.0.1',
      artifact: withCli.checksum,
      complete: true,
      manifest: { connections: [{ name: 'main', mode: 'dump' }] },
    });
    expect(backup).not.toHaveProperty('location');
    expect(backup.sha256).toMatch(/^[0-9a-f]{64}$/);
    // create, then verify against the App, then inspect; each with the App's configuration file.
    expect(await commands()).toEqual([
      'backup create demo: true',
      'backup verify demo: true',
      'backup inspect demo: true',
    ]);
    await expect(stat(archive('create-b'))).resolves.toBeTruthy();

    // The same operation answers its result without running anything.
    await expect(
      host.createBackup!('demo', { operationId: 'create-b', scope }),
    ).resolves.toEqual(backup);
    expect(await commands()).toEqual([]);
    await expect(
      host.getOperation('create-b', { scope }),
    ).resolves.toMatchObject({
      kind: 'backup',
      state: 'succeeded',
      appId: 'demo',
      result: backup,
    });
  });

  policy(
    'keeps files-only backups separate from full backups across creation, restore and retries',
    async ({ local: { host, spec, commands, data, running } }) => {
      await host.applyDeployment(
        spec('files-d', withCli, {
          BACKUP_CLI_MANIFEST: JSON.stringify({
            disks: [
              { name: 'local', mode: 'files' },
              { name: 'remote', driver: 's3', mode: 'reference' },
            ],
          }),
        }),
      );
      await data('original');
      await commands();
      const create = { operationId: 'files-b', scope, filesOnly: true };
      const backup = await host.createBackup!('demo', create);
      expect(backup).toMatchObject({
        filesOnly: true,
        complete: true,
        manifest: { connections: [] },
      });
      await expect(
        host.createBackup!('demo', { ...create, filesOnly: false }),
      ).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
      await data('later');
      const restore = {
        scope,
        backupId: backup.backupId,
        deployment: spec('files-r', withCli),
        operationId: 'files-r',
      };
      await expect(
        host.restoreBackup!('demo', { ...restore, operationId: 'full-r' }),
      ).rejects.toMatchObject({ code: 'BACKUP_INCOMPLETE' });
      expect(await running()).toBe(true);
      const result = await host.restoreBackup!('demo', {
        ...restore,
        filesOnly: true,
      });
      expect(result.restore).toMatchObject({ connections: [] });
      expect(await data()).toBe('original');
      await expect(host.restoreBackup!('demo', restore)).rejects.toMatchObject({
        code: 'OPERATION_CONFLICT',
      });
      expect(await commands()).toEqual([
        'backup create --files-only demo: true',
        'backup verify --files-only demo: true',
        'backup inspect demo: true',
        'backup verify --files-only demo: true',
        'backup restore --files-only demo: true',
      ]);
    },
  );

  it('restores only the files of a complete backup, verifying it against the databases first', async () => {
    await host.applyDeployment(spec('whole-d', withCli));
    await data('original');
    const backup = await host.createBackup!('demo', {
      operationId: 'whole-b',
      scope,
    });
    expect(backup).not.toHaveProperty('filesOnly');
    await data('later');
    await commands();
    const result = await host.restoreBackup!('demo', {
      scope,
      backupId: backup.backupId,
      deployment: spec('whole-r', withCli),
      operationId: 'whole-r',
      filesOnly: true,
    });
    expect(result.restore).toMatchObject({
      connections: [{ name: 'main', status: 'skipped' }],
    });
    expect(await data()).toBe('original');
    expect(await commands()).toEqual([
      'backup verify demo: true',
      'backup restore --files-only demo: true',
    ]);
  });

  it('backs an App up with the configuration published since it was deployed, and restores it only with that one', async () => {
    const hold = path.join(root, 'config-hold');
    const deployment = spec('config-d', withCli, {
      BACKUP_CLI_HOLD: hold,
      BACKUP_CLI_HOLD_COMMAND: 'create',
    });
    await host.applyDeployment({
      ...deployment,
      config: { provider: 'file', content: 'demo: A\n', revision: 'config-d' },
    });
    await host.publishAppConfig('demo', 'demo: B\n', { revision: 'config-e' });
    await commands();

    // Revision config-f is published while the backup runs: the backup keeps the configuration it started with, and
    // its record names that configuration's revision, not the deployment's the file is named after.
    await writeFile(hold, '');
    const backup = host.createBackup!('demo', {
      operationId: 'config-b',
      scope,
    });
    await waitFor(async () =>
      (await readFile(log, 'utf8')).includes('backup create'),
    );
    await expect(
      host.publishAppConfig('demo', 'demo: C\n', { revision: 'config-f' }),
    ).resolves.toMatchObject({ ok: true });
    await rm(hold);
    await expect(backup).resolves.toMatchObject({ configRevision: 'config-e' });
    expect(await commands()).toEqual([
      'backup create demo: B',
      'backup verify demo: B',
      'backup inspect demo: B',
    ]);
    await expect(
      readFile(
        path.join(volumesDir, 'demo', 'configs', 'config.config-d.yml'),
        'utf8',
      ),
    ).resolves.toBe('demo: C\n');
    await expect(
      readdir(path.join(volumesDir, 'demo', 'preflight')),
    ).resolves.toEqual([]);

    // Restored with other configuration, the data would not match it: refused while the App still runs.
    await expect(
      host.restoreBackup!('demo', {
        operationId: 'config-r',
        scope,
        backupId: 'config-b',
        deployment: {
          ...spec('config-r', withCli),
          config: {
            provider: 'file',
            content: 'demo: C\n',
            revision: 'config-f',
          },
        },
      }),
    ).rejects.toMatchObject({ code: 'BACKUP_CONFIG_MISMATCH' });
    expect(await commands()).toEqual(['backup verify demo: C']);
    expect(await running()).toBe(true);

    // Restored with the same deployment revision and the backup's configuration: config-f, published since under
    // that revision, is not kept. The check, the restore command and the App deployed afterwards all read B.
    const file = path.join(
      volumesDir,
      'demo',
      'configs',
      'config.config-d.yml',
    );
    await expect(
      host.restoreBackup!('demo', {
        operationId: 'config-r2',
        scope,
        backupId: 'config-b',
        deployment: {
          ...deployment,
          config: {
            provider: 'file',
            content: 'demo: B\n',
            revision: 'config-d',
          },
        },
      }),
    ).resolves.toMatchObject({ status: expect.anything() });
    expect(await commands()).toEqual([
      'backup verify demo: B',
      'backup restore demo: B',
    ]);
    await expect(readFile(file, 'utf8')).resolves.toBe('demo: B\n');
    await expect(
      readFile(path.join(root, 'revisions', 'demo', 'config-published.json')),
    ).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await running()).toBe(true);

    // A deployment that names a file is checked the same way before the App stops.
    const named = path.join(root, 'named-config.yml');
    const restoreHold = path.join(root, 'restore-hold');
    const byPath = {
      ...deployment,
      env: {
        ...deployment.env,
        BACKUP_CLI_HOLD: restoreHold,
        BACKUP_CLI_HOLD_COMMAND: 'restore',
      },
      config: { provider: 'file' as const, path: named },
    };
    await writeFile(named, 'demo: C\n');
    await expect(
      host.restoreBackup!('demo', {
        operationId: 'config-r3',
        scope,
        backupId: 'config-b',
        deployment: byPath,
      }),
    ).rejects.toMatchObject({ code: 'BACKUP_CONFIG_MISMATCH' });
    expect(await commands()).toEqual(['backup verify demo: C']);
    expect(await running()).toBe(true);

    // The file is read once when it is checked: changed to C while the restore command runs, the command and the App
    // started afterwards still have B.
    await writeFile(named, 'demo: B\n');
    await writeFile(restoreHold, '');
    const pathRestore = host.restoreBackup!('demo', {
      operationId: 'config-r4',
      scope,
      backupId: 'config-b',
      deployment: byPath,
    });
    await waitFor(async () =>
      (await readFile(log, 'utf8')).includes('backup restore'),
    );
    await writeFile(named, 'demo: C\n');
    await rm(restoreHold);
    await pathRestore;
    expect(await commands()).toEqual([
      'backup verify demo: B',
      'backup restore demo: B',
    ]);
    expect(await running()).toBe(true);
    await expect(readFile(file, 'utf8')).resolves.toBe('demo: B\n');
    const after = await host.createBackup!('demo', {
      operationId: 'config-b2',
      scope,
    });
    expect(after.configSha256).toBe(
      createHash('sha256').update('demo: B\n').digest('hex'),
    );
    expect(await commands()).toEqual([
      'backup create demo: B',
      'backup verify demo: B',
      'backup inspect demo: B',
    ]);
  });

  policy(
    'checks a restore with its own copy of the configuration, so a refusal leaves the published one',
    async ({ local: { host, spec, commands, running, volumesDir } }) => {
      const config = (content: string) => ({
        provider: 'file' as const,
        content,
        revision: 'iso-d',
      });
      await host.applyDeployment({
        ...spec('iso-d', withCli),
        config: config('demo: A\n'),
      });
      await host.publishAppConfig('demo', 'demo: B\n');
      await host.createBackup!('demo', { operationId: 'iso-b', scope });
      await commands();
      const file = path.join(volumesDir, 'demo', 'configs', 'config.iso-d.yml');

      await expect(
        host.restoreBackup!('demo', {
          operationId: 'iso-r',
          scope,
          backupId: 'iso-b',
          sha256: '0'.repeat(64),
          deployment: {
            ...spec('iso-r', withCli),
            config: config('demo: A\n'),
          },
        }),
      ).rejects.toMatchObject({ code: 'BACKUP_DIGEST_MISMATCH' });
      // The check ran with the deployment's configuration, written elsewhere and removed again.
      expect(await commands()).toEqual(['backup verify demo: A']);
      await expect(readFile(file, 'utf8')).resolves.toBe('demo: B\n');
      await expect(
        readdir(path.join(volumesDir, 'demo', 'preflight')),
      ).resolves.toEqual([]);
      expect(await running()).toBe(true);
      await host.createBackup!('demo', { operationId: 'iso-b2', scope });
      expect(await commands()).toEqual([
        'backup create demo: B',
        'backup verify demo: B',
        'backup inspect demo: B',
      ]);
    },
  );

  it('runs one operation once when it is asked for twice at the same time, and refuses its ID for anything else', async () => {
    await host.applyDeployment(spec('twice-d', withCli));
    await data('before');
    await host.createBackup!('demo', { operationId: 'twice-b', scope });
    await data('after');
    await commands();

    const restore = () =>
      host.restoreBackup!('demo', {
        operationId: 'twice-r',
        scope,
        backupId: 'twice-b',
        deployment: spec('twice-r', withCli),
      });
    const [first, second] = await Promise.all([restore(), restore()]);
    expect(second).toEqual(first);
    expect(
      (await commands()).filter((line) => line.startsWith('backup restore')),
    ).toHaveLength(1);
    expect(await data()).toBe('before');

    // The same ID for another kind of operation or another App is refused, under way or recorded.
    await expect(
      host.createBackup!('demo', { operationId: 'twice-r', scope }),
    ).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
    await expect(
      host.applyDeployment(spec('twice-b', withCli)),
    ).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
    await host.applyDeployment(
      spec('twice-d2', withCli, { BACKUP_CLI_HOLD: path.join(root, 'hold') }),
    );
    await writeFile(path.join(root, 'hold'), '');
    const held = host.createBackup!('demo', {
      operationId: 'twice-held',
      scope,
    });
    await waitFor(async () =>
      (await readFile(log, 'utf8')).includes('backup create'),
    );
    await expect(
      host.restoreBackup!('demo', {
        operationId: 'twice-held',
        scope,
        backupId: 'twice-b',
        deployment: spec('twice-held', withCli),
      }),
    ).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
    await rm(path.join(root, 'hold'));
    await expect(held).resolves.toMatchObject({ backupId: 'twice-held' });
  });

  policy(
    'refuses a restore it cannot finish before it stops the App',
    async ({ local: { host, spec, commands, data, archive, running } }) => {
      await host.applyDeployment(spec('refuse-d', withCli));
      await data('kept');
      const backup = await host.createBackup!('demo', {
        operationId: 'refuse-b',
        scope,
      });
      await host.applyDeployment(
        spec('refuse-partial-d', withCli, {
          BACKUP_CLI_MANIFEST: JSON.stringify({
            connections: [{ name: 'main', mode: 'recovery-point' }],
            limitations: ['main is restored from an external recovery point'],
          }),
        }),
      );
      await expect(
        host.createBackup!('demo', { operationId: 'refuse-partial', scope }),
      ).resolves.toMatchObject({ complete: false });
      await host.applyDeployment(spec('refuse-d2', withCli));
      await data('changed');
      await commands();

      const refusals: [
        string,
        Partial<Parameters<typeof restore>[0]>,
        string,
      ][] = [
        ['incomplete', { backupId: 'refuse-partial' }, 'BACKUP_INCOMPLETE'],
        [
          'other-release',
          { deployment: spec('other-release', otherCli) },
          'BACKUP_ARTIFACT_MISMATCH',
        ],
        ['digest', { sha256: '0'.repeat(64) }, 'BACKUP_DIGEST_MISMATCH'],
        ['missing', { backupId: 'refuse-none' }, 'BACKUP_NOT_FOUND'],
      ];
      function restore(options: {
        operationId: string;
        backupId?: string;
        sha256?: string;
        deployment?: HostDeploymentSpec;
      }) {
        return host.restoreBackup!('demo', {
          scope,
          backupId: backup.backupId,
          deployment: spec(options.operationId, withCli),
          ...options,
        });
      }
      for (const [operationId, options, code] of refusals) {
        await expect(
          restore({ operationId, ...options }),
        ).rejects.toMatchObject({
          code,
        });
        expect(await running()).toBe(true);
      }
      // A missing archive is found by verify, also while the App runs.
      await rm(archive('refuse-b'));
      await expect(restore({ operationId: 'gone' })).rejects.toMatchObject({
        code: 'BACKUP_ARCHIVE_NOT_FOUND',
      });
      expect(await running()).toBe(true);
      expect(
        (await commands()).filter((line) => line.startsWith('backup restore')),
      ).toEqual([]);
      expect(await data()).toBe('changed');
    },
  );

  it('restores a backup with the given deployment and starts the App', async () => {
    await host.applyDeployment(spec('restore-d', withCli));
    await data('first');
    await host.createBackup!('demo', { operationId: 'restore-b', scope });
    await data('changed');
    await commands();
    const restored = await host.restoreBackup!('demo', {
      operationId: 'restore-r',
      scope,
      backupId: 'restore-b',
      deployment: spec('restore-r', withCli),
    });
    expect(restored.restore).toMatchObject({
      connections: [{ name: 'main', status: 'restored' }],
    });
    expect(restored.status.deployments).toMatchObject([
      { appId: 'demo', observedState: 'running', operationId: 'restore-r' },
    ]);
    expect(await data()).toBe('first');
    expect(await commands()).toEqual([
      'backup verify demo: true',
      'backup restore demo: true',
    ]);
  });

  it('keeps the command code and report of a failed restore and leaves the App stopped', async () => {
    await host.applyDeployment(spec('fail-d', withCli));
    await host.createBackup!('demo', { operationId: 'fail-b', scope });
    const deployment = spec('fail-r', withCli, {
      BACKUP_CLI_FAIL_RESTORE: '1',
    });
    const failure = await host.restoreBackup!('demo', {
      operationId: 'fail-r',
      scope,
      backupId: 'fail-b',
      deployment,
    }).catch((error: unknown) => error);
    expect(failure).toMatchObject({
      code: 'RESTORE_IMPORT_FAILED',
      details: { connections: [{ name: 'main', status: 'rolled-back' }] },
    });
    await expect(host.getOperation('fail-r', { scope })).resolves.toMatchObject(
      {
        kind: 'restore',
        state: 'failed',
        errorCode: 'RESTORE_IMPORT_FAILED',
        errorDetails: {
          connections: [{ name: 'main', status: 'rolled-back' }],
        },
      },
    );
    // The data was never put back, so the record says nothing was restored.
    const recorded = await host.getOperation('fail-r', { scope });
    expect(recorded).not.toHaveProperty('checkpoint');
    expect(recorded).not.toHaveProperty('result');
    expect(await running()).toBe(false);
    // Asked again, the recorded failure answers without running the command.
    await commands();
    await expect(
      host.restoreBackup!('demo', {
        operationId: 'fail-r',
        scope,
        backupId: 'fail-b',
        deployment,
      }),
    ).rejects.toMatchObject({ code: 'RESTORE_IMPORT_FAILED' });
    expect(await commands()).toEqual([]);
  });

  it('keeps the restored checkpoint of a restore whose App did not start once its data was back', async () => {
    const env = { DEMO_START_FAIL: path.join(root, 'start-fail') };
    await host.applyDeployment(spec('nostart-d', withCli, env));
    await data('backed-up');
    await host.createBackup!('demo', { operationId: 'nostart-b', scope });
    await data('replaced');
    await writeFile(env.DEMO_START_FAIL, '');
    try {
      const failure = await host.restoreBackup!('demo', {
        operationId: 'nostart-r',
        scope,
        backupId: 'nostart-b',
        deployment: spec('nostart-r', withCli, env),
      }).catch((error: unknown) => error);
      expect(failure).toBeInstanceOf(Error);
      expect(await data()).toBe('backed-up');
      await expect(
        host.getOperation('nostart-r', { scope }),
      ).resolves.toMatchObject({
        kind: 'restore',
        state: 'failed',
        checkpoint: 'restored',
        result: {
          restore: { connections: [{ name: 'main', status: 'restored' }] },
        },
      });
      expect(await running()).toBe(false);
    } finally {
      await rm(env.DEMO_START_FAIL, { force: true });
    }
  }, 60_000);

  it('keeps the restored checkpoint of a restore whose deployment was cancelled once its data was back', async () => {
    const env = {
      BACKUP_CLI_HOLD: path.join(root, 'cancel-hold'),
      BACKUP_CLI_HOLD_COMMAND: 'restore',
    };
    await host.applyDeployment(spec('cancel-d', withCli));
    await data('backed-up');
    await host.createBackup!('demo', { operationId: 'cancel-b', scope });
    await data('replaced');
    await commands();
    const request = {
      operationId: 'cancel-r',
      scope,
      backupId: 'cancel-b',
      deployment: spec('cancel-r', withCli, env),
    };
    // The restore command holds; meanwhile another App's deployment holds the Host's queue while it starts, so the
    // restore's deployment waits behind it once the data is back and can be cancelled there.
    await writeFile(env.BACKUP_CLI_HOLD, '');
    const pending = host.restoreBackup!('demo', request).catch(
      (error: unknown) => error,
    );
    const blocker = {
      DEMO_START_HOLD: path.join(root, 'blocker-hold'),
      DEMO_START_MARK: path.join(root, 'blocker-mark'),
    };
    let blocking: Promise<unknown> | undefined;
    try {
      await waitFor(async () =>
        (await readFile(log, 'utf8')).includes('backup restore'),
      );
      await writeFile(blocker.DEMO_START_HOLD, '');
      blocking = host
        .applyDeployment({
          ...spec('blocker-d', { ...withCli, appId: 'blocker' }, blocker),
          id: 'blocker',
          appId: 'blocker',
        })
        .catch((error: unknown) => error);
      await waitFor(
        async () =>
          (await stat(blocker.DEMO_START_MARK).catch(() => null)) !== null,
      );
      await rm(env.BACKUP_CLI_HOLD);
      let cancelled = 'notFound';
      await waitFor(async () => {
        cancelled = await host.cancelDeployment('cancel-r', 'demo', { scope });
        return cancelled !== 'notFound';
      });
      expect(cancelled).toBe('cancelled');
    } finally {
      await rm(env.BACKUP_CLI_HOLD, { force: true });
      await rm(blocker.DEMO_START_HOLD, { force: true });
    }
    expect(await pending).toMatchObject({ code: 'DEPLOYMENT_CANCELLED' });
    await blocking;
    await host.removeDeployment('blocker', { scope });
    await rm(blocker.DEMO_START_MARK, { force: true });
    expect(await data()).toBe('backed-up');
    await expect(
      host.getOperation('cancel-r', { scope }),
    ).resolves.toMatchObject({
      kind: 'restore',
      state: 'cancelled',
      checkpoint: 'restored',
      result: {
        restore: { connections: [{ name: 'main', status: 'restored' }] },
      },
    });
    // Asked again, the cancellation answers without restoring or deploying again.
    await data('written-after');
    await commands();
    await expect(host.restoreBackup!('demo', request)).rejects.toMatchObject({
      code: 'DEPLOYMENT_CANCELLED',
    });
    expect(await commands()).toEqual([]);
    expect(await data()).toBe('written-after');
  }, 60_000);

  it('keeps the restored checkpoint when recording it fails, and does not deploy the App', async () => {
    // An in-process Host whose operation log fails once, when the restore records that its data is back.
    const dir = path.join(root, 'checkpoint-write');
    const stored = new MemoryOperationLog();
    let failed = false;
    const operations: OperationLog = {
      get: (scopeId, operationId) => stored.get(scopeId, operationId),
      put: async (operation) => {
        if (
          !failed &&
          operation.state === 'running' &&
          operation.checkpoint === 'restored'
        ) {
          failed = true;
          throw Object.assign(new Error('EIO: i/o error, write'), {
            code: 'EIO',
          });
        }
        await stored.put(operation);
      },
    };
    const inProcess = createAppHost({
      mode: 'managed',
      appRevisionsDir: path.join(dir, 'revisions'),
      appVolumesDir: path.join(dir, 'volumes'),
      artifact: {
        driver: 'fs',
        location: path.join(root, 'artifacts'),
        visibility: 'private',
      },
      operations,
      evictionIntervalMs: 0,
    });
    const service = inProcess.management;
    const file = path.join(dir, 'volumes', 'demo', 'storage', 'data.txt');
    const deployedBy = async (): Promise<unknown> =>
      (await service.getStatus({ scope: scope.id })).deployments.find(
        (deployment) => deployment.appId === 'demo',
      );
    try {
      await service.applyDeployment(spec('write-d', withCli));
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, 'backed-up');
      await service.createBackup!('demo', { operationId: 'write-b', scope });
      await writeFile(file, 'replaced');
      await commands();
      const request = {
        operationId: 'write-r',
        scope,
        backupId: 'write-b',
        deployment: spec('write-r', withCli),
      };
      await expect(
        service.restoreBackup!('demo', request),
      ).rejects.toMatchObject({ code: 'EIO' });
      expect(failed).toBe(true);
      expect(await readFile(file, 'utf8')).toBe('backed-up');
      const failure = {
        kind: 'restore',
        state: 'failed',
        errorCode: 'EIO',
        checkpoint: 'restored',
        result: {
          restore: { connections: [{ name: 'main', status: 'restored' }] },
        },
      };
      await expect(
        service.getOperation('write-r', { scope }),
      ).resolves.toMatchObject(failure);
      // The App stays stopped with the restored data: the deployment never ran.
      expect(await deployedBy()).toMatchObject({
        operationId: 'write-d',
        observedState: 'stopped',
      });
      // Asked again, the recorded failure answers without restoring or deploying.
      await writeFile(file, 'written-after');
      await expect(
        service.restoreBackup!('demo', request),
      ).rejects.toMatchObject({ code: 'EIO' });
      await expect(
        service.getOperation('write-r', { scope }),
      ).resolves.toMatchObject(failure);
      expect(await commands()).toEqual([
        'backup verify demo: true',
        'backup restore demo: true',
      ]);
      expect(await deployedBy()).toMatchObject({ operationId: 'write-d' });
      expect(await readFile(file, 'utf8')).toBe('written-after');
    } finally {
      await inProcess.close('test cleanup');
    }
  }, 60_000);

  it('rejects an old PostgreSQL release before first activation and leaves a running release and its configuration intact on upgrade', async () => {
    await host.removeDeployment('demo', { scope });
    const code = 'POSTGRES_SCHEMA_BACKUP_REQUIRED';
    const rejected = await host.applyDeployment(
      spec('pg-old', withoutCli, { DB_DIALECT: 'postgres' }),
    );
    expect(rejected.deployments).toMatchObject([
      {
        observedState: 'failed',
        app: null,
        errorCode: code,
        error: expect.stringContaining('@nocobase/app-cli'),
      },
    ]);

    const current = spec('pg-current', withCli);
    const previous = await host.applyDeployment(current);
    const config = path.join(
      volumesDir,
      'demo',
      'configs',
      'config.pg-current.yml',
    );
    const candidate = {
      ...spec('pg-upgrade', withoutCli),
      config: {
        provider: 'file' as const,
        revision: 'pg-current',
        content: 'database: { connections: { main: { dialect: postgres } } }',
      },
    };
    const status = await host.applyDeployment(candidate);
    expect(status.deployments[0]).toMatchObject({
      observedState: 'failed',
      errorCode: code,
      app: { version: previous.deployments[0].app!.version },
      artifact: withCli.checksum,
    });
    expect(await readFile(config, 'utf8')).toBe(current.config!.content);
    expect(await readdir(path.join(volumesDir, 'demo', 'preflight'))).toEqual(
      [],
    );
  });

  policy(
    'requires both dialects before starting a KingbaseES deployment and accepts a rebuilt release on retry',
    async ({ local: { host, spec } }) => {
      await host.removeDeployment('demo', { scope });
      const file = path.join(root, 'capabilities');
      const deployment = {
        ...spec('kb-old', withCli, {
          DB_DIALECT: 'kingbase',
          BACKUP_CLI_CAPABILITIES: file,
        }),
        config: {
          provider: 'file' as const,
          revision: 'kb',
          content:
            'database: { connections: { other: { dialect: postgres } } }',
        },
      };
      await writeFile(file, 'postgres-only');
      expect(
        (await host.applyDeployment(deployment)).deployments[0],
      ).toMatchObject({
        observedState: 'failed',
        app: null,
        errorCode: 'KINGBASE_SCHEMA_BACKUP_REQUIRED',
        error: expect.stringContaining('@nocobase/app-cli'),
      });
      await writeFile(file, 'no-restore');
      expect(
        (await host.applyDeployment({ ...deployment, operationId: 'pg-old' }))
          .deployments[0],
      ).toMatchObject({
        errorCode: 'POSTGRES_SCHEMA_BACKUP_REQUIRED',
        app: null,
      });
      await writeFile(file, 'supported');
      expect(
        (await host.applyDeployment({ ...deployment, operationId: 'kb-new' }))
          .deployments[0].observedState,
      ).toBe('running');
    },
  );

  policy.for([
    'missing',
    'failed',
    'no-backup',
    'no-restore',
    'invalid',
    'postgres-only',
    'kb-no-backup',
    'kb-no-restore',
  ])(
    'rechecks schema support before backup and before stopping for restore (%s)',
    async (
      mode,
      { local: { host, spec, commands, data, archive, running, volumesDir } },
    ) => {
      const file = path.join(root, 'capabilities-' + mode);
      const kingbase = mode === 'postgres-only' || mode.startsWith('kb-');
      const dialect = kingbase ? 'kingbase' : 'postgres';
      const id = dialect + '-' + mode;
      const deployment = {
        ...spec(id, withCli, { BACKUP_CLI_CAPABILITIES: file }),
        config: {
          provider: 'file' as const,
          revision: id,
          content: `database: { connections: { main: { dialect: ${dialect} } } }`,
        },
      };
      await commands();
      await writeFile(file, 'supported');
      const initial = await host.applyDeployment(deployment);
      expect(initial.deployments[0].observedState).toBe('running');
      await data('original');
      const saved = await host.createBackup!('demo', {
        operationId: id + '-saved',
        scope,
      });
      const probe = 'backup capabilities ' + deployment.config.content;
      expect((await commands()).slice(0, 3)).toEqual([
        probe,
        probe,
        'backup create ' + deployment.config.content,
      ]);
      await data('changed');
      await writeFile(file, mode);
      const code = kingbase
        ? 'KINGBASE_SCHEMA_BACKUP_REQUIRED'
        : 'POSTGRES_SCHEMA_BACKUP_REQUIRED';
      const failure = {
        code,
        message: expect.stringContaining('@nocobase/app-cli'),
      };
      const backupId = id + '-blocked';
      await writeFile(archive(backupId), 'existing');
      await expect(
        host.createBackup!('demo', { operationId: backupId, scope }),
      ).rejects.toMatchObject(failure);
      expect(await readFile(archive(backupId), 'utf8')).toBe('existing');
      expect(await running()).toBe(true);

      // A newer App is running. Only the backup's own release has lost support.
      await host.applyDeployment(spec(id + '-new', otherCli));
      const restoreId = id + '-restore';
      await expect(
        host.restoreBackup!('demo', {
          scope,
          operationId: restoreId,
          backupId: saved.backupId,
          deployment,
        }),
      ).rejects.toMatchObject(failure);
      expect(await commands()).toEqual([probe, probe]);
      expect(await running()).toBe(true);
      expect(await data()).toBe('changed');
      expect(await readdir(path.join(volumesDir, 'demo', 'preflight'))).toEqual(
        [],
      );
      for (const operationId of [backupId, restoreId]) {
        const operation = await host.getOperation(operationId, { scope });
        expect(operation).toMatchObject({ state: 'failed', errorCode: code });
        expect(operation?.error).not.toContain('Private command diagnostic');
      }
      const refusal = await host.applyDeployment({
        ...deployment,
        operationId: id + '-upgrade',
      });
      expect(refusal.deployments[0]).toMatchObject({
        observedState: 'failed',
        errorCode: code,
        artifact: otherCli.checksum,
      });
    },
  );

  it('refuses a release without the backup commands', async () => {
    await host.applyDeployment(spec('old-d', withoutCli));
    await expect(
      host.createBackup!('demo', { operationId: 'old-b', scope }),
    ).rejects.toMatchObject({ code: 'BACKUP_COMMAND_UNAVAILABLE' });
    await expect(
      host.createBackup!('missing', { operationId: 'missing-b', scope }),
    ).rejects.toMatchObject({ code: 'APP_NOT_FOUND' });
  });

  it('ends a backup with its killed Host, keeps it interrupted and runs it again when asked', async () => {
    const deployment = spec('killed-d', withCli, {
      BACKUP_CLI_HOLD: path.join(root, 'hold'),
      BACKUP_CLI_PID: path.join(root, 'cli.pid'),
    });
    await host.applyDeployment(deployment);
    await data('killed');
    await writeFile(path.join(root, 'hold'), '');
    const pending = host.createBackup!('demo', {
      operationId: 'killed-b',
      scope,
    }).catch((error: unknown) => error);
    await waitFor(
      async () =>
        (await readFile(path.join(root, 'cli.pid'), 'utf8').catch(() => ''))
          .length > 0,
    );
    const cli = Number(await readFile(path.join(root, 'cli.pid'), 'utf8'));
    killHost();
    expect(await pending).toBeInstanceOf(Error);
    await supervisor.shutdown();
    // The command does not outlive its Host.
    await waitFor(() => !alive(cli));
    await rm(path.join(root, 'hold'));
    await rm(path.join(root, 'cli.pid'));

    await startSupervisor();
    await expect(
      host.getOperation('killed-b', { scope }),
    ).resolves.toMatchObject({ kind: 'backup', state: 'interrupted' });
    await host.restoreDeploymentSet({
      revision: 1,
      scope,
      deployments: [deployment],
    });
    // The copy of the configuration the killed backup ran with is removed once the Host has its App again.
    await expect(
      readdir(path.join(volumesDir, 'demo', 'preflight')),
    ).resolves.toEqual([]);
    await commands();
    await expect(
      host.createBackup!('demo', { operationId: 'killed-b', scope }),
    ).resolves.toMatchObject({ backupId: 'killed-b', complete: true });
    expect(await commands()).toEqual([
      'backup create demo: true',
      'backup verify demo: true',
      'backup inspect demo: true',
    ]);
  }, 60_000);

  it('does not restore the data again when its Host was killed after the data was back', async () => {
    const env = {
      DEMO_START_HOLD: path.join(root, 'start-hold'),
      DEMO_START_MARK: path.join(root, 'start-mark'),
    };
    const deployment = spec('resume-d', withCli, env);
    await host.applyDeployment(deployment);
    await data('backed-up');
    await host.createBackup!('demo', { operationId: 'resume-b', scope });
    await data('replaced');
    await commands();

    // The restore puts the data back, then its deployment holds while the App starts; the Host is killed there.
    await writeFile(env.DEMO_START_HOLD, '');
    const restore = () =>
      host.restoreBackup!('demo', {
        operationId: 'resume-r',
        scope,
        backupId: 'resume-b',
        deployment: spec('resume-r', withCli, env),
      });
    const pending = restore().catch((error: unknown) => error);
    await waitFor(
      async () => (await stat(env.DEMO_START_MARK).catch(() => null)) !== null,
    );
    expect(await data()).toBe('backed-up');
    killHost();
    expect(await pending).toBeInstanceOf(Error);
    await supervisor.shutdown();
    await rm(env.DEMO_START_HOLD);
    await rm(env.DEMO_START_MARK);

    await startSupervisor();
    await expect(
      host.getOperation('resume-r', { scope }),
    ).resolves.toMatchObject({
      kind: 'restore',
      state: 'interrupted',
      checkpoint: 'restored',
    });
    // Asked again with another backup or another deployment, the operation is refused, not continued with them.
    await data('written-after');
    await commands();
    for (const changed of [
      { backupId: 'resume-b2' },
      { deployment: spec('resume-r', otherCli, env) },
    ])
      await expect(
        host.restoreBackup!('demo', {
          operationId: 'resume-r',
          scope,
          backupId: 'resume-b',
          deployment: spec('resume-r', withCli, env),
          ...changed,
        }),
      ).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
    await expect(
      host.getOperation('resume-r', { scope }),
    ).resolves.toMatchObject({ state: 'interrupted', checkpoint: 'restored' });
    // What the App wrote once it was back is not overwritten by the retry, which only deploys it again.
    const restored = await restore();
    expect(restored.restore).toMatchObject({
      connections: [{ name: 'main', status: 'restored' }],
    });
    expect(restored.status.deployments).toMatchObject([
      { appId: 'demo', observedState: 'running', operationId: 'resume-r' },
    ]);
    expect(await commands()).toEqual([]);
    expect(await data()).toBe('written-after');
  }, 60_000);

  it('deploys a retry from the restored checkpoint with the configuration checked first, also once the file and the backup changed', async () => {
    const env = {
      DEMO_START_HOLD: path.join(root, 'named-start-hold'),
      DEMO_START_MARK: path.join(root, 'named-start-mark'),
    };
    const named = path.join(root, 'named-retry.yml');
    await writeFile(named, 'demo: B\n');
    const deployment = (operationId: string): HostDeploymentSpec => ({
      ...spec(operationId, withCli, env),
      config: { provider: 'file', path: named },
    });
    await host.applyDeployment(deployment('named-d'));
    await data('backed-up');
    await host.createBackup!('demo', { operationId: 'named-b', scope });
    await data('replaced');
    await commands();

    // The data is back with B and the App holds while it starts; the Host is killed there.
    await writeFile(env.DEMO_START_HOLD, '');
    const restore = () =>
      host.restoreBackup!('demo', {
        operationId: 'named-r',
        scope,
        backupId: 'named-b',
        deployment: deployment('named-r'),
      });
    const pending = restore().catch((error: unknown) => error);
    await waitFor(
      async () => (await stat(env.DEMO_START_MARK).catch(() => null)) !== null,
    );
    expect(await commands()).toEqual([
      'backup verify demo: B',
      'backup restore demo: B',
    ]);
    killHost();
    expect(await pending).toBeInstanceOf(Error);
    await supervisor.shutdown();
    await rm(env.DEMO_START_HOLD);
    await rm(env.DEMO_START_MARK);
    await startSupervisor();

    // The named file now holds C and the backup is gone: the retry only deploys the App, with B, from the copy the
    // first run kept of what it checked, and removes that copy.
    await writeFile(named, 'demo: C\n');
    await expect(
      host.deleteBackup!('demo', 'named-b', { scope }),
    ).resolves.toMatchObject({ deleted: true });
    await expect(restore()).resolves.toMatchObject({
      status: { deployments: [{ appId: 'demo', observedState: 'running' }] },
    });
    expect(await commands()).toEqual([]);
    expect(await data()).toBe('backed-up');
    await expect(
      readdir(path.join(volumesDir, 'demo', 'restores')),
    ).resolves.toEqual([]);
    await host.createBackup!('demo', { operationId: 'named-b2', scope });
    expect(await commands()).toEqual([
      'backup create demo: B',
      'backup verify demo: B',
      'backup inspect demo: B',
    ]);
  }, 60_000);

  policy(
    "leaves a configuration file of the App's own alone, also in a directory named preflight",
    async ({ local: { host, spec, commands, data } }) => {
      const own = path.join(root, 'preflight', 'config.yml');
      await mkdir(path.dirname(own), { recursive: true });
      await writeFile(own, 'demo: own\n');
      const deployment = (operationId: string): HostDeploymentSpec => ({
        ...spec(operationId, withCli),
        config: { provider: 'file', path: own },
      });
      await host.applyDeployment(deployment('own-d'));
      await data('kept');
      await host.createBackup!('demo', { operationId: 'own-b', scope });
      await commands();
      await expect(
        host.restoreBackup!('demo', {
          operationId: 'own-refused',
          scope,
          backupId: 'own-b',
          sha256: '0'.repeat(64),
          deployment: deployment('own-refused'),
        }),
      ).rejects.toMatchObject({ code: 'BACKUP_DIGEST_MISMATCH' });
      await expect(readFile(own, 'utf8')).resolves.toBe('demo: own\n');
      await host.restoreBackup!('demo', {
        operationId: 'own-r',
        scope,
        backupId: 'own-b',
        deployment: deployment('own-r'),
      });
      expect(await commands()).toEqual([
        'backup verify demo: own',
        'backup verify demo: own',
        'backup restore demo: own',
      ]);
      await expect(readFile(own, 'utf8')).resolves.toBe('demo: own\n');
    },
  );

  policy(
    'removes the copy of the configuration when the restore cannot even be prepared',
    async ({ local: { host, spec, data, running, volumesDir } }) => {
      await host.applyDeployment(spec('unprepared-d', withCli));
      await data('kept');
      await host.createBackup!('demo', { operationId: 'unprepared-b', scope });
      const missing = {
        ...withCli,
        key: 'missing.tar.gz',
        checksum: 'f'.repeat(64),
      };
      await expect(
        host.restoreBackup!('demo', {
          operationId: 'unprepared-r',
          scope,
          backupId: 'unprepared-b',
          deployment: {
            ...spec('unprepared-r', missing),
            config: {
              provider: 'file',
              content: 'demo: secret-connection\n',
              revision: 'unprepared-r',
            },
          },
        }),
      ).rejects.toThrow(/missing\.tar\.gz|artifact/i);
      await expect(
        readdir(path.join(volumesDir, 'demo', 'preflight')),
      ).resolves.toEqual([]);
      expect(await running()).toBe(true);
    },
  );

  policy(
    'refuses a retry on another backend as a conflict rather than checking that backend',
    async ({ local: { host, spec, data } }) => {
      await host.applyDeployment(spec('backend-d', withCli));
      await data('kept');
      await host.createBackup!('demo', { operationId: 'backend-b', scope });
      const request = {
        operationId: 'backend-r',
        scope,
        backupId: 'backend-b',
        sha256: '0'.repeat(64),
      };
      await expect(
        host.restoreBackup!('demo', {
          ...request,
          deployment: spec('backend-r', withCli),
        }),
      ).rejects.toMatchObject({ code: 'BACKUP_DIGEST_MISMATCH' });
      await expect(
        host.restoreBackup!('demo', {
          ...request,
          deployment: {
            ...spec('backend-r', withCli),
            backend: 'external-service',
          },
        }),
      ).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
    },
  );

  policy('removes a backup', async ({ local: { host, spec, archive } }) => {
    await host.applyDeployment(spec('remove-d', withCli));
    await host.createBackup!('demo', { operationId: 'remove-b', scope });
    await expect(
      host.deleteBackup!('demo', 'remove-b', { scope }),
    ).resolves.toEqual({ deleted: true });
    await expect(stat(archive('remove-b'))).rejects.toMatchObject({
      code: 'ENOENT',
    });
    await expect(
      host.deleteBackup!('demo', 'remove-b', { scope }),
    ).resolves.toEqual({ deleted: false });
  });
});

function archive(backupId: string, directory = volumesDir): string {
  return path.join(directory, 'demo', 'backups', `${backupId}.tar.gz`);
}

async function running(service = host): Promise<boolean> {
  const status = await service.getStatus({ scope: scope.id });
  return (
    status.deployments.find((deployment) => deployment.appId === 'demo')
      ?.observedState === 'running'
  );
}

function killHost(): void {
  process.kill(supervisor.getInfo().pid!, 'SIGKILL');
}

describe('a restore retried from its restored checkpoint', () => {
  it('starts the App only with the configuration the first run checked, from its copy', async () => {
    const volumes = await mkdtemp(
      path.join(os.tmpdir(), 'app-host-restore-copy-'),
    );
    try {
      const backups = new HostBackups({
        reconciler: {} as ManagedReconciler,
        registry: {} as AppRuntimeRegistry,
        volumesDir: volumes,
        commands: () => commands(commandLog),
      });
      const copy = path.join(volumes, 'demo', 'restores', 'copy-r.yml');
      const checked = {
        sha256: createHash('sha256').update('demo: B\n').digest('hex'),
        revision: 'copy-d',
      };
      const deployed: HostDeploymentSpec[] = [];
      const named = {
        ...spec('copy-r', withCli),
        config: { provider: 'file' as const, path: '/nowhere/config.yml' },
      };
      const retry = (
        result: Record<string, unknown> = { restore: {}, config: checked },
        deployment: HostDeploymentSpec = named,
      ) =>
        backups.restore('demo', {
          backupId: 'copy-b',
          operationId: 'copy-r',
          deployment,
          checkpoint: {
            previous: { name: 'restored', result },
            save: () => Promise.resolve(),
          },
          deploy: (deployment) => {
            deployed.push(deployment);
            return Promise.resolve({
              deployments: [{ appId: 'demo', observedState: 'running' }],
            } as unknown as HostStatus);
          },
        });

      // Without its copy, or with a copy holding something else, the App is not started.
      await expect(retry()).rejects.toMatchObject({
        code: 'RESTORE_CONFIG_MISSING',
      });
      await mkdir(path.dirname(copy), { recursive: true });
      await writeFile(copy, 'demo: C\n');
      await expect(retry()).rejects.toMatchObject({
        code: 'BACKUP_CONFIG_MISMATCH',
      });
      expect(deployed).toEqual([]);

      // With the copy it checked, the App is deployed with that content inline, and the copy is removed.
      await writeFile(copy, 'demo: B\n');
      await retry();
      expect(deployed.map((deployment) => deployment.config)).toEqual([
        { provider: 'file', content: 'demo: B\n', revision: 'copy-d' },
      ]);
      await expect(readdir(path.dirname(copy))).resolves.toEqual([]);

      // A checkpoint written before the configuration was recorded has only the command's result: with a deployment
      // that names a file, nothing tells whether it still holds what the data was restored with, so the App is not
      // started; with inline content, the request itself carries it.
      await expect(retry({ restore: {} })).rejects.toMatchObject({
        code: 'RESTORE_CONFIG_MISSING',
      });
      expect(deployed).toHaveLength(1);
      await retry({ restore: {} }, spec('copy-r', withCli));
      expect(deployed.at(-1)?.config).toEqual(spec('copy-r', withCli).config);
    } finally {
      await rm(volumes, { recursive: true, force: true });
    }
  });
});
