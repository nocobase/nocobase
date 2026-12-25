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
// Collections and fields use UidField and the database package's 63-character logical name limit.
const isUid = (name: string) => /^[A-Za-z0-9_][A-Za-z0-9_-]{0,62}$/.test(name);
const physicalName = /^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_$ -]*$/u;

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
  const logicalName = text(isUid);
  // Keep unquoted option tokens separate from quoted table and column names.
  const token = (name: string) => !name.includes(' ') && isIdentifier(name);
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

  const nestedField: Rule = (value, path) => field(value, path);
  const fieldRules = {
    // fields.beforeValidate maps dots to underscores before UidField checks the logical name.
    name: text((name) => name === '' || isUid(name.replace(/\./g, '_'))),
    field: qualified,
    fieldName: identifier,
    columnName: identifier,
    collectionName: logicalName,
    alias: identifier,
    scopeKey: identifier,
    uniqueKey: identifier,
    constraintName: identifier,
    schema,
    tableName: identifier,
    source: qualified,
    target: logicalName,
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
    collate: qualifiedToken,
    reverseField: nestedField,
    children: list(nestedField),
    options: nestedField,
  };
  const field = object(fieldRules);
  const applyField = withSettings(fieldRules);
  const nestedCollection: Rule = (value, path) => collection(value, path);
  const collectionRules = {
    name: text((name) => name === '' || isUid(name)),
    tableName: identifier,
    schema,
    schemaDelimiter: delimiter,
    viewName: identifier,
    databaseView: tableName('@'),
    modelName: identifier,
    tableAlias: identifier,
    inherits: oneOrMany(identifier),
    sources: list(qualified),
    filterTargetKey: oneOrMany(qualified),
    titleField: text((name) => name === '' || name.split('.').every(isIdentifier)),
    fieldSort: list(qualified),
    sortable: booleanOr(stringOr(identifier, field)),
    sortBy,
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
  const setSqlFields = object({ fields: collectionRules.fields, sources: collectionRules.sources });
  return (resource: string, action: string, values: unknown, filterByTk?: unknown) => {
    if (resource === 'collections' && writes.has(action)) {
      if (action === 'apply') {
        if (filterByTk != null && logicalName(filterByTk, 'filterByTk')) return 'filterByTk';
        return applyCollection(values, 'values');
      }
      return collections(values, 'values');
    }
    if ((resource === 'collections.fields' || resource === 'fields') && writes.has(action)) {
      return (action === 'apply' ? applyField : fields)(values, 'values');
    }
    if (resource === 'sqlCollection' && action === 'update') return collections(values, 'values');
    if (action === 'setFields') {
      if (resource === 'collections') return setFields(values, 'values');
      if (resource === 'sqlCollection') return setSqlFields(values, 'values');
    }
  };
}
