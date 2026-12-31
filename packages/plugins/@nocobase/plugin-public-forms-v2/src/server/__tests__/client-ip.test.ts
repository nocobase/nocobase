/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import { createClientIpResolver } from '../client-ip';

describe('public-forms-v2: visitor address', () => {
  it('ignores X-Forwarded-For from connections that are not trusted proxies', () => {
    const resolve = createClientIpResolver();
    expect(resolve('203.0.113.9', '1.1.1.1')).toBe('203.0.113.9');
    expect(resolve('::ffff:203.0.113.9', '1.1.1.1')).toBe('203.0.113.9');
  });

  it('takes the last address that is not a trusted proxy', () => {
    const resolve = createClientIpResolver('10.0.0.0/8, 2001:db8::/32');
    expect(resolve('127.0.0.1', '1.1.1.1, 203.0.113.9')).toBe('203.0.113.9');
    expect(resolve('10.1.2.3', '1.1.1.1, 203.0.113.9, 10.0.0.7')).toBe('203.0.113.9');
    expect(resolve('2001:db8::1', '2001:db9::5')).toBe('2001:db9::5');
  });

  it('returns null when visitors cannot be told apart', () => {
    const resolve = createClientIpResolver('10.0.0.0/8');
    expect(resolve('127.0.0.1', '')).toBeNull();
    expect(resolve('10.0.0.1', '10.0.0.2')).toBeNull();
    expect(resolve('127.0.0.1', '203.0.113.9, unknown')).toBeNull();
    expect(resolve(undefined, '203.0.113.9')).toBeNull();
  });

  it('skips invalid entries of the configuration', () => {
    const resolve = createClientIpResolver('proxy.local,,10.0.0.1');
    expect(resolve('10.0.0.1', '203.0.113.9')).toBe('203.0.113.9');
  });
});
