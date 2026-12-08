import type { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useMemo, useState } from 'react';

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
  readonly overview?: MailSettingsOverview;
  readonly error?: string;
  readonly accountFilter?: string;
  readonly setAccountFilter: (id: string | undefined) => void;
  readonly refresh: () => void;
  readonly accounts: readonly MailAdminAccountView[];
  readonly members: readonly (readonly [string, string])[];
} {
  const mail = useMailClient();
  const [tab, setTab] = useMailPageTab(
    [...MAIL_SETTINGS_TABS, ...extraTabs.map(({ key }) => key)],
    initialTab,
  );
  const [overview, setOverview] = useState<MailSettingsOverview>();
  const [accounts, setAccounts] = useState<readonly MailAdminAccountView[]>([]);
  const [error, setError] = useState<string>();
  const [accountFilter, setAccountFilter] = useState<string>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([mail.getSettingsOverview(), mail.listManagedAccounts()])
      .then(([nextOverview, nextAccounts]) => {
        if (!active) return;
        setOverview(nextOverview);
        setAccounts(nextAccounts);
        setError(undefined);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(
            mailErrorMessage(
              cause,
              t('errors.requestFailed', {
                defaultValue: 'Mail request failed.',
              }),
            ),
          );
      });
    return () => {
      active = false;
    };
  }, [mail, t, version]);

  const members = useMemo(() => {
    const names = new Map<string, string>();
    for (const account of accounts)
      names.set(account.userId, account.ownerName ?? account.userId);
    return [...names].sort((left, right) => left[1].localeCompare(right[1]));
  }, [accounts]);
  return {
    tab,
    setTab,
    extraTabs,
    overview,
    error,
    accountFilter,
    setAccountFilter,
    refresh: () => setVersion((value) => value + 1),
    accounts,
    members,
  };
}
