import type { HostMemoryUsage } from '../memory.js';
import type { HostRuntimeCounters } from './types.js';

/** Time values in the protocol are Unix milliseconds. Memory values are bytes. */
export interface HostRotationPolicy {
  enabled: boolean;
  revision: number;
}
export const rotationTiming = {
  sampleMs: 10_000,
  samples: 3,
  waitMs: 300_000,
  drainMs: 30_000,
  cooldownMs: 900_000,
  windowMs: 3_600_000,
  maxStarts: 2,
  retryMs: [30_000, 120_000],
} as const;

export interface HostRotationResult {
  instanceId: string;
  revision: number;
  state: 'running' | 'skipped' | 'failed';
  errorCode?: string;
}

export interface HostRotationStatus {
  operationId: string;
  policyRevision: number;
  reason: 'memory';
  phase:
    | 'waiting'
    | 'draining'
    | 'restarting'
    | 'restoring'
    | 'backoff'
    | 'completed'
    | 'cancelled'
    | 'manual'
    | 'insufficient';
  waitReason?:
    'busy' | 'connections' | 'cooldown' | 'limit' | 'start' | 'restore';
  startedAt: number;
  finishedAt?: number;
  previousHostId: string;
  hostId?: string;
  before: HostMemoryUsage;
  after?: HostMemoryUsage;
  results: HostRotationResult[];
  starts: number[];
  attempts: number;
  retryAt?: number;
}

export interface HostPressureSample {
  hostId: string;
  at: number;
  count: number;
}

export function hasRotationPressure(counters?: HostRuntimeCounters): boolean {
  return (
    !counters?.rotationPending &&
    (counters?.inactiveRevisions ?? 0) > 0 &&
    counters?.startCapacity?.reason === 'memory' &&
    !counters.startCapacity.canStart
  );
}

/** Observe only a live process. Any good reading, including one between samples, breaks the streak. */
export function sampleRotationPressure(
  policy: HostRotationPolicy,
  hostId: string | undefined,
  counters: HostRuntimeCounters | undefined,
  now: number,
  previous?: HostPressureSample,
): HostPressureSample | undefined {
  if (!policy.enabled || !hostId || !hasRotationPressure(counters)) return;
  if (!previous || previous.hostId !== hostId || now < previous.at)
    return { hostId, at: now, count: 1 };
  if (
    now - previous.at < rotationTiming.sampleMs ||
    previous.count >= rotationTiming.samples
  )
    return previous;
  return { hostId, at: now, count: previous.count + 1 };
}

export function rotationLimit(
  starts: readonly number[],
  now: number,
): 'limit' | 'cooldown' | undefined {
  const recent = starts.filter((at) => now - at < rotationTiming.windowMs);
  if (recent.length >= rotationTiming.maxStarts) return 'limit';
  if (recent.some((at) => now - at < rotationTiming.cooldownMs))
    return 'cooldown';
}
