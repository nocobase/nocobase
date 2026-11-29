import { spawn } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { expect, it } from 'vitest';

import Stop from '../src/commands/stop.ts';
import { localCommand } from './command-fixture.ts';
import { launcherPidPath, readLauncherPid } from '../src/core/launcher.ts';
import { readDaemonPid } from '../src/core/loop.ts';
import { runnerPaths } from '../src/lib/home.ts';
import { FakeServer, waitFor } from './fake-server.ts';
import {
  BIN,
  FAST_TIMINGS,
  cli,
  cliEnv,
  readDaemonLog,
  removeDir,
  tempDir,
  workRootOf,
} from './helpers.ts';

const RETRY_MS = 2_000;

function startFailingLauncher(
  paths: ReturnType<typeof runnerPaths>,
  env: NodeJS.ProcessEnv,
) {
  // A file in place of the hooks directory fails startup after the foreground command checks launcher ownership.
  writeFileSync(paths.hooksDir, '');
  const child = spawn(process.execPath, [BIN, 'service', 'run'], {
    env,
    stdio: 'ignore',
  });
  const closed = new Promise<number | null>((resolve) =>
    child.on('close', resolve),
  );
  return { child, closed, log: () => readDaemonLog(paths.logsDir) };
}

it.concurrent(
  'stops a launcher during backoff and permits a later explicit start',
  async () => {
    const home = tempDir('launcher-backoff-');
    const paths = runnerPaths(home, workRootOf(home));
    const env = cliEnv(home, {
      NOCOBASE_RUNNER_TIMINGS: JSON.stringify({
        ...FAST_TIMINGS,
        launcherRetryBaseMs: RETRY_MS,
      }),
    });
    const server = new FakeServer();
    let launcher: ReturnType<typeof startFailingLauncher> | undefined;
    await server.listen();
    try {
      await server.seedRunner(home);
      // Load and prepare the stop command before starting the retry clock.
      const stop = await localCommand(Stop, home);
      launcher = startFailingLauncher(paths, env);
      const { log, closed } = launcher;
      await waitFor(() =>
        log().includes(`retrying in ${RETRY_MS / 1_000} seconds`),
      );
      expect(await stop.run()).toEqual({
        stopped: true,
        pid: launcher.child.pid,
      });
      expect(await closed).toBe(0);
      expect(await readLauncherPid(paths)).toBeUndefined();
      expect(existsSync(launcherPidPath(paths))).toBe(false);
      rmSync(paths.hooksDir);
      const afterStop = log();
      // Observe beyond the real first retry interval: a stop must cancel the actual background timer.
      await sleep(RETRY_MS + 50);
      expect(log()).toBe(afterStop);
      expect(log().match(/retrying in /g)).toHaveLength(1);
      expect(log()).not.toContain('starting for');
      expect(log()).not.toContain('Runner ended with signal');
      const restarted = await cli(['start'], env);
      expect(restarted.code).toBe(0);
      expect(restarted.stdout.trim().endsWith(`Logs: ${paths.logsDir}`)).toBe(
        true,
      );
      expect((await stop.run()).stopped).toBe(true);
    } finally {
      if (await readLauncherPid(paths))
        await cli(['stop', '--timeout', '0'], env);
      launcher?.child.kill('SIGTERM');
      await server.close();
      removeDir(home);
      removeDir(workRootOf(home));
    }
  },
);

it.concurrent(
  'refuses duplicate foreground, background and service starts during launcher backoff',
  async () => {
    const home = tempDir('launcher-duplicate-');
    const paths = runnerPaths(home, workRootOf(home));
    const env = cliEnv(home);
    const server = new FakeServer();
    let launcher: ReturnType<typeof startFailingLauncher> | undefined;
    await server.listen();
    try {
      await server.seedRunner(home);
      launcher = startFailingLauncher(paths, env);
      const { child, log } = launcher;
      // Keep the production retry window for the concurrent CLI checks, then end it via SIGTERM.
      await waitFor(() => log().includes('retrying in 10 seconds'));
      const duplicates = await Promise.all(
        [['start'], ['start', '--foreground'], ['service', 'run']].map((args) =>
          cli(args, env),
        ),
      );
      for (const duplicate of duplicates) {
        expect(duplicate.code).toBe(6);
        expect(duplicate.stderr).toContain('launcher is already running');
      }
      expect((await readLauncherPid(paths))?.pid).toBe(child.pid);
      expect(await readDaemonPid(paths)).toBeUndefined();
      expect(log().match(/retrying in /g)).toHaveLength(1);
    } finally {
      launcher?.child.kill('SIGTERM');
      await launcher?.closed;
      await server.close();
      removeDir(home);
      removeDir(workRootOf(home));
    }
  },
);

it.concurrent(
  'forces a stopped daemon through its launcher, then remains stopped beyond the retry interval',
  async () => {
    const home = tempDir('launcher-force-stop-');
    const paths = runnerPaths(home, workRootOf(home));
    const env = cliEnv(home, {
      NOCOBASE_RUNNER_TIMINGS: JSON.stringify({
        ...FAST_TIMINGS,
        launcherRetryBaseMs: RETRY_MS,
      }),
    });
    const server = new FakeServer();
    let pid: number | undefined;
    await server.listen();
    try {
      await server.seedRunner(home);
      const started = await cli(['start', '--json'], env);
      expect(started.code).toBe(0);
      pid = (await readDaemonPid(paths))?.pid;
      expect(pid).toBeDefined();
      const launcher = await readLauncherPid(paths);
      expect(launcher).toBeDefined();
      // A suspended daemon cannot handle SIGTERM; timeout zero deterministically exercises forced termination.
      process.kill(pid!, 'SIGSTOP');
      const stopped = await cli(['stop', '--timeout', '0'], env);
      expect(stopped.code).toBe(0);
      expect(stopped.stdout).toContain('Runner stopped');
      expect(stopped.stderr).toContain('asking its launcher');
      expect(await readLauncherPid(paths)).toBeUndefined();
      expect(await readDaemonPid(paths)).toBeUndefined();
      expect(existsSync(paths.daemonPid)).toBe(false);
      const afterStop = readDaemonLog(paths.logsDir);
      await sleep(RETRY_MS + 50);
      expect(readDaemonLog(paths.logsDir)).toBe(afterStop);
      expect(afterStop).toContain('Runner ended with signal SIGKILL');
      expect(afterStop.split('starting for')).toHaveLength(2);
      expect(afterStop).not.toContain('retrying in');
    } finally {
      if (pid !== undefined) {
        try {
          process.kill(pid, 'SIGCONT');
        } catch {
          /* Already stopped. */
        }
      }
      if (await readLauncherPid(paths))
        await cli(['stop', '--timeout', '0'], env);
      await server.close();
      removeDir(home);
      removeDir(workRootOf(home));
    }
  },
);
