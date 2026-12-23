import { useTranslation } from '@nocobase/i18n/client';
import { type ReactElement } from 'react';
import {
  PageContainer,
  PageHeader,
  Panel,
} from '@nocobase/app-plugin-authentication/client/settings-components';

import {
  useAccountSecurity,
  ProfilePanel,
  PasswordPanel,
  DevicesPanel,
  LinkedAccountsPanel,
  AuthenticatorSecurityPanels,
} from '@nocobase/app-plugin-authentication/client/page-parts/account-security-page';

export default function AccountSecurityPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authentication');
  const {
    client,
    sessions,
    accounts,
    user,
    currentToken,
    syncing,
    credential,
    profileChanged,
    passwordChanged,
  } = useAccountSecurity();
  return (
    <PageContainer>
      <PageHeader
        title={t('account.title')}
        description={t('account.description')}
      />
      <ProfilePanel
        client={client}
        name={user?.name ?? ''}
        onChanged={profileChanged}
      />
      <Panel title={t('account.signIn.title')}>
        <dl className='grid gap-x-4 gap-y-2 px-4 py-3 text-sm grid-cols-[6rem_minmax(0,1fr)] sm:grid-cols-[8rem_1fr]'>
          {user?.username ? (
            <>
              <dt className='text-muted-foreground'>
                {t('account.signIn.username')}
              </dt>
              <dd className='break-all'>{user.username}</dd>
            </>
          ) : null}
          <dt className='text-muted-foreground'>{t('account.signIn.email')}</dt>
          <dd className='break-all'>{user?.email}</dd>
        </dl>
        <p className='border-t px-4 py-2 text-xs text-muted-foreground'>
          {t('account.signIn.contactAdmin')}
        </p>
      </Panel>
      <PasswordPanel
        client={client}
        hasPassword={accounts.items ? Boolean(credential) : undefined}
        accounts={accounts}
        changedAt={credential?.updatedAt}
        otherDevices={
          sessions.items
            ? sessions.items.filter((item) => item.token !== currentToken)
                .length
            : undefined
        }
        onChanged={passwordChanged}
      />
      <DevicesPanel
        client={client}
        currentToken={currentToken}
        syncing={syncing}
        sessions={sessions}
      />
      <LinkedAccountsPanel client={client} accounts={accounts} />
      <AuthenticatorSecurityPanels
        client={client}
        user={user}
        accounts={accounts}
      />
    </PageContainer>
  );
}
