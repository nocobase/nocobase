/** Wording of rules, times and durations, in the reader's language and time zone. */
type Translate = (key: string, options?: Record<string, unknown>) => string;

const NUMBER = /^\d{1,2}$/u;

function clock(hour: string, minute: string): string {
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

function weekdayName(day: number, locale: string): string {
  // 2023-01-01 was a Sunday, so day `n` of that week is weekday `n` in cron (0 and 7 both Sunday).
  return new Intl.DateTimeFormat(locale || 'en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2023, 0, 1 + (day % 7))));
}

/** The part of cronstrue's localized build the page uses: `cronstrue/i18n`'s default export. */
export interface CronDescriber {
  toString(
    expression: string,
    options: {
      readonly locale: string;
      readonly use24HourTimeFormat: boolean;
      readonly throwExceptionOnParseError: boolean;
    },
  ): string;
}

const CRONSTRUE_REGIONAL = new Set(['zh_CN', 'zh_TW', 'pt_BR', 'pt_PT']);

/** cronstrue's name for a locale: `zh_CN`, `zh_TW` and `pt_BR` keep their region, the rest is the language alone. */
export function cronstrueLocale(locale: string): string {
  const [language = 'en', region] = (locale || 'en').split(/[-_]/u);
  const regional = region ? `${language}_${region.toUpperCase()}` : '';
  return CRONSTRUE_REGIONAL.has(regional) ? regional : language;
}

/**
 * A short sentence for a cron rule, such as “Every 5 minutes”. The common shapes — every minute, every n minutes,
 * hourly, every n hours, daily, on weekdays, weekly and monthly — are worded by the page's own translations; any other
 * rule, such as `0 9,17 * * 1-5`, by cronstrue in the reader's language once `describer` is loaded. Until then, and for
 * a rule cronstrue cannot read, the expression is returned as it is; the page shows it beside the sentence anyway.
 */
export function describeCron(
  cron: string,
  t: Translate,
  locale: string,
  describer?: CronDescriber,
): string {
  return (
    describeCommonCron(cron, t, locale) ??
    describeAnyCron(cron, locale, describer) ??
    cron
  );
}

/** Whether the page words `cron` itself, so cronstrue need not be loaded for it. */
export function isCommonCron(cron: string): boolean {
  return describeCommonCron(cron, (key) => key, 'en-US') !== undefined;
}

function describeAnyCron(
  cron: string,
  locale: string,
  describer: CronDescriber | undefined,
): string | undefined {
  if (!describer) return undefined;
  try {
    return describer.toString(cron, {
      locale: cronstrueLocale(locale),
      use24HourTimeFormat: true,
      throwExceptionOnParseError: true,
    });
  } catch {
    return undefined;
  }
}

function describeCommonCron(
  cron: string,
  t: Translate,
  locale: string,
): string | undefined {
  const fields = cron.trim().split(/\s+/u);
  if (fields.length === 5) {
    const [minute = '', hour = '', day = '', month = '', weekday = ''] = fields;
    const everyDay = day === '*' && month === '*';
    if (everyDay && weekday === '*') {
      if (hour === '*') {
        if (minute === '*') return t('cron.everyMinute');
        const step = /^\*\/(\d+)$/u.exec(minute)?.[1];
        if (step) return t('cron.everyMinutes', { count: Number(step) });
        if (NUMBER.test(minute))
          return t('cron.everyHour', { minute: minute.padStart(2, '0') });
      }
      const hours = /^\*\/(\d+)$/u.exec(hour)?.[1];
      if (hours && minute === '0')
        return t('cron.everyHours', { count: Number(hours) });
      if (NUMBER.test(hour) && NUMBER.test(minute))
        return t('cron.daily', { time: clock(hour, minute) });
    }
    if (NUMBER.test(hour) && NUMBER.test(minute)) {
      const time = clock(hour, minute);
      if (everyDay && weekday === '1-5') return t('cron.weekdays', { time });
      if (everyDay && /^[0-7]$/u.test(weekday))
        return t('cron.weekly', {
          day: weekdayName(Number(weekday), locale),
          time,
        });
      if (NUMBER.test(day) && month === '*' && weekday === '*')
        return t('cron.monthly', { day: Number(day), time });
    }
  }
  return undefined;
}

function sameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

/**
 * A moment in the reader's time zone, as short as it can be: the time alone today, the date and time this year, the
 * full date otherwise. `seconds` adds seconds, for run times.
 */
export function formatTime(
  iso: string | undefined,
  locale: string,
  now: Date = new Date(),
  seconds = false,
): string | undefined {
  if (!iso) return undefined;
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) return undefined;
  const time: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(seconds ? { second: '2-digit' } : {}),
  };
  const options: Intl.DateTimeFormatOptions = sameDay(value, now)
    ? time
    : value.getFullYear() === now.getFullYear()
      ? { month: 'short', day: 'numeric', ...time }
      : { year: 'numeric', month: 'short', day: 'numeric', ...time };
  return new Intl.DateTimeFormat(locale || 'en-US', options).format(value);
}

