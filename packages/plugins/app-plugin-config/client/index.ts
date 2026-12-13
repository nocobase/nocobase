// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts.
export { default } from './plugin.js';
export { CONFIG_ROUTE_ID } from './routes.js';
export { CONFIG_NAMESPACE } from './lib/format.js';
export {
  CONFIG_CATALOG,
  CONFIG_GROUPS,
  groupOf,
  optionsOf,
  type ConfigGroup,
} from './lib/catalog.js';
export type {
  ConfigItem,
  ConfigList,
  ConfigListMeta,
  ConfigClusterStatus,
  ConfigNode,
  ConfigUpdateResult,
} from './lib/api.js';
