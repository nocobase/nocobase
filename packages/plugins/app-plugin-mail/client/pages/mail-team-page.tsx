import { MailReadAccess } from '@nocobase/app-plugin-mail/client';
import {
  MailTeamView,
  useMailTeam,
} from '@nocobase/app-plugin-mail/client/mail-team';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Composes the default Mail Team page. */
export default function MailTeamPage(): ReactElement {
  return (
    <MailReadAccess action='teamView'>
      <Content />
    </MailReadAccess>
  );
}

function Content(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  const state = useMailTeam(t);
  return <MailTeamView t={t} state={state} />;
}
