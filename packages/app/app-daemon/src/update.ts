import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  activateVersion,
  applyUpdate,
  currentVersion,
  detectInstallation,
  isNewer,
  latestArtifact,
  launcherOf,
  sha256Of,
} from '@nocobase/app-cli-client/install';
import { currentTarget } from '@nocobase/agent-protocol';
import {
  daemonDistPath,
  daemonProduct,
  daemonUpdateActivitySchema,
  type DaemonUpdateActivity,
  type NodeIdentity,
} from '@nocobase/app-daemon-protocol';
import { z } from 'zod';
import { apiPath, writePrivateJson, type Settings } from './config.js';
import { mainRequest } from './main-client.js';
import { control } from './control.js';
import { DaemonLockBusyError, withHomeLock } from './lock.js';

const exec = promisify(execFile);

function installationOf(entry: string): ReturnType<typeof detectInstallation> {
  return detectInstallation(
    path.resolve(path.dirname(fileURLToPath(entry)), '..'),
  );
}

async function artifactBytes(
  settings: Settings,
  identity: NodeIdentity,
  route: string,
  limit: number,
): Promise<Buffer> {
  const url = new URL(route.replace(/^\//u, ''), settings.main);
  if (
    !route.startsWith(apiPath(settings, daemonDistPath) + '/') ||
    !url.href.startsWith(
      new URL(apiPath(settings, daemonDistPath).slice(1) + '/', settings.main)
        .href,
    ) ||
    url.hash
  )
    throw new Error('Unexpected Main installation archive URL.');
  const response = await mainRequest(settings, url, {
    Authorization: `Bearer ${identity.credential}`,
  });
  if (response.statusCode !== 200) {
    response.destroy();
    throw new Error(
      `Main did not provide a Daemon archive (HTTP ${response.statusCode}).`,
    );
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit)
      throw new Error('The Daemon download is larger than expected.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function release(settings: Settings, identity: NodeIdentity) {
  return latestArtifact(
    {
      async get<T>(route: string, schema: z.ZodType<T>): Promise<T> {
        const bytes = await artifactBytes(settings, identity, route, 16 * 1024);
        return z.object({ data: schema }).parse(JSON.parse(bytes.toString()))
          .data;
      },
    },
    daemonProduct,
    currentTarget(),
    apiPath(settings, daemonDistPath),
  );
}

export async function offeredVersion(
  settings: Settings,
  identity: NodeIdentity,
): Promise<string> {
  return (await release(settings, identity)).version;
}

interface UpdateState {
  activity: DaemonUpdateActivity | null;
  skippedVersion: string | null;
}

export async function readUpdateState(home: string): Promise<UpdateState> {
  try {
    const state: unknown = JSON.parse(
      await readFile(path.join(home, 'update-state.json'), 'utf8'),
    );
    return stateSchema.parse(state);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { activity: null, skippedVersion: null };
  }
}

const stateSchema = z.strictObject({
  activity: daemonUpdateActivitySchema.nullable(),
  skippedVersion: z.string().max(100).nullable(),
});

export async function saveUpdateState(
  home: string,
  state: UpdateState,
): Promise<void> {
  await writePrivateJson(path.join(home, 'update-state.json'), state);
}

export async function update(
  settings: Settings,
  identity: NodeIdentity,
  entry: string,
  check: boolean,
  trigger: DaemonUpdateActivity['trigger'] = 'cli',
): Promise<void> {
  const installation = installationOf(entry);
  if (!installation)
    throw new Error('Install the Daemon from Main before using update.');
  const install = async (): Promise<void> => {
    const fromVersion =
      (await currentVersion(installation)) ?? installation.version;
    const offered = await release(settings, identity);
    if (!isNewer(offered.version, fromVersion)) {
      process.send?.('DAEMON_UP_TO_DATE');
      console.info('Daemon is up to date.');
      return;
    }
    if (check) {
      console.info(`Daemon ${offered.version} is available.`);
      return;
    }
    const { home } = settings;
    const state = await readUpdateState(home);
    if (
      trigger === 'auto' &&
      state.skippedVersion &&
      !isNewer(offered.version, state.skippedVersion)
    ) {
      process.send?.('DAEMON_UP_TO_DATE');
      return;
    }
    const previous = await control(home, 'prepare-update');
    if (previous.refusal || (!previous.running && trigger !== 'cli')) {
      const code = previous.refusal ?? 'DAEMON_UPDATE_BUSY';
      process.send?.(code);
      throw new Error(code);
    }
    const activity: DaemonUpdateActivity = {
      trigger,
      fromVersion,
      targetVersion: offered.version,
      status: 'downloading',
      startedAt: new Date().toISOString(),
    };
    state.activity = activity;
    const save = async (): Promise<void> => {
      await saveUpdateState(home, state);
      if (previous.running)
        await control(home, 'report-update').catch(() => undefined);
    };
    let failure = 'DAEMON_DOWNLOAD_FAILED';
    try {
      await save();
      process.send?.('accepted');
      if (
        offered.product !== daemonProduct ||
        offered.size < 1 ||
        offered.size > 256 * 1024 * 1024
      )
        throw new Error('Invalid Daemon installation archive.');
      const bytes = await artifactBytes(
        settings,
        identity,
        offered.url,
        offered.size,
      );
      if (bytes.length !== offered.size)
        throw new Error('Invalid Daemon download size.');
      if (sha256Of(bytes) !== offered.sha256)
        throw new Error('The Daemon download does not match its SHA-256.');
      activity.status = 'restarting';
      failure = 'DAEMON_INSTALL_FAILED';
      await save();
      if (previous.running) await control(home, 'stop');
      const restart = () =>
        exec(launcherOf(installation, daemonProduct), ['start']);
      let activated = false;
      try {
        await applyUpdate({
          installation,
          bin: daemonProduct,
          client: { download: async () => bytes },
          update: offered,
          log: console.info,
        });
        activated = true;
        if (previous.running) {
          await restart();
          if (!(await control(home, 'status')).hostReady)
            throw new Error('The updated Daemon could not start the App Host.');
        }
      } catch (error) {
        if (activated) state.skippedVersion = offered.version;
        failure = 'DAEMON_ROLLBACK_FAILED';
        if (previous.running) await control(home, 'stop');
        await activateVersion(installation, fromVersion);
        if (previous.running) {
          await restart();
          if (previous.hostReady && !(await control(home, 'status')).hostReady)
            throw new Error('The previous App Host did not restart.', {
              cause: error,
            });
        }
        failure = activated
          ? 'DAEMON_HOST_START_FAILED'
          : 'DAEMON_INSTALL_FAILED';
        throw error;
      }
      activity.status = 'succeeded';
      state.skippedVersion = null;
    } catch (error) {
      activity.status = 'failed';
      activity.code = failure;
      throw error;
    } finally {
      activity.finishedAt = new Date().toISOString();
      await save();
    }
  };
  if (check) return install();
  try {
    await withHomeLock(installation.prefix, install, 'update.lock');
  } catch (error) {
    if (error instanceof DaemonLockBusyError)
      process.send?.('DAEMON_UPDATE_RUNNING');
    throw error;
  }
}
