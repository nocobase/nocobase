import {
  authenticationToken,
  authenticatorTypesToken,
} from '@nocobase/app-plugin-authentication/server';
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
import { SourceCatalog } from '../sources/catalog.js';
import {
  migrateSourceSettings,
  createSourceService,
  sourceServiceToken,
} from '../sources/service.js';
import { createRunService, runServiceToken } from '../sync/service.js';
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
    const connection = () =>
      container.resolve(databaseManagerToken).connection();
    const catalog = () =>
      new SourceCatalog(
        config,
        container.resolve(userSyncSourceTypesToken),
        () => container.resolve(authenticatorTypesToken),
      );
    const log =
      (level: 'info' | 'warn') => (details: object, message: string) => {
        if (container.has(loggingToken))
          container
            .resolve(loggingToken)
            .getLogger('user-sync')
            [level](details, message);
      };
    container.singleton(sourceServiceToken, () =>
      createSourceService({
        config,
        catalog: catalog(),
        types: container.resolve(userSyncSourceTypesToken),
        connection,
        departments: () => this.departments,
        countTest: (userId) =>
          container
            .resolve(cachingToken)
            .getCounter({ namespace: 'user-sync-connection-tests' })
            .increment(userId, 1, 60_000),
        warn: log('warn'),
      }),
    );
    container.singleton(runServiceToken, () => {
      const sources = container.resolve(sourceServiceToken);
      return createRunService({
        config,
        catalog: catalog(),
        connection,
        departments: () => this.departments,
        auth: () => container.resolve(authenticationToken),
        permissionSets: () =>
          container.resolve(authorizationToken).permissionSets,
        problems: sources.problems,
        configuredIds: sources.configuredIds,
        storeWritable: sources.storeWritable,
        log: { info: log('info'), warn: log('warn') },
      });
    });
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

  public override async ready(): Promise<void> {
    const { config, container } = this.app;
    const warn = (code: string) => {
      if (container.has(loggingToken))
        container
          .resolve(loggingToken)
          .getLogger('user-sync')
          .warn(
            { code },
            'Could not reclassify sync source settings. Will retry at next startup.',
          );
    };
    try {
      await migrateSourceSettings(
        config,
        container.resolve(userSyncSourceTypesToken),
        warn,
      );
    } catch (error) {
      warn(
        error instanceof Error &&
          'code' in error &&
          typeof error.code === 'string' &&
          /^CONFIG_[A-Z_]+$/u.test(error.code)
          ? error.code
          : 'UNKNOWN',
      );
    }
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolve(runServiceToken).shutdown();
  }
}
