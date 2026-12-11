import type { ConfigStore } from '@nocobase/config';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import {
  configStoreRegistryToken,
  configStoreToken,
  createConfigStoreRegistry,
} from './store-config.js';

interface StoreApplication {
  readonly container: ServiceContainer;
}

/**
 * Registers the configuration store registry so plugins can add store backends in `register()`, and shuts down any
 * instantiated store when the application stops.
 */
export class ConfigStoreProvider extends ServiceProvider<StoreApplication> {
  public readonly name: string = '@nocobase/app-server/config-store';

  public override register(): void {
    this.app.container.instance(
      configStoreRegistryToken,
      createConfigStoreRegistry(),
    );
  }

  public override async shutdown(): Promise<void> {
    const store: ConfigStore | undefined =
      this.app.container.resolveIfCreated(configStoreToken);
    await store?.shutdown?.();
  }
}
