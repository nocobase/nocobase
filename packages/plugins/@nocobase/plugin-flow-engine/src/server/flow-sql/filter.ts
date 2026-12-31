/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Database } from '@nocobase/database';
import type { ResourcerActionContext as Context } from '@nocobase/resourcer';
import { isPlainObject } from 'lodash';
import { fail } from './access';

const comparisons = new Map(
  Object.entries({
    $eq: '=',
    $ne: '<>',
    $gt: '>',
    $gte: '>=',
    $lt: '<',
    $lte: '<=',
    $like: 'LIKE',
    $notLike: 'NOT LIKE',
  }),
);

// Filter only the output columns. Keep the inner query (including whitespace inside
// literals) and its bind names intact, and never interpret a filter value as SQL.
export function filterSavedSql(
  ctx: Context,
  db: Database,
  sql: string,
  bind: Record<string, unknown>,
  filter: unknown,
) {
  if (filter == null) return sql;
  if (typeof db.quoteIdentifier !== 'function') fail(ctx, 422);
  let count = 0;
  function param(value: unknown) {
    if (++count > 1000 || !['number', 'boolean', 'string'].includes(typeof value)) fail(ctx, 400);
    const key = '__filter' + count;
    bind[key] = value;
    return '$' + key;
  }
  function comparison(field: string, op: string, value: unknown) {
    if (op === '$empty' || op === '$notEmpty') {
      if (typeof value !== 'boolean') fail(ctx, 400);
      return field + ((op === '$empty') === value ? ' IS NULL' : ' IS NOT NULL');
    }
    if ((op === '$eq' || op === '$ne') && value === null) return field + (op === '$eq' ? ' IS NULL' : ' IS NOT NULL');
    if (op === '$in' || op === '$notIn') {
      if (!Array.isArray(value)) fail(ctx, 400);
      if (!value.length) return op === '$in' ? '1=0' : '1=1';
      return field + (op === '$in' ? ' IN (' : ' NOT IN (') + value.map(param).join(', ') + ')';
    }
    if (op === '$between' && Array.isArray(value) && value.length === 2) {
      return field + ' BETWEEN ' + param(value[0]) + ' AND ' + param(value[1]);
    }
    if (['$includes', '$notIncludes', '$startsWith', '$endsWith'].includes(op) && typeof value === 'string') {
      const pattern = (op === '$startsWith' ? '' : '%') + value + (op === '$endsWith' ? '' : '%');
      return field + (op === '$notIncludes' ? ' NOT LIKE ' : ' LIKE ') + param(pattern);
    }
    if (!comparisons.has(op)) fail(ctx, 400);
    return field + ' ' + comparisons.get(op) + ' ' + param(value);
  }
  let terms = 0;
  function group(input: unknown, depth = 0): string {
    if (depth > 10 || !isPlainObject(input)) fail(ctx, 400);
    const parts = Object.entries(input).map(([key, value]) => {
      if (++terms > 200) fail(ctx, 400);
      if (key === '$and' || key === '$or') {
        if (!Array.isArray(value) || !value.length) fail(ctx, 400);
        return '(' + value.map((item) => group(item, depth + 1)).join(key === '$and' ? ' AND ' : ' OR ') + ')';
      }
      if (!/^[\p{L}_][\p{L}\p{N}_ ]{0,127}$/u.test(key)) fail(ctx, 400);
      const field = 'tmp.' + db.quoteIdentifier(key);
      if (!isPlainObject(value)) return comparison(field, Array.isArray(value) ? '$in' : '$eq', value);
      const operators = Object.entries(value);
      if (!operators.length) fail(ctx, 400);
      return operators.map(([op, arg]) => comparison(field, op, arg)).join(' AND ');
    });
    if (!parts.length && depth) fail(ctx, 400);
    return parts.length ? '(' + parts.join(' AND ') + ')' : '';
  }
  const where = group(filter);
  return where ? 'SELECT * FROM (\n' + sql.trimEnd().replace(/;$/, '') + '\n) AS tmp WHERE ' + where : sql;
}
