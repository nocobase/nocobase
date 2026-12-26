import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import type { ReactElement } from 'react';

import { agentsKeys } from '../../api/keys.js';
import { AgLoadError } from '../../components/ag-states.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { loadCharts } from './load-charts.js';

/**
 * Where a usage chart goes. The charts are a large download of their own, made after the figures beside them have
 * rendered; `className` sets the height, held while they load and when they cannot be, with a retry.
 */
export function ChartArea({
  className,
  children,
}: {
  readonly className: string;
  readonly children: (charts: typeof import('./charts.js')) => ReactElement;
}): ReactElement {
  const { t } = useTranslation();
  const charts = useQuery({
    queryKey: agentsKeys.usageCharts,
    queryFn: loadCharts,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  return (
    <div className={cn('w-full', className)}>
      {charts.data ? (
        children(charts.data)
      ) : charts.isFetching || !charts.isError ? (
        <Skeleton
          role='status'
          aria-label={t('common.loading')}
          className='size-full'
        />
      ) : (
        <div className='flex h-full items-center'>
          <AgLoadError
            title={t('usage.chart.loadFailed')}
            error={charts.error}
            onRetry={() => void charts.refetch()}
          />
        </div>
      )}
    </div>
  );
}
