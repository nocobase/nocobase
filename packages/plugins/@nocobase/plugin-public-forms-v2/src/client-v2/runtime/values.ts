/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { KEY_FIELD } from '../../common/constants';
import { fieldAt } from '../../common/fields';
import type { FieldErrorCode, PublicField } from '../../common/types';

/** The keys of records or files. A row of a cascader where nothing was chosen yet has none. */
const keysOf = (value: unknown, key: string) => {
  const items: unknown[] = Array.isArray(value) ? value : [value];
  const keys = items.map((item) => (item as Record<string, unknown> | null)?.[key] ?? item);
  return [...new Set(keys.filter((item) => item !== null && typeof item !== 'object'))];
};

type Values = Record<string, unknown>;

/**
 * Turns what the field components hold into what the server accepts. Empty fields are left out, and with them what
 * the sub-table notes down about its rows.
 */
export function toSubmission(fields: PublicField[], values: Values): Values {
  const result: Values = {};
  for (const field of fields) {
    const value = values[field.name];
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) {
      continue;
    }
    if (field.nested) {
      const rows = (Array.isArray(value) ? value : [value]) as (Values | null)[];
      // Empty rows stay, so that the server counts the rows like the visitor does.
      const records = rows.map((row) => toSubmission(field.nested?.fields ?? [], row ?? {}));
      result[field.name] = field.nested.multiple ? records : records[0];
    } else if (field.kind === 'relation') {
      const keys = keysOf(value, KEY_FIELD);
      if (keys.length) {
        result[field.name] = field.multiple ? keys : keys[0];
      }
    } else if (field.kind === 'file') {
      result[field.name] = keysOf(value, 'id');
    } else if (field.kind === 'datetimeNoTz' && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
      result[field.name] = `${value} 00:00:00`;
    } else {
      result[field.name] = value instanceof Date ? value.toISOString() : value;
    }
  }
  return result;
}

/** What was filled in is carried over to a newer version, except for fields that are gone or have become another kind. */
export function keepValues(before: PublicField[], after: PublicField[], values: Record<string, unknown>) {
  const kindOf = ({ kind, nested }: PublicField): string =>
    nested ? JSON.stringify(nested.fields.map((field) => [field.name, kindOf(field)])) : kind;
  const kinds = new Map(before.map((field) => [field.name, kindOf(field)]));
  const names = after.filter((field) => kinds.get(field.name) === kindOf(field)).map((field) => field.name);
  return Object.fromEntries(names.filter((name) => values[name] !== undefined).map((name) => [name, values[name]]));
}

/** Finds the fields that the server complains about. In a sub-table the path of a field has the number of the row. */
export function invalidFields(fields: PublicField[], errors: Record<string, FieldErrorCode>) {
  return Object.entries(errors).flatMap(([path, code]) => {
    const [first, ...rest] = path.split('.');
    const row = rest.length > 1 ? [Number(rest.shift())] : [];
    const field = fieldAt(fields, [first, ...rest].join('.'))?.field;
    return field ? [{ name: [first, ...row, ...rest], code, field }] : [];
  });
}
