import { useApiClient, useSubmission, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { Column, ColumnDef, Row } from '@tanstack/react-table';
import { PlusIcon } from 'lucide-react';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { BackButton } from '../../components/back-button.js';
import {
  DataTable,
  DataTableFilter,
} from '../../components/data-table/index.js';
import { RecordLink } from '../../components/record-link.js';
import { RowActions } from '../../components/row-actions.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import { UsersClient, type ManagedUser } from '../../user-client.js';
import { useUserPermission } from './hooks.js';
import { ConfirmAction, SettingsError } from './shared.js';
import type { UsersList } from './use-users-list.js';

/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

const SELECT_CONTENT =
  'w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal';

/** A user's name, linking to the Edit user drawer when the viewer may change the user or their roles. */
export function UserName({
  user,
}: {
  readonly user: ManagedUser;
}): ReactElement {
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

/** Whether a user is enabled or disabled, as a badge. */
export function UserStatus({
  user,
}: {
  readonly user: ManagedUser;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <StatusBadge tone={user.disabledAt ? 'neutral' : 'success'}>
      {t(user.disabledAt ? 'management.disabled' : 'management.enabled')}
    </StatusBadge>
  );
}

/** One more label and value line in a {@link UserCard}, such as a field an application adds to its users. */
export function UserCardField({
  label,
  children,
}: {
  readonly label: ReactNode;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='min-w-0 break-words'>{children}</dd>
    </>
  );
}

/**
 * A user as one phone card: name and status, then email and assigned roles, then `children` (each a
 * {@link UserCardField}). `UsersTable` adds the row's actions menu.
 */
export function UserCard({
  user,
  roles,
  children,
}: {
  readonly user: ManagedUser;
  /** The assigned roles text, `list.assignedRoles(user)`. */
  readonly roles: string;
  readonly children?: ReactNode;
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
        <UserCardField label={t('management.assignedRoles')}>
          {roles}
        </UserCardField>
        {children}
      </dl>
    </div>
  );
}

type UserAction = 'disable' | 'enable' | 'revokeSessions';

/**
 * A user's row actions menu (Disable or Enable, Revoke sessions), each behind a confirmation and the viewer's
 * permission. A saved user is passed to `reload`, normally the list's, which shows it in place.
 */
export function UserActions<TUser extends ManagedUser = ManagedUser>({
  user,
  reload,
}: {
  readonly user: TUser;
  readonly reload: (updated?: TUser) => void;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const toaster = useToaster();
  const client = useMemo(() => new UsersClient(api), [api]);
  const canDisable = useUserPermission('disable', user.id);
  const canEnable = useUserPermission('enable', user.id);
  const canRevoke = useUserPermission('revoke-sessions', user.id);
  const [action, setAction] = useState<UserAction>();
  const [requestBusy, setRequestBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const submission = useSubmission();
  const busy = requestBusy || submission.submitting;
  const perform = async (
    current: UserAction,
    key: string,
  ): Promise<TUser | undefined> => {
    if (current === 'disable') return client.disable<TUser>(user.id, key);
    if (current === 'enable') return client.enable<TUser>(user.id, key);
    await client.revokeSessions(user.id, key);
    return undefined;
  };
  const run = async () => {
    if (!action) return;
    setRequestBusy(true);
    setError(undefined);
    try {
      const outcome = await submission.run(
        { action, id: user.id },
        async (key) => ({ updated: await perform(action, key) }),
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

/** The list's search box (name, username and email), bound to `list.search`. */
export function UserSearch({
  list,
}: {
  readonly list: Pick<UsersList, 'search'>;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { search } = list;
  return (
    <Input
      ref={search.inputRef}
      className='w-full'
      value={search.value}
      aria-label={t('management.userSearch')}
      placeholder={t('management.userSearch')}
      onCompositionStart={() => search.setComposing(true)}
      onCompositionEnd={() => search.setComposing(false)}
      onChange={(event) => search.setValue(event.target.value)}
    />
  );
}

/** The Status filter (all, enabled, disabled), inline on wide screens and in the filter sheet on a phone. */
export function UserStatusFilter({
  list,
}: {
  readonly list: Pick<UsersList, 'status' | 'setStatus'>;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const choices = ['all', 'enabled', 'disabled'].map((value) => ({
    value,
    label: t(`management.${value}`),
  }));
  return (
    <DataTableFilter label={t('management.status')}>
      <Select
        items={choices}
        value={list.status}
        onValueChange={(value) => list.setStatus(String(value))}
      >
        <SelectTrigger className='w-full' aria-label={t('management.status')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className={SELECT_CONTENT}>
          {choices.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </DataTableFilter>
  );
}

/** The Role filter: one role of one role scope, or all roles. */
export function UserRoleFilter({
  list,
}: {
  readonly list: Pick<UsersList, 'role'>;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const choices = [
    { value: 'all', label: t('management.allRoles') },
    ...list.role.choices,
  ];
  return (
    <DataTableFilter label={t('management.roleFilter')}>
      <Select
        items={choices}
        value={list.role.selected}
        onValueChange={(value) => {
          if (value) list.role.select(value);
        }}
      >
        <SelectTrigger
          className='w-full'
          aria-label={t('management.roleFilter')}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className={SELECT_CONTENT}>
          {choices.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </DataTableFilter>
  );
}

/** The New user button, opening the New user dialog with the list's query kept; a phone shows its plus alone. */
export function NewUserButton(): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const location = useLocation();
  return (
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
  );
}

/** "Back" to the page that sent the viewer here (`?returnTo=`), or nothing when no such page is given. */
export function UsersReturnLink({
  list,
}: {
  readonly list: Pick<UsersList, 'returnTo'>;
}): ReactElement | null {
  const { t } = useTranslation(USERS_NAMESPACE);
  return list.returnTo ? (
    <BackButton to={list.returnTo}>{t('management.backToSource')}</BackButton>
  ) : null;
}

export interface UsersTableProps<TUser extends ManagedUser = ManagedUser> {
  readonly list: UsersList<TUser>;
  /** The columns, in order. A column with id `actions` (normally {@link UserActions}) also shows on each phone card. */
  readonly columns: ColumnDef<TUser>[];
  /** A row as a phone card, normally a {@link UserCard}; without it phones show the table. */
  readonly renderCard?: (row: Row<TUser>) => ReactNode;
  /** The search box, normally {@link UserSearch}. */
  readonly search?: ReactNode;
  /** The filters, normally {@link UserStatusFilter} and {@link UserRoleFilter}. */
  readonly filters?: ReactNode;
  /** How many filters are applied, for the phone's Filters button; the built-in filters' count by default. */
  readonly filterCount?: number;
}

/**
 * The users table of `list`: its rows, pagination, sorting, loading, empty, failure and recovery states, the phone's
 * cards and filter sheet, and the notices about the role filter and the role scopes above it.
 */
export function UsersTable<TUser extends ManagedUser = ManagedUser>({
  list,
  columns,
  renderCard,
  search,
  filters,
  filterCount,
}: UsersTableProps<TUser>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { table } = list;
  const columnLabel = (column: Column<TUser, unknown>): ReactNode => {
    if (column.id === 'name') return t('management.name');
    const header = column.columnDef.header;
    return typeof header === 'string' ? header : column.id;
  };
  return (
    <>
      {table.roleFilterIncomplete && (
        <p role='alert' className='text-sm text-destructive'>
          {t('management.roleFilterIncomplete')}
        </p>
      )}
      <SettingsError error={table.optionsError} retry={table.reloadOptions} />
      <DataTable<TUser>
        columns={columns}
        data={list.rows}
        getRowId={(row) => row.id}
        manualPagination
        rowCount={table.rowCount}
        paginationState={table.paginationState}
        onPaginationChange={table.onPaginationChange}
        sortingState={table.sortingState}
        onSortingChange={table.onSortingChange}
        sortableColumns={table.sortableColumns}
        pageSizeOptions={table.pageSizeOptions}
        manualSorting
        showSelectedCount={false}
        paginationSummary={
          table.total === undefined
            ? undefined
            : t('management.total', { count: table.total })
        }
        loading={table.loading}
        loadingIdentity={table.loadingIdentity}
        listState={table.listState}
        onRetry={table.retry}
        onClearFilters={table.clearFilters}
        filtered={table.filtered}
        search={search}
        filters={filters}
        filterCount={filterCount ?? table.filterCount}
        getColumnLabel={columnLabel}
        renderCard={renderCard}
      />
    </>
  );
}
