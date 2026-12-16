import { actionAccess } from '@nocobase/authorization/core';
/** The model prices, read behind `agents.prices` read and changed behind its manage: the Usage page's Prices tab. */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { agentsKeys } from '../../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../../components/ag-states.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { PricesSection } from './prices-section.js';

/** The model prices, as the Usage page's Prices tab shows them. */
export function PricesPanel(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canEdit = useCan(actionAccess('agents.prices', 'manage')).can;
  const prices = useQuery({
    queryKey: agentsKeys.prices,
    queryFn: () => api.prices(),
  });
  if (prices.isError && !prices.data)
    return (
      <AgLoadError
        title={t('prices.loadFailed')}
        error={prices.error}
        onRetry={() => void prices.refetch()}
      />
    );
  if (!prices.data) return <AgListSkeleton rows={4} />;
  return (
    <div className='flex flex-col gap-4'>
      <p className='text-sm text-muted-foreground'>
        {t('prices.section.description')}
      </p>
      <PricesSection prices={prices.data} canEdit={canEdit} />
    </div>
  );
}
