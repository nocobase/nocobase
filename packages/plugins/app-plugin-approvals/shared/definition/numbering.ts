/**
 * The document number template of approval.json (`numbering`), such as `CG-{{YYYYMM}}-{{0000}}`: fixed text, exactly
 * one sequence and at most one date. The date also decides when the sequence starts again. The checker, the engine and
 * the designer's example share this file, so they never disagree about a template.
 */

/** When the sequence starts again at 1, by the date in the template. */
export type NumberingReset = 'year' | 'month' | 'day' | 'never';

const DATE_RESETS: Readonly<Record<string, NumberingReset>> = {
  YYYY: 'year',
  YYYYMM: 'month',
  YYYYMMDD: 'day',
};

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
  | 'dateMultiple'
  /** A placeholder that is neither a sequence nor a supported date, or braces without their other half. */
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
  | { readonly type: 'text' | 'date'; readonly value: string }
  | { readonly type: 'sequence'; readonly width: number };

export interface Numbering {
  readonly parts: readonly NumberingPart[];
  readonly reset: NumberingReset;
}

export type NumberingResult =
  | { readonly numbering: Numbering; readonly problem?: undefined }
  | { readonly numbering?: undefined; readonly problem: NumberingProblem };

const TOKEN = /\{\{([^{}]*)\}\}|\{\{|\}\}/g;

/** Reads a template, or says what is wrong with it and where. */
export function parseNumbering(template: string): NumberingResult {
  const problem = (
    reason: NumberingProblemReason,
    index: number,
    token = '',
  ): NumberingResult => ({ problem: { reason, position: index + 1, token } });
  const parts: NumberingPart[] = [];
  let reset: NumberingReset = 'never';
  let dated = false;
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
    } else if (name !== undefined && Object.hasOwn(DATE_RESETS, name)) {
      if (dated) return problem('dateMultiple', match.index, token);
      dated = true;
      reset = DATE_RESETS[name];
      parts.push({ type: 'date', value: name });
    } else return problem('placeholder', match.index, token);
  }
  if (end < template.length)
    parts.push({ type: 'text', value: template.slice(end) });
  if (!sequenced) return problem('sequenceMissing', template.length);
  if (template.length > MAX_NUMBERING_LENGTH)
    return problem(
      'tooLong',
      MAX_NUMBERING_LENGTH,
      template.slice(MAX_NUMBERING_LENGTH),
    );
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
      return part.type === 'date' ? period : part.value;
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
