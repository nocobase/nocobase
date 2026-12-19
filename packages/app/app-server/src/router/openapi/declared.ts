import type { Context } from 'hono';
import type { DescribeRouteOptions } from 'hono-openapi';
import { matchedRoutes } from 'hono/route';
import type { OpenAPIV3_1 } from 'openapi-types';

import type { CliRouteOptions } from '../cli/types.js';
import { describeSpecOf } from './document.js';

/**
 * What `describeRoute()` declares for the route answering `context`, merged over the handlers registered with it (its
 * method and path); undefined when it declares nothing. A middleware reads it before the route runs, such as
 * authentication deciding whether the route accepts a credential. The route is the first one at or after the running
 * handler that is not a middleware for every method, so a sibling path that also matches (`/agents/{agentId}` beside
 * `/agents/available`) never lends it its declaration.
 */
export function declaredRouteOf(
  context: Context,
): DescribeRouteOptions | undefined {
  const routes = matchedRoutes(context);
  let index = context.req.routeIndex;
  while (index < routes.length && routes[index]?.method === 'ALL') index += 1;
  const target = routes[index];
  if (!target) return undefined;
  let declared: DescribeRouteOptions | undefined;
  for (const route of routes) {
    if (route.method !== target.method || route.path !== target.path) continue;
    const spec = describeSpecOf(route.handler);
    if (spec) declared = { ...declared, ...spec };
  }
  return declared;
}

/** Whether the route answering `context` lists `scheme` among its own security requirements. */
export function routeAcceptsScheme(context: Context, scheme: string): boolean {
  const security: readonly OpenAPIV3_1.SecurityRequirementObject[] =
    declaredRouteOf(context)?.security ?? [];
  return security.some((requirement) => scheme in requirement);
}

/** Read all action requirements from the same matched route, including routes without a primary action. */
export function declaredRouteActionsOf(
  context: Context,
): Pick<CliRouteOptions, 'action' | 'requiresAll' | 'requiresAny'> {
  const declared: Readonly<Record<string, unknown>> | undefined =
    declaredRouteOf(context);
  const cli = declared?.['x-cli'];
  if (!cli || typeof cli !== 'object') return {};
  const { action, requiresAll, requiresAny } = cli as CliRouteOptions;
  return {
    ...(typeof action === 'string' ? { action } : {}),
    ...(requiresAll !== undefined ? { requiresAll } : {}),
    ...(requiresAny !== undefined ? { requiresAny } : {}),
  };
}

/** The primary business action of the answering route, if declared. */
export function declaredRouteActionOf(context: Context): string | undefined {
  return declaredRouteActionsOf(context).action;
}
