import type { ReactElement } from 'react';
import { SyncView } from '@nocobase/app-plugin-user-sync/client/page-kit';

/** Current sync: read, review, preview, confirm and see what was written. */
export default function UserSyncSyncPage(): ReactElement {
  return <SyncView />;
}
