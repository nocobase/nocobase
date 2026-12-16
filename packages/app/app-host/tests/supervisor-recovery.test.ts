import { spawn, type ChildProcess } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it, vi } from 'vitest';
import { AppHostSupervisor } from '../dist/supervisor.js';
import type {
  HostManagementService,
  HostDeploymentSet,
} from '../dist/management/index.js';

vi.mock('node:child_process', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:child_process')>()),
  spawn: vi.fn(),
}));

let supervisor: AppHostSupervisor | undefined;
afterEach(async () => {
  await supervisor?.shutdown();
});
it('forwards controller-owned recovery targets without keeping a second snapshot', async () => {
  supervisor = AppHostSupervisor.initialize({
    mode: 'managed',
    enabled: false,
  });
  const restoreDeploymentSet = vi
    .fn()
    .mockRejectedValueOnce(new Error('Host exited'))
    .mockResolvedValue({ accepted: true, status: {} });
  vi.spyOn(supervisor, 'getManagementClient').mockResolvedValue({
    restoreDeploymentSet,
  } as unknown as HostManagementService);
  const initial: HostDeploymentSet = { revision: 1, deployments: [] };
  await expect(supervisor.restoreDeploymentSet(initial)).rejects.toThrow(
    'Host exited',
  );
  const latest: HostDeploymentSet = { revision: 2, deployments: [] };
  await supervisor.restoreDeploymentSet(latest);
  expect(restoreDeploymentSet).toHaveBeenLastCalledWith(latest);
  expect('lastDeploymentSet' in supervisor).toBe(false);
});

it('retains a child after a signal error and refuses a replacement until exit is confirmed', async () => {
  const child = Object.assign(new EventEmitter(), {
    pid: 1234,
    kill: vi.fn(() => true),
  });
  vi.mocked(spawn).mockReturnValue(child as unknown as ChildProcess);
  const health = createServer((_, res) => res.end('ok'));
  health.listen(0, '127.0.0.1');
  await once(health, 'listening');
  try {
    supervisor = AppHostSupervisor.create({
      mode: 'standalone',
      driver: 'node',
      port: (health.address() as AddressInfo).port,
      shutdownTimeoutMs: 10,
    });
    await supervisor.ensureStarted();
    child.emit('error', new Error('Signal failed'));
    expect(supervisor.getInfo().pid).toBe(child.pid);

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await Promise.all([
      expect(supervisor.restart('rotation')).rejects.toThrow('did not exit'),
      vi.runAllTimersAsync(),
    ]);
    expect(child.kill.mock.calls).toEqual([['SIGTERM'], ['SIGKILL']]);
    await expect(supervisor.ensureStarted()).rejects.toThrow(
      'exit has not been confirmed',
    );
    expect(spawn).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
    child.emit('exit', 0, null);
    health.close();
    await once(health, 'close');
  }
});
