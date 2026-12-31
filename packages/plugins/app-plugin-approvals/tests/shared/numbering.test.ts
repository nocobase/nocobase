import { expect, it } from 'vitest';

import {
  formatDocumentNumber,
  numberingPeriod,
  parseNumbering,
} from '../../shared/definition/numbering.js';

const read = (template: string) => {
  const { numbering } = parseNumbering(template);
  if (!numbering) throw new Error(`${template} is not valid`);
  return numbering;
};

it('formats each date, pads the sequence to its zeros and never cuts a longer one', () => {
  const now = new Date('2026-12-30T08:00:00Z');
  const number = (template: string, sequence: number) => {
    const numbering = read(template);
    return formatDocumentNumber(
      numbering,
      numberingPeriod(numbering, now, 'UTC'),
      sequence,
    );
  };
  expect(number('CG-{{YYYYMM}}-{{0000}}', 7)).toBe('CG-202612-0007');
  expect(number('{{000}}/{{YYYY}} 号', 42)).toBe('042/2026 号');
  expect(number('{{YYYYMMDD}}{{00}}', 9999)).toBe('202612309999');
  expect(number('HT{{0}}', 12)).toBe('HT12');
  // The units combine in any order, with any separators, in one placeholder or several.
  expect(number('CG-{{YYYY-MM}}-{{0000}}', 1)).toBe('CG-2026-12-0001');
  expect(number('CG/{{YYYY}}/{{MM}}/{{0000}}', 1)).toBe('CG/2026/12/0001');
  expect(number('{{YYYY年MM月}}-{{000}}', 1)).toBe('2026年12月-001');
  expect(number('BX{{YYMMDD}}{{000}}', 1)).toBe('BX261230001');
  expect(number('{{0}}, {{DD.MM.YYYY}}', 1)).toBe('1, 30.12.2026');
  expect(number('{{YYYY}}:{{YYYYMM}}:{{0}}', 1)).toBe('2026:202612:1');
});

it('starts a period by the calendar of the given time zone', () => {
  const now = new Date('2026-12-31T16:30:00Z');
  const period = (template: string, timeZone: string) =>
    numberingPeriod(read(template), now, timeZone);
  expect(period('{{YYYY}}{{0}}', 'UTC')).toBe('2026');
  expect(period('{{YYYY}}{{0}}', 'Asia/Shanghai')).toBe('2027');
  expect(period('{{YYYYMM}}{{0}}', 'Asia/Shanghai')).toBe('202701');
  expect(period('{{YYYYMMDD}}{{0}}', 'America/New_York')).toBe('20261231');
  expect(period('{{0}}', 'Asia/Shanghai')).toBe('all');
  // The smallest unit of the whole template decides, and one period has one key however its date is written.
  expect(period('{{YYYY-MM}}{{0}}', 'Asia/Shanghai')).toBe('202701');
  expect(period('{{MM}}/{{0}}/{{YY}}', 'Asia/Shanghai')).toBe('202701');
  expect(period('{{DD}}{{YYYY年MM月}}{{0}}', 'UTC')).toBe('20261231');
  expect(period('{{YY}}{{0}}', 'UTC')).toBe('2026');
});

it.each([
  ['CG-{{YYYY}}', 'sequenceMissing', 12, ''],
  ['', 'sequenceMissing', 1, ''],
  ['{{00}}-{{000}}', 'sequenceMultiple', 8, '{{000}}'],
  ['CG-{{MM}}-{{0000}}', 'yearMissing', 4, '{{MM}}'],
  ['{{MM}}{{0}}{{DD}}', 'yearMissing', 12, '{{DD}}'],
  ['{{YYYY}}-{{DD}}{{0}}', 'monthMissing', 10, '{{DD}}'],
  ['{{DD}}{{0}}', 'yearMonthMissing', 1, '{{DD}}'],
  ['CG-{{YYYY-MMM}}-{{0000}}', 'placeholder', 4, '{{YYYY-MMM}}'],
  ['CG-{{YYYYMMDDHH}}{{00}}', 'placeholder', 4, '{{YYYYMMDDHH}}'],
  ['CG-{{YYYY1MM}}{{00}}', 'placeholder', 4, '{{YYYY1MM}}'],
  ['CG-{{-}}{{00}}', 'placeholder', 4, '{{-}}'],
  ['CG-{{ 0000 }}', 'placeholder', 4, '{{ 0000 }}'],
  ['CG-{{yyyy}}{{00}}', 'placeholder', 4, '{{yyyy}}'],
  ['{{00}}-{{YYYY', 'placeholder', 8, '{{'],
  ['{{00}}-0}}', 'placeholder', 9, '}}'],
  ['{{00}}' + 'x'.repeat(60), 'tooLong', 65, 'xx'],
])('reports what is wrong with %j and where', (...expected) => {
  const [template, reason, position, token] = expected;
  expect(parseNumbering(template).problem).toEqual({ reason, position, token });
});
