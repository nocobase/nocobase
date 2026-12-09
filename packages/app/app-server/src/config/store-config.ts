import { createFileConfigStore } from '@nocobase/config/file-store';
import { ConfigStoreError, type ConfigStore } from '@nocobase/config';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import path from 'node:path';

import { defineAppConfig, type AppConfigFactory } from './define-app-config.js';
import { envString } from '@nocobase/config/providers/env';
import type { AppConfigAccessor } from './app-config-types.js';
import type { AppPaths } from './paths.js';

export interface AppConfigStoreSettings {
  readonly store?: {
    readonly type?: 'database' | 'file' | 'none';
    readonly path?: string;
    readonly shared?: boolean;
  };
  readonly locked?: readonly string[];
}

export const configStoreToken: ServiceToken<ConfigStore> =
  createServiceToken<ConfigStore>('@nocobase/app-server/config-store');

export const defineConfigStoreSettings: AppConfigFactory<AppConfigStoreSettings> =
  defineAppConfig<AppConfigStoreSettings>({
    bootstrap: true,
    defaults: { store: { type: 'database', shared: false }, locked: [] },
    env: {
      APP_CONFIG_STORE: envString('store.type', {
        description:
          'Changing the configuration store after installation stops saved application settings in the previous store from taking effect, while retaining their data.',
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
    config.get<AppConfigStoreSettings>('config')?.store?.type ?? 'database';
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
    isSecret: (key, value) => config.isSensitive?.(key, value) ?? true,
  });
}
