import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import type { AppConfigStoreSettings } from './store-config.js';
import {
  configNotifierRegistryToken,
  configNotifierToken,
  createConfigNotifierRegistry,
} from './sync.js';

interface NotifierApplication {
  readonly container: ServiceContainer;
  readonly config: { get<T>(key: string): T | undefined };
}

/**
 * Registers the configuration notifier registry with its `inProcess` adapter, and the notifier the `config.notifier`
 * selection creates on first use. Plugins register further adapters in `register()`.
 */
export class ConfigNotifierProvider extends ServiceProvider<NotifierApplication> {
  public readonly name: string = '@nocobase/app-server/config-notifier';

  public override register(): void {
    const { container, config } = this.app;
    container.instance(
      configNotifierRegistryToken,
      createConfigNotifierRegistry(),
    );
    container.singleton(configNotifierToken, (resolver) => {
      const settings = config.get<AppConfigStoreSettings>('config') ?? {};
      const realtime = config.get<{ namespace?: string }>('realtime');
      const app = config.get<{ name?: string }>('app');
      return resolver
        .resolve(configNotifierRegistryToken)
        .create(settings.notifier?.adapter ?? 'inProcess', {
          namespace: `${realtime?.namespace ?? app?.name ?? 'default'}:config`,
          config: settings as Readonly<Record<string, unknown>>,
        });
    });
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolveIfCreated(configNotifierToken)?.shutdown();
  }
}
