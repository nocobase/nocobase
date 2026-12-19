import { Hono } from 'hono';
import { inspectRoutes } from 'hono/dev';
import { TrieRouter } from 'hono/router/trie-router';
import type { RouterRoute } from 'hono/types';
import { findTargetHandler, isMiddleware } from 'hono/utils/handler';

import {
  describeApiEndpoint,
  normalizeRoutePattern,
  type OwnedApiRouter,
} from './duplicate-routes.js';

/** One endpoint an API route override took over. */
export interface OverriddenApiRoute {
  /** The endpoint's HTTP method, such as `GET`. */
  readonly method: string;
  /** The override's path below the API prefix, such as `/users/:userId`. */
  readonly path: string;
  /** What registered the override, such as the application's package name. */
  readonly owner: string;
  /** What provides the route the override took over: a plugin's package name, or `@nocobase/app-server`. */
  readonly provider: string;
}

export interface MountedApiRouter extends OwnedApiRouter {
  /** True for the application's own routes, which are changed where they are defined rather than overridden. */
  readonly own?: boolean;
}

export interface ApiRouteOverridesInput {
  /** Every router the application mounts below the API prefix, in mounting order. */
  readonly routers: readonly MountedApiRouter[];
  /** Routers a plugin's runtime dispatcher forwards to: they are never mounted, so they cannot be overridden. */
  readonly forwarded?: readonly OwnedApiRouter[];
  readonly overrides: readonly OwnedApiRouter[];
  readonly prefix?: string;
}

export interface ApiRouteOverridePlan {
  /** Every endpoint taken over, in the order the overrides register them. */
  readonly overridden: readonly OverriddenApiRoute[];
  /** Mounts every router into `api`, with each override where it belongs. */
  readonly mount: (api: Hono) => void;
}

/**
 * The entries `api.route('/', router)` would register, in order, so that the caller can mount them one by one with
 * `api.on()`, leave some out and put others in between.
 *
 * This relies on two things Hono 4 does beyond its documented API: `route()` wraps a sub-application's handlers in its
 * `onError`, and `Hono#routes` lists every registration in order with the handler the router runs. The override tests
 * fail if a Hono upgrade changes either.
 */
function mountedEntriesOf(router: Hono): readonly RouterRoute[] {
  const flattened = new Hono();
  flattened.route('/', router);
  return flattened.routes;
}

function mountEntries(api: Hono, entries: readonly RouterRoute[]): void {
  for (const entry of entries) api.on(entry.method, entry.path, entry.handler);
}

function entryKey(method: string, path: string): string {
  return `${method} ${path}`;
}

function isEndpointEntry(entry: RouterRoute): boolean {
  return !isMiddleware(findTargetHandler(entry.handler));
}

function isCatchAll(path: string): boolean {
  return path === '*' || path.endsWith('/*');
}

/** A path the pattern matches: `/users/:userId` becomes `/users/1`. */
function samplePathOf(path: string): string {
  return path
    .split('/')
    .map((segment) =>
      segment.startsWith(':') || segment === '*' ? '1' : segment,
    )
    .join('/');
}

const overrideShape =
  'An override registers one endpoint per route with all of its middleware inline on that route: no use(), no wildcard all() and no middleware on another path.';

interface OverrideEndpoint {
  readonly owner: string;
  readonly method: string;
  readonly path: string;
  /** Every entry of the override router registered under this endpoint's method and path, in order. */
  readonly entries: readonly RouterRoute[];
}

