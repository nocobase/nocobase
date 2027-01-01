/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useApp } from '@nocobase/client-v2';
import { useRequest } from 'ahooks';
import { Input, Table, Typography } from 'antd';
import React, { useState } from 'react';
import { useT } from '../../locale';
import type { PermissionTabProps } from '../../registries';

type Entry = { uid: string; dataSourceKey?: string; allowed: boolean; byMenu: boolean };

export default function SqlPermissions({
  activeKey,
  activeRole,
}: Pick<PermissionTabProps, 'activeKey' | 'activeRole'>) {
  if (activeKey !== 'sql' || !activeRole) return null;
  return <RoleGrants key={activeRole.name} roleName={activeRole.name} />;
}

function RoleGrants({ roleName }: { roleName: string }) {
  const { apiClient } = useApp();
  const t = useT();
  const [params, setParams] = useState({ page: 1, pageSize: 20, search: '' });
  const [saving, setSaving] = useState(false);
  const { data, loading, refresh } = useRequest(
    async () => {
      const response = await apiClient.request({ url: 'flowSqlPermissions:list', params: { ...params, roleName } });
      return response.data as { data: Entry[]; meta: { count: number } };
    },
    { refreshDeps: [params] },
  );

  const authorize = async (items: Entry[], allowed: boolean) => {
    const uids = items.filter((item) => !item.byMenu).map((item) => item.uid);
    if (!uids.length) return;
    setSaving(true);
    try {
      await apiClient.request({
        url: 'flowSqlPermissions:authorize',
        method: 'post',
        data: { roleName, uids, allowed },
      });
    } catch {
      // The API client displays the error. Re-read the persisted grants below.
    } finally {
      setSaving(false);
      refresh();
    }
  };

  return (
    <>
      <Typography.Paragraph type="secondary">
        {t('Select the saved SQL this role may run. Page charts follow menu permissions.')}
      </Typography.Paragraph>
      <Input.Search
        allowClear
        placeholder={t('Search by SQL UID')}
        aria-label={t('Search by SQL UID')}
        style={{ maxWidth: 360, marginBottom: 12 }}
        onSearch={(search) => setParams({ ...params, page: 1, search: search.trim() })}
      />
      <Table<Entry>
        rowKey="uid"
        loading={loading || saving}
        dataSource={data?.data}
        columns={[
          { title: t('SQL UID'), dataIndex: 'uid' },
          { title: t('Data source'), dataIndex: 'dataSourceKey', render: (value) => value || 'main' },
          { title: t('Permission source'), render: (_, item) => t(item.byMenu ? 'Menu' : 'Role') },
        ]}
        rowSelection={{
          getCheckboxProps: (item) => ({ disabled: item.byMenu || saving, 'aria-label': item.uid }),
          selectedRowKeys: data?.data.filter((item) => item.allowed).map((item) => item.uid) ?? [],
          onSelect: (item, allowed) => authorize([item], allowed),
          onSelectAll: (allowed, _, changed) => authorize(changed, allowed),
        }}
        pagination={{
          current: params.page,
          pageSize: params.pageSize,
          total: data?.meta.count,
          onChange: (page, pageSize) => setParams({ ...params, page, pageSize }),
        }}
      />
    </>
  );
}
