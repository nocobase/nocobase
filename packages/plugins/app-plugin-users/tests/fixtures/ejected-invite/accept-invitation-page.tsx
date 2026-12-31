// An application's ejected copy of client/pages/accept-invitation-page.tsx with its own layout: no language switch and
// a note under the form. It imports only the plugin's public client entry and `#` aliases, so this rendering and
// accepting an invitation is what shows the public surface is enough for that change.
import {
  InvitationAcceptForm,
  InvitationProblem,
  useInvitationPage,
} from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { Spinner } from '#components/ui/spinner';

export default function AcceptInvitationPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-users');
  const page = useInvitationPage();
  const { lookup } = page;
  return (
    <main>
      <h1>{t('accept.title')}</h1>
      {page.joined || lookup.state === 'loading' ? (
        <Spinner aria-label={t('accept.loading')} />
      ) : lookup.state === 'failed' ? (
        <InvitationProblem>
          {t(`accept.errors.${lookup.error}`)}
        </InvitationProblem>
      ) : (
        <InvitationAcceptForm page={page} invitation={lookup.invitation} />
      )}
      <p>Acme terms apply.</p>
    </main>
  );
}
