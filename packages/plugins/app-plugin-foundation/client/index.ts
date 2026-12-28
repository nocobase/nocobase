// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts.
export { default, type FoundationClientPluginOptions } from './plugin.js';
export {
  EDITION_PATH,
  PLUGINS_PATH,
  createFoundationRoutes,
  editionRoute,
  pluginsRoute,
} from './routes.js';
export {
  FORUM_URL,
  portalUrl,
  readPartnerCode,
  websiteUrl,
} from './edition-links.js';
export {
  usePlugins,
  type FoundationPlugins,
  type UsePluginsOptions,
} from './api.js';
export { PLUGINS_ACCESS } from '../shared/access.js';
export type * from '../shared/plugins.js';
