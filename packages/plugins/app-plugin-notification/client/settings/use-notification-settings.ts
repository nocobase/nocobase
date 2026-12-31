import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import {
  DELIVERY_OUTCOMES,
  type NotificationDeliveryOutcome,
  type NotificationKindListItem,
} from './api.js';
import { type DeliveriesTabProps } from './deliveries-tab.js';

import { useNotificationText } from '../text.js';
import { useDismissedFailures } from './dismissed-failures.js';
import { useLoaded, useSettingsApi, type Loaded } from './hooks.js';
export const NOTIFICATION_SETTINGS_TABS = [
  'channels',
  'kinds',
  'deliveries',
  'runtime',
] as const;
type Tab = (typeof NOTIFICATION_SETTINGS_TABS)[number];

/** The search parameters the delivery log keeps its filters and page in. */
const FILTER_PARAMS = [
  'status',
  'channel',
  'kind',
  'q',
  'range',
  'page',
  'pageSize',
] as const;

interface NotificationSettingsState {
  loaded: Loaded<
    Awaited<ReturnType<ReturnType<typeof useSettingsApi>['channels']>>
  >;
  /** Loads the channels again: their last 24 hours and the failure count. */
  reload: () => void;
  /** The notification kinds, for the kinds tab and the delivery log's names. */
  kinds: Loaded<readonly NotificationKindListItem[]>;
  reloadKinds: () => void;
  /** Loads everything the page shows again, the open tab's list included. */
  refresh: () => void;
  /** Whether the page's channels, kinds or the open tab's list are loading, so Refresh shows it and ignores presses. */
  refreshing: boolean;
  /** For each tab to tell whether its own list is loading; pass a tab its entry as `onLoadingChange`. */
  onTabLoadingChange: Readonly<Record<Tab, (loading: boolean) => void>>;
  /** When `refresh()` ran last, as a timestamp, so a tab that loads its own data can load it again; 0 before. */
  revision: number;
  /** Failed deliveries in the last 24 hours, over every channel. */
  failures: number;
  /** Whether the person dismissed the failure banner and nothing failed since. */
  failuresDismissed: boolean;
  /** Hides the failure banner until a delivery fails again. */
  dismissFailures: () => void;
  tab: Tab;
  openTab: (tab: Tab, extra?: Record<string, string>) => void;
  filter: DeliveriesTabProps['filter'];
  selectedKind: string | null;
  selectedDelivery: string | null;
  selectKind: (id: string | null) => void;
  selectDelivery: (id: string | null) => void;
  changeFilter: DeliveriesTabProps['onFilterChange'];
  /** Whether the dialog adding a channel is open. */
  adding: boolean;
  setAdding: (adding: boolean) => void;
  /** The channel type a link asked the dialog to start at, such as `email` from `?add=email`. */
  addType: string | null;
  /** The channel type the `config.yml` guide is open at, `''` for the first; `null` while it is closed. */
  guide: string | null;
  openGuide: (guide: string | null) => void;
  /** The setting a link points at, such as `push.contact`, until it is focused. */
  field: string | null;
  clearField: () => void;
}

