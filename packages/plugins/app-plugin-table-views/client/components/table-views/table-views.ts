import {
  ApiClientError,
  useApiClient,
  useSubmission,
  type ApiClient,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import type {
  OnChangeFn,
  PaginationState,
  SortingState,
} from '@tanstack/react-table';
import {
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'react-router';

import { toCsv } from '../../lib/csv.js';
import { TABLE_VIEWS_NS } from '../../locales/namespace.js';
import { settingsWritesOf, type SettingsWrite } from './settings-writes.js';
import { TableSettingsToolbar } from './toolbar.js';

import {
  MAX_COLUMN_WIDTH,
  MAX_SEARCH_LENGTH,
  MAX_TEMPORARY_FILTERS,
  MIN_COLUMN_WIDTH,
  TABLE_VIEW_PAGE_SIZES,
  allowedViewConfig,
  checkViewQuery,
  dayBound,
  fieldFilterOps,
  formatOrderBy,
  formatViewFilters,
  frozenCount,
  isDateOnly,
  parseOrderBy,
  resolveViewFilters,
  searchFields,
  systemViewConfig,
  type TableSource,
  type TableView,
  type TableViewConfig,
  type TableViewFilter,
  type TableViewFilterOp,
  type TableViewSettings,
  type TableViewSort,
} from '../../../shared/table-views.js';

/** One column the settings can show, hide, reorder, rename and size. */
export interface TableViewColumnSpec<TData> {
  /** The column definition's id. */
  readonly id: string;
  /** Its translated name, as the header shows it. */
  readonly label: string;
  /** Hidden by default. */
  readonly hidden?: boolean;
  /** The exported cell; the row's field of the same id when omitted. */
  readonly exportValue?: (row: TData) => unknown;
  /** The translated names of an `enum` field's values, for filters and their tags. */
  readonly options?: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}

/** One page of a list endpoint, as the export reads it. */
export interface TableViewPage {
  readonly data: readonly unknown[];
  readonly meta?: { readonly total?: number; readonly pageSize?: number };
}

/** The query a list endpoint receives: conditions, sort, the search and the page. */
export interface TableViewRequest {
  /** The `filter` parameter: a JSON array, or undefined without conditions. */
  readonly filter?: string;
  /** The `orderBy` parameter, or undefined without sort. */
  readonly orderBy?: string;
  /** The `search` parameter, or undefined without a search. */
  readonly search?: string;
  readonly page: number;
  readonly pageSize: number;
}

/** One write's operation key, kept for a retry of the same write, and its timeout signal. */
export interface TableViewWrite {
  readonly key: string;
  readonly signal?: AbortSignal;
}

/** Where table settings are read and written; `/api/tableViewSettings` and `/api/tableViewDefaults` in the application. */
export interface TableViewStore {
  settings(table: string): Promise<TableViewSettings>;
  saveSettings(
    table: string,
    config: TableViewConfig,
    write: TableViewWrite,
  ): Promise<TableView>;
  resetSettings(
    table: string,
    write: TableViewWrite,
  ): Promise<TableView | null>;
  saveDefault(
    table: string,
    config: TableViewConfig,
    write: TableViewWrite,
  ): Promise<TableView>;
  resetDefault(table: string, write: TableViewWrite): Promise<TableView | null>;
  /** One page of the host's list endpoint, for the export. */
  page(path: string, request: TableViewRequest): Promise<TableViewPage>;
}

export function listQuery(path: string, request: TableViewRequest): string {
  const params = new URLSearchParams();
  params.set('page', String(request.page));
  params.set('pageSize', String(request.pageSize));
  if (request.filter) params.set('filter', request.filter);
  if (request.orderBy) params.set('orderBy', request.orderBy);
  if (request.search) params.set('search', request.search);
  return `${path}${path.includes('?') ? '&' : '?'}${params.toString()}`;
}

/** The store of each API client: every list of the application shares it, and so the settings it already read. */
const apiStores = new WeakMap<ApiClient, TableViewStore>();

/** The application's store, through the signed-in API client. */
export function useApiTableViewStore(): TableViewStore {
  const api = useApiClient();
  let store = apiStores.get(api);
  if (!store) {
    store = createApiTableViewStore(api);
    apiStores.set(api, store);
  }
  return store;
}

function createApiTableViewStore(api: ApiClient): TableViewStore {
  const write = async <T>(
    path: string,
    method: 'PUT' | 'DELETE',
    { key, signal }: TableViewWrite,
    json?: unknown,
  ) =>
    (
      await api.request<{ data: T }>({
        path,
        method,
        headers: { 'Idempotency-Key': key },
        ...(signal ? { signal } : {}),
        ...(json === undefined ? {} : { json }),
      })
    ).data;
  const query = (path: string, table: string) =>
    `${path}?table=${encodeURIComponent(table)}`;
  return {
    settings: async (table) =>
      (
        await api.request<{ data: TableViewSettings }>({
          path: query('tableViewSettings', table),
        })
      ).data,
    saveSettings: (table, config, op) =>
      write('tableViewSettings', 'PUT', op, { table, config }),
    resetSettings: (table, op) =>
      write(query('tableViewSettings', table), 'DELETE', op),
    saveDefault: (table, config, op) =>
      write('tableViewDefaults', 'PUT', op, { table, config }),
    resetDefault: (table, op) =>
      write(query('tableViewDefaults', table), 'DELETE', op),
    page: (path, request) =>
      api.request<TableViewPage>({ path: listQuery(path, request) }),
  };
}

/** Rows per export request. */
const EXPORT_PAGE_SIZE = 100;
/** How long the settings wait after the last change before saving it. */
const SAVE_DELAY_MS = 400;

export interface UseTableViewsOptions<TData> {
  /** The table's declaration, the same one its list endpoint checks. */
  readonly source: TableSource;
  /** The columns the settings can arrange, in their default order. */
  readonly columns: readonly TableViewColumnSpec<TData>[];
  /** The table's own default sort and page size. */
  readonly defaultSort?: readonly TableViewSort[];
  readonly defaultPageSize?: number;
  /** Offer "Export" for the host's list endpoint, which receives the same conditions, search and sort. */
  readonly export?: { readonly path: string; readonly fileName: string };
  /**
   * Offer the table's search box, which the list endpoint receives as `search`. On by default when the table has a
   * field that allows `contains`.
   */
  readonly search?: boolean;
}

export type TableSettingsTab = 'columns' | 'sort' | 'filters' | 'display';
export type TableSettingsSaveState = 'idle' | 'saving' | 'saved' | 'failed';

/** A condition of the table's own filter, as the table shows and the URL keeps it: a day is `YYYY-MM-DD`. */
export interface TemporaryCondition {
  readonly field: string;
  readonly op: Exclude<TableViewFilterOp, 'within'>;
  readonly value: string | number;
}

/** Everything the toolbar, the settings drawer and `DataTable` read and change. */
export interface TableViewsController<TData = unknown> {
  readonly source: TableSource;
  readonly columns: readonly TableViewColumnSpec<TData>[];
  /** The person's settings and the table's default; undefined until they are read. */
  readonly settings: TableViewSettings | undefined;
  readonly loadError: unknown;
  readonly reload: () => void;
  /** The table's own default, from its columns. */
  readonly ownDefault: TableViewConfig;
  /** What the person sees without settings of their own: everyone's default, else the table's own. */
  readonly baseline: TableViewConfig;
  /** The configuration in effect. */
  readonly draft: TableViewConfig;
  /** Whether the person has settings of their own. */
  readonly personalized: boolean;
  /** Changes whenever the settings are replaced from outside the drawer (reset, a new default), for its forms. */
  readonly revision: number;
  readonly canCustomize: boolean;
  readonly canPublish: boolean;
  readonly saveState: TableSettingsSaveState;
  readonly saveError: unknown;
  readonly retrySave: () => void;
  /** Applies a change at once and saves it shortly after, for the person alone. */
  readonly setDraft: (config: TableViewConfig) => void;
  /** Clears the person's settings, so the default applies again. */
  readonly resetToDefault: () => Promise<void>;
  /** Makes the configuration in effect everyone's default; people with settings of their own are not affected. */
  readonly setEveryoneDefault: () => Promise<void>;
  /** Removes everyone's default, so the table's own default applies again. */
  readonly restoreOwnDefault: () => Promise<void>;
  readonly settingsOpen: boolean;
  readonly settingsTab: TableSettingsTab;
  readonly openSettings: (tab?: TableSettingsTab) => void;
  readonly closeSettings: () => void;
  readonly setSettingsTab: (tab: TableSettingsTab) => void;
  /** A header sort that is not part of the settings. */
  readonly temporarySort: readonly TableViewSort[] | undefined;
  /** Downloads every row the table currently shows as CSV, or undefined without an export path. */
  readonly exportCsv: (() => Promise<void>) | undefined;
  /** The display name of a column the settings rename, by column id. */
  readonly labelOf: (id: string) => string | undefined;
  /** A column's own name. */
  readonly nameOf: (id: string) => string;
  /** Shows or hides columns from the table's own header menu. */
  readonly setColumnVisibility: (
    visibility: Readonly<Record<string, boolean>>,
  ) => void;
  /** A width dragged on the table's header, or undefined to fit the content again; undefined without customize. */
  readonly setColumnWidth:
    ((id: string, width: number | undefined) => void) | undefined;
  /** The toolbar's default-range note, Export, Table settings and the drawer. */
  readonly renderToolbar: (options: { readonly phone: boolean }) => {
    readonly start?: ReactNode;
    readonly end?: ReactNode;
  };
}

/** The table's own filter, in the shape `DataTable`'s `conditions` takes. */
export interface TableViewConditions {
  readonly fields: readonly {
    readonly id: string;
    readonly label: string;
    readonly type: 'text' | 'enum' | 'number' | 'date';
    readonly ops: readonly (
      'eq' | 'ne' | 'contains' | 'gte' | 'lte' | 'empty' | 'notEmpty'
    )[];
    readonly options?: readonly {
      readonly value: string;
      readonly label: string;
    }[];
  }[];
  readonly value: readonly TemporaryCondition[];
  readonly onChange: (conditions: readonly TemporaryCondition[]) => void;
  readonly max: number;
}

export interface UseTableViewsResult<TData> {
  /** What the host sends to its list endpoint. */
  readonly request: TableViewRequest;
  /** Spread into `DataTable`, with the host's `data` and `rowCount`. */
  readonly tableProps: {
    readonly manualPagination: true;
    readonly manualSorting: true;
    readonly paginationState: PaginationState;
    readonly onPaginationChange: OnChangeFn<PaginationState>;
    readonly sortingState: SortingState;
    readonly onSortingChange: OnChangeFn<SortingState>;
    readonly sortableColumns: readonly string[];
    readonly pageSizeOptions: readonly number[];
    readonly filtered: boolean;
    /** Clears the table's own conditions and search; absent while there are none. */
    readonly onClearFilters?: () => void;
    readonly conditions: TableViewConditions;
    readonly searchBox?: {
      readonly value: string;
      readonly onSearch: (value: string) => void;
      readonly label: string;
    };
    readonly views: TableViewsController<TData>;
  };
}

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Completes a stored configuration against the table as it is now: columns it does not know (added to the table
 * since) are shown at the end, columns that no longer exist are dropped, and conditions or sort the table no longer
 * allows are removed.
 */
export function reconcileConfig(
  config: TableViewConfig,
  system: TableViewConfig,
  source: TableSource,
): TableViewConfig {
  const known = new Set(system.columns.map((column) => column.id));
  const listed = config.columns.filter((column) => known.has(column.id));
  const ids = new Set(listed.map((column) => column.id));
  const { sort, filters } = allowedViewConfig(source, config);
  return {
    ...system,
    ...config,
    columns: [
      ...listed,
      ...system.columns
        .filter((column) => !ids.has(column.id))
        .map((column) => ({ ...column, visible: true })),
    ],
    sort,
    filters,
    freezeCount: frozenCount(config),
    pageSize: (TABLE_VIEW_PAGE_SIZES as readonly number[]).includes(
      config.pageSize,
    )
      ? config.pageSize
      : system.pageSize,
  };
}

/** A configuration in the form the server accepts: a frozen count with its legacy flag, and no blank names. */
function storable(config: TableViewConfig): TableViewConfig {
  const freezeCount = frozenCount(config);
  return {
    ...config,
    columns: config.columns.map(({ label, width, ...column }) => ({
      ...column,
      ...(label?.trim() ? { label: label.trim() } : {}),
      ...(width === undefined
        ? {}
        : {
            width: Math.round(
              Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)),
            ),
          }),
    })),
    freezeCount,
    freezeFirst: freezeCount > 0,
  };
}

