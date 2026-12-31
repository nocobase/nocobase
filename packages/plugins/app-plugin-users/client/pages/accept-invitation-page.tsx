import {
  InvitationAcceptForm,
  InvitationLanguageSelect,
  InvitationLoginLink,
  InvitationProblem,
  InvitationSignInAgain,
  useInvitationPage,
} from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import { Spinner } from '#components/ui/spinner';

function Status({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <p
      role='status'
      className='flex items-center gap-2 text-sm text-muted-foreground'
    >
      <Spinner aria-hidden='true' />
      {children}
    </p>
  );
}

/**
 * `/invite/:token`, the page an invitation email links to. It shows who invited the visitor, takes a name and a
 * password, creates the account and signs in. Existing accounts accept only from their matching session; visitors
 * signed in as another account must sign out first. Applications may replace it (`INVITE_ROUTE_ID`) to match their
 * own sign-in pages.
 */
export default function AcceptInvitationPage(): ReactElement {
  // The plugin's namespace, written out so that an application's locale checks see these keys are the plugin's.
  const { t } = useTranslation('@nocobase/app-plugin-users');
  const page = useInvitationPage();
  const { lookup } = page;

  let body: ReactNode;
  if (page.joined) body = <Status>{t('accept.submitting')}</Status>;
  else if (lookup.state === 'loading')
    body = <Status>{t('accept.loading')}</Status>;
  else if (lookup.state === 'failed')
    body = (
      <div className='space-y-5'>
        <InvitationProblem>
          {/* Accepted here, but the session that followed was not the new account's. */}
          {lookup.error === 'accepted' && page.signInFailed
            ? t('accept.signInFailed')
            : t(`accept.errors.${lookup.error}`)}
        </InvitationProblem>
        {lookup.error !== 'accepted' ? null : page.signInFailed ? (
          <InvitationSignInAgain />
        ) : (
          <InvitationLoginLink />
        )}
      </div>
    );
  else
    body = (
      // Keyed by the link, so another link's form never keeps this one's input or state.
      <InvitationAcceptForm
        key={page.token}
        page={page}
        invitation={lookup.invitation}
      />
    );

  return (
    <main className='flex min-h-svh items-center justify-center p-4'>
      <div className='w-full max-w-sm space-y-6 rounded-xl border bg-card p-6 text-card-foreground shadow-sm'>
        <header className='space-y-2'>
          <div className='flex items-start justify-between gap-3'>
            <h1 className='text-xl font-semibold'>{t('accept.title')}</h1>
            <InvitationLanguageSelect />
          </div>
          {lookup.state === 'open' ? (
            <>
              <p className='text-sm text-muted-foreground'>
                {t('accept.description', {
                  inviter: lookup.invitation.inviterName,
                })}
              </p>
              {lookup.invitation.summary.length ? (
                <p className='text-sm text-muted-foreground'>
                  {t('accept.summary', {
                    items: lookup.invitation.summary.join(
                      t('accept.summarySeparator'),
                    ),
                  })}
                </p>
              ) : null}
            </>
          ) : null}
        </header>
        {body}
      </div>
    </main>
  );
}
