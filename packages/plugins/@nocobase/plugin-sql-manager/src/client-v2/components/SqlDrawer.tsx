/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Button, Drawer, Form, Input, Space, Typography } from 'antd';
import React, { useState } from 'react';
import { SQL_TITLE_MAX_LENGTH, type SavedSql, type SqlOptions } from '../../common/types';
import { useSqlApi } from '../api';
import { useT, useTitle } from '../locale';

type Props = {
  item: SavedSql;
  options?: SqlOptions;
  onClose: () => void;
  onSaved: () => void;
};

export function SqlDrawer({ item, options, onClose, onSaved }: Props) {
  const t = useT();
  const toTitle = useTitle();
  const api = useSqlApi();
  const [form] = Form.useForm<{ title: string }>();
  const [isSaving, setSaving] = useState(false);
  const source = options?.dataSources.find(({ value }) => value === item.dataSourceKey);
  const canEdit = options?.canEdit;

  const save = async ({ title }: { title: string }) => {
    if (!canEdit || isSaving) return;
    if (title.trim() === (item.title ?? '')) return onClose();
    setSaving(true);
    try {
      await api.rename(item.uid, title);
      onSaved();
    } catch {
      // Keep the input available when the API reports an error.
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      title={t(canEdit ? 'Rename SQL' : 'View SQL')}
      width="min(760px, 100vw)"
      onClose={onClose}
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>{t(canEdit ? 'Cancel' : 'Close')}</Button>
          {canEdit && (
            <Button type="primary" loading={isSaving} onClick={form.submit}>
              {t('Save')}
            </Button>
          )}
        </Space>
      }
    >
      <Form form={form} layout="vertical" onFinish={save} initialValues={{ title: item.title ?? '' }}>
        <Form.Item
          name="title"
          label={t('Title')}
          extra={
            canEdit &&
            (item.isChart
              ? t('Saving the chart SQL again can replace this name with the chart title.')
              : t('Scripts can replace this name by passing a title to ctx.sql.save().'))
          }
        >
          <Input readOnly={!canEdit} maxLength={SQL_TITLE_MAX_LENGTH} />
        </Form.Item>
        <Form.Item label="UID">
          <Typography.Text copyable>{item.uid}</Typography.Text>
        </Form.Item>
        <Form.Item label={t('Data source')}>{source ? toTitle(source.label) : item.dataSourceKey ?? '—'}</Form.Item>
        <Form.Item label="SQL">
          <Input.TextArea
            readOnly
            value={item.sql}
            aria-label="SQL"
            autoSize={{ minRows: 6, maxRows: 20 }}
            style={{ fontFamily: 'monospace' }}
          />
        </Form.Item>
      </Form>
    </Drawer>
  );
}