/** Settings already read in this tab, by store, so a list opened again lays itself out at once. */
const settingsCaches = new WeakMap<
  TableViewStore,
  Map<string, TableViewSettings>
>();
function settingsCacheOf(
  store: TableViewStore,
): Map<string, TableViewSettings> {
  let cache = settingsCaches.get(store);
  if (!cache) {
    cache = new Map();
    settingsCaches.set(store, cache);
  }
  return cache;
}

/** The temporary conditions in the URL that this table still allows. */
function readConditions(
  source: TableSource,
  text: string | null,
): TemporaryCondition[] {
  if (!text) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is TemporaryCondition =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as TemporaryCondition).field === 'string' &&
        typeof (item as TemporaryCondition).op === 'string' &&
        ['string', 'number'].includes(
          typeof (item as TemporaryCondition).value,
        ),
    )
    .filter((item) => temporaryFilter(source, item) !== undefined)
    .slice(0, MAX_TEMPORARY_FILTERS);
}

/** A temporary condition as list conditions: a picked day becomes the bound of a time field; invalid ones none. */
function temporaryFilter(
  source: TableSource,
  condition: TemporaryCondition,
): TableViewFilter | undefined {
  const field = Object.hasOwn(source.fields, condition.field)
    ? source.fields[condition.field]
    : undefined;
  if (!field || (condition.op as TableViewFilterOp) === 'within')
    return undefined;
  let value = condition.value;
  if (
    (field.type === 'datetime' || field.type === 'datetimeTz') &&
    typeof value === 'string' &&
    isDateOnly(value)
  ) {
    const [year, month, day] = value.split('-').map(Number);
    const bound = dayBound(field.type, condition.op, { year, month, day });
    if (bound === undefined) return undefined;
    value = bound;
  }
  const filter: TableViewFilter = {
    field: condition.field,
    op: condition.op,
    value,
  };
  return checkViewQuery(source, { filters: [filter], sort: [] })
    ? undefined
    : filter;
}

