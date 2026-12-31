import type { AppClientRouteSidebarContentProps } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { useRef, type ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { MAIL_PAGE_PATH } from '../../shared/paths.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { mailboxSidebarLabels } from '../lib/mailbox-sidebar-labels.js';
import { MailboxSidebar } from './mailbox-sidebar.js';
import { useMailComposeAction } from '../hooks/use-mail-compose-action.js';
import { useMailWorkspaceState } from '../hooks/use-mail-workspace.js';

/**
 * The Mail route sidebar's content (`sidebar.contentLoader`): the account picker, the folders and the labels of the
 * shared Mail navigation, and Compose in a shell that does not draw the sidebar's primary action itself. Picking one shows it on the Mail page, from Team mailboxes or Mail settings too, and
 * closes the phone drawer. People who may only read Team mailboxes see nothing here: the sidebar's footer links them.
 */
export default function MailRouteSidebar({
  collapsed,
  closeMobile,
  primaryActionShown,
}: AppClientRouteSidebarContentProps): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const navigation = useMailWorkspaceState();
  const compose = useMailComposeAction();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // One pick can make several selections, such as Unread clearing the folder and the label, and still navigates once.
  const picking = useRef(false);
  if (!navigation || navigation.accounts.length === 0) return null;
  const {
    accounts,
    accountId,
    customLabels,
    folderId,
    folderAccountId,
    folders,
    accountFolderGroups,
    labelId,
    smartView,
    counts,
  } = navigation;
  // Picking a mailbox away from the Mail page goes back to it.
  const show = (select: () => void): void => {
    select();
    if (picking.current) return;
    picking.current = true;
    queueMicrotask(() => {
      picking.current = false;
      if (pathname !== MAIL_PAGE_PATH) void navigate(MAIL_PAGE_PATH);
      closeMobile();
    });
  };
  return (
    <MailboxSidebar
      variant='route'
      collapsed={collapsed}
      showSelection={pathname === MAIL_PAGE_PATH}
      accountId={accountId}
      accounts={accounts}
      customLabels={customLabels}
      folderId={folderId}
      folderAccountId={folderAccountId}
      folders={folders}
      accountFolderGroups={accountFolderGroups}
      labelId={labelId}
      labels={mailboxSidebarLabels(
        t,
        navigation.folderNames,
        navigation.systemFolderNames,
      )}
      counts={counts}
      onCompose={
        primaryActionShown || !compose
          ? undefined
          : () => {
              closeMobile();
              compose.onSelect();
            }
      }
      composeDisabled={compose?.disabled}
      onAccountChange={(value) => show(() => navigation.selectAccount(value))}
      onFolderChange={(value, owner) =>
        show(() => navigation.selectFolder(value, owner))
      }
      onLabelChange={(value) => show(() => navigation.selectLabel(value))}
      onSmartViewChange={(value) =>
        show(() => navigation.selectSmartView(value))
      }
      smartView={smartView}
    />
  );
}