/** Load channel summaries and kinds, and manage the settings deep links. */
export function useNotificationSettings(): NotificationSettingsState {
  const api = useSettingsApi();
  const { language } = useNotificationText();
  // The server names channel types and problems in the request's language, so a language switch loads them again.
  const [loaded, reload, channelsLoading] = useLoaded(
    () => api.channels(),
    `channels:${language}`,
  );
  const [kinds, reloadKinds, kindsLoading] = useLoaded(
    () => api.kinds(),
    'kinds',
  );
  // Kept per tab: a tab left behind reports it stopped loading after the next one reported it started.
  const [loadingTabs, setLoadingTabs] = useState<
    Readonly<Partial<Record<Tab, boolean>>>
  >({});
  const onTabLoadingChange = useMemo(
    () =>
      Object.fromEntries(
        NOTIFICATION_SETTINGS_TABS.map((name) => [
          name,
          (loading: boolean) =>
            setLoadingTabs((current) =>
              Boolean(current[name]) === loading
                ? current
                : { ...current, [name]: loading },
            ),
        ]),
      ) as Record<Tab, (loading: boolean) => void>,
    [],
  );
  const [revision, setRevision] = useState(0);
  const [adding, setAdding] = useState(false);
  const [guide, setGuide] = useState<string | null>(null);
  const channels = loaded.state === 'ready' ? loaded.data.data : [];
  const failures = channels.reduce(
    (count, channel) => count + channel.last24h.failed,
    0,
  );
  // The latest failure decides whether the banner was dismissed after it; ISO times sort as text.
  const lastFailedAt = channels
    .map((channel) => channel.last24h.lastFailedAt ?? '')
    .reduce((latest, time) => (time > latest ? time : latest), '');
  const [dismissedAt, setDismissedAt] = useDismissedFailures();
  const [params, setParams] = useSearchParams();
  // `?tab=templates&templateId=` names the kinds tab and its kind as the API does; both spellings open the same drawer.
  const selectedKind = params.get('kindId') ?? params.get('templateId');
  // The setting a link points at, focused once its tab shows it.
  const field = params.get('field');
  const selectedDelivery = params.get('delivery');
  // Another page links here to add a channel, such as Authentication when no mailer sends its emails: `?add=email`.
  const addType = params.get('add');
  const requested = params.get('tab');
  const tab: Tab = NOTIFICATION_SETTINGS_TABS.includes(requested as Tab)
    ? (requested as Tab)
    : requested === 'templates'
      ? 'kinds'
      : 'channels';
  const update = useCallback(
    (change: (next: URLSearchParams) => void) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          change(next);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  const openTab = (value: Tab, extra?: Record<string, string>) =>
    update((next) => {
      for (const key of [
        ...FILTER_PARAMS,
        'kindId',
        'templateId',
        'delivery',
        'field',
        'add',
      ])
        next.delete(key);
      if (value === 'channels') next.delete('tab');
      else next.set('tab', value);
      for (const [key, item] of Object.entries(extra ?? {}))
        next.set(key, item);
    });
  const status = params.get('status');
  const filter: DeliveriesTabProps['filter'] = {
    ...(status === 'skipped' ||
    DELIVERY_OUTCOMES.includes(status as NotificationDeliveryOutcome)
      ? { status: status as DeliveriesTabProps['filter']['status'] }
      : {}),
    ...Object.fromEntries(
      (['channel', 'kind', 'q', 'range', 'page', 'pageSize'] as const)
        .map((key) => [key, params.get(key)] as const)
        .filter(([, value]) => value),
    ),
  };
  const select = (key: 'kindId' | 'delivery', id: string | null) =>
    update((next) => {
      if (key === 'kindId') next.delete('templateId');
      if (id) next.set(key, id);
      else next.delete(key);
    });
  return {
    loaded,
    reload,
    kinds,
    reloadKinds,
    refresh: () => {
      reload();
      reloadKinds();
      setRevision(Date.now());
    },
    refreshing: channelsLoading || kindsLoading || Boolean(loadingTabs[tab]),
    onTabLoadingChange,
    revision,
    failures,
    failuresDismissed:
      Boolean(lastFailedAt) && lastFailedAt <= (dismissedAt ?? ''),
    dismissFailures: () => {
      if (lastFailedAt) setDismissedAt(lastFailedAt);
    },
    tab,
    openTab,
    filter,
    selectedKind,
    selectedDelivery,
    adding: adding || addType !== null,
    setAdding: (next) => {
      setAdding(next);
      if (!next && addType !== null)
        update((query) => {
          query.delete('add');
        });
    },
    addType,
    guide,
    openGuide: setGuide,
    field,
    clearField: () =>
      update((next) => {
        next.delete('field');
      }),
    selectKind: (id) => select('kindId', id),
    selectDelivery: (id) => select('delivery', id),
    changeFilter: (change) =>
      update((next) => {
        for (const key of FILTER_PARAMS) {
          const value = change[key];
          if (value) next.set(key, value);
          else next.delete(key);
        }
      }),
  };
}
