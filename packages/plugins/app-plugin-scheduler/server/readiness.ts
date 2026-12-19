import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { SchedulerBackendReadiness } from '../shared/types.js';

export type {
  SchedulerBackendReadiness,
  SchedulerBackendStatus,
} from '../shared/types.js';

/**
 * Whether the jobs backend the Scheduler's schedules run on answers in this instance, for a cluster readiness check to
 * report. The Scheduler registers no check itself; a plugin that collects them calls `probe()`.
 */
export interface SchedulerReadiness {
  probe(): Promise<SchedulerBackendReadiness>;
}

export const schedulerReadinessToken: ServiceToken<SchedulerReadiness> =
  createServiceToken<SchedulerReadiness>(
    '@nocobase/app-plugin-scheduler/readiness',
  );
