import { defineServerPlugins } from '@nocobase/app-server/plugins';
import type { AppRuntimeDefinition } from '@nocobase/app-server/runtime';

import appRuntime from '../../server/runtime.js';

/**
 * This application's server runtime without its plugins, for a test that starts the application's own composition on
 * its own. The plugin API routes the application overrides (`server/overrides/`) go with the plugins: an override
 * replaces a plugin's endpoint, so without the plugin it has nothing to replace and its router, built from the plugin's
 * services, cannot even be created. `changes` replaces anything else, such as `routes` or `serviceProviders`.
 */
export function runtimeWithoutPlugins(
  changes: Partial<AppRuntimeDefinition> = {},
): AppRuntimeDefinition {
  return {
    ...appRuntime,
    plugins: defineServerPlugins([]),
    apiRouteOverrides: [],
    ...changes,
  };
}
