import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';

import { Button } from '../components/ui/button.js';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxValue,
  useComboboxAnchor,
} from '../components/ui/combobox.js';
import { USERS_NAMESPACE } from '../namespace.js';
import { UsersClient, type UserScopeUser } from '../user-client.js';
import { ScopeCandidateList } from './candidates.js';
import { useScopeCandidates } from './use-scope-candidates.js';
import type { UserScopeParamsEditorProps } from './registry.js';

export interface SpecificUsersParams {
  readonly userIds: readonly string[];
}

/**
 * Chooses people by name: the list searches the server as the user types and loads further pages on request, so it
 * stays usable with any number of accounts. Saved people that are disabled or gone show as unavailable.
 */
export function SpecificUsersEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<SpecificUsersParams>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const anchor = useComboboxAnchor();
  const [known, setKnown] = useState<ReadonlyMap<string, UserScopeUser>>(
    () => new Map(),
  );
  const [missing, setMissing] = useState<ReadonlySet<string>>(() => new Set());
  // Reading the saved people's names failed; `namesAttempt` counts the viewer's retries.
  const [namesError, setNamesError] = useState(false);
  const [namesAttempt, setNamesAttempt] = useState(0);
  const userIds = value.userIds;

  const remember = useCallback(
    (users: readonly UserScopeUser[]) =>
      setKnown((current) => {
        const next = new Map(current);
        for (const user of users) next.set(user.id, user);
        return next;
      }),
    [],
  );

  // Names for saved ids the list has not shown yet.
  const unnamed = userIds.filter((id) => !known.has(id) && !missing.has(id));
  const unnamedKey = unnamed.join(',');
  useEffect(() => {
    if (!unnamedKey) return;
    const ids = unnamedKey.split(',').slice(0, 100);
    let active = true;
    void client.listScopeCandidates({ ids }).then(
      (page) => {
        if (!active) return;
        setNamesError(false);
        remember(page.items);
        const found = new Set(page.items.map((user) => user.id));
        setMissing((current) => {
          const next = new Set(current);
          for (const id of ids) if (!found.has(id)) next.add(id);
          return next;
        });
      },
      () => {
        if (active) setNamesError(true);
      },
    );
    return () => {
      active = false;
    };
  }, [client, unnamedKey, remember, namesAttempt]);

  const candidates = useScopeCandidates(client, { disabled, onLoad: remember });

  const selected = userIds.map(
    (id): UserScopeUser =>
      known.get(id) ?? {
        id,
        name: missing.has(id)
          ? t('userScopes.unavailableUser')
          : namesError
            ? id
            : '…',
        email: '',
      },
  );
  const describedBy = error ? errorId : undefined;

  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      <Combobox<UserScopeUser, true>
        multiple
        items={candidates.items}
        filter={null}
        value={selected}
        disabled={disabled}
        open={candidates.open}
        onOpenChange={candidates.onOpenChange}
        itemToStringLabel={(user) => user.name}
        itemToStringValue={(user) => user.id}
        isItemEqualToValue={(item, current) => item.id === current.id}
        onInputValueChange={(input, details) =>
          candidates.onInput(input, details.reason)
        }
        onValueChange={(next) => {
          remember(next.filter((user) => user.email));
          onChange({ userIds: next.map((user) => user.id) });
        }}
      >
        <ComboboxChips ref={anchor} className='w-full'>
          <ComboboxValue>
            {(users: UserScopeUser[]) => (
              <>
                {users.map((user) => (
                  <ComboboxChip
                    key={user.id}
                    className={
                      missing.has(user.id)
                        ? 'bg-destructive/10 text-destructive'
                        : undefined
                    }
                    title={user.email || user.id}
                  >
                    <span className='max-w-48 truncate'>{user.name}</span>
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  aria-label={t('userScopes.searchUsersFor', { label })}
                  aria-invalid={Boolean(error)}
                  aria-describedby={describedBy}
                  placeholder={users.length ? '' : t('userScopes.searchUsers')}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ScopeCandidateList candidates={candidates} />
        </ComboboxContent>
      </Combobox>
      {namesError && unnamed.length ? (
        <p
          role='alert'
          className='flex flex-wrap items-center gap-2 text-sm text-destructive'
        >
          {t('userScopes.loadNamesFailed')}
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => {
              setNamesError(false);
              setNamesAttempt((count) => count + 1);
            }}
          >
            {t('listFeedback.retry')}
          </Button>
        </p>
      ) : null}
    </div>
  );
}
