import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import { CircleAlertIcon, SearchXIcon } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';

import type { ReviewAccount, ReviewUser } from '../../../shared/runs.js';
import {
  DataTable,
  DataTableFilter,
  DataTableSearch,
} from '../../components/data-table/index.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../lib/pagination.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { useRunText } from '../runs/run-text.js';
import {
  chosenAccounts,
  filterReview,
  IGNORE_ONCE,
  linkable,
  type Choices,
  type ReviewChoice,
  type ReviewFilter,
} from './choices.js';
import type { SyncProcess } from './use-sync.js';

const FILTERS: readonly ReviewFilter[] = ['all', 'manual', 'chosen'];

/** What the cells need of the choices. Not part of the rows, which would mount every cell again on each choice. */
const ChoiceContext = createContext<{
  readonly choices: Choices;
  readonly accounts: ReadonlyMap<string, number>;
  readonly refused: readonly number[];
  readonly disabled: boolean;
  readonly choose: (change: Choices) => void;
}>({
  choices: new Map(),
  accounts: new Map(),
  refused: [],
  disabled: false,
  choose: () => {},
});

/** The users that may be somebody who already has an account, each with what to do about it. */
export function ReviewContent({
  sync: { choices, choose, refused, problem, pending },
  users,
}: {
  readonly sync: SyncProcess;
  readonly users: readonly ReviewUser[];
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const toaster = useToaster();
  const text = useRunText();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const first = () =>
    setPagination(({ pageSize }) => ({ pageIndex: 0, pageSize }));
  const searched = useMemo(
    () => filterReview(users, choices, search, 'all'),
    [users, choices, search],
  );
  const shown = useMemo(
    () => filterReview(searched, choices, '', filter),
    [searched, choices, filter],
  );
  const lastPage = Math.max(
    0,
    Math.ceil(shown.length / pagination.pageSize) - 1,
  );

  // The first user whose choice was refused, wherever it is.
  const [seenRefused, setSeenRefused] = useState(refused);
  if (refused !== seenRefused) {
    setSeenRefused(refused);
    const index = users.findIndex(({ position }) => refused.includes(position));
    if (index >= 0 && refused.length > seenRefused.length) {
      setSearch('');
      setFilter('all');
      setPagination(({ pageSize }) => ({
        pageIndex: Math.floor(index / pageSize),
        pageSize,
      }));
    }
  }
  useEffect(() => {
    if (refused.length)
      document
        .querySelector<HTMLElement>('[data-review] [aria-invalid="true"]')
        ?.focus();
    // Only once the refusal arrives, not while its users are corrected one by one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem]);

  const bulk = shown.flatMap((user): (readonly [number, string])[] => {
    const [account] = linkable(user);
    return user.bulkLinkable && account ? [[user.position, account.id]] : [];
  });
  const linkInBulk = () => {
    choose(
      new Map(
        bulk.map(([position, targetId]) => [
          position,
          { action: 'link', targetId },
        ]),
      ),
    );
    toaster.show({
      type: 'success',
      title: t('review.linkedInBulk', {
        count: bulk.length,
        value: text.number(bulk.length),
      }),
    });
  };
  const ignoreAll = () => {
    choose(
      new Map(
        shown.map(({ position }) => [position, { action: 'ignoreAlways' }]),
      ),
    );
    toaster.show({
      type: 'success',
      title: t('review.ignoredAll', {
        count: shown.length,
        value: text.number(shown.length),
      }),
    });
  };

  const columns = useMemo(
    (): ColumnDef<ReviewUser>[] => [
      {
        id: 'source',
        header: t('review.source'),
        cell: ({ row }) => (
          <div className='min-w-40'>
            <SourcePerson user={row.original} />
          </div>
        ),
      },
      {
        id: 'existing',
        header: t('review.existing'),
        cell: ({ row }) => (
          <div className='min-w-40'>
            <ExistingAccounts user={row.original} />
          </div>
        ),
      },
      {
        id: 'reason',
        header: t('review.reason'),
        cell: ({ row }) => (
          <div className='min-w-40'>
            <Reasons user={row.original} />
          </div>
        ),
      },
      {
        id: 'action',
        header: t('review.action'),
        cell: ({ row }) => (
          <div className='w-56'>
            <ActionSelect user={row.original} />
          </div>
        ),
      },
    ],
    [t],
  );
  const context = useMemo(
    () => ({
      choices,
      accounts: chosenAccounts(choices),
      refused,
      disabled: !!pending,
      choose,
    }),
    [choices, refused, pending, choose],
  );
  const filtered = search !== '' || filter !== 'all';
  const option = (value: ReviewFilter) =>
    value === 'all'
      ? t('review.filter.all')
      : t('outcome.option', {
          outcome: t(`review.filter.${value}`),
          value: text.number(filterReview(searched, choices, '', value).length),
        });
  return (
    <ChoiceContext.Provider value={context}>
      {problem ? (
        <Alert variant='destructive'>
          <CircleAlertIcon />
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : null}
      <div data-review=''>
        <DataTable
          columns={columns}
          data={shown}
          getRowId={(user) => String(user.position)}
          paginationState={{
            pageIndex: Math.min(pagination.pageIndex, lastPage),
            pageSize: pagination.pageSize,
          }}
          onPaginationChange={setPagination}
          pageSizeOptions={PAGE_SIZES}
          showSelectedCount={false}
          paginationSummary={t('item.total', { count: shown.length })}
          listState={shown.length ? 'ready' : 'no-results'}
          placeholder={{
            density: 'inline',
            noResults: {
              icon: <SearchXIcon />,
              title: t('item.noMatch'),
              description: t('item.noMatchHint'),
            },
          }}
          filtered={filtered}
          filterCount={filter === 'all' ? 0 : 1}
          onClearFilters={() => {
            setSearch('');
            setFilter('all');
            first();
          }}
          search={
            <DataTableSearch
              value={search}
              label={t('item.search')}
              onSearch={(value) => {
                setSearch(value);
                first();
              }}
            />
          }
          filters={
            <DataTableFilter label={t('review.filter.label')}>
              <Select
                value={filter}
                onValueChange={(value) => {
                  setFilter(value ?? 'all');
                  first();
                }}
              >
                <SelectTrigger
                  className='w-full'
                  aria-label={t('review.filter.label')}
                >
                  <SelectValue>
                    {(value: ReviewFilter) => option(value)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align='start' alignItemWithTrigger={false}>
                  {FILTERS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {option(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </DataTableFilter>
          }
          toolbar={() => (
            <div className='flex flex-wrap gap-2 md:ms-auto'>
              <Button
                variant='outline'
                disabled={
                  !!pending ||
                  bulk.every(
                    ([position, id]) => choices.get(position)?.targetId === id,
                  )
                }
                onClick={linkInBulk}
              >
                {t('review.linkInBulk')}
              </Button>
              <Button
                variant='outline'
                disabled={
                  !!pending ||
                  shown.every(
                    ({ position }) =>
                      choices.get(position)?.action === 'ignoreAlways',
                  )
                }
                onClick={ignoreAll}
              >
                {t('review.ignoreAll')}
              </Button>
            </div>
          )}
          renderCard={({ original: user }) => (
            <article className='space-y-3 rounded-lg border p-4 text-sm'>
              <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 [&_dt]:text-muted-foreground'>
                <dt>{t('review.source')}</dt>
                <dd>
                  <SourcePerson user={user} />
                </dd>
                <dt>{t('review.existing')}</dt>
                <dd>
                  <ExistingAccounts user={user} />
                </dd>
                <dt>{t('review.reason')}</dt>
                <dd>
                  <Reasons user={user} />
                </dd>
              </dl>
              <ActionSelect user={user} />
            </article>
          )}
        />
      </div>
    </ChoiceContext.Provider>
  );
}

function SourcePerson({
  user: { name, username, email },
}: {
  readonly user: ReviewUser;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <Person
      name={
        name ?? (
          <span className='font-normal text-muted-foreground'>
            {t('review.noName')}
          </span>
        )
      }
      username={username}
      email={email}
    />
  );
}

function Person({
  name,
  username,
  email,
  children,
}: {
  readonly name: React.ReactNode;
  readonly username: string | null;
  readonly email: string | null;
  readonly children?: React.ReactNode;
}): ReactElement {
  return (
    <div className='flex min-w-0 flex-col whitespace-normal'>
      <span className='flex flex-wrap items-center gap-x-2 font-medium wrap-anywhere'>
        {name}
        {children}
      </span>
      {[username, email].map((value) =>
        value ? (
          <span key={value} className='wrap-anywhere text-muted-foreground'>
            {value}
          </span>
        ) : null,
      )}
    </div>
  );
}

function ExistingAccounts({
  user,
}: {
  readonly user: ReviewUser;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <div className='flex flex-col gap-2'>
      {user.candidates.map((account) => (
        <Person key={account.id} {...account}>
          {account.disabled ? (
            <StatusBadge tone='warning'>{t('review.disabled')}</StatusBadge>
          ) : null}
        </Person>
      ))}
    </div>
  );
}

function Reasons({ user }: { readonly user: ReviewUser }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const [only] = user.candidates;
  const details = new Set(
    user.candidates.flatMap(({ blocked }) =>
      blocked ? [`review.blocked.${blocked}`] : [],
    ),
  );
  if (user.shared) details.add('review.shared');
  if (user.name === null) details.add('review.noNameReason');
  else if (user.nameDiffers && linkable(user).length)
    details.add('review.nameDiffers');
  return (
    <div className='flex flex-col whitespace-normal'>
      <span>
        {t(
          user.candidates.length > 1
            ? 'review.match.split'
            : `review.match.${only?.match ?? 'username'}`,
        )}
      </span>
      {[...details].map((key) => (
        <span key={key} className='text-xs text-muted-foreground'>
          {t(key)}
        </span>
      ))}
    </div>
  );
}

interface ActionOption {
  readonly value: string;
  readonly label: string;
  readonly note?: string;
  readonly disabled?: boolean;
  readonly choice: ReviewChoice;
}

function ActionSelect({ user }: { readonly user: ReviewUser }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { choices, accounts, refused, disabled, choose } =
    useContext(ChoiceContext);
  const { position, candidates, actions } = user;
  const choice = choices.get(position) ?? IGNORE_ONCE;
  const available = linkable(user);

  const linkNote = (account: ReviewAccount): string | undefined => {
    const other = accounts.get(account.id);
    if (other !== undefined && other !== position) return t('action.linkTaken');
    if (available.length > 1)
      return [account.name, account.username ?? account.email]
        .filter(Boolean)
        .join(', ');
    if (account.disabled) return t('action.linkDisabled');
    return account.owner
      ? t(
          account.owner.after === 'kept'
            ? 'action.linkKept'
            : 'action.linkTakenOver',
          {
            name: account.owner.name,
          },
        )
      : undefined;
  };
  const taken = {
    username: candidates.some(({ match }) => match !== 'email'),
    email: candidates.some(({ match }) => match !== 'username'),
  };
  const options: readonly ActionOption[] = [
    ...available.map((account) => {
      const other = accounts.get(account.id);
      return {
        value: `link:${account.id}`,
        label: t(
          available.length > 1
            ? `action.linkBy.${account.match}`
            : 'action.link',
        ),
        note: linkNote(account),
        disabled: other !== undefined && other !== position,
        choice: { action: 'link', targetId: account.id } as const,
      };
    }),
    {
      value: 'create',
      label: t('action.create'),
      note: t(
        !actions.includes('create')
          ? 'note.CREATE_DISABLED'
          : taken.username && taken.email
            ? 'action.createWithoutBoth'
            : taken.username
              ? 'action.createWithoutUsername'
              : 'action.createWithoutEmail',
      ),
      disabled: !actions.includes('create'),
      choice: { action: 'create' },
    },
    {
      value: 'ignoreOnce',
      label: t('action.ignoreOnce'),
      note: t('action.ignoreOnceNote'),
      choice: IGNORE_ONCE,
    },
    {
      value: 'ignoreAlways',
      label: t('action.ignoreAlways'),
      note: t('action.ignoreAlwaysNote'),
      choice: { action: 'ignoreAlways' },
    },
  ];
  const value =
    choice.action === 'link' ? `link:${choice.targetId}` : choice.action;
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) choose(new Map([[position, option.choice]]));
      }}
    >
      <SelectTrigger
        className='w-full'
        aria-label={t('action.of', {
          name: user.name ?? user.username ?? user.email ?? user.externalId,
        })}
        aria-invalid={refused.includes(position) || undefined}
      >
        <SelectValue>
          {(chosen: string) =>
            options.find((item) => item.value === chosen)?.label
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align='end'
        alignItemWithTrigger={false}
        className='w-80 max-w-[calc(100vw-2rem)]'
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            <span className='flex flex-col whitespace-normal'>
              <span>{option.label}</span>
              {option.note ? (
                <span className='text-xs text-muted-foreground'>
                  {option.note}
                </span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
