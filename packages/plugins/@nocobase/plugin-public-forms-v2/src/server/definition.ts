/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Collection } from '@nocobase/database';
import {
  DEFAULT_FILE_TYPES,
  DEFAULT_ROWS,
  FILE_TYPES,
  MAX_FILE_COUNT,
  MAX_FILE_SIZE_MB,
  MAX_RELATION_VALUES,
  MAX_ROWS,
} from '../common/constants';
import type {
  AdminField,
  FieldRules,
  FormDefinition,
  FormField,
  IssueCode,
  NestedRule,
  ScalarValue,
  ScopeCondition,
  ScopeGroup,
} from '../common/types';
import { PublicFormV2Error } from './errors';
import { associationOf, describeFields, valueKeyOf } from './field-policy';
import { isUsable } from './rules';
import { accepts, isEmpty } from './submission';

export type Input = Record<string, unknown>;

export const isObject = (value: unknown): value is Input =>
  !!value && typeof value === 'object' && !Array.isArray(value);
export const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const isScalar = (value: unknown): value is ScalarValue => ['string', 'number', 'boolean'].includes(typeof value);

const VALUE_OPERATORS = ['$eq', '$ne', '$includes', '$notIncludes', '$gt', '$gte', '$lt', '$lte'];
const LIST_OPERATORS = ['$in', '$notIn'];
const PLAIN_OPERATORS = ['$empty', '$notEmpty', '$isTruly', '$isFalsy'];
const MAX_SCOPE_DEPTH = 5;

/** A setting of a field that cannot be published as it is. */
export class DefinitionError extends PublicFormV2Error {
  constructor(
    readonly issue: IssueCode,
    readonly field: string,
    readonly detail?: string,
  ) {
    super('INVALID_DEFINITION', `Field "${field}" cannot be published: ${issue}`, { [field]: 'INVALID' });
  }
}

function clamp(value: unknown, min: number, max: number, fallback: number) {
  const number = Math.floor(Number(value));
  return Number.isFinite(number) && value !== null && value !== '' ? Math.min(max, Math.max(min, number)) : fallback;
}

/** Every condition must be understood. Dropping one that is not would silently publish more records. */
function normalizeScope(input: unknown, field: AdminField, depth = 0): ScopeGroup {
  if (!isObject(input) || (input.logic !== '$and' && input.logic !== '$or') || depth > MAX_SCOPE_DEPTH) {
    throw new DefinitionError('SCOPE', field.name);
  }
  const items = list(input.items).map((item): ScopeCondition | ScopeGroup => {
    if (isObject(item) && 'items' in item) {
      return normalizeScope(item, field, depth + 1);
    }
    const { path, operator, value } = isObject(item) ? item : ({} as Input);
    const target = field.relation?.scopeFields.find((option) => option.name === path);
    if (target && typeof operator === 'string') {
      if (PLAIN_OPERATORS.includes(operator)) {
        return { path: target.name, operator };
      }
      if (VALUE_OPERATORS.includes(operator) && isScalar(value) && value !== '') {
        return { path: target.name, operator, value };
      }
      if (LIST_OPERATORS.includes(operator) && Array.isArray(value) && value.length && value.every(isScalar)) {
        return { path: target.name, operator, value };
      }
    }
    throw new DefinitionError('SCOPE', field.name, typeof path === 'string' ? path : undefined);
  });
  // A group without conditions restricts nothing. The editor leaves such groups behind.
  return { logic: input.logic, items: items.filter((item) => !('items' in item) || item.items.length > 0) };
}

function normalizeRules(input: unknown, name: string): FieldRules | null {
  if (!isObject(input) || !list(input.rules).length) {
    return null;
  }
  const rules = { type: String(input.type), rules: input.rules as FieldRules['rules'] };
  if (!isUsable(rules)) {
    throw new DefinitionError('RULES', name);
  }
  return rules;
}

/** Related records that visitors create. Everything about their fields is checked like for the fields of the form. */
function normalizeNested(input: Input, source: AdminField, collection: Collection): NestedRule {
  if (!source.nested) {
    throw new DefinitionError('COMPONENT', source.name);
  }
  const { target, multiple, fields: available } = source.nested;
  const fields = list(input.fields)
    .filter(isObject)
    .map((item) => {
      try {
        const field = available.find(({ name }) => name === item.name);
        return normalizeField(item, field, collection.db.getCollection(target));
      } catch (error) {
        if (error instanceof DefinitionError) {
          throw new DefinitionError(error.issue, `${source.name}.${error.field}`, error.detail);
        }
        throw error;
      }
    });
  if (!fields.length) {
    throw new DefinitionError('NO_SUB_FIELDS', source.name);
  }
  return { target, multiple, maxRows: multiple ? clamp(input.maxRows, 1, MAX_ROWS, DEFAULT_ROWS) : 1, fields };
}

