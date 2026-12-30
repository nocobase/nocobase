/**
 * The document number template of approval.json (`numbering`), such as `CG-{{YYYY-MM}}-{{0000}}`: fixed text, exactly
 * one sequence and any dates made of a year, a month and a day. The smallest of these units also decides when the
 * sequence starts again. The checker, the engine and the designer's example share this file, so they never disagree
 * about a template.
 */

/** When the sequence starts again at 1, by the smallest date unit in the template. */
export type NumberingReset = 'year' | 'month' | 'day' | 'never';

/** What each unit of a date shows of the period's key (`YYYYMMDD`). */
const DATE_UNITS = {
  YYYY: [0, 4],
  YY: [2, 4],
  MM: [4, 6],
  DD: [6, 8],
} as const;

type DateUnit = keyof typeof DATE_UNITS;

const isDateUnit = (text: string): text is DateUnit =>
  Object.hasOwn(DATE_UNITS, text);

/** The dates the designer offers to insert; a template may combine the units in any other way. */
export const NUMBERING_DATES: readonly ['YYYY', 'YYYYMM', 'YYYYMMDD'] = [
  'YYYY',
  'YYYYMM',
  'YYYYMMDD',
];

/** With the digits of the largest sequence, a number still fits its column (128 characters). */
export const MAX_NUMBERING_LENGTH = 64;

/** The sequence a template gets when someone inserts one without choosing its width. */
export const DEFAULT_SEQUENCE = '0000';

export type NumberingProblemReason =
  /** No `{{0000}}`. */
  | 'sequenceMissing'
  | 'sequenceMultiple'
  /** A month or a day without the larger units, which would number different periods alike. */
  | 'yearMissing'
  | 'monthMissing'
  | 'yearMonthMissing'
  /** A placeholder that is neither a sequence nor a date, or braces without their other half. */
  | 'placeholder'
  | 'tooLong';

export interface NumberingProblem {
  readonly reason: NumberingProblemReason;
  /** 1-based position in the template; its end when something is missing there. */
  readonly position: number;
  /** The offending part of the template; empty when something is missing. */
  readonly token: string;
}

type NumberingPart =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'date'; readonly unit: DateUnit }
  | { readonly type: 'sequence'; readonly width: number };

export interface Numbering {
  readonly parts: readonly NumberingPart[];
  readonly reset: NumberingReset;
}

export type NumberingResult =
  | { readonly numbering: Numbering; readonly problem?: undefined }
  | { readonly numbering?: undefined; readonly problem: NumberingProblem };

const TOKEN = /\{\{([^{}]*)\}\}|\{\{|\}\}/g;

/** The units and separators of a date such as `YYYY-MM`; undefined when it holds anything else or no unit. */
function parseDate(name: string): NumberingPart[] | undefined {
  const parts: NumberingPart[] = [];
  // A run of one letter is one unit, so `MMMM` is refused instead of writing the month twice.
  for (const text of name.match(/Y+|M+|D+|[^A-Za-z0-9]+|[A-Za-z0-9]/g) ?? []) {
    if (isDateUnit(text)) parts.push({ type: 'date', unit: text });
    else if (/^[A-Za-z0-9]/.test(text)) return undefined;
    else parts.push({ type: 'text', value: text });
  }
  return parts.some(({ type }) => type === 'date') ? parts : undefined;
}

/** Reads a template, or says what is wrong with it and where. */
export function parseNumbering(template: string): NumberingResult {
  const problem = (
    reason: NumberingProblemReason,
    index: number,
    token = '',
  ): NumberingResult => ({ problem: { reason, position: index + 1, token } });
  const parts: NumberingPart[] = [];
  /** The first placeholder with each part of a date. */
  const dates: Partial<Record<'year' | 'month' | 'day', RegExpExecArray>> = {};
  let sequenced = false;
  let end = 0;
  for (const match of template.matchAll(TOKEN)) {
    const [token, name] = match;
    if (match.index > end)
      parts.push({ type: 'text', value: template.slice(end, match.index) });
    end = match.index + token.length;
    if (name !== undefined && /^0+$/.test(name)) {
      if (sequenced) return problem('sequenceMultiple', match.index, token);
      sequenced = true;
      parts.push({ type: 'sequence', width: name.length });
      continue;
    }
    const date = name === undefined ? undefined : parseDate(name);
    if (!date) return problem('placeholder', match.index, token);
    parts.push(...date);
    if (/Y/.test(name)) dates.year ??= match;
    if (/M/.test(name)) dates.month ??= match;
    if (/D/.test(name)) dates.day ??= match;
  }
  if (end < template.length)
    parts.push({ type: 'text', value: template.slice(end) });
  const smallest = dates.day ?? dates.month;
  if (smallest && !(dates.year && dates.month))
    return problem(
      dates.year
        ? 'monthMissing'
        : dates.month
          ? 'yearMissing'
          : 'yearMonthMissing',
      smallest.index,
      smallest[0],
    );
  if (!sequenced) return problem('sequenceMissing', template.length);
  if (template.length > MAX_NUMBERING_LENGTH)
    return problem(
      'tooLong',
      MAX_NUMBERING_LENGTH,
      template.slice(MAX_NUMBERING_LENGTH),
    );
  const reset = dates.day
    ? 'day'
    : dates.month
      ? 'month'
      : dates.year
        ? 'year'
        : 'never';
  return { numbering: { parts, reset } };
}

/** `YYYYMMDD` of `now` in `timeZone`. */
function dayIn(now: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year.padStart(4, '0')}${parts.month}${parts.day}`;
}

/** The key the sequence is counted under: `2026`, `202612` or `20261230`, or `all` when it never starts again. */
export function numberingPeriod(
  { reset }: Numbering,
  now: Date,
  timeZone: string,
): string {
  if (reset === 'never') return 'all';
  const length = { year: 4, month: 6, day: 8 }[reset];
  return dayIn(now, timeZone).slice(0, length);
}

/** The number of `sequence` in `period` (`numberingPeriod`). A sequence longer than its width is never cut. */
export function formatDocumentNumber(
  { parts }: Numbering,
  period: string,
  sequence: number,
): string {
  return parts
    .map((part) => {
      if (part.type === 'sequence')
        return String(sequence).padStart(part.width, '0');
      return part.type === 'date'
        ? period.slice(...DATE_UNITS[part.unit])
        : part.value;
    })
    .join('');
}

/** What the first document of the current period would be called; it takes no number. */
export function numberingExample(
  numbering: Numbering,
  now: Date,
  timeZone: string,
): string {
  return formatDocumentNumber(
    numbering,
    numberingPeriod(numbering, now, timeZone),
    1,
  );
}
