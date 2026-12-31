import type { useTranslation } from '@nocobase/i18n/client';

import type { MailboxSidebarLabels } from '../components/mailbox-sidebar.js';
import type {
  MailDefaultFolderNames,
  MailSystemFolderNames,
} from './mail-folders.js';

/** The sidebar's wording in the plugin's namespace, shared by the workspace's own column and the route sidebar. */
export function mailboxSidebarLabels(
  t: ReturnType<typeof useTranslation>['t'],
  folderNames: MailDefaultFolderNames,
  systemFolderNames: MailSystemFolderNames,
): MailboxSidebarLabels {
  return {
    account: t('dev.account', { defaultValue: 'Account' }),
    allAccounts: t('workspace.allAccounts', { defaultValue: 'All accounts' }),
    unread: t('workspace.unreadOnly', { defaultValue: 'Unread' }),
    starred: t('workspace.starredOnly', { defaultValue: 'Starred' }),
    folders: t('workspace.folders', { defaultValue: 'Folders' }),
    accounts: t('workspace.accounts', { defaultValue: 'Accounts' }),
    labels: t('workspace.labels', { defaultValue: 'Labels' }),
    needsReauthorization: t('pages.workspace.needsReauthorization', {
      defaultValue: 'Needs reauthorization',
    }),
    noMatches: t('workspace.noMatchingAccounts', {
      defaultValue: 'No matching accounts',
    }),
    compose: t('workspace.compose', { defaultValue: 'Compose' }),
    folderNames,
    systemFolderNames,
  };
}
