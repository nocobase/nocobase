/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { getParsedValue } from '../actions/send';

describe('getParsedValue', () => {
  it('should correctly parse simple templates', () => {
    const value = '{{name}} is {{age}} years old';
    const variables = { name: 'Zhang San', age: 18 };
    expect(getParsedValue(value, variables)).toBe('Zhang San is 18 years old');
  });

  it('should correctly parse that the template has just one variable', () => {
    const value = '{{name}}';
    const variables = { name: 'Zhang San' };
    expect(getParsedValue(value, variables)).toBe('Zhang San');
  });

  it('should handle nested objects', () => {
    const value = "{{user.name}}'s email is {{user.email}}";
    const variables = { user: { name: 'Li Si', email: 'lisi@example.com' } };
    expect(getParsedValue(value, variables)).toBe("Li Si's email is lisi@example.com");
  });

  it('should handle arrays', () => {
    const value = '{{fruits.0}} and {{fruits.1}}';
    const variables = { fruits: ['apple', 'banana'] };
    expect(getParsedValue(value, variables)).toBe('apple and banana');
  });

  it('substitutes only placeholders in the saved template and keeps submitted text literal', () => {
    expect(getParsedValue('order={{order}}, status={{status}}', { order: '{{status}}', status: 'open' })).toBe(
      'order={{status}}, status=open',
    );
  });

  it('should handle undefined variables', () => {
    const value = '{{name}} and {{undefinedVar}}';
    const variables = { name: 'Wang Wu' };
    expect(getParsedValue(value, variables)).toBe('Wang Wu and ');
  });

  it('preserves legacy defaults, typed values and keys in nested templates', () => {
    const template = { '{{key}}': ['{{ count:1 }}', '{{missing:legacy}}', '{{currentRecord.items.id}}'] };
    expect(
      getParsedValue(template, { key: 'items', count: 0, currentRecord: { items: [{ id: 1 }, { id: 2 }] } }),
    ).toEqual({
      items: [0, 'legacy', [1, 2]],
    });
  });
});
