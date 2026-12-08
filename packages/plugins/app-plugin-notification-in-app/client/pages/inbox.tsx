import type { ReactElement } from 'react';

import { InboxPage } from '@nocobase/app-plugin-notification-in-app/client';

/** Route `inbox`: the inbox page with the registered renderers and pending sources. */
export default function InboxRoutePage(): ReactElement {
  return <InboxPage />;
}
