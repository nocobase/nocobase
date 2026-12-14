import {
  actionAccess,
  type AccessCheck,
} from '@nocobase/authorization/core/access';
export const SCHEDULER_SETTINGS_ID = 'scheduler.schedules';
export type SchedulerAction = 'read' | 'manage';
export function scheduleAccess(
  action: SchedulerAction,
): AccessCheck<'resource'> {
  return actionAccess(SCHEDULER_SETTINGS_ID, action);
}
