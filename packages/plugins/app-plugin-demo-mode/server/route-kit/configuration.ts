import {
  type ManagementContext,
  managementSession,
  requireManagementSession,
} from '../management.js';
import { actionAccess } from '@nocobase/authorization/core/access';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { createMiddleware } from 'hono/factory';
import type { MiddlewareHandler } from 'hono';
export const DEMO_CONFIGURATION_SETTINGS = 'demoMode.configuration';
/** Require the settings grants and ensure Demo Mode is enabled. */
export const configurationAccess = (
  service: {
    requireEnabled(): void;
  },
  action: 'read' | 'manage',
): MiddlewareHandler<AuthorizationEnv> =>
  createMiddleware<AuthorizationEnv>(async (c, next) => {
    service.requireEnabled();
    if (action === 'manage') requireManagementSession(c);
    await c
      .get('authz')
      .require(actionAccess(DEMO_CONFIGURATION_SETTINGS, 'read'));
    if (action !== 'read')
      await c
        .get('authz')
        .require(actionAccess(DEMO_CONFIGURATION_SETTINGS, action));
    await next();
  });

/** Reusable ConfigurationView for this plugin's API routes. */
export { ConfigurationView } from '../configuration/schemas.js';

/** Reusable demoConfigurationToken for this plugin's API routes. */
export { demoConfigurationToken } from '../tokens.js';

/** Reusable ConfigurationInput for this plugin's API routes. */
export { ConfigurationInput } from '../configuration/schemas.js';

/** Reusable demoWriteGuardToken for this plugin's API routes. */
export { demoWriteGuardToken } from '../guard.js';

export async function canManageConfiguration(
  context: ManagementContext,
): Promise<boolean> {
  return (
    managementSession(context) &&
    (await context.var.authz.can(
      actionAccess(DEMO_CONFIGURATION_SETTINGS, 'manage'),
    ))
  );
}
