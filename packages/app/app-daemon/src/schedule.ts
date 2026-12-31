import { createHash, randomInt } from 'node:crypto';
import { CronExpressionParser } from 'cron-parser';
import { z } from 'zod';

export interface UpdatePolicy {
  auto: 'cron' | 'off' | 'immediate';
  cron: string;
  timeZone: string;
}

export const updateConfig: z.ZodType<Partial<UpdatePolicy>> = z.strictObject({
  auto: z.enum(['cron', 'off', 'immediate']).optional(),
  cron: z.string().optional(),
  timeZone: z.string().min(1).max(100).optional(),
});

export function updatePolicy(input: Partial<UpdatePolicy> = {}): UpdatePolicy {
  const {
    auto = 'cron',
    cron = '0 2 * * *',
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  } = input;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    if (/^[+-]/.test(timeZone)) throw new Error();
  } catch {
    throw new Error('Invalid update.timeZone in config.yml.');
  }
  if (auto === 'cron') {
    try {
      if (
        cron.length > 256 ||
        cron.trim().split(/\s+/).length !== 5 ||
        !/^[\d\s*,/A-Za-z-]+$/.test(cron) ||
        /[A-Za-z]/.test(
          cron.replace(
            /JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|SUN|MON|TUE|WED|THU|FRI|SAT/gi,
            '',
          ),
        )
      )
        throw new Error();
      CronExpressionParser.parse('0 ' + cron.trim(), {
        strict: true,
        tz: timeZone,
      }).next();
    } catch {
      throw new Error('Invalid update.cron in config.yml.');
    }
  }
  return { auto, cron, timeZone };
}

export function utcOffset(timeZone: string): string {
  const name = new Intl.DateTimeFormat('en', {
    timeZone,
    timeZoneName: 'longOffset',
  })
    .formatToParts()
    .find((part) => part.type === 'timeZoneName')?.value;
  return name?.slice(3) || '+00:00';
}

export interface Attempt {
  at: number;
  deadline: number;
}

export function nextAttempt(
  policy: UpdatePolicy,
  nodeId: string,
  now: number,
): Attempt | undefined {
  if (policy.auto === 'off') return;
  if (policy.auto === 'immediate')
    return { at: now + randomInt(600001), deadline: Infinity };
  const expression = CronExpressionParser.parse(policy.cron, {
    tz: policy.timeZone,
    currentDate: now,
  });
  let date = expression.next();
  // cron-parser may move a nonexistent spring hour forward. Skip it instead.
  while (
    !expression.fields.hour.values.some((hour) => hour === date.getHours())
  )
    date = expression.next();
  const trigger = date.getTime();
  const delay =
    createHash('sha256').update(nodeId).digest().readUInt32BE() % 60;
  return { at: trigger + delay * 60000, deadline: trigger + 2 * 3600000 };
}
