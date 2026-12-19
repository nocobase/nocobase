import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon, RefreshCwIcon } from 'lucide-react';
import {
  Button,
  ConfigTab,
  ListFeedback,
  PageContainer,
  PageHeader,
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

import type { ReactElement } from 'react';

export default function SchedulesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-scheduler');
  const page = useSchedulesPage();
  const { list, schedules, canManage, now, tab, scheduleId, revision } = page;
  const meta = list.data?.meta;
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.description')}
        actions={
          <>
            <Button
              variant='outline'
              onClick={page.refresh}
              disabled={list.loading}
            >
              <RefreshCwIcon data-icon='inline-start' />
              {t('page.refresh')}
            </Button>
            {canManage ? (
              <Button
                variant='outline'
                className='border-dashed text-muted-foreground'
                disabled
                title={t('page.newTaskHint')}
              >
                <PlusIcon data-icon='inline-start' />
                {t('page.newTask')}
              </Button>
            ) : null}
          </>
        }
      />
      {list.error && !list.data ? (
        <ListFeedback
          error={list.error}
          errorTitle={t('page.loadFailed')}
          retryLabel={t('page.retry')}
          onRetry={list.reload}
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
        <Tabs value={tab} onValueChange={page.selectTab}>
          <TabsList variant='line' className='w-full justify-start border-b'>
            <TabsTrigger value='tasks' className='flex-none'>
              {t('page.tabs.tasks')}
              {meta ? (
                <span className='text-xs text-muted-foreground tabular-nums'>
                  {meta.total}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value='runs' className='flex-none'>
              {t('page.tabs.runs')}
            </TabsTrigger>
            <TabsTrigger value='config' className='flex-none'>
              {t('page.tabs.config')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='tasks' className='pt-4'>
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
          <TabsContent value='runs' className='pt-4'>
            {tab === 'runs' ? (
              <RunsTab
                schedules={schedules}
                {...(meta ? { settings: meta.jobs.settings } : {})}
                now={now}
                canManage={canManage}
                revision={revision}
                onOpen={page.openRun}
                onRetried={page.refresh}
              />
            ) : null}
          </TabsContent>
          <TabsContent value='config' className='pt-4'>
            {meta ? (
              <ConfigTab
                jobs={meta.jobs}
                canManage={canManage}
                onSaved={page.refresh}
              />
            ) : null}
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
