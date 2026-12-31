import { readFileSync } from 'node:fs';
import { freemem, totalmem } from 'node:os';
import { getHeapStatistics } from 'node:v8';

export interface HostMemoryUsage {
  heapUsed: number;
  heapLimit: number;
  rss: number;
  available: number;
}

/** Capacity for a new in-process App without reclaiming an existing App. */
export interface HostStartCapacity {
  canStart: boolean;
  reason: 'memory' | 'maxActiveApps' | null;
  /** Bytes of headroom after the configured reserve, before budgeting for a cold start. */
  availableMemoryBytes: number;
}

// Match the process's own controller, including nested groups outside a private cgroup namespace.
function reclaimableHeadroom(limit: number, native: number): number {
  const groups = readFileSync('/proc/self/cgroup', 'utf8');
  const v1 = /^\d+:(?:[^,:\n]+,)*memory(?:,[^:\n]+)*:(\/.*)$/m.exec(groups);
  const group = v1?.[1] ?? /^0::(\/.*)$/m.exec(groups)?.[1];
  if (!group) return 0;
  const root = v1 ? '/sys/fs/cgroup/memory' : '/sys/fs/cgroup';
  const outside = group.split('/').includes('..');
  if (outside && !v1) return 0;
  let directory = group === '/' || outside ? root : root + group;
  let stats: string;
  try {
    stats = readFileSync(`${directory}/memory.stat`, 'utf8');
  } catch {
    // Like libuv, try the v1 mount root when the host path isn't visible inside the container.
    if (!v1 || directory === root) return 0;
    directory = root;
    stats = readFileSync(`${directory}/memory.stat`, 'utf8');
  }
  // v1 usage includes descendants. Never add active_file, shmem or the entire file counter.
  const inactive =
    (v1 && /^total_inactive_file[ \t]+(\d+)$/m.exec(stats)) ??
    /^inactive_file[ \t]+(\d+)$/m.exec(stats);
  const bytes = Number(inactive?.[1]);
  if (!Number.isSafeInteger(bytes) || !bytes) return 0;
  // libuv clips negative headroom to zero. Reclaim must first cover any excess above the effective limit.
  if (native === 0) {
    const usageFile = v1 ? 'memory.usage_in_bytes' : 'memory.current';
    const current = readFileSync(`${directory}/${usageFile}`, 'utf8').trim();
    const used = Number(current);
    if (!/^\d+$/.test(current) || !Number.isSafeInteger(used)) return 0;
    return Math.max(0, bytes - Math.max(0, used - limit));
  }
  return bytes;
}

/** Shared by admission and node monitoring, before any per-Host reserves. */
export function sampleNodeMemory(): {
  totalBytes: number;
  availableBytes: number;
} {
  const limit = process.constrainedMemory();
  const physical = totalmem();
  const totalBytes = Math.min(physical, limit || Infinity);
  const native = process.availableMemory();
  let machine: number;
  try {
    const match = /^MemAvailable:\s+(\d+) kB$/m.exec(
      readFileSync('/proc/meminfo', 'utf8'),
    );
    machine = match ? Number(match[1]) * 1024 : freemem();
  } catch {
    machine = freemem();
  }
  let available = native;
  // With no effective limit libuv already returns system availability, including reclaimable pages.
  if (process.platform === 'linux' && limit > 0 && limit <= physical) {
    try {
      available += reclaimableHeadroom(limit, native);
    } catch {
      // A missing or inaccessible controller leaves the native estimate intact.
    }
  }
  return {
    totalBytes,
    availableBytes: Math.min(totalBytes, machine, available),
  };
}

export function sampleHostMemory(): HostMemoryUsage {
  const memory = process.memoryUsage();
  return {
    heapUsed: memory.heapUsed,
    heapLimit: getHeapStatistics().heap_size_limit,
    rss: memory.rss,
    available: sampleNodeMemory().availableBytes,
  };
}
