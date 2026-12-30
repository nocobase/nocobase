import { numberingExample, parseNumbering } from '../../shared/definition.js';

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
