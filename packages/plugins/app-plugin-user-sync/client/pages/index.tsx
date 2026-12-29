import type { ReactElement } from 'react';
import { UserSyncTabs } from '@nocobase/app-plugin-user-sync/client/page-kit';

/** User sync: opens the Sources tab, and holds the tabs. */
export default function UserSyncPage(): ReactElement {
  return <UserSyncTabs />;
}
