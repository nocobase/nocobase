import { chmod, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, it, vi } from 'vitest';

import { createEchoAdapter } from '../src/agent/adapters/echo.ts';
import {
  detectInstalledTools,
  InstalledToolsCache,
  INSTALLED_TOOLS_TTL_MS,
} from '../src/core/installed-tools.ts';
import { RunnerDaemon } from '../src/core/loop.ts';
import { readConnections, readSettings } from '../src/lib/config.ts';
import { runnerPaths } from '../src/lib/home.ts';
import { FakeServer } from './fake-server.ts';
import {
  cliEnv,
  registerRunner,
  removeDir,
  tempDir,
  workRootOf,
} from './helpers.ts';

async function program(dir: string, name: string): Promise<void> {
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, name);
  await writeFile(file, '#!/bin/sh\nexit 0\n');
  await chmod(file, 0o755);
}

it.skipIf(process.platform === 'win32')(
  'finds installed coding tools by their programs without running them',
  async () => {
    const home = tempDir('installed-tools-');
    try {
      const bin = path.join(home, 'bin');
      await program(bin, 'claude');
      await program(bin, 'opencode');
      // Home-relative launcher directories count too (`~/.local/bin` for Antigravity's `agy`).
      await program(path.join(home, '.local', 'bin'), 'agy');
      // A file that is not executable is not a program.
      await writeFile(path.join(bin, 'codex'), '');
      expect(await detectInstalledTools({ PATH: bin, HOME: home })).toEqual(
        expect.arrayContaining(['claude', 'opencode', 'antigravity']),
      );
      expect(
        await detectInstalledTools({ PATH: bin, HOME: home }),
      ).not.toContain('codex');
      expect(
        await detectInstalledTools({
          PATH: path.join(home, 'none'),
          HOME: path.join(home, 'none'),
        }),
      ).toEqual([]);
    } finally {
      removeDir(home);
    }
  },
);

it('reuses one look for a while and leaves the report out when the look fails', async () => {
  let now = 0;
  const detect = vi.fn(async () => ['claude' as const]);
  const cache = new InstalledToolsCache(detect, () => now);
  expect(await cache.get('a', {})).toEqual(['claude']);
  expect(await cache.get('a', {})).toEqual(['claude']);
  expect(detect).toHaveBeenCalledTimes(1);
  now += INSTALLED_TOOLS_TTL_MS;
  await cache.get('a', {});
  await cache.get('b', {});
  expect(detect).toHaveBeenCalledTimes(3);
  const failing = new InstalledToolsCache(async () => {
    throw new Error('unreadable');
  });
  expect(await failing.get('a', {})).toBeUndefined();
});

it.skipIf(process.platform === 'win32')(
  'reports installed tools on registration and heartbeats',
  async () => {
    const home = tempDir('installed-report-');
    const server = new FakeServer();
    let daemon: RunnerDaemon | undefined;
    try {
      await server.listen();
      const bin = path.join(home, 'bin');
      await program(bin, 'codex');
      await registerRunner(
        server.url,
        cliEnv(home, {
          PATH: `${bin}${path.delimiter}${process.env.PATH ?? ''}`,
        }),
      );
      const registered = [...server['runners'].values()][0]!.register;
      expect(registered.installedTools).toContain('codex');
      const paths = runnerPaths(home, workRootOf(home));
      daemon = new RunnerDaemon({
        paths,
        settings: await readSettings(paths),
        connections: await readConnections(paths),
        adapters: new Map([['claude', createEchoAdapter()]]),
        detectInstalledTools: async () => ['claude', 'pi'],
        readDisk: async () => undefined,
        timings: {
          heartbeatIntervalMs: 60_000,
          pollTimeoutMs: 100,
          pollFallbackMs: 100,
        },
        log: () => {},
      });
      await daemon.start();
      await daemon.heartbeat(daemon['links'][0]!);
      expect(server.lastHeartbeat()?.installedTools).toEqual(['claude', 'pi']);
    } finally {
      await daemon?.stop();
      await server.close();
      removeDir(home);
      removeDir(workRootOf(home));
    }
  },
  30_000,
);
