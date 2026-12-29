import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { cachingToken } from '@nocobase/app-server/caching';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import { USER_SYNC_PAGE_ID, USER_SYNC_RESOURCE } from '../../shared/access.js';
import { createSourceTypeRegistry } from '../registry.js';
import {
  connectDepartments,
  type DepartmentDirectory,
} from '../sources/departments.js';
import { createSourceService, sourceServiceToken } from '../sources/service.js';
import { NAMESPACE } from '../text.js';
import { userSyncSourceTypesToken } from '../tokens.js';

export class UserSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = NAMESPACE;
  private departments?: DepartmentDirectory;

  public override register(): void {
    const { container, config } = this.app;
    container.singleton(userSyncSourceTypesToken, () =>
      createSourceTypeRegistry(),
    );
    container.singleton(sourceServiceToken, () =>
      createSourceService({
        config,
        types: container.resolve(userSyncSourceTypesToken),
        connection: () => container.resolve(databaseManagerToken).connection(),
        departments: () => this.departments,
        countTest: (userId) =>
          container
            .resolve(cachingToken)
            .getCounter({ namespace: 'user-sync-connection-tests' })
            .increment(userId, 1, 60_000),
        warn: (details, message) => {
          if (container.has(loggingToken))
            container
              .resolve(loggingToken)
              .getLogger('user-sync')
              .warn(details, message);
        },
      }),
    );
  }

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const text = (key: string) => ({ key, ns: NAMESPACE });
    container.resolve(authorizationToken).resources.define({
      id: USER_SYNC_RESOURCE,
      surface: 'settings',
      title: text('permission.title'),
      usedOn: [USER_SYNC_PAGE_ID],
      actions: {
        manage: {
          title: text('permission.manage'),
          description: text('permission.manageDescription'),
          risk: 'high',
        },
      },
    });
    this.departments = await connectDepartments(container);
  }
}
