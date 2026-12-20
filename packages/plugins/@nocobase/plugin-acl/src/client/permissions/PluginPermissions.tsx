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
import { Checkbox, message, Table, TableProps } from 'antd';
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
}> = ({ active }) => {
  const app = useApp();
  const { styles } = useStyles();
  const { role, setRole } = useContext(RolesManagerContext);
  const currentRoleName = useLatest(role?.name);
  const unmounted = useUnmountedRef();
  const api = useAPIClient();
  const compile = useCompile();
  const settings = app.pluginSettingsManager.getList(false);
  const allAclSnippets = app.pluginSettingsManager.getAclSnippets();
  const snippets = role?.snippets ?? [];
  const allChecked = snippets.includes('pm.*') && allAclSnippets.every((snippet) => !snippets.includes(`!${snippet}`));
  const { t } = useTranslation();
  const { loading, refresh } = useRequest(
    async () => {
      const { data } = await api.resource('roles.snippets', role.name).list({ paginate: false });
      return { name: role.name, snippets: data.data };
    },
    {
      ready: !!role && active,
      refreshDeps: [role?.name],
      manual: true,
      onSuccess({ name, snippets }) {
        // The system switches and the table share the full role, including exclusions for disabled plugins.
        if (role?.name === name && Array.isArray(snippets)) {
          setRole({ ...role, snippets });
        }
      },
    },
  );
  if (!role) {
    return;
  }
  const resource = api.resource('roles.snippets', role?.name);
  const afterSave = () => {
    if (unmounted.current || currentRoleName.current !== role.name) return;
    refresh();
    message.success(t('Saved successfully'));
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
                  onChange={async () => {
                    const values = allAclSnippets.map((v) => '!' + v);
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
          return v.isTopLevel !== false;
        })
        .map((v) => {
          // Keep route extensions visible if they have their own permissions.
          const sharedRouteTabs =
            v.key === 'routes' &&
            v.aclSnippet === 'pm.routes' &&
            v.children?.every((child) => !child.children?.length && child.aclSnippet === v.aclSnippet);
          if (v.showTabs !== false && !sharedRouteTabs) {
            return v;
          }
          return lodash.omit(v, 'children');
        })}
    />
  );
};
