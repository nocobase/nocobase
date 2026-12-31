/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import type { AdminForm, AdminTargets } from '../../common/types';
import { collectionTitle, targetOptions } from '../components/describe';

const t = (key: string) => (key === 'Main' ? 'Main source' : key);
const targets: AdminTargets = {
  visitorIp: null,
  targets: [
    { key: 'main', title: 'main', collections: [{ name: 'tickets', title: 'Tickets' }] },
    { key: 'erp', title: 'ERP', collections: [{ name: 'tickets', title: 'Orders' }] },
    { key: 'empty', title: 'Empty', collections: [] },
  ],
};
const form = (dataSource: string, collection: string) => ({ dataSource, collection }) as AdminForm;

describe('collections of a form', () => {
  it('are offered by data source', () => {
    expect(targetOptions(targets, t)).toEqual([
      { value: 'main', label: 'Main source', children: [{ value: 'tickets', label: 'Tickets' }] },
      { value: 'erp', label: 'ERP', children: [{ value: 'tickets', label: 'Orders' }] },
    ]);
  });

  it('are shown with their data source', () => {
    expect(collectionTitle(form('main', 'tickets'), targets, t)).toBe('Main source / Tickets');
    expect(collectionTitle(form('erp', 'tickets'), targets, t)).toBe('ERP / Orders');
    expect(collectionTitle(form('gone', 'old'), targets, t)).toBe('gone / old');
  });
});
