import type { ConfigStore } from '@nocobase/config';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import type { AppConfigAccessor } from './app-config-types.js';
import type { AppPaths } from './paths.js';
import {
  configStoreRegistryToken,
  configStoreToken,
  createConfigStoreRegistry,
  resolveConfigStoreType,
  type AppConfigStoreSettings,
  type ConfigStoreFactoryContext,
  type ConfigStoreRegistry,
} from './store-config.js';
import {
  configNodeStatusReaderToken,
  type ConfigNodeStatusReader,
} from './sync.js';

interface StoreApplication {
  readonly container: ServiceContainer;
  readonly config: AppConfigAccessor;
  readonly paths: AppPaths;
}

export interface ResolvedConfigStore {
  readonly type: string;
  readonly store: ConfigStore | undefined;
  readonly reader: ConfigNodeStatusReader | undefined;
  readonly availableStores: readonly string[];
}

/**
 * Registers the configuration store registry so plugins can add store backends in `register()`, caches the selected
 * store and optional node-status reader on first resolution, and shuts down any instantiated store once when the
 * application stops.
 */
export class ConfigStoreProvider extends ServiceProvider<StoreApplication> {
  public readonly name: string = '@nocobase/app-server/config-store';

  private resolved: ResolvedConfigStore | undefined;
  private createdStore: ConfigStore | undefined;
  private shutDown = false;

  public override register(): void {
    this.app.container.instance(
      configStoreRegistryToken,
      createConfigStoreRegistry(),
    );
  }

  /**
   * Resolves and caches the store and paired node-status reader selected by `config.store.type`, binding
   * `configStoreToken` and `configNodeStatusReaderToken` at most once per application.
   */
  public resolveSelected(options?: {
    readonly managedConfig?: boolean;
  }): ResolvedConfigStore {
    if (this.resolved) return this.resolved;
    const { container, config, paths } = this.app;
    const type = resolveConfigStoreType(config);
    const registry: ConfigStoreRegistry | undefined = container.has(
      configStoreRegistryToken,
    )
      ? container.resolve(configStoreRegistryToken)
      : undefined;
    const availableStores = registry?.list() ?? [];
    let store: ConfigStore | undefined;
    let reader: ConfigNodeStatusReader | undefined;
    if (type !== 'none' && registry?.has(type)) {
      const context: ConfigStoreFactoryContext = {
        config,
        paths,
        managedConfig: options?.managedConfig ?? false,
        settings: config.get<AppConfigStoreSettings>('config') ?? {},
      };
      // Reuse a store already created before a transient reader failure so retries neither leak a second store nor
      // re-register configStoreToken; bind both tokens only once initialization succeeds.
      store = this.createdStore ?? registry.create(type, context);
      this.createdStore = store;
      reader = registry.createNodeStatusReader(type, context);
      container.instance(configStoreToken, store);
      if (reader) {
        container.instance(configNodeStatusReaderToken, reader);
      }
    }
    const result: ResolvedConfigStore = {
      type,
      store,
      reader,
      availableStores,
    };
    if (registry) {
      this.resolved = result;
    }
    return result;
  }

  public override async shutdown(): Promise<void> {
    if (this.shutDown) return;
    this.shutDown = true;
    const store =
      this.createdStore ??
      this.app.container.resolveIfCreated(configStoreToken);
    await store?.shutdown?.();
  }
}
