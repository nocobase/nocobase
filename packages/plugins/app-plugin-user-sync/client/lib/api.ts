import { useApiClient, type ApiClient } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';

import type {
  DefaultsPreview,
  ParentDepartment,
  SettingValues,
  SourceChange,
  SourceDetail,
  SourceInput,
  SourceListMeta,
  SourceOrder,
  SourceSummary,
  SourceTypeListMeta,
  SourceTypeView,
} from '../../shared/contracts.js';

export interface SourcePage {
  readonly data: readonly SourceSummary[];
  readonly meta: SourceListMeta;
}

export interface SourceTypePage {
  readonly data: readonly SourceTypeView[];
  readonly meta: SourceTypeListMeta;
}

/** The `/api/userSync` calls of the pages. */
export interface UserSyncApi {
  sources(query: {
    page: number;
    pageSize: number;
    orderBy?: SourceOrder;
  }): Promise<SourcePage>;
  source(id: string): Promise<SourceDetail>;
  createSource(input: SourceInput): Promise<SourceDetail>;
  updateSource(id: string, change: SourceChange): Promise<SourceDetail>;
  deleteSource(id: string): Promise<void>;
  testConnection(input: {
    sourceType: string;
    connection: SettingValues;
    sourceId?: string;
  }): Promise<void>;
  sourceTypes(): Promise<SourceTypePage>;
  previewDefaults(
    type: string,
    input: {
      authenticator?: string;
      connection?: SettingValues;
      sourceId?: string;
    },
  ): Promise<DefaultsPreview>;
  parentDepartments(sourceId?: string): Promise<readonly ParentDepartment[]>;
}

export function createUserSyncApi(api: ApiClient): UserSyncApi {
  const data = async <T>(
    request: Parameters<ApiClient['request']>[0],
  ): Promise<T> => (await api.request<{ data: T }>(request)).data;
  const source = (id: string) => `userSync/sources/${encodeURIComponent(id)}`;
  return {
    sources: ({ page, pageSize, orderBy }) =>
      api.request<SourcePage>({
        path: 'userSync/sources',
        query: {
          page: String(page),
          pageSize: String(pageSize),
          ...(orderBy ? { orderBy } : {}),
        },
      }),
    source: (id) => data({ path: source(id) }),
    createSource: (input) =>
      data({ path: 'userSync/sources', method: 'POST', json: input }),
    updateSource: (id, change) =>
      data({ path: source(id), method: 'PATCH', json: change }),
    deleteSource: async (id) => {
      await api.request({ path: source(id), method: 'DELETE' });
    },
    testConnection: async (input) => {
      await api.request({
        path: 'userSync/sources/testConnection',
        method: 'POST',
        json: input,
      });
    },
    sourceTypes: () =>
      api.request<SourceTypePage>({ path: 'userSync/sourceTypes' }),
    previewDefaults: (type, input) =>
      data({
        path: `userSync/sourceTypes/${encodeURIComponent(type)}/previewDefaults`,
        method: 'POST',
        json: input,
      }),
    parentDepartments: (sourceId) =>
      data({
        path: 'userSync/parentDepartments',
        ...(sourceId ? { query: { sourceId } } : {}),
      }),
  };
}

export function useUserSyncApi(): UserSyncApi {
  const api = useApiClient();
  return useMemo(() => createUserSyncApi(api), [api]);
}

export interface Loaded<T> {
  /** The last answer for this key, kept while it is read again and when that fails. */
  readonly data?: T;
  readonly error?: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

/** Loads `load()` whenever `key` changes or `reload()` runs, dropping answers that arrive too late. */
export function useLoad<T>(
  load: () => Promise<T>,
  key: string,
  enabled = true,
): Loaded<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    readonly token: string;
    readonly key: string;
    readonly data?: T;
    readonly error?: unknown;
  }>({ token: '', key: '' });
  const fetchLatest = useEffectEvent(() => load());
  const token = `${key}#${tick}`;
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchLatest().then(
      (data) => {
        if (active) setState({ token, key, data });
      },
      (reason: unknown) => {
        if (active)
          setState((last) => ({
            token,
            key,
            data: last.key === key ? last.data : undefined,
            error: reason ?? new Error('Request failed.'),
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [token, key, enabled]);
  const reload = useCallback(() => setTick((value) => value + 1), []);
  const current = state.key === key ? state : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: enabled && state.token !== token,
    reload,
  };
}