/** What is stored for a read-only field. The server only knows a value that depends on nothing else. */
function fixedValue(value: unknown, field: FormField, collection: Collection) {
  const isBlank = isEmpty(value);
  if (
    ['relation', 'nested', 'file'].includes(field.kind) ||
    (isBlank ? field.required : field.conditional || !accepts(field, value, collection))
  ) {
    throw new DefinitionError('READ_ONLY', field.name);
  }
  return isBlank ? {} : { value };
}

/** Rebuilds a field from its settings. The kind, the target and the keys always come from the collection. */
export function normalizeField(input: Input, source: AdminField | undefined, collection: Collection): FormField {
  const name = String(input.name);
  if (!source?.kind) {
    throw new DefinitionError('FIELD_UNAVAILABLE', name);
  }
  const rules = normalizeRules(input.rules, name);
  const field: FormField = {
    name: source.name,
    kind: source.kind,
    label: (typeof input.label === 'string' && input.label.trim()) || source.title,
    required: source.required || input.required === true || !!rules?.rules.some((rule) => rule.name === 'required'),
    conditional: input.conditional === true,
    rules,
  };

  if (source.options) {
    const chosen = list(input.options).map((item) => (isObject(item) ? item.value : item));
    field.options = chosen.length ? source.options.filter((item) => chosen.includes(item.value)) : source.options;
    if (!field.options.length || chosen.some((value) => !source.options?.some((item) => item.value === value))) {
      throw new DefinitionError('RULES', name);
    }
  }

  if (input.readOnly === true) {
    return { ...field, readOnly: true, ...fixedValue(input.value, field, collection) };
  }

  if (isObject(input.nested) || source.kind === 'nested') {
    const nested = normalizeNested(isObject(input.nested) ? input.nested : {}, source, collection);
    return { ...field, kind: 'nested', nested };
  }

  if (source.relation) {
    const relation = isObject(input.relation) ? input.relation : {};
    const allowed = (value: unknown) => source.relation?.titleFields.some((item) => item.name === value);
    if (!allowed(relation.titleField)) {
      throw new DefinitionError('TITLE_FIELD', name, String(relation.titleField));
    }
    const { scopeFields, titleFields, target, multiple, isExclusive, isTree } = source.relation;
    if (relation.tree === true && !isTree) {
      throw new DefinitionError('COMPONENT', name);
    }
    const association = associationOf(collection, source.name);
    if (!association || (isExclusive && !association.foreignKey)) {
      throw new DefinitionError('FIELD_UNAVAILABLE', name);
    }
    const sort = list(relation.sort).map(String);
    if (!sort.every((item) => [...scopeFields, ...titleFields].some(({ name }) => name === item.replace(/^-/, '')))) {
      throw new DefinitionError('SCOPE', name, sort.join(', '));
    }
    const scope = relation.scope ? normalizeScope(relation.scope, source) : null;
    field.relation = {
      target,
      valueKey: valueKeyOf(association, collection.db.getCollection(target)),
      titleField: String(relation.titleField),
      multiple,
      limit: multiple ? clamp(relation.limit, 1, MAX_RELATION_VALUES, MAX_RELATION_VALUES) : 1,
      scope: scope?.items.length ? scope : null,
      sort,
      ...(isExclusive ? { foreignKey: association.foreignKey } : {}),
      ...(relation.tree === true ? { tree: true } : {}),
    };
  }

  if (source.file) {
    const file = isObject(input.file) ? input.file : {};
    const types = list(file.types).filter((type): type is string => FILE_TYPES.includes(String(type)));
    const options = collection.getField(source.name).options;
    field.file = {
      target: options.target,
      storage: options.storage || undefined,
      multiple: source.file.multiple,
      maxCount: source.file.multiple ? clamp(file.maxCount, 1, MAX_FILE_COUNT, 5) : 1,
      maxSizeMB: clamp(file.maxSizeMB, 1, MAX_FILE_SIZE_MB, 10),
      types: types.length ? types : DEFAULT_FILE_TYPES,
    };
  }
  return field;
}

/** Applies the current collection to a stored definition. Throws when a field cannot be published any more. */
export function refreshFields(definition: FormDefinition, collection: Collection, dataSource: string) {
  const available = new Map(describeFields(collection, dataSource).map((field) => [field.name, field]));
  return definition.fields.map((field) => normalizeField({ ...field }, available.get(field.name), collection));
}
