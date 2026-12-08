import { useMailPageTab } from './use-mail-page-tab.js';

/** The tabs available in personal Mail settings. */
export const MAIL_ACCOUNTS_TABS = [
  'accounts',
  'signatures',
  'templates',
  'labels',
  'activity',
] as const;

/** Loads the Mail Accounts Settings data and provides the actions used by its view. */
export function useMailAccountsSettings(
  initialTab: (typeof MAIL_ACCOUNTS_TABS)[number] = 'accounts',
): {
  readonly tab: (typeof MAIL_ACCOUNTS_TABS)[number];
  readonly setTab: (key: (typeof MAIL_ACCOUNTS_TABS)[number]) => void;
} {
  const [tab, setTab] = useMailPageTab(MAIL_ACCOUNTS_TABS, initialTab);
  return { tab, setTab };
}
