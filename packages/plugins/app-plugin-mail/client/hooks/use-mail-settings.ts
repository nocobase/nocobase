import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  mailErrorMessage,
  type MailAdminAccountView,
  type MailSettingsOverview,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { useMailPageTab, type MailSettingsTab } from './use-mail-page-tab.js';

/** The tabs available in Mail system settings. */
export const MAIL_SETTINGS_TABS = [
  'providers',
  'accounts',
  'syncRuns',
  'submissions',
  'runtime',
] as const;

type MailSystemTab = (typeof MAIL_SETTINGS_TABS)[number];

/** One request of the settings page: each loads, fails and retries on its own, so one failure leaves the rest usable. */
export interface MailSettingsResource<T> {
  readonly data?: T;
  /**
   * Why the last attempt failed; the previous data, if any, stays. Without data it is kept while the request is tried
   * again, until that settles.
   */
  readonly error?: string;
  readonly loading: boolean;
  readonly reload: () => void;
}

/** Filters another tab opens with, such as the accounts of one Provider or the sync runs of one account. */
export interface MailSettingsFilters {
  readonly accounts?: { readonly status?: string; readonly provider?: string };
  readonly logs?: {
    readonly status?: string;
    readonly window?: 'day' | 'week' | 'month' | 'all';
    readonly userId?: string;
    readonly account?: { readonly id: string; readonly label: string };
  };
}

/** How many sync runs and sends failed in the 24 hours before the page was opened or refreshed. */
export interface MailSettingsFailures {
  readonly syncRuns: number;
  readonly submissions: number;
  /** When the latest of each kind failed, as an ISO time; absent without failures or from an older server. */
  readonly latest?: {
    readonly syncRuns?: string;
    readonly submissions?: string;
  };
}

const DAY_MS = 24 * 60 * 60_000;

/**
 * Loads one request again whenever `key` or the loader changes, keeping the last data while it reloads. Until it is
 * `enabled` nothing is requested.
 */
function useMailResource<T>(
  load: () => Promise<T>,
  key: number,
  fallbackError: string,
  enabled = true,
): MailSettingsResource<T> {
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(
    () => ({ load, key, attempt, enabled }),
    [load, key, attempt, enabled],
  );
  const [settled, setSettled] = useState<{
    readonly request: object;
    readonly error?: string;
  }>();
  const [data, setData] = useState<T>();
  useEffect(() => {
    if (!request.enabled) return;
    let active = true;
    request.load().then(
      (next) => {
        if (!active) return;
        setData(next);
        setSettled({ request });
      },
      (cause: unknown) => {
        if (active)
          setSettled({
            request,
            error: mailErrorMessage(cause, fallbackError),
          });
      },
    );
    return () => {
      active = false;
    };
  }, [request, fallbackError]);
  const current = settled?.request === request ? settled : undefined;
  return {
    data,
    error: (current ?? (data === undefined ? settled : undefined))?.error,
    loading: request.enabled && !current,
    reload: useCallback(() => setAttempt((value) => value + 1), []),
  };
}

