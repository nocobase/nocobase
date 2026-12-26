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
  RefreshButton,
  RuntimeTab,
  TemplateGuide,
  useNotificationSettings,
} from '@nocobase/app-plugin-notification/client/page-kit';
import { FileTextIcon, PlusIcon } from 'lucide-react';

import { useState, type ReactElement } from 'react';

export function NotificationSettingsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  const {
    loaded,
    reload,
    kinds,
    reloadKinds,
    refresh,
    refreshing,
    onTabLoadingChange,
    revision,
    failures,
    failuresDismissed,
    dismissFailures,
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
    addType,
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
            {tab !== 'channels' ? null : canAddChannel(data) ? (
              <Button
                className='max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0'
                aria-label={t('channels.add')}
                onClick={() => setAdding(true)}
              >
                <PlusIcon aria-hidden />
                <span className='max-sm:sr-only'>{t('channels.add')}</span>
              </Button>
            ) : offersChannelGuide(data) ? (
              <Button
                className='max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0'
                aria-label={t('channels.guideTitle')}
                onClick={() => openGuide('')}
              >
                <FileTextIcon aria-hidden />
                <span className='max-sm:sr-only'>
                  {t('channels.guideTitle')}
                </span>
              </Button>
            ) : null}
            {tab === 'kinds' && kinds.state === 'ready' ? (
              <Button
                className='max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0'
                aria-label={t('templates.add')}
                onClick={() => setTemplateGuide(true)}
              >
                <PlusIcon aria-hidden />
                <span className='max-sm:sr-only'>{t('templates.add')}</span>
              </Button>
            ) : null}
            <RefreshButton
              label={t('settings.refresh')}
              refreshing={refreshing}
              onRefresh={refresh}
            />
          </>
        }
      />
      <FailureBanner
        count={failuresDismissed ? 0 : failures}
        onShow={() => {
          dismissFailures();
          openTab('deliveries', { status: 'failed', range: '24h' });
        }}
        onDismiss={dismissFailures}
      />
      <Tabs
        value={tab}
        onValueChange={(value) =>
          openTab(value as (typeof NOTIFICATION_SETTINGS_TABS)[number])
        }
        className='min-w-0 gap-6'
      >
        <div className='-mx-1 max-w-full overflow-x-auto px-1'>
          <TabsList variant='line' aria-label={t('settings.title')}>
            {NOTIFICATION_SETTINGS_TABS.map((value) => (
              <TabsTrigger key={value} value={value}>
                {t(`settings.tabs.${value}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value='channels'>
          <ChannelsTab
            onShowTest={(channel, q, delivery) =>
              openTab('deliveries', {
                channel,
                q,
                range: '24h',
                ...(delivery ? { delivery } : {}),
              })
            }
            loaded={loaded}
            reload={reload}
            onShowDeliveries={(channel) =>
              openTab('deliveries', { channel, status: 'failed', range: '24h' })
            }
            // A link may ask for the dialog where channels cannot be added; it opens only where they can.
            adding={adding && canAddChannel(data)}
            addType={addType}
            onAddingChange={setAdding}
            onGuideChange={openGuide}
            onIssueLink={(link) =>
              openTab(link.tab, link.field ? { field: link.field } : undefined)
            }
          />
        </TabsContent>
        <TabsContent value='kinds'>
          <NotificationKinds
            selectedId={selectedKind}
            onSelect={selectKind}
            loaded={kinds}
            reload={reloadKinds}
            channels={channels}
          />
        </TabsContent>
        <TabsContent value='deliveries'>
          <DeliveriesTab
            filter={filter}
            onFilterChange={changeFilter}
            selectedId={selectedDelivery}
            onSelect={selectDelivery}
            revision={revision}
            onChanged={reload}
            channels={channels}
            kinds={kinds.state === 'ready' ? kinds.data : undefined}
            onLoadingChange={onTabLoadingChange.deliveries}
          />
        </TabsContent>
        <TabsContent value='runtime'>
          <RuntimeTab
            revision={revision}
            onGuide={() => openGuide('retry')}
            focusField={field}
            onFocused={clearField}
            onLoadingChange={onTabLoadingChange.runtime}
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
