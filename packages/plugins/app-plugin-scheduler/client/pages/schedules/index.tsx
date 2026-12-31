import { useTranslation } from '@nocobase/i18n/client';
import {
  ConfigTab,
  ListFeedback,
  PageContainer,
  PageHeader,
  RefreshButton,
  RunSheet,
  RunsTab,
  ScheduleDetail,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TasksTab,
  useSchedulesPage,
} from '@nocobase/app-plugin-scheduler/client/page-kit';

import { useState, type ReactElement } from 'react';

export default function SchedulesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-scheduler');
  const page = useSchedulesPage();
  const [runsLoading, setRunsLoading] = useState(false);
  const { list, schedules, canManage, now, tab, scheduleId, revision } = page;
  const meta = list.data?.meta;
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.description')}
        actions={
          <RefreshButton
            label={t('page.refresh')}
            refreshing={list.loading || (tab === 'runs' && runsLoading)}
            onRefresh={page.refresh}
          />
        }
      />
      {list.error && !list.data ? (
        <ListFeedback
          error={list.error}
          errorTitle={t('page.loadFailed')}
          retryLabel={t('page.retry')}
          onRetry={list.reload}
          retrying={list.loading}
        />
      ) : scheduleId ? (
        <ScheduleDetail
          id={scheduleId}
          now={now}
          canManage={canManage}
          revision={revision}
          onBack={() => page.openSchedule()}
          onOpenRun={page.openRun}
          onChanged={page.refresh}
        />
      ) : (
        <Tabs className='gap-6' value={tab} onValueChange={page.selectTab}>
          <div className='-mx-1 max-w-full overflow-x-auto px-1'>
            <TabsList variant='line' aria-label={t('page.title')}>
              <TabsTrigger value='tasks'>
                {t('page.tabs.tasks')}
                {meta ? (
                  <span className='text-xs text-muted-foreground tabular-nums'>
                    {meta.total}
                  </span>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value='runs'>{t('page.tabs.runs')}</TabsTrigger>
              <TabsTrigger value='config'>{t('page.tabs.config')}</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='tasks'>
            {meta ? (
              <TasksTab
                schedules={schedules}
                counts={meta.counts}
                now={now}
                canManage={canManage}
                onOpen={page.openSchedule}
                onChanged={page.refresh}
              />
            ) : (
              <ListFeedback
                loading
                loadingLabel={t('page.loading')}
                errorTitle={t('page.loadFailed')}
                retryLabel={t('page.retry')}
                onRetry={list.reload}
              />
            )}
          </TabsContent>
          <TabsContent value='runs'>
            {tab === 'runs' ? (
              <RunsTab
                schedules={schedules}
                {...(meta ? { settings: meta.jobs.settings } : {})}
                now={now}
                canManage={canManage}
                revision={revision}
                onOpen={page.openRun}
                onRetried={page.refresh}
                onLoadingChange={setRunsLoading}
              />
            ) : null}
          </TabsContent>
          <TabsContent value='config'>
            {meta ? (
              <ConfigTab
                jobs={meta.jobs}
                canManage={canManage}
                onSaved={page.refresh}
              />
            ) : (
              <ListFeedback
                loading
                loadingLabel={t('page.loading')}
                errorTitle={t('page.loadFailed')}
                retryLabel={t('page.retry')}
                onRetry={list.reload}
              />
            )}
          </TabsContent>
        </Tabs>
      )}
      <RunSheet
        run={page.run}
        canManage={canManage}
        now={now}
        onClose={page.closeRun}
        onRetried={page.refresh}
      />
    </PageContainer>
  );
}
