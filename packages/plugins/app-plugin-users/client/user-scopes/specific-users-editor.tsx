import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '../components/ui/combobox.js';
import { USERS_NAMESPACE } from '../namespace.js';
import { UsersClient, type UserScopeUser } from '../user-client.js';
import type { UserScopeParamsEditorProps } from './registry.js';

export interface SpecificUsersParams {
  readonly userIds: readonly string[];
}

const PAGE_SIZE = 20;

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
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<{
    readonly search: string;
    readonly items: readonly UserScopeUser[];
    readonly page: number;
    readonly total: number;
  }>();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  // Reading the saved people's names failed; `namesAttempt` counts the viewer's retries.
  const [namesError, setNamesError] = useState(false);
  const [namesAttempt, setNamesAttempt] = useState(0);
  const request = useRef(0);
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

  const load = useCallback(
    (term: string, page: number) => {
      const id = ++request.current;
      setLoading(true);
      setLoadError(false);
      client.listScopeCandidates({ q: term, page, pageSize: PAGE_SIZE }).then(
        (result) => {
          if (id !== request.current) return;
          remember(result.items);
          setResults((current) => ({
            search: term,
            page,
            total: result.total,
            // A person who moved to an earlier page while paging is listed once.
            items:
              page > 1 && current?.search === term
                ? [
                    ...current.items,
                    ...result.items.filter(
                      (user) =>
                        !current.items.some((shown) => shown.id === user.id),
                    ),
                  ]
                : result.items,
          }));
          setLoading(false);
        },
        () => {
          if (id !== request.current) return;
          setLoadError(true);
          setLoading(false);
        },
      );
    },
    [client, remember],
  );

  // Searches once typing pauses, while the list is open.
  useEffect(() => {
    const term = query.trim();
    if (!open || term === search) return;
    const timer = setTimeout(() => {
      setSearch(term);
      load(term, 1);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, search, open, load]);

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
  // Only the answer for what the search box says now can be chosen: while a changed term waits for its answer, the
  // previous term's people are not offered, so none of them is picked by mistake under the new name.
  const term = query.trim();
  const current = results?.search === term ? results : undefined;
  const items = current?.items ?? [];
  const hasMore = current ? current.items.length < current.total : false;
  const describedBy = error ? errorId : undefined;

  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      <Combobox<UserScopeUser, true>
        multiple
        items={items}
        filter={null}
        value={selected}
        disabled={disabled}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next && !disabled) {
            // Each opening starts from an empty search, so the previous term is never sent again.
            setQuery('');
            setSearch('');
            load('', 1);
          }
        }}
        itemToStringLabel={(user) => user.name}
        itemToStringValue={(user) => user.id}
        isItemEqualToValue={(item, current) => item.id === current.id}
        onInputValueChange={(input, details) => {
          if (
            details.reason === 'input-change' ||
            details.reason === 'input-clear'
          )
            setQuery(input);
        }}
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
          {(!items.length || loadError) && (
            <p
              role={loadError ? 'alert' : 'status'}
              className='p-3 text-sm text-muted-foreground'
            >
              {loadError
                ? t('userScopes.loadUsersFailed')
                : !current && term
                  ? t('userScopes.searching')
                  : loading || !current
                    ? t('userScopes.loading')
                    : t('userScopes.noUsersFound')}
            </p>
          )}
          {hasMore && (
            <div className='border-t p-1'>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='w-full'
                disabled={loading}
                onClick={() => load(current!.search, current!.page + 1)}
              >
                {loading
                  ? t('userScopes.loading')
                  : t('userScopes.loadMore', {
                      shown: current!.items.length,
                      total: current!.total,
                    })}
              </Button>
            </div>
          )}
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
