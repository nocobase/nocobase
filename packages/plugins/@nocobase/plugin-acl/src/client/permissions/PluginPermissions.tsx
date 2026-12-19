/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useAPIClient, useApp, useCompile } from '@nocobase/client';
import { Checkbox, message, Table } from 'antd';
import { isEqual } from 'lodash';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import type { PermissionRow } from '../../common/plugin-permissions';
import { usePluginPermissions } from '../../common/usePluginPermissions';
import { RolesManagerContext } from '../RolesManagerProvider';
import { useStyles } from './style';

export const PluginPermissions: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const app = useApp();
  const { styles } = useStyles();
  const { role, setRole } = useContext(RolesManagerContext);
  const api = useAPIClient();
  const compile = useCompile();
  const { t } = useTranslation();
  const { all, loading, checkboxProps } = usePluginPermissions({
    active,
    role,
    roles: api.resource('roles'),
    resource: api.resource('roles.snippets', role?.name),
    settings: app.pluginSettingsManager.getList(false),
    mobile: {
      title: t('Mobile', { ns: 'acl' }),
      available: !!app.pluginManager?.get('@nocobase/plugin-ui-layout'),
    },
    onSnippetsChange(snippets) {
      if (!isEqual(role.snippets, snippets)) {
        setRole({ ...role, snippets });
      }
    },
    onSaved: () => message.success(t('Saved successfully')),
  });

  if (!role) return null;
  return (
    <Table<PermissionRow>
      className={styles}
      loading={loading}
      rowKey="key"
      pagination={false}
      expandable={{ defaultExpandAllRows: true }}
      columns={[
        {
          dataIndex: 'title',
          title: t('Plugin name'),
          render: (value) => compile(value),
        },
        {
          dataIndex: 'accessible',
          title: <Checkbox {...checkboxProps(all)}>{t('Accessible')}</Checkbox>,
          render: (_, record) => <Checkbox {...checkboxProps(record)} />,
        },
      ]}
      dataSource={all.children}
    />
  );
};
