import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  CONFIG_PACKAGE,
  CONFIG_SETTINGS_ID,
  accessText,
} from '../../shared/access.js';

export function registerConfigAccess(authz: AppAuthorization): void {
  authz.resources.define({
    id: CONFIG_SETTINGS_ID,
    surface: 'settings',
    title: accessText('settings.application'),
    usedOn: ['settings.config'],
    legacyAliases: [
      {
        type: 'settings',
        id: CONFIG_SETTINGS_ID,
        actions: { read: 'read', update: 'manage' },
      },
    ],
    actions: {
      read: { title: accessText('actions.read') },
      manage: { title: accessText('actions.update'), risk: 'high' },
    },
  });
}

export class ConfigAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${CONFIG_PACKAGE}/authorization`;

  public override boot(): Promise<void> {
    // An application without the authorization plugin serves no configuration API.
    if (this.app.container.has(authorizationToken))
      registerConfigAccess(this.app.container.resolve(authorizationToken));
    return Promise.resolve();
  }
}
