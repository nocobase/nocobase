/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Typography } from 'antd';
import React from 'react';
import type { SavedSql } from '../../common/types';

export function SqlName({ item }: { item: SavedSql }) {
  return (
    <div>
      {item.title ? <div style={{ overflowWrap: 'anywhere' }}>{item.title}</div> : null}
      <Typography.Text type={item.title ? 'secondary' : undefined} copyable style={{ overflowWrap: 'anywhere' }}>
        {item.uid}
      </Typography.Text>
    </div>
  );
}

export function SqlText({ sql }: { sql: string }) {
  return (
    <Typography.Text
      ellipsis={{ tooltip: { title: sql, styles: { root: { maxWidth: 600, whiteSpace: 'pre-wrap' } } } }}
      style={{ fontFamily: 'monospace', width: '100%' }}
    >
      {sql}
    </Typography.Text>
  );
}
