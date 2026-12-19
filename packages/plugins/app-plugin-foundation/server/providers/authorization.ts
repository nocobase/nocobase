import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  FOUNDATION_PACKAGE,
  PLUGINS_SETTINGS_ID,
  accessText,
} from '../../shared/access.js';

export function registerPluginsAccess(authz: AppAuthorization): void {
  authz.resources.define({
    id: PLUGINS_SETTINGS_ID,
    surface: 'settings',
    title: accessText('settings.plugins'),
    usedOn: ['settings.plugins'],
    legacyAliases: [{ type: 'settings', id: PLUGINS_SETTINGS_ID }],
    actions: { read: { title: accessText('actions.read') } },
  });
}

export class FoundationAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${FOUNDATION_PACKAGE}/authorization`;

  public override boot(): Promise<void> {
    registerPluginsAccess(this.app.container.resolve(authorizationToken));
    return Promise.resolve();
  }
}
