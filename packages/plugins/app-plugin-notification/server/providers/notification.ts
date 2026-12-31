import {
  jobExecutorServiceToken,
  type AppJobsConfig,
} from '@nocobase/app-server/jobs';
import { resolveConfigStoreType } from '@nocobase/app-server/config';
import { i18nToken } from '@nocobase/app-server/i18n';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  NotificationServiceFacade,
  notificationServiceToken as coreService,
  notificationLocaleResolverToken,
  DatabaseNotificationDeliveryStore,
  DatabaseNotificationPreferenceStore,
  DatabaseNotificationTemplateStore,
} from '@nocobase/notification';
import { LegacyNotificationServiceFacade } from '../compat/legacy-service.js';
import { notificationUserLocalesToken } from '../tokens.js';
import {
  NotificationRegistry,
  createNotificationRegistry,
} from '../registry.js';
import { notificationRuntimeToken } from '../runtime.js';
import {
  NotificationTemplateRegistry,
  notificationTemplateRegistryToken,
} from '../templates.js';
import {
  notificationExtensionRegistryToken,
  notificationServiceToken,
} from '../tokens.js';
import type {
  NotificationConfig,
  NotificationConfigInput,
} from '@nocobase/notification';

export interface NotificationProviderApplicationConfig {
  readonly app: {
    readonly publicOrigin?: string;
    readonly publicBasePath: string;
  };
  readonly notification?: NotificationConfigInput;
}

export type NotificationProviderApplication =
  AppPluginApplication<NotificationProviderApplicationConfig>;

export class NotificationProvider<
  TApplication extends NotificationProviderApplication =
    NotificationProviderApplication,
