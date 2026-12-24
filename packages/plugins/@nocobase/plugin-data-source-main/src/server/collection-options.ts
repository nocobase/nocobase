/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import lodash from 'lodash';

/**
 * Collection options that can be provided through the collections HTTP API.
 * Internal-only options (tableName, from, origin, model, repository, etc.) must
 * not be accepted from a request body: MagicAttributeModel would persist them
 * into the collection's options JSON and they are later used to build SQL.
 */
const COLLECTION_OPTION_KEYS = new Set([
  'name',
  'key',
  'title',
  'description',
  'template',
  'fields',
  'inherits',
  'category',
  'autoGenId',
  'createdAt',
  'createdBy',
  'updatedAt',
  'updatedBy',
  'timestamps',
  'sortable',
  'logging',
  'view',
  'viewName',
  'writableView',
  'databaseView',
  'schema',
  'sql',
  'sources',
  'storage',
  'simplePaginate',
  'filterTargetKey',
  'tree',
  'titleField',
  'hidden',
  'sort',
  'isThrough',
  'dataCategory',
  'namespace',
]);

const APPLY_ONLY_KEYS = new Set(['replaceFields', 'verify']);
const SAFE_SCHEMA_REGEXP = /^[A-Za-z_][A-Za-z0-9_$]*$/;
const RESERVED_SCHEMAS = new Set(['information_schema', 'pg_catalog']);
const MAX_IDENTIFIER_BYTES = 63;

export class InvalidCollectionOptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidCollectionOptionError';
  }
}

function assertValidSchema(schema: unknown) {
  if (schema === undefined || schema === null || schema === '') {
    return;
  }

  if (
    typeof schema !== 'string' ||
    Buffer.byteLength(schema, 'utf8') > MAX_IDENTIFIER_BYTES ||
    !SAFE_SCHEMA_REGEXP.test(schema) ||
    schema.startsWith('pg_') ||
    RESERVED_SCHEMAS.has(schema)
  ) {
    throw new InvalidCollectionOptionError('Invalid collection option "schema"');
  }
}

function assertAllowedKeys(
  values: Record<string, unknown>,
  options: { actionName: string; nested?: boolean; allowApplyKeys?: boolean },
) {
  const { actionName, nested = false, allowApplyKeys = false } = options;

  for (const key of Object.keys(values)) {
    if (key === 'options') {
      if (nested) {
        throw new InvalidCollectionOptionError('Unsupported collection option "options"');
      }
      const nestedOptions = values[key];
      if (!lodash.isPlainObject(nestedOptions)) {
        throw new InvalidCollectionOptionError('Collection option "options" must be an object');
      }
      assertAllowedKeys(nestedOptions as Record<string, unknown>, {
        actionName,
        nested: true,
      });
      continue;
    }

    if (key === 'settings') {
      if (nested || actionName !== 'apply') {
        throw new InvalidCollectionOptionError('Unsupported collection option "settings"');
      }
      const settings = values[key];
      if (!lodash.isPlainObject(settings)) {
        throw new InvalidCollectionOptionError('Collection option "settings" must be an object');
      }
      assertAllowedKeys(settings as Record<string, unknown>, {
        actionName,
        nested: true,
        allowApplyKeys: true,
      });
      continue;
    }

    if (!COLLECTION_OPTION_KEYS.has(key) && !(allowApplyKeys && APPLY_ONLY_KEYS.has(key))) {
      throw new InvalidCollectionOptionError(`Unsupported collection option "${key}"`);
    }
  }

  assertValidSchema(values.schema);
}

export function assertValidCollectionOptions(values: unknown, options: { actionName: string }) {
  if (Array.isArray(values)) {
    for (const value of values) {
      if (lodash.isPlainObject(value)) {
        assertAllowedKeys(value, {
          actionName: options.actionName,
          allowApplyKeys: options.actionName === 'apply',
        });
      }
    }
    return;
  }

  if (lodash.isPlainObject(values)) {
    assertAllowedKeys(values, {
      actionName: options.actionName,
      allowApplyKeys: options.actionName === 'apply',
    });
  }
}
