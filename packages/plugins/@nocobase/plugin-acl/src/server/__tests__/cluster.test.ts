/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockCluster, MockCluster, sleep } from '@nocobase/test';

describe('cluster', () => {
  let cluster: MockCluster;
  beforeEach(async () => {
    cluster = await createMockCluster({
      plugins: ['acl', 'field-sort', 'error-handler', 'data-source-main', 'data-source-manager', 'ui-schema-storage'],
      acl: false,
      syncMessageManager: { debounce: 1500 },
    });
  });

  afterEach(async () => {
    await cluster.destroy();
  });

  it('discards old permissions on the other node even when a role UID is immediately reused', async () => {
    const [app1, app2] = cluster.nodes;
    const roles = app1.db.getRepository('roles');
    await roles.create({
      values: { name: 'sales', resources: [{ name: 'orders', usingActionsConfig: true, actions: [{ name: 'view' }] }] },
    });
    await sleep(2500);
    expect(app2.acl.getRole('sales').getResource('orders')).toBeDefined();
    await roles.destroy({ filterByTk: 'sales' });
    await roles.create({
      values: {
        name: 'sales',
        snippets: ['newRole'],
        resources: [{ name: 'invoices', usingActionsConfig: true, actions: [{ name: 'view' }] }],
      },
    });
    await sleep(2500);
    expect(app2.acl.getRole('sales').snippets.has('newRole')).toBe(true);
    expect(app2.acl.getRole('sales').getResource('orders')).toBeUndefined();
    expect(app2.acl.getRole('sales').getResource('invoices')).toBeDefined();
    await roles.destroy({ filterByTk: 'sales' });
    await sleep(2500);
    expect(app2.acl.getRole('sales')).toBeUndefined();
  });

  it('should sync roles when snippet update', async () => {
    const [app1, app2] = cluster.nodes;

    await app1.db.getRepository('roles').create({
      values: {
        name: 'role1',
        snippets: ['test1'],
      },
    });

    const role1 = app1.acl.getRole('role1');
    expect(role1.snippets.has('test1')).toBeTruthy();

    // update snippet
    await app1.db.getRepository('roles').update({
      filter: {
        name: 'role1',
      },
      values: {
        snippets: ['test2'],
      },
    });
    await sleep(2000);
    expect(role1.snippets.has('test2')).toBeTruthy();

    const role1InApp2 = app2.acl.getRole('role1');
    expect(role1InApp2.snippets.has('test2')).toBeTruthy();
  });
});
