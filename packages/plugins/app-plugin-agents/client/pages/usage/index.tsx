/**
 * Route `/usage`: what agents used and what it cost at the current model prices. The Usage tab (`usage-view.tsx`)
 * holds the range and filters, the tiles, the daily chart, the breakdown by agent, member or model and the other model
 * use; its export menu sits in the header. Who reads `agents.prices` also has the Prices tab (`?tab=prices`, the older
 * `?prices=1` too), badged with how many entries have no price, where the prices are read and, with manage, set.
 *
 * Its API counts every run only for a reader of `agents.prices` (`GET agents/usage`); anyone else sees the runs they
 * started or own, on subjects they may see, and has no Prices tab.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { agentsKeys } from '../../api/keys.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { ExportMenu } from './export-menu.js';
import { PricesPanel } from './prices/index.js';
import { unpricedCount, useInstalledTools } from './prices/price-rows.js';
import { UsageView } from './usage-view.js';

/** How many entries of the Prices tab have no price; 0 until known. */
function useUnpricedEntries(enabled: boolean): number {
  const api = useAgentsApi();
  const prices = useQuery({
    queryKey: agentsKeys.prices,
    queryFn: () => api.prices(),
    enabled,
  });
  const models = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
    enabled,
  });
  const installed = useInstalledTools();
  return prices.data && models.data
    ? unpricedCount(prices.data, models.data.services, installed)
    : 0;
}

export default function UsagePage(): ReactElement {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const readPrices = useCan({
    resource: { type: 'settings', id: 'agents.prices' },
    action: 'read',
  }).can;
  const tab =
    readPrices &&
    (params.get('tab') === 'prices' || params.get('prices') === '1')
      ? 'prices'
      : 'usage';
  const unpriced = useUnpricedEntries(readPrices);
  const showTab = (next: string) => {
    const search = new URLSearchParams(params);
    search.delete('prices');
    if (next === 'prices') search.set('tab', 'prices');
    else search.delete('tab');
    setParams(search, { replace: true });
  };
  return (
    <PageContainer>
      <PageHeader
        title={t('usage.title')}
        description={t('usagePage.description')}
        actions={tab === 'usage' ? <ExportMenu /> : undefined}
      />
      {readPrices ? (
        <Tabs
          value={tab}
          onValueChange={(next: string) => showTab(next)}
          className='gap-4'
        >
          <TabsList variant='line' className='w-max'>
            <TabsTrigger value='usage' data-testid='usage-tab-usage'>
              {t('usage.tabs.usage')}
            </TabsTrigger>
            <TabsTrigger value='prices' data-testid='usage-tab-prices'>
              {t('usage.tabs.prices')}
              {unpriced > 0 ? (
                <span
                  className='ml-1 inline-flex h-5 items-center rounded-full bg-amber-100 px-2 text-xs font-medium text-amber-800 tabular-nums dark:bg-amber-950 dark:text-amber-300'
                  data-testid='usage-tab-badge'
                >
                  {t('usagePage.tabBadge', { count: unpriced })}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='usage' className='flex flex-col gap-4'>
            {tab === 'usage' ? (
              <UsageView onSetPrices={() => showTab('prices')} />
            ) : null}
          </TabsContent>
          <TabsContent value='prices' data-testid='usage-prices'>
            {tab === 'prices' ? <PricesPanel /> : null}
          </TabsContent>
        </Tabs>
      ) : (
        <div className='flex flex-col gap-4'>
          <UsageView />
        </div>
      )}
    </PageContainer>
  );
}
