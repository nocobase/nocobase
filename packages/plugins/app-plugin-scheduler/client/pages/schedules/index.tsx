import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useSchedulesPage,
  LoadError,
  ScheduleDetail,
  TasksTab,
  RunsTab,
  ConfigTab,
  RunSheet,
} from '@nocobase/app-plugin-scheduler/client/page-kit';

import type { ReactElement } from 'react';

export default function SchedulesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-scheduler');
  const {
    now,
    tab,
    scheduleId,
    run,
    canManage,
    list,
    schedules,
    openRun,
    openSchedule,
    selectTab,
    closeRun,
  } = useSchedulesPage();
  return (
    <section className='w-full space-y-6 p-4 sm:p-6 md:p-8'>
      <header>
        <h1 className='font-heading text-2xl font-semibold tracking-tight'>
          {t('page.title')}
        </h1>
        <p className='mt-1.5 max-w-3xl text-sm text-muted-foreground'>
          {t('page.description')}
        </p>
      </header>
      {list.error && !list.data ? (
        <LoadError
          title={t('page.loadFailed')}
          error={list.error}
          onRetry={list.reload}
        />
      ) : scheduleId ? (
        <ScheduleDetail
          id={scheduleId}
          now={now}
          canManage={canManage}
          onBack={() => openSchedule()}
          onOpenRun={openRun}
          onChanged={list.reload}
        />
      ) : (
        <Tabs value={tab} onValueChange={selectTab}>
          <TabsList variant='line' className='w-full justify-start border-b'>
            <TabsTrigger value='tasks' className='flex-none'>
              {t('page.tabs.tasks')}
              {list.data ? (
                <span className='text-xs text-muted-foreground'>
                  {schedules.length}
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
            {list.data ? (
              <TasksTab
                schedules={schedules}
                now={now}
                canManage={canManage}
                onOpen={openSchedule}
                onChanged={list.reload}
                onShowRuns={() => selectTab('runs')}
              />
            ) : (
              <p className='text-sm text-muted-foreground'>…</p>
            )}
          </TabsContent>
          <TabsContent value='runs' className='pt-4'>
            {tab === 'runs' ? (
              <RunsTab
                schedules={schedules}
                now={now}
                onOpen={(occurrence) => openRun(occurrence)}
              />
            ) : null}
          </TabsContent>
          <TabsContent value='config' className='pt-4'>
            {list.data ? <ConfigTab jobs={list.data.jobs} /> : null}
          </TabsContent>
        </Tabs>
      )}
      <RunSheet run={run} onClose={closeRun} />
    </section>
  );
}
