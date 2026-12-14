/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Table, useResourceActionContext } from '@nocobase/client';
import { useMemoizedFn } from 'ahooks';
import type { TFunction } from 'i18next';
import JSON5 from 'json5';
import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { RoleCollectionRecord } from '../../../client-v2/pages/permissions/types';
import { useRoleCollectionTable } from '../../../client-v2/pages/permissions/useRoleCollectionTable';
import { useDSMTranslation } from '../../locale';

// db2cm marks preset collections synced into the collection manager.
function getCollectionTitle({ title, from }: RoleCollectionRecord, t: TFunction) {
  const value = typeof title === 'string' ? title : '';
  if (from !== 'db2cm') {
    return value;
  }
  const marker = /^{{\s*t\s*\(([\s\S]*)\)\s*}}$/.exec(value.trim());
  if (!marker) {
    return value;
  }
  // Only translate t(key) and t(key, { ns }) so other options are never silently dropped.
  try {
    const args = JSON5.parse<unknown[]>(`[${marker[1]}]`);
    const [key, options] = args;
    if (typeof key !== 'string') {
      return value;
    }
    if (args.length === 1) {
      return t(key);
    }
    if (args.length !== 2 || !options || typeof options !== 'object') {
      return value;
    }
    if (Object.keys(options).length !== 1 || !('ns' in options)) {
      return value;
    }
    const { ns } = options;
    if (typeof ns === 'string' || (Array.isArray(ns) && ns.every((item) => typeof item === 'string'))) {
      return t(key, { ns });
    }
  } catch {
    // Keep unsupported expressions as display text.
  }
  return value;
}

const getTitle = (record: RoleCollectionRecord) => String(record.title ?? '');

export function RoleCollectionsTable() {
  const service = useResourceActionContext();
  const { data } = service;
  const { t } = useTranslation();
  const { t: tDSM } = useDSMTranslation();
  const records = useMemo(
    () => data?.data?.map((record: RoleCollectionRecord) => ({ ...record, title: getCollectionTitle(record, t) })),
    [data, t],
  );
  const { toolbar, rows, pagination } = useRoleCollectionTable(records, tDSM, getTitle);

  // Keep Table.Void's isolated form and route its page changes to the filtered list.
  function useDataSource({ onSuccess }: { onSuccess: (result: { data: RoleCollectionRecord[] }) => void }) {
    const update = useMemoizedFn(onSuccess);
    const pageRows = rows;
    useEffect(() => {
      update({ data: pageRows });
    }, [update, pageRows]);
    return {
      ...service,
      data: { data: pageRows },
      run: ({ page, pageSize }: { page: number; pageSize: number }) => pagination.onChange(page, pageSize),
    };
  }

  return (
    <>
      {toolbar}
      <Table.Void rowKey="name" useDataSource={useDataSource} pagination={pagination} />
    </>
  );
}
