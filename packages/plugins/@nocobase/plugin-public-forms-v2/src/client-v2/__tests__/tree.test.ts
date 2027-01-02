/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it, vi } from 'vitest';
import { ErrorMarks } from '../runtime/errorMarks';
import { chainOf, findPath, searchTree, toChain, withoutRepeated } from '../runtime/tree';

const leaf = { key: '3', title: 'Pudong' };
const city = { key: '2', title: 'Shanghai', children: [leaf] };
const top = { key: '1', title: 'East', children: [city] };
const options = [top, { key: '4', title: 'North' }];

describe('records of a tree', () => {
  it('are kept with their parents, but without their children', () => {
    const value = toChain([top, city, leaf]);
    expect(value).toEqual({
      ...leaf,
      parent: { key: '2', title: 'Shanghai', parent: { key: '1', title: 'East', parent: null } },
    });
    expect(chainOf(value).map(({ title }) => title)).toEqual(['East', 'Shanghai', 'Pudong']);
    expect(toChain([])).toBeNull();
    expect([chainOf(null), chainOf(undefined)]).toEqual([[], []]);
  });

  it('are found by path and by title', () => {
    expect(findPath(options, [{ key: '1' }, { key: '2' }])).toEqual([top, city]);
    expect(findPath(options, [{ key: '9' }])).toEqual([]);
    expect(searchTree(options, ' sh')).toEqual([[top, city]]);
    expect(searchTree(options, 'pudong')).toEqual([[top, city, leaf]]);
  });

  it('are listed once', () => {
    const value = [{ key: '1' }, null, { key: '2' }, null];
    expect(withoutRepeated(value)).toBe(value);
    expect(withoutRepeated([{ key: '1' }, { key: '2' }, { key: '1' }])).toEqual([{ key: '1' }, { key: '2' }, null]);
  });
});

describe('ErrorMarks', () => {
  it('takes an error away when the value has changed, and says when it was the last one', () => {
    const values: Record<string, unknown> = { a: 'x', 'lines.0.b': 1 };
    const setFields = vi.fn();
    const marks = new ErrorMarks(() => ({
      getFieldValue: (name: (string | number)[]) => values[name.join('.')],
      setFields,
    }));
    marks.set([
      { name: ['a'], error: 'wrong' },
      { name: ['lines', 0, 'b'], error: 'wrong' },
    ]);
    expect(setFields).toHaveBeenCalledTimes(1);
    expect(marks.update()).toBe(false);
    expect(setFields).toHaveBeenCalledTimes(1);
    values.a = 'y';
    expect(marks.update()).toBe(false);
    expect(setFields).toHaveBeenLastCalledWith([{ name: ['a'], errors: [] }]);
    values['lines.0.b'] = 2;
    expect(marks.update()).toBe(true);
    expect(setFields).toHaveBeenLastCalledWith([{ name: ['lines', 0, 'b'], errors: [] }]);
    expect(marks.update()).toBe(false);
  });
});
