import type { ConfigItem } from '../../lib/api.js';
import type { ConfigGroup } from '../../lib/catalog.js';

export type StatusFilter =
  'all' | 'editable' | 'customized' | 'pendingRestart' | 'lockedByEnv';

export interface ItemFilters {
  readonly query: string;
  readonly status: StatusFilter;
  readonly group: ConfigGroup | 'all';
}

export const NO_FILTERS: ItemFilters = {
  query: '',
  status: 'all',
  group: 'all',
};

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
