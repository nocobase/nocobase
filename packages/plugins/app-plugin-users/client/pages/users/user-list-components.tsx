import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
  type Submission,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { PlusIcon, SearchIcon, XIcon } from 'lucide-react';
import {
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link, useLocation } from 'react-router';

import { BackButton } from '../../components/back-button.js';
import {
  DataTable,
  DataTableFilter,
  type DataTableProps,
} from '../../components/data-table/index.js';
import { PasswordInput } from '../../components/password-input.js';
import { RecordLink } from '../../components/record-link.js';
import { RowActions } from '../../components/row-actions.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { Label } from '../../components/ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { ListRecoveryError } from '../../hooks/use-table-url-state.js';
import { useDateFormat } from '../../lib/format.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import {
  UsersClient,
  type ManagedUser,
  type UsersOptions,
} from '../../user-client.js';
import { settingsErrorKey } from './error-message.js';
import { useUserPermission } from './hooks.js';
import { ConfirmAction, SettingsError } from './shared.js';
import type { UsersList } from './use-users-list.js';

/** The labels of the sortable built-in columns, for the phone's Sort menu. */
const COLUMN_LABELS: Readonly<Record<string, string>> = {
  name: 'management.name',
  email: 'management.email',
  createdAt: 'management.createdAt',
};

/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

const SELECT_CONTENT =
  'w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal';

/**
 * A user's name, linking to the user's drawer: the Edit user form, or the same fields read-only for a viewer who may
 * change neither the user nor their roles.
 */
