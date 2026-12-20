import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { AppClientBadge } from '@nocobase/app-client';

import { MAIL_ACCESS } from '../../shared/access.js';
import { useMailWorkspaceContext } from './use-mail-workspace.js';
import { useMailUnreadCount } from './use-mail-unread-count.js';

/** The unread count beside the Mail navigation entry, from the same request and realtime topic as the page. */
export function useMailNavigationBadge(): AppClientBadge | undefined {
  const { can } = useCan(MAIL_ACCESS.workspace);
  const { unreadCount } = useMailUnreadCount(can);
  return unreadCount ? { count: unreadCount } : undefined;
}

/**
 * A red mark beside Mail settings while an account must be reconnected, read from the Mail navigation the Mail pages
 * share: it shows where that navigation is loaded, inside the Mail workspace.
 */
export function useMailReauthBadge(): AppClientBadge | undefined {
  const workspace = useMailWorkspaceContext();
  const count = workspace?.navigation?.reauthorizationAccounts.length ?? 0;
  return count ? { count, tone: 'attention' } : undefined;
}
