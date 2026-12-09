/**
 * Registers the «Application configuration · View / Change» settings item from `shared/access.ts` and lists it in the
 * permission workspace's System subsection of administration, beside Plugins.
 */
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  CONFIG_PACKAGE,
  CONFIG_SETTINGS_ID,
  SYSTEM_SECTION,
  accessText,
} from '../../shared/access.js';

export function registerConfigAccess(authz: AppAuthorization): void {
  authz.ui.sections.add({
    name: SYSTEM_SECTION,
    title: accessText('section'),
    parent: 'administration',
    extend: true,
  });
  authz.settings.add({
    id: CONFIG_SETTINGS_ID,
    title: accessText('settings.application'),
    actions: [
      { name: 'read', title: accessText('actions.read') },
      { name: 'update', title: accessText('actions.update') },
    ],
  });
  authz.ui.place(
    { type: 'settings', id: CONFIG_SETTINGS_ID },
    { section: SYSTEM_SECTION },
  );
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
