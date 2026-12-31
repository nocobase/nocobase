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
import { SESSION_HEADER } from '../common/constants';
import type {
  AdminFields,
  AdminForm,
  AdminTargets,
  Confirmations,
  ErrorCode,
  FieldErrorCode,
  FieldOption,
  OpenResult,
  SubmitResult,
  UploadResult,
  VisitorLocale,
} from '../common/types';

type ErrorBody = { errors?: { code?: ErrorCode; fields?: Record<string, FieldErrorCode> }[] };

/** NETWORK also covers answers that this plugin did not produce, such as an error page of a proxy. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | 'NETWORK',
    readonly fields: Record<string, FieldErrorCode> = {},
  ) {
    super(code);
    this.name = 'ApiError';
  }

  static from(body: unknown) {
    const error = (body as ErrorBody | undefined)?.errors?.[0];
    return new ApiError(error?.code && /^[A-Z_]+$/.test(error.code) ? error.code : 'NETWORK', error?.fields);
  }
}

/** The page has already dealt with the failure. The form keeps what was filled in and says nothing. */
export class HandledError extends Error {}

export type AccessValues = {
  enabled?: boolean;
  password?: string | null;
  sessionMinutes?: number;
  ipHourlyLimit?: number;
  formHourlyLimit?: number;
  endSessions?: boolean;
};

export type AdminApi = ReturnType<typeof createAdminApi>;
type AppLike = ReturnType<typeof useApp>;

function createAdminApi(app: AppLike) {
  async function request<T>(action: string, options: { data?: unknown; params?: Record<string, unknown> } = {}) {
    try {
      const response = await app.apiClient.request({
        url: `publicFormsV2:${action}`,
        method: options.data === undefined ? 'get' : 'post',
        data: options.data,
        params: options.params,
        skipNotify: true,
      });
      return response.data as { data: T; meta?: { count: number } };
    } catch (error) {
      throw ApiError.from((error as { response?: { data?: unknown } }).response?.data);
    }
  }
  const one = async <T>(action: string, options?: Parameters<typeof request>[1]) =>
    (await request<T>(action, options)).data;

  return {
    async list(page: number, pageSize: number) {
      const { data, meta } = await request<AdminForm[]>('list', { params: { page, pageSize } });
      return { forms: data, total: meta?.count ?? data.length };
    },
    get: (key: string) => one<AdminForm>(`get/${key}`),
    create: (values: { title: string; dataSource: string; collection: string }) =>
      one<AdminForm>('create', { data: values }),
    rename: (key: string, title: string) => one<AdminForm>(`rename/${key}`, { data: { title } }),
    destroy: (keys: string[]) => one('destroy', { data: {}, params: { filterByTk: keys } }),
    /** `revision` stands for the configuration that was looked at. If it has changed since, nothing is published. */
    publish: (key: string, revision: string, confirmed: Confirmations) =>
      one<AdminForm>(`publish/${key}`, { data: { revision, ...confirmed } }),
    saveAccess: (key: string, values: AccessValues) => one<AdminForm>(`saveAccess/${key}`, { data: values }),
    targets: () => one<AdminTargets>('targets'),
    fields: (key: string) => one<AdminFields>(`fields/${key}`),
  };
}

export function useAdminApi() {
  const app = useApp();
  return useMemo(() => createAdminApi(app), [app]);
}

export type VisitorApi = ReturnType<typeof createVisitorApi>;

/** Requests of a visitor never carry the identity of somebody who is signed in with the same browser. */
export function createVisitorApi(app: AppLike, key: string) {
  let session = '';

  async function request<T>(action: string, query: Record<string, string> = {}, body?: object): Promise<T> {
    const headers: Record<string, string> = { ...app.apiClient.getHeaders(), Accept: 'application/json' };
    for (const name of ['Authorization', 'X-Role', 'X-Authenticator']) {
      delete headers[name];
    }
    if (session) {
      headers[SESSION_HEADER] = session;
    }
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    const search = new URLSearchParams(query).toString();
    const url = app.getApiUrl(`publicFormsV2Access:${action}/${encodeURIComponent(key)}${search ? `?${search}` : ''}`);
    let response: Response;
    let result: unknown;
    try {
      response = await fetch(url, {
        method: body ? 'POST' : 'GET',
        headers,
        credentials: 'omit',
        cache: 'no-store',
        body: body instanceof FormData ? body : body && JSON.stringify(body),
      });
      result = await response.json();
    } catch {
      throw new ApiError('NETWORK');
    }
    if (!response.ok) {
      throw ApiError.from(result);
    }
    return (result as { data: T }).data;
  }

  const remember = (result: OpenResult) => {
    session = result.status === 'open' ? result.session : '';
    return result;
  };

  return {
    /** The browser sends its languages with every request. */
    locale: (current: string) => request<VisitorLocale>('locale', { current }),
    open: async () => remember(await request<OpenResult>('open')),
    unlock: async (password: string) => remember(await request<OpenResult>('unlock', {}, { password })),
    options: (field: string, search: string, page: number) =>
      request<FieldOption[]>('options', { field, search, page: String(page) }),
    upload(field: string, file: File) {
      const body = new FormData();
      body.append('file', file);
      return request<UploadResult>('upload', { field }, body);
    },
    submit: (version: number, values: Record<string, unknown>) =>
      request<SubmitResult>('submit', {}, { version, values }),
  };
}
