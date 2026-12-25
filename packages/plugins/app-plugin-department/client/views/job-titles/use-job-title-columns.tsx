import { useLocale, useTranslation } from '@nocobase/i18n/client';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';

import { DataTableColumnHeader } from '../../components/data-table/index.js';
import { RowActions } from '../../components/row-actions.js';
import type { JobTitle } from '../../lib/api.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import {
  JobTitleLink,
  JobTitleName,
  JobTitleStatus,
} from './job-title-cells.js';
import type { useJobTitleActions } from './shared.js';

/** The labels of the sortable columns, for their headers and the phone's Sort menu. */
const SORT_LABELS: Readonly<Record<string, string>> = {
  name: 'jobTitle.columns.name',
  activeCount: 'jobTitle.activeCount',
  departmentCount: 'jobTitle.columns.departments',
};

/** Kept between renders: a new cell function would mount every cell again and lose the focus and the open menu in it. */
export function useJobTitleColumns(
  manage: boolean,
  {
    setEnabled,
    remove,
  }: Pick<ReturnType<typeof useJobTitleActions>, 'setEnabled' | 'remove'>,
): {
  readonly columns: ColumnDef<JobTitle>[];
  readonly columnLabel: (column: Column<JobTitle, unknown>) => string;
} {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const { locale } = useLocale();
  const columnLabel = useCallback(
    (column: Column<JobTitle, unknown>) =>
      t(SORT_LABELS[column.id] ?? column.id),
    [t],
  );
  const columns = useMemo((): ColumnDef<JobTitle>[] => {
    const count = new Intl.NumberFormat(locale);
    const countColumn = (
      id: 'activeCount' | 'departmentCount',
    ): ColumnDef<JobTitle> => ({
      accessorKey: id,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={columnLabel(column)}
          // The button's padding hangs out, so its icon ends where the numbers do.
          className='justify-end *:-me-3'
        />
      ),
      cell: ({ row }) => (
        <div className='text-end tabular-nums lg:min-w-36'>
          {count.format(row.original[id])}
        </div>
      ),
    });
    return [
      {
        accessorKey: 'name',
        enableHiding: false,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={columnLabel(column)} />
        ),
        cell: ({ row }) => (
          <div className='min-w-40 wrap-anywhere whitespace-normal'>
            <JobTitleName jobTitle={row.original} />
          </div>
        ),
      },
      countColumn('activeCount'),
      countColumn('departmentCount'),
      {
        id: 'status',
        header: () => (
          <div className='ps-4 lg:min-w-36 lg:ps-8'>
            {t('jobTitle.columns.status')}
          </div>
        ),
        cell: ({ row }) => (
          <div className='ps-4 lg:min-w-36 lg:ps-8'>
            <JobTitleStatus jobTitle={row.original} />
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t('common.actions')}</span>,
        cell: ({ row: { original: jobTitle } }) => (
          <RowActions
            label={t('jobTitle.moreOf', { name: jobTitle.name })}
            actions={[
              {
                key: 'open',
                label: t(manage ? 'common.edit' : 'common.view'),
                render: <JobTitleLink jobTitle={jobTitle} />,
              },
              manage && {
                key: 'setEnabled',
                label: t(
                  jobTitle.enabled ? 'jobTitle.disable' : 'jobTitle.enable',
                ),
                onClick: () => void setEnabled(jobTitle, !jobTitle.enabled),
              },
              manage && {
                key: 'delete',
                label: t('common.delete'),
                destructive: true,
                disabled: jobTitle.everUsed,
                disabledReason: t('jobTitle.inUse'),
                onClick: () => void remove(jobTitle),
              },
            ]}
          />
        ),
      },
    ];
  }, [t, locale, columnLabel, manage, setEnabled, remove]);
  return { columns, columnLabel };
}
