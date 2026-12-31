import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  FILE_STORAGE_PAGE_ID,
  FILE_STORAGE_SETTINGS_ID,
} from '../../shared/storage-access.js';

const NAMESPACE = '@nocobase/app-plugin-file';

export class FileStorageAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${NAMESPACE}/authorization`;

  public override boot(): Promise<void> {
    if (!this.app.container.has(authorizationToken)) return Promise.resolve();
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      surface: 'settings',
      usedOn: [FILE_STORAGE_PAGE_ID],
      legacyAliases: [
        { type: 'settings', id: 'file-storage', actions: { check: 'check' } },
      ],
      id: FILE_STORAGE_SETTINGS_ID,
      title: { key: 'storage.title', ns: NAMESPACE },
      actions: {
        read: {
          title: {
            key: 'options.actions.read',
            ns: '@nocobase/app-plugin-authorization',
          },
        },
        check: { title: { key: 'storage.checkAction', ns: NAMESPACE } },
        configure: {
          title: { key: 'storage.configureAction', ns: NAMESPACE },
          risk: 'sensitive',
        },
      },
    });
    return Promise.resolve();
  }
}
