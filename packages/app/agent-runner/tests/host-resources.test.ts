import fs from 'node:fs/promises';
import os from 'node:os';
import { afterEach, expect, it, vi } from 'vitest';
import { createHostResourceSampler } from '../src/core/host-resources.ts';

const run = vi.hoisted(() => vi.fn());
vi.mock('node:child_process', () => ({
  execFile: Object.assign(() => {}, {
    [Symbol.for('nodejs.util.promisify.custom')]: run,
  }),
}));

afterEach(() => {
  vi.restoreAllMocks();
  run.mockReset();
});

function cpu(user: number, idle: number, irq = 0): os.CpuInfo {
  return {
    model: 'test',
    speed: 1,
    times: { user, idle, irq, nice: 0, sys: 0 },
  };
}

it('weights CPU usage by elapsed ticks across cores for each application', async () => {
  const cpus = vi
    .spyOn(os, 'cpus')
    .mockReturnValue([cpu(1000, 10), cpu(500, 10)]);
  const sample = createHostResourceSampler();
  expect((await sample()).cpuPercent).toBeUndefined();
  cpus.mockReturnValue([cpu(1010, 10), cpu(505, 90, 5)]);
  expect((await createHostResourceSampler()()).cpuPercent).toBeUndefined();
  expect(await sample()).toMatchObject({ cpuCores: 2, cpuPercent: 20 });
  expect((await sample()).cpuPercent).toBeUndefined();
  cpus.mockReturnValue([cpu(1010, 20), cpu(505, 100, 5)]);
  expect((await sample()).cpuPercent).toBe(0);
});

it('drops intervals with missing cores, counter resets or a failed CPU read', async () => {
  const sample = createHostResourceSampler();
  const cpus = vi.spyOn(os, 'cpus').mockReturnValue([cpu(10, 10), cpu(10, 10)]);
  await sample();
  cpus.mockReturnValue([cpu(30, 30)]);
  expect((await sample()).cpuPercent).toBeUndefined();
  cpus.mockReturnValue([cpu(10, 60)]);
  expect((await sample()).cpuPercent).toBeUndefined();
  cpus.mockImplementationOnce(() => {
    throw new Error('unavailable');
  });
  expect((await sample()).cpuCores).toBeUndefined();
  cpus.mockReturnValue([cpu(90, 80)]);
  expect((await sample()).cpuPercent).toBeUndefined();
  cpus.mockReturnValue([cpu(100, 80)]);
  expect((await sample()).cpuPercent).toBe(100);
});

it('uses Linux MemAvailable and reports swap in bytes, including disabled swap', async () => {
  vi.spyOn(os, 'platform').mockReturnValue('linux');
  vi.spyOn(fs, 'readFile')
    .mockResolvedValueOnce(
      'MemFree: 10 kB\nMemAvailable:   1234 kB\nSwapTotal: 800 kB\nSwapFree: 300 kB\n',
    )
    .mockResolvedValueOnce('SwapTotal: 0 kB\nSwapFree: 0 kB\n')
    .mockResolvedValueOnce(
      'MemAvailable: bad kB\nSwapTotal: 10 kB\nSwapFree: 11 kB\n',
    );
  const sample = createHostResourceSampler();
  expect(await sample()).toMatchObject({
    memoryAvailableBytes: 1234 * 1024,
    swapTotalBytes: 800 * 1024,
    swapUsedBytes: 500 * 1024,
  });
  expect(await sample()).toMatchObject({ swapTotalBytes: 0, swapUsedBytes: 0 });
  const invalid = await sample();
  expect(invalid.memoryAvailableBytes).toBeUndefined();
  expect(invalid.swapUsedBytes).toBeUndefined();
});

it('preserves independent measurements when Linux memory and load reads fail', async () => {
  vi.spyOn(os, 'platform').mockReturnValue('linux');
  vi.spyOn(fs, 'readFile').mockRejectedValue(new Error('unavailable'));
  vi.spyOn(os, 'loadavg').mockImplementation(() => {
    throw new Error('unavailable');
  });
  vi.spyOn(os, 'totalmem').mockReturnValue(8192);
  vi.spyOn(os, 'uptime').mockReturnValue(123.5);
  const report = await createHostResourceSampler()();
  expect(report).toMatchObject({
    memoryTotalBytes: 8192,
    uptimeSeconds: 123.5,
  });
  expect(report.memoryAvailableBytes).toBeUndefined();
  expect(report.swapTotalBytes).toBeUndefined();
  expect(report.swapUsedBytes).toBeUndefined();
  expect(report.loadAvg).toBeUndefined();
});

function vmStat(size: number) {
  return `Mach Virtual Memory Statistics: (page size of ${size} bytes)
Pages free:                12.
Pages inactive:            30.
Pages purgeable:           20.
`;
}

it.each([16384, 4096])(
  'counts only free and inactive macOS pages of %i bytes',
  async (size) => {
    vi.spyOn(os, 'platform').mockReturnValue('darwin');
    const total = vi.spyOn(os, 'totalmem').mockReturnValue(100 * size);
    run.mockResolvedValue({ stdout: vmStat(size) });
    const sample = createHostResourceSampler();
    expect((await sample()).memoryAvailableBytes).toBe(42 * size);
    expect(run).toHaveBeenCalledWith('vm_stat', [], { timeout: 1000 });
    total.mockReturnValue(40 * size);
    expect((await sample()).memoryAvailableBytes).toBe(40 * size);
  },
);

it.each([
  new Error('ENOENT'),
  new Error('ETIMEDOUT'),
  'invalid',
  vmStat(0),
  vmStat(4096).replace('30.', 'unknown'),
  vmStat(4096).replace('12.', '-1.'),
])('falls back to free memory when vm_stat fails (%s)', async (result) => {
  vi.spyOn(os, 'platform').mockReturnValue('darwin');
  vi.spyOn(os, 'freemem').mockReturnValue(4096);
  if (result instanceof Error) run.mockRejectedValue(result);
  else run.mockResolvedValue({ stdout: result });
  expect((await createHostResourceSampler()()).memoryAvailableBytes).toBe(4096);
});

it('uses free memory and omits unsupported Windows load averages', async () => {
  vi.spyOn(os, 'platform').mockReturnValue('win32');
  vi.spyOn(os, 'freemem').mockReturnValue(4096);
  const report = await createHostResourceSampler()();
  expect(report.memoryAvailableBytes).toBe(4096);
  expect(report.loadAvg).toBeUndefined();
  expect(run).not.toHaveBeenCalled();
});
