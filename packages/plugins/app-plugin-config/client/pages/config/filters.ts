import type { ConfigItem } from '../../lib/api.js';

export type StatusFilter =
  'all' | 'editable' | 'customized' | 'pendingRestart' | 'lockedByEnv';

export interface ItemFilters {
  readonly query: string;
  readonly status: StatusFilter;
}

export const NO_FILTERS: ItemFilters = { query: '', status: 'all' };

/** Browsing one section's panel; a search or a state filter looks across every section instead. */
export const isBrowsing = (filters: ItemFilters): boolean =>
  filters.query.trim() === '' && filters.status === 'all';

const isCustomized = (item: ConfigItem) =>
  item.status === 'customized' ||
  (item.status === 'pendingRestart' && item.source === 'store');

/** `pending` is the page's one set of paths a restart would apply, so the filter agrees with the banner. */
export function matchesStatus(
  item: ConfigItem,
  status: StatusFilter,
  pending: ReadonlySet<string>,
): boolean {
  switch (status) {
    case 'editable':
      return item.actions.includes('set');
    case 'customized':
      return isCustomized(item);
    case 'pendingRestart':
      return pending.has(item.path);
    case 'lockedByEnv':
      return item.source === 'env' || item.shadowedBy !== undefined;
    default:
      return true;
  }
}

/** Whether any of the texts contains the query, ignoring case; an empty query matches everything. */
export function matchesQuery(
  query: string,
  texts: readonly (string | undefined)[],
): boolean {
  const needle = query.trim().toLowerCase();
  return (
    !needle ||
    texts.some(
      (text) => text !== undefined && text.toLowerCase().includes(needle),
    )
  );
}

/**
 * What a search reads of a setting: its path and title, its description, its variable and a value that is not secret,
 * as it will be after a waiting restart, so a value just saved is found.
 */
export function searchTexts(
  item: ConfigItem,
  title: string,
  description: string | undefined,
): (string | undefined)[] {
  const desired =
    item.pendingValue !== undefined ? item.pendingValue : item.value;
  const value =
    !item.secret && (typeof desired === 'string' || typeof desired === 'number')
      ? String(desired)
      : undefined;
  return [
    item.path,
    title,
    description,
    item.variable,
    item.shadowedBy,
    value === '[redacted]' ? undefined : value,
  ];
}

export const STATUS_FILTERS: readonly StatusFilter[] = [
  'all',
  'editable',
  'customized',
  'pendingRestart',
  'lockedByEnv',
];

/** The filters the address holds: `?q=` and `?status=`, so a refresh or going back keeps them. */
export function filtersOf(params: URLSearchParams): ItemFilters {
  const status = params.get('status');
  return {
    query: params.get('q') ?? '',
    status: STATUS_FILTERS.includes(status as StatusFilter)
      ? (status as StatusFilter)
      : 'all',
  };
}

/** Writes the filters into a copy of the query, leaving out what is at its default. */
export function withFilters(
  params: URLSearchParams,
  filters: ItemFilters,
): URLSearchParams {
  const query = new URLSearchParams(params);
  if (filters.query) query.set('q', filters.query);
  else query.delete('q');
  if (filters.status !== 'all') query.set('status', filters.status);
  else query.delete('status');
  return query;
}
