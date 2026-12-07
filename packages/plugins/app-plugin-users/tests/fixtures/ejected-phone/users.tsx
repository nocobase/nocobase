// An application's ejected copy of client/pages/users/users.tsx with a Phone column and card line. Kept as close to
// the plugin's page as an application's copy would be: it proves the public surface is enough for that change. The
// Phone label is the application's own key, in the application's locale files, so it is called with `{ ns: APP_NS }`.
import {
  NewUserButton,
  UserActions,
  UserCard,
  UserCardField,
  UserName,
  UserRoleFilter,
  UserSearch,
  UserStatus,
  UserStatusFilter,
  UsersReturnLink,
  UsersTable,
  useUsersList,
  type ManagedUser,
  type UserFormOutletContext,
} from '@nocobase/app-plugin-users/client';
import { APP_NS, useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef, Row } from '@tanstack/react-table';
import { useCallback, useMemo, type ReactElement } from 'react';
import { Outlet } from 'react-router';

import { DataTableColumnHeader } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

/** A row of the list: what `GET /users` returns. Widen it with the fields an application's list route adds. */
type User = ManagedUser & { readonly phone: string | null };

/**
 * User management at `/settings/users`: the users table with search, Status and Role filters and sorting by name, a
 * card per user on a phone, and the New user dialog and Edit user drawer opening over it.
 */
export default function UsersPage(): ReactElement {
  // The plugin's namespace, written out so that an application's locale checks see these keys are the plugin's.
  const { t } = useTranslation('@nocobase/app-plugin-users');
  const list = useUsersList<User>();
  const { reload, assignedRoles } = list;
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
        accessorKey: 'phone',
        header: t('userManagement.phone', { ns: APP_NS }),
        enableSorting: false,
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
    (row: Row<User>) => (
      <UserCard user={row.original} roles={assignedRoles(row.original)}>
        {row.original.phone ? (
          <UserCardField label={t('userManagement.phone', { ns: APP_NS })}>
            {row.original.phone}
          </UserCardField>
        ) : null}
      </UserCard>
    ),
    [t, assignedRoles],
  );
  const outlet: UserFormOutletContext<User> = { reload };
  return (
    <>
      <PageContainer>
        <UsersReturnLink list={list} />
        <PageHeader
          title={t('management.users')}
          description={t('management.usersDescription')}
          actions={list.canCreate ? <NewUserButton /> : undefined}
        />
        <UsersTable
          list={list}
          columns={columns}
          renderCard={renderCard}
          search={<UserSearch list={list} />}
          filters={
            <>
              <UserStatusFilter list={list} />
              <UserRoleFilter list={list} />
            </>
          }
        />
      </PageContainer>
      <Outlet context={outlet} />
    </>
  );
}
