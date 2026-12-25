/**
 * The scheduler API as the settings page reads it: `/api/scheduler/...` through the application's API client, and
 * small loader hooks that keep the latest answer and its error. The shapes are the server's, from `shared/types.ts`.
 */
import { useApiClient } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';

import type {
  OccurrencePageMeta,
  OccurrenceStatus,
  OccurrenceView,
  ScheduleDetailView,
  ScheduleListMeta,
  ScheduleRunReceipt,
  ScheduleTriggerType,
  ScheduleView,
  ScheduleVisibility,
  SchedulerConfigChange,
  SchedulerConfigUpdate,
} from '../../shared/types.js';

export type {
  OccurrenceStatus,
  OccurrenceView,
  ScheduleCounts,
  ScheduleDetailView,
  ScheduleLastRun,
  ScheduleListMeta,
  ScheduleRunReceipt,
  ScheduleTriggerType,
  ScheduleView,
  ScheduleVisibility,
  SchedulerConfigChange,
  SchedulerConfigUpdate,
  SchedulerJobsView,
  SchedulerQueueView,
  SchedulerSettingField,
  SchedulerSettingView,
  SchedulerSettingsView,
} from '../../shared/types.js';

export interface SchedulesAnswer {
  readonly schedules: readonly ScheduleView[];
  readonly meta: ScheduleListMeta;
}

export interface OccurrencePage {
  readonly items: readonly OccurrenceView[];
  readonly nextPageToken?: string;
}

/** What a history is narrowed to; every field is optional. */
export interface OccurrenceFilters {
  readonly scheduleId?: string;
  readonly statuses?: readonly OccurrenceStatus[];
  readonly triggerType?: ScheduleTriggerType;
  readonly from?: string;
  readonly to?: string;
}

/** The largest page the API serves. */
const PAGE_SIZE = 100;
const HISTORY_PAGE_SIZE = 20;

type Query = Record<
  string,
  string | number | boolean | readonly string[] | undefined
>;

export interface SchedulerApi {
  /** Every Schedule of the application, with the counts and the jobs configuration they run on. */
  listSchedules(visibility?: ScheduleVisibility): Promise<SchedulesAnswer>;
  getSchedule(id: string): Promise<ScheduleDetailView>;
  listScheduleOccurrences(
    id: string,
    filters: OccurrenceFilters,
    pageToken?: string,
  ): Promise<OccurrencePage>;
  listOccurrences(
    filters: OccurrenceFilters,
    pageToken?: string,
  ): Promise<OccurrencePage>;
  setEnabled(id: string, enabled: boolean): Promise<ScheduleView>;
  runNow(id: string): Promise<ScheduleRunReceipt>;
  retry(occurrenceId: string): Promise<ScheduleRunReceipt>;
  updateConfig(update: SchedulerConfigUpdate): Promise<SchedulerConfigChange>;
}

function historyQuery(filters: OccurrenceFilters, pageToken?: string): Query {
  return {
    pageSize: HISTORY_PAGE_SIZE,
    pageToken,
    status: filters.statuses?.length ? filters.statuses : undefined,
    triggerType: filters.triggerType,
    from: filters.from,
    to: filters.to,
  };
}

export function useSchedulerApi(): SchedulerApi {
  const client = useApiClient();
  return useMemo(() => {
    const list = async <T, M>(path: string, query: Query) =>
      client.request<{ data: T[]; meta: M }>({
        path: `scheduler/${path}`,
        query,
      });
    const post = async <T>(path: string) =>
      (
        await client.request<{ data: T }>({
          path: `scheduler/${path}`,
          method: 'POST',
        })
      ).data;
    return {
      async listSchedules(visibility) {
        // The first page says how many there are; the rest are fetched together, not one after another.
        const first = await list<ScheduleView, ScheduleListMeta>('schedules', {
          page: 1,
          pageSize: PAGE_SIZE,
          visibility,
        });
        const pages = Math.ceil(first.meta.total / PAGE_SIZE);
        const rest = await Promise.all(
          Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
            list<ScheduleView, ScheduleListMeta>('schedules', {
              page: index + 2,
              pageSize: PAGE_SIZE,
              visibility,
            }),
          ),
        );
        return {
          schedules: [first, ...rest].flatMap((page) => page.data),
          meta: first.meta,
        };
      },
      async getSchedule(id) {
        const response = await client.request<{ data: ScheduleDetailView }>({
          path: `scheduler/schedules/${encodeURIComponent(id)}`,
        });
        return response.data;
      },
      async listScheduleOccurrences(id, filters, pageToken) {
        return pageOf(
          await list<OccurrenceView, OccurrencePageMeta>(
            `schedules/${encodeURIComponent(id)}/occurrences`,
            historyQuery(filters, pageToken),
          ),
        );
      },
      async listOccurrences(filters, pageToken) {
        return pageOf(
          await list<OccurrenceView, OccurrencePageMeta>('occurrences', {
            ...historyQuery(filters, pageToken),
            scheduleId: filters.scheduleId,
          }),
        );
      },
      setEnabled: (id, enabled) =>
        post<ScheduleView>(
          `schedules/${encodeURIComponent(id)}/${enabled ? 'enable' : 'disable'}`,
        ),
      runNow: (id) =>
        post<ScheduleRunReceipt>(`schedules/${encodeURIComponent(id)}/run`),
      retry: (occurrenceId) =>
        post<ScheduleRunReceipt>(
          `occurrences/${encodeURIComponent(occurrenceId)}/retry`,
        ),
      async updateConfig(update) {
        const response = await client.request<{ data: SchedulerConfigChange }>({
          path: 'scheduler/config',
          method: 'PATCH',
          json: update,
        });
        return response.data;
      },
    } satisfies SchedulerApi;
  }, [client]);
}

