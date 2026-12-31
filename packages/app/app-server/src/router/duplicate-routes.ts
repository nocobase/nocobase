import type { Hono } from 'hono';
import { inspectRoutes } from 'hono/dev';

/** One API contribution's router, labelled with whatever registered it. */
export interface OwnedApiRouter {
  readonly owner: string;
  readonly router: Hono;
  /**
   * Where the router's paths start below the API prefix, such as `/authorization` for a router a dispatcher forwards
   * requests under `/api/authorization` to. Defaults to none: the router is mounted on the API router itself.
   */
  readonly mount?: string;
  /** Which of the router's endpoints, by path below the API prefix, take part in the check. Defaults to all of them. */
  readonly includes?: (path: string) => boolean;
}

export interface RegisteredEndpoint {
  readonly owner: string;
  readonly method: string;
  readonly path: string;
}

/**
 * Reduces a Hono path to its pattern: a parameter's name does not change what it matches, so `/a/:x` and `/a/:y` are
 * the same route, while a regular expression or an optional marker after the name does and is kept.
 */
export function normalizeRoutePattern(path: string): string {
  return path
    .split('/')
    .map((segment) =>
      segment.startsWith(':') ? segment.replace(/^:[^{?]*/, ':') : segment,
    )
    .join('/');
}

/** `GET /api/users/:userId from @nocobase/app-plugin-users`, naming an endpoint in a start failure. */
export function describeApiEndpoint(
  endpoint: RegisteredEndpoint,
  prefix: string,
): string {
  return `${endpoint.method} ${prefix}${endpoint.path} from ${endpoint.owner}`;
}

/**
 * Fails when two API routes answer the same method and path. Hono matches in registration order and lets the first
 * match win, so the second registration would never run and nothing would say so.
 *
 * Hono records one entry per handler, so `router.post('/x', limit, validate, handle)` is three entries for a single
 * route, and `router.use()` is an `ALL` entry. Only entries whose handler is not a middleware — Hono's own test, a
 * handler that does not take `next` — count as endpoints, which leaves exactly one per route. Two endpoints conflict
 * when their patterns match and their methods are equal or either is `ALL`, whether they come from two contributions
 * or from the same router.
 */
export function assertNoDuplicateApiRoutes(
  routers: readonly OwnedApiRouter[],
  prefix: string = '/api',
): void {
  const endpoints = new Map<string, RegisteredEndpoint[]>();
  for (const { owner, router, mount = '', includes } of routers) {
    for (const route of inspectRoutes(router)) {
      if (route.isMiddleware) continue;
      const endpoint: RegisteredEndpoint = {
        owner,
        method: route.method,
        path: `${mount}${route.path === '/' && mount ? '' : route.path}`,
      };
      if (includes && !includes(endpoint.path)) continue;
      const pattern = normalizeRoutePattern(endpoint.path);
      const registered = endpoints.get(pattern) ?? [];
      const existing = registered.find(
        (candidate) =>
          candidate.method === endpoint.method ||
          candidate.method === 'ALL' ||
          endpoint.method === 'ALL',
      );
      if (existing) {
        throw new Error(
          `Duplicate API route: ${describeApiEndpoint(existing, prefix)} and ${describeApiEndpoint(endpoint, prefix)} answer the same requests. Only the first would ever run; remove or rename one of them. To change a plugin's route, take it over with \`nocobase plugin eject <package> <operationId>\` and edit the copy rather than registering the route again.`,
        );
      }
      registered.push(endpoint);
      endpoints.set(pattern, registered);
    }
  }
}
