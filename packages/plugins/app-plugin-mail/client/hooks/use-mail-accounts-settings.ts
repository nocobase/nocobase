import { useMailPageTab, type MailSettingsTab } from './use-mail-page-tab.js';

/** The tabs available in personal Mail settings. */
export const MAIL_ACCOUNTS_TABS = [
  'accounts',
  'signatures',
  'templates',
  'labels',
  'activity',
] as const;

type MailAccountsTab = (typeof MAIL_ACCOUNTS_TABS)[number];

/** Selects a built-in or application-owned tab in personal Mail settings. */
export function useMailAccountsSettings<TExtra extends string = never>(
  initialTab: MailAccountsTab = 'accounts',
  {
    extraTabs = [],
  }: { readonly extraTabs?: readonly MailSettingsTab<TExtra>[] } = {},
): {
  readonly tab: MailAccountsTab | TExtra;
  readonly setTab: (key: MailAccountsTab | TExtra) => void;
  readonly extraTabs: readonly MailSettingsTab<TExtra>[];
} {
  const [tab, setTab] = useMailPageTab(
    [...MAIL_ACCOUNTS_TABS, ...extraTabs.map(({ key }) => key)],
    initialTab,
  );
  return { tab, setTab, extraTabs };
}
