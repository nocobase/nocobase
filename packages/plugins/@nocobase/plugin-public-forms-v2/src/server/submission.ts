/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Collection } from '@nocobase/database';
import { MAX_TREE_OPTIONS, OPTIONS_LIMIT } from '../common/constants';
import { fieldAt } from '../common/fields';
import type {
  FieldErrorCode,
  FieldOption,
  FormDefinition,
  FormField,
  NestedRule,
  RelationRule,
  ScalarValue,
  ScopeGroup,
} from '../common/types';
import { PublicFormV2Error } from './errors';
import { isUsers } from './field-policy';
import { followsRules } from './rules';

type Failure = { error: FieldErrorCode };
type Parsed = { value: unknown } | Failure;
type Key = string | number;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[\d+\-\s()]{5,30}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;
const COLOR = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

const invalid: Failure = { error: 'INVALID' };
const isKey = (value: unknown): value is Key =>
  (typeof value === 'string' && value !== '' && value.length <= 255) || Number.isSafeInteger(value);
const isRealDate = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value.slice(0, 10));
};
const isHttpUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

function parseText(field: FormField, value: unknown, max: number): Parsed {
  if (typeof value !== 'string' || value.includes('\u0000')) {
    return invalid;
  }
  if (value.length > max) {
    return { error: 'TOO_LONG' };
  }
  const matches: Partial<Record<FormField['kind'], boolean>> = {
    email: EMAIL.test(value),
    phone: PHONE.test(value),
    url: isHttpUrl(value),
    date: DATE.test(value) && isRealDate(value),
    datetime: ISO.test(value) && !Number.isNaN(Date.parse(value)),
    datetimeNoTz: DATE_TIME.test(value) && isRealDate(value),
    time: TIME.test(value),
    color: COLOR.test(value),
  };
  return matches[field.kind] === false ? invalid : { value };
}

function parseNumber(field: FormField, value: unknown): Parsed {
  // Small numbers, such as a fraction of a percent, would be written with an exponent.
  const isTiny = typeof value === 'number' && value !== 0 && Math.abs(value) < 1e-6;
  const raw = isTiny ? value.toFixed(12) : typeof value === 'number' ? String(value) : value;
  if (typeof raw !== 'string') {
    return invalid;
  }
  if (field.kind === 'integer') {
    if (!/^-?\d{1,18}$/.test(raw)) {
      return invalid;
    }
    // Larger integers stay strings so that they do not lose digits.
    return { value: Number.isSafeInteger(Number(raw)) ? Number(raw) : raw };
  }
  return /^-?\d{1,18}(\.\d{1,12})?$/.test(raw) ? { value: Number(raw) } : invalid;
}

function parseChoice(field: FormField, value: unknown): Parsed {
  const allowed = new Set<unknown>(field.options?.map((option) => option.value));
  const values = field.kind === 'multiSelect' ? value : [value];
  if (!Array.isArray(values) || values.length > allowed.size) {
    return invalid;
  }
  return values.every((item) => allowed.has(item)) ? { value } : { error: 'OPTION_UNAVAILABLE' };
}

/** Relations and files are reduced to plain keys here. Objects never pass. */
function parseKeys(value: unknown, multiple: boolean, max: number): Parsed {
  const values = multiple ? value : [value];
  if (!Array.isArray(values) || !values.every(isKey)) {
    return invalid;
  }
  return values.length > max ? { error: 'TOO_MANY' } : { value: [...new Set(values.map(String))] };
}

function parse(field: FormField, value: unknown, collection: Collection): Parsed {
  switch (field.kind) {
    case 'integer':
    case 'number':
    case 'percent':
      return parseNumber(field, value);
    case 'boolean':
      return typeof value === 'boolean' ? { value } : invalid;
    case 'select':
    case 'multiSelect':
      return parseChoice(field, value);
    case 'relation':
      return parseKeys(value, field.relation?.multiple === true, field.relation?.limit ?? 1);
    case 'file':
      return parseKeys(value, true, field.file?.maxCount ?? 1);
    default:
      return parseText(field, value, collection.getField(field.name)?.options.type === 'string' ? 255 : 20_000);
  }
}

/** Whether a value that an administrator fixed for a field would pass as a submitted one. */
export function accepts(field: FormField, value: unknown, collection: Collection) {
  const result = parse(field, value, collection);
  return (
    !('error' in result) &&
    !(field.kind === 'boolean' && field.required && !value) &&
    (!field.rules || followsRules(field.rules, result.value))
  );
}

/** The values for one record. `path` leads to it, so that an error can name the field a visitor sees. */
export type Row = { path: string; values: Map<string, unknown> };
type Errors = Record<string, FieldErrorCode>;

