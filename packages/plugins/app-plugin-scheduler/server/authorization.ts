import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { SCHEDULER_SETTINGS_ID } from '../shared/access.js';
const text = (key: string) => ({
  key: 'authorization.' + key,
  ns: '@nocobase/app-plugin-scheduler',
});

export class SchedulerAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-scheduler/authorization';

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: SCHEDULER_SETTINGS_ID,
      surface: 'settings',
      title: text('title'),
      usedOn: ['settings.schedules'],
      legacyAliases: [{ type: 'settings', id: SCHEDULER_SETTINGS_ID }],
      actions: {
        read: { title: text('read') },
        manage: { title: text('manage'), risk: 'high' },
      },
    });
  }
}
