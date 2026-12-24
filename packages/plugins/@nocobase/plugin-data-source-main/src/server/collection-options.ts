/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { isPlainObject } from 'lodash';

type Rule = (value: unknown, path: string) => string | undefined;
const writes = new Set(['create', 'update', 'apply', 'firstOrCreate', 'updateOrCreate']);
const identifierPattern = /^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_$]*(?:-[\p{L}\p{N}_][\p{L}\p{M}\p{N}_$]*)*$/u;
const componentPattern = /^@?[\p{L}\p{N}_$-]+(?:[./:][\p{L}\p{N}_$-]+)*$/u;

function text(valid: (value: string) => boolean): Rule {
  return (value, path) => (typeof value === 'string' && valid(value) ? undefined : path);
}

function list(check: Rule): Rule {
  return (value, path) => {
    if (!Array.isArray(value)) return path;
    for (const [i, item] of value.entries()) {
      const error = check(item, `${path}[${i}]`);
      if (error) return error;
    }
  };
}

function oneOrMany(check: Rule): Rule {
  const many = list(check);
  return (value, path) => (Array.isArray(value) ? many : check)(value, path);
}

function object(rules: Record<string, Rule>): Rule {
  return (value, path) => {
    // Limit recursion through nested field definitions and legacy option wrappers.
    if (!isPlainObject(value) || path.split('.').length > 24) return path;
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item == null) continue;
      const wrapper = /^(options|settings)\.(.+)$/.exec(key);
      const name = wrapper ? wrapper[1] : key;
      // Only inspect known metadata paths. Leave plugin options, UI schemas, defaults and SQL untouched.
      if (!Object.prototype.hasOwnProperty.call(rules, name)) continue;
      const error = rules[name](wrapper ? { [wrapper[2]]: item } : item, path + '.' + name);
      if (error) return error;
    }
  };
}

function stringOr(check: Rule, other: Rule): Rule {
  return (value, path) => (typeof value === 'string' ? check : other)(value, path);
}

function booleanOr(check: Rule): Rule {
  return (value, path) => (typeof value === 'boolean' ? undefined : check(value, path));
}

// Validate values without filtering or flattening the request passed to the collection and field plugins.
export function createCollectionOptionValidator(dialect: string) {
  const isIdentifier = (value: string) => {
    if (!identifierPattern.test(value)) return false;
    if (dialect === 'postgres') return Buffer.byteLength(value, 'utf8') <= 63;
    if (dialect === 'mysql' || dialect === 'mariadb') return Array.from(value).length <= 64;
    return true;
  };
  const isSchema = (name: string) =>
    isIdentifier(name) && !(dialect === 'postgres' && /^(pg_|information_schema$)/i.test(name));
  const identifier = text(isIdentifier);
  const schema = text((name) => name === '' || isSchema(name));
  const component = text((name) => componentPattern.test(name));
  const qualified = text((name) => name.split('.').every(isIdentifier));
  const tableName = (separator: string) =>
    text((name) => {
      const parts = name.split(separator);
      return parts.length === 1
        ? isIdentifier(name)
        : parts.length === 2 && isSchema(parts[0]) && isIdentifier(parts[1]);
    });
  const delimiter = text((value) => value === '.');
  const table = object({ schema, tableName: identifier, name: identifier, delimiter, schemaDelimiter: delimiter });
  const tableRef = stringOr(tableName('.'), table);
  const references = object({ model: tableRef, table: tableRef, key: identifier });
  const column = stringOr(
    identifier,
    object({ name: identifier, field: identifier, fieldName: identifier, references }),
  );
  const sortBy = oneOrMany(text((name) => name.replace(/^[+-]/, '').split('.').every(isIdentifier)));
  const onChange = text((value) => /^(CASCADE|RESTRICT|NO ACTION|SET NULL|SET DEFAULT)$/i.test(value));
  const indexColumn = object({
    name: identifier,
    attribute: identifier,
    field: identifier,
    order: text((value) => /^(ASC|DESC)$/i.test(value)),
    collate: qualified,
    operator: qualified,
  });
  const index = object({
    name: identifier,
    fields: list(stringOr(identifier, indexColumn)),
    using: identifier,
    type: identifier,
    operator: qualified,
  });

  const nestedField: Rule = (value, path) => field(value, path);
  const field = object({
    name: qualified,
    field: qualified,
    fieldName: identifier,
    columnName: identifier,
    collectionName: identifier,
    type: component,
    interface: component,
    alias: identifier,
    scopeKey: identifier,
    uniqueKey: identifier,
    constraintName: identifier,
    schema,
    tableName: identifier,
    source: qualified,
    target: identifier,
    through: stringOr(identifier, object({ model: tableRef, name: identifier, tableName: identifier, schema })),
    as: stringOr(identifier, object({ singular: identifier, plural: identifier })),
    sourceKey: identifier,
    targetKey: identifier,
    otherKey: column,
    foreignKey: column,
    targetTitleField: qualified,
    references,
    sortBy,
    index: booleanOr(index),
    unique: booleanOr(column),
    onDelete: onChange,
    onUpdate: onChange,
    collate: qualified,
    reverseField: nestedField,
    children: list(nestedField),
    options: nestedField,
    settings: nestedField,
  });
  const nestedCollection: Rule = (value, path) => collection(value, path);
  const collection = object({
    name: identifier,
    tableName: identifier,
    schema,
    schemaDelimiter: delimiter,
    viewName: identifier,
    databaseView: tableName('@'),
    model: component,
    repository: component,
    template: component,
    origin: component,
    from: component,
    modelName: identifier,
    tableAlias: identifier,
    inherits: oneOrMany(identifier),
    sources: list(qualified),
    filterTargetKey: oneOrMany(qualified),
    titleField: qualified,
    fieldSort: list(qualified),
    sortable: booleanOr(stringOr(identifier, field)),
    sortBy,
    remoteServerName: identifier,
    remoteTableName: tableName('.'),
    remoteTableInfo: table,
    createdAt: booleanOr(identifier),
    updatedAt: booleanOr(identifier),
    deletedAt: booleanOr(identifier),
    charset: identifier,
    collate: qualified,
    engine: identifier,
    indexes: list(index),
    fields: list(field),
    options: nestedCollection,
    settings: nestedCollection,
  });
  const collections = oneOrMany(collection);
  const fields = oneOrMany(field);
  return (resource: string, action: string, values: unknown, filterByTk?: unknown) => {
    if (resource === 'collections' && (writes.has(action) || action === 'setFields')) {
      if (action === 'apply' && filterByTk != null && identifier(filterByTk, 'filterByTk')) return 'filterByTk';
      return collections(values, 'values');
    }
    if ((resource === 'collections.fields' || resource === 'fields') && writes.has(action)) {
      return fields(values, 'values');
    }
    if (resource === 'sqlCollection' && (action === 'update' || action === 'setFields')) {
      return collections(values, 'values');
    }
  };
}
