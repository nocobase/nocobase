import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { JOBS_EXAMPLE_SCOPE } from './scope.js';

/**
 * The settings item that gates switching the recurring rules. The rules are shared by the whole application, so
 * starting or stopping one is an administrative change rather than something every signed-in user may do.
 */
export const JOBS_EXAMPLE_SETTINGS = 'jobsExample.schedules';

export class JobsExampleAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${JOBS_EXAMPLE_SCOPE}/authorization`;

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: JOBS_EXAMPLE_SETTINGS,
      surface: 'settings',
      title: { key: 'authorization.title', ns: JOBS_EXAMPLE_SCOPE },
      legacyAliases: [
        {
          type: 'settings',
          id: JOBS_EXAMPLE_SETTINGS,
          actions: { update: 'manage' },
        },
      ],
      actions: {
        manage: {
          title: { key: 'authorization.update', ns: JOBS_EXAMPLE_SCOPE },
        },
      },
    });
  }
}
