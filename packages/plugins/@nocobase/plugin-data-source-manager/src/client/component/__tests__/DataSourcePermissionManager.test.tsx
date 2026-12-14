/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { BlockSchemaComponentPlugin, CollectionManagerSchemaComponentProvider } from '@nocobase/client';
import { mockApp } from '@nocobase/client/demo-utils';
import PluginACLClient from '@nocobase/plugin-acl/client';
import { fireEvent, render, screen, within } from '@nocobase/test/client';
import { createInstance } from 'i18next';
import React from 'react';
import PluginDataSourceManagerClient from '../..';
import { DataSourcePermissionManager } from '../PermissionManager';

// These tests only open the scope selector. Leave destructive actions inert.
vi.mock('@nocobase/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/client')>()),
  useDestroyActionProps: () => ({}),
}));

describe('role data source permission display names', () => {
  it.each(['en-US', 'zh-CN'])('renders the data source, collection and scope names in %s', async (lng) => {
    const i18n = createInstance();
    const zh = {
      Main: '主数据源',
      Users: '用户',
      Roles: '角色',
      Departments: '部门',
      'All records': '所有数据',
      'Own records': '自己的数据',
    };
    await i18n.init({ lng, resources: { 'zh-CN': { translation: zh, billing: { Invoices: '发票' } } } });
    const label = (key: keyof typeof zh) => (lng === 'zh-CN' ? zh[key] : key);
    const defaultName = '{{t("Main")}}';
    const unsupportedTitles = [
      '{{t("Orders", { defaultValue: "订单" })}}',
      '{{t("Invoices", { ns: "billing", count: 2 })}}',
      '{{t("Payments", { ns: 123 })}}',
      '{{t("Receipts", { ns: "billing" }, "extra")}}',
    ];
    const collections = ['Users', 'Roles', 'Departments'].map((key) => ({
      name: key.toLowerCase(),
      title: `{{t("${key}")}}`,
      from: 'db2cm',
      usingConfig: 'strategy',
      roleName: 'admin',
      fields: [],
    }));
    const app = mockApp({
      i18n,
      providers: [CollectionManagerSchemaComponentProvider],
      plugins: [BlockSchemaComponentPlugin, PluginACLClient, PluginDataSourceManagerClient],
      apis: {
        'dataSources/main/roles:get': { data: { roleName: 'admin', strategy: { actions: [] } } },
        'availableActions:list': { data: [{ name: 'view', displayName: 'View' }] },
        'dataSources:list': {
          data: [
            { key: 'main', displayName: defaultName },
            { key: 'external', displayName: defaultName },
          ],
        },
        'dataSources:listEnabled': { data: [] },
        'roles/admin/dataSourcesCollections:list': {
          data: [
            ...collections,
            { name: 'invoices', title: "{{t('Invoices', { ns: 'billing' })}}", from: 'db2cm', fields: [] },
            ...unsupportedTitles.map((title, i) => ({ name: `preset_${i}`, title, from: 'db2cm', fields: [] })),
            { name: 'custom', title: '{{t("Users")}}', fields: [] },
          ],
        },
        'dataSources/main/rolesResourcesScopes:list': {
          data: [
            { id: 1, key: 'all', name: '{{t("All records")}}' },
            { id: 2, key: 'own', name: '{{t("Own records")}}' },
            { id: 3, key: 'custom', name: '{{t("Own records")}}' },
          ],
        },
      },
    });
    app.addComponents({ ACLActionProvider: ({ children }) => <>{children}</> });
    app.router.add('root', {
      path: '/',
      Component: () => <DataSourcePermissionManager role={{ name: 'admin', snippets: [] }} />,
    });
    const Root = app.getRootComponent();
    render(<Root />);
    const mainRow = await screen.findByRole('row', { name: /\bmain\b/ });
    expect(within(mainRow).getByText(label('Main'), { exact: true })).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /external/ })).getByText(defaultName)).toBeInTheDocument();
    fireEvent.click(within(mainRow).getByText('Configure'));
    fireEvent.click(await screen.findByText('Action permissions', { exact: true }));
    for (const key of ['Users', 'Roles', 'Departments'] as const) {
      const row = await screen.findByRole('row', { name: new RegExp(`\\b${key.toLowerCase()}\\b`) });
      expect(within(row).getByText(label(key))).toBeInTheDocument();
    }
    expect(
      within(screen.getByRole('row', { name: /invoices/ })).getByText(lng === 'zh-CN' ? '发票' : 'Invoices'),
    ).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /custom/ })).getByText('{{t("Users")}}')).toBeInTheDocument();
    for (const title of unsupportedTitles) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    const search = screen.getByPlaceholderText('Search by collection name or display name');
    fireEvent.change(search, { target: { value: lng === 'zh-CN' ? '发票' : 'Invoices' } });
    expect(await screen.findByRole('row', { name: /invoices/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /users/ })).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '  UsErS ' } });
    expect(screen.queryByRole('row', { name: /invoices/ })).not.toBeInTheDocument();
    const usersRow = screen.getByRole('row', { name: /\busers\b/ });
    fireEvent.click(within(usersRow).getByText('Configure'));
    const drawer = (await screen.findByText('Configure permission', { exact: true })).closest<HTMLElement>(
      '[role="dialog"]',
    );
    fireEvent.click(await within(drawer).findByRole('radio', { name: 'Individual' }));
    const viewRow = await screen.findByRole('row', { name: /View/ });
    fireEvent.mouseDown(within(viewRow).getByRole('combobox'));
    expect(await screen.findByRole('cell', { name: label('All records') })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: label('Own records') })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '{{t("Own records")}}' })).toBeInTheDocument();
  });
});
