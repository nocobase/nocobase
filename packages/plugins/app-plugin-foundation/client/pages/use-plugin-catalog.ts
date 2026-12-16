import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { usePlugins } from '../api.js';
import { matchesSearch, pluginRows, type PluginRow } from '../model.js';

export type Filter = 'all' | 'enabled' | 'disabled' | 'attention';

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
  search: string;
  setSearch: (value: string) => void;
  /** Whether the search or a filter other than All narrows the list. */
  filtered: boolean;
  clearFilters: () => void;
  open: PluginDialog | undefined;
  setOpen: (value: PluginDialog | undefined) => void;
  rows: PluginRow[];
  counts: Record<Filter, number>;
  groups: PluginGroup[];
  filters: Filter[];
}

/**
 * Load and filter plugins, and manage the selected command dialog. The filter and search live in the address's
 * `filter` and `search` parameters, so a reload or a shared link shows the same list.
 */
export function usePluginCatalog(locale: string): PluginCatalogState {
  const query = usePlugins();
  const [params, setParams] = useSearchParams();
  // The page reads its state and writes it back to the address: typing never waits on a navigation.
  const [filter, setFilter] = useState<Filter>(() => {
    const requested = params.get('filter');
    return FILTERS.includes(requested as Filter)
      ? (requested as Filter)
      : 'all';
  });
  const [search, setSearch] = useState(() => params.get('search') ?? '');
  const [open, setOpen] = useState<PluginDialog>();
  useEffect(() => {
    const next = new URLSearchParams(params);
    if (filter === 'all') next.delete('filter');
    else next.set('filter', filter);
    if (search === '') next.delete('search');
    else next.set('search', search);
    if (next.toString() !== params.toString())
      setParams(next, { replace: true });
  }, [filter, search, params, setParams]);
  const clearFilters = useCallback(() => {
    setFilter('all');
    setSearch('');
  }, []);

  const rows = useMemo(
    () => (query.data ? pluginRows(query.data.data, locale) : []),
    [query.data, locale],
  );
  const counts = {
    all: rows.length,
    enabled: rows.filter((row) => row.enabled).length,
    disabled: rows.filter((row) => !row.enabled).length,
    attention: rows.filter((row) => row.attention.length > 0).length,
  };
  const visible = rows.filter(
    (row) =>
      matchesSearch(row, search) &&
      (filter === 'all' ||
        (filter === 'enabled' && row.enabled) ||
        (filter === 'disabled' && !row.enabled) ||
        (filter === 'attention' && row.attention.length > 0)),
  );
  const groups: PluginGroup[] = [
    { key: 'enabled', rows: visible.filter((row) => row.enabled) },
    { key: 'disabled', rows: visible.filter((row) => !row.enabled) },
  ].filter((group) => group.rows.length > 0);
  // The attention filter stays while it is selected, even once nothing needs attention, so it can be switched off.
  const filters: Filter[] =
    counts.attention > 0 || filter === 'attention'
      ? ['all', 'enabled', 'disabled', 'attention']
      : ['all', 'enabled', 'disabled'];

  return {
    query,
    filter,
    setFilter,
    search,
    setSearch,
    filtered: filter !== 'all' || search.trim() !== '',
    clearFilters,
    open,
    setOpen,
    rows,
    counts,
    groups,
    filters,
  };
}
