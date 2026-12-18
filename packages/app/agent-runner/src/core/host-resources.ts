import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import { promisify } from 'node:util';
import type { HostResources } from '../protocol/index.ts';

function tryRead<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}

function bytes(value: number | undefined): number | undefined {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

function linuxMemory(info: string) {
  const readBytes = (pattern: RegExp) =>
    bytes(Number(pattern.exec(info)?.[1]) * 1024);
  const swapTotalBytes = readBytes(/^SwapTotal:[ \t]+(\d+) kB$/mu);
  const free = readBytes(/^SwapFree:[ \t]+(\d+) kB$/mu);
  return {
    memoryAvailableBytes: readBytes(/^MemAvailable:[ \t]+(\d+) kB$/mu),
    swapTotalBytes,
    swapUsedBytes:
      swapTotalBytes !== undefined && free !== undefined
        ? bytes(swapTotalBytes - free)
        : undefined,
  };
}

const execFileAsync = promisify(execFile);

async function darwinAvailableMemory(total: number | undefined) {
  if (total === undefined) return undefined;
  const { stdout } = await execFileAsync('vm_stat', [], { timeout: 1_000 });
  const pageSize = Number(
    /^[^\r\n]*page size of (\d+) bytes/u.exec(stdout)?.[1],
  );
  const free = Number(/^Pages free:[ \t]+(\d+)\.?[ \t]*$/mu.exec(stdout)?.[1]);
  const inactive = Number(
    /^Pages inactive:[ \t]+(\d+)\.?[ \t]*$/mu.exec(stdout)?.[1],
  );
  // Purgeable pages can overlap inactive pages.
  const available = bytes((free + inactive) * pageSize);
  return pageSize > 0 && available !== undefined
    ? Math.min(total, available)
    : undefined;
}

type Ticks = os.CpuInfo['times'][];
const counters = ['user', 'nice', 'sys', 'idle', 'irq'] as const;

function cpuPercent(before: Ticks | undefined, after: Ticks | undefined) {
  if (!before || !after || before.length !== after.length) return undefined;
  let total = 0;
  let idle = 0;
  for (const [index, times] of after.entries()) {
    for (const key of counters) {
      const delta = times[key] - before[index][key];
      if (delta < 0) return undefined;
      total += delta;
      if (key === 'idle') idle += delta;
    }
  }
  return total > 0 ? ((total - idle) / total) * 100 : undefined;
}

function loadAverages(): HostResources['loadAvg'] {
  if (os.platform() === 'win32') return undefined;
  const load = os.loadavg();
  if (load.length !== 3 || !load.every((n) => Number.isFinite(n) && n >= 0))
    return undefined;
  return [load[0], load[1], load[2]];
}

/** Each application has its own heartbeat cadence and therefore its own CPU baseline. */
export function createHostResourceSampler(): () => Promise<HostResources> {
  let previous: Ticks | undefined;
  return async () => {
    const ticks = tryRead(() => os.cpus().map((cpu) => cpu.times));
    const valid = ticks?.every((times) =>
      counters.every(
        (key) => Number.isSafeInteger(times[key]) && times[key] >= 0,
      ),
    )
      ? ticks
      : undefined;
    const percent = cpuPercent(previous, valid);
    previous = valid;

    const uptime = tryRead(os.uptime);
    const memoryTotalBytes = bytes(tryRead(os.totalmem));
    const available =
      os.platform() === 'darwin'
        ? await darwinAvailableMemory(memoryTotalBytes).catch(() => undefined)
        : undefined;
    const memory =
      os.platform() === 'linux'
        ? await fs
            .readFile('/proc/meminfo', 'utf8')
            .then(linuxMemory)
            .catch(() => ({}))
        : { memoryAvailableBytes: available ?? bytes(tryRead(os.freemem)) };
    return {
      measuredAt: new Date().toISOString(),
      cpuCores: ticks?.length || undefined,
      cpuPercent: percent,
      loadAvg: tryRead(loadAverages),
      memoryTotalBytes,
      ...memory,
      uptimeSeconds:
        uptime !== undefined && Number.isFinite(uptime) && uptime >= 0
          ? uptime
          : undefined,
    };
  };
}
