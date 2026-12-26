/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { isPlainObject, keyBy, omitBy } from 'lodash';

type Options = Record<string, unknown>;
type Rule = (value: unknown, path: string, stored?: unknown) => string | undefined;
const writes = new Set(['create', 'update', 'apply', 'firstOrCreate', 'updateOrCreate']);
const physicalName = /^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_$ &%()#+-]*$/u;
const mappings = new Set([
  'tableName',
  'schema',
  'viewName',
  'databaseView',
  'remoteTableName',
  'field',
  'columnName',
  'schemaDelimiter',
  'delimiter',
]);

export function isMappingPath(path: string) {
  return mappings.has(path.slice(path.lastIndexOf('.') + 1)) || /\.index(?:es\[\d+\])?\.name$/.test(path);
}

function isOptions(value: unknown): value is Options {
  return isPlainObject(value);
}

function text(valid: (value: string) => boolean): Rule {
  return (value, path) => (typeof value === 'string' && valid(value) ? undefined : path);
}

function list(check: Rule): Rule {
  return (value, path, stored) => {
    if (!Array.isArray(value)) return path;
    // Editors can reorder fields and indexes. Match by identity, never by position.
    const byName = Array.isArray(stored) ? keyBy(stored, 'name') : undefined;
    for (const [i, item] of value.entries()) {
      const match = item?.name && byName?.[item.name];
      const previous = match && (!item.key || match.key === item.key) ? match : undefined;
      const error = check(item, `${path}[${i}]`, previous);
      if (error) return error;
    }
  };
}

function oneOrMany(check: Rule): Rule {
  const many = list(check);
  return (value, path, stored) => (Array.isArray(value) ? many : check)(value, path, stored);
}

function object(rules: Record<string, Rule>): Rule {
  return (value, path, stored) => {
    if (!isOptions(value) || path.split('.').length > 24) return path;
    for (const [key, item] of Object.entries(value)) {
      if (item == null) continue;
      const wrapper = /^(options|settings)\.(.+)$/.exec(key);
      const name = wrapper ? wrapper[1] : key;
      if (!Object.prototype.hasOwnProperty.call(rules, name)) continue;
      let input: unknown = wrapper ? { [wrapper[2]]: item } : item;
      // Modeling actions give explicit options precedence over the same keys in settings.
      if (name === 'settings' && isOptions(input)) {
        input = omitBy(input, (_, k) => Object.prototype.hasOwnProperty.call(value, k));
      }
      const previous = isOptions(stored) ? stored[name] : undefined;
      const optionPath = path + '.' + name;
      if (typeof input === 'string' && input === previous && isMappingPath(optionPath)) continue;
      const current = name === 'options' || name === 'settings' ? stored : previous;
      const error = rules[name](input, optionPath, current);
      if (error) return error;
    }
  };
}

function stringOr(check: Rule, other: Rule): Rule {
  return (value, path, stored) => (typeof value === 'string' ? check : other)(value, path, stored);
}

function booleanOr(check: Rule): Rule {
  return (value, path, stored) => (typeof value === 'boolean' ? undefined : check(value, path, stored));
}

// Only apply actions merge settings into the definition. Other actions store it as custom metadata.
function withSettings(rules: Record<string, Rule>): Rule {
  return object({ ...rules, settings: object(rules) });
}

