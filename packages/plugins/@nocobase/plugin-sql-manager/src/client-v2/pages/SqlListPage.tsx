/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useRequest } from 'ahooks';
import { App, Button, Card, Input, Space, Table, type TableColumnsType, Tag } from 'antd';
import dayjs from 'dayjs';
import React, { useState } from 'react';
import { type SavedSql } from '../../common/types';
import { type ListParams, useSqlApi } from '../api';
import { Access } from '../components/Access';
import { SqlDrawer } from '../components/SqlDrawer';
import { SqlName, SqlText } from '../components/SqlName';
import { useT, useTitle } from '../locale';

export default function SqlListPage() {
  const t = useT();
  const toTitle = useTitle();
  const api = useSqlApi();
  const { message, modal, notification } = App.useApp();
  const [params, setParams] = useState<ListParams>({ page: 1, pageSize: 20 });
  const [selected, setSelected] = useState<SavedSql[]>([]);
  const [editing, setEditing] = useState<SavedSql>();
  const { data, loading, refresh } = useRequest(() => api.list(params), {
    refreshDeps: [params],
    onSuccess: ({ total }) => {
      const lastPage = Math.max(1, Math.ceil(total / params.pageSize));
      if (params.page > lastPage) setParams({ ...params, page: lastPage });
    },
  });
  const { data: options } = useRequest(api.options);
  const deletable = selected.filter((item) => !item.isChart);

  const onSearch = (value: string) => {
    const search = value.trim() || undefined;
    if (search !== params.search) setSelected([]);
    setParams((current) => ({ ...current, search, page: 1 }));
  };

  const remove = (items: SavedSql[]) =>
    modal.confirm({
      title:
        items.length === 1
          ? t('Delete "{{title}}"?', { title: items[0].title || items[0].uid })
          : t('Delete {{count}} SQL?', { count: items.length }),
      content: t(
        'SQL manager does not check for references. Make sure no blocks or scripts still use the selected SQL. Deleting it removes role grants and causes any remaining calls to fail.',
      ),
      okText: t('Delete'),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await api.destroy(items.map((item) => item.uid));
        } catch {
          // The API client displays the error. Keep the selection so the user can retry.
          return;
        }
        setSelected([]);
        refresh();
        notification.warning({
          message: t('SQL deleted'),
          description: t('Role grants were removed. Update any blocks or scripts that still use the deleted SQL.'),
          duration: 8,
        });
      },
    });

  const handleSaved = () => {
    setEditing(undefined);
    setSelected([]);
    refresh();
    message.success(t('Saved'));
  };

  const columns: TableColumnsType<SavedSql> = [
    { title: t('Title / UID'), key: 'title', width: 200, render: (_, item) => <SqlName item={item} /> },
    {
      title: t('Type'),
      key: 'type',
      width: 80,
      render: (_, item) => (item.isChart ? <Tag color="blue">{t('Chart')}</Tag> : <Tag>RunJS</Tag>),
    },
    {
      title: t('Data source'),
      key: 'dataSource',
      width: 110,
      render: (_, item) => {
        const source = options?.dataSources.find(({ value }) => value === item.dataSourceKey);
        return source ? toTitle(source.label) : item.dataSourceKey ?? '—';
      },
    },
    { title: 'SQL', key: 'sql', ellipsis: true, render: (_, item) => <SqlText sql={item.sql} /> },
    {
      title: t('Granted roles'),
      key: 'access',
      width: 240,
      render: (_, item) => <Access item={item} options={options} />,
    },
    {
      title: t('Modified'),
      key: 'updatedAt',
      width: 140,
      render: (_, item) => (item.updatedAt ? dayjs(item.updatedAt).format('YYYY-MM-DD HH:mm') : '—'),
    },
    {
      title: t('Actions'),
      key: 'actions',
      width: 110,
      render: (_, item) => (
        <Space size={12}>
          <Button type="link" style={{ padding: 0 }} onClick={() => setEditing(item)}>
            {t(options?.canEdit ? 'Rename' : 'View')}
          </Button>
          {item.isChart || !options?.canEdit ? null : (
            <Button type="link" style={{ padding: 0 }} onClick={() => remove([item])}>
              {t('Delete')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Card variant="borderless">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <Input.Search
          allowClear
          style={{ width: 240 }}
          placeholder={t('Search title, UID or SQL')}
          aria-label={t('Search title, UID or SQL')}
          onSearch={onSearch}
        />
        <Space wrap style={{ marginInlineStart: 'auto' }}>
          <Button icon={<ReloadOutlined />} loading={loading} onClick={refresh}>
            {t('Refresh')}
          </Button>
          <Button
            icon={<DeleteOutlined />}
            disabled={!options?.canEdit || !deletable.length}
            onClick={() => remove(deletable)}
          >
            {t('Delete')}
          </Button>
        </Space>
      </div>
      <Table<SavedSql>
        rowKey="uid"
        loading={loading}
        columns={columns}
        dataSource={data?.items}
        scroll={{ x: 1100 }}
        rowSelection={{
          preserveSelectedRowKeys: true,
          selectedRowKeys: selected.map((item) => item.uid),
          onChange: (_, items) => setSelected(items),
          getCheckboxProps: (item) => ({ disabled: item.isChart || !options?.canEdit }),
        }}
        pagination={{
          current: params.page,
          pageSize: params.pageSize,
          total: data?.total,
          onChange: (page, pageSize) => setParams((current) => ({ ...current, page, pageSize })),
        }}
      />
      {editing ? (
        <SqlDrawer item={editing} options={options} onClose={() => setEditing(undefined)} onSaved={handleSaved} />
      ) : null}
    </Card>
  );
}
