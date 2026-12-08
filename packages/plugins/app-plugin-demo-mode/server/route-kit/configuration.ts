import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { createMiddleware } from 'hono/factory';
import type { MiddlewareHandler } from 'hono';
export const DEMO_CONFIGURATION_SETTINGS = 'demoMode.configuration';
/** Require the settings grants and ensure Demo Mode is enabled. */
export const configurationAccess = (
  service: {
    requireEnabled(): void;
  },
  action: 'read' | 'configure',
): MiddlewareHandler<AuthorizationEnv> =>
  createMiddleware<AuthorizationEnv>(async (c, next) => {
    service.requireEnabled();
    await c.get('authz').require({
      resource: { type: 'settings', id: DEMO_CONFIGURATION_SETTINGS },
      action: 'read',
    });
    if (action !== 'read')
      await c.get('authz').require({
        resource: { type: 'settings', id: DEMO_CONFIGURATION_SETTINGS },
        action,
      });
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
