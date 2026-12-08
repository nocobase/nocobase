import { useMemo, useState } from 'react';

import { usePlugins } from '../api.js';
import { matchesSearch, pluginRows, type PluginRow } from '../model.js';

export type Filter = 'all' | 'enabled' | 'disabled' | 'attention';

export type PluginDialog = {
  readonly kind: 'commands' | 'enable';
  readonly row: PluginRow;
};
export type PluginGroup = { key: string; rows: PluginRow[] };

export interface PluginCatalogState {
  query: ReturnType<typeof usePlugins>;
  filter: Filter;
  setFilter: (value: Filter) => void;
  search: string;
  setSearch: (value: string) => void;
  open: PluginDialog | undefined;
  setOpen: (value: PluginDialog | undefined) => void;
  rows: PluginRow[];
  counts: Record<Filter, number>;
  groups: PluginGroup[];
  filters: Filter[];
}

/** Load and filter plugins, and manage the selected command dialog. */
export function usePluginCatalog(locale: string): PluginCatalogState {
  const query = usePlugins();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<{
    readonly kind: 'commands' | 'enable';
    readonly row: PluginRow;
  }>();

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
  const filters: Filter[] =
    counts.attention > 0
      ? ['all', 'enabled', 'disabled', 'attention']
      : ['all', 'enabled', 'disabled'];

  return {
    query,
    filter,
    setFilter,
    search,
    setSearch,
    open,
    setOpen,
    rows,
    counts,
    groups,
    filters,
  };
}
