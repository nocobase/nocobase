import {
  MailWorkspaceView,
  type MailWorkspacePageProps,
} from '@nocobase/app-plugin-mail/client/mail-workspace';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export type { MailWorkspacePageProps } from '@nocobase/app-plugin-mail/client/mail-workspace';

/** Composes the default Mail Workspace page. */
export default function MailWorkspacePage(
  props: MailWorkspacePageProps = {},
): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  return <MailWorkspaceView {...props} t={t} />;
}
