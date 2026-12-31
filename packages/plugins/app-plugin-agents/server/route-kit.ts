/** Public building blocks used by application-owned copies of Agents endpoints. */
/** HTTP contracts and helpers for runner runs operations. */
export * as runnerRunsRoutes from './route-support/runner-runs.js';
/** HTTP contracts and helpers for runner operations. */
export * as runnerRoutes from './route-support/runner.js';
/** HTTP contracts and helpers for runner admin operations. */
export * as runnerAdminRoutes from './route-support/runner-admin.js';
/** HTTP contracts and helpers for run operations. */
export * as runRoutes from './route-support/run.js';
/** HTTP contracts and helpers for run requests operations. */
export * as runRequestsRoutes from './route-support/run-requests.js';
/** HTTP contracts and helpers for roster operations. */
export * as rosterRoutes from './route-support/roster.js';
/** HTTP contracts and helpers for chat operations. */
export * as chatRoutes from './route-support/chat.js';
/** HTTP contracts and helpers for models operations. */
export * as modelsRoutes from './route-support/models.js';
/** HTTP contracts and helpers for chat roles operations. */
export * as chatRolesRoutes from './route-support/chat-roles.js';
/** HTTP contracts and helpers for admin operations. */
export * as adminRoutes from './route-support/admin.js';
/** HTTP contracts and helpers for the MCP Server and its settings. */
export * as mcpRoutes from './route-support/mcp.js';
/** HTTP contracts and helpers for external CLI access settings. */
export * as cliAccessRoutes from './route-support/cli-access.js';
export {
  agentsGuards,
  canUseAppCli,
  runnerAdminOptions,
  modelRoutesOptions,
  chatRoles,
  requireCliUse,
  requireDistributionSession,
  requireRunnerAdmin,
} from './route-support/guards.js';
export {
  runnerAuthentication,
  requireServedRunner,
} from './route-support/runner.js';
export { personOrRunSecurity } from './route-support/openapi.js';
export { domainRouter, errorHandler } from './kernel/http.js';
export {
  distributionOpenapi,
  requireDistributionAccess,
  type DistributionAccessOptions,
  type DistRoutesOptions,
} from './route-support/distribution.js';
export {
  installOpenapi,
  installScript,
  requestedServer,
  type AgentsInstallScriptOptions,
  type InstallRoutesOptions,
} from './route-support/install.js';
/** Services used by handlers in an ejected Agents endpoint. */
export type { Agents } from './composition.js';

/** Distribution requests and response negotiation. */
export {
  DistFileParams,
  DistTargetParams,
  DistTargetQuery,
  resolutionEnv,
  DIST_ACCEPT_NPM,
  DIST_TARGET_PATTERN,
  distAccepts,
  type DistResolution,
} from './route-support/distribution.js';
