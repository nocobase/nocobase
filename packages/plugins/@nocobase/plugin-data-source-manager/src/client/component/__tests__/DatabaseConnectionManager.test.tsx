/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CollectionManagerSchemaComponentProvider } from '@nocobase/client';
import { mockApp } from '@nocobase/client/demo-utils';
import PluginACLClient from '@nocobase/plugin-acl/client';
import { render, screen, within } from '@nocobase/test/client';
import { createInstance } from 'i18next';
import React from 'react';
import PluginDataSourceManagerClient from '../..';
import { DatabaseConnectionManagerPane } from '../DatabaseConnectionManager';

describe('data source display names', () => {
  const defaultName = '{{t("Main")}}';
  it.each([
    ['en-US', defaultName, 'Main'],
    ['zh-CN', defaultName, '主数据源'],
    ['zh-CN', '{{t("Inventory")}}', '{{t("Inventory")}}'],
  ])('renders %s main display name %s as %s', async (lng, displayName, expected) => {
    const i18n = createInstance();
    await i18n.init({ lng, resources: { 'zh-CN': { translation: { Main: '主数据源' } } } });
    const app = mockApp({
      i18n,
      providers: [CollectionManagerSchemaComponentProvider],
      plugins: [PluginACLClient, PluginDataSourceManagerClient],
      apis: {
        'dataSources:list': {
          data: [
            { key: 'main', type: 'main', displayName },
            { key: 'external', type: 'postgres', displayName: defaultName },
          ],
        },
        'dataSources:listEnabled': { data: [] },
      },
    });
    app.router.add('root', { path: '/', Component: DatabaseConnectionManagerPane });
    const Root = app.getRootComponent();
    render(<Root />);

    const main = await screen.findByRole('row', { name: /\bmain\b/ });
    const external = screen.getByRole('row', { name: /external/ });
    expect(within(main).getAllByRole('cell')[2].textContent).toBe(expected);
    expect(within(external).getAllByRole('cell')[2].textContent).toBe(defaultName);
  });
});
