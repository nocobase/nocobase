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
import { fireEvent, render, screen, waitFor, within } from '@nocobase/test/client';
import { createInstance } from 'i18next';
import React from 'react';
import PluginDataSourceManagerClient from '../..';
import { DataSourcePermissionManager } from '../PermissionManager';

// Leave destructive scope actions inert.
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
    const search = screen.getByPlaceholderText('Search by name or display name');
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
    expect(await within(drawer).findByRole('radio', { name: 'General' })).toBeChecked();
    fireEvent.click(await within(drawer).findByRole('radio', { name: 'Individual' }));
    const viewRow = await screen.findByRole('row', { name: /View/ });
    fireEvent.mouseDown(within(viewRow).getByRole('combobox'));
    expect(await screen.findByRole('cell', { name: label('All records') })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: label('Own records') })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '{{t("Own records")}}' })).toBeInTheDocument();
  });
});

describe('role collection permission drawer', () => {
  it('blocks editing and saving until existing permissions load, including after a failed request', async () => {
    const app = mockApp({
      providers: [CollectionManagerSchemaComponentProvider],
      plugins: [BlockSchemaComponentPlugin, PluginACLClient, PluginDataSourceManagerClient],
      apis: {
        'dataSources/external/roles:get': { data: { roleName: 'admin', strategy: { actions: [] } } },
        'availableActions:list': { data: [{ name: 'view', displayName: 'View', allowConfigureFields: true }] },
        'dataSources:list': { data: [{ key: 'external', displayName: 'External' }] },
        'dataSources:listEnabled': { data: [] },
        'roles/admin/dataSourcesCollections:list': {
          data: [
            {
              name: 'orders',
              roleName: 'admin',
              usingConfig: 'resourceAction',
              exists: true,
              fields: [{ name: 'title', uiSchema: { title: 'Title' } }],
            },
          ],
        },
        'roles/admin/dataSourceResources:get': {
          data: { usingActionsConfig: true, actions: [{ name: 'view', fields: ['title'] }] },
        },
        'roles/admin/dataSourceResources:update': { data: {} },
      },
    });
    let fail: (error: Error) => void;
    const pending = new Promise<never>((_resolve, reject) => {
      fail = reject;
    });
    let reads = 0;
    const update = vi.fn();
    app.apiClient.axios.interceptors.response.use((response) => {
      if (response.config.url === 'roles/admin/dataSourceResources:get') {
        reads++;
        if (reads === 1) {
          return pending;
        }
        if (reads === 2) {
          return { ...response, data: { data: null } };
        }
      }
      if (response.config.url === 'roles/admin/dataSourceResources:update') {
        update(JSON.parse(response.config.data));
      }
      return response;
    });
    app.addComponents({ ACLActionProvider: ({ children }) => <>{children}</> });
    app.router.add('root', {
      path: '/',
      Component: () => <DataSourcePermissionManager role={{ name: 'admin', snippets: [] }} />,
    });
    const Root = app.getRootComponent();
    render(<Root />);
    const source = await screen.findByRole('row', { name: /external/ });
    fireEvent.click(within(source).getByText('Configure'));
    fireEvent.click(await screen.findByText('Action permissions', { exact: true }));
    const row = await screen.findByRole('row', { name: /orders/ });
    expect(await within(row).findByText('Individual')).toBeInTheDocument();
    fireEvent.click(within(row).getByText('Configure'));
    const dialog = within((await screen.findByText('Configure permission')).closest<HTMLElement>('[role="dialog"]'));
    await waitFor(() => expect(reads).toBe(1));
    expect(await dialog.findByRole('status')).toBeInTheDocument();
    const submit = (await dialog.findByText('Submit')).closest('button');
    expect(submit).toBeDisabled();
    expect(dialog.queryByRole('radio')).not.toBeInTheDocument();

    fail(new Error('Connection interrupted'));
    expect(await dialog.findByText('Data loading failed')).toBeInTheDocument();
    expect(submit).toBeDisabled();
    expect(dialog.queryByRole('radio')).not.toBeInTheDocument();
    fireEvent.click(submit);
    fireEvent.click(dialog.getByText('Try again'));
    await waitFor(() => expect(reads).toBe(2));
    expect(await dialog.findByText('Data loading failed')).toBeInTheDocument();
    expect(submit).toBeDisabled();

    fireEvent.click(dialog.getByText('Try again'));
    expect(await dialog.findByRole('radio', { name: 'Individual' })).toBeChecked();
    const title = await dialog.findByRole('row', { name: /Title/ });
    expect(within(title).getByRole('checkbox')).toBeChecked();
    expect(submit).toBeEnabled();
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(submit);
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'orders',
          dataSourceKey: 'external',
          usingActionsConfig: true,
          actions: [expect.objectContaining({ name: 'view', fields: ['title'] })],
        }),
      ),
    );
  });
});
