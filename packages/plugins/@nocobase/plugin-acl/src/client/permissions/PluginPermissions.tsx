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
import lodash from 'lodash';

const getParentKeys = (tree, func, path = []) => {
  if (!tree) return [];
  for (const data of tree) {
    path.push(data.key);
    if (func(data)) return path;
    if (data.children) {
      const findChildren = getParentKeys(data.children, func, path);
      if (findChildren.length) return findChildren;
    }
    path.pop();
  }
  return [];
};
const getChildrenKeys = (data = [], arr = []) => {
  for (const item of data) {
    arr.push(item.aclSnippet);
    if (item.children && item.children.length) getChildrenKeys(item.children, arr);
  }
  return arr;
};

export const PluginPermissions: React.FC<{
  active: boolean;
  onSaved?: () => Promise<void>;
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
    return { ...item, children: children?.length ? children : undefined };
  });
  const registered = app.pluginSettingsManager.getAclSnippets().filter((snippet) => snippet !== 'pm');
  // V2 provides Mobile through UI layout even when Classic has no /m menu. Keep this row out of Classic navigation.
  const mobilePermission =
    !registered.includes('pm.mobile') && app.pm?.get('@nocobase/plugin-ui-layout')
      ? { key: 'mobile', title: t('Mobile', { ns: '@nocobase/plugin-ui-layout' }), aclSnippet: 'pm.mobile' }
      : null;
  const allAclSnippets = mobilePermission ? [...registered, mobilePermission.aclSnippet] : registered;
  const snippets = role?.snippets ?? [];
  // The installation switch owns pm, including any existing !pm exclusion.
  const allChecked =
    allAclSnippets.length > 0 &&
    snippets.includes('pm.*') &&
    allAclSnippets.every((snippet) => !snippets.includes(`!${snippet}`));
  const { loading, refresh } = useRequest(async () => onSaved?.(), { manual: true });
  if (!role) {
    return;
  }
  const resource = api.resource('roles.snippets', role?.name);
  const afterSave = () => {
    if (unmounted.current || currentRoleName.current !== role.name) return;
    refresh();
  };
  const handleChange = async (checked, record) => {
    const childrenKeys = getChildrenKeys(record?.children, []);
    const totalKeys = childrenKeys.concat(record.aclSnippet);
    if (!checked) {
      await resource.remove({
        values: totalKeys.map((v) => '!' + v),
      });
    } else {
      await resource.add({
        values: totalKeys.map((v) => '!' + v),
      });
    }
    afterSave();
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
                <Checkbox
                  checked={allChecked}
                  disabled={!allAclSnippets.length}
                  onChange={async () => {
                    const values = Array.from(new Set(allAclSnippets)).map((v) => '!' + v);
                    if (!allChecked) {
                      await resource.remove({
                        values,
                      });
                    } else {
                      await resource.add({
                        values,
                      });
                    }
                    afterSave();
                  }}
                />
                {t('Accessible')}
              </>
            ),
            render: (_, record) => {
              const checked = !snippets.includes('!' + record.aclSnippet);
              return <Checkbox checked={checked} onChange={() => handleChange(checked, record)} />;
            },
          },
        ] as TableProps['columns']
      }
      dataSource={settings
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
          return lodash.omit(v, 'children');
        })
        .concat(mobilePermission ? [mobilePermission] : [])}
    />
  );
};
