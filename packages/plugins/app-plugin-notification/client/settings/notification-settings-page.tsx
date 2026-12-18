import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useTranslation } from '@nocobase/i18n/client';
import {
  canAddChannel,
  ChannelGuide,
  ChannelsTab,
  DeliveriesTab,
  FailureBanner,
  NotificationKinds,
  NOTIFICATION_SETTINGS_TABS,
  offersChannelGuide,
  RuntimeTab,
  TemplateGuide,
  useNotificationSettings,
} from '@nocobase/app-plugin-notification/client/page-kit';
import { FileTextIcon, PlusIcon, RefreshCwIcon } from 'lucide-react';

import { useState, type ReactElement } from 'react';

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
    adding,
    setAdding,
    guide,
    openGuide,
    field,
    clearField,
  } = useNotificationSettings();
  const data = loaded.state === 'ready' ? loaded.data : undefined;
  const channels = data?.data;
  // Templates are added in code; the dialog gives the prompt for a development agent.
  const [templateGuide, setTemplateGuide] = useState(false);
  return (
    <PageContainer>
      <PageHeader
        title={t('settings.title')}
        description={t('nav.notificationsDescription')}
        actions={
          <>
            <Button variant='outline' onClick={refresh}>
              <RefreshCwIcon aria-hidden />
              {t('settings.refresh')}
            </Button>
            {tab !== 'channels' ? null : canAddChannel(data) ? (
              <Button onClick={() => setAdding(true)}>
                <PlusIcon aria-hidden />
                {t('channels.add')}
              </Button>
            ) : offersChannelGuide(data) ? (
              <Button onClick={() => openGuide('')}>
                <FileTextIcon aria-hidden />
                {t('channels.guideTitle')}
              </Button>
            ) : null}
            {tab === 'kinds' ? (
              <Button onClick={() => setTemplateGuide(true)}>
                <PlusIcon aria-hidden />
                {t('templates.add')}
              </Button>
            ) : null}
          </>
        }
      />
      {/* The banner leads to the failed deliveries, so it gives way while the delivery log shows them. */}
      <FailureBanner
        count={
          tab === 'deliveries' && filter.status === 'failed' ? 0 : failures
        }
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
            adding={adding}
            onAddingChange={setAdding}
            onGuideChange={openGuide}
            onIssueLink={(link) =>
              openTab(link.tab, link.field ? { field: link.field } : undefined)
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
        <TabsContent value='runtime' className='pt-4'>
          <RuntimeTab
            revision={revision}
            onGuide={() => openGuide('retry')}
            focusField={field}
            onFocused={clearField}
          />
        </TabsContent>
      </Tabs>
      {templateGuide ? (
        <TemplateGuide onClose={() => setTemplateGuide(false)} />
      ) : null}
      {guide !== null && data ? (
        <ChannelGuide
          channelTypes={data.meta.channelTypes}
          channels={data.data}
          initial={guide}
          onClose={() => openGuide(null)}
        />
      ) : null}
    </PageContainer>
  );
}
export default NotificationSettingsPage;