/** The endpoints an override router registers, refusing anything else it registers. */
function overrideEndpointsOf(
  { owner, router }: OwnedApiRouter,
  prefix: string,
): OverrideEndpoint[] {
  const entries = mountedEntriesOf(router);
  const endpoints = new Map<string, RouterRoute[]>();
  const patterns = new Map<string, RouterRoute>();
  for (const entry of entries) {
    if (!isEndpointEntry(entry)) continue;
    const described = describeApiEndpoint(
      { owner, method: entry.method, path: entry.path },
      prefix,
    );
    if (entry.method === 'ALL') {
      throw new Error(
        `API route override ${described} answers every method. ${overrideShape}`,
      );
    }
    const pattern = entryKey(entry.method, normalizeRoutePattern(entry.path));
    const earlier = patterns.get(pattern);
    if (earlier) {
      throw new Error(
        `API route override from ${owner} registers ${entry.method} ${prefix}${earlier.path} and ${entry.method} ${prefix}${entry.path}, which answer the same requests. ${overrideShape}`,
      );
    }
    patterns.set(pattern, entry);
    endpoints.set(entryKey(entry.method, entry.path), []);
  }
  if (endpoints.size === 0) {
    throw new Error(
      `API route override from ${owner} registers no endpoint. ${overrideShape}`,
    );
  }
  for (const entry of entries) {
    const endpoint = endpoints.get(entryKey(entry.method, entry.path));
    if (!endpoint) {
      throw new Error(
        `API route override from ${owner} registers ${entry.method} ${prefix}${entry.path}, which is not one of its endpoints. ${overrideShape}`,
      );
    }
    endpoint.push(entry);
  }
  return [...endpoints.values()].map((endpointEntries) => {
    const handler = endpointEntries.find(isEndpointEntry)!;
    return {
      owner,
      method: handler.method,
      path: handler.path,
      entries: endpointEntries,
    };
  });
}

interface RegisteredRoute {
  readonly router: MountedApiRouter;
  /** False for a router behind a plugin's dispatcher. */
  readonly mounted: boolean;
  readonly method: string;
  /** The route's path below the API prefix. */
  readonly path: string;
  /** The path the router itself registered it under, which its entries carry. */
  readonly routerPath: string;
}

function registeredRoutesOf(
  router: MountedApiRouter,
  mounted: boolean,
): RegisteredRoute[] {
  const mount = router.mount ?? '';
  const routes: RegisteredRoute[] = [];
  for (const route of inspectRoutes(router.router)) {
    if (route.isMiddleware) continue;
    const path = `${mount}${route.path === '/' && mount ? '' : route.path}`;
    if (router.includes && !router.includes(path)) continue;
    routes.push({
      router,
      mounted,
      method: route.method,
      path,
      routerPath: route.path,
    });
  }
  return routes;
}

/** Where overrides go among one router's entries, by the method and path of the route they sit at. */
interface Placement {
  /** Mounted instead of the route. */
  instead?: OverrideEndpoint;
  /** Mounted ahead of the route, a catch-all, each taking one path from it. */
  readonly ahead: OverrideEndpoint[];
}

/**
 * Resolves the application's API route overrides against the routers it mounts and returns how to mount them, failing
 * on anything that cannot be applied as written.
 *
 * An override endpoint takes over the route a plugin or the framework registers with the same method and path pattern
 * (parameter names aside): that route's entries are not mounted and the override's are mounted in their place, so
 * matching order does not change. A plugin registering `/users/options` before `/users/:userId` keeps answering the
 * first itself when the second is overridden. When no route has that path but a catch-all route such as `/auth/*`
 * answers it, the override is mounted ahead of the catch-all and takes that one path from it. Everything else a router
 * registers stays where it was, router-level middleware included, and every router keeps its own `onError`.
 *
 * Start fails when an override router registers anything but its endpoints, when an endpoint overrides nothing, when it
 * targets one of the application's own routes or a route behind a plugin's dispatcher, and when two overrides take over
 * the same endpoint.
 */