const isPlainObject = (value: unknown): value is object =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** Reads the published fields of one record, so anything else in the request, such as a key, is ignored. */
function parseRow(fields: FormField[], input: object, collection: Collection, path: string, errors: Errors): Row {
  const source = new Map(Object.entries(input));
  const values = new Map<string, unknown>();
  for (const field of fields) {
    const name = `${path}${field.name}`;
    const sent = field.readOnly ? field.value : source.get(field.name);
    // A sub-form that is missing is an empty one: its required fields are still required.
    const raw = isEmpty(sent) && field.nested?.multiple === false ? {} : sent;
    const fail = (error: FieldErrorCode) => {
      errors[name] = error;
    };
    if (isEmpty(raw) || (field.kind === 'boolean' && field.required && raw === false)) {
      if (field.required && !field.conditional) {
        fail('REQUIRED');
      }
      continue;
    }
    if (field.nested) {
      const rows = parseNested(field, field.nested, raw, collection, name, errors);
      if (!Array.isArray(rows)) {
        fail(rows.error);
      } else if (rows.length) {
        values.set(field.name, rows);
      } else if (field.required && !field.conditional) {
        fail('REQUIRED');
      }
      continue;
    }
    const result = parse(field, raw, collection);
    if ('error' in result) {
      fail(result.error);
    } else if (field.rules && !followsRules(field.rules, result.value)) {
      fail('INVALID');
    } else {
      values.set(field.name, result.value);
    }
  }
  return { path, values };
}

/** Every entry has to be an object with values of a new record. A plain key would link an existing one. */
function parseNested(
  field: FormField,
  rule: NestedRule,
  value: unknown,
  collection: Collection,
  path: string,
  errors: Errors,
): Row[] | Failure {
  const items = rule.multiple ? value : [value];
  if (!Array.isArray(items) || !items.every(isPlainObject)) {
    return invalid;
  }
  if (items.length > rule.maxRows) {
    return { error: 'TOO_MANY' };
  }
  const target = collection.db.getCollection(rule.target);
  return items.flatMap((item, index) => {
    const found: Errors = {};
    const row = parseRow(rule.fields, item, target, rule.multiple ? `${path}.${index}.` : `${path}.`, found);
    const isBlank = !row.values.size && Object.values(found).every((error) => error === 'REQUIRED');
    // A sub-form that a linkage rule hides, and a row without any value, create nothing.
    if (isBlank && (field.conditional || !Object.keys(found).length)) {
      return [];
    }
    Object.assign(errors, found);
    return [row];
  });
}

/**
 * Builds the values of a submission by walking the published fields. Relation and file values are lists of string
 * keys, and nested ones lists of rows. They still have to be resolved.
 */
export function parseSubmission(definition: FormDefinition, input: unknown, collection: Collection) {
  if (!isPlainObject(input)) {
    throw new PublicFormV2Error('INVALID_REQUEST', 'Invalid values');
  }
  const errors: Errors = {};
  const row = parseRow(definition.fields, input, collection, '', errors);
  return {
    row,
    errors,
    ignored: Object.keys(input).filter((key) => !definition.fields.some((field) => field.name === key)),
  };
}

/** Replaces the keys a visitor sent by the ones from the database. Each relation field takes one query for all rows. */
export async function resolveRelations(fields: FormField[], rows: Row[], collection: Collection, errors: Errors) {
  for (const { name, relation, nested } of fields) {
    const filled = rows.filter((row) => row.values.has(name));
    if (nested) {
      const inner = filled.flatMap((row) => row.values.get(name) as Row[]);
      await resolveRelations(nested.fields, inner, collection.db.getCollection(nested.target), errors);
    }
    if (relation && filled.length) {
      const keysOf = (row: Row) => row.values.get(name) as string[];
      const found = await findKeys(relation, collection, [...new Set(filled.flatMap(keysOf))]);
      for (const row of filled) {
        const keys = keysOf(row);
        if (keys.every((key) => found.has(key))) {
          const values = keys.map((key) => found.get(key));
          row.values.set(name, relation.multiple ? values : values[0]);
        } else {
          errors[`${row.path}${name}`] = 'OPTION_UNAVAILABLE';
        }
      }
    }
  }
}

/** The values for the repository. */
export function toRecord(fields: FormField[], { values }: Row): Record<string, unknown> {
  const nested = new Map(fields.map((field) => [field.name, field.nested]));
  return Object.fromEntries(
    [...values].map(([name, value]) => {
      const rule = nested.get(name);
      if (!rule) {
        return [name, value];
      }
      const records = (value as Row[]).map((row) => toRecord(rule.fields, row));
      return [name, rule.multiple ? records : records[0]];
    }),
  );
}

type Filter = Record<string, unknown>;

