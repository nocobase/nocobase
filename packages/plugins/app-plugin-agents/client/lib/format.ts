/** Date and time in the current language, or "—" for an empty value. */
import { useLocale } from '@nocobase/i18n/client';
import { useMemo } from 'react';

export interface Formatters {
  readonly dateTime: (iso: string | null | undefined) => string;
  /** Time of day only, for transcript rows. */
  readonly time: (iso: string | null | undefined) => string;
  /** "3 minutes ago" in the current language, or "—". */
  readonly relative: (iso: string | null | undefined) => string;
}

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

function parse(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formatters that follow the interface language. */
export function useFormatters(): Formatters {
  const { locale } = useLocale();
  return useMemo(() => {
    const dateTime = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const time = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' });
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    return {
      dateTime: (iso) => {
        const date = parse(iso);
        return date ? dateTime.format(date) : '—';
      },
      time: (iso) => {
        const date = parse(iso);
        return date ? time.format(date) : '—';
      },
      relative: (iso) => {
        const date = parse(iso);
        if (!date) return '—';
        const seconds = Math.round((date.getTime() - Date.now()) / 1000);
        for (const [unit, size] of UNITS)
          if (Math.abs(seconds) >= size || unit === 'second')
            return relative.format(Math.round(seconds / size), unit);
        return '—';
      },
    };
  }, [locale]);
}

/** A translation function, such as `useTranslation('@nocobase/app-plugin-agents').t`. */
export type FormatTranslate = (
  key: string,
  options?: Record<string, unknown>,
) => string;

/** `fallback` in the language of `t` (the `format.*` keys), or as it is without one. */
function unitText(
  t: FormatTranslate | undefined,
  key: string,
  values: Record<string, number | string>,
  fallback: string,
): string {
  return t
    ? t(`format.${key}`, { ...values, defaultValue: fallback })
    : fallback;
}

/**
 * "1m 05s" between two instants, or null when either is missing; with `t`, its units in the reader's language (pass
 * it from a page; without it the units stay in short English).
 */
export function durationText(
  from: string | null | undefined,
  to: string | null | undefined,
  t?: FormatTranslate,
): string | null {
  const start = parse(from);
  const end = parse(to);
  if (!start || !end) return null;
  const total = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 1000),
  );
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const padded = (value: number) => String(value).padStart(2, '0');
  if (hours > 0)
    return unitText(
      t,
      'hoursMinutes',
      { hours, minutes: padded(minutes) },
      `${hours}h ${padded(minutes)}m`,
    );
  if (minutes > 0)
    return unitText(
      t,
      'minutesSeconds',
      { minutes, seconds: padded(seconds) },
      `${minutes}m ${padded(seconds)}s`,
    );
  return unitText(t, 'seconds', { count: seconds }, `${seconds}s`);
}

/** Splits "a, b  c" into distinct trimmed labels, in order. */
export function parseList(text: string): string[] {
  const seen = new Set<string>();
  for (const part of text.split(/[\s,]+/u)) {
    const value = part.trim();
    if (value) seen.add(value);
  }
  return [...seen];
}

/** Reset and activity times omit seconds and years; same-day resets need only the time. */
export function compactDateTime(
  iso: string,
  locale: string,
  now: number = Date.now(),
): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '—';
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return date.toDateString() === new Date(now).toDateString()
    ? time
    : `${new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(date)} ${time}`;
}

/**
 * A quota window as a short label ("5h", "7d · Opus"); with `t`, its duration in the reader's language, and the
 * account-wide window named rather than shown by its key.
 */
export function quotaWindowLabel(window: string, t?: FormatTranslate): string {
  const minutes = /^([1-9]\d*)m$/.exec(window)?.[1];
  if (minutes) {
    const duration = Number(minutes);
    if (Number.isSafeInteger(duration)) {
      if (duration % 1440 === 0)
        return unitText(
          t,
          'days',
          { count: duration / 1440 },
          `${duration / 1440}d`,
        );
      if (duration % 60 === 0)
        return unitText(
          t,
          'hours',
          { count: duration / 60 },
          `${duration / 60}h`,
        );
      return unitText(t, 'minutes', { count: duration }, window);
    }
  }
  const days = (count: number) => unitText(t, 'days', { count }, `${count}d`);
  switch (window) {
    case 'five_hour':
      return unitText(t, 'hours', { count: 5 }, '5h');
    case 'seven_day':
      return days(7);
    case 'seven_day_opus':
      return `${days(7)} · Opus`;
    case 'seven_day_sonnet':
      return `${days(7)} · Sonnet`;
    case 'seven_day_overage_included':
      return `${days(7)} · Fable`;
    case 'account':
      return t ? t('format.accountWindow', { defaultValue: window }) : window;
    default:
      return window;
  }
}
