import { readFileSync } from 'node:fs';
import { freemem, totalmem } from 'node:os';
import { afterEach, expect, it, vi } from 'vitest';
import { sampleNodeMemory } from '@nocobase/app-host/management';
import { sampleHostMemory } from '../src/memory.js';

vi.mock('node:fs', async (original) => {
  const actual = await original<typeof import('node:fs')>();
  return { ...actual, readFileSync: vi.fn(actual.readFileSync) };
});
vi.mock('node:os', async (original) => {
  const actual = await original<typeof import('node:os')>();
  return { ...actual, freemem: vi.fn(actual.freemem) };
});
afterEach(() => {
  vi.restoreAllMocks();
});

it('uses the tighter native process/cgroup and host available-memory budgets', () => {
  vi.spyOn(process, 'availableMemory').mockReturnValue(200 * 1024);
  vi.mocked(readFileSync).mockReturnValue('MemAvailable: 500 kB\n');
  expect(sampleHostMemory().available).toBe(200 * 1024);
  vi.mocked(readFileSync).mockReturnValue('MemAvailable: 100 kB\n');
  expect(sampleHostMemory().available).toBe(100 * 1024);
});

it('falls back conservatively when Linux memory information is unavailable', () => {
  vi.spyOn(process, 'availableMemory').mockReturnValue(200 * 1024);
  vi.mocked(freemem).mockReturnValue(100 * 1024);
  vi.mocked(readFileSync).mockImplementation(() => {
    throw new Error('not Linux');
  });
  expect(sampleHostMemory().available).toBe(100 * 1024);
});

it('keeps heap and RSS as independent measurements', () => {
  vi.spyOn(process, 'memoryUsage').mockReturnValue({
    heapUsed: 100,
    heapTotal: 200,
    rss: 400,
    external: 20,
    arrayBuffers: 10,
  });
  expect(sampleHostMemory()).toMatchObject({ heapUsed: 100, rss: 400 });
});

it.runIf(process.platform === 'linux').each([
  ['v2', '0::/tenant', '/tenant', 'inactive_file 300', 400],
  ['v2 root', '0::/', '', 'inactive_file 900', 600],
  [
    'v1',
    '5:cpu,memory:/app\n0::/',
    '/memory/app',
    'inactive_file 10\ntotal_inactive_file 250',
    350,
  ],
  ['v1 local', '5:memory:/', '/memory', 'inactive_file 200', 300],
  [
    'v1 container mount',
    '5:memory:/docker/abc',
    '/memory',
    'total_inactive_file 250',
    350,
  ],
  [
    'v1 outside namespace',
    '5:memory:/../docker/abc',
    '/memory',
    'inactive_file 200',
    300,
  ],
  ['v1 both paths unavailable', '5:memory:/docker/abc', '/memory', null, 100],
  ['v2 never borrows root cache', '0::/missing', '', 'inactive_file 400', 100],
  ['active and shared only', '0::/', '', 'active_file 500\nshmem 400', 100],
  ['invalid statistic', '0::/', '', 'inactive_file -200', 100],
  ['read error', '0::/', '', null, 100],
] as const)(
  'accounts for reclaimable cache with %s',
  (_, groups, directory, stats, expected) => {
    vi.spyOn(process, 'constrainedMemory').mockReturnValue(600);
    vi.spyOn(process, 'availableMemory').mockReturnValue(100);
    vi.mocked(readFileSync).mockImplementation((path) => {
      if (path === '/proc/meminfo') return 'MemAvailable: 1 kB\n';
      if (path === '/proc/self/cgroup') return groups;
      if (path === `/sys/fs/cgroup${directory}/memory.stat` && stats !== null)
        return stats;
      throw new Error('unavailable');
    });
    expect(sampleHostMemory().available).toBe(expected);
    vi.mocked(readFileSync).mockReturnValueOnce('MemAvailable: 0 kB\n');
    expect(sampleHostMemory().available).toBe(0);
  },
);

it('keeps native availability without a cgroup limit', () => {
  vi.spyOn(process, 'constrainedMemory').mockReturnValue(0);
  vi.spyOn(process, 'availableMemory').mockReturnValue(100);
  vi.mocked(readFileSync).mockReturnValue(
    'MemAvailable: 1 kB\n0::/\ninactive_file 500',
  );
  expect(sampleHostMemory().available).toBe(100);
  expect(sampleNodeMemory()).toEqual({
    totalBytes: totalmem(),
    availableBytes: 100,
  });
});

it.runIf(process.platform === 'linux').each([
  ['600', 300],
  ['800', 100],
  ['950', 0],
  ['invalid', 0],
  [null, 0],
] as const)(
  'discounts usage above memory.high when memory.current is %s',
  (current, expected) => {
    vi.spyOn(process, 'constrainedMemory').mockReturnValue(600);
    vi.spyOn(process, 'availableMemory').mockReturnValue(0);
    vi.mocked(readFileSync).mockImplementation((path) => {
      if (path === '/proc/meminfo') return 'MemAvailable: 1 kB\n';
      if (path === '/proc/self/cgroup') return '0::/tenant';
      if (path === '/sys/fs/cgroup/tenant/memory.stat')
        return 'inactive_file 300';
      if (path === '/sys/fs/cgroup/tenant/memory.current' && current !== null)
        return current;
      throw new Error('unavailable');
    });
    expect(sampleHostMemory().available).toBe(expected);
  },
);

const MiB = 1024 ** 2;

it.runIf(process.platform === 'linux').each([
  ['v1 soft limit', '5:memory:/tenant', 'memory/tenant', 1000, 0],
  ['v2 high limit', '0::/tenant', 'tenant', 1000, 0],
  ['v1 partial reclaim', '5:memory:/tenant', 'memory/tenant', 800, 112],
  ['v1 mount fallback', '5:memory:/docker/abc', 'memory', 800, 112],
  ['v1 missing usage', '5:memory:/tenant', 'memory/tenant', null, 0],
  ['v1 invalid usage', '5:memory:/tenant', 'memory/tenant', 'invalid', 0],
] as const)(
  'reports the effective limit and remaining cache for %s',
  (_, groups, directory, usage, expected) => {
    vi.spyOn(process, 'constrainedMemory').mockReturnValue(512 * MiB);
    vi.spyOn(process, 'availableMemory').mockReturnValue(0);
    const base = `/sys/fs/cgroup/${directory}`;
    const usageFile = groups.startsWith('0::')
      ? 'memory.current'
      : 'memory.usage_in_bytes';
    vi.mocked(readFileSync).mockImplementation((path) => {
      if (path === '/proc/meminfo') return 'MemAvailable: 1048576 kB\n';
      if (path === '/proc/self/cgroup') return groups;
      if (path === `${base}/memory.stat`) return `inactive_file ${400 * MiB}\n`;
      if (path === `${base}/${usageFile}` && usage !== null)
        return typeof usage === 'number' ? String(usage * MiB) : usage;
      throw new Error('unavailable');
    });
    expect(sampleHostMemory().available).toBe(expected * MiB);
    expect(sampleNodeMemory()).toEqual({
      totalBytes: 512 * MiB,
      availableBytes: expected * MiB,
    });
  },
);
