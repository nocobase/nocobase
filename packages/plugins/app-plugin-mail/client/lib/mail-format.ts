/**
 * The application's current language, which the i18n runtime writes to the document's `lang` whenever it changes, so
 * dates follow the language the page is shown in rather than the browser's.
 */
export function currentMailLocale(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const lang = document.documentElement.lang.trim();
  if (!lang) return undefined;
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(lang).length
      ? lang
      : undefined;
  } catch {
    return undefined;
  }
}

/** A date and time in the application's language, or a dash when there is none. */
export function formatMailDateTime(
  value: string | undefined,
  locale: string | undefined = currentMailLocale(),
): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
}

/** A time of day such as `14:32` in the application's language. */
export function formatMailTime(
  value: number | string,
  locale: string | undefined = currentMailLocale(),
): string {
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(
    new Date(value),
  );
}

/**
 * A message's time in a mail list, in the application's language: the time of day for today's mail, the month and day
 * for this year's, and the full date for older mail, such as `14:32`, `12月3日` and `2025/12/3` in Chinese.
 */
export function formatMailListTime(
  value: string | undefined,
  locale: string | undefined = currentMailLocale(),
  now: Date = new Date(),
): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (date.toDateString() === now.toDateString())
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(date);
  return new Intl.DateTimeFormat(
    locale,
    date.getFullYear() === now.getFullYear()
      ? { month: 'short', day: 'numeric' }
      : { year: 'numeric', month: 'numeric', day: 'numeric' },
  ).format(date);
}

/** The start of a time window ending now, as an RFC 3339 time, or undefined for every time. */
export function mailWindowStart(
  window: MailTimeWindow,
  now: number = Date.now(),
): string | undefined {
  const hours = { day: 24, week: 24 * 7, month: 24 * 30, all: 0 }[window];
  return hours ? new Date(now - hours * 60 * 60_000).toISOString() : undefined;
}

export type MailTimeWindow = 'day' | 'week' | 'month' | 'all';

export const MAIL_TIME_WINDOWS: readonly MailTimeWindow[] = [
  'day',
  'week',
  'month',
  'all',
];
