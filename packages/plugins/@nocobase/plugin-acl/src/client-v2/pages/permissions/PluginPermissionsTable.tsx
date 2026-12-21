/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Table, type PluginSettingsPageType } from '@nocobase/client-v2';
import { useFlowContext } from '@nocobase/flow-engine';
import { useRequest } from 'ahooks';
import { Checkbox } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useState } from 'react';
import { useT } from '../../locale';
import type { Role } from '../../registries';
import {
  getPluginPermissions,
  savePluginPermission,
  type PluginPermissionSelection,
} from '../../../common/plugin-permission-selection';
import { toRoleSnippetsPayload, translateTitle } from './utils';

interface PluginPermissionsTableProps {
  active: boolean;
  role: Role;
  onSnippetsChange?: (snippets: string[]) => void;
}

function normalizeSettingsItem(item: PluginSettingsPageType): PluginSettingsPageType {
  const children = (item.children ?? [])
    .filter((child) => {
      if (child.key === item.key || (item.aclSnippet && child.aclSnippet === item.aclSnippet)) return false;
      // A tab may share the group title but have its own permission. Keep default pages folded.
      return child.title !== item.title || (item.showTabs === true && !!item.aclSnippet && !!child.aclSnippet);
    })
    .map((child) => normalizeSettingsItem(child));

  if (!children.length) {
    return { ...item, children: undefined };
  }
  const sharedPermission = item.children?.some((child) => child.aclSnippet === item.aclSnippet);
  return { ...item, children, sharedPermission };
}

function normalizeSettingsItems(items: PluginSettingsPageType[]): PluginSettingsPageType[] {
  return items.map((item) => normalizeSettingsItem(item));
}

export default function PluginPermissionsTable(props: PluginPermissionsTableProps) {
  const ctx = useFlowContext();
  const t = useT();
  const settings = normalizeSettingsItems(ctx.app.pluginSettingsManager.getList(false));
  const [snippets, setSnippets] = useState<string[]>(props.role.snippets ?? []);
  const resource = ctx.api.resource('roles.snippets', props.role.name);

  const { loading, refreshAsync } = useRequest(
    async () => {
      const response = await resource.list({ paginate: false });
      return toRoleSnippetsPayload(response?.data).data ?? [];
    },
    {
      ready: props.active && !!props.role.name,
      refreshDeps: [props.role.name],
      onSuccess(data) {
        setSnippets(data);
        props.onSnippetsChange?.(data);
      },
    },
  );

  const dataSource = settings
    .filter((item) => item.isTopLevel !== false && item.aclSnippet !== 'pm')
    .map((item) => {
      if (item.showTabs !== false) {
        return item;
      }
      const { children, ...rest } = item;
      return rest;
    });

  const { all, rows } = getPluginPermissions(dataSource, snippets);
  const handleChange = async (selection: PluginPermissionSelection) => {
    try {
      await savePluginPermission(ctx.api, props.role.name, snippets, selection);
    } catch {
      await refreshAsync();
      return;
    }
    await refreshAsync();
    ctx.message.success(t('Saved successfully'));
  };

  const columns: ColumnsType<PluginSettingsPageType> = [
    {
      dataIndex: 'title',
      title: t('Plugin name'),
      render: (value) => translateTitle(value, t),
    },
    {
      dataIndex: 'accessible',
      title: (
        <Checkbox checked={all.checked} disabled={!all.values.length} onChange={() => handleChange(all)}>
          {t('Allow access')}
        </Checkbox>
      ),
      render: (_, record) => {
        const row = rows.get(record.key);
        return <Checkbox checked={row.checked} disabled={!row.values.length} onChange={() => handleChange(row)} />;
      },
    },
  ];

  return (
    <Table<PluginSettingsPageType>
      loading={loading}
      rowKey="key"
      pagination={false}
      expandable={{ defaultExpandAllRows: true }}
      columns={columns}
      dataSource={dataSource}
    />
  );
}
