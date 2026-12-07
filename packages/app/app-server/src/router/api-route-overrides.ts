import { Hono } from 'hono';
import { inspectRoutes } from 'hono/dev';
import type { RouterRoute } from 'hono/types';
import { findTargetHandler, isMiddleware } from 'hono/utils/handler';

import {
  describeApiEndpoint,
  normalizeRoutePattern,
  type OwnedApiRouter,
} from './duplicate-routes.js';

/** One endpoint of a plugin that an API route override replaces. */
export interface OverriddenApiRoute {
  /** The endpoint's HTTP method, such as `GET`. */
  readonly method: string;
  /** The override's path below the API prefix, such as `/users/:userId`. */
  readonly path: string;
  /** What registered the override, such as the application's package name. */
  readonly owner: string;
  /** The package name of the plugin whose endpoint the override replaces. */
  readonly plugin: string;
}

/**
 * Where an API router mounted into the application came from: a plugin, the application's own routes, or anything else,
 * such as the framework's documentation routes or a contribution added without a known origin. Only a plugin's
 * endpoints can be overridden.
 */
export type ApiRouterOrigin = 'plugin' | 'application' | 'other';

export interface MountedApiRouter extends OwnedApiRouter {
  readonly origin: ApiRouterOrigin;
}

export interface ApiRouteOverridesInput {
  /** Every router the application mounts below the API prefix, in mounting order. */
  readonly routers: readonly MountedApiRouter[];
  /** Routers a plugin's runtime dispatcher forwards to: they are never mounted, so they cannot be overridden. */
  readonly forwarded?: readonly OwnedApiRouter[];
  /** The override routers, each replacing one or more plugin endpoints. */
  readonly overrides: readonly OwnedApiRouter[];
  readonly prefix?: string;
}

export interface ApiRouteOverridePlan {
  /** Every replaced endpoint, in the order the overrides register them. */
  readonly overridden: readonly OverriddenApiRoute[];
  /** Mounts every router into `api`, each override in place of the endpoint it replaces. */
  readonly mount: (api: Hono) => void;
}

/**
 * The entries `api.route('/', router)` would register, in order, with each handler already wrapped in the router's own
 * error handler when it has one (Hono wraps a sub-application's handlers in its `onError` when it is mounted). Mounting
 * these entries one by one with `api.on(method, path, handler)` therefore behaves exactly like mounting the router, and
 * lets the caller leave some out and put others in between.
 *
 * Beyond Hono's documented API, this relies on two things Hono 4 does: `route()` applies a sub-application's custom
 * `onError` by wrapping each of its handlers, and `Hono#routes` lists every registration in order, with the handler the
 * router runs, so that registering an entry again with `on()` has the same effect. The tests of API route overrides
 * cover both (an override and the rest of the plugin it overrides keep their router's `onError`, and matching order is
 * unchanged), so a Hono upgrade that changes either fails them. One difference is accepted: an entry registered again
 * reports the API router as its base path to Hono's `baseRoutePath()` helper, which nothing here uses.
 */
function mountedEntriesOf(router: Hono): readonly RouterRoute[] {
  const flattened = new Hono();
  flattened.route('/', router);
  return flattened.routes;
}

function mountEntry(api: Hono, entry: RouterRoute): void {
  api.on(entry.method, entry.path, entry.handler);
}

function entryKey(method: string, path: string): string {
  return `${method} ${path}`;
}

