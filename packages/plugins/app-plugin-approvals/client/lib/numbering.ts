import {
  DEFAULT_SEQUENCE,
  MAX_NUMBERING_LENGTH,
  NUMBERING_DATES,
  numberingExample,
  parseNumbering,
  type NumberingProblem,
} from '../../shared/definition.js';
import type { Translate } from './i18n.js';

export const numberingPlaceholder = (name: string): string => `{{${name}}}`;

/** What is wrong with a format, where, and what to write instead. */
export const numberingProblemText = (
  t: Translate,
  problem: NumberingProblem,
): string =>
  t(`admin.review.problemReason.numbering.${problem.reason}`, {
    position: problem.position,
    token: problem.token,
    sequence: numberingPlaceholder(DEFAULT_SEQUENCE),
    dates: NUMBERING_DATES.map(numberingPlaceholder).join(', '),
    max: MAX_NUMBERING_LENGTH,
  });

export const browserTimeZone = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The number the format would give now, worked out here without taking one; undefined without a valid format. */
export function sampleDocumentNo(
  template: string | undefined,
  timeZone: string = browserTimeZone(),
): string | undefined {
  const numbering = template ? parseNumbering(template).numbering : undefined;
  return numbering && numberingExample(numbering, new Date(), timeZone);
}
