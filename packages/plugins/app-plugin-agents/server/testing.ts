/**
 * For an application's tests of what it builds on this plugin: the services assembled against a database the test
 * opens, this plugin's migrations, the run and runner routes to mount on a test server with the test's own
 * authentication, the run token as a credential of the application's authentication and the plugin's part of the
 * command manifest. Not for production code: the plugin's providers and routes assemble and mount these there.
 */
import path from 'node:path';

export { createAgents, type AgentsDeps } from './composition.js';
export { runCredentialResolver } from './cli/run-credential.js';
export {
  bindCliSurface,
  type CliSurface,
  type CliSurfaceOptions,
} from './cli/surface.js';
/** The production API contributions, in mounting order. */
export { default as routes } from './routes/index.js';

/** This plugin's migrations, for `createMigrator({ directory, packageName: AGENTS_PACKAGE })`. */
export const AGENTS_MIGRATIONS: string = path.resolve(
  import.meta.dirname,
  '../database/migrations',
);

/** The package name the migrations are recorded under. */
export const AGENTS_PACKAGE = '@nocobase/app-plugin-agents';
