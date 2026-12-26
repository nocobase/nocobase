/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { isCompoundFilterField, isValidFilter } from '..';

describe('isValidFilter', () => {
  it('should return false', () => {
    expect(isValidFilter(undefined)).toBe(false);
    expect(isValidFilter({})).toBe(false);
    expect(isValidFilter({ $and: [] })).toBe(false);
    expect(isValidFilter({ $or: [] })).toBe(false);
    expect(isValidFilter({ $and: [{}] })).toBe(false);
    expect(isValidFilter({ $or: [{}] })).toBe(false);
    expect(isValidFilter({ $and: [{ $or: [] }] })).toBe(false);
    expect(isValidFilter({ $or: [{ $and: [] }] })).toBe(false);
    expect(isValidFilter({ $and: [{}], $or: [{ $and: [], $or: [] }] })).toBe(false);
  });

  it('should return true', () => {
    expect(isValidFilter({ $and: [{ name: { $eq: 'test' } }] })).toBe(true);
    expect(isValidFilter({ $or: [{ name: { $eq: 'test' } }] })).toBe(true);
    expect(isValidFilter({ $and: [{ $or: [{ name: { $eq: 'test' } }] }] })).toBe(true);
    expect(isValidFilter({ $or: [{ $and: [{ name: { $eq: 'test' } }] }] })).toBe(true);
    expect(isValidFilter({ $and: [], $or: [{ name: 'test' }] })).toBe(true);
  });
});

describe('isCompoundFilterField', () => {
  it('accepts ordinary columns including generated model attributes', () => {
    for (const type of [
      'string',
      'integer',
      'bigInt',
      'decimal',
      'boolean',
      'dateOnly',
      'uuid',
      'snowflakeId',
      'BIGINT',
    ]) {
      expect(isCompoundFilterField({ name: 'key', type })).toBe(true);
    }
  });

  it('excludes associations, large or structured fields and nested paths', () => {
    for (const type of [
      'hasOne',
      'hasMany',
      'belongsTo',
      'belongsToMany',
      'belongsToArray',
      'text',
      'blob',
      'json',
      'jsonb',
      'array',
      'set',
      'virtual',
    ]) {
      expect(isCompoundFilterField({ name: 'key', type })).toBe(false);
    }
    for (const name of ['', 'item.name', 'item[0]']) {
      expect(isCompoundFilterField({ name, type: 'string' })).toBe(false);
    }
  });

  it('excludes long-content interfaces even on a string column', () => {
    for (const fieldInterface of ['textarea', 'richText', 'markdown', 'vditor', 'code', 'attachmentURL']) {
      expect(isCompoundFilterField({ name: 'content', type: 'string', interface: fieldInterface })).toBe(false);
    }
  });
});
