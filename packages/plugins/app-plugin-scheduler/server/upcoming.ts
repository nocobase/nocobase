import { CronExpressionParser } from 'cron-parser';

/** What the next firings of a Schedule are computed from. */
export interface UpcomingRunsInput {
  readonly cron?: string;
  readonly everyMs?: number;
  readonly timezone: string;
  readonly from?: string;
  readonly to?: string;
  readonly limit?: number;
  /** Scheduled firings so far: what counts against `limit`; manual runs do not. */
  readonly scheduledCount: number;
  /** The firing planned next, as the backend last reported it; an interval counts from it. */
  readonly nextRunAt?: string;
}

/**
 * The next `count` firings of a Schedule after `now`, as ISO strings: its cron rule in its time zone or its interval,
 * starting no earlier than `from`, ending at `to`, and no more than its limit leaves. A rule that cannot be read plans
 * nothing.
 */
export function upcomingRuns(
  schedule: UpcomingRunsInput,
  count: number,
  now: Date,
): string[] {
  const remaining =
    schedule.limit === undefined
      ? count
      : Math.min(count, Math.max(schedule.limit - schedule.scheduledCount, 0));
  if (remaining === 0) return [];
  // `from` is inclusive while the parser starts strictly after its current date, as the executor's rule does.
  const start = schedule.from
    ? new Date(schedule.from).getTime() - 1
    : -Infinity;
  const end = schedule.to ? new Date(schedule.to).getTime() : Infinity;
  const currentDate = new Date(Math.max(now.getTime(), start));
  const runs: string[] = [];
  if (schedule.everyMs !== undefined && schedule.everyMs > 0) {
    const every = schedule.everyMs;
    const anchor = schedule.nextRunAt
      ? new Date(schedule.nextRunAt).getTime()
      : currentDate.getTime() + every;
    // Step the anchor forward past now, keeping its phase.
    let next =
      anchor > currentDate.getTime()
        ? anchor
        : anchor +
          Math.ceil((currentDate.getTime() - anchor + 1) / every) * every;
    while (runs.length < remaining && next <= end) {
      runs.push(new Date(next).toISOString());
      next += every;
    }
    return runs;
  }
  if (!schedule.cron) return runs;
  try {
    const expression = CronExpressionParser.parse(schedule.cron, {
      currentDate,
      tz: schedule.timezone,
      ...(schedule.to ? { endDate: new Date(schedule.to) } : {}),
    });
    while (runs.length < remaining && expression.hasNext())
      runs.push(expression.next().toDate().toISOString());
  } catch {
    // An unreadable rule never reaches the backend, which validates it; an ended window has no next.
  }
  return runs;
}