// Inspect known metadata without flattening the request or traversing arbitrary plugin options.
export function createCollectionOptionValidator(dialect: string) {
  const isIdentifier = (value: string) => {
    if (!physicalName.test(value) || value.endsWith(' ') || value.includes('--')) return false;
    if (dialect === 'postgres') return Buffer.byteLength(value, 'utf8') <= 63;
    if (dialect === 'mysql' || dialect === 'mariadb') return Array.from(value).length <= 64;
    return true;
  };
  const isSchema = (name: string) =>
    isIdentifier(name) && !(dialect === 'postgres' && /^(pg_|information_schema$)/i.test(name));
  const identifier = text(isIdentifier);
  // Keep unquoted option tokens separate from quoted table and column names.
  const token = (name: string) => !/[ &%()#+]/.test(name) && isIdentifier(name);
  const qualifiedToken = text((name) => name.split('.').every(token));
  const schema = text((name) => name === '' || isSchema(name));
  const qualified = text((name) => name.split('.').every(isIdentifier));
  const tableName = (separator: string) =>
    text((name) => {
      const parts = name.split(separator);
      return parts.length === 1
        ? isIdentifier(name)
        : parts.length === 2 && isSchema(parts[0]) && isIdentifier(parts[1]);
    });
  const delimiter = text((value) => /^[._-]*$/.test(value) && !value.includes('--'));
  const table = object({ schema, tableName: identifier, name: identifier, delimiter, schemaDelimiter: delimiter });
  const tableRef = stringOr(tableName('.'), table);
  const references = object({ model: tableRef, table: tableRef, key: identifier });
  const column = stringOr(
    identifier,
    object({ name: identifier, field: identifier, fieldName: identifier, references }),
  );
  const onChange = text((value) => /^(CASCADE|RESTRICT|NO ACTION|SET NULL|SET DEFAULT)$/i.test(value));
  const indexColumn = object({
    name: identifier,
    attribute: identifier,
    field: identifier,
    order: text((value) => /^(ASC|DESC)$/i.test(value)),
    collate: qualifiedToken,
    operator: qualifiedToken,
  });
  const index = object({
    name: identifier,
    fields: list(stringOr(identifier, indexColumn)),
    using: text(token),
    type: text(token),
    operator: qualifiedToken,
  });

  const nestedField: Rule = (...args) => field(...args);
  // Logical names go through UidField. Sources, display settings and sort paths are application metadata.
  const fieldRules = {
    field: qualified,
    fieldName: identifier,
    columnName: identifier,
    uniqueKey: identifier,
    constraintName: identifier,
    schema,
    tableName: identifier,
    through: stringOr(identifier, object({ model: tableRef, name: identifier, tableName: identifier, schema })),
    sourceKey: identifier,
    targetKey: identifier,
    otherKey: column,
    foreignKey: column,
    references,
    index: booleanOr(index),
    unique: booleanOr(column),
    onDelete: onChange,
    onUpdate: onChange,
    collate: qualifiedToken,
    reverseField: nestedField,
    children: list(nestedField),
    options: nestedField,
  };
  const field = object(fieldRules);
  const applyField = withSettings(fieldRules);
  const nestedCollection: Rule = (...args) => collection(...args);
  const collectionRules = {
    tableName: identifier,
    schema,
    schemaDelimiter: delimiter,
    viewName: identifier,
    databaseView: tableName('@'),
    sortable: booleanOr(stringOr(identifier, object({ name: identifier, field: qualified }))),
    remoteServerName: identifier,
    remoteTableName: tableName('.'),
    remoteTableInfo: table,
    createdAt: booleanOr(identifier),
    updatedAt: booleanOr(identifier),
    deletedAt: booleanOr(identifier),
    charset: text(token),
    collate: qualifiedToken,
    engine: text(token),
    indexes: list(index),
    fields: list(field),
    options: nestedCollection,
  };
  const collection = object(collectionRules);
  const applyCollection = withSettings({ ...collectionRules, fields: list(applyField) });
  const collections = oneOrMany(collection);
  const fields = oneOrMany(field);
  const setFields = object({ fields: collectionRules.fields });
  return (resource: string, action: string, values: unknown, stored?: Options) => {
    if (resource === 'collections' && writes.has(action)) {
      return (action === 'apply' ? applyCollection : collections)(values, 'values', stored);
    }
    if ((resource === 'collections.fields' || resource === 'fields') && writes.has(action)) {
      return (action === 'apply' ? applyField : fields)(values, 'values', stored);
    }
    if (resource === 'sqlCollection' && action === 'update') return collections(values, 'values', stored);
    if (action === 'setFields' && (resource === 'collections' || resource === 'sqlCollection')) {
      return setFields(values, 'values', stored);
    }
  };
}
