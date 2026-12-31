import { existsSync } from 'node:fs';
import path from 'node:path';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Foundation'];

/** The directory holding the application's `package.json`. */
export function applicationRoot(app: AppPluginApplication): string {
  // The package.json beside the server directory is the application's: a hosted archive keeps it under dist/ while
  // rootDir points to the extraction root, which may hold a package.json of its own. A custom server directory
  // without one falls back to rootDir.
  return (
    [app.paths.server('..'), app.paths.rootDir].find((directory) =>
      existsSync(path.join(directory, 'package.json')),
    ) ?? app.paths.rootDir
  );
}

/** Reusable PLUGINS_ACCESS for this plugin's API routes. */
export { PLUGINS_ACCESS } from '../shared/access.js';

/** Reusable FoundationPluginCatalog for this plugin's API routes. */
export { FoundationPluginCatalog } from './plugins.js';

/** Reusable PluginSchema for this plugin's API routes. */
export { PluginSchema } from './routes/schemas.js';

/** Reusable PluginsMetaSchema for this plugin's API routes. */
export { PluginsMetaSchema } from './routes/schemas.js';

/** Reusable PluginsQuery for this plugin's API routes. */
export { PluginsQuery } from './routes/schemas.js';
