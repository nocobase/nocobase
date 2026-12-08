import type { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useMemo, useState } from 'react';

import {
  mailErrorMessage,
  type MailAdminAccountView,
  type MailSettingsOverview,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { useMailPageTab } from './use-mail-page-tab.js';

/** The tabs available in Mail system settings. */
export const MAIL_SETTINGS_TABS = [
  'providers',
  'accounts',
  'syncRuns',
  'submissions',
  'runtime',
] as const;

/** Loads the Mail Settings data and provides the actions used by its view. */
export function useMailSettings(
  t: ReturnType<typeof useTranslation>['t'],
  initialTab: (typeof MAIL_SETTINGS_TABS)[number] = 'providers',
): {
  readonly tab: (typeof MAIL_SETTINGS_TABS)[number];
  readonly setTab: (tab: (typeof MAIL_SETTINGS_TABS)[number]) => void;
  readonly overview?: MailSettingsOverview;
  readonly error?: string;
  readonly accountFilter?: string;
  readonly setAccountFilter: (id: string | undefined) => void;
  readonly refresh: () => void;
  readonly accounts: readonly MailAdminAccountView[];
  readonly members: readonly (readonly [string, string])[];
} {
  const mail = useMailClient();
  const [tab, setTab] = useMailPageTab(MAIL_SETTINGS_TABS, initialTab);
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
    overview,
    error,
    accountFilter,
    setAccountFilter,
    refresh: () => setVersion((value) => value + 1),
    accounts,
    members,
  };
}
