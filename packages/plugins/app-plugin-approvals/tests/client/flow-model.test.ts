import { expect, it } from 'vitest';

import {
  conditionSource,
  simpleCondition,
} from '../../client/designer/flow-model.js';

it('reads a condition that excludes options as a row and writes it back', () => {
  const row = (field: string, value: string) => ({
    field,
    op: 'not hasAny',
    value,
  });
  for (const [source, condition] of [
    [
      'not (values.tags hasAny ["a", "b"])',
      { logic: 'and', rows: [row('tags', 'a, b')] },
    ],
    [
      'not (steps.seal.values.tags hasAny ["a"])',
      { logic: 'and', rows: [row('steps.seal.values.tags', 'a')] },
    ],
    [
      'values.tags hasAny ["a"] or not (values.tags hasAny ["b"]) or not (steps.seal.values.tags hasAny ["c"])',
      {
        logic: 'or',
        rows: [
          { field: 'tags', op: 'hasAny', value: 'a' },
          row('tags', 'b'),
          row('steps.seal.values.tags', 'c'),
        ],
      },
    ],
  ] as const) {
    expect(simpleCondition(source)).toEqual(condition);
    expect(conditionSource(simpleCondition(source)!)).toBe(source);
  }
});

it('keeps the value of a text field as text, and leaves an empty check alone', () => {
  const code = 'steps.seal.values.code';
  const source = `${code} == "123" and ${code} in ["1", "true"] and ${code} != null and values.total > 5`;
  const condition = simpleCondition(source)!;
  expect(conditionSource(condition, (field) => field === code)).toBe(source);
  expect(conditionSource(condition)).toContain(`${code} == 123`);
});

it.each([
  'not (not (values.tags hasAny ["a"]))',
  'not (values.tags hasAll ["a"])',
  'not (values.tags hasAny ["a"] and values.amount > 1)',
  'not (applicant.tags hasAny ["a"])',
])('leaves %s to the advanced editor', (source) => {
  expect(simpleCondition(source)).toBeUndefined();
});
