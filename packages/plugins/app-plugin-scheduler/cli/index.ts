import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ScheduleSync from './sync.ts';

/**
 * @deprecated Kept so that an application whose `cli/plugins.ts` still lists it keeps building; its one command only
 * says that schedules synchronize on their own now. Remove it from `cli/plugins.ts`.
 */
const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-scheduler',
  description: 'Deprecated: schedules synchronize automatically.',
  commands: { sync: ScheduleSync },
});

export default cliPlugin;
