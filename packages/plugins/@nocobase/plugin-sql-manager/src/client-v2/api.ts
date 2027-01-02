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
import type { SavedSql, SqlOptions, SqlValues } from '../common/types';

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
    create: (values: SqlValues) => request('create', {}, values),
    update: (uid: string, values: SqlValues) => request('update', { filterByTk: uid }, values),
    destroy: (uids: string[]) => request('destroy', { filterByTk: uids }, {}),
    /** Runs the text with the variables of the current user, without saving it. */
    run: (sql: string, dataSourceKey?: string): Promise<unknown> =>
      app.flowEngine.context.sql.run(sql, { type: 'selectRows', dataSourceKey }),
  };
}

export function useSqlApi() {
  const app = useApp();
  return useMemo(() => createApi(app), [app]);
}