export function UserName({
  user,
}: {
  readonly user: ManagedUser;
}): ReactElement {
  const location = useLocation();
  return (
    <RecordLink
      to={{
        pathname: `${encodeURIComponent(user.id)}/edit`,
        search: location.search,
      }}
    >
      {user.name}
    </RecordLink>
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

type UserAction =
  'disable' | 'enable' | 'revokeSessions' | 'resetPassword' | 'delete';

const CONFIRM_KEYS: Readonly<
  Record<UserAction, { title: string; hint: string; confirm: string }>
> = {
  disable: {
    title: 'management.disableTitle',
    hint: 'management.disableHint',
    confirm: 'management.disable',
  },
  enable: {
    title: 'management.enableTitle',
    hint: 'management.enableHint',
    confirm: 'management.enable',
  },
  revokeSessions: {
    title: 'management.revokeTitle',
    hint: 'management.revokeHint',
    confirm: 'management.revokeSessions',
  },
  resetPassword: {
    title: 'management.resetPasswordTitle',
    hint: 'management.resetPasswordHint',
    confirm: 'management.resetPassword',
  },
  delete: {
    title: 'management.deleteTitle',
    hint: 'management.deleteHint',
    confirm: 'management.delete',
  },
};

/**
 * A user's row actions menu (Edit, Disable or Enable, Reset password, Revoke sessions, and Delete), each behind the
 * viewer's permission and, except Edit, a confirmation. Delete is offered only when `options` says the application
 * configured user deletion, and never for the viewer's own account. A saved user is passed to `reload`, normally the
 * list's, which shows it in place; after a deletion `reload` refreshes the list.
 */
export function UserActions<TUser extends ManagedUser = ManagedUser>({
  user,
  reload,
  options,
}: {
  readonly user: TUser;
  readonly reload: (updated?: TUser) => void;
  /** The list's `options`, for whether deletion is configured and the password rules. */
  readonly options?: UsersOptions;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const toaster = useToaster();
  const location = useLocation();
  const { session } = useAuthentication();
  const client = useMemo(() => new UsersClient(api), [api]);
  const canUpdate = useUserPermission('edit');
  const canAssign = useUserPermission('assignRole');
  const canDisable = useUserPermission('disable');
  const canEnable = useUserPermission('enable');
  const canReset = useUserPermission('resetPassword');
  const canRevoke = useUserPermission('revokeSessions');
  const canDelete = useUserPermission('delete');
  // `open` and `action` are separate so the dialog keeps its text while it animates closed.
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<UserAction>('disable');
  const [password, setPassword] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  // One submission per action, so an action whose result is unknown keeps its key for its own retry and never blocks
  // another action on the same user.
  const submissions: Readonly<Record<UserAction, Submission>> = {
    disable: useSubmission(),
    enable: useSubmission(),
    revokeSessions: useSubmission(),
    resetPassword: useSubmission(),
    delete: useSubmission(),
  };
  const submission = submissions[action];
  const busy = requestBusy || submission.submitting;
  const passwordId = useId();
  const policy = options?.passwordPolicy;
  // The password a reset request actually went out with. While that request's outcome is unknown the submission keeps
  // its key, and a retry under that key must send the same body, so the field shows this password and cannot change
  // until the retry settles. It is set only when the reset is sent, never for an attempt the submission refused.
  const [sentPassword, setSentPassword] = useState<string>();
  const passwordLocked =
    action === 'resetPassword' &&
    submission.pending &&
    sentPassword !== undefined;
  const shownPassword = passwordLocked ? sentPassword : password;
  const start = (next: UserAction) => {
    setAction(next);
    setError(undefined);
    setPassword('');
    setOpen(true);
  };
  // Set once a retry is refused after a lost attempt: what became of that attempt is unknown, so the list is read
  // again when the dialog closes. Reading it while the dialog is open would replace the row, and the dialog with it.
  const staleRow = useRef(false);
  const close = () => {
    setOpen(false);
    setError(undefined);
    if (staleRow.current) {
      staleRow.current = false;
      reload();
    }
  };
  const perform = async (
    current: UserAction,
    key: string,
    newPassword: string,
    signal: AbortSignal,
  ): Promise<TUser | undefined> => {
    if (current === 'disable')
      return client.disable<TUser>(user.id, key, signal);
    if (current === 'enable') return client.enable<TUser>(user.id, key, signal);
    if (current === 'resetPassword')
      await client.resetPassword(user.id, newPassword, key, signal);
    else if (current === 'delete') await client.remove(user.id, key, signal);
    else await client.revokeSessions(user.id, key, signal);
    return undefined;
  };
  const run = async () => {
    const newPassword = shownPassword;
    if (action === 'resetPassword' && !passwordLocked) {
      const problem = passwordProblem(newPassword, policy);
      if (problem) {
        setError(problem);
        return;
      }
    }
    setRequestBusy(true);
    setError(undefined);
    let sent = false;
    let retried = false;
    // The password belongs to the reset's own submission: only the end of a reset releases it. Another action ending,
    // even refused, leaves an unconfirmed reset locked on the password its retry must send again.
    const releasePassword = () => {
      if (action === 'resetPassword') setSentPassword(undefined);
    };
    try {
      const outcome = await submission.run(
        // The password stays out of the operation's fingerprint, which is kept in session storage; `sentPassword`
        // keeps a retry's body the same instead.
        { action, id: user.id },
        async (key, signal, _snapshot, recovering) => {
          sent = true;
          retried = recovering;
          if (action === 'resetPassword') setSentPassword(newPassword);
          return { updated: await perform(action, key, newPassword, signal) };
        },
      );
      if (!outcome) return;
      releasePassword();
      toaster.show({
        type: 'success',
        title: t(`management.userActionSaved.${action}`, { name: user.name }),
      });
      setOpen(false);
      setPassword('');
      staleRow.current = false;
      reload(outcome.updated ?? undefined);
    } catch (next) {
      if (sent && retried && settledRefusal(next)) {
        // The retry under the original key was definitely refused. Every action here converges on a state (disabled,
        // enabled, reset, deleted, signed out), so the operation is settled whatever became of the lost attempt: the
        // next attempt gets a new key, and the list shows what the user's state now is once the dialog closes.
        submission.acknowledgeOutcome('not-committed');
        releasePassword();
        staleRow.current = true;
      } else if (sent && !retried && settledRefusal(next))
        // The submission drops a first attempt's key after a definite refusal; drop its password with it.
        releasePassword();
      setError(next);
    } finally {
      setRequestBusy(false);
    }
  };
  const keys = CONFIRM_KEYS[action];
  // Only Reset password takes input. Once the server definitely refuses any other action, such as disabling the last
  // administrator, confirming again would send the same request to the same refusal, so the dialog offers only Cancel.
  const refused = action !== 'resetPassword' && finalRefusal(error);
  return (
    <>
      <RowActions
        label={t('management.actionsFor', { name: user.name })}
        actions={[
          (canUpdate || canAssign) && {
            key: 'edit',
            label: t('management.edit'),
            render: (
              <Link
                to={{
                  pathname: `${encodeURIComponent(user.id)}/edit`,
                  search: location.search,
                }}
              />
            ),
          },
          !user.disabledAt &&
            canDisable && {
              key: 'disable',
              label: t('management.disable'),
              onClick: () => start('disable'),
            },
          Boolean(user.disabledAt) &&
            canEnable && {
              key: 'enable',
              label: t('management.enable'),
              onClick: () => start('enable'),
            },
          canReset && {
            key: 'resetPassword',
            label: t('management.resetPassword'),
            onClick: () => start('resetPassword'),
          },
          canRevoke && {
            key: 'revokeSessions',
            label: t('management.revokeSessions'),
            onClick: () => start('revokeSessions'),
          },
          canDelete &&
            options?.deletionEnabled === true &&
            session?.user.id !== user.id && {
              key: 'delete',
              label: t('management.delete'),
              destructive: true,
              onClick: () => start('delete'),
            },
        ]}
      />
      <ConfirmAction
        open={open}
        title={t(keys.title, { name: user.name })}
        description={t(keys.hint)}
        error={
          error instanceof PasswordRequiredError ? undefined : (
            <SettingsError error={error} />
          )
        }
        confirmLabel={t(keys.confirm)}
        variant={
          action === 'enable' || action === 'resetPassword'
            ? 'default'
            : 'destructive'
        }
        busy={busy}
        confirmDisabled={refused}
        onCancel={close}
        onConfirm={() => void run()}
      >
        {action === 'resetPassword' ? (
          <form
            className='flex flex-col gap-2'
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void run();
            }}
          >
            <Label htmlFor={passwordId}>{t('management.newPassword')}</Label>
            <PasswordInput
              id={passwordId}
              name='password'
              autoComplete='new-password'
              value={shownPassword}
              disabled={busy || passwordLocked}
              aria-invalid={error instanceof PasswordRequiredError}
              aria-describedby={
                [
                  policy ? `${passwordId}-hint` : '',
                  error instanceof PasswordRequiredError
                    ? `${passwordId}-error`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              onChange={(event) => {
                setPassword(event.target.value);
                if (error instanceof PasswordRequiredError) setError(undefined);
              }}
            />
            {policy ? (
              <p
                id={`${passwordId}-hint`}
                className='text-xs text-muted-foreground'
              >
                {t('management.passwordHint', {
                  min: policy.minLength,
                  max: policy.maxLength,
                })}
              </p>
            ) : null}
            {passwordLocked ? (
              <p className='text-xs text-muted-foreground'>
                {t('management.resetPasswordRetry')}
              </p>
            ) : null}
            {error instanceof PasswordRequiredError ? (
              <p
                id={`${passwordId}-error`}
                className='text-xs text-destructive'
              >
                {t(error.key, error.values)}
              </p>
            ) : null}
          </form>
        ) : null}
      </ConfirmAction>
    </>
  );
}

/** A refusal after which the submission no longer keeps a first attempt's key, as `SubmissionController.run` decides. */
function settledRefusal(error: unknown): boolean {
  return (
    error instanceof ApiClientError &&
    error.status >= 400 &&
    error.status < 500 &&
    !['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT'].includes(
      error.reason ?? '',
    )
  );
}

/** A definite refusal that repeating the same request cannot change; a rate limit passes with time, so it is not one. */
function finalRefusal(error: unknown): boolean {
  return (
    error instanceof ApiClientError &&
    settledRefusal(error) &&
    error.status !== 429
  );
}

/** The new password breaks a rule the dialog checks itself; shown under the field instead of as a request error. */
class PasswordRequiredError extends Error {
  public constructor(
    public readonly key: string,
    public readonly values?: Readonly<Record<string, unknown>>,
  ) {
    super(key);
  }
}

/** What is wrong with a new password before it is sent: missing, or outside the application's length policy. */
function passwordProblem(
  password: string,
  policy: UsersOptions['passwordPolicy'] | undefined,
): PasswordRequiredError | undefined {
  // The server trims the password before it checks the length, so the check here counts what it will count.
  const length = password.trim().length;
  if (!length) return new PasswordRequiredError('management.required');
  if (policy && (length < policy.minLength || length > policy.maxLength))
    return new PasswordRequiredError('management.passwordHint', {
      min: policy.minLength,
      max: policy.maxLength,
    });
  return undefined;
}

/**
 * A user's roles as separate labels: the first two, then "+N" naming the rest, so a user with many roles does not
 * widen the table.
 */
export function UserRoles({
  names,
}: {
  readonly names: readonly string[];
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  if (names.length === 0)
    return (
      <span className='text-muted-foreground'>
        {t('management.noAssignedRoles')}
      </span>
    );
  const shown = names.slice(0, 2);
  const rest = names.slice(2);
  return (
    <span
      className='flex max-w-72 flex-wrap items-center gap-1'
      title={names.join(', ')}
    >
      {shown.map((name, index) => (
        <StatusBadge
          // Two scopes can give roles of the same name; the second takes its position along.
          key={shown.indexOf(name) === index ? name : `${name}:${index}`}
          className='max-w-44'
        >
          <span className='truncate'>{name}</span>
        </StatusBadge>
      ))}
      {rest.length > 0 ? (
        <StatusBadge aria-label={rest.join(', ')}>
          {t('management.moreRoles', { count: rest.length })}
        </StatusBadge>
      ) : null}
    </span>
  );
}

/** When a user was created, as a date in the interface language. */
export function UserCreatedAt({
  user,
}: {
  readonly user: ManagedUser;
}): ReactElement {
  const format = useDateFormat();
  return (
    <time dateTime={user.createdAt} className='tabular-nums'>
      {format.date(user.createdAt)}
    </time>
  );
}

/**
 * One user as a phone card: name and status, then username, email, roles and creation date as label and value, with
 * the row's actions menu (`actions`) in its corner.
 */
export function UserCard<TUser extends ManagedUser = ManagedUser>({
  user,
  roles,
  actions,
}: {
  readonly user: TUser;
  /** The user's role names, normally the list's `roleNames(user)`. */
  readonly roles: readonly string[];
  /** The row's actions, normally the `card.actions` the table hands `renderCard`. */
  readonly actions: ReactNode;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <article
      aria-label={user.name}
      className='flex items-start gap-3 rounded-lg border p-4'
    >
      <div className='flex min-w-0 flex-1 flex-col gap-2'>
        <div className='flex flex-wrap items-center gap-2'>
          <UserName user={user} />
          <UserStatus user={user} />
        </div>
        <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm'>
          {user.username ? (
            <>
              <dt className='text-muted-foreground'>
                {t('management.username')}
              </dt>
              <dd className='min-w-0 truncate'>{user.username}</dd>
            </>
          ) : null}
          <dt className='text-muted-foreground'>{t('management.email')}</dt>
          <dd className='min-w-0 truncate'>{user.email}</dd>
          <dt className='text-muted-foreground'>
            {t('management.assignedRoles')}
          </dt>
          <dd className='min-w-0'>
            <UserRoles names={roles} />
          </dd>
          <dt className='text-muted-foreground'>{t('management.createdAt')}</dt>
          <dd>
            <UserCreatedAt user={user} />
          </dd>
        </dl>
      </div>
      {actions}
    </article>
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
    <InputGroup className='w-full'>
      <InputGroupAddon>
        <SearchIcon aria-hidden='true' />
      </InputGroupAddon>
      <InputGroupInput
        ref={search.inputRef}
        value={search.value}
        aria-label={t('management.userSearch')}
        placeholder={t('management.userSearch')}
        onCompositionStart={() => search.setComposing(true)}
        onCompositionEnd={() => search.setComposing(false)}
        onChange={(event) => search.setValue(event.target.value)}
      />
      {search.value ? (
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            size='icon-xs'
            aria-label={t('management.clearSearch')}
            onClick={() => search.setValue('')}
          >
            <XIcon aria-hidden='true' />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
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
        onValueChange={(value) => {
          if (typeof value === 'string' && value) list.setStatus(value);
        }}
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
  /** The columns, in order, normally ending with an `actions` column of {@link UserActions}. */
  readonly columns: ColumnDef<TUser>[];
  /** The search box, normally {@link UserSearch}. */
  readonly search?: ReactNode;
  /** The filters, normally {@link UserStatusFilter} and {@link UserRoleFilter}. */
  readonly filters?: ReactNode;
  /** How many filters are applied, for the phone's Filters button; the built-in filters' count by default. */
  readonly filterCount?: number;
  /** One user as a phone card, normally {@link UserCard}; without it a phone shows the table. */
  readonly renderCard?: DataTableProps<TUser>['renderCard'];
  /** A sortable column's label, for the phone's Sort menu; the built-in columns' labels by default. */
  readonly getColumnLabel?: DataTableProps<TUser>['getColumnLabel'];
}

/**
 * The users table of `list` on every width: its rows, pagination, sorting, loading, empty, failure and recovery states,
 * the phone's filter sheet, and the notices about the role filter and the role scopes above it.
 */
export function UsersTable<TUser extends ManagedUser = ManagedUser>({
  list,
  columns,
  search,
  filters,
  filterCount,
  renderCard,
  getColumnLabel,
}: UsersTableProps<TUser>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { table } = list;
  const columnLabel =
    getColumnLabel ??
    ((column: Column<TUser, unknown>) =>
      Object.hasOwn(COLUMN_LABELS, column.id)
        ? t(COLUMN_LABELS[column.id])
        : column.id);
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
        placeholder={{
          noResults: { description: t('management.noMatch') },
          error: {
            title: t('management.loadFailed'),
            description:
              table.loadError instanceof ListRecoveryError
                ? table.loadError.message
                : t(settingsErrorKey(table.loadError)),
          },
        }}
        onRetry={table.retry}
        onClearFilters={table.clearFilters}
        filtered={table.filtered}
        search={search}
        filters={filters}
        filterCount={filterCount ?? table.filterCount}
        renderCard={renderCard}
        getColumnLabel={columnLabel}
      />
    </>
  );
}
