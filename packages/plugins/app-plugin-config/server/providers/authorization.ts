import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  accessText,
  APPEARANCE_PAGE,
  APPEARANCE_RESOURCE,
  CONFIG_PACKAGE,
} from '../../shared/access.js';

export function registerAppearanceAccess(authz: AppAuthorization): void {
  authz.resources.define({
    id: APPEARANCE_RESOURCE,
    surface: 'settings',
    title: accessText('settings.appearance'),
    usedOn: [APPEARANCE_PAGE],
    actions: {
      read: { title: accessText('actions.read') },
      manage: { title: accessText('actions.manage') },
    },
  });
}

export class ConfigAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${CONFIG_PACKAGE}/authorization`;

  public override boot(): Promise<void> {
    // An application without the authorization plugin serves no settings route.
    if (this.app.container.has(authorizationToken))
      registerAppearanceAccess(this.app.container.resolve(authorizationToken));
    return Promise.resolve();
  }
}
