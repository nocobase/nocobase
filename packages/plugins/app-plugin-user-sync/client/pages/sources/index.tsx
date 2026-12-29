import type { ReactElement } from 'react';
import { SourcesView } from '@nocobase/app-plugin-user-sync/client/page-kit';

/** User sync: every source with its settings at a glance and how its last sync ended. */
export default function UserSyncSourcesPage(): ReactElement {
  return <SourcesView />;
}
