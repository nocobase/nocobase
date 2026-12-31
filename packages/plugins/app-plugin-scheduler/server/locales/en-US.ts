import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  nav: {
    automation: 'Automation',
  },
  authorization: {
    title: 'Schedules',
    read: 'Read',
    manage: 'Manage',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Clean up schedule run history',
      description:
        'Deletes schedule runs older than the retention days and keeps each schedule within its run limit; failed runs stay for the whole retention period.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Enable a schedule',
      disableSchedule: 'Disable a schedule',
      runSchedule: 'Run a schedule now',
      retryOccurrence: 'Retry a schedule run',
      updateConfig: 'Change the scheduler settings',
    },
  },
};

export type SchedulerResource = LocaleResource<typeof enUS>;

export default enUS;
