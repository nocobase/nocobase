import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import { Button } from '#components/ui/button';
import { useTranslation } from '@nocobase/i18n/client';
import {
  NotificationKinds,
  useNotificationSettings,
  NOTIFICATION_SETTINGS_TABS,
  ChannelsTab,
  DeliveriesTab,
} from '@nocobase/app-plugin-notification/client/page-kit';

import type { ReactElement } from 'react';

export function NotificationSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  const {
    loaded,
    reload,
    failures,
    tab,
    openTab,
    filter,
    selectedKind,
    selectedDelivery,
    selectKind,
    selectDelivery,
    changeFilter,
  } = useNotificationSettings();
  return (
    <div className='w-full min-w-0 space-y-5 p-4 sm:p-6'>
      <header className='space-y-1'>
        <h1 className='text-xl font-semibold'>{t('settings.title')}</h1>
        <p className='text-sm text-muted-foreground'>
          {t('settings.description')}
        </p>
      </header>
      {failures > 0 && (
        <div className='flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive'>
          {t('channels.failureSummary', { count: failures })}
          <Button
            variant='link'
            size='sm'
            onClick={() =>
              openTab('deliveries', { status: 'failed', range: '24h' })
            }
          >
            {t('channels.showFailures')}
          </Button>
        </div>
      )}
      <Tabs
        value={tab}
        onValueChange={(value) =>
          openTab(value as (typeof NOTIFICATION_SETTINGS_TABS)[number])
        }
        className='min-w-0'
      >
        <TabsList variant='line' className='h-auto max-w-full border-b pb-1'>
          {NOTIFICATION_SETTINGS_TABS.map((value) => (
            <TabsTrigger key={value} value={value}>
              {t(`settings.tabs.${value}`)}
              {value === 'deliveries' && failures > 0 && tab !== value && (
                <span className='rounded-full bg-destructive/10 px-1.5 text-xs text-destructive'>
                  {failures}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value='channels' className='pt-3'>
          <ChannelsTab
            onShowTest={(channel, q) =>
              openTab('deliveries', { channel, q, range: '24h' })
            }
            loaded={loaded}
            reload={reload}
            onShowDeliveries={(channel) =>
              openTab('deliveries', { channel, status: 'failed', range: '24h' })
            }
          />
        </TabsContent>
        <TabsContent value='kinds' className='pt-3'>
          <NotificationKinds selectedId={selectedKind} onSelect={selectKind} />
        </TabsContent>
        <TabsContent value='deliveries' className='pt-3'>
          <DeliveriesTab
            filter={filter}
            onFilterChange={changeFilter}
            selectedId={selectedDelivery}
            onSelect={selectDelivery}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
export default NotificationSettingsPage;
