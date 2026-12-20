import {
  childRouteParentPath,
  matchRouteTree,
  promotedSettingsItems,
  resolveAppMenu,
  relativeRoutePath,
  routeKey,
  selectNavigationId,
  stripOptionalRouteItems,
  type AppMenuConfig,
  type MatchedAppClientRoute,
  type RouteNavigationItem,
} from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import {
  useAuthorizationRevision,
  useAuthorizationClient,
  type AuthorizationRequirement,
} from '@nocobase/app-plugin-authorization/client';
import { useEffect, useMemo, useState } from 'react';

import { EMPTY_ARRAY } from '#lib/constants';
import {
  isPersonalSettingsShell,
  isSystemSettingsShell,
  withSettingsShell,
} from './settings-shell.js';
import {
  organizeNavigation,
  SETTINGS_HOME,
  settingsCatalog,
  settingsNavigation,
  type SettingsCategory,
  type SettingsModule,
} from '#lib/navigation-transform';

export {
  childRouteParentPath,
  matchRouteTree,
  relativeRoutePath,
  routeKey,
  type MatchedAppClientRoute,
  type RouteNavigationItem,
};

/**
 * Navigation helpers take the registered routes as they are or already gathered (`withSettingsShell`): settings pages
 * always appear under the application's Settings group. Routes declared with `navigation.visibility: 'optional'` are
 * left out of the default navigation and can be included explicitly through `client/config/app-menu.ts`.
 */
export function buildRouteNavigation(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  // Personal settings open from the account menu, never from the application's menu.
  return organizeNavigation(
    stripOptionalRouteItems(
      visibleRouteNavigation(routes, denied).filter(
        (item) => !isPersonalSettingsShell(item.route),
      ),
    ),
  );
}

/**
 * Full permission-filtered application navigation catalog, including `navigation.visibility: 'optional'` routes and
 * excluding the System and Personal settings shells. Passed into `resolveAppMenu()` so `client/config/app-menu.ts` can
 * explicitly pull in optional built-in pages (such as Mail, Agent conversations, or Inbox).
 */
export function buildAppNavigationCatalog(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  return organizeNavigation(
    visibleRouteNavigation(routes, denied).filter(
      (item) => !isPersonalSettingsShell(item.route),
    ),
  ).filter(
    (item) =>
      !isSystemSettingsShell(item.route) && item.route.name !== SETTINGS_HOME,
  );
}

/** The settings home's categories and modules the viewer may open (`settingsCatalog`). */
export function buildSettingsCatalog(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): SettingsCategory[] {
  const routes = withSettingsShell(registered);
  return settingsCatalog(visibleRouteNavigation(routes, denied));
}

/** The settings navigation (`settingsNavigation`) the viewer may open. */
export function buildSettingsNavigation(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  return settingsNavigation(buildSettingsCatalog(routes, denied), routes);
}

/**
 * The personal settings navigation the viewer may open: each category under the application's personal settings group a
 * headed section, each page or module one entry, laid out like the system settings navigation.
 */
export function buildPersonalSettingsNavigation(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  const personal = visibleRouteNavigation(routes, denied).find((item) =>
    isPersonalSettingsShell(item.route),
  );
  if (!personal) return [];
  const catalog: SettingsCategory[] = [];
  const loose: SettingsModule[] = [];
  for (const child of personal.children) {
    if (child.route.componentLoader) loose.push(...toModules(child));
    else
      catalog.push({
        route: child.route,
        modules: child.children.flatMap(toModules),
      });
  }
  if (loose.length) catalog.push({ route: personal.route, modules: loose });
  return settingsNavigation(
    catalog.filter((category) => category.modules.length > 0),
    routes,
  );
}

function toModules(item: RouteNavigationItem): SettingsModule[] {
  if (item.route.componentLoader)
    return [{ route: item.route, target: item.route }];
  const target = firstNavigationPage(item.children);
  return target ? [{ route: item.route, target }] : [];
}

/** The first page in a navigation, such as where a settings area's root leads. */
export function firstNavigationPage(
  items: readonly RouteNavigationItem[],
): AppClientRegisteredRoute | undefined {
  for (const item of items) {
    if (item.route.componentLoader) return item.route;
    const nested = firstNavigationPage(item.children);
    if (nested) return nested;
  }
  return undefined;
}

