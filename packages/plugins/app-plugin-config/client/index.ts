// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts. Plugins extend the configuration page through `configFormRegistryToken` from
// `@nocobase/app-client/config`, never through this package.
export { default } from './plugin.js';
export type { ConfigClientOptions } from './service-provider.js';
export { CONFIG_ROUTE_ID } from './routes.js';
export { CONFIG_NAMESPACE } from './lib/format.js';
export type {
  ConfigItem,
  ConfigList,
  ConfigListMeta,
  ConfigClusterStatus,
  ConfigNode,
  ConfigUpdateResult,
} from './lib/api.js';
