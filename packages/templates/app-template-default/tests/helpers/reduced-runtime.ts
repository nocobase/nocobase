import { defineServerPlugins } from '@nocobase/app-server/plugins';
import type { AppRuntimeDefinition } from '@nocobase/app-server/runtime';

import appRuntime from '../../server/runtime.js';

/**
 * This application's server runtime without its plugins, for a test that starts the application's own composition on
 * its own. The API route overrides (`server/overrides/`) go with the plugins, whose routes they replace and whose
 * services they are built from. `changes` replaces anything else, such as `routes` or `serviceProviders`.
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
