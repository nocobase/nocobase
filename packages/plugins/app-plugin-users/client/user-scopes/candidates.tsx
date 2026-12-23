import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import { ComboboxItem, ComboboxList } from '../components/ui/combobox.js';
import { USERS_NAMESPACE } from '../namespace.js';
import type { UserScopeUser } from '../user-client.js';
import type { ScopeCandidates } from './use-scope-candidates.js';

/** The list of a people combobox, with its loading, empty and failed states and Load more. */
export function ScopeCandidateList({
  candidates: { items, total, status, loading, loadMore },
}: {
  readonly candidates: ScopeCandidates;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const failed = status === 'failed' || status === 'forbidden';
  return (
    <>
      <ComboboxList>
        {(user: UserScopeUser) => (
          <ComboboxItem key={user.id} value={user}>
            <span className='flex min-w-0 flex-col'>
              <span className='truncate'>{user.name}</span>
              <span className='truncate text-xs text-muted-foreground'>
                {user.username ?? user.email}
              </span>
            </span>
          </ComboboxItem>
        )}
      </ComboboxList>
      {(!items.length || failed) && (
        <p
          role={failed ? 'alert' : 'status'}
          className='p-3 text-sm text-muted-foreground'
        >
          {status === 'forbidden'
            ? t('userScopes.errors.previewForbidden')
            : status === 'failed'
              ? t('userScopes.loadUsersFailed')
              : status === 'searching'
                ? t('userScopes.searching')
                : status === 'loading'
                  ? t('userScopes.loading')
                  : t('userScopes.noUsersFound')}
        </p>
      )}
      {items.length > 0 && items.length < total && (
        <div className='border-t p-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='w-full'
            disabled={loading}
            onClick={loadMore}
          >
            {loading
              ? t('userScopes.loading')
              : t('userScopes.loadMore', { shown: items.length, total })}
          </Button>
        </div>
      )}
    </>
  );
}
