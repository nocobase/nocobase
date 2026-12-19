import type { JobEvent } from './job/types.js';
import type { ScheduleEvent } from './schedule/types.js';
import type { JobsLogger } from './types.js';

export function logExecution(
  logger: JobsLogger | undefined,
  scope: string,
  event: JobEvent | ScheduleEvent,
): boolean {
  if (!logger || event.name === 'JobProgress') return true;
  const { name, jobId, jobName, runAt } = event;
  const bindings = {
    scope,
    jobId,
    jobName,
    attempt: event.attempt ?? 1,
    durationMs:
      'durationMs' in event
        ? event.durationMs
        : Math.max(0, Date.now() - runAt.getTime()),
  };
  try {
    if (name === 'JobError' || name === 'ScheduleError') {
      if (event.reason !== 'interrupted')
        logger.error(
          { ...bindings, reason: event.reason, err: event.error },
          name,
        );
    } else logger.debug(bindings, name);
    return true;
  } catch {
    // Avoid further calls to a broken logger while delivering this event.
    return false;
  }
}
