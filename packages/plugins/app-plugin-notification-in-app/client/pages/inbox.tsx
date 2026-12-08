import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import {
  InboxLayout,
  InboxList,
  InboxRail,
  InboxWorkspace,
  InboxWorkspaceDetail,
  InboxWorkspaceHeader,
} from '@nocobase/app-plugin-notification-in-app/client';

/** Compose the inbox from the registered sources and renderers. */
export default function InboxRoutePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification-in-app');
  return (
    <InboxWorkspace
      title={t('inbox.title', { defaultValue: 'Inbox' })}
      description={t('inbox.description', {
        defaultValue: 'Notifications and requests sent to you.',
      })}
      render={({ showsDetail, header, rail, list, detail }) => (
        <InboxLayout
          showsDetail={showsDetail}
          header={<InboxWorkspaceHeader {...header} />}
          rail={<InboxRail {...rail} />}
          list={<InboxList {...list} />}
          detail={<InboxWorkspaceDetail {...detail} />}
        />
      )}
    />
  );
}
