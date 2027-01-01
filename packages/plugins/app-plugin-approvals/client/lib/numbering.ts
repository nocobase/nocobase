import {
  DEFAULT_SEQUENCE,
  MAX_NUMBERING_LENGTH,
  numberingExample,
  parseNumbering,
  type NumberingProblem,
} from '../../shared/definition.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import type { Translate } from './i18n.js';

export const numberingPlaceholder = (name: string): string => `{{${name}}}`;

/** A date the interface shows as an example of combining the units. */
export const SAMPLE_DATE = 'YYYY-MM';

/** What is wrong with a format, where, and what to write instead; in this plugin's words whoever's `t` it gets. */
export const numberingProblemText = (
  t: Translate,
  problem: NumberingProblem,
): string =>
  t(`admin.review.problemReason.numbering.${problem.reason}`, {
    ns: PACKAGE_NAME,
    position: problem.position,
    token: problem.token,
    sequence: numberingPlaceholder(DEFAULT_SEQUENCE),
    date: numberingPlaceholder(SAMPLE_DATE),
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
