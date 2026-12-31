/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { DeleteOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { useRequest } from 'ahooks';
import {
  App,
  Button,
  Card,
  Cascader,
  Form,
  Input,
  Space,
  Switch,
  Table,
  type TableColumnsType,
  Tooltip,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FORM_LIST_PAGE_SIZE, FORM_LIST_PAGE_SIZES } from '../../common/constants';
import type { AdminForm } from '../../common/types';
import { useAdminApi } from '../api';
import { collectionTitle, targetOptions } from '../components/describe';
import { EditDrawer } from '../components/EditDrawer';
import { errorMessage } from '../components/errors';
import { FormStatus } from '../components/FormStatus';
import { useCopy, usePublicLink, useSettingsPath } from '../components/links';
import { useT } from '../locale';

type NewForm = { title: string; target: [dataSource: string, collection: string] };

/** Below this width the table scrolls, the long texts would have no space left. */
const MIN_TABLE_WIDTH = 960;

const nowrap = { onCell: () => ({ style: { whiteSpace: 'nowrap' as const } }) };

/**
 * Cuts off a long text at the end of its column. The tooltip shows all of it.
 *
 * The grid tells the table that the text may shrink to 100px and would like its full length. The browser then gives the
 * free width to the long texts first. Once they are complete, all columns share the rest in proportion.
 */
function ShortText({ text }: { text: string }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(100px, max-content)' }}>
      <Typography.Text ellipsis={{ tooltip: text }}>{text}</Typography.Text>
    </div>
  );
}