function pageOf(response: {
  data: OccurrenceView[];
  meta?: OccurrencePageMeta;
}): OccurrencePage {
  return {
    items: response.data,
    ...(response.meta?.nextPageToken
      ? { nextPageToken: response.meta.nextPageToken }
      : {}),
  };
}

/** The `reason` of the server's standard error body, as `ApiClientError` exposes it. */
export function errorReason(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'reason' in error) {
    const { reason } = error as { reason?: unknown };
    return typeof reason === 'string' ? reason : undefined;
  }
  return undefined;
}

export interface Loaded<T> {
  readonly data: T | undefined;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

/**
 * Loads with `load`, again whenever `key` or the interface language changes or `reload` is called; answers for an older
 * key or language are dropped. A reload keeps the previous answer on screen until the new one arrives.
 *
 * The server translates task titles and descriptions. A language switch saves the language on the server before the
 * interface changes, so a load started by the change is answered in the new language.
 */
export function useLoad<T>(load: () => Promise<T>, key: string): Loaded<T> {
  const { locale } = useLocale();
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    readonly base: string;
    readonly token: string;
    readonly data?: T;
    readonly error?: unknown;
  }>({ base: '', token: '' });
  const fetchLatest = useEffectEvent(() => load());
  const base = `${key}#${locale}`;
  const token = `${base}#${tick}`;
  useEffect(() => {
    let active = true;
    fetchLatest().then(
      (data) => {
        if (active) setState({ base, token, data });
      },
      (reason: unknown) => {
        if (active)
          setState((previous) => ({
            base,
            token,
            data: previous.data,
            error: reason ?? new Error('Request failed.'),
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [base, token]);
  const reload = useCallback(() => setTick((value) => value + 1), []);
  return {
    data: state.data,
    // The failure stays while the same request is sent again.
    error: state.base === base ? state.error : undefined,
    loading: state.token !== token,
    reload,
  };
}

export interface PagedOccurrences {
  readonly items: readonly OccurrenceView[];
  readonly loading: boolean;
  readonly error: unknown;
  readonly hasMore: boolean;
  readonly more: () => void;
  readonly reload: () => void;
}

/**
 * A history read page by page: the first page loads with `key`, `more()` appends the next by its cursor. Changing
 * `key` or the interface language starts over, as in `useLoad`; an answer for an older one is dropped.
 */
export function usePagedOccurrences(
  load: (pageToken?: string) => Promise<OccurrencePage>,
  key: string,
): PagedOccurrences {
  const { locale } = useLocale();
  const [state, setState] = useState<{
    readonly base: string;
    readonly key: string;
    readonly items: readonly OccurrenceView[];
    readonly nextPageToken?: string;
    readonly loading: boolean;
    readonly error?: unknown;
  }>({ base: '', key: '', items: [], loading: true });
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  const base = `${key}#${locale}`;
  const token = `${base}#${tick}`;
  const received = (
    current: { readonly base: string; readonly key: string },
    page: OccurrencePage,
    previous: readonly OccurrenceView[],
  ) => ({
    ...current,
    items: [...previous, ...page.items],
    loading: false,
    ...(page.nextPageToken ? { nextPageToken: page.nextPageToken } : {}),
  });
  useEffect(() => {
    let active = true;
    loadRef.current().then(
      (page) => {
        if (active) setState(received({ base, key: token }, page, []));
      },
      (error: unknown) => {
        if (active)
          setState({ base, key: token, items: [], loading: false, error });
      },
    );
    return () => {
      active = false;
    };
  }, [base, token]);
  const current = state.key === token;
  const more = () => {
    const next = state.nextPageToken;
    if (!current || !next || state.loading) return;
    setState((previous) => ({ ...previous, loading: true }));
    loadRef.current(next).then(
      (page) =>
        setState((previous) =>
          previous.key === token
            ? received({ base, key: token }, page, previous.items)
            : previous,
        ),
      (error: unknown) =>
        setState((previous) =>
          previous.key === token
            ? { ...previous, loading: false, error }
            : previous,
        ),
    );
  };
  return {
    items: current ? state.items : [],
    loading: !current || state.loading,
    // The failure of a first page stays while the same page is read again.
    error:
      current || (state.base === base && state.items.length === 0)
        ? state.error
        : undefined,
    hasMore: current && state.nextPageToken !== undefined,
    more,
    reload: () => setTick((value) => value + 1),
  };
}
