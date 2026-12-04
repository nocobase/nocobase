import { USERS_NAMESPACE } from '../../namespace.js';
import { useListLocation } from '../../hooks/use-list-location.js';
import { RecordLink } from '../../components/record-link.js';
import { BackButton } from '../../components/back-button.js';
import { safeReturnTo } from '../../lib/return-to.js';
import {
  readTableUrlState,
  useTableUrlState,
} from '../../hooks/use-table-url-state.js';
import {
  DataTable,
  DataTableColumnHeader,
  DataTableFilter,
} from '../../components/data-table/index.js';
import type { ColumnDef, Row } from '@tanstack/react-table';
import { useSettingsData, useUserPermission } from './hooks.js';
import {
  resolveListState,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  UsersClient,
  type ManagedUser,
  type UsersOptions,
} from '../../user-client.js';
import {
  useCallback,
  useRef,
  useMemo,
  useState,
  useEffect,
  type ReactElement,
} from 'react';
import { Link, Outlet, useLocation, useResolvedPath } from 'react-router';
import { PlusIcon } from 'lucide-react';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { StatusBadge } from '../../components/status-badge.js';
import { RowActions } from '../../components/row-actions.js';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../../components/ui/select.js';
import { ConfirmAction, SettingsError } from './shared.js';

/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

function UserName({ user }: { readonly user: ManagedUser }): ReactElement {
  const canUpdate = useUserPermission('update', user.id);
  const canAssign = useUserPermission('assign-role', user.id);
  const location = useLocation();
  return canUpdate || canAssign ? (
    <RecordLink to={{ pathname: `${user.id}/edit`, search: location.search }}>
      {user.name}
    </RecordLink>
  ) : (
    <span className='font-medium'>{user.name}</span>
  );
}

function UserStatus({ user }: { readonly user: ManagedUser }): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <StatusBadge tone={user.disabledAt ? 'neutral' : 'success'}>
      {t(user.disabledAt ? 'management.disabled' : 'management.enabled')}
    </StatusBadge>
  );
}

/** A user as one phone card: name and status, then email and assigned roles; `DataTable` adds the row's actions menu. */
function UserCard({
  user,
  roles,
}: {
  readonly user: ManagedUser;
  readonly roles: string;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <div className='flex flex-col gap-2 rounded-lg border p-4'>
      <div className='flex flex-wrap items-center gap-2'>
        <span className='min-w-0 break-words'>
          <UserName user={user} />
        </span>
        <UserStatus user={user} />
      </div>
      <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm'>
        <dt className='text-muted-foreground'>{t('management.email')}</dt>
        <dd className='min-w-0 truncate' title={user.email}>
          {user.email}
        </dd>
        <dt className='text-muted-foreground'>
          {t('management.assignedRoles')}
        </dt>
        <dd className='min-w-0 break-words'>{roles}</dd>
      </dl>
    </div>
  );
}

