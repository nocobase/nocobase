import { useTranslation } from '@nocobase/i18n/client';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router';

import type { SourceSummary, WritingRun } from '../../../shared/contracts.js';
import { DataTableColumnHeader } from '../../components/data-table/index.js';
import { RowActions } from '../../components/row-actions.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import {
  LastResult,
  LastSync,
  SourceLink,
  SourceName,
} from './source-cells.js';
import { connectionModeText, scopeText, startBlocked } from './shared.js';

/** The labels of the sortable columns, for their headers and the phone's Sort menu. */
const SORT_LABELS: Readonly<Record<string, string>> = {
  name: 'sources.columns.name',
  lastRunAt: 'sources.columns.lastRun',
};

export interface SourceColumnsOptions {
  /** The sync being written now. */
  readonly writing: WritingRun | undefined;
  readonly storeWritable: boolean;
  readonly onDelete: (source: SourceSummary) => void;
}

/** Kept between renders: a new cell function would mount every cell again and close the open menu in it. */
export function useSourceColumns({
  writing: writingRun,
  storeWritable,
  onDelete,
}: SourceColumnsOptions): {
  readonly columns: ColumnDef<SourceSummary>[];
  readonly columnLabel: (column: Column<SourceSummary, unknown>) => string;
} {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { search } = useLocation();
  const columnLabel = useCallback(
    (column: Column<SourceSummary, unknown>) =>
      t(SORT_LABELS[column.id] ?? column.id),
    [t],
  );
  const writingId = writingRun?.sourceId;
  const writingName = writingRun?.sourceName;
  const columns = useMemo((): ColumnDef<SourceSummary>[] => {
    const sortable = (
      id: 'name' | 'lastRunAt',
      cell: ColumnDef<SourceSummary>['cell'],
    ): ColumnDef<SourceSummary> => ({
      id,
      accessorFn: (source) =>
        id === 'name' ? source.name : source.lastRun?.startedAt,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={columnLabel(column)} />
      ),
      cell,
    });
    return [
      sortable('name', ({ row }) => (
        <div className='min-w-48 whitespace-normal'>
          <SourceName
            source={row.original}
            writing={row.original.id === writingId}
          />
        </div>
      )),
      {
        id: 'sourceType',
        header: t('sources.columns.type'),
        cell: ({ row }) => row.original.sourceTypeLabel,
      },
      {
        id: 'connectionMode',
        header: t('sources.columns.mode'),
        cell: ({ row }) => (
          <div className='min-w-32 wrap-anywhere whitespace-normal'>
            {connectionModeText(t, row.original)}
          </div>
        ),
      },
      {
        id: 'scope',
        header: t('sources.columns.scope'),
        cell: ({ row }) => scopeText(t, row.original),
      },
      {
        id: 'result',
        header: t('sources.columns.result'),
        cell: ({ row }) => <LastResult source={row.original} />,
      },
      sortable('lastRunAt', ({ row }) => <LastSync source={row.original} />),
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t('common.actions')}</span>,
        cell: ({ row: { original: source } }) => {
          const writing = source.id === writingId;
          const blocked = startBlocked(
            t,
            source,
            writingId === undefined || writingName === undefined
              ? undefined
              : { sourceId: writingId, sourceName: writingName },
          );
          return (
            <RowActions
              label={t('sources.moreOf', { name: source.name })}
              actions={[
                {
                  key: 'start',
                  label: t('sources.start'),
                  disabled: blocked !== undefined,
                  disabledReason: blocked,
                  ...(blocked === undefined
                    ? {
                        render: (
                          <Link
                            to={{ pathname: `${source.id}/sync`, search }}
                          />
                        ),
                      }
                    : {}),
                },
                {
                  key: 'open',
                  label: t(storeWritable ? 'common.edit' : 'common.view'),
                  render: (
                    <SourceLink source={source}>
                      {t(storeWritable ? 'common.edit' : 'common.view')}
                    </SourceLink>
                  ),
                },
                {
                  key: 'delete',
                  label: t('common.delete'),
                  destructive: true,
                  disabled: writing || !storeWritable,
                  disabledReason: t(
                    writing ? 'sources.writing' : 'sources.readOnlyShort',
                  ),
                  onClick: () => onDelete(source),
                },
              ]}
            />
          );
        },
      },
    ];
  }, [t, columnLabel, search, writingId, writingName, storeWritable, onDelete]);
  return { columns, columnLabel };
}