/**
 * Table settings for a table whose list endpoint filters, sorts and pages on the server. Each person's columns, widths,
 * frozen columns, sort, default conditions, row height and rows per page apply to them alone and are saved as they
 * change; without settings of their own they see everyone's default, else the table's own. The URL keeps what is only
 * for this visit: the page (`page`), a header sort (`orderBy`), the search (`search`) and the table's own conditions
 * (`where`).
 */
export function useTableViews<TData>(
  options: UseTableViewsOptions<TData>,
): UseTableViewsResult<TData> {
  const { session } = useAuthentication();
  return useTableViewsWith(useApiTableViewStore(), options, session?.user.id);
}

/**
 * `useTableViews` with another store, such as an in-memory one for a fixture. `identity` is the signed-in person: it
 * scopes the operation keys kept for retries and the settings cache, and replaces `me` in a person condition.
 */
export function useTableViewsWith<TData>(
  store: TableViewStore,
  {
    source,
    columns,
    defaultSort,
    defaultPageSize,
    export: exportOptions,
    search: searchOption,
  }: UseTableViewsOptions<TData>,
  identity = 'local',
): UseTableViewsResult<TData> {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const [params, setParams] = useSearchParams();
  const cacheKey = `${identity}:${source.key}`;
  const writes = settingsWritesOf(store, cacheKey);
  const [settings, setSettings] = useState<TableViewSettings | undefined>(
    () => {
      const cached = settingsCacheOf(store).get(cacheKey);
      const config = writes.config;
      // A list opened again while its last change is still being stored starts from that change.
      return cached && config !== undefined
        ? {
            ...cached,
            personal: config && {
              id: '',
              tableKey: source.key,
              scope: 'personal',
              ownerId: identity,
              updatedAt: '',
              ...cached.personal,
              config,
            },
          }
        : cached;
    },
  );
  const updateSettings = useCallback(
    (
      next:
        | TableViewSettings
        | ((
            old: TableViewSettings | undefined,
          ) => TableViewSettings | undefined),
    ) => {
      // Written outside the state updater, which never runs for a save answered after the list was left.
      const cache = settingsCacheOf(store);
      const value =
        typeof next === 'function' ? next(cache.get(cacheKey)) : next;
      if (value) cache.set(cacheKey, value);
      setSettings(value);
    },
    [cacheKey, store],
  );
  const [loadError, setLoadError] = useState<unknown>();
  const [loads, setLoads] = useState(0);
  const [revision, setRevision] = useState(0);
  // Compared by content: hosts usually pass new arrays on every render.
  const systemKey = JSON.stringify(
    systemViewConfig(columns, {
      sort: defaultSort,
      pageSize: defaultPageSize,
    }),
  );
  const ownDefault = useMemo(
    () => JSON.parse(systemKey) as TableViewConfig,
    [systemKey],
  );

  useEffect(() => {
    let active = true;
    writes
      .read(
        () => store.settings(source.key),
        () => active,
      )
      .then(
        (data) => {
          if (!active || !data) return;
          updateSettings(data);
          setLoadError(undefined);
        },
        (error: unknown) => {
          if (active) setLoadError(error);
        },
      );
    return () => {
      active = false;
    };
  }, [store, source.key, loads, updateSettings, writes]);
  const reload = useCallback(() => setLoads((value) => value + 1), []);

  const tableDefault = settings?.tableDefault;
  const personalSettings = settings?.personal;
  const baseline = useMemo(
    () =>
      tableDefault
        ? reconcileConfig(tableDefault.config, ownDefault, source)
        : ownDefault,
    [tableDefault, ownDefault, source],
  );
  const saved = useMemo(
    () =>
      personalSettings
        ? reconcileConfig(personalSettings.config, ownDefault, source)
        : baseline,
    [personalSettings, ownDefault, baseline, source],
  );
  // A change not yet saved, or saved but not yet answered; it belongs to the settings it started from.
  const [local, setLocal] = useState<{
    readonly base: TableViewConfig;
    readonly config: TableViewConfig;
  }>();
  const draft = local && same(local.base, saved) ? local.config : saved;
  const canCustomize = settings?.canCustomize ?? false;
  const canPublish = settings?.canPublish ?? false;

  const updateParams = useCallback(
    (change: (next: URLSearchParams) => void, replace = true) =>
      setParams(
        (old) => {
          const next = new URLSearchParams(old);
          change(next);
          return next;
        },
        { replace },
      ),
    [setParams],
  );

  // Saving: one write at a time; the newest change waits for the one in flight. Each write keeps its operation key
  // until its outcome is known, so a retry after a lost answer sends the same key and is not applied twice.
  const scope = `${identity}:tableViews:${source.key}`;
  const saving = useSubmission({ scope: `${scope}:settings` });
  const resetting = useSubmission({ scope: `${scope}:reset` });
  const publishing = useSubmission({ scope: `${scope}:default` });
  const restoring = useSubmission({ scope: `${scope}:restoreDefault` });
  const [saveState, setSaveState] = useState<TableSettingsSaveState>('idle');
  const [saveError, setSaveError] = useState<unknown>();
  const queued = useRef<TableViewConfig>(undefined);
  const failed = useRef<TableViewConfig>(undefined);
  const inFlight = useRef(false);
  // This list's unsaved change, from the edit until nothing is left to save.
  const unsaved = useRef<SettingsWrite>(undefined);
  const finishUnsaved = () => {
    unsaved.current?.finish();
    unsaved.current = undefined;
  };
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  // The flush reads this render's store and table; refreshed after every render, called only from timers and events.
  const flush = async () => {
    if (inFlight.current || !(failed.current ?? queued.current)) return;
    inFlight.current = true;
    setSaveState('saving');
    unsaved.current ??= writes.begin(queued.current ?? failed.current);
    // An earlier visit to this list may still be saving; this newer change must be stored after it.
    if (writes.before(unsaved.current).length)
      await writes.earlier(unsaved.current);
    const config = failed.current ?? queued.current;
    if (!config) {
      inFlight.current = false;
      finishUnsaved();
      return;
    }
    try {
      // Without a failed save of its own, a key kept here is an earlier visit's, whose settings this save replaces.
      if (!failed.current) saving.acknowledgeOutcome('not-committed');
      const view = await saving.run(
        { table: source.key, config },
        (key, signal, input) =>
          store.saveSettings(input.table, input.config, { key, signal }),
      );
      if (failed.current === config) failed.current = undefined;
      if (queued.current === config) queued.current = undefined;
      if (view) {
        const pending = queued.current;
        if (pending) {
          // The previous save advances the baseline underneath the newer draft.
          setLocal({
            base: reconcileConfig(view.config, ownDefault, source),
            config: pending,
          });
        }
        updateSettings((old) => (old ? { ...old, personal: view } : old));
        setSaveError(undefined);
        setSaveState(queued.current || failed.current ? 'saving' : 'saved');
      }
    } catch (error) {
      // A refused write (4xx) is not retried as is; a lost answer is, with its key, before anything newer.
      const refused =
        error instanceof ApiClientError &&
        error.status >= 400 &&
        error.status < 500;
      if (refused) {
        if (queued.current === config) queued.current = undefined;
        failed.current = undefined;
      } else failed.current = config;
      setSaveError(error);
      setSaveState('failed');
      inFlight.current = false;
      finishUnsaved();
      return;
    }
    inFlight.current = false;
    if (queued.current) void flushRef.current();
    else finishUnsaved();
  };
  // `updateParams` changes the URL its render saw; a write that waited its turn needs the one shown by then.
  const updateParamsRef = useRef(updateParams);
  useEffect(() => {
    flushRef.current = flush;
    updateParamsRef.current = updateParams;
  });
  // Leaving the table with a change still waiting saves it at once rather than dropping it.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current === undefined) return;
      clearTimeout(timer.current);
      timer.current = undefined;
      void flushRef.current();
    };
  }, []);
  const retrySave = useCallback(() => void flushRef.current(), []);

  const setDraft = useCallback(
    (config: TableViewConfig) => {
      const next = storable(config);
      setLocal({ base: saved, config: next });
      if (
        !same(next.filters, draft.filters) ||
        next.pageSize !== draft.pageSize
      )
        updateParams((params) => params.delete('page'));
      if (!canCustomize) return;
      queued.current = next;
      unsaved.current ??= writes.begin();
      unsaved.current.config = next;
      // "Saved" describes the newest change only: until it is confirmed the state is "saving".
      setSaveState('saving');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = undefined;
        void flushRef.current();
      }, SAVE_DELAY_MS);
    },
    [saved, draft, updateParams, canCustomize, writes],
  );

  /** Drops a change that has not been sent; one being sent ends on its own. */
  const cancelQueued = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    queued.current = undefined;
    if (!inFlight.current) finishUnsaved();
  };
  const afterReplace = () => {
    cancelQueued();
    failed.current = undefined;
    setLocal(undefined);
    setSaveError(undefined);
    setSaveState('idle');
    setRevision((value) => value + 1);
    // The URL belongs to another page once the list was left while this waited its turn.
    if (mounted.current)
      updateParamsRef.current((params) => params.delete('page'));
  };
  const resetToDefault = () => {
    const cancelled = queued.current !== undefined;
    cancelQueued();
    return writes.track(async () => {
      try {
        // A key kept here may be an earlier visit's reset; answered from its receipt, this one would clear nothing.
        resetting.acknowledgeOutcome('not-committed');
        const cleared = await resetting.run(
          { table: source.key },
          (key, signal, input) =>
            store.resetSettings(input.table, { key, signal }),
        );
        if (cleared === undefined) return;
        updateSettings((old) => (old ? { ...old, personal: null } : old));
        afterReplace();
      } catch (error) {
        // The cancelled change will not be saved any more, so the list goes back to what is stored.
        if (cancelled && !queued.current) {
          setLocal(undefined);
          setSaveState('idle');
        }
        throw error;
      }
    }, null);
  };
  const setEveryoneDefault = () => {
    const config = storable(draft);
    return writes.track(async () => {
      const view = await publishing.run(
        { table: source.key, config },
        (key, signal, input) =>
          store.saveDefault(input.table, input.config, { key, signal }),
      );
      if (!view) return;
      updateSettings((old) => (old ? { ...old, tableDefault: view } : old));
    });
  };
  const restoreOwnDefault = () =>
    writes.track(async () => {
      const removed = await restoring.run(
        { table: source.key },
        (key, signal, input) =>
          store.resetDefault(input.table, { key, signal }),
      );
      if (removed === undefined) return;
      updateSettings((old) => (old ? { ...old, tableDefault: null } : old));
      // Read now: a change saved while this waited gives the person settings of their own.
      if (!settingsCacheOf(store).get(cacheKey)?.personal) afterReplace();
    });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<TableSettingsTab>('columns');
  const openSettings = useCallback((tab?: TableSettingsTab) => {
    if (tab) setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const sortable = useMemo(
    () =>
      Object.entries(source.fields)
        .filter(([, field]) => field.sort)
        .map(([id]) => id),
    [source],
  );
  const parsedTemporary = parseOrderBy(params.get('orderBy') ?? '');
  const temporarySort =
    params.get('orderBy') &&
    parsedTemporary?.length &&
    parsedTemporary.every((item) => sortable.includes(item.id))
      ? parsedTemporary
      : undefined;
  const sort = temporarySort ?? draft.sort;
  const page = Math.max(1, Math.floor(Number(params.get('page')) || 1));
  const searchable = searchOption !== false && searchFields(source).length > 0;
  const search = searchable
    ? (params.get('search') ?? '').trim().slice(0, MAX_SEARCH_LENGTH)
    : '';
  const temporary = useMemo(
    () => readConditions(source, params.get('where')),
    [source, params],
  );
  const filters = [
    ...resolveViewFilters(source, draft.filters, { userId: identity }),
    ...temporary.flatMap((condition) => {
      const filter = temporaryFilter(source, condition);
      return filter ? [filter] : [];
    }),
  ];
  const request: TableViewRequest = {
    ...(filters.length ? { filter: formatViewFilters(filters) } : {}),
    ...(sort.length ? { orderBy: formatOrderBy(sort) } : {}),
    ...(search ? { search } : {}),
    page,
    pageSize: draft.pageSize,
  };

  const paginationState: PaginationState = {
    pageIndex: page - 1,
    pageSize: draft.pageSize,
  };
  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(paginationState) : updater;
    if (next.pageSize !== draft.pageSize) {
      setDraft({ ...draft, pageSize: next.pageSize });
      return;
    }
    updateParams(
      (params) => params.set('page', String(next.pageIndex + 1)),
      false,
    );
  };
  const sortingState: SortingState = sort.map(({ id, desc }) => ({ id, desc }));
  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(sortingState) : updater;
    updateParams((params) => {
      params.delete('page');
      const valid = next.filter((item) => sortable.includes(item.id));
      if (valid.length) params.set('orderBy', formatOrderBy(valid));
      else params.delete('orderBy');
    });
  };

  const specs = useMemo(
    () => new Map(columns.map((column) => [column.id, column])),
    [columns],
  );
  const nameOf = (id: string) => specs.get(id)?.label ?? id;

  const conditionFields = Object.entries(source.fields).flatMap(
    ([id, field]) => {
      if (field.type === 'user') return [];
      const ops = fieldFilterOps(field).filter(
        (op): op is TableViewConditions['fields'][number]['ops'][number] =>
          op !== 'within',
      );
      if (!ops.length) return [];
      return [
        {
          id,
          label: nameOf(id),
          type:
            field.type === 'enum'
              ? ('enum' as const)
              : field.type === 'number'
                ? ('number' as const)
                : field.type === 'string'
                  ? ('text' as const)
                  : ('date' as const),
          ops,
          ...(field.type === 'enum'
            ? {
                options: (field.values ?? []).map(
                  (value) =>
                    specs
                      .get(id)
                      ?.options?.find((option) => option.value === value) ?? {
                      value,
                      label: value,
                    },
                ),
              }
            : {}),
        },
      ];
    },
  );
  const setTemporary = (next: readonly TemporaryCondition[]) =>
    updateParams((params) => {
      params.delete('page');
      if (next.length) params.set('where', JSON.stringify(next));
      else params.delete('where');
    });

  const exportCsv = exportOptions
    ? async () => {
        const visible = draft.columns.filter((column) => column.visible);
        const header = visible.map(
          (column) => column.label ?? specs.get(column.id)?.label ?? column.id,
        );
        const rows: string[][] = [];
        // Batches of up to 100 rows; an endpoint that answers smaller pages (its `meta.pageSize`) is followed at its
        // own size. Stops at the reported total, or at an empty or short batch when no total is reported.
        let size = EXPORT_PAGE_SIZE;
        for (;;) {
          const result = await store.page(exportOptions.path, {
            ...request,
            page: Math.floor(rows.length / size) + 1,
            pageSize: size,
          });
          const answered = result.meta?.pageSize;
          if (
            answered !== undefined &&
            answered > 0 &&
            answered < size &&
            rows.length % answered === 0
          )
            size = answered;
          for (const row of result.data)
            rows.push(
              visible.map((column) => {
                const spec = specs.get(column.id);
                const value = spec?.exportValue
                  ? spec.exportValue(row as TData)
                  : (row as Record<string, unknown>)[column.id];
                return exportCell(value);
              }),
            );
          const total = result.meta?.total;
          if (
            result.data.length === 0 ||
            (total !== undefined
              ? rows.length >= total
              : result.data.length < size)
          )
            break;
        }
        saveFile(exportOptions.fileName, toCsv(header, rows));
      }
    : undefined;

  const views: TableViewsController<TData> = {
    source,
    columns,
    settings,
    loadError,
    reload,
    ownDefault,
    baseline,
    draft,
    personalized: Boolean(settings?.personal) || (canCustomize && !!local),
    revision,
    canCustomize,
    canPublish,
    saveState,
    saveError,
    retrySave,
    setDraft,
    resetToDefault,
    setEveryoneDefault,
    restoreOwnDefault,
    settingsOpen,
    settingsTab,
    openSettings,
    closeSettings,
    setSettingsTab,
    temporarySort,
    exportCsv,
    labelOf: (id) => draft.columns.find((column) => column.id === id)?.label,
    nameOf,
    setColumnVisibility: (visibility) =>
      setDraft({
        ...draft,
        columns: draft.columns.map((column) => ({
          ...column,
          visible: visibility[column.id] ?? column.visible,
        })),
      }),
    setColumnWidth: canCustomize
      ? (id, width) =>
          setDraft({
            ...draft,
            columns: draft.columns.map((column) => {
              if (column.id !== id) return column;
              const { width: _width, ...rest } = column;
              return width === undefined ? rest : { ...rest, width };
            }),
          })
      : undefined,
    renderToolbar: ({ phone }) => ({
      start: createElement(TableSettingsToolbar<TData>, {
        views,
        phone,
        part: 'start',
      }),
      end: createElement(TableSettingsToolbar<TData>, {
        views,
        phone,
        part: 'end',
      }),
    }),
  };

  return {
    request,
    tableProps: {
      manualPagination: true,
      manualSorting: true,
      paginationState,
      onPaginationChange,
      sortingState,
      onSortingChange,
      sortableColumns: sortable,
      pageSizeOptions: TABLE_VIEW_PAGE_SIZES,
      // The default range filters too: an empty answer is then "No results", not "No data yet".
      filtered:
        temporary.length > 0 || search !== '' || draft.filters.length > 0,
      ...(temporary.length > 0 || search !== ''
        ? {
            onClearFilters: () =>
              updateParams((params) => {
                params.delete('page');
                params.delete('where');
                params.delete('search');
              }),
          }
        : {}),
      conditions: {
        fields: conditionFields,
        value: temporary,
        onChange: setTemporary,
        max: MAX_TEMPORARY_FILTERS,
      },
      ...(searchable
        ? {
            searchBox: {
              value: search,
              label: t('tableViews.search'),
              onSearch: (value: string) =>
                updateParams((params) => {
                  params.delete('page');
                  if (value) params.set('search', value);
                  else params.delete('search');
                }),
            },
          }
        : {}),
      views,
    },
  };
}

function saveFile(name: string, content: string): void {
  const url = URL.createObjectURL(
    new Blob([content], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** One exported cell: text as it is, numbers and booleans spelled out, anything else as JSON. */
function exportCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  return JSON.stringify(value);
}