> extends ServiceProvider<TApplication> {
  public readonly name: string = '@nocobase/app-plugin-notification';
  public override register(): void {
    if (!this.app.container.has(databaseManagerToken))
      throw new Error(
        'Notification core requires the database manager dependency.',
      );
    if (!this.app.container.has(jobExecutorServiceToken))
      throw new Error(
        'Notification core requires the jobs service dependency.',
      );
    if (!this.app.container.has(loggingToken))
      throw new Error('Notification core requires the logging dependency.');
    // With a store, the startup snapshot is complete only after database boot.
    let snapshot: NotificationConfig | undefined;
    const configuration = () =>
      (snapshot ??= this.app.config.get<NotificationConfig>('notification') ?? {
        channels: {},
      });
    if (resolveConfigStoreType(this.app.config) === 'none')
      this.jobsConfiguration(configuration());
    const registry = createNotificationRegistry();
    const externalService = this.app.container.has(coreService);
    this.app.container.singleton(notificationExtensionRegistryToken, (c) => {
      // Extensions register before the configuration store is attached.
      if (!externalService) return registry;
      const channels = c.resolve(coreService).channels;
      return channels instanceof NotificationRegistry
        ? channels
        : new NotificationRegistry(channels);
    });
    let facade: NotificationServiceFacade | undefined;
    const service = () => (facade ??= createFacade());
    const createFacade = () => {
      const container = this.app.container;
      const database = container.resolve(databaseManagerToken);
      const logger = container
        .resolve(loggingToken)
        .getLogger('notification')
        .child({ module: 'notification' });
      let warned = false;
      const runtime = new NotificationServiceFacade({
        logger,
        localeResolver: () => {
          if (container.has(notificationLocaleResolverToken)) {
            if (!warned && container.has(notificationUserLocalesToken)) {
              warned = true;
              logger.warn(
                { event: 'notification.locale_resolver.duplicate' },
                'Both locale resolvers are registered. Using notificationLocaleResolverToken.',
              );
            }
            return container.resolve(notificationLocaleResolverToken);
          }
          return container.has(notificationUserLocalesToken)
            ? container.resolve(notificationUserLocalesToken)
            : undefined;
        },
        // A kind lists the configured channels of its channel types, so the settings page shows where it goes.
        channelsOfTypes: (types) =>
          Object.entries(
            (
              this.app.config.get<NotificationConfig>('notification') ??
              configuration()
            ).channels,
          ).flatMap(([name, channel]) => {
            // A disabled channel may leave out its type; it reaches nobody, so no kind lists it.
            if (
              channel.enabled === false &&
              Reflect.get(channel, 'type') === undefined &&
              Reflect.get(channel, 'provider') === undefined
            )
              return [];
            const described = registry.describe(channel);
            return described && types.includes(described.messageType)
              ? [
                  {
                    name,
                    type: described.type,
                    ...(described.label === undefined
                      ? {}
                      : { typeLabel: described.label }),
                    configured: true,
                    enabled: channel.enabled !== false,
                  },
                ]
              : [];
          }),
        executor: container
          .resolve(jobExecutorServiceToken)
          .getJobExecutor(this.name, this.jobsConfiguration(configuration())),
        config: configuration(),
        // Channels, retries and rate limits apply live: the manager reads them again on each use.
        currentConfig: () =>
          this.app.config.get<NotificationConfig>('notification'),
        publicOrigin: this.app.config.get<string>('app.publicOrigin'),
        publicBasePath: this.app.config.get<string>('app.publicBasePath'),
        registry,

        ...(container.has(i18nToken)
          ? {
              defaultLocale: () =>
                container.resolve(i18nToken).getDefaultLocale(),
            }
          : {}),
        container: this.app.container,
      });
      runtime.useDeliveryStore(
        () => new DatabaseNotificationDeliveryStore(database),
      );
      runtime.usePreferenceStore(
        () => new DatabaseNotificationPreferenceStore(database),
      );
      runtime.useTemplateStore(
        () => new DatabaseNotificationTemplateStore(database),
      );
      return runtime;
    };
    if (!externalService)
      this.app.container.singleton(coreService, () => service());
    this.app.container.singleton(
      notificationTemplateRegistryToken,
      (c) =>
        new NotificationTemplateRegistry({}, c.resolve(coreService).templates),
    );
    this.app.container.singleton(
      notificationRuntimeToken,
      () => service().manager,
    );
    this.app.container.singleton(
      notificationServiceToken,
      (c) =>
        new LegacyNotificationServiceFacade(
          () => c.resolve(coreService),
          () => service().manager,
        ),
    );
  }

  private schedule?: import('@nocobase/jobs').ScheduleExecutor;
  public override async start(): Promise<void> {
    // Install mode starts providers before notification tables are migrated,
    // so this sets the executor up without touching them.
    await this.app.container.resolve(notificationRuntimeToken).activate();
    const schedule = this.app.container
      .resolve(jobExecutorServiceToken)
      .getScheduleExecutor(
        this.name,
        this.jobsConfiguration(
          this.app.config.get<NotificationConfig>('notification') ?? {
            channels: {},
          },
        ),
      );
    this.schedule = schedule;
    await schedule.addJob({
      name: 'PruneNotificationLogs',
      options: { every: 3600000 },
      payload: {},
      execute: async ({ signal }) => {
        const { retentionDays = 90, pruneBatchSize } =
          this.app.config.get<NotificationConfig>('notification')?.logs ?? {};
        const batchSize =
          pruneBatchSize !== undefined &&
          Number.isInteger(pruneBatchSize) &&
          pruneBatchSize >= 1 &&
          pruneBatchSize <= 500
            ? pruneBatchSize
            : 100;
        if (!Number.isInteger(retentionDays) || retentionDays <= 0) return;
        const before = new Date(
          Date.now() - retentionDays * 86400000,
        ).toISOString();
        const { logs } = this.app.container.resolve(coreService);
        while (!signal.aborted) {
          const { deletedDispatches } = await logs.prune({
            before,
            batchSize,
          });
          if (deletedDispatches < batchSize) break;
        }
      },
    });
    await schedule.setup();
  }

  public override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
    await this.app.container
      .resolveIfCreated(notificationRuntimeToken)
      ?.close();
  }

  /**
   * The `jobs` configuration `notification.jobs` names. The jobs service would
   * fall back to `jobs.default` for a name it does not know, which would put
   * Deliveries on another backend without a word, so an unknown name refuses
   * to start instead.
   */
  private jobsConfiguration(config: NotificationConfig): string | undefined {
    const name = config.jobs;
    if (name === undefined) return undefined;
    const jobs = this.app.config.get<AppJobsConfig>('jobs');
    // `jobs.default` holds a key, not a configuration, so it is rejected too.
    const selected =
      name !== 'default' && jobs?.backends && Object.hasOwn(jobs.backends, name)
        ? jobs.backends[name]
        : undefined;
    if (!selected || typeof selected !== 'object') {
      throw new Error(
        `notification.jobs names "${name}", which is not a jobs configuration.`,
      );
    }
    return name;
  }
}
