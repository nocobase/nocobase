/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useAPIClient, useApp, useCompile, useRequest } from '@nocobase/client';
import { useLatest, useUnmountedRef } from 'ahooks';
import { Checkbox, Table, TableProps } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useStyles } from './style';
import { RolesManagerContext } from '../RolesManagerProvider';
import {
  getPluginPermissions,
  savePluginPermission,
  type PluginPermissionSelection,
} from '../../common/plugin-permission-selection';

export const PluginPermissions: React.FC<{
  active: boolean;
  onSaved?: (notify?: boolean) => Promise<void>;
}> = ({ onSaved }) => {
  const app = useApp();
  const { styles } = useStyles();
  const { role } = useContext(RolesManagerContext);
  const currentRoleName = useLatest(role?.name);
  const unmounted = useUnmountedRef();
  const api = useAPIClient();
  const compile = useCompile();
  const { t } = useTranslation();
  const settings = app.pluginSettingsManager.getList(false).map((item) => {
    if (item.key !== 'ui-templates' || item.aclSnippet !== 'pm.ui-templates.templates') return item;
    // Only fold tabs managed by the UI templates switch. Keep independent extensions.
    const children = item.children?.filter((child) => child.children?.length || child.aclSnippet !== item.aclSnippet);
    return { ...item, sharedPermission: true, children: children?.length ? children : undefined };
  });
  const registered = app.pluginSettingsManager.getAclSnippets();
  // V2 provides Mobile through UI layout even when Classic has no /m menu. Keep this row out of Classic navigation.
  const mobilePermission =
    !registered.includes('pm.mobile') && app.pm?.get('@nocobase/plugin-ui-layout')
      ? { key: 'mobile', title: t('Mobile', { ns: '@nocobase/plugin-ui-layout' }), aclSnippet: 'pm.mobile' }
      : null;
  const items = settings
    .filter((v) => {
      return v.isTopLevel !== false && v.aclSnippet !== 'pm';
    })
    .map((v) => {
      // Older migration plugins and extensions can still have independent tab permissions.
      const sharedTabs =
        ((v.key === 'routes' && v.aclSnippet === 'pm.routes') ||
          (v.key === 'migration-manager' && v.aclSnippet === 'pm.migration-manager')) &&
        v.children?.every((child) => !child.children?.length && child.aclSnippet === v.aclSnippet);
      if (v.showTabs !== false && !sharedTabs) {
        return v;
      }
      const { children, ...rest } = v;
      return rest;
    });
  const dataSource = mobilePermission ? [...items, mobilePermission] : items;
  const snippets = role?.snippets ?? [];
  const { all, rows } = getPluginPermissions(dataSource, snippets);
  const { loading, refresh } = useRequest(async () => onSaved?.(), { manual: true });
  if (!role) {
    return;
  }
  const handleChange = async (selection: PluginPermissionSelection) => {
    try {
      await savePluginPermission(api, role.name, snippets, selection);
    } catch {
      // The API reports conflicts. Reload the role without a success message.
      if (!unmounted.current && currentRoleName.current === role.name) await onSaved?.(false);
      return;
    }
    if (!unmounted.current && currentRoleName.current === role.name) refresh();
  };
  return (
    <Table
      className={styles}
      loading={loading}
      rowKey={'key'}
      pagination={false}
      expandable={{
        defaultExpandAllRows: true,
      }}
      columns={
        [
          {
            dataIndex: 'title',
            title: t('Plugin name'),
            render: (value) => {
              return compile(value);
            },
          },
          {
            dataIndex: 'accessible',
            title: (
              <>
                <Checkbox checked={all.checked} disabled={!all.values.length} onChange={() => handleChange(all)} />
                {t('Accessible')}
              </>
            ),
            render: (_, record) => {
              const row = rows.get(record.key);
              return (
                <Checkbox checked={row.checked} disabled={!row.values.length} onChange={() => handleChange(row)} />
              );
            },
          },
        ] as TableProps['columns']
      }
      dataSource={dataSource}
    />
  );
};
