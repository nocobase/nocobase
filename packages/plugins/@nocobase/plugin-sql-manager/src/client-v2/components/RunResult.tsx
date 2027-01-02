/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Alert, Table } from 'antd';
import React from 'react';
import { useT } from '../locale';

const MAX_ROWS = 20;

type Row = { key: number; values: Record<string, unknown> };

export type RunState =
  | { status: 'running' }
  | { status: 'done'; rows: Record<string, unknown>[] }
  | { status: 'failed'; message: string };

const toText = (value: unknown) =>
  value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value);

export function RunResult({ result }: { result?: RunState }) {
  const t = useT();
  if (!result || result.status === 'running') {
    return null;
  }
  if (result.status === 'failed') {
    return <Alert showIcon type="error" style={{ marginTop: 12 }} message={result.message} />;
  }
  const rows = result.rows.slice(0, MAX_ROWS);
  return (
    <Table<Row>
      size="small"
      style={{ marginTop: 12 }}
      scroll={{ x: 'max-content' }}
      pagination={false}
      dataSource={rows.map((values, index) => ({ key: index, values }))}
      columns={Object.keys(rows[0] ?? {}).map((name) => ({
        title: name,
        key: name,
        render: (_: unknown, { values }: Row) => toText(values[name]),
      }))}
      footer={() =>
        result.rows.length > MAX_ROWS
          ? t('{{count}} rows, the first {{shown}} are shown', { count: result.rows.length, shown: MAX_ROWS })
          : t('{{count}} rows', { count: result.rows.length })
      }
    />
  );
}
