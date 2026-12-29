import type { ReactElement } from 'react';
import { RecordsView } from '@nocobase/app-plugin-user-sync/client/page-kit';

/** User sync › History: every sync that was confirmed, and how it ended. */
export default function UserSyncRecordsPage(): ReactElement {
  return <RecordsView />;
}
