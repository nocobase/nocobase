import { createFileConfigStore } from '@nocobase/config/file-store';
import { ConfigStoreError, type ConfigStore } from '@nocobase/config';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import path from 'node:path';

import { defineAppConfig, type AppConfigFactory } from './define-app-config.js';
import { envInteger, envString } from '@nocobase/config/providers/env';
import type { AppConfigAccessor } from './app-config-types.js';
import type { AppPaths } from './paths.js';

export interface AppConfigStoreSettings {
  readonly store?: {
    readonly type?: 'database' | 'file' | 'none';
    readonly path?: string;
    readonly shared?: boolean;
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

export const configStoreToken: ServiceToken<ConfigStore> =
  createServiceToken<ConfigStore>('@nocobase/app-server/config-store');

export const defineConfigStoreSettings: AppConfigFactory<AppConfigStoreSettings> =
  defineAppConfig<AppConfigStoreSettings>({
    bootstrap: true,
    defaults: {
      store: { type: 'none', shared: false },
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
        !['database', 'file', 'none'].includes(store.type)
      ) {
        context.error('store.type', 'Use database, file or none.');
      }
      if (
        store?.path !== undefined &&
        (typeof store.path !== 'string' || !/\.ya?ml$/iu.test(store.path))
      ) {
        context.error('store.path', 'Use a YAML file path.');
      }
      if (store?.shared !== undefined && typeof store.shared !== 'boolean') {
        context.error('store.shared', 'Use a boolean.');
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

export function resolveConfigStoreType(
  config: AppConfigAccessor,
  managedConfig: boolean,
): NonNullable<NonNullable<AppConfigStoreSettings['store']>['type']> {
  const type =
    config.get<AppConfigStoreSettings>('config')?.store?.type ?? 'none';
  if (type === 'file' && managedConfig) {
    throw new ConfigStoreError(
      'CONFIG_STORE_FILE_UNDER_HOST',
      'CONFIG_STORE_FILE_UNDER_HOST: use the database configuration store when the Host manages configuration.',
    );
  }
  return type;
}

export function appFileConfigStore(
  config: AppConfigAccessor,
  paths: AppPaths,
): ConfigStore {
  const settings = config.get<AppConfigStoreSettings>('config')?.store;
  const filePath =
    settings?.path === undefined
      ? paths.storage('config-store.yml')
      : path.resolve(paths.deploymentRootDir, settings.path);
  config.assertSeparateStoreFile?.(filePath);
  return createFileConfigStore(filePath, {
    shared: settings?.shared,
    // The YAML store cannot seal, so it refuses whatever the database store would seal.
    isSecret: (key, value) =>
      config.requiresSealing
        ? config.requiresSealing(key, value)
        : (config.isSensitive?.(key, value) ?? true),
  });
}