const scopeFilter = ({ logic, items }: ScopeGroup): Filter => ({
  [logic]: items.map((item) =>
    'items' in item ? scopeFilter(item) : { [item.path]: { [item.operator]: item.value ?? true } },
  ),
});

function relationFilter(rule: RelationRule) {
  const conditions: Filter[] = rule.scope ? [scopeFilter(rule.scope)] : [];
  if (isUsers(rule.target)) {
    // Users without a nickname are left out instead of being shown by another attribute.
    conditions.push({ [rule.titleField]: { $notEmpty: true } });
  }
  if (rule.foreignKey) {
    conditions.push({ [rule.foreignKey]: { $is: null } });
  }
  return conditions;
}

type Source = { get(name: string): ScalarValue };

/** Reads records inside the scope: the key, the title and what is named in `columns`. No other column is selected. */
async function findRows(
  rule: RelationRule,
  collection: Collection,
  extra: Filter[],
  limit: number,
  page = 1,
  columns: string[] = [],
): Promise<Source[]> {
  const target = collection.db.getCollection(rule.target);
  const sort = rule.sort.length ? rule.sort : [rule.titleField];
  return target.repository.find({
    fields: [...new Set([rule.valueKey, rule.titleField, ...columns])],
    filter: { $and: [...relationFilter(rule), ...extra] },
    sort: [...new Set([...sort, rule.valueKey])],
    limit,
    offset: (page - 1) * limit,
  });
}

const toOption = (rule: RelationRule, row: Source): FieldOption => ({
  value: row.get(rule.valueKey),
  label: String(row.get(rule.titleField) ?? row.get(rule.valueKey)),
});

async function findRecords(...args: Parameters<typeof findRows>) {
  return (await findRows(...args)).map((row) => toOption(args[0], row));
}

/**
 * The records inside the scope as a tree, or null when there are too many. A record whose parent is outside of the
 * scope moves to the top, so that the parent is not revealed.
 */
async function findTree(rule: RelationRule, collection: Collection): Promise<FieldOption[] | null> {
  const target = collection.db.getCollection(rule.target);
  const parent = target.treeParentField?.options;
  const parentKey = String(parent?.foreignKey ?? 'parentId');
  const key = String(parent?.targetKey ?? target.model.primaryKeyAttribute);
  const rows = await findRows(rule, collection, [], MAX_TREE_OPTIONS + 1, 1, [key, parentKey]);
  if (rows.length > MAX_TREE_OPTIONS) {
    return null;
  }
  const nodes = new Map(rows.map((row) => [String(row.get(key)), toOption(rule, row)]));
  const roots: FieldOption[] = [];
  for (const row of rows) {
    const node = nodes.get(String(row.get(key))) as FieldOption;
    const above = nodes.get(String(row.get(parentKey)));
    if (above) {
      (above.children ??= []).push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

/** Answers a request for the options of a relation field. Other parameters of the request are never looked at. */
export async function optionsOf(definition: FormDefinition, collection: Collection, params: Filter) {
  const { field: name, search = '', page = '1' } = params;
  const rule = fieldAt(definition.fields, name)?.field.relation;
  if (!rule || typeof search !== 'string' || search.length > 100 || !/^[1-9]\d{0,3}$/.test(String(page))) {
    throw new PublicFormV2Error('INVALID_REQUEST', 'Invalid field, search or page');
  }
  const text = search.trim();
  if (rule.tree) {
    if (Number(page) > 1) {
      return [];
    }
    // The component searches a complete tree by itself.
    const tree = await findTree(rule, collection);
    if (tree) {
      return tree;
    }
  }
  const isText = ['string', 'text', 'uid', 'nanoid', 'uuid', 'sequence'].includes(
    collection.db.getCollection(rule.target).getField(rule.titleField).options.type,
  );
  const extra: Filter[] = [];
  if (text && isText) {
    extra.push({ [rule.titleField]: { $includes: text } });
  } else if (text) {
    if (!/^\d{1,15}$/.test(text)) {
      return [];
    }
    extra.push({ [rule.titleField]: { $eq: Number(text) } });
  }
  return findRecords(rule, collection, extra, OPTIONS_LIMIT, Number(page));
}

/** Returns the keys as stored in the database. The ones that are missing or outside the scope are left out. */
async function findKeys(rule: RelationRule, collection: Collection, keys: string[]) {
  const target = collection.db.getCollection(rule.target);
  const type = target.model.rawAttributes[rule.valueKey]?.type;
  const numeric = typeof type === 'object' && 'key' in type && /INT/.test(String(type.key));
  const usable = numeric ? keys.filter((key) => /^\d{1,19}$/.test(key)) : keys;
  const rows = usable.length
    ? await findRecords(rule, collection, [{ [rule.valueKey]: { $in: usable } }], usable.length)
    : [];
  return new Map(rows.map((row) => [String(row.value), row.value]));
}
