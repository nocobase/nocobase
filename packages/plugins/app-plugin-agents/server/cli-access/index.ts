/**
 * External CLI access: settings (`config.ts`), module/command catalog (`catalog.ts`), runtime service (`service.ts`),
 * and direct-request guard middleware (`middleware.ts`). The routes are `server/routes/cli/` and `server/routes/distribution/`.
 */
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { CliAccessService } from './service.js';

export type { CliAccessConfig, CliAccessSettings } from './config.js';
export {
  CLI_ACCESS_CONFIG_PATHS,
  cliAccessConfigProblems,
  cliAccessSettingsOf,
} from './config.js';
export type {
  CliCatalog,
  CliCatalogCommand,
  CliCatalogModule,
  CliCatalogRouteMatcher,
} from './catalog.js';
export {
  buildCliCatalog,
  cliModuleOf,
  filterCliCommandsBySettings,
  isCliCommandOpen,
  isCliEligible,
  isCliModuleOpen,
  matchCliCatalogCommand,
} from './catalog.js';
export type {
  CliAccessService,
  CliAccessServiceOptions,
  CliArtifactInfo,
  ResolvedCliBrand,
} from './service.js';
export { createCliAccessService } from './service.js';
export type { CliAccessMiddlewareOptions } from './middleware.js';
export { createCliAccessMiddleware } from './middleware.js';

/** Runtime CLI access service, bound by `AgentsProvider`. */
export const cliAccessServiceToken: ServiceToken<CliAccessService> =
  createServiceToken<CliAccessService>(
    '@nocobase/app-plugin-agents/cli-access',
  );
