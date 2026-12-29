import {
  chmodSync,
  mkdirSync,
  writeFileSync,
  symlinkSync,
  existsSync,
} from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as runTemp from '../src/core/run-temp.ts';
import { workspaceRecordPath } from '../src/core/checkout.ts';
import { spoolPaths } from '../src/core/events.ts';
import { RunnerDaemon, type DaemonOptions } from '../src/core/loop.ts';
import { readConnections, readSettings } from '../src/lib/config.ts';
import { runnerPaths } from '../src/lib/home.ts';
import { RUNNER_ROUTES } from '../src/protocol/index.ts';
import { FakeServer, waitFor } from './fake-server.ts';
import {
  cliEnv,
  FAST_TIMINGS,
  registerRunner,
  removeDir,
  tempDir,
  writeFakeCli,
} from './helpers.ts';

describe('claiming and pruning the shared store', () => {
  let server: FakeServer;
  let home: string;
  const daemons: RunnerDaemon[] = [];

  beforeEach(async () => {
    server = new FakeServer();
    await server.listen();
    home = tempDir('nocobase-runner-prune-claims-');
    vi.stubEnv('NOCOBASE_RUNNER_ADAPTER', 'echo');
    await registerRunner(server.url, cliEnv(home), [
      '--cli',
      `appcli=${writeFakeCli(home)}`,
    ]);
  });

  afterEach(async () => {
    for (const runner of daemons.splice(0)) await runner.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await server.close();
    removeDir(home);
    removeDir(`${home}-work`);
  });

  const daemon = async (
    pruneStore: DaemonOptions['pruneStore'],
    readDisk?: DaemonOptions['readDisk'],
    heartbeatIntervalMs = FAST_TIMINGS.heartbeatIntervalMs,
  ) => {
    const paths = runnerPaths(home, `${home}-work`);
    const connections = await readConnections(paths);
    const [connection] = connections;
    if (connection === undefined) throw new Error('Not registered.');
    const runner = new RunnerDaemon({
      paths,
      settings: await readSettings(paths),
      connections,
      adapters: new Map(),
      timings: { ...FAST_TIMINGS, heartbeatIntervalMs },
      log: () => {},
      pruneStore,
      ...(readDisk ? { readDisk } : {}),
    });
    // These tests exercise claim internals without start(), after an initial configuration handshake.
    runner['links'][0]!.capacity = { slots: 1, toolSlots: {} };
    runner['links'][0]!.heartbeatHealthy = true;
    daemons.push(runner);
    return runner;
  };

  async function claimDelays(
    responses: (number | 'claimed' | 'error' | 'wake')[],
    timeout = 25_000,
    fallback = 15_000,
  ) {
    const runner = await daemon(async () => true);
    Object.assign(runner['timings'], {
      pollTimeoutMs: timeout,
      pollFallbackMs: fallback,
    });
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(1);
    const delays: number[] = [];
    let finished: number | undefined;
    runner['claimFrom'] = async () => {
      if (finished !== undefined) delays.push(Date.now() - finished);
      const response = responses.shift();
      if (response === undefined) {
        runner['stopping'].abort();
        return 0;
      }
      await new Promise((resolve) =>
        setTimeout(resolve, typeof response === 'number' ? response : 50),
      );
      finished = Date.now();
      if (response === 'error') throw new Error('offline');
      if (response === 'wake') runner['wake']();
      return response === 'claimed' ? 1 : 0;
    };
    const loop = runner['claim']();
    await vi.runAllTimersAsync();
    await loop;
    vi.useRealTimers();
    return delays;
  }

  it('reconnects after normal early wakes and backs off only from the third fast empty poll', async () => {
    expect(await claimDelays([1500, 100, 100, 50, 50, 50, 50, 50, 50])).toEqual(
      [0, 0, 0, 1000, 2000, 4000, 8000, 15000, 15000],
    );
  });

  it.each([1000, 25000, 'claimed', 'wake', 'error'] as const)(
    'resets the empty streak on %s without stacking delays',
    async (response) => {
      expect(await claimDelays([50, 50, 50, response, 50, 50])).toEqual([
        0,
        0,
        1000,
        response === 'error' ? 2000 : 0,
        0,
        0,
      ]);
    },
  );

  it('scales the short poll threshold and backoff cap for small timeouts', async () => {
    expect(
      await claimDelays([50, 50, 200, 50, 50, 100, 99, 99, 99], 200, 200),
    ).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 200]);
  });

  const abandoned = () => {
    const dir = path.join(`${home}-work`, 'app', 'abandoned-task');
    const record = workspaceRecordPath(runnerPaths(home, `${home}-work`), dir);
    mkdirSync(dir, { recursive: true });
    mkdirSync(path.dirname(record), { recursive: true });
    writeFileSync(
      record,
      JSON.stringify({
        subjectKey: 'abandoned-task',
        repos: [],
        lastUsedAt: new Date(Date.now() - 40 * 86_400_000).toISOString(),
      }),
    );
  };

  it('skips temporary and expired directories when stopped while waiting for a claim', async () => {
    const runner = await daemon(async () => true);
    abandoned();
    const temporary = vi.spyOn(runTemp, 'gcRunTemps');
    runner['claimsInFlight'] = 1;
    const collection = runner.collectGarbage();
    const stopping = runner.stop();
    runner['claimsInFlight'] = 0;
    await Promise.all([collection, stopping]);
    expect.soft(temporary).not.toHaveBeenCalled();
    expect(existsSync(path.join(`${home}-work`, 'app', 'abandoned-task'))).toBe(
      true,
    );
  });

  it('still updates disk state, expires workspaces and prunes when temporary GC fails', async () => {
    const prune = vi.fn(async () => true);
    const runner = await daemon(prune, async () => ({
      freeBytes: 10 * 1024 ** 3,
      totalBytes: 100 * 1024 ** 3,
    }));
    runner['diskPaused'] = true;
    abandoned();
    vi.spyOn(runTemp, 'gcRunTemps').mockRejectedValueOnce(new Error('EPERM'));
    const log = vi.spyOn(runner['options'], 'log');
    await runner.collectGarbage();
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('temporary directory cleanup failed'),
    );
    expect(runner['diskPaused']).toBe(false);
    expect(existsSync(path.join(`${home}-work`, 'app', 'abandoned-task'))).toBe(
      false,
    );
    expect(prune).toHaveBeenCalledOnce();
    expect(runner['pruneDue']).toBe(false);
  });

  it('日志清理失败只记录错误，仍回收过期工作目录', async () => {
    const runner = await daemon(async () => true);
    const paths = runnerPaths(home, `${home}-work`);
    mkdirSync(paths.logsDir, { recursive: true });
    const outside = path.join(home, 'other-logs');
    mkdirSync(outside);
    writeFileSync(path.join(outside, 'untouched.log'), 'keep');
    symlinkSync(outside, path.join(paths.logsDir, 'runs'));
    abandoned();
    const log = vi.spyOn(runner['options'], 'log');
    await runner.collectGarbage();
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('gc: log cleanup failed:'),
    );
    expect(existsSync(path.join(paths.workRoot, 'app', 'abandoned-task'))).toBe(
      false,
    );
    expect(existsSync(path.join(outside, 'untouched.log'))).toBe(true);
  });

  /** Holds a real server response after it has assigned any leases, before the daemon receives it. */
  const holdClaim = (runner: RunnerDaemon) => {
    const link = runner['links'][0]!;
    const received = Promise.withResolvers<void>();
    const deliver = Promise.withResolvers<void>();
    const request = link.client.request.bind(link.client);
    const spy = vi
      .spyOn(link.client, 'request')
      .mockImplementation(async (...args) => {
        const response = await request(...args);
        if (args[1] === RUNNER_ROUTES.claim) {
          received.resolve();
          await deliver.promise;
        }
        return response;
      });
    return { link, received, deliver, spy };
  };

  it('finishes a received claim and worker startup before pruning, without delaying lease renewal', async () => {
    const prune = vi.fn(async () => true);
    const runner = await daemon(prune);
    const run = server.enqueue({
      subject: { key: 'install-task' },
      prompt: { system: '', turn: 'sleep 1000\nsay done', session: 'fresh' },
    });
    const { link, received, deliver } = holdClaim(runner);
    const checkingPolicy = Promise.withResolvers<void>();
    const finishPolicy = Promise.withResolvers<void>();
    const policy = runner['policyOf'].bind(runner);
    vi.spyOn(
      runner as unknown as { policyOf: typeof policy },
      'policyOf',
    ).mockImplementation(async (...args: Parameters<typeof policy>) => {
      checkingPolicy.resolve();
      await finishPolicy.promise;
      return policy(...args);
    });
    const supervisor = runner['supervisor'];
    const spawn = supervisor.spawn.bind(supervisor);
    const starting = Promise.withResolvers<void>();
    const finishStart = Promise.withResolvers<void>();
    vi.spyOn(supervisor, 'spawn').mockImplementation(async (...args) => {
      starting.resolve();
      await finishStart.promise;
      return spawn(...args);
    });

    const claim = runner['claimFrom'](link, 1, false);
    await received.promise;
    abandoned();
    const collection = runner['collectGarbage']();
    await waitFor(() => runner['collecting'] !== undefined);
    expect(prune).not.toHaveBeenCalled();
    deliver.resolve();
    await checkingPolicy.promise;
    expect(prune).not.toHaveBeenCalled();
    finishPolicy.resolve();
    await starting.promise;
    await runner.pruneStore();
    expect(prune).not.toHaveBeenCalled();
    finishStart.resolve();
    expect(await claim).toBe(1);
    await collection;
    await waitFor(() => run.leases > 0);
    expect(prune).not.toHaveBeenCalled();
    await waitFor(() => prune.mock.calls.length === 1);
    expect(run.complete).toBeDefined();
  });

  it('continues claiming during periodic collection', async () => {
    const runner = await daemon(async () => true);
    const link = runner['links'][0]!;
    server.workspaceReporting = { intervalMs: 60_000 };
    await runner.heartbeat(link);
    const reporting = Promise.withResolvers<void>();
    const finishReport = Promise.withResolvers<void>();
    const request = link.client.request.bind(link.client);
    vi.spyOn(link.client, 'request').mockImplementation(async (...args) => {
      if (args[1] === RUNNER_ROUTES.workspaces) {
        reporting.resolve();
        await finishReport.promise;
      }
      return request(...args);
    });
    const run = server.enqueue({ subject: { key: 'during-collection' } });
    const collection = runner['collectGarbage']();
    await reporting.promise;
    expect(runner['collecting']).toBeDefined();
    expect(await runner['claimFrom'](link, 1, false)).toBe(1);
    expect(run.status).toBe('dispatched');
    expect(runner['collecting']).toBeDefined();
    finishReport.resolve();
    await collection;
    await waitFor(() => run.complete);
  });

  it('waits for an outstanding claim when the last worker exits', async () => {
    const prune = vi.fn(async () => true);
    const runner = await daemon(prune);
    const link = runner['links'][0]!;
    server.enqueue({
      subject: { key: 'active-task' },
      prompt: { system: '', turn: 'sleep 500\nsay done', session: 'fresh' },
    });
    await runner['claimFrom'](link, 1, false);
    const [worker] = runner['supervisor'].runs.values();
    if (worker === undefined) throw new Error('No worker started.');
    const { received, deliver } = holdClaim(runner);
    const pending = runner['claimFrom'](link, 1, false);
    await received.promise;
    abandoned();
    const collection = runner['collectGarbage']();
    await worker.exited;
    expect(runner.activeRuns).toEqual([]);
    expect(prune).not.toHaveBeenCalled();
    deliver.resolve();
    expect(await pending).toBe(0);
    await collection;
    expect(prune).toHaveBeenCalledOnce();
  });

  it('sends no new claim while pruning, then claims and starts work after it finishes', async () => {
    const started = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const runner = await daemon(async () => {
      started.resolve();
      await finish.promise;
      return true;
    });
    const run = server.enqueue({ subject: { key: 'queued-task' } });
    const link = runner['links'][0]!;
    const request = vi.spyOn(link.client, 'request');
    abandoned();
    const collection = runner['collectGarbage']();
    await started.promise;
    expect(await runner['claimFrom'](link, 1, false)).toBe(0);
    expect(request).not.toHaveBeenCalled();
    expect(run.status).toBe('queued');
    await runner.heartbeat(link);
    expect(server.lastHeartbeat()?.load).toMatchObject({
      free: 0,
      draining: 'pruning',
    });
    finish.resolve();
    await collection;
    expect(await runner['claimFrom'](link, 1, false)).toBe(1);
    await waitFor(() => run.complete);
  });

  it('pauses new claims when cleanup cannot recover space and resumes on heartbeat without any worker exit', async () => {
    let freeBytes = 0;
    const runner = await daemon(
      async () => true,
      async () => ({ freeBytes, totalBytes: 100 * 1024 ** 3 }),
    );
    const run = server.enqueue({ subject: { key: 'waiting-for-space' } });
    await runner.start();
    await waitFor(() => runner['diskPaused'] && !runner['collecting']);
    expect(run.status).toBe('queued');
    expect(runner.activeRuns).toEqual([]);
    freeBytes = 10 * 1024 ** 3;
    await waitFor(() => run.complete);
    expect(runner['diskPaused']).toBe(false);
  });

  it('collects immediately when a heartbeat first discovers pressure, without collecting again on every heartbeat', async () => {
    let freeBytes = 10 * 1024 ** 3;
    const runner = await daemon(
      async () => true,
      async () => ({ freeBytes, totalBytes: 100 * 1024 ** 3 }),
    );
    const link = runner['links'][0]!;
    server.capacity = { slots: 1, toolSlots: { claude: 1 } };
    await runner.heartbeat(link);
    const collect = vi.spyOn(runner, 'collectGarbage');
    freeBytes = 0;
    await runner.heartbeat(link);
    await runner['collecting'];
    expect(collect).toHaveBeenCalledOnce();
    expect(runner['diskPaused']).toBe(true);
    expect(server.lastHeartbeat()?.load).toMatchObject({
      draining: 'diskLow',
      free: 0,
      tools: { claude: { free: 0 } },
    });
    await runner.heartbeat(link);
    expect(collect).toHaveBeenCalledOnce();
    freeBytes = 10 * 1024 ** 3;
    await runner.heartbeat(link);
    expect(runner['diskPaused']).toBe(false);
    expect(server.lastHeartbeat()?.load).not.toHaveProperty('draining');
    expect(server.lastHeartbeat()?.load.free).toBeGreaterThan(0);
  });

  it.each([null, { bytes: 1 }])(
    'wakes waiting claims immediately when the server sets %j',
    async (minFreeDisk) => {
      const gb = 1024 ** 3;
      const read = vi.fn(async () => ({
        freeBytes: 2 * gb,
        totalBytes: 100 * gb,
      }));
      const runner = await daemon(async () => true, read, 60_000);
      const link = runner['links'][0]!;
      server.minFreeDisk = { percent: 10 };
      await runner.start();
      await runner['collecting'];
      expect(server.lastHeartbeat()?.disk?.minFreeBytes).toBe(10 * gb);
      expect(server.lastHeartbeat()?.load.draining).toBe('diskLow');
      await waitFor(() => !!runner['slotFreed']);
      const run = server.enqueue({ subject: { key: 'pressure' } });
      const reports = server.runners.get('runner-1')!.heartbeats;
      const before = reports.length;
      read.mockClear();
      await runner.heartbeat(link);
      expect(read).toHaveBeenCalledOnce();
      expect(reports).toHaveLength(before + 1);
      expect(run.status).toBe('queued');
      server.minFreeDisk = minFreeDisk;
      await runner.heartbeat(link);
      expect(reports).toHaveLength(before + 3);
      expect(server.lastHeartbeat()?.disk?.minFreeBytes).toBe(
        minFreeDisk?.bytes,
      );
      expect(server.lastHeartbeat()?.load.draining).toBeUndefined();
      await waitFor(() => run.complete);
    },
  );

  it('drops and restores shared disk reserves as links disconnect, reconnect or lose compatibility', async () => {
    const second = new FakeServer({ app: { id: 'second', name: 'Second' } });
    await second.listen();
    try {
      await second.seedRunner(home);
      second.workspaceReporting = { intervalMs: 60_000 };
      const gb = 1024 ** 3;
      const runner = await daemon(
        async () => true,
        async () => ({ freeBytes: 6 * gb, totalBytes: 100 * gb }),
      );
      const strict = runner['links'].find((link) => link.key === 'second')!;
      const other = runner['links'].find((link) => link !== strict)!;
      server.minFreeDisk = null;
      await runner.heartbeat(other);
      await runner.heartbeat(strict);
      expect(second.lastHeartbeat()?.disk?.minFreeBytes).toBe(5 * gb);
      second.minFreeDisk = { percent: 10 };
      await runner.heartbeat(strict);
      await runner['collecting'];
      expect(second.workspaceReports.at(-1)?.disk?.minFreeBytes).toBe(10 * gb);
      expect(second.lastHeartbeat()?.load.draining).toBe('diskLow');
      vi.spyOn(strict.client, 'post').mockRejectedValueOnce(
        new Error('offline'),
      );
      await runner.heartbeat(strict);
      expect(runner['diskPaused']).toBe(false);
      await runner.heartbeat(strict);
      expect(second.lastHeartbeat()?.load.draining).toBe('diskLow');
      second.unsupported = 'verdict';
      await runner.heartbeat(strict);
      expect(second.lastHeartbeat()?.load.draining).toBeUndefined();
      second.unsupported = undefined;
      await runner.heartbeat(strict);
      expect(second.lastHeartbeat()?.load.draining).toBe('diskLow');
      second.authFailure = {
        route: RUNNER_ROUTES.heartbeat,
        reason: 'RUNNER_REVOKED',
      };
      await runner.heartbeat(strict);
      expect(runner['diskPaused']).toBe(false);
    } finally {
      await second.close();
    }
  });

  it('honors a heartbeat pause that arrives while the claim disk probe is still pending', async () => {
    const probing = Promise.withResolvers<void>();
    const probe = Promise.withResolvers<{
      freeBytes: number;
      totalBytes: number;
    }>();
    let first = true;
    const runner = await daemon(
      async () => true,
      async () => {
        if (first) {
          first = false;
          probing.resolve();
          return probe.promise;
        }
        return { freeBytes: 0, totalBytes: 100 * 1024 ** 3 };
      },
    );
    const link = runner['links'][0]!;
    const run = server.enqueue({ subject: { key: 'probe-pause-race' } });
    const claim = runner['claimFrom'](link, 1, false);
    await probing.promise;
    await runner.heartbeat(link);
    await runner['collecting'];
    expect(runner['diskPaused']).toBe(true);
    probe.resolve({ freeBytes: 10 * 1024 ** 3, totalBytes: 100 * 1024 ** 3 });
    expect(await claim).toBe(0);
    expect(run.status).toBe('queued');
  });

  it('reports disk-full worker spawn failures and failed tool output with the dedicated reason', async () => {
    const runner = await daemon(async () => true);
    const link = runner['links'][0]!;
    const failedSpawn = server.enqueue({ subject: { key: 'spawn-disk-full' } });
    const spy = vi
      .spyOn(runner['supervisor'], 'spawn')
      .mockRejectedValueOnce(
        Object.assign(new Error('write'), { code: 'ENOSPC' }),
      );
    expect(await runner['claimFrom'](link, 1, false)).toBe(1);
    expect(failedSpawn.fail?.reason).toBe('runnerDiskFull');
    spy.mockRestore();
    const failedTool = server.enqueue({
      subject: { key: 'tool-disk-full' },
      prompt: {
        system: '',
        turn: 'sleep 1000\nsay before failure\nfail toolProcess No space left on device',
        session: 'fresh',
      },
    });
    expect(await runner['claimFrom'](link, 1, false)).toBe(1);
    await waitFor(() => failedTool.start);
    const ack = spoolPaths(
      runnerPaths(home, `${home}-work`).runsDir,
      failedTool.payload.run.id,
    ).ack;
    writeFileSync(ack, '0');
    chmodSync(ack, 0o400);
    await waitFor(() => failedTool.fail);
    expect(failedTool.fail?.reason).toBe('runnerDiskFull');
  });

  it('releases the claim exclusion after a failed request so pending cleanup can proceed', async () => {
    const prune = vi.fn(async () => true);
    const runner = await daemon(prune);
    const link = runner['links'][0]!;
    const response = Promise.withResolvers<never>();
    vi.spyOn(link.client, 'request').mockReturnValue(response.promise);
    const claim = runner['claimFrom'](link, 1, false);
    // Observe rejection while driving the response, before asserting the settled claim below.
    void claim.catch(() => undefined);
    await waitFor(() => runner['claimsInFlight'] === 1);
    abandoned();
    const collection = runner['collectGarbage']();
    expect(prune).not.toHaveBeenCalled();
    response.reject(new Error('claim unavailable'));
    await expect(claim).rejects.toThrow('claim unavailable');
    await collection;
    expect(prune).toHaveBeenCalledOnce();
  });

  it.each(['false', 'rejection'] as const)(
    'retains cleanup after %s, backs off, and retries without removing another directory',
    async (failure) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const prune = vi.fn(async () => true);
      if (failure === 'false') prune.mockResolvedValueOnce(false);
      else prune.mockRejectedValueOnce(new Error('prune unavailable'));
      const runner = await daemon(prune);
      abandoned();
      await runner['collectGarbage']();
      expect(prune).toHaveBeenCalledTimes(1);
      await runner.pruneStore();
      await runner['collectGarbage']();
      expect(prune).toHaveBeenCalledTimes(1);
      vi.setSystemTime(Date.now() + 5 * 60_000);
      await runner['collectGarbage']();
      expect(prune).toHaveBeenCalledTimes(2);
      vi.setSystemTime(Date.now() + 5 * 60_000);
      await runner['collectGarbage']();
      expect(prune).toHaveBeenCalledTimes(2);
    },
  );
});