/** The full date and time, for a tooltip or a detail. */
export function formatFullTime(
  iso: string | undefined,
  locale: string,
): string | undefined {
  if (!iso) return undefined;
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) return undefined;
  return new Intl.DateTimeFormat(locale || 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(value);
}

/** A duration in its largest whole unit, such as “12 ms”, “4.2 sec” or “3 hr”. */
export function formatDuration(
  milliseconds: number,
  locale: string,
): string | undefined {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return undefined;
  const units = [
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000],
    ['second', 1000],
  ] as const;
  for (const [unit, size] of units) {
    if (milliseconds >= size)
      return new Intl.NumberFormat(locale || 'en-US', {
        style: 'unit',
        unit,
        unitDisplay: 'short',
        maximumFractionDigits: 1,
      }).format(milliseconds / size);
  }
  return new Intl.NumberFormat(locale || 'en-US', {
    style: 'unit',
    unit: 'millisecond',
    unitDisplay: 'short',
  }).format(milliseconds);
}

/** The UTC offset of a time zone at `at`, such as `UTC+8`; nothing when the zone is unknown. */
export function utcOffset(timeZone: string, at: Date = new Date()): string {
  try {
    const name = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    })
      .formatToParts(at)
      .find((part) => part.type === 'timeZoneName')?.value;
    return name ? name.replace(/^GMT/u, 'UTC').replace(/^UTC$/u, 'UTC±0') : '';
  } catch {
    return '';
  }
}

/** A fixed interval in its largest whole unit, such as “Every 5 minutes”; a remainder falls back to seconds. */
export function describeEvery(everyMs: number, t: Translate): string {
  const units = [
    ['days', 86_400_000],
    ['hours', 3_600_000],
    ['minutes', 60_000],
    ['seconds', 1000],
  ] as const;
  for (const [unit, size] of units)
    if (everyMs >= size && everyMs % size === 0)
      return t(`every.${unit}`, { count: everyMs / size });
  return t('every.milliseconds', { count: everyMs });
}

/** When a task fires, in words: its interval or its cron rule. */
export function describeRule(
  rule: { readonly cron?: string; readonly everyMs?: number },
  t: Translate,
  locale: string,
  describer?: CronDescriber,
): string {
  if (rule.everyMs !== undefined) return describeEvery(rule.everyMs, t);
  return rule.cron ? describeCron(rule.cron, t, locale, describer) : '';
}

/** The rule as written: the cron expression, or the interval in milliseconds. */
export function ruleExpression(rule: {
  readonly cron?: string;
  readonly everyMs?: number;
}): string {
  if (rule.everyMs !== undefined) return `every ${rule.everyMs}ms`;
  return rule.cron ?? '';
}

/** How far a moment is from `now`, such as “in 14 minutes” or “2 hours ago”. */
export function formatRelative(
  iso: string | undefined,
  locale: string,
  now: number = Date.now(),
): string | undefined {
  if (!iso) return undefined;
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return undefined;
  const seconds = Math.round((at - now) / 1000);
  const format = new Intl.RelativeTimeFormat(locale || 'en-US', {
    numeric: 'auto',
  });
  const units = [
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
  ] as const;
  for (const [unit, size] of units)
    if (Math.abs(seconds) >= size)
      return format.format(Math.round(seconds / size), unit);
  return format.format(seconds, 'second');
}
