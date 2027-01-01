import { sampleNodeMemory } from '@nocobase/app-host/management';
import path from 'node:path';
import { lstat, opendir, statfs } from 'node:fs/promises';
import { cpus, loadavg } from 'node:os';
import { setTimeout } from 'node:timers/promises';
import {
  daemonAppIdSchema,
  type InstanceStorageReport,
  type NodeResourceReading,
} from '@nocobase/app-daemon-protocol';

function cpuTimes(): { idle: number; total: number } {
  let idle = 0;
  let total = 0;
  for (const { times } of cpus()) {
    idle += times.idle;
    total += times.user + times.nice + times.sys + times.idle + times.irq;
  }
  return { idle, total };
}

async function cpuPercent(): Promise<number | null> {
  const start = cpuTimes();
  await setTimeout(1000, undefined, { ref: false });
  const end = cpuTimes();
  const total = end.total - start.total;
  const idle = end.idle - start.idle;
  return total > 0 && idle >= 0 && idle <= total
    ? (100 * (total - idle)) / total
    : null;
}

async function disk(directory: string): Promise<NodeResourceReading['disk']> {
  const { bsize, blocks, bfree, bavail } = await statfs(directory);
  if (bsize <= 0 || blocks <= 0 || bfree > blocks) return null;
  return {
    totalBytes: blocks * bsize,
    usedBytes: (blocks - bfree) * bsize,
    availableBytes: Math.max(0, bavail) * bsize,
  };
}

async function loadAverage(): Promise<NodeResourceReading['loadAverage']> {
  if (process.platform === 'win32') return null;
  const [one, five, fifteen] = loadavg();
  return { one, five, fifteen };
}

export async function sampleNodeResources(
  directory: string,
): Promise<NodeResourceReading> {
  const [cpu, mem, filesystem, load] = await Promise.all([
    cpuPercent().catch(() => null),
    Promise.resolve()
      .then(sampleNodeMemory)
      .catch(() => null),
    disk(directory).catch(() => null),
    loadAverage().catch(() => null),
  ]);
  return {
    sampledAt: new Date().toISOString(),
    cpuPercent: cpu,
    memory: mem,
    disk: filesystem,
    loadAverage: load,
  };
}

// Walk one directory at a time. Use logical file lengths and never follow links into other volumes.
async function storageBytes(
  root: string,
  signal: AbortSignal,
): Promise<number> {
  let total = 0;
  const pending = [root];
  while (pending.length) {
    signal.throwIfAborted();
    const directory = pending.pop()!;
    if (!(await lstat(directory)).isDirectory())
      throw new Error('Invalid storage directory');
    for await (const entry of await opendir(directory)) {
      signal.throwIfAborted();
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) pending.push(file);
      else if (entry.isFile()) {
        const stat = await lstat(file);
        if (stat.isFile()) total += stat.size;
      }
    }
  }
  if (!Number.isSafeInteger(total))
    throw new Error('Storage size exceeds safe integer range');
  return total;
}

export async function sampleInstanceStorage(
  directory: string,
  signal: AbortSignal,
): Promise<InstanceStorageReport> {
  const volumes = path.join(directory, 'volumes');
  const bytesByApp: Record<string, number> = {};
  if (!(await lstat(volumes)).isDirectory())
    throw new Error('Invalid volumes directory');
  for await (const entry of await opendir(volumes)) {
    signal.throwIfAborted();
    if (
      !entry.isDirectory() ||
      !daemonAppIdSchema.safeParse(entry.name).success
    )
      continue;
    try {
      bytesByApp[entry.name] = await storageBytes(
        path.join(volumes, entry.name, 'storage'),
        signal,
      );
    } catch {
      // An unreadable or disappearing volume is unknown, not an empty or partial measurement.
      signal.throwIfAborted();
    }
  }
  return { sampledAt: new Date().toISOString(), bytesByApp };
}
