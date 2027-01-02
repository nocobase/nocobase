/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Space, Tag } from 'antd';
import React from 'react';
import type { SavedSql, SqlOptions } from '../../common/types';
import { useT, useTitle } from '../locale';

export function Access({ item, options }: { item: SavedSql; options?: SqlOptions }) {
  const t = useT();
  const toTitle = useTitle();
  if (!item.roles.length) {
    return <Tag color="warning">{t('No role')}</Tag>;
  }
  const titles = new Map(options?.roles.map(({ value, label }) => [value, toTitle(label)]));
  return (
    <Space size={[4, 4]} wrap>
      {item.roles.map((role) => (
        <Tag key={role} style={{ marginInlineEnd: 0 }}>
          {titles.get(role) ?? role}
        </Tag>
      ))}
    </Space>
  );
}
