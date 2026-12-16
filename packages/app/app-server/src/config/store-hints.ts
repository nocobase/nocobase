import type { AppConfigAccessor } from './app-config-types.js';
import {
  resolveConfigStoreType,
  type ConfigStoreRegistry,
} from './store-config.js';

export interface ConfigStoreHints {
  readonly unavailable: string;
  readonly disabled: string;
}

export function configStoreHints(
  config?: AppConfigAccessor,
  registry?: ConfigStoreRegistry,
): ConfigStoreHints {
  const type = config && resolveConfigStoreType(config);
  const registered = registry?.list() ?? [];
  return {
    unavailable:
      type && registry?.optionsOf(type)?.requiresDatabase
        ? 'Check the default database and apply pending migrations with db apply.'
        : type && registry?.has(type)
          ? `Check the "${type}" configuration store connection.`
          : 'Check the configured configuration store connection.',
    disabled: `Set config.store.type to a registered store${registered.length ? ` (available: ${registered.join(', ')})` : ''}.`,
  };
}
