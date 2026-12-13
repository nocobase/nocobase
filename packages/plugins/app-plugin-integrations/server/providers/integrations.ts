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
  INTEGRATIONS_NS,
  INTEGRATIONS_SETTINGS,
  INTEGRATIONS_SECTION,
} from '../constants.js';
import { DatabaseIntegrationConfigStore } from '../services/config-store.js';
import { DefaultConnectionsService } from '../services/connections.js';
import { IntegrationsConfigService } from '../services/integrations-config.js';
import { DefaultIntegrationRegistry } from '../services/registry.js';
import { createConnectionsSecretsStore } from '../services/secrets-store.js';
import {
  connectionsToken,
  integrationConfigStoreToken,
  integrationsToken,
} from '../tokens.js';

/** The implementation behind `connectionsToken`, with what only this plugin's routes and jobs use. */
export const connectionsInternalToken: ServiceToken<DefaultConnectionsService> =
  createServiceToken<DefaultConnectionsService>(
    '@nocobase/app-plugin-integrations/internal',
  );

/** The service that keeps configuration-backed connections in `app.config`, for this plugin's routes. */
export const integrationsConfigInternalToken: ServiceToken<IntegrationsConfigService> =
  createServiceToken<IntegrationsConfigService>(
    '@nocobase/app-plugin-integrations/config',
  );

const DRAIN_EVERY_MS = 10_000;
const PRUNE_EVERY_MS = 6 * 60 * 60_000;

const title = (key: string) => ({ key, ns: INTEGRATIONS_NS });

export class IntegrationsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-integrations';
  private schedule: ScheduleExecutor | undefined;

  public override register(): void {
    const container = this.app.container;
    container.singleton(
      integrationsToken,
      () => new DefaultIntegrationRegistry(),
    );
    container.singleton(connectionsInternalToken, (resolver) => {
      const database = resolver.resolve(databaseManagerToken);
      return new DefaultConnectionsService({
        connection: () => database.connection(),
        secrets: resolver.resolve(secretsServiceToken),
        integrations: resolver.resolve(integrationsToken),
        logger: resolver.resolve(loggingToken).getLogger('connections'),
      });
    });
    container.singleton(connectionsToken, (resolver) =>
      resolver.resolve(connectionsInternalToken),
    );
    container.singleton(
      integrationConfigStoreToken,
      (resolver) =>
        new DatabaseIntegrationConfigStore(
          resolver.resolve(connectionsInternalToken),
        ),
    );
    container.singleton(integrationsConfigInternalToken, (resolver) => {
      const logger = resolver.resolve(loggingToken).getLogger('integrations');
      return new IntegrationsConfigService({
        store: resolver.resolve(integrationConfigStoreToken),
        integrations: resolver.resolve(integrationsToken),
        config: this.app.config,
        logger: {
          info: (message, details) => logger.info(details ?? {}, message),
          warn: (message, details) => logger.warn(details ?? {}, message),
          error: (message, details) => logger.error(details ?? {}, message),
        },
      });
    });
  }

  public override async boot(): Promise<void> {
    const database = this.app.container.resolve(databaseManagerToken);
    // So `secrets rotate` reseals every connection's secrets along with everything else.
    this.app.container
      .resolve(secretsServiceToken)
      .registerStore(
        createConnectionsSecretsStore(() => database.connection()),
      );

    const authz = this.app.container.resolve(authorizationToken);
    authz.settings.add({
      id: INTEGRATIONS_SETTINGS,
      title: title('authz.settings.integrations'),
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
      { type: 'settings', id: INTEGRATIONS_SETTINGS },
      { section: INTEGRATIONS_SECTION },
    );
    // What the Integrations page saved joins the configuration now; an integration a plugin registers after this boot
    // joins it as it is registered, whatever order the plugins boot in.
    const config = this.app.container.resolve(integrationsConfigInternalToken);
    const registry = this.app.container.resolve(integrationsToken);
    const connections = this.app.container.resolve(connectionsInternalToken);
    if (registry instanceof DefaultIntegrationRegistry)
      registry.onRegister((integration) => {
        if (integration.config) void config.refresh();
      });
    connections.onChange((change) => config.changed(change.integration));
    await config.refresh();
  }

  public override async start(): Promise<void> {
    const service = this.app.container.resolve(connectionsInternalToken);
    this.schedule = this.app.container
      .resolve(jobExecutorServiceToken)
      .getScheduleExecutor('@nocobase/app-plugin-integrations');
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
    // Integrations registered in their providers' boot(), so every one is known by now.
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
