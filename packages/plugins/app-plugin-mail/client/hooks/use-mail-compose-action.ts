import type { AppClientRouteSidebarActionState } from '@nocobase/app-client/plugins';

import { EMPTY_MAIL_COMPOSER } from '../contracts/composer.js';
import { useMailWorkspaceState } from './use-mail-workspace.js';

/**
 * Compose in the Mail route sidebar (`sidebar.primaryAction`): opens the composer the Mail pages share. Left out for
 * people who may not use Mail or have no account, and disabled while the account cannot send or a composer is open.
 */
export function useMailComposeAction():
  AppClientRouteSidebarActionState | undefined {
  const navigation = useMailWorkspaceState();
  if (!navigation || navigation.accounts.length === 0) return undefined;
  const { canSend, composerRequest, openComposer } = navigation;
  return {
    disabled: !canSend || Boolean(composerRequest),
    onSelect: () => openComposer(EMPTY_MAIL_COMPOSER),
  };
}
