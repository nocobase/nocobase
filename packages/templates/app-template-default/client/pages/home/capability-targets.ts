import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';

import { EMPTY_ARRAY } from '#lib/constants';

import { routeKey } from '../../routing/route-navigation.js';
import type { Capability } from './capabilities.js';

export interface CapabilityTarget {
  readonly capability: Capability;
  /** The page the card opens. */
  readonly path: string;
}

/** A card the homepage shows: a page to open, or a plugin to enable. */
export type CapabilityCardTarget =
  | (CapabilityTarget & { readonly kind: 'page' })
  | {
      readonly kind: 'enable';
      readonly capability: Capability;
      readonly packageName: string;
    };

/**
 * The capabilities the viewer can reach, each with the page its card opens: the first of its routes that is registered
 * and that the viewer may open. A group, such as a settings module, leads to its first page the viewer may open.
 */
export function capabilityTargets(
  capabilities: readonly Capability[],
  routes: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): CapabilityTarget[] {
  const open = openRoutes(routes, denied);
  return capabilities.flatMap((capability) => {
    for (const ref of capability.routes) {
      const route = open.find((candidate) => matches(candidate, ref));
      const path = route && firstPage(route, denied);
      if (path) return [{ capability, path }];
    }
    return [];
  });
}

/**
 * The plugin cards none of whose routes the application registers, whatever the viewer may open: their plugin is not
 * enabled in the browser application, or is not installed at all.
 */
export function unregisteredCapabilities(
  capabilities: readonly Capability[],
  routes: readonly AppClientRegisteredRoute[],
): Capability[] {
  const registered = openRoutes(routes, NOTHING_DENIED);
  return capabilities.filter(
    (capability) =>
      capability.packageName !== undefined &&
      !capability.routes.some((ref) =>
        registered.some((route) => matches(route, ref)),
      ),
  );
}

/**
 * The cards in catalog order: each capability the viewer can open, and in its place in the list each one whose plugin
 * is in `enableable`, the plugins the application has installed without enabling them.
 */
export function capabilityCards(
  capabilities: readonly Capability[],
  targets: readonly CapabilityTarget[],
  enableable: ReadonlySet<string>,
): CapabilityCardTarget[] {
  return capabilities.flatMap((capability): CapabilityCardTarget[] => {
    const target = targets.find((item) => item.capability === capability);
    if (target) return [{ kind: 'page', ...target }];
    const { packageName } = capability;
    return packageName !== undefined && enableable.has(packageName)
      ? [{ kind: 'enable', capability, packageName }]
      : [];
  });
}

const NOTHING_DENIED: ReadonlySet<string> = new Set();

/** A plugin's route by its id, an application's own route by its bare name. */
function matches(route: AppClientRegisteredRoute, ref: string): boolean {
  return ref.includes(':')
    ? route.id === ref
    : route.source === 'application' && route.name === ref;
}

/** Every route the viewer may open, leaving out the descendants of a page they may not. */
function openRoutes(
  routes: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) =>
    denied.has(routeKey(route))
      ? []
      : [route, ...openRoutes(route.children ?? EMPTY_ARRAY, denied)],
  );
}

/** The route itself when it is a page, otherwise its first navigable page; never a path with parameters. */
function firstPage(
  route: AppClientRegisteredRoute,
  denied: ReadonlySet<string>,
): string | undefined {
  if (route.componentLoader)
    return route.path.includes(':') ? undefined : route.path;
  for (const child of route.children ?? EMPTY_ARRAY) {
    if (!child.navigation || denied.has(routeKey(child))) continue;
    const path = firstPage(child, denied);
    if (path) return path;
  }
  return undefined;
}
