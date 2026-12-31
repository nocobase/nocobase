// architecture.md section 3.3: the condition language of a branch's `when`, shared by the server and the designer.
import { describe, expect, it } from 'vitest';

import {
  checkExpressionTypes,
  conditionHolds,
  evaluateExpression,
  ExpressionEvaluationError,
  ExpressionSyntaxError,
  parseExpression,
  referencedFields,
  type ValueType,
} from '../../shared/expressions.js';

const holds = (
  source: string,
  values: Record<string, unknown> = {},
  applicant: Record<string, unknown> = {},
) => conditionHolds(parseExpression(source), { values, applicant });

describe('expressions', () => {
  it('matches lists and nested snapshot values without inherited properties', () => {
    const values = {
      tags: ['urgent'],
      purchaseOrder: { supplier: { category: 'office' } },
    };
    expect(
      conditionHolds(parseExpression('values.products hasAll ["A","B"]'), {
        values: { products: [{ code: 'B' }, { code: 'A' }] },
        relationKey: () => 'code',
      }),
    ).toBe(true);
    expect(holds('values.tags hasAny ["urgent","vip"]', values)).toBe(true);
    expect(holds('values.tags hasAll ["urgent","vip"]', values)).toBe(false);
    expect(holds('values.tags hasAll ["urgent"]', values)).toBe(true);
    expect(holds('values.tags hasAll []', { tags: [] })).toBe(false);
    expect(
      holds('values.purchaseOrder.supplier.category == "office"', values),
    ).toBe(true);
    expect(() => parseExpression('values.a.b.c.d')).toThrow(
      ExpressionSyntaxError,
    );
  });
  it('compares, combines and computes', () => {
    expect(holds('values.total > 10000', { total: 12000 })).toBe(true);
    expect(holds('values.total > 10000', { total: '9000.50' })).toBe(false);
    expect(
      holds('values.supplier == "联想直营"', { supplier: '联想直营' }),
    ).toBe(true);
    expect(
      holds("values.supplier != 'x' && !values.urgent", {
        supplier: 'y',
        urgent: false,
      }),
    ).toBe(true);
    expect(
      holds('values.a > 1 and values.b < 2 or values.c', {
        a: 0,
        b: 5,
        c: true,
      }),
    ).toBe(true);
    expect(holds('not (values.a > 1)', { a: 0 })).toBe(true);
    expect(holds('values.level in [1, 2, 3]', { level: 2 })).toBe(true);
    expect(holds('values.level not in [1, 2]', { level: 3 })).toBe(true);
    expect(
      evaluateExpression(
        parseExpression(
          '(values.price - values.discount) * values.qty % 7 / 2',
        ),
        {
          values: { price: 10, discount: 2, qty: 3 },
        },
      ),
    ).toBe(1.5);
    expect(
      evaluateExpression(parseExpression('-values.a + 1'), {
        values: { a: 2 },
      }),
    ).toBe(-1);
    expect(holds('applicant.level >= 3', {}, { level: 3 })).toBe(true);
    expect(holds('values.note == null', {})).toBe(true);
    expect(
      holds('values.neededBy < "2027-01-01"', { neededBy: '2026-12-31' }),
    ).toBe(true);
  });

  it('gives and before or and treats parentheses as written', () => {
    expect(holds('true or false and false')).toBe(true);
    expect(holds('(true or false) and false')).toBe(false);
  });

  it('refuses anything but fields and literals', () => {
    for (const source of [
      'max(a, b)',
      'amount',
      'steps',
      'steps.review',
      'steps.review.outcome.extra',
      'steps.Mixed.outcome',
      'steps.review-2.1.outcome',
      'a.b',
      'applicant.manager.name',
      'values.a >',
      'values.a = 1',
      '"open',
      '#a',
      'a b',
    ])
      expect(() => parseExpression(source)).toThrow(ExpressionSyntaxError);
    try {
      parseExpression('values.total >');
    } catch (error) {
      expect((error as ExpressionSyntaxError).at).toBe(14);
    }
  });

  it('fails to evaluate an empty value in an order comparison or arithmetic', () => {
    expect(() => holds('values.total > 1', {})).toThrow(
      ExpressionEvaluationError,
    );
    expect(() => holds('values.a / values.b > 1', { a: 1, b: 0 })).toThrow(
      'Division by zero',
    );
    expect(() => holds('values.a + 1 > 1', { a: 'x' })).toThrow(
      ExpressionEvaluationError,
    );
  });

  it('distinguishes form fields from a hyphenated upstream node and reports a missing output', () => {
    const expr = parseExpression('values.steps == steps.review-2.outcome');
    expect(
      conditionHolds(expr, {
        values: { steps: 'done' },
        steps: new Map([['review-2', { outcome: 'done' }]]),
      }),
    ).toBe(true);
    expect(() => conditionHolds(expr, { values: {} })).toThrow(
      ExpressionEvaluationError,
    );
  });

  it('lists the fields it references', () => {
    expect(
      referencedFields(
        parseExpression('values.total > 1 and applicant.level > values.total'),
      ),
    ).toEqual([
      { kind: 'field', scope: 'values', name: 'total', at: 0 },
      { kind: 'field', scope: 'applicant', name: 'level', at: 21 },
    ]);
  });

  it('checks the types of its parts', () => {
    const types: Record<string, ValueType> = {
      total: 'number',
      supplier: 'string',
      urgent: 'boolean',
      due: 'date',
    };
    const problems = (source: string) =>
      checkExpressionTypes(parseExpression(source), ({ scope, name }) =>
        scope === 'values' ? types[name] : undefined,
      ).map((problem) => problem.kind);
    expect(
      problems(
        'values.total > 1 and values.supplier == "x" and values.due < "2027-01-01" and values.urgent',
      ),
    ).toEqual([]);
    expect(problems('values.amount > 1')).toEqual(['unknownField']);
    expect(problems('applicant.level > 1')).toEqual(['unknownField']);
    expect(problems('values.supplier > 1')).toEqual(['type']);
    expect(problems('values.urgent > false')).toEqual(['type']);
    expect(problems('values.supplier in [1, "a"]')).toEqual(['type']);
    expect(problems('values.supplier * 2 > 1')).toEqual(['type']);
    expect(problems('values.supplier + "x" == "yx"')).toEqual([]);
  });
});
