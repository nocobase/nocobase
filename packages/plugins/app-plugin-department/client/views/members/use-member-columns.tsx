import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';

import { DataTableColumnHeader } from '../../components/data-table/index.js';
import { RowActions } from '../../components/row-actions.js';
import type { MemberRow } from '../../lib/api.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import {
  AssignmentHeader,
  AssignmentLines,
  MemberLink,
  MemberName,
} from './member-cells.js';

/** Kept between renders: a new cell function would mount every cell again and lose the focus and the open menu in it. */
export function useMemberColumns(
  manage: boolean,
  departmentId: string | null,
): ColumnDef<MemberRow>[] {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return useMemo<ColumnDef<MemberRow>[]>(
    () => [
      {
        id: 'name',
        enableHiding: false,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('members.columns.name')}
          />
        ),
        // `enableSorting` needs a value to sort by; the server sorts.
        accessorFn: (row) => row.user.name,
        cell: ({ row }) => (
          // Badges that do not fit beside the name go below it, so one person's do not squeeze everyone's departments.
          <span className='flex w-max max-w-46 min-w-min flex-wrap items-center gap-x-2 gap-y-1 2xl:max-w-none'>
            <MemberName row={row.original} departmentId={departmentId} />
          </span>
        ),
      },
      {
        id: 'username',
        header: t('members.columns.username'),
        cell: ({ row }) => row.original.user.username,
      },
      {
        id: 'assignments',
        header: () => <AssignmentHeader />,
        cell: ({ row }) => (
          <AssignmentLines assignments={row.original.assignments} />
        ),
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t('common.actions')}</span>,
        cell: ({ row }) => (
          <RowActions
            label={t('members.moreOf', { name: row.original.user.name })}
            actions={[
              {
                key: 'open',
                label: t(manage ? 'common.edit' : 'common.view'),
                render: <MemberLink row={row.original} />,
              },
            ]}
          />
        ),
      },
    ],
    [t, manage, departmentId],
  );
}
