import type { Timings } from '../core/supervisor.ts';

/** `NOCOBASE_RUNNER_TIMINGS` tunes intervals for tests. */
export function timingsFromEnv(env: NodeJS.ProcessEnv = process.env): Timings {
  const raw = env.NOCOBASE_RUNNER_TIMINGS;
  if (raw === undefined || raw === '') return {};
  return JSON.parse(raw) as Timings;
}
