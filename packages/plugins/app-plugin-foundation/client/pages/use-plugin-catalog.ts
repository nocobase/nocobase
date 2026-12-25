import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

import type { usePlugins } from '../api.js';
import { matchesSearch, type PluginRow } from '../model.js';
import { usePluginRows } from './use-plugin-rows.js';

export type Filter = 'all' | 'enabled' | 'disabled' | 'attention';

/** A plugin's source, or every source. */
export type SourceFilter = 'all' | 'official' | 'custom' | 'third-party';

const SOURCE_FILTERS: readonly SourceFilter[] = [
  'all',
  'official',
  'custom',
  'third-party',
];

const FILTERS: readonly Filter[] = ['all', 'enabled', 'disabled', 'attention'];

/**
 * The plugin whose commands are open, by package name: the dialog reads the row from the current list, so it follows
 * a refresh or a change of language instead of showing what the list held when it opened.
 */
export type PluginDialog = {
  readonly kind: 'commands' | 'enable';
  readonly packageName: string;
};
export type PluginGroup = { key: string; rows: PluginRow[] };

export interface PluginCatalogState {
  query: ReturnType<typeof usePlugins>;
  filter: Filter;
  setFilter: (value: Filter) => void;
  source: SourceFilter;
  setSource: (value: SourceFilter) => void;
  search: string;
  setSearch: (value: string) => void;
  /** Whether the search or a filter or source other than All narrows the list. */
  filtered: boolean;
  clearFilters: () => void;
  open: PluginDialog | undefined;
  setOpen: (value: PluginDialog | undefined) => void;
  rows: readonly PluginRow[];
  /** Plugins from the chosen source each filter shows, whatever the search. */
  counts: Record<Filter, number>;
  /** Every plugin needing attention, whatever is filtered. */
  attentionCount: number;
  groups: PluginGroup[];
  filters: Filter[];
  /** The sources to choose from; empty when the application has only official plugins or none whose source is known. */
  sources: SourceFilter[];
  /** Plugins the chosen filter shows from each source, whatever the search. */
  sourceCounts: Record<SourceFilter, number>;
}

/**
 * Load and filter plugins, and manage the selected command dialog. The filter, source and search live in
 * the address's `filter`, `source` and `search` parameters, so a reload or a shared link shows the same list.
 */
export function usePluginCatalog(locale: string): PluginCatalogState {
  const { query, rows } = usePluginRows({ locale });
  const [params, setParams] = useSearchParams();
  // The page reads its state and writes it back to the address: typing never waits on a navigation.
  const [filter, setFilter] = useState<Filter>(() => {
    const requested = params.get('filter');
    return FILTERS.includes(requested as Filter)
      ? (requested as Filter)
      : 'all';
  });
  const [source, setSource] = useState<SourceFilter>(() => {
    const requested = params.get('source');
    return SOURCE_FILTERS.includes(requested as SourceFilter)
      ? (requested as SourceFilter)
      : 'all';
  });
  const [search, setSearch] = useState(() => params.get('search') ?? '');
  const [open, setOpen] = useState<PluginDialog>();
  useEffect(() => {
    const next = new URLSearchParams(params);
    if (filter === 'all') next.delete('filter');
    else next.set('filter', filter);
    if (source === 'all') next.delete('source');
    else next.set('source', source);
    if (search === '') next.delete('search');
    else next.set('search', search);
    if (next.toString() !== params.toString())
      setParams(next, { replace: true });
  }, [filter, source, search, params, setParams]);
  const clearFilters = useCallback(() => {
    setFilter('all');
    setSource('all');
    setSearch('');
  }, []);

  // Each control counts what choosing it would show beside the other one's choice.
  const fromSource = rows.filter((row) => matchesSource(row, source));
  const inFilter = rows.filter((row) => matchesFilter(row, filter));
  const countOf = (value: Filter) =>
    fromSource.filter((row) => matchesFilter(row, value)).length;
  const sourceCountOf = (value: SourceFilter) =>
    inFilter.filter((row) => matchesSource(row, value)).length;
  const counts = {
    all: countOf('all'),
    enabled: countOf('enabled'),
    disabled: countOf('disabled'),
    attention: countOf('attention'),
  };
  const sourceCounts = {
    all: sourceCountOf('all'),
    official: sourceCountOf('official'),
    custom: sourceCountOf('custom'),
    'third-party': sourceCountOf('third-party'),
  };
  const attentionCount = rows.filter((row) =>
    matchesFilter(row, 'attention'),
  ).length;
  const visible = fromSource.filter(
    (row) => matchesFilter(row, filter) && matchesSearch(row, search),
  );
  const groups: PluginGroup[] = [
    { key: 'enabled', rows: visible.filter((row) => row.enabled) },
    { key: 'disabled', rows: visible.filter((row) => !row.enabled) },
  ].filter((group) => group.rows.length > 0);
  // The attention filter stays while it is selected, even once nothing needs attention, so it can be switched off.
  const filters: Filter[] =
    attentionCount > 0 || filter === 'attention'
      ? ['all', 'enabled', 'disabled', 'attention']
      : ['all', 'enabled', 'disabled'];
  const present = new Set(rows.map((row) => row.plugin.source));
  // Official plugins alone, or an older build that recorded no source, leave nothing to choose between. A source that
  // is selected stays, as the attention filter does, so it can be switched off.
  const sources =
    present.has('custom') || present.has('third-party') || source !== 'all'
      ? SOURCE_FILTERS.filter(
          (value) => value === 'all' || value === source || present.has(value),
        )
      : [];

  return {
    query,
    filter,
    setFilter,
    search,
    setSearch,
    source,
    setSource,
    filtered: filter !== 'all' || source !== 'all' || search.trim() !== '',
    clearFilters,
    open,
    setOpen,
    rows,
    counts,
    attentionCount,
    groups,
    filters,
    sources,
    sourceCounts,
  };
}

function matchesFilter(row: PluginRow, filter: Filter): boolean {
  switch (filter) {
    case 'enabled':
      return row.enabled;
    case 'disabled':
      return !row.enabled;
    case 'attention':
      return row.attention.length > 0;
    default:
      return true;
  }
}

function matchesSource(row: PluginRow, source: SourceFilter): boolean {
  return source === 'all' || row.plugin.source === source;
}