function UserActions({
  user,
  reload,
}: {
  readonly user: ManagedUser;
  readonly reload: (updated?: ManagedUser) => void;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const toaster = useToaster();
  const client = useMemo(() => new UsersClient(api), [api]);
  const canDisable = useUserPermission('disable', user.id);
  const canEnable = useUserPermission('enable', user.id);
  const canRevoke = useUserPermission('revoke-sessions', user.id);
  const [action, setAction] = useState<
    'disable' | 'enable' | 'revokeSessions'
  >();
  const [requestBusy, setRequestBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const submission = useSubmission();
  const busy = requestBusy || submission.submitting;
  const run = async () => {
    if (!action) return;
    setRequestBusy(true);
    setError(undefined);
    try {
      const outcome = await submission.run(
        { action, id: user.id },
        async (key) => ({ updated: await client[action](user.id, key) }),
      );
      if (!outcome) return;
      const updated = outcome.updated;
      toaster.show({
        type: 'success',
        title: t(`management.userActionSaved.${action}`, { name: user.name }),
      });
      setAction(undefined);
      reload(updated ?? undefined);
    } catch (next) {
      setError(next);
    } finally {
      setRequestBusy(false);
    }
  };
  return (
    <>
      <RowActions
        label={t('management.actionsFor', { name: user.name })}
        actions={[
          !user.disabledAt &&
            canDisable && {
              key: 'disable',
              label: t('management.disable'),
              onClick: () => setAction('disable'),
            },
          Boolean(user.disabledAt) &&
            canEnable && {
              key: 'enable',
              label: t('management.enable'),
              onClick: () => setAction('enable'),
            },
          canRevoke && {
            key: 'revokeSessions',
            label: t('management.revokeSessions'),
            onClick: () => setAction('revokeSessions'),
          },
        ]}
      />
      <ConfirmAction
        open={Boolean(action)}
        title={t(
          `management.${action === 'disable' ? 'disableTitle' : action === 'enable' ? 'enableTitle' : 'revokeTitle'}`,
          { name: user.name },
        )}
        description={
          <>
            <p>
              {t(
                action === 'disable'
                  ? 'management.disableHint'
                  : action === 'enable'
                    ? 'management.enableHint'
                    : 'management.revokeHint',
              )}
            </p>
            <SettingsError error={error} />
          </>
        }
        confirmLabel={t(`management.${action ?? 'confirm'}`)}
        busy={busy}
        onCancel={() => setAction(undefined)}
        onConfirm={() => void run()}
      />
    </>
  );
}

export default function UsersPage(): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { params, setParams, active } = useListLocation();
  const location = useLocation();
  const listPath = useResolvedPath('.').pathname;
  const searchRef = useRef<HTMLInputElement>(null);
  const previousPathRef = useRef(location.pathname);
  useEffect(() => {
    const returned =
      previousPathRef.current !== location.pathname &&
      location.pathname === listPath;
    previousPathRef.current = location.pathname;
    if (!returned) return;
    const frame = requestAnimationFrame(() => {
      if (
        document.activeElement === document.body ||
        !document.activeElement?.isConnected
      )
        searchRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [listPath, location.pathname]);
  const [queryDraft, setQueryDraft] = useState<{
    key: string;
    value: string;
  }>();
  const query =
    queryDraft?.key === location.key
      ? queryDraft.value
      : (params.get('q') ?? '');
  const setQuery = (value: string) =>
    setQueryDraft({ key: location.key, value });
  const [composing, setComposing] = useState(false);
  const options = useSettingsData<{ data: UsersOptions }>('users/options');
  const roleScopes = useMemo(
    () => options.data?.data.roleScopes ?? [],
    [options.data],
  );
  const returnTo = safeReturnTo(params.get('returnTo'));
  const roleScope = params.get('roleScope') ?? '';
  const role = params.get('role') ?? '';
  const roleText = useCallback(
    (option: { label: string; labelI18nKey?: string; labelI18nNs?: string }) =>
      option.labelI18nKey
        ? t(option.labelI18nKey, {
            ns: option.labelI18nNs,
            defaultValue: option.label,
          })
        : option.label,
    [t],
  );
  const assignedRoles = useCallback(
    (user: ManagedUser) =>
      Object.entries(user.roleScopes)
        .flatMap(([scopeKey, value]) => {
          const scope = roleScopes.find((entry) => entry.key === scopeKey);
          return (typeof value === 'string' ? [value] : value).map((key) => {
            const option = scope?.options.find((entry) => entry.value === key);
            return option ? roleText(option) : key;
          });
        })
        .join(', ') || t('management.noAssignedRoles'),
    [roleScopes, roleText, t],
  );
  const roleChoices = roleScopes.flatMap((scope) =>
    scope.options.map((option) => ({
      value: JSON.stringify([scope.key, option.value]),
      label: `${roleText(scope)} · ${roleText(option)}`,
    })),
  );
  const selectedRole =
    roleScope && role ? JSON.stringify([roleScope, role]) : 'all';
  if (
    selectedRole !== 'all' &&
    !roleChoices.some((option) => option.value === selectedRole)
  )
    roleChoices.push({ value: selectedRole, label: `${roleScope} · ${role}` });
  const { paginationState, sortingState } = readTableUrlState(params, {
    defaultPageSize: 20,
    pageSizeOptions: [20, 50, 100],
    sortColumns: ['name'],
  });
  const page = paginationState.pageIndex + 1;
  const status = params.get('status') ?? 'all';
  const pageSize = paginationState.pageSize;
  const update = (key: string, value: string) => {
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value && value !== 'all') next.set(key, value);
        else next.delete(key);
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  };
  useEffect(() => {
    if (composing || query === (params.get('q') ?? '')) return;
    const timer = setTimeout(() => {
      setParams(
        (old) => {
          const next = new URLSearchParams(old);
          if (query) next.set('q', query);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [query, composing, params, setParams]);
  const remote = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    ...(params.get('q') ? { q: params.get('q')! } : {}),
    ...(status !== 'all' ? { status } : {}),
    ...(roleScope ? { roleScope } : {}),
    ...(role ? { role } : {}),
    ...(sortingState[0]
      ? {
          sort: sortingState[0].id,
          order: sortingState[0].desc ? 'desc' : 'asc',
        }
      : {}),
  });
  const requestPath = `users?${remote}`;
  const request = useSettingsData<{
    data: readonly ManagedUser[];
    meta: { total: number };
  }>(requestPath, { keepPreviousData: true, active });
  const hasCurrentResponse = request.path === requestPath;
  const tableState = useTableUrlState({
    active,
    revision: request.revision,
    defaultPageSize: 20,
    pageSizeOptions: [20, 50, 100],
    sortColumns: ['name'],
    rowCount:
      hasCurrentResponse && !request.loading && !request.error
        ? request.data?.meta.total
        : undefined,
  });
  const clearFilters = () => {
    setQuery('');
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        for (const key of ['q', 'status', 'roleScope', 'role', 'page'])
          next.delete(key);
        return next;
      },
      { replace: true },
    );
  };
  const { data: pageData, replaceData, reload: refreshUsers } = request;
  const reload = useCallback(
    (updated?: ManagedUser) => {
      if (updated && pageData)
        replaceData({
          ...pageData,
          data: pageData.data.map((row) =>
            row.id === updated.id ? updated : row,
          ),
        });
      refreshUsers();
      if (updated && location.pathname === listPath)
        requestAnimationFrame(() => searchRef.current?.focus());
    },
    [pageData, replaceData, refreshUsers, location.pathname, listPath],
  );
  const canCreate = useUserPermission('create');
  const canAssign = useUserPermission('assign-role');
  const rows = request.data?.data ?? [];
  const filtered =
    Boolean(params.get('q') || roleScope || role) || status !== 'all';
  const listState = resolveListState(
    {
      data: hasCurrentResponse ? request.data : undefined,
      error: tableState.error ?? request.error,
      isPending: request.loading && !hasCurrentResponse,
    },
    hasCurrentResponse ? (request.data?.meta.total ?? rows.length) : 0,
    filtered,
  );
  const canShowCreate =
    canCreate &&
    canAssign &&
    (listState === 'empty' ||
      listState === 'ready' ||
      listState === 'no-results' ||
      listState === 'refresh-failed');
  const columns = useMemo<ColumnDef<ManagedUser>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('management.name')} />
        ),
        enableHiding: false,
        cell: ({ row }) => <UserName user={row.original} />,
      },
      {
        accessorKey: 'email',
        header: t('management.email'),
        enableSorting: false,
        cell: ({ row }) => (
          <span className='block max-w-64 truncate' title={row.original.email}>
            {row.original.email}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('management.status'),
        enableSorting: false,
        cell: ({ row }) => <UserStatus user={row.original} />,
      },
      {
        id: 'roles',
        header: t('management.assignedRoles'),
        enableSorting: false,
        cell: ({ row }) => assignedRoles(row.original),
      },
      {
        id: 'actions',
        header: () => (
          <span className='sr-only'>{t('management.actions')}</span>
        ),
        enableSorting: false,
        cell: ({ row }) => <UserActions user={row.original} reload={reload} />,
      },
    ],
    [t, reload, assignedRoles],
  );
  const renderCard = useCallback(
    (row: Row<ManagedUser>) => (
      <UserCard user={row.original} roles={assignedRoles(row.original)} />
    ),
    [assignedRoles],
  );
  const create =
    canCreate && canAssign ? (
      <Button
        className={PHONE_PLUS}
        nativeButton={false}
        render={<Link to={{ pathname: 'create', search: location.search }} />}
        aria-label={t('management.newUser')}
      >
        <PlusIcon data-icon='inline-start' />
        {/* A phone shows the plus alone, beside the page's title. */}
        <span className='max-sm:sr-only'>{t('management.newUser')}</span>
      </Button>
    ) : null;
  return (
    <>
      <PageContainer>
        {returnTo && (
          <BackButton to={returnTo}>{t('management.backToSource')}</BackButton>
        )}
        <PageHeader
          title={t('management.users')}
          description={t('management.usersDescription')}
          actions={canShowCreate ? create : undefined}
        />
        {Boolean(roleScope) !== Boolean(role) && (
          <p role='alert' className='text-sm text-destructive'>
            {t('management.roleFilterIncomplete')}
          </p>
        )}
        <SettingsError error={options.error} retry={options.reload} />
        <DataTable<ManagedUser>
          columns={columns}
          data={rows}
          getRowId={(row) => row.id}
          manualPagination
          rowCount={request.data?.meta.total ?? 0}
          {...tableState}
          manualSorting
          showSelectedCount={false}
          paginationSummary={
            hasCurrentResponse && request.data
              ? t('management.total', { count: request.data.meta.total })
              : undefined
          }
          loading={active && request.loading}
          loadingIdentity={requestPath}
          listState={listState}
          onRetry={request.reload}
          onClearFilters={clearFilters}
          filtered={filtered}
          search={
            <Input
              ref={searchRef}
              className='w-full'
              value={query}
              aria-label={t('management.userSearch')}
              placeholder={t('management.userSearch')}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onChange={(event) => setQuery(event.target.value)}
            />
          }
          filters={
            <>
              <DataTableFilter label={t('management.status')}>
                <Select
                  items={['all', 'enabled', 'disabled'].map((value) => ({
                    value,
                    label: t(`management.${value}`),
                  }))}
                  value={status}
                  onValueChange={(value) => update('status', String(value))}
                >
                  <SelectTrigger
                    className='w-full'
                    aria-label={t('management.status')}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                    {['all', 'enabled', 'disabled'].map((item) => (
                      <SelectItem key={item} value={item}>
                        {t(`management.${item}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </DataTableFilter>
              <DataTableFilter label={t('management.roleFilter')}>
                <Select
                  items={[
                    { value: 'all', label: t('management.allRoles') },
                    ...roleChoices,
                  ]}
                  value={selectedRole}
                  onValueChange={(value) => {
                    if (!value) return;
                    setParams(
                      (old) => {
                        const next = new URLSearchParams(old);
                        next.delete('page');
                        if (value === 'all') {
                          next.delete('roleScope');
                          next.delete('role');
                        } else {
                          const [scope, key] = JSON.parse(value) as [
                            string,
                            string,
                          ];
                          next.set('roleScope', scope);
                          next.set('role', key);
                        }
                        return next;
                      },
                      { replace: true },
                    );
                  }}
                >
                  <SelectTrigger
                    className='w-full'
                    aria-label={t('management.roleFilter')}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                    {[
                      { value: 'all', label: t('management.allRoles') },
                      ...roleChoices,
                    ].map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </DataTableFilter>
            </>
          }
          filterCount={(status !== 'all' ? 1 : 0) + (roleScope || role ? 1 : 0)}
          getColumnLabel={(column) =>
            column.id === 'name' ? t('management.name') : column.id
          }
          renderCard={renderCard}
        />
      </PageContainer>
      <Outlet context={{ reload }} />
    </>
  );
}
