/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Alert, Button, Drawer, Form, Input, Select, Space, Typography } from 'antd';
import React, { useState } from 'react';
import { SQL_TITLE_MAX_LENGTH, type SavedSql, type SqlOptions, type SqlValues } from '../../common/types';
import { useSqlApi } from '../api';
import { useT, useTitle } from '../locale';
import { RunResult, type RunState } from './RunResult';

type Props = {
  /** Without it, new SQL is created. */
  item?: SavedSql;
  options?: SqlOptions;
  onClose: () => void;
  onSaved: () => void;
};

/** Mounted when it opens, so every opening starts from `item`. */
export function SqlDrawer({ item, options, onClose, onSaved }: Props) {
  const t = useT();
  const toTitle = useTitle();
  const api = useSqlApi();
  const [form] = Form.useForm<SqlValues>();
  const [isSaving, setSaving] = useState(false);
  const [result, setResult] = useState<RunState>();
  const isChart = !!item?.isChart;

  const save = async (values: SqlValues) => {
    setSaving(true);
    try {
      if (!item) {
        await api.create({ ...values, uid: values.uid || undefined });
      } else {
        const changes: SqlValues = {};
        if ((values.title ?? '') !== (item.title ?? '')) changes.title = values.title ?? '';
        if (!isChart) {
          if (values.sql !== item.sql) changes.sql = values.sql;
          if (values.dataSourceKey !== (item.dataSourceKey ?? undefined)) changes.dataSourceKey = values.dataSourceKey;
          if (changes.sql !== undefined || changes.dataSourceKey !== undefined) {
            changes.previous = { sql: item.sql, dataSourceKey: item.dataSourceKey };
          }
        }
        if (Object.keys(changes).length) await api.update(item.uid, changes);
      }
      onSaved();
    } catch {
      // The client has already shown the message. The form keeps what was entered.
      setSaving(false);
    }
  };

  const run = async () => {
    setResult({ status: 'running' });
    try {
      const sql: string = form.getFieldValue('sql') ?? item?.sql ?? '';
      const rows = await api.run(sql, form.getFieldValue('dataSourceKey') ?? item?.dataSourceKey ?? undefined);
      setResult({ status: 'done', rows: Array.isArray(rows) ? rows : [] });
    } catch (error) {
      const { response, message } = error as Error & { response?: { data?: { errors?: { message: string }[] } } };
      setResult({ status: 'failed', message: response?.data?.errors?.[0]?.message ?? message });
    }
  };

  return (
    <Drawer
      open
      title={item ? t(isChart ? 'SQL of a chart' : 'Edit SQL') : t('Add SQL')}
      width="min(760px, 100vw)"
      onClose={onClose}
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>{t('Cancel')}</Button>
          <Button disabled={!options?.canEdit} type="primary" loading={isSaving} onClick={form.submit}>
            {t('Save')}
          </Button>
        </Space>
      }
    >
      <Form<SqlValues>
        form={form}
        disabled={!options?.canEdit}
        layout="vertical"
        onFinish={save}
        initialValues={{
          title: item?.title ?? undefined,
          dataSourceKey: item ? item.dataSourceKey ?? undefined : 'main',
          sql: item?.sql,
        }}
      >
        {item ? (
          <Alert
            showIcon
            type={isChart ? 'info' : 'warning'}
            style={{ marginBottom: 16 }}
            message={
              isChart
                ? t(
                    'You can rename this query here. Saving the chart SQL again can replace the name with the chart title.',
                  )
                : t(
                    'Scripts that call ctx.sql.save can replace the query. They only change its name if they pass a title.',
                  )
            }
          />
        ) : null}
        <Form.Item name="title" label={t('Title')}>
          <Input maxLength={SQL_TITLE_MAX_LENGTH} />
        </Form.Item>
        {item ? (
          <Form.Item label="UID">
            <Typography.Text copyable>{item.uid}</Typography.Text>
          </Form.Item>
        ) : (
          <Form.Item
            name="uid"
            label="UID"
            extra={t("The code runs the SQL with ctx.sql.runById('UID'). Leave it empty to generate one.")}
            rules={[{ pattern: /^[\w-]{1,100}$/, message: t('A UID consists of letters, digits, "_" and "-"') }]}
          >
            <Input />
          </Form.Item>
        )}
        {isChart ? null : (
          <Form.Item name="dataSourceKey" label={t('Data source')}>
            <Select
              placeholder={t('Chosen by the code, otherwise the main data source')}
              options={options?.dataSources.map(({ value, label }) => ({ value, label: toTitle(label) }))}
            />
          </Form.Item>
        )}
        {isChart ? (
          <Form.Item label="SQL">
            <Input.TextArea
              readOnly
              value={item.sql}
              aria-label="SQL"
              autoSize={{ minRows: 6, maxRows: 20 }}
              style={MONOSPACE}
            />
          </Form.Item>
        ) : (
          <Form.Item name="sql" label="SQL" rules={[{ required: true, whitespace: true }]}>
            <Input.TextArea spellCheck={false} autoSize={{ minRows: 6, maxRows: 20 }} style={MONOSPACE} />
          </Form.Item>
        )}
      </Form>
      {options?.canRun && !isChart && (
        <Space align="center" wrap>
          <Button loading={result?.status === 'running'} onClick={run}>
            {t('Test run')}
          </Button>
          <Typography.Text type="secondary">
            {t('It really runs, with your user and role as variables. Statements that change data change it.')}
          </Typography.Text>
        </Space>
      )}
      <RunResult result={result} />
    </Drawer>
  );
}

const MONOSPACE = { fontFamily: 'monospace' };
