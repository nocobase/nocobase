/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Table } from '@nocobase/client-v2';
import { useFlowContext } from '@nocobase/flow-engine';
import { useRequest } from 'ahooks';
import { Checkbox } from 'antd';
import React, { useMemo } from 'react';
import type { PermissionRow, Setting } from '../../../common/plugin-permissions';
import { usePluginPermissions } from '../../../common/usePluginPermissions';
import { useT } from '../../locale';
import type { Role } from '../../registries';
import { translateTitle } from './utils';

interface PluginPermissionsTableProps {
  active: boolean;
  role: Role;
  onSnippetsChange?: (snippets: string[]) => void;
}

// Classic-only permissions belong in the role editor without registering pages in the V2 sidebar.
const classicPermissions = [
  ['backup-restore', 'backup-restore', 'pm.backup-restore', 'Backup & Restore'],
  ['charts', 'charts', 'pm.charts.queries', 'Charts'],
  ['multi-app-manager', 'multi-app-manager', 'pm.multi-app-manager.applications', 'Multi-app manager (deprecated)'],
  ['multi-app', 'multi-app', 'pm.multi-app.applications', 'Multi-app'],
  ['block-template', 'ui-templates.reference-v1', 'pm.ui-templates.reference-v1', 'Reference template (v1)'],
  ['block-template', 'ui-templates.inherited-v1', 'pm.ui-templates.inherited-v1', 'Inherited template (v1)'],
] as const;

export default function PluginPermissionsTable(props: PluginPermissionsTableProps) {
  const ctx = useFlowContext();
  const t = useT();
  const {
    data: discovered,
    loading: checkingPlugins,
    error,
  } = useRequest(
    async () => {
      const response = await ctx.api.resource('pm').listEnabled();
      const plugins: { packageName: string; options?: { deprecated?: boolean } }[] = response.data.data;
      const names = new Set<string>();
      for (const plugin of plugins) {
        if (plugin.packageName === '@nocobase/plugin-mobile' && plugin.options?.deprecated) continue;
        names.add(plugin.packageName);
      }
      return names;
    },
    { ready: props.active, refreshOnWindowFocus: props.active },
  );
  // A failed refresh can leave the previous plugin list in the request cache.
  const enabled = error ? undefined : discovered;
  const settings = useMemo(() => {
    const items: Setting[] = ctx.app.pluginSettingsManager.getList(false);
    const registered = items.flatMap((item) => [item, ...(item.children ?? [])]);
    const extra: Setting[] = [];
    for (const [plugin, key, aclSnippet, title] of classicPermissions) {
      if (!enabled?.has('@nocobase/plugin-' + plugin)) continue;
      if (registered.some((item) => item.key === key || item.aclSnippet === aclSnippet)) continue;
      extra.push({ key, title, aclSnippet });
    }
    return [...items, ...extra];
  }, [ctx.app, enabled]);
  const { all, loading, checkboxProps } = usePluginPermissions({
    ...props,
    roles: ctx.api.resource('roles'),
    resource: ctx.api.resource('roles.snippets', props.role.name),
    settings,
    mobile: { title: t('Mobile'), available: !!enabled?.has('@nocobase/plugin-mobile') },
    onSaved: () => ctx.message.success(t('Saved successfully')),
  });

  const selectAll = checkboxProps(all);
  return (
    <Table<PermissionRow>
      loading={loading || checkingPlugins}
      rowKey="key"
      pagination={false}
      expandable={{ defaultExpandAllRows: true }}
      columns={[
        {
          dataIndex: 'title',
          title: t('Plugin name'),
          render: (value) => translateTitle(value, t),
        },
        {
          dataIndex: 'accessible',
          title: (
            <Checkbox {...selectAll} disabled={checkingPlugins || !!error || selectAll.disabled}>
              {t('Allow access')}
            </Checkbox>
          ),
          render: (_, record) => <Checkbox {...checkboxProps(record)} />,
        },
      ]}
      dataSource={all.children}
    />
  );
}
