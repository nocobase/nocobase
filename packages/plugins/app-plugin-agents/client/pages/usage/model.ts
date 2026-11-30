/**
 * The usage page's rules, pure so they are tested without rendering: the default range, the grouping read from the URL,
 * how amounts, tokens, durations and ranges read, the range presets, where a row links to, and the daily trend chart's series.
 */
import {
  USAGE_GROUP_BYS,
  type Costs,
  type UsageGroupBy,
  type UsageReport,
} from '../../../shared/reports.js';
import type { SubjectVocabulary } from '../../../shared/vocabulary.js';
import { BUSINESS_MOUNT } from '../../mount.js';

/** `YYYY-MM-DD` of a local date. */
export function toDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The last `days` calendar days ending today (30, today included). */
export function defaultRange(
  today: Date = new Date(),
  days = 30,
): { readonly from: string; readonly to: string } {
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - (days - 1),
  );
  return { from: toDay(start), to: toDay(today) };
}

export function readGroup(value: string | null): UsageGroupBy {
  return (USAGE_GROUP_BYS as readonly string[]).includes(value ?? '')
    ? (value as UsageGroupBy)
    : 'agent';
}

/** An amount in its currency; sub-cent amounts keep four decimals. */
export function formatAmount(
  amount: number,
  currency: string,
  locale: string,
): string {
  const small = amount !== 0 && Math.abs(amount) < 0.01;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: small ? 4 : 2,
      maximumFractionDigits: small ? 4 : 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(small ? 4 : 2)} ${currency}`;
  }
}

/** "—" when nothing was priced; several currencies are joined. */
export function formatCost(
  costs: Costs | null | undefined,
  locale: string,
): string {
  const entries = Object.entries(costs ?? {});
  if (entries.length === 0) return '—';
  return entries
    .map(([currency, amount]) => formatAmount(amount, currency, locale))
    .join(' + ');
}

/** Tokens in compact notation (12.3K, 4.5M); exact below a thousand. */
export function formatTokens(value: number, locale: string): string {
  if (Math.abs(value) < 1000)
    return new Intl.NumberFormat(locale).format(value);
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

const DURATION_UNITS: readonly (readonly [
  NonNullable<Intl.NumberFormatOptions['unit']>,
  number,
])[] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
  ['second', 1000],
];

/**
 * A duration as people say it, in its two largest units: 850 ms, 42 s, 3 min 20 s, 5 hr 12 min, 2 days 3 hr. "—" when
 * there is none.
 */
export function formatDuration(
  ms: number | null | undefined,
  locale: string,
): string {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return '—';
  const unit = (value: number, name: Intl.NumberFormatOptions['unit']) =>
    new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: name,
      unitDisplay: 'short',
      maximumFractionDigits: 0,
    }).format(value);
  if (ms < 1000) return unit(Math.round(ms), 'millisecond');
  let rest = Math.round(ms / 1000) * 1000;
  const parts: string[] = [];
  for (const [name, size] of DURATION_UNITS) {
    if (parts.length === 2) break;
    const count = Math.floor(rest / size);
    rest -= count * size;
    if (count > 0) parts.push(unit(count, name));
    else if (parts.length > 0) break;
  }
  return parts.join(' ');
}

/** The quick ranges the date range picker offers. */
export const RANGE_PRESETS = [
  'last7',
  'last30',
  'thisMonth',
  'lastMonth',
  'last90',
] as const;

export type RangePreset = (typeof RANGE_PRESETS)[number];

/** The `from` and `to` days of a preset, relative to `today`. */
export function presetRange(
  preset: RangePreset,
  today: Date = new Date(),
): { readonly from: string; readonly to: string } {
  const year = today.getFullYear();
  const month = today.getMonth();
  switch (preset) {
    case 'last7':
      return defaultRange(today, 7);
    case 'last30':
      return defaultRange(today, 30);
    case 'last90':
      return defaultRange(today, 90);
    case 'thisMonth':
      return { from: toDay(new Date(year, month, 1)), to: toDay(today) };
    case 'lastMonth':
      return {
        from: toDay(new Date(year, month - 1, 1)),
        to: toDay(new Date(year, month, 0)),
      };
  }
}

/** A local date of `YYYY-MM-DD`; undefined when it is not one. */
export function fromDay(day: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return undefined;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** A range in the locale's words, the year said once when both ends share it: "2026年9月6日 – 10月5日", "Sep 6, 2026 – Oct 5". */
export function formatDayRange(
  from: string,
  to: string,
  locale: string,
): string {
  const start = fromDay(from);
  const end = fromDay(to);
  if (!start || !end) return `${from} – ${to}`;
  const full = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  if (from === to) return full.format(start);
  const short = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  });
  const sameYear = start.getFullYear() === end.getFullYear();
  return `${full.format(start)} – ${(sameYear ? short : full).format(end)}`;
}

/**
 * Where a row links to: an agent to its page where the pages are mounted (`client/mount.ts`), a group or a subject (`kind:id`) to where the application shows it
 * (`SubjectVocabulary.path`, `groupPath`); null when nowhere.
 */
export function rowLink(
  groupBy: UsageGroupBy,
  key: string,
  subjects: readonly SubjectVocabulary[],
  agentLink: (key: string) => string | null = BUSINESS_MOUNT.agentLink,
): string | null {
  if (!key) return null;
  const fill = (path: string | null | undefined, id: string) =>
    path ? path.replace('{id}', encodeURIComponent(id)) : null;
  switch (groupBy) {
    case 'agent':
      return agentLink(key);
    case 'group':
      return fill(
        subjects.find((subject) => subject.groupPath)?.groupPath,
        key,
      );
    case 'subject': {
      const at = key.indexOf(':');
      if (at < 0) return null;
      const kind = key.slice(0, at);
      return fill(
        subjects.find((subject) => subject.kind === kind)?.path,
        key.slice(at + 1),
      );
    }
    default:
      return null;
  }
}

/** Every `YYYY-MM-DD` day from `from` to `to`, both included. */
export function rangeDays(from: string, to: string): string[] {
  const days: string[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (
    let at = Date.parse(`${from}T00:00:00Z`);
    at <= end && days.length <= 366;
    at += 86_400_000
  )
    days.push(new Date(at).toISOString().slice(0, 10));
  return days;
}

/** The currency with the largest amount; null when there is none. */
export function chartCurrency(costs: Costs | null | undefined): string | null {
  const entries = Object.entries(costs ?? {}).sort(([, a], [, b]) => b - a);
  return entries[0]?.[0] ?? null;
}

export type ChartMetric = 'cost' | 'tokens' | 'runs';

/** A day of the chart: its value for the metric, its runs, and whether it falls on a weekend (drawn lighter). */
export interface ChartPoint {
  readonly day: string;
  readonly value: number;
  readonly runs: number;
  readonly cost: number;
  readonly weekend: boolean;
}

export interface UsageChartData {
  /** The currency costs are charted in: the one with the largest total; null when nothing was priced. */
  readonly currency: string | null;
  /** One per day of the range, oldest first. */
  readonly points: readonly ChartPoint[];
  /** The day with the highest value; null when every day is 0. */
  readonly peak: ChartPoint | null;
}

/** Every kind of token of a row or day: input, output, cache reads and writes. */
export function totalTokens(cell: {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens: number;
  readonly cacheWriteTokens: number;
}): number {
  return (
    cell.inputTokens +
    cell.outputTokens +
    cell.cacheReadTokens +
    cell.cacheWriteTokens
  );
}

/** The day by day chart of `report.daily` for `metric`; tokens count every kind, cost the chart's currency only. */
export function usageChart(
  report: UsageReport,
  metric: ChartMetric,
): UsageChartData {
  const currency = chartCurrency(report.totals.cost);
  const byDay = new Map(report.daily.map((point) => [point.day, point]));
  const points = rangeDays(report.from, report.to).map((day): ChartPoint => {
    const daily = byDay.get(day);
    const cost = currency ? (daily?.cost?.[currency] ?? 0) : 0;
    const runs = daily?.runs ?? 0;
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
    return {
      day,
      cost,
      runs,
      weekend: weekday === 0 || weekday === 6,
      value:
        metric === 'cost'
          ? cost
          : metric === 'runs'
            ? runs
            : daily
              ? totalTokens(daily)
              : 0,
    };
  });
  const peak = points.reduce<ChartPoint | null>(
    (best, point) =>
      point.value > 0 && (!best || point.value > best.value) ? point : best,
    null,
  );
  return { currency, points, peak };
}

/** The quick ranges of the toolbar; any other range is custom. */
export const USAGE_PRESETS = ['today', 'last7', 'last30', 'thisMonth'] as const;

export type UsagePreset = (typeof USAGE_PRESETS)[number];

export function usagePresetRange(
  preset: UsagePreset,
  today: Date = new Date(),
): { readonly from: string; readonly to: string } {
  return preset === 'today'
    ? { from: toDay(today), to: toDay(today) }
    : presetRange(preset, today);
}

/** The quick range `from`–`to` is, or `custom`. */
export function presetOf(
  from: string,
  to: string,
  today: Date = new Date(),
): UsagePreset | 'custom' {
  return (
    USAGE_PRESETS.find((preset) => {
      const range = usagePresetRange(preset, today);
      return range.from === from && range.to === to;
    }) ?? 'custom'
  );
}

/** The number of days of a range, both ends included. */
export function rangeLength(from: string, to: string): number {
  return Math.max(
    1,
    Math.round(
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
        86_400_000,
    ) + 1,
  );
}

/** The range of the same length just before `from`–`to`, to compare with. */
export function previousRange(
  from: string,
  to: string,
): { readonly from: string; readonly to: string } {
  const days = rangeLength(from, to);
  const day = (offset: number) =>
    new Date(Date.parse(`${from}T00:00:00Z`) + offset * 86_400_000)
      .toISOString()
      .slice(0, 10);
  return { from: day(-days), to: day(-1) };
}

/** How much `current` changed from `previous`, as a fraction; null when there is nothing to compare with. */
export function change(current: number, previous: number): number | null {
  if (!(previous > 0)) return null;
  return (current - previous) / previous;
}

/** The share of input tokens read from the cache; null without input. */
export function cacheHitRate(row: {
  readonly inputTokens: number;
  readonly cacheReadTokens: number;
  readonly cacheWriteTokens: number;
}): number | null {
  const input = row.inputTokens + row.cacheReadTokens + row.cacheWriteTokens;
  return input > 0 ? row.cacheReadTokens / input : null;
}

/** The amount of `costs` in `currency`; 0 when it has none. */
export function amountIn(
  costs: Costs | null | undefined,
  currency: string | null,
): number {
  return currency ? (costs?.[currency] ?? 0) : 0;
}

/** A model the report found unpriced (`model (source)`, `sourceLabel`) split into its model and source. */
export function splitSourceLabel(label: string): {
  readonly model: string;
  readonly source: string | null;
} {
  const match = /^(.*) \(([^()]*)\)$/u.exec(label);
  return match
    ? { model: match[1] ?? label, source: match[2] ?? null }
    : { model: label, source: null };
}

/** Rows as CSV (RFC 4180), with a byte order mark so spreadsheets read UTF-8; text cells never start a formula. */
export function toCsv(
  rows: readonly (readonly (string | number | null | undefined)[])[],
): string {
  const cell = (value: string | number | null | undefined): string => {
    const raw = value === null || value === undefined ? '' : String(value);
    // A name a spreadsheet would read as a formula is kept as text.
    const text =
      typeof value === 'string' && /^[=+\-@\t\r]/u.test(raw) ? `'${raw}` : raw;
    return /[",\r\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}

/** The detail groupings offered as tabs; the others are under "More". */
export const DETAIL_GROUP_BYS: readonly UsageGroupBy[] = [
  'agent',
  'person',
  'model',
];
