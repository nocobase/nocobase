import type { ConfigStore } from '@nocobase/config';
import { envInteger, envString } from '@nocobase/config/providers/env';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { AppConfigAccessor } from './app-config-types.js';
import { defineAppConfig, type AppConfigFactory } from './define-app-config.js';
import type { AppPaths } from './paths.js';
import type { ConfigNodeStatusReader } from './sync.js';

export interface AppConfigStoreSettings {
  readonly store?: {
    /**
     * `'database'` (default), another store type registered in `configStoreRegistryToken`, or `'none'`. Without the
     * configuration plugin or a default database connection the default is `'none'`.
     */
    readonly type?: string;
    /** Optional backend-specific settings read by the registered store adapter. */
    readonly [option: string]: unknown;
  };
  readonly locked?: readonly string[];
  /** How instances learn about another instance's store write. */
  readonly notifier?: {
    /** A registered notifier adapter; `inProcess` reaches only this process. */
    readonly adapter?: string;
  };
  readonly sync?: {
    /** How often each instance checks the store revision, in milliseconds; `0` turns the fallback check off. */
    readonly pollIntervalMs?: number;
  };
  readonly node?: {
    /** This instance's id in the node status table; generated when left out. A Host passes its own. */
    readonly id?: string;
  };
}

export interface ConfigStoreFactoryContext {
  readonly config: AppConfigAccessor;
  readonly paths: AppPaths;
  readonly managedConfig: boolean;
  /** The complete `config` section; backend-specific options live under `config.store`. */
  readonly settings: AppConfigStoreSettings;
}

export type ConfigStoreFactory = (
  context: ConfigStoreFactoryContext,
) => ConfigStore;

export interface ConfigStoreRegistrationOptions {
  /**
   * True when this store reads from the application's default database connection. Tells CLI inspection to apply
   * `--no-connect`, driver preparation, and database existence checks before reading.
   */
  readonly requiresDatabase?: boolean;
  /**
   * Optional node-status reader paired with this store, bound to `configNodeStatusReaderToken` only when this store is
   * active so multiple store plugins can be installed together without colliding.
   */
  readonly createNodeStatusReader?: (
    context: ConfigStoreFactoryContext,
  ) => ConfigNodeStatusReader;
}

/** Store backends plugins register in `register()`, selected by `config.store.type`. */
export interface ConfigStoreRegistry {
  register(
    type: string,
    factory: ConfigStoreFactory,
    options?: ConfigStoreRegistrationOptions,
  ): void;
  has(type: string): boolean;
  list(): readonly string[];
  optionsOf(type: string): ConfigStoreRegistrationOptions | undefined;
  create(type: string, context: ConfigStoreFactoryContext): ConfigStore;
  createNodeStatusReader(
    type: string,
    context: ConfigStoreFactoryContext,
  ): ConfigNodeStatusReader | undefined;
}

const STORE_TYPE_PATTERN = /^[\w.:-]{1,64}$/u;

export const configStoreRegistryToken: ServiceToken<ConfigStoreRegistry> =
  createServiceToken<ConfigStoreRegistry>(
    '@nocobase/app-server/config-store-registry',
  );

export const configStoreToken: ServiceToken<ConfigStore> =
  createServiceToken<ConfigStore>('@nocobase/app-server/config-store');

export function createConfigStoreRegistry(): ConfigStoreRegistry {
  const stores = new Map<
    string,
    {
      readonly factory: ConfigStoreFactory;
      readonly options: ConfigStoreRegistrationOptions;
    }
  >();
  return {
    register(type, factory, options = {}) {
      if (typeof type !== 'string' || !STORE_TYPE_PATTERN.test(type)) {
        throw new TypeError(
          'A configuration store type must be 1 to 64 letters, digits, dots, colons, dashes or underscores.',
        );
      }
      if (type === 'none') {
        throw new Error('Configuration store type "none" is reserved.');
      }
      if (stores.has(type)) {
        throw new Error(`Configuration store "${type}" is already registered.`);
      }
      stores.set(type, { factory, options });
    },
    has: (type) => stores.has(type),
    list: () => [...stores.keys()].sort(),
    optionsOf: (type) => stores.get(type)?.options,
    create(type, context) {
      const entry = stores.get(type);
      if (!entry) {
        throw new Error(
          `config.store.type "${type}" is not registered. Register its Server plugin, or use none.`,
        );
      }
      return entry.factory(context);
    },
    createNodeStatusReader(type, context) {
      return stores.get(type)?.options.createNodeStatusReader?.(context);
    },
  };
}

export const defineConfigStoreSettings: AppConfigFactory<AppConfigStoreSettings> =
  defineAppConfig<AppConfigStoreSettings>({
    bootstrap: true,
    defaults: {
      store: { type: 'database' },
      locked: [],
      notifier: { adapter: 'inProcess' },
      sync: { pollIntervalMs: 30_000 },
    },
    env: {
      APP_CONFIG_STORE: envString('store.type', {
        description:
          'Changing the configuration store after installation stops saved application settings in the previous store from taking effect, while retaining their data.',
      }),
      APP_CONFIG_SYNC_POLL_MS: envInteger('sync.pollIntervalMs', {
        description:
          'How often each instance checks the configuration store for changes, in milliseconds. 0 turns the check off.',
      }),
      APP_CONFIG_NODE_ID: envString('node.id', {
        required: false,
        description:
          "This instance's id in the configuration node status. Generated when unset.",
      }),
    },
    validate(value, context) {
      const store = value?.store;
      if (
        store?.type !== undefined &&
        (typeof store.type !== 'string' || !STORE_TYPE_PATTERN.test(store.type))
      ) {
        context.error('store.type', 'Use "none" or a registered store name.');
      }
      const interval = value?.sync?.pollIntervalMs;
      if (
        interval !== undefined &&
        (!Number.isSafeInteger(interval) || interval < 0)
      ) {
        context.error(
          'sync.pollIntervalMs',
          'Use a whole number of milliseconds, or 0 to turn polling off.',
        );
      }
      const node = value?.node?.id;
      if (
        node !== undefined &&
        (typeof node !== 'string' || !/^[\w.:-]{1,100}$/u.test(node))
      ) {
        context.error(
          'node.id',
          'Use up to 100 letters, digits, dots, colons, dashes or underscores.',
        );
      }
      const adapter = value?.notifier?.adapter;
      if (
        adapter !== undefined &&
        (typeof adapter !== 'string' || adapter.trim() === '')
      ) {
        context.error('notifier.adapter', 'Use a registered adapter name.');
      }
      if (
        value?.locked !== undefined &&
        (!Array.isArray(value.locked) ||
          value.locked.some((entry) => typeof entry !== 'string'))
      ) {
        context.error('locked', 'Use a list of dotted paths or path patterns.');
      }
    },
  });

/** The plugin that registers the `database` store. */
export const CONFIG_STORE_PLUGIN = '@nocobase/app-plugin-config';

export function resolveConfigStoreType(config: AppConfigAccessor): string {
  return config.get<AppConfigStoreSettings>('config')?.store?.type ?? 'none';
}