/** Loads Mail settings and selects a built-in or application-owned tab. */
export function useMailSettings<TExtra extends string = never>(
  t: ReturnType<typeof useTranslation>['t'],
  initialTab: MailSystemTab = 'providers',
  {
    extraTabs = [],
  }: { readonly extraTabs?: readonly MailSettingsTab<TExtra>[] } = {},
): {
  readonly tab: MailSystemTab | TExtra;
  readonly setTab: (tab: MailSystemTab | TExtra) => void;
  readonly extraTabs: readonly MailSettingsTab<TExtra>[];
  /** Providers, account totals and the runtime configuration. */
  readonly overview: MailSettingsResource<MailSettingsOverview>;
  /**
   * Every member's accounts, to name the owner and address of a log row and to choose a member. They are loaded the
   * first time a log tab is shown, and with every refresh after that.
   */
  readonly accounts: MailSettingsResource<readonly MailAdminAccountView[]>;
  readonly failures: MailSettingsResource<MailSettingsFailures>;
  /** Members who own an account, by name. */
  readonly members: readonly (readonly [string, string])[];
  /** Changes on every refresh, so each tab reloads. */
  readonly refreshKey: number;
  /** When the current tab was opened or the page last refreshed: the logs' time window ends here. */
  readonly asOf: number;
  readonly refresh: () => void;
  /** The filters the current tab was opened with, and a counter that changes each time another tab opens one. */
  readonly filters: MailSettingsFilters;
  readonly filtersKey: number;
  /** Opens a tab with filters, such as the accounts of one Provider. */
  readonly open: (tab: MailSystemTab, filters?: MailSettingsFilters) => void;
} {
  const mail = useMailClient();
  const [tab, setTab] = useMailPageTab(
    [...MAIL_SETTINGS_TABS, ...extraTabs.map(({ key }) => key)],
    initialTab,
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const [asOf, setAsOf] = useState(() => Date.now());
  const [intent, setIntent] = useState<{
    filters: MailSettingsFilters;
    key: number;
  }>({ filters: {}, key: 0 });
  const requestFailed = t('errors.requestFailed', {
    defaultValue: 'Mail request failed.',
  });

  const overview = useMailResource(
    useCallback(() => mail.getSettingsOverview(), [mail]),
    refreshKey,
    requestFailed,
  );
  // Only the log tabs need every account, so the page does not load them before one is shown.
  const [accountsWanted, setAccountsWanted] = useState(false);
  if (!accountsWanted && (tab === 'syncRuns' || tab === 'submissions'))
    setAccountsWanted(true);
  const accounts = useMailResource(
    useCallback(() => mail.listManagedAccounts(), [mail]),
    refreshKey,
    requestFailed,
    accountsWanted,
  );
  const failures = useMailResource(
    useCallback(() => {
      const from = new Date(Date.now() - DAY_MS).toISOString();
      const request = { statuses: ['failed'], from, pageSize: 1 };
      return Promise.all([
        mail.listManagedSyncRunsPage(request),
        mail.listManagedSubmissionsPage(request),
      ]).then(([syncRuns, submissions]) => ({
        syncRuns: syncRuns.total ?? syncRuns.items.length,
        submissions: submissions.total ?? submissions.items.length,
        latest: {
          ...(syncRuns.latestUpdatedAt
            ? { syncRuns: syncRuns.latestUpdatedAt }
            : {}),
          ...(submissions.latestUpdatedAt
            ? { submissions: submissions.latestUpdatedAt }
            : {}),
        },
      }));
    }, [mail]),
    refreshKey,
    requestFailed,
  );

  const members = useMemo(() => {
    const names = new Map<string, string>();
    for (const account of accounts.data ?? [])
      names.set(account.userId, account.ownerName ?? account.userId);
    return [...names].sort((left, right) => left[1].localeCompare(right[1]));
  }, [accounts.data]);

  const select = useCallback(
    (next: MailSystemTab | TExtra) => {
      setIntent((current) => ({ filters: {}, key: current.key + 1 }));
      setAsOf(Date.now());
      setTab(next);
    },
    [setTab],
  );
  const open = useCallback(
    (next: MailSystemTab, filters: MailSettingsFilters = {}) => {
      setIntent((current) => ({ filters, key: current.key + 1 }));
      setAsOf(Date.now());
      setTab(next);
    },
    [setTab],
  );

  return {
    tab,
    setTab: select,
    extraTabs,
    overview,
    accounts,
    failures,
    members,
    refreshKey,
    asOf,
    refresh: useCallback(() => {
      setAsOf(Date.now());
      setRefreshKey((value) => value + 1);
    }, []),
    filters: intent.filters,
    filtersKey: intent.key,
    open,
  };
}
