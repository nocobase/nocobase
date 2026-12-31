import {
  defineSchedulerConfig,
  type SchedulerConfig,
} from '@nocobase/app-plugin-scheduler/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

const scheduler: AppConfigFactory<SchedulerConfig> = defineSchedulerConfig();

export default scheduler;