function visibleRouteNavigation(
  routes: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  return routes.flatMap((route) => {
    if (denied.has(routeKey(route))) return [];
    const children = visibleRouteNavigation(
      route.children ?? EMPTY_ARRAY,
      denied,
    );
    return route.navigation && (route.componentLoader || children.length)
      ? [{ route, children }]
      : children;
  });
}

export function selectedNavigationId(
  registered: readonly AppClientRegisteredRoute[],
  pathname: string,
  denied: ReadonlySet<string> = new Set(),
  /** The menu the selection is for; defaults to the application's navigation. */
  items: readonly RouteNavigationItem[] = buildRouteNavigation(
    registered,
    denied,
  ),
): string | undefined {
  return selectNavigationId(withSettingsShell(registered), pathname, items);
}

const NONE_DENIED: ReadonlySet<string> = new Set();

/**
 * The System settings pages `appMenu` places in the main sidebar, resolved against every registered route rather than
 * the permitted ones: whether a page belongs to the main sidebar is configuration, so it holds while the permission
 * check loads or reruns, and a page the viewer may not open is refused by its own guard.
 */
export function promotedSettingsNavigation(
  registered: readonly AppClientRegisteredRoute[],
  appMenu: AppMenuConfig | undefined,
): RouteNavigationItem[] {
  if (!appMenu) return [];
  return promotedSettingsItems(
    resolveAppMenu(
      buildAppNavigationCatalog(registered, NONE_DENIED),
      appMenu,
      buildSettingsNavigation(registered, NONE_DENIED),
    ),
  );
}

export function useRouteNavigation(
  routes: readonly AppClientRegisteredRoute[],
) {
  const client = useAuthorizationClient();
  // Recheck mounted menus after session or realtime permission invalidation.
  const revision = useAuthorizationRevision();
  const guards = useMemo(() => {
    const collect = (
      nodes: readonly AppClientRegisteredRoute[],
    ): { id: string; check: AuthorizationRequirement }[] =>
      // `unrestricted` pages are checked like any other: hidden unless the snapshot is unrestricted.
      nodes.flatMap((route) => [
        ...(route.componentLoader && route.authz !== 'skip'
          ? [{ id: routeKey(route), check: route.authz }]
          : []),
        ...collect(route.children ?? EMPTY_ARRAY),
      ]);
    return collect(routes);
  }, [routes]);
  const [result, setResult] = useState<{
    client: typeof client;
    guards: typeof guards;
    revision: number;
    denied: ReadonlySet<string>;
  }>();
  useEffect(() => {
    if (!guards.length) return;
    let active = true;
    void Promise.all(
      guards.map(async ({ id, check }) => {
        try {
          return (await client.can(check)) ? undefined : id;
        } catch {
          return id;
        }
      }),
    ).then((ids) => {
      if (active)
        setResult({
          client,
          guards,
          revision,
          denied: new Set(ids.filter((id) => id !== undefined)),
        });
    });
    return () => {
      active = false;
    };
  }, [client, guards, revision]);
  const loading = Boolean(
    guards.length &&
    (result?.client !== client ||
      result.guards !== guards ||
      result.revision !== revision),
  );
  // A stable empty set keeps consumers that memoize on `denied` from recomputing on every render.
  const denied = (guards.length && result?.denied) || NONE_DENIED;
  return {
    loading,
    items: loading ? [] : buildRouteNavigation(routes, denied),
    catalog: loading ? [] : buildAppNavigationCatalog(routes, denied),
    denied,
  };
}

/** Pure groups can span shells; a page and its descendants always share their shell. */
export function filterRouteTree(
  routes: readonly AppClientRegisteredRoute[],
  predicate: (route: AppClientRegisteredRoute) => boolean,
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => {
    if (route.componentLoader) return predicate(route) ? [route] : [];
    const children = filterRouteTree(route.children ?? EMPTY_ARRAY, predicate);
    // A group declared empty, such as a settings category waiting for modules, stays so its title is still known.
    return children.length || !route.children?.length
      ? [{ ...route, children }]
      : [];
  });
}