export function planApiRouteOverrides(
  input: ApiRouteOverridesInput,
): ApiRouteOverridePlan {
  const prefix = input.prefix ?? '/api';
  const mounted = input.routers.flatMap((router) =>
    registeredRoutesOf(router, true),
  );
  const registered = [
    ...mounted,
    ...(input.forwarded ?? []).flatMap((router) =>
      registeredRoutesOf(router, false),
    ),
  ];
  let matcher: TrieRouter<RegisteredRoute> | undefined;
  /** The mounted route that answers a request to `path` now: Hono lets the first registered match win. */
  const answering = (
    method: string,
    path: string,
  ): RegisteredRoute | undefined => {
    if (!matcher) {
      matcher = new TrieRouter();
      for (const route of mounted) {
        matcher.add(route.method, route.routerPath, route);
      }
    }
    return matcher.match(method, samplePathOf(path))[0][0]?.[0];
  };

  const overridden: OverriddenApiRoute[] = [];
  const placements = new Map<OwnedApiRouter, Map<string, Placement>>();
  const taken = new Map<string, OverrideEndpoint>();
  for (const override of input.overrides) {
    for (const endpoint of overrideEndpointsOf(override, prefix)) {
      const described = describeApiEndpoint(endpoint, prefix);
      const request = `${endpoint.method} ${prefix}${endpoint.path}`;
      const pattern = normalizeRoutePattern(endpoint.path);
      const same = registered.find(
        (route) =>
          route.method === endpoint.method &&
          normalizeRoutePattern(route.path) === pattern,
      );
      const target = same ?? answering(endpoint.method, endpoint.path);
      if (!target) {
        throw new Error(
          `API route override ${described} overrides nothing: no route answers ${request}. A plugin upgrade may have renamed or removed the route; compare the override with the plugin's current source (nocobase plugin eject --status), or remove it.`,
        );
      }
      const targetDescription = describeApiEndpoint(
        {
          owner: target.router.owner,
          method: target.method,
          path: target.path,
        },
        prefix,
      );
      if (!same && !isCatchAll(target.path)) {
        throw new Error(
          `API route override ${described} overrides nothing: ${request} is answered by ${targetDescription}, a route with another path. An override has the method and path of the route it replaces; only under a catch-all route such as /auth/* does it take a single path.`,
        );
      }
      if (target.router.own) {
        throw new Error(
          `API route override ${described} targets ${targetDescription}, one of the application's own routes. Change the application's route where it is defined.`,
        );
      }
      if (!target.mounted) {
        throw new Error(
          `API route override ${described} targets ${targetDescription}, which a plugin's dispatcher forwards requests to. Only a route the application mounts itself can be overridden.`,
        );
      }
      const takenKey = entryKey(endpoint.method, pattern);
      const earlier = taken.get(takenKey);
      if (earlier) {
        throw new Error(
          `${same ? targetDescription : request} is overridden twice, by ${describeApiEndpoint(earlier, prefix)} and by ${described}. An endpoint is overridden once; remove one of the overrides.`,
        );
      }
      taken.set(takenKey, endpoint);

      const byRoute =
        placements.get(target.router) ?? new Map<string, Placement>();
      const routeKey = entryKey(target.method, target.routerPath);
      const placement = byRoute.get(routeKey) ?? { ahead: [] };
      if (same) placement.instead = endpoint;
      else placement.ahead.push(endpoint);
      byRoute.set(routeKey, placement);
      placements.set(target.router, byRoute);
      overridden.push({
        method: endpoint.method,
        path: endpoint.path,
        owner: endpoint.owner,
        provider: target.router.owner,
      });
    }
  }

  return {
    overridden,
    mount(api: Hono): void {
      for (const router of input.routers) {
        const byRoute = placements.get(router);
        if (!byRoute) {
          api.route('/', router.router);
          continue;
        }
        const reached = new Set<string>();
        for (const entry of mountedEntriesOf(router.router)) {
          const key = entryKey(entry.method, entry.path);
          const placement = byRoute.get(key);
          if (placement && !reached.has(key)) {
            // The first entry of the route: its inline middleware, which an override must not inherit.
            reached.add(key);
            for (const endpoint of placement.ahead) {
              mountEntries(api, endpoint.entries);
            }
            if (placement.instead) mountEntries(api, placement.instead.entries);
          }
          if (!placement?.instead) mountEntries(api, [entry]);
        }
      }
    },
  };
}