export default function FormListPage() {
  const t = useT();
  const api = useAdminApi();
  const navigate = useNavigate();
  const settingsPath = useSettingsPath();
  const linkOf = usePublicLink();
  const copy = useCopy();
  const { message, modal } = App.useApp();
  const [page, setPage] = useState({ current: 1, pageSize: FORM_LIST_PAGE_SIZE });
  const [selected, setSelected] = useState<string[]>([]);
  const [isCreating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminForm>();
  const onError = (error: Error) => {
    message.error(errorMessage(error, t));
  };
  const { data, loading, refresh, mutate } = useRequest(() => api.list(page.current, page.pageSize), {
    refreshDeps: [page],
    onSuccess({ total }) {
      const lastPage = Math.max(1, Math.ceil(total / page.pageSize));
      if (page.current > lastPage) {
        setSelected([]);
        setPage({ ...page, current: lastPage });
      }
    },
    onError,
  });
  const { data: targets } = useRequest(api.targets, { onError });

  const replace = (saved: AdminForm) =>
    mutate((current) => current && { ...current, forms: current.forms.map((f) => (f.key === saved.key ? saved : f)) });

  const setEnabled = async (form: AdminForm, enabled: boolean) => {
    try {
      replace(await api.saveAccess(form.key, { enabled }));
      message.success(enabled ? t('Enabled') : t('Disabled. Visitors can no longer open or submit it.'));
    } catch (error) {
      onError(error as Error);
    }
  };

  const edit = async (key: string, { title }: Pick<NewForm, 'title'>) => {
    try {
      replace(await api.rename(key, title));
      setEditing(undefined);
      message.success(t('Saved'));
    } catch (error) {
      onError(error as Error);
    }
  };

  const remove = (keys: string[], title?: string) =>
    modal.confirm({
      title: title ? t('Delete "{{title}}"?', { title }) : t('Delete {{count}} forms?', { count: keys.length }),
      content: t('The links stop working at once. Data that was already collected stays in the collection.'),
      okText: t('Delete'),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await api.destroy(keys);
          setSelected([]);
          refresh();
        } catch (error) {
          onError(error as Error);
        }
      },
    });

  const create = async ({ title, target }: NewForm) => {
    try {
      const [dataSource, collection] = target;
      const form = await api.create({ title, dataSource, collection });
      navigate(`${settingsPath}/${form.key}`);
    } catch (error) {
      onError(error as Error);
    }
  };

  const columns: TableColumnsType<AdminForm> = [
    {
      title: t('Title'),
      dataIndex: 'title',
      render: (title: string) => <ShortText text={title} />,
    },
    {
      title: t('Collection'),
      key: 'collection',
      render: (_, form) => <ShortText text={collectionTitle(form, targets, t)} />,
    },
    {
      title: t('Form enabled'),
      key: 'enabled',
      width: 96,
      onHeaderCell: () => ({ style: { whiteSpace: 'nowrap' } }),
      render: (_, form) => (
        <Switch
          size="small"
          aria-label={t('Enable "{{title}}"', { title: form.title })}
          checked={form.enabled}
          disabled={!form.published}
          onChange={(checked) => setEnabled(form, checked)}
        />
      ),
    },
    { title: t('Status'), key: 'status', ...nowrap, render: (_, form) => <FormStatus form={form} /> },
    {
      title: t('Last published'),
      key: 'publishedAt',
      ...nowrap,
      render: (_, form) =>
        form.published ? (
          <Tooltip title={t('Version {{version}}', { version: form.publishedVersion })}>
            {dayjs(form.publishedAt).format('YYYY-MM-DD HH:mm')}
          </Tooltip>
        ) : (
          '—'
        ),
    },
    {
      title: t('Actions'),
      key: 'actions',
      ...nowrap,
      render: (_, form) => (
        <Space size={12}>
          <Link to={`${settingsPath}/${form.key}`}>{t('Configure')}</Link>
          <Button type="link" style={{ padding: 0 }} onClick={() => setEditing(form)}>
            {t('Edit')}
          </Button>
          <Button type="link" style={{ padding: 0 }} disabled={!form.published} onClick={() => copy(linkOf(form.key))}>
            {t('Copy link')}
          </Button>
          <Button type="link" style={{ padding: 0 }} onClick={() => remove([form.key], form.title)}>
            {t('Delete')}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Card variant="borderless">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginBottom: 16 }}>
        <Button icon={<ReloadOutlined />} loading={loading} onClick={refresh}>
          {t('Refresh')}
        </Button>
        <Button icon={<DeleteOutlined />} disabled={!selected.length} onClick={() => remove(selected)}>
          {t('Delete')}
        </Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
          {t('Add New')}
        </Button>
      </div>
      <Table<AdminForm>
        rowKey="key"
        loading={loading}
        columns={columns}
        dataSource={data?.forms}
        scroll={{ x: MIN_TABLE_WIDTH }}
        rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys as string[]) }}
        pagination={{
          ...page,
          total: data?.total,
          showSizeChanger: true,
          hideOnSinglePage: false,
          pageSizeOptions: FORM_LIST_PAGE_SIZES,
          onChange: (current, pageSize) => {
            setSelected([]);
            setPage({ current: pageSize === page.pageSize ? current : 1, pageSize });
          },
        }}
      />
      {isCreating ? (
        <EditDrawer<NewForm>
          title={t('Add a public form')}
          submitText={t('Create')}
          onClose={() => setCreating(false)}
          onSave={create}
        >
          <Form.Item name="title" label={t('Title')} rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={200} />
          </Form.Item>
          <Form.Item
            name="target"
            label={t('Collection')}
            rules={[{ required: true }]}
            extra={t('It cannot be changed later. System collections such as users and roles are not available.')}
          >
            <Cascader
              showSearch
              options={targetOptions(targets, t)}
              dropdownMenuColumnStyle={{ maxWidth: 340 }}
              optionRender={(option) => (
                <span
                  style={{
                    display: 'block',
                    maxWidth: 300,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {option.label}
                </span>
              )}
            />
          </Form.Item>
        </EditDrawer>
      ) : null}
      {editing ? (
        <EditDrawer<Pick<NewForm, 'title'>>
          title={t('Edit')}
          submitText={t('Save')}
          initialValues={{ title: editing.title }}
          onClose={() => setEditing(undefined)}
          onSave={(values) => edit(editing.key, values)}
        >
          <Form.Item name="title" label={t('Title')} rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={200} />
          </Form.Item>
          <Form.Item label={t('Collection')}>
            <Input disabled value={collectionTitle(editing, targets, t)} />
          </Form.Item>
        </EditDrawer>
      ) : null}
    </Card>
  );
}
