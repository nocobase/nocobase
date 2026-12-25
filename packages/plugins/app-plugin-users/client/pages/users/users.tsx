import {
  InviteUsersButton,
  NewUserButton,
  RefreshButton,
  UserActions,
  UserCard,
  UserCreatedAt,
  UserInvitations,
  UserName,
  UserRoles,
  UserRoleFilter,
  UserSearch,
  UserStatus,
  UserStatusFilter,
  UsersReturnLink,
  UsersTable,
  useUserInvitations,
  useUsersList,
  type ManagedUser,
  type UserFormOutletContext,
} from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, type ReactElement } from 'react';
import { Outlet } from 'react-router';

import { DataTableColumnHeader } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

/** A row of the list: what `GET /users` returns. Widen it with the fields an application's list route adds. */
type User = ManagedUser;

/**
 * User management at `/settings/users`: the users table with search, Status and Role filters, sorting by name, email
 * and creation date, a manual refresh, cards with a Sort menu on a phone, the Invite users dialog and the pending
 * invitations under the table, and the New user dialog and Edit user drawer opening over it.
 */
export default function UsersPage(): ReactElement {
  // The plugin's namespace, written out so that an application's locale checks see these keys are the plugin's.
  const { t } = useTranslation('@nocobase/app-plugin-users');
  const list = useUsersList<User>();
  const invitations = useUserInvitations();
  const { reload, roleNames, options } = list;
  const columns = useMemo<ColumnDef<User>[]>(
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
        accessorKey: 'username',
        header: t('management.username'),
        enableSorting: false,
        cell: ({ row }) => (
          <span
            className='block max-w-40 truncate'
            title={row.original.username}
          >
            {row.original.username}
          </span>
        ),
      },
      {
        accessorKey: 'email',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('management.email')}
          />
        ),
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
        cell: ({ row }) => <UserRoles names={roleNames(row.original)} />,
      },
      {
        accessorKey: 'createdAt',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('management.createdAt')}
          />
        ),
        cell: ({ row }) => <UserCreatedAt user={row.original} />,
      },
      {
        id: 'actions',
        header: () => (
          <span className='sr-only'>{t('management.actions')}</span>
        ),
        enableSorting: false,
        cell: ({ row }) => (
          <UserActions user={row.original} reload={reload} options={options} />
        ),
      },
    ],
    [t, reload, roleNames, options],
  );
  const outlet: UserFormOutletContext<User> = {
    reload,
    options: list.optionsRequest,
  };
  return (
    <>
      <PageContainer>
        <UsersReturnLink list={list} />
        <PageHeader
          title={t('management.users')}
          description={t('management.usersDescription')}
          actions={
            <>
              {invitations.canInvite && list.loaded ? (
                <InviteUsersButton
                  invitations={invitations}
                  options={list.optionsRequest}
                />
              ) : null}
              {list.canCreate ? <NewUserButton /> : null}
              <RefreshButton
                label={t('management.refresh')}
                refreshing={list.table.loading || invitations.loading}
                onRefresh={() => {
                  reload();
                  if (invitations.canInvite) invitations.reload();
                }}
              />
            </>
          }
        />
        <UsersTable
          list={list}
          columns={columns}
          search={<UserSearch list={list} />}
          filters={
            <>
              <UserStatusFilter list={list} />
              <UserRoleFilter list={list} />
            </>
          }
          renderCard={(row, card) => (
            <UserCard
              user={row.original}
              roles={roleNames(row.original)}
              actions={card.actions}
            />
          )}
        />
        <UserInvitations invitations={invitations} roleNames={roleNames} />
      </PageContainer>
      <Outlet context={outlet} />
    </>
  );
}
