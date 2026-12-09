import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import { databaseManagerToken } from '@nocobase/db';
import type { ScheduleExecutor } from '@nocobase/jobs';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceToken,
} from '@nocobase/service-provider';

import {
  CONNECTIONS_NS,
  CONNECTIONS_SETTINGS,
  INTEGRATIONS_SECTION,
} from '../constants.js';
import { DefaultConnectionsService } from '../services/connections.js';
import { DefaultConnectionPlatformRegistry } from '../services/registry.js';
import { createConnectionsSecretsStore } from '../services/secrets-store.js';
import { connectionPlatformsToken, connectionsToken } from '../tokens.js';

/** The implementation behind `connectionsToken`, with what only this plugin's routes and jobs use. */
export const connectionsInternalToken: ServiceToken<DefaultConnectionsService> =
  createServiceToken<DefaultConnectionsService>(
    '@nocobase/app-plugin-connections/internal',
  );

const DRAIN_EVERY_MS = 10_000;
const PRUNE_EVERY_MS = 6 * 60 * 60_000;

const title = (key: string) => ({ key, ns: CONNECTIONS_NS });

export class ConnectionsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-connections';
  private schedule: ScheduleExecutor | undefined;

  public override register(): void {
    const container = this.app.container;
    container.singleton(
      connectionPlatformsToken,
      () => new DefaultConnectionPlatformRegistry(),
    );
    container.singleton(connectionsInternalToken, (resolver) => {
      const database = resolver.resolve(databaseManagerToken);
      return new DefaultConnectionsService({
        connection: () => database.connection(),
        secrets: resolver.resolve(secretsServiceToken),
        platforms: resolver.resolve(connectionPlatformsToken),
        logger: resolver.resolve(loggingToken).getLogger('connections'),
      });
    });
    container.singleton(connectionsToken, (resolver) =>
      resolver.resolve(connectionsInternalToken),
    );
  }

  public override boot(): Promise<void> {
    const database = this.app.container.resolve(databaseManagerToken);
    // So `secrets rotate` reseals every connection's secrets along with everything else.
    this.app.container
      .resolve(secretsServiceToken)
      .registerStore(
        createConnectionsSecretsStore(() => database.connection()),
      );

    const authz = this.app.container.resolve(authorizationToken);
    authz.settings.add({
      id: CONNECTIONS_SETTINGS,
      title: title('authz.settings.connections'),
      actions: [
        { name: 'read', title: title('authz.actions.read') },
        { name: 'manage', title: title('authz.actions.manage') },
      ],
    });
    authz.ui.sections.add({
      name: INTEGRATIONS_SECTION,
      title: title('authz.sections.integrations'),
      parent: 'administration',
      extend: true,
    });
    authz.ui.place(
      { type: 'settings', id: CONNECTIONS_SETTINGS },
      { section: INTEGRATIONS_SECTION },
    );
    return Promise.resolve();
  }

  public override async start(): Promise<void> {
    const service = this.app.container.resolve(connectionsInternalToken);
    this.schedule = this.app.container
      .resolve(jobExecutorServiceToken)
      .getScheduleExecutor('@nocobase/app-plugin-connections');
    await this.schedule.addJob({
      name: 'drain-webhooks',
      options: { every: DRAIN_EVERY_MS },
      payload: {},
      execute: async () => {
        await service.drain();
      },
    });
    await this.schedule.addJob({
      name: 'prune',
      options: { every: PRUNE_EVERY_MS },
      payload: {},
      execute: () => service.prune(),
    });
    await this.schedule.setup();
    // Platforms registered in their providers' boot(), so every one is known by now.
    await service.startAll();
  }

  public override async shutdown(): Promise<void> {
    await this.app.container
      .resolveIfCreated(connectionsInternalToken)
      ?.stopAll();
    await this.schedule?.shutdown();
    this.schedule = undefined;
  }
}
