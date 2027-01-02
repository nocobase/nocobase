/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useApp } from '@nocobase/client-v2';
import { useMemo } from 'react';
import type { SavedSql, SqlOptions } from '../common/types';

export type ListParams = {
  page: number;
  pageSize: number;
  search?: string;
};

type AppLike = ReturnType<typeof useApp>;

/** The client shows the message of a failed request by itself. */
function createApi(app: AppLike) {
  async function request<T>(action: string, params: object = {}, data?: object) {
    const response = await app.apiClient.request({
      url: `sqlManager:${action}`,
      method: data ? 'post' : 'get',
      params,
      data,
    });
    return response.data as { data: T; meta?: { count: number } };
  }

  return {
    async list(params: ListParams) {
      const { data, meta } = await request<SavedSql[]>('list', params);
      return { items: data, total: meta?.count ?? data.length };
    },
    options: async () => (await request<SqlOptions>('options')).data,
    rename: (uid: string, title: string) => request('update', { filterByTk: uid }, { title }),
    destroy: (uids: string[]) => request('destroy', { filterByTk: uids }, { confirmed: true }),
  };
}

export function useSqlApi() {
  const app = useApp();
  return useMemo(() => createApi(app), [app]);
}
