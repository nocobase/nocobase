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

type Entry = { uid: string; title?: string | null; dataSourceKey?: string; allowed: boolean };

export default function SqlPermissions({
  activeKey,
  activeRole,
}: Pick<PermissionTabProps, 'activeKey' | 'activeRole'>) {
  if (activeKey !== 'sql' || !activeRole) return null;
  return <RoleGrants key={activeRole.name} roleName={activeRole.name} />;
}

function RoleGrants({ roleName }: { roleName: string }) {
  const { apiClient, dataSourceManager } = useApp();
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
    const uids = items.map((item) => item.uid);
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
        {t(
          'Select the saved SQL queries this role can run in charts and scripts. Menu permissions only control page access.',
        )}{' '}
        {t('Roles with permission to run raw SQL can run all saved queries.')}
      </Typography.Paragraph>
      <Input.Search
        allowClear
        placeholder={t('Search by SQL name or UID')}
        aria-label={t('Search by SQL name or UID')}
        style={{ maxWidth: 360, marginBottom: 12 }}
        onSearch={(search) => setParams({ ...params, page: 1, search: search.trim() })}
      />
      <Table<Entry>
        rowKey="uid"
        loading={loading || saving}
        dataSource={data?.data}
        columns={[
          {
            title: t('SQL name / UID'),
            dataIndex: 'uid',
            render: (uid, row) =>
              row.title ? (
                <>
                  <div style={{ overflowWrap: 'anywhere' }}>{row.title}</div>
                  <Typography.Text type="secondary">{uid}</Typography.Text>
                </>
              ) : (
                uid
              ),
          },
          {
            title: t('Data source'),
            dataIndex: 'dataSourceKey',
            render: (key) => dataSourceManager.getDataSource(key || 'main')?.displayName || key || 'main',
          },
        ]}
        rowSelection={{
          getCheckboxProps: (item) => ({ disabled: saving, 'aria-label': item.uid }),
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
