/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import { parseResourceListResponse } from '../templateCompatibility';

describe('parseResourceListResponse', () => {
  it.each([50, 200])('keeps the full template count for a page of %i rows', (pageSize) => {
    const rows = Array.from({ length: pageSize }, (_, uid) => ({ uid }));
    const body = { data: rows, meta: { count: 251, page: 1, pageSize } };

    expect(parseResourceListResponse({ data: body })).toEqual({ rows, count: 251 });
    expect(parseResourceListResponse(body)).toEqual({ rows, count: 251 });
  });

  it('preserves a zero count for an empty filtered list', () => {
    expect(parseResourceListResponse({ data: [], meta: { count: 0 } })).toEqual({ rows: [], count: 0 });
  });

  it('still accepts rows with a count and lists without a count', () => {
    const rows = [{ uid: 1 }];
    expect(parseResourceListResponse({ data: { rows, count: '2' } })).toEqual({ rows, count: 2 });
    expect(parseResourceListResponse({ data: rows })).toEqual({ rows, count: undefined });
    expect(parseResourceListResponse(rows)).toEqual({ rows, count: undefined });
  });
});
