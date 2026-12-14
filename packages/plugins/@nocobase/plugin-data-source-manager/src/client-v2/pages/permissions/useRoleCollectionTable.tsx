/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SearchOutlined } from '@ant-design/icons';
import { Flex, Input, Radio, theme } from 'antd';
import React, { useMemo, useState } from 'react';
import type { RoleCollectionRecord } from './types';

export const COLLECTION_ACTION_PERMISSION_PAGE_SIZE = 20;

export function useRoleCollectionTable(
  records: RoleCollectionRecord[] | undefined,
  t: (key: string) => string,
  getTitle: (record: RoleCollectionRecord) => string,
) {
  const { token } = theme.useToken();
  const [search, setSearch] = useState('');
  const [policy, setPolicy] = useState<'all' | 'strategy' | 'resourceAction'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(COLLECTION_ACTION_PERMISSION_PAGE_SIZE);
  const keyword = search.trim().toLowerCase();
  // The permissions endpoint returns the full collection list, including the policy for each row.
  const filtered = useMemo(
    () =>
      (records || []).filter((record) => {
        if (policy !== 'all' && (record.usingConfig ?? 'strategy') !== policy) {
          return false;
        }
        return (
          !keyword || record.name.toLowerCase().includes(keyword) || getTitle(record).toLowerCase().includes(keyword)
        );
      }),
    [records, policy, keyword, getTitle],
  );
  // Saving a policy change can remove the last matching collection on the current page.
  const current = Math.min(page, Math.ceil(filtered.length / pageSize) || 1);
  const rows = useMemo(
    () => filtered.slice((current - 1) * pageSize, current * pageSize),
    [filtered, current, pageSize],
  );
  const placeholder = t('Search by collection name or display name');

  return {
    toolbar: (
      <Flex wrap gap="small" align="center" style={{ marginBottom: token.marginSM, flexShrink: 0 }}>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder={placeholder}
          aria-label={placeholder}
          style={{ width: 320, maxWidth: '100%' }}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <div role="radiogroup" aria-label={t('Permission policy')}>
          <Radio.Group
            value={policy}
            optionType="button"
            options={[
              { label: t('All'), value: 'all' },
              { label: t('General'), value: 'strategy' },
              { label: t('Individual'), value: 'resourceAction' },
            ]}
            onChange={(event) => {
              setPolicy(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </Flex>
    ),
    rows,
    pagination: {
      current,
      pageSize,
      total: filtered.length,
      onChange(nextPage: number, nextPageSize: number) {
        setPage(nextPage);
        setPageSize(nextPageSize);
      },
    },
  };
}
