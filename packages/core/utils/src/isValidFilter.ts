/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export function isValidFilter(condition: any) {
  if (!condition) {
    return false;
  }

  const groups = [condition.$and, condition.$or].filter(Boolean);

  if (groups.length == 0) {
    return Object.keys(condition).length > 0;
  }

  return groups.some((item) => {
    if (Array.isArray(item)) {
      return item.some(isValidFilter);
    }

    if (item.$and || item.$or) {
      return isValidFilter(item);
    }

    const [name] = Object.keys(item);
    if (!name || !item[name]) {
      return false;
    }
    const [op] = Object.keys(item[name]);

    if (!op || typeof item[name][op] === 'undefined') {
      return false;
    }

    return true;
  });
}

// Both NocoBase field types and Sequelize's generated column types are compared in lower case.
const compoundFilterTypes = new Set([
  'string',
  'char',
  'enum',
  'uid',
  'uuid',
  'nanoid',
  'snowflakeid',
  'integer',
  'bigint',
  'float',
  'double',
  'real',
  'decimal',
  'boolean',
  'bit',
  'radio',
  'date',
  'dateonly',
  'datetime',
  'datetimetz',
  'datetimenotz',
  'time',
  'unixtimestamp',
]);

// Long-content interfaces can also be backed by a string column.
const excludedCompoundInterfaces = new Set([
  'textarea',
  'richText',
  'markdown',
  'vditor',
  'code',
  'attachmentURL',
  'json',
  'password',
]);

/** Fields that can identify an existing record in firstOrCreate and updateOrCreate. */
export function isCompoundFilterField(field: { name: string; type: string; interface?: string; target?: string }) {
  const type = typeof field.type === 'string' ? field.type.toLowerCase() : '';
  return (
    !!field.name &&
    !/[.[\]]/.test(field.name) &&
    !field.target &&
    // The built-in URL interface stores a single URL in a text column by default.
    (compoundFilterTypes.has(type) || (type === 'text' && field.interface === 'url')) &&
    (!field.interface || !excludedCompoundInterfaces.has(field.interface))
  );
}
