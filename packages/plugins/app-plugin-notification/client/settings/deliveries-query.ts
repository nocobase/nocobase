import { useState } from 'react';

import type {
  NotificationDeliveryFilter,
  NotificationDeliveryOutcome,
  NotificationDeliveryPage,
  NotificationDispatchPage,
} from './api.js';
import {
  useLoaded,
  useReportLoading,
  useSettingsApi,
  type Loaded,
} from './hooks.js';

export const DELIVERY_RANGES = ['24h', '7d', '30d', 'all'] as const;
export type DeliveryRange = (typeof DELIVERY_RANGES)[number];
const DEFAULT_RANGE: DeliveryRange = '7d';
const RANGE_MS: Readonly<Record<DeliveryRange, number | null>> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  all: null,
};
export const DELIVERY_PAGE_SIZES = [10, 20, 50, 100] as const;
export const DEFAULT_DELIVERY_PAGE_SIZE = 20;

/** The log's filters and page, as the host keeps them in its URL. */
export type DeliveriesFilter = Omit<NotificationDeliveryFilter, 'status'> & {
  /** An outcome of deliveries, or `skipped` for the sends that left somebody out, which have no delivery there. */
  readonly status?: NotificationDeliveryOutcome | 'skipped';
  readonly range?: string;
  /** 1-based. */
  readonly page?: string;
  readonly pageSize?: string;
};

/** What the log shows for its filters, with the defaults applied to anything missing or unknown. */
export interface DeliveriesView {
  readonly range: DeliveryRange;
  /** 1-based. */
  readonly page: number;
  readonly pageSize: number;
  /** The filters the phone's filter sheet holds, which leaves out the search. */
  readonly filterCount: number;
  /** Narrowed by more than its time range, which always applies unless it is "All". */
  readonly conditioned: boolean;
  readonly filtered: boolean;
}

export function deliveriesView(filter: DeliveriesFilter): DeliveriesView {
  const range =
    DELIVERY_RANGES.find((candidate) => candidate === filter.range) ??
    DEFAULT_RANGE;
  const pageSize =
    DELIVERY_PAGE_SIZES.find(
      (candidate) => candidate === Number(filter.pageSize),
    ) ?? DEFAULT_DELIVERY_PAGE_SIZE;
  const conditions = [
    filter.status,
    // A recipient left out has no delivery, so there is no channel to filter by.
    filter.status === 'skipped' ? undefined : filter.channel,
    filter.kind,
  ];
  const ranged = range !== DEFAULT_RANGE;
  const conditioned = [...conditions, filter.q].some(Boolean);
  return {
    range,
    page: Math.max(1, Math.floor(Number(filter.page)) || 1),
    pageSize,
    filterCount:
      conditions.filter(Boolean).length +
      (filter.range && filter.range !== DEFAULT_RANGE ? 1 : 0),
    conditioned,
    filtered: conditioned || ranged,
  };
}

/** The filters a request sends: those that are set, and the start of the time window. */
function requestFilter(
  filter: DeliveriesFilter,
  range: DeliveryRange,
  now: number,
): NotificationDeliveryFilter {
  const span = RANGE_MS[range];
  return {
    ...(filter.status && filter.status !== 'skipped'
      ? { status: filter.status }
      : {}),
    ...(filter.channel && filter.status !== 'skipped'
      ? { channel: filter.channel }
      : {}),
    ...(filter.kind ? { kind: filter.kind } : {}),
    ...(filter.q ? { q: filter.q } : {}),
    ...(span === null ? {} : { from: new Date(now - span).toISOString() }),
  };
}

/** A page of the log: deliveries, or the sends that left somebody out. */
export type LogPage =
  | ({ readonly view: 'deliveries' } & NotificationDeliveryPage)
  | ({ readonly view: 'skipped' } & NotificationDispatchPage);

export interface DeliveriesPage {
  readonly loaded: Loaded<LogPage>;
  readonly reload: () => void;
  /** The rows to show, which may be the last ones while others load; undefined when there are none to show. */
  readonly shown: LogPage | undefined;
}

/**
 * Loads the page of the log the filters name. The last rows shown stay, dimmed, while the next page loads, so the
 * table does not jump. A failure keeps them only for the same filters and page: under other filters they would be the
 * wrong rows, and no rows say nothing then.
 */
export function useDeliveriesPage({
  filter,
  view: { range, page, pageSize },
  language,
  revision,
  onLoadingChange,
}: {
  readonly filter: DeliveriesFilter;
  readonly view: DeliveriesView;
  readonly language: string;
  readonly revision: number;
  readonly onLoadingChange?: (loading: boolean) => void;
}): DeliveriesPage {
  const api = useSettingsApi();
  // The time window is measured from when the log opened or the page was refreshed last.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [opened] = useState(() => Date.now());
  const query = requestFilter(filter, range, Math.max(opened, revision));
  // The server words the cause of a failure in the request's language, so a language switch loads the page again.
  const skipped = filter.status === 'skipped';
  const key = JSON.stringify([skipped, query, page, pageSize, language]);
  const [loaded, reload, loading] = useLoaded<LogPage>(
    async () =>
      skipped
        ? {
            view: 'skipped',
            ...(await api.skippedDispatches(query, { page, pageSize })),
          }
        : {
            view: 'deliveries',
            ...(await api.deliveries(query, { page, pageSize })),
          },
    key,
  );
  useReportLoading(onLoadingChange, loading);
  const identity = JSON.stringify([
    filter.status,
    filter.channel,
    filter.kind,
    filter.q,
    range,
    page,
    pageSize,
  ]);
  const [kept, setKept] = useState<{
    readonly identity: string;
    readonly data: LogPage;
  }>();
  if (loaded.state === 'ready') {
    if (kept?.data !== loaded.data || kept.identity !== identity)
      setKept({ identity, data: loaded.data });
    return { loaded, reload, shown: loaded.data };
  }
  const usable =
    kept !== undefined &&
    kept.data.data.length > 0 &&
    (loaded.state === 'loading' || kept.identity === identity);
  return { loaded, reload, shown: usable ? kept.data : undefined };
}

const DISPATCH_PREFIX = 'dispatch:';

/** The selection that opens the recipients the send `id` left out. */
export function dispatchSelection(id: string): string {
  return `${DISPATCH_PREFIX}${id}`;
}

/** The send a selection names, or `null` when it names a delivery or nothing. */
export function selectedDispatch(selection: string | null): string | null {
  return selection?.startsWith(DISPATCH_PREFIX)
    ? selection.slice(DISPATCH_PREFIX.length)
    : null;
}
