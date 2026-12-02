import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { readLauncherPid } from '../src/core/launcher.ts';
import { readDaemonPid } from '../src/core/loop.ts';
import { isOurWorker, workerMarker } from '../src/core/supervisor.ts';
import { runnerPaths } from '../src/lib/home.ts';
import { FakeServer, waitFor } from './fake-server.ts';
import {
  BIN,
  cli,
  cliEnv,
  removeDir,
  tempDir,
  workRootOf,
  writeFakeCli,
} from './helpers.ts';

function commandLine(pid: number): string {
  return readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0+$/, '');
}

describe.skipIf(process.platform !== 'linux')('Runner process titles', () => {
  it('replaces versioned command lines and keeps worker discovery and PID-based management working', async () => {
    const home = tempDir('runner-process-titles-');
    const paths = runnerPaths(home, workRootOf(home));
    const env = cliEnv(home);
    const binDir = path.join(
      home,
      'nocobase-runner',
      'versions',
      '0.0.0-dev',
      'bin',
    );
    mkdirSync(binDir, { recursive: true });
    const bin = path.join(binDir, 'run.js');
    symlinkSync(BIN, bin);
    const server = new FakeServer();
    await server.listen();
    try {
      await server.seedRunner(home, { appcli: writeFakeCli(home) });
      const run = server.enqueue({
        prompt: { system: '', session: 'fresh', turn: 'hang' },
      });
      const runId = run.payload.run.id;
      const launcher = spawn(process.execPath, [bin, 'service', 'run'], {
        env,
        stdio: 'ignore',
      });
      const launcherExit = once(launcher, 'exit');
      try {
        const workerPid = await waitFor(() =>
          run.status === 'running' ? server.workerPid(runId) : undefined,
        );
        const daemon = await readDaemonPid(paths);
        expect(daemon).toBeDefined();
        expect(await readLauncherPid(paths)).toMatchObject({
          pid: launcher.pid,
        });
        for (const [pid, title] of [
          [launcher.pid!, 'nb-r-launcher'],
          [daemon!.pid, 'nb-r-daemon'],
          [workerPid, `nb-r-worker ${workerMarker(runId)}`],
        ] as const) {
          expect(commandLine(pid)).toBe(title);
          expect(
            execFileSync('ps', ['-o', 'args=', '-p', String(pid)], {
              encoding: 'utf8',
            }).trim(),
          ).toBe(title);
        }
        expect(isOurWorker(workerPid, runId)).toBe(true);
        expect(isOurWorker(workerPid, 'different-run')).toBe(false);
        const status = await cli(['status', '--json'], env);
        expect(status.code).toBe(0);
        expect(JSON.parse(status.stdout)).toMatchObject({
          result: { running: true, pid: daemon!.pid },
        });
        expect((await cli(['stop'], env)).code).toBe(0);
        expect(await launcherExit).toEqual([0, null]);
      } finally {
        launcher.kill('SIGTERM');
        await launcherExit;
      }
    } finally {
      await server.close();
      removeDir(home);
      removeDir(paths.workRoot);
    }
  });

  it('recognizes an older worker with the marker in its original arguments', async () => {
    const runId = 'older-worker';
    const worker = spawn(process.execPath, [
      '-e',
      'console.log("ready"); setInterval(() => {}, 1_000);',
      '--',
      workerMarker(runId),
    ]);
    const exited = once(worker, 'exit');
    try {
      await once(worker.stdout, 'data');
      const pid = worker.pid!;
      expect(commandLine(pid).split('\0').at(-1)).toBe(workerMarker(runId));
      expect(isOurWorker(pid, runId)).toBe(true);
      expect(isOurWorker(pid, 'different-run')).toBe(false);
    } finally {
      worker.kill('SIGTERM');
      await exited;
    }
  });
});
