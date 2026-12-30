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
  RunResult,
} from '../../shared/contracts.js';
import type {
  DepartmentChoiceInput,
  IgnoredItem,
  ItemKind,
  ItemResult,
  ListMeta,
  NoteCode,
  PreviewSummary,
  RunItem,
  RunItemListMeta,
  RunReview,
  RunSource,
  RunSummary,
  RunView,
  UserChoice,
} from '../../shared/runs.js';

export interface SourcePage {
  readonly data: readonly SourceSummary[];
  readonly meta: SourceListMeta;
}

export interface SourceTypePage {
  readonly data: readonly SourceTypeView[];
  readonly meta: SourceTypeListMeta;
}

/** What was chosen, without what is ignored this time. */
export interface ReviewChoices {
  readonly departments: readonly DepartmentChoiceInput[];
  readonly users: readonly UserChoice[];
}

export interface RunItemsQuery {
  /** The preview being shown; not needed once the sync has finished. */
  readonly planVersion?: string;
  /** Users unless told otherwise. Departments come all at once. */
  readonly kind?: ItemKind;
  readonly result?: ItemResult;
  readonly note?: NoteCode;
  readonly q?: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface RunsQuery {
  readonly sourceId?: string;
  readonly result?: readonly RunResult[];
  readonly orderBy?: 'startedAt' | 'startedAt desc';
  readonly page: number;
  readonly pageSize: number;
}

export interface Page<T, Meta = ListMeta> {
  readonly data: readonly T[];
  readonly meta: Meta;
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
  ignoredItems(
    sourceId: string,
    query: { page: number; pageSize: number },
  ): Promise<Page<IgnoredItem>>;
  restoreIgnored(
    sourceId: string,
    kind: ItemKind,
    externalIds: readonly string[],
  ): Promise<void>;
  startSync(sourceId: string): Promise<{ readonly runId: string }>;
  run(id: string): Promise<RunView>;
  review(runId: string): Promise<RunReview>;
  /** Whether the choices about departments can be made; nothing is saved. */
  checkReview(
    runId: string,
    departments: readonly DepartmentChoiceInput[],
  ): Promise<void>;
  preview(runId: string, choices: ReviewChoices): Promise<PreviewSummary>;
  runItems(
    runId: string,
    query: RunItemsQuery,
  ): Promise<Page<RunItem, RunItemListMeta>>;
  confirmRun(runId: string, planVersion: string): Promise<void>;
  cancelRun(runId: string): Promise<void>;
  /** Ends a sync whose writing stopped; one that goes on stays as it is. */
  settleRun(runId: string): Promise<RunView>;
  runs(query: RunsQuery): Promise<Page<RunSummary>>;
  runSources(): Promise<readonly RunSource[]>;
}

/** Leaves out what was not asked for. */
function queryOf(
  values: Readonly<Record<string, string | number | undefined>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).flatMap(([key, value]) =>
      value === undefined || value === '' ? [] : [[key, String(value)]],
    ),
  );
}

export function createUserSyncApi(api: ApiClient): UserSyncApi {
  const data = async <T>(
    request: Parameters<ApiClient['request']>[0],
  ): Promise<T> => (await api.request<{ data: T }>(request)).data;
  const source = (id: string) => `userSync/sources/${encodeURIComponent(id)}`;
  const run = (id: string) => `userSync/runs/${encodeURIComponent(id)}`;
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
    ignoredItems: (sourceId, query) =>
      api.request({
        path: `${source(sourceId)}/ignoredItems`,
        query: queryOf(query),
      }),
    restoreIgnored: async (sourceId, kind, externalIds) => {
      await api.request({
        path: `${source(sourceId)}/restoreIgnored`,
        method: 'POST',
        json: { kind, externalIds },
      });
    },
    startSync: (sourceId) =>
      data({ path: `${source(sourceId)}/startSync`, method: 'POST' }),
    run: (id) => data({ path: run(id) }),
    review: (runId) => data({ path: `${run(runId)}/review` }),
    checkReview: async (runId, departments) => {
      await api.request({
        path: `${run(runId)}/checkReview`,
        method: 'POST',
        json: { departments },
      });
    },
    preview: (runId, choices) =>
      data({ path: `${run(runId)}/preview`, method: 'POST', json: choices }),
    runItems: (runId, query) =>
      api.request({
        path: `${run(runId)}/items`,
        query: queryOf({ kind: 'user', ...query }),
      }),
    confirmRun: async (runId, planVersion) => {
      await api.request({
        path: `${run(runId)}/confirm`,
        method: 'POST',
        json: { planVersion },
      });
    },
    cancelRun: async (runId) => {
      await api.request({ path: `${run(runId)}/cancel`, method: 'POST' });
    },
    settleRun: (runId) =>
      data({ path: `${run(runId)}/settleInterrupted`, method: 'POST' }),
    runs: ({ result, ...query }) =>
      api.request({
        path: 'userSync/runs',
        query: queryOf({ ...query, result: result?.join(',') }),
      }),
    runSources: () => data({ path: 'userSync/runSources' }),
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

/**
 * Whether a list has to say that it loads: it has nothing to show for its query, or tries again after a failure. What
 * it shows is otherwise read again silently.
 */
export function showsLoading({
  data,
  error,
  loading,
}: Loaded<unknown>): boolean {
  return loading && (data === undefined || error !== undefined);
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
