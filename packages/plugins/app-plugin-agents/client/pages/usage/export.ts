/** The usage page's CSV exports, built in the browser from the report shown: its breakdown, and its days. */
import type { Costs, UsageReport, UsageRow } from '../../../shared/reports.js';
import { toCsv } from './model.js';

/** The words of the columns, translated by the page. */
export interface CsvWords {
  readonly name: string;
  readonly day: string;
  readonly runs: string;
  readonly failedRuns: string;
  readonly hours: string;
  readonly input: string;
  readonly output: string;
  readonly cacheRead: string;
  readonly cacheWrite: string;
  readonly cost: string;
  readonly currency: string;
}

/** A cost as a number in its one currency, or `amount currency` pairs when there are several. */
function costCells(costs: Costs | null): [string | number, string] {
  const entries = Object.entries(costs ?? {});
  if (entries.length === 0) return ['', ''];
  if (entries.length === 1) {
    const [currency, amount] = entries[0];
    return [Math.round(amount * 1e6) / 1e6, currency];
  }
  return [
    entries.map(([currency, amount]) => `${amount} ${currency}`).join('; '),
    '',
  ];
}

/** The breakdown: a line per row of the report, then its totals. */
export function rowsCsv(
  report: UsageReport,
  words: CsvWords,
  nameOf: (row: UsageRow) => string,
  totalName: string,
): string {
  const line = (row: UsageRow, name: string) => [
    name,
    row.runs,
    row.failedRuns ?? '',
    Math.round((row.durationMs / 3_600_000) * 100) / 100,
    row.inputTokens,
    row.outputTokens,
    row.cacheReadTokens,
    row.cacheWriteTokens,
    ...costCells(row.cost),
  ];
  return toCsv([
    [
      words.name,
      words.runs,
      words.failedRuns,
      words.hours,
      words.input,
      words.output,
      words.cacheRead,
      words.cacheWrite,
      words.cost,
      words.currency,
    ],
    ...report.rows.map((row) => line(row, nameOf(row))),
    line(report.totals, totalName),
  ]);
}

/** The days of the report, oldest first. */
export function dailyCsv(report: UsageReport, words: CsvWords): string {
  return toCsv([
    [
      words.day,
      words.runs,
      words.input,
      words.output,
      words.cacheRead,
      words.cacheWrite,
      words.cost,
      words.currency,
    ],
    ...report.daily.map((day) => [
      day.day,
      day.runs ?? '',
      day.inputTokens,
      day.outputTokens,
      day.cacheReadTokens,
      day.cacheWriteTokens,
      ...costCells(day.cost),
    ]),
  ]);
}

/** Saves `csv` as `name`. */
export function download(csv: string, name: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
