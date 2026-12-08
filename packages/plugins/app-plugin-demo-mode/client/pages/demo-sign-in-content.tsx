import type { useTranslation } from '@nocobase/i18n/client';
import { type ReactElement } from 'react';

import type { DemoSignInState } from './use-demo-sign-in.js';

/** The account chooser, including errors and automatic sign-in progress. */
export function DemoAccountChooser({
  t,
  state: { accounts, pending, refused, entering, enter },
}: {
  t: ReturnType<typeof useTranslation>['t'];
  state: DemoSignInState;
}): ReactElement {
  return (
    <>
      {refused ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('accounts.failed')}
        </p>
      ) : null}
      {accounts === null || entering ? (
        <p className='text-sm text-muted-foreground'>
          {t('accounts.entering')}
        </p>
      ) : accounts.length ? (
        <ul className='space-y-2'>
          {accounts.map((account) => (
            <li key={account.username}>
              <button
                type='button'
                disabled={pending !== null}
                onClick={() => void enter(account.username)}
                className='flex w-full items-center justify-between gap-3 rounded-lg border border-border px-4 py-3 text-left hover:bg-muted disabled:opacity-60'
              >
                <span className='min-w-0'>
                  <span className='block truncate font-medium'>
                    {account.name}
                  </span>
                  <span className='block truncate text-sm text-muted-foreground'>
                    {account.role}
                  </span>
                </span>
                <span className='shrink-0 text-sm text-muted-foreground'>
                  {pending === account.username
                    ? t('accounts.entering')
                    : account.current
                      ? t('accounts.current')
                      : t('accounts.enter')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className='text-sm text-muted-foreground'>
          {t('accounts.unavailable')}
        </p>
      )}
    </>
  );
}
