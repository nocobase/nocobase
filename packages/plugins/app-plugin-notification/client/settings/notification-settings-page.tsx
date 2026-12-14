import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ChannelsTab,
  DeliveriesTab,
  FailureBanner,
  NotificationConfigLink,
  NotificationKinds,
  NOTIFICATION_SETTINGS_TABS,
  useNotificationSettings,
} from '@nocobase/app-plugin-notification/client/page-kit';
import { RefreshCwIcon } from 'lucide-react';

import type { ReactElement } from 'react';

export function NotificationSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  const {
    loaded,
    reload,
    kinds,
    reloadKinds,
    refresh,
    revision,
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
  const channels = loaded.state === 'ready' ? loaded.data.data : undefined;
  const counts = {
    channels: channels?.length,
    kinds: kinds.state === 'ready' ? kinds.data.length : undefined,
    deliveries: undefined,
  };
  return (
    <PageContainer>
      <PageHeader
        title={t('settings.title')}
        description={t('settings.description')}
        actions={
          <>
            <NotificationConfigLink section='notification'>
              {t('configForms.links.configure')}
            </NotificationConfigLink>
            <Button variant='outline' onClick={refresh}>
              <RefreshCwIcon aria-hidden />
              {t('settings.refresh')}
            </Button>
          </>
        }
      />
      <FailureBanner
        count={failures}
        onShow={() => openTab('deliveries', { status: 'failed', range: '24h' })}
      />
      <Tabs
        value={tab}
        onValueChange={(value) =>
          openTab(value as (typeof NOTIFICATION_SETTINGS_TABS)[number])
        }
        className='min-w-0'
      >
        <TabsList
          variant='line'
          className='h-auto w-full justify-start overflow-x-auto border-b'
        >
          {NOTIFICATION_SETTINGS_TABS.map((value) => (
            <TabsTrigger key={value} value={value} className='flex-none'>
              {t(`settings.tabs.${value}`)}
              {counts[value] !== undefined ? (
                <span className='rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums'>
                  {counts[value]}
                </span>
              ) : null}
              {value === 'deliveries' && failures > 0 ? (
                <span className='rounded-full bg-destructive/10 px-1.5 text-xs text-destructive tabular-nums'>
                  {t('settings.failedBadge', { count: failures })}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value='channels' className='pt-4'>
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
        <TabsContent value='kinds' className='pt-4'>
          <NotificationKinds
            selectedId={selectedKind}
            onSelect={selectKind}
            loaded={kinds}
            reload={reloadKinds}
            channels={channels}
          />
        </TabsContent>
        <TabsContent value='deliveries' className='pt-4'>
          <DeliveriesTab
            filter={filter}
            onFilterChange={changeFilter}
            selectedId={selectedDelivery}
            onSelect={selectDelivery}
            revision={revision}
            onChanged={reload}
            channels={channels}
            kinds={kinds.state === 'ready' ? kinds.data : undefined}
          />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
export default NotificationSettingsPage;