function isEndpointEntry(entry: RouterRoute): boolean {
  return !isMiddleware(findTargetHandler(entry.handler));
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

interface TargetEndpoint {
  readonly router: OwnedApiRouter;
  readonly origin: ApiRouterOrigin | 'forwarded';
  readonly method: string;
  /** The endpoint's path below the API prefix. */
  readonly path: string;
  /** The path the router itself registered it under, which its entries carry. */
  readonly routerPath: string;
}

/** The endpoints `endpoint` would replace, found among every router's endpoints by method and pattern. */
function findTargets(
  endpoint: OverrideEndpoint,
  routers: readonly (OwnedApiRouter & {
    readonly origin: ApiRouterOrigin | 'forwarded';
  })[],
): TargetEndpoint[] {
  const pattern = normalizeRoutePattern(endpoint.path);
  const targets: TargetEndpoint[] = [];
  for (const router of routers) {
    const mount = router.mount ?? '';
    for (const route of inspectRoutes(router.router)) {
      if (route.isMiddleware || route.method !== endpoint.method) continue;
      const path = `${mount}${route.path === '/' && mount ? '' : route.path}`;
      if (router.includes && !router.includes(path)) continue;
      if (normalizeRoutePattern(path) !== pattern) continue;
      targets.push({
        router,
        origin: router.origin,
        method: route.method,
        path,
        routerPath: route.path,
      });
    }
  }
  return targets;
}

/**
 * Resolves the application's API route overrides against the routers it mounts, failing on anything that cannot be
 * applied as written, and returns how to mount them.
 *
 * Each endpoint an override router registers replaces exactly one endpoint a plugin registers with the same method and
 * path pattern (parameter names aside, as the duplicate-route check compares them). The plugin's entries for that
 * method and path are not mounted, and the override's entries are mounted where the first of them was, so matching
 * order does not change: a plugin registering `/users/options` before `/users/:userId` keeps answering the first with
 * its own handler when `/users/:userId` is overridden. Everything else the plugin registers, including router-level
 * middleware such as `use('*', ...)`, stays where it was. Both routers keep their own `onError` for their own handlers.
 *
 * Start fails when an override router registers anything but its endpoints, when an endpoint overrides nothing, when it
 * targets the application's own route or any other route that is not a plugin's mounted route, and when two overrides
 * replace the same endpoint.
 */
export function planApiRouteOverrides(
  input: ApiRouteOverridesInput,
): ApiRouteOverridePlan {
  const prefix = input.prefix ?? '/api';
  const candidates = [
    ...input.routers,
    ...(input.forwarded ?? []).map((router) => ({
      ...router,
      origin: 'forwarded' as const,
    })),
  ];
  const overridden: OverriddenApiRoute[] = [];
  /** Per plugin router, the override entries that replace each of its endpoints, by the endpoint's method and path. */
  const replacements = new Map<
    OwnedApiRouter,
    Map<string, { readonly by: OverrideEndpoint }>
  >();
  for (const override of input.overrides) {
    for (const endpoint of overrideEndpointsOf(override, prefix)) {
      const described = describeApiEndpoint(endpoint, prefix);
      const [target] = findTargets(endpoint, candidates);
      if (!target) {
        throw new Error(
          `API route override ${described} overrides nothing: no plugin registers ${endpoint.method} ${prefix}${endpoint.path}. A plugin upgrade may have renamed or removed the route; compare the override with the plugin's current source (nocobase plugin eject --status), or remove it.`,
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
      if (target.origin === 'application') {
        throw new Error(
          `API route override ${described} targets ${targetDescription}, one of the application's own routes. Only a plugin's route can be overridden; change the application's route where it is defined.`,
        );
      }
      if (target.origin === 'forwarded') {
        throw new Error(
          `API route override ${described} targets ${targetDescription}, which a plugin's dispatcher forwards requests to. Only a route the application mounts itself can be overridden.`,
        );
      }
      if (target.origin !== 'plugin') {
        throw new Error(
          `API route override ${described} targets ${targetDescription}, which is not a plugin's route. Only a plugin's route can be overridden.`,
        );
      }
      const byRouter =
        replacements.get(target.router) ??
        new Map<string, { readonly by: OverrideEndpoint }>();
      const key = entryKey(target.method, target.routerPath);
      const earlier = byRouter.get(key);
      if (earlier) {
        throw new Error(
          `${targetDescription} is overridden twice, by ${describeApiEndpoint(earlier.by, prefix)} and by ${described}. An endpoint is overridden once; remove one of the overrides.`,
        );
      }
      byRouter.set(key, { by: endpoint });
      replacements.set(target.router, byRouter);
      overridden.push({
        method: endpoint.method,
        path: endpoint.path,
        owner: endpoint.owner,
        plugin: target.router.owner,
      });
    }
  }

  return {
    overridden,
    mount(api: Hono): void {
      for (const router of input.routers) {
        const replaced = replacements.get(router);
        if (!replaced) {
          api.route('/', router.router);
          continue;
        }
        const mounted = new Set<string>();
        for (const entry of mountedEntriesOf(router.router)) {
          const key = entryKey(entry.method, entry.path);
          const replacement = replaced.get(key);
          if (!replacement) {
            mountEntry(api, entry);
            continue;
          }
          if (mounted.has(key)) continue;
          mounted.add(key);
          for (const overrideEntry of replacement.by.entries) {
            mountEntry(api, overrideEntry);
          }
        }
      }
    },
  };
}
