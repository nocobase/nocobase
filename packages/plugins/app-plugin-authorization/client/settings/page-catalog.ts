import {
  buildDefaultSettingsMenu,
  type MenuNode,
  type MenuTitle,
} from '@nocobase/app-client';
import {
  compareNavigationOrder,
  isPersonalSettingsRoute,
  isSystemSettingsRoute,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';

/** One entry of the application's menu, with the entries nested under it. */
export interface PermissionNavigationItem {
  readonly route: AppClientRegisteredRoute;
  readonly children: readonly PermissionNavigationItem[];
}

/** One category of the system settings, with the modules it lists. */
export interface PermissionSettingsCategory {
  readonly route: AppClientRegisteredRoute;
  readonly modules: readonly { readonly route: AppClientRegisteredRoute }[];
}

/** The title of a submenu of the settings menu, as the menu declares it. */
export interface PermissionMenuTitle {
  readonly title: MenuTitle;
  /** The translation namespace of a string title, such as the package that registers the submenu. */
  readonly namespace?: string;
}

/** One entry of the System settings menu: a module, with the submenus that hold it, outermost first. */
export interface PermissionSettingsMenuEntry {
  readonly route: AppClientRegisteredRoute;
  readonly parents?: readonly PermissionMenuTitle[];
}

/**
 * The pages a role editor lists, as the application arranges them. Only the application knows how its menu groups,
 * orders and hides routes, so it supplies this through the plugin's `pageCatalog` option; without one the plugin reads
 * the registered routes directly.
 */
export interface PermissionPageCatalog {
  /** Every route, as the router mounts it, for the pages no menu reaches. */
  readonly routes: readonly AppClientRegisteredRoute[];
  /** The application's menu, without the settings entries. */
  readonly navigation: readonly PermissionNavigationItem[];
  /** The system settings, by category. */
  readonly settings: readonly PermissionSettingsCategory[];
  /**
   * The System settings menu as the application arranges it (`permissionSettingsMenu`), so the role editor lists its
   * modules in the same order and under the same submenus. Without it the default menu of `settings` is used.
   */
  readonly settingsMenu?: readonly PermissionSettingsMenuEntry[];
}

export type PermissionPageCatalogSource = (
  routes: readonly AppClientRegisteredRoute[],
) => PermissionPageCatalog;

/** The catalog of an application that supplies none: menu entries are the routes that declare `navigation`. */
export const defaultPermissionPageCatalog: PermissionPageCatalogSource = (
  routes,
) => {
  const menu = (
    items: readonly AppClientRegisteredRoute[],
  ): PermissionNavigationItem[] =>
    items
      .filter(
        (route) =>
          route.navigation &&
          !isSystemSettingsRoute(route) &&
          !isPersonalSettingsRoute(route),
      )
      .slice()
      .sort(compareNavigationOrder)
      .map((route) => ({ route, children: menu(route.children ?? []) }));
  const settings: PermissionSettingsCategory[] = routes
    // A root submenu group, such as one a plugin declares with `kind: 'submenu'`, holds its pages as a category does.
    .filter(
      (route) =>
        isSystemSettingsRoute(route) &&
        (route.kind === 'category' || route.kind === 'submenu'),
    )
    .slice()
    .sort(compareNavigationOrder)
    .map((route) => ({
      route,
      modules: (route.children ?? [])
        .slice()
        .sort(compareNavigationOrder)
        .map((module) => ({ route: module })),
    }))
    .filter((category) => category.modules.length > 0);
  return { routes, navigation: menu(routes), settings };
};

/**
 * The modules of a resolved settings menu (`resolveSettingsMenu`), in menu order, each with the submenus that hold it.
 * A module whose pages are tabs is listed by its own route, not by the tab the menu opens.
 */
export function permissionSettingsMenu(
  nodes: readonly MenuNode[],
  parents: readonly PermissionMenuTitle[] = [],
): PermissionSettingsMenuEntry[] {
  return nodes.flatMap((node): PermissionSettingsMenuEntry[] => {
    if (node.kind === 'item')
      return [
        {
          route: node.item.moduleRoute ?? node.item.route,
          ...(parents.length ? { parents } : {}),
        },
      ];
    if (node.kind === 'group')
      return permissionSettingsMenu(node.children, parents);
    if (node.kind === 'submenu')
      return permissionSettingsMenu(node.children, [
        ...parents,
        {
          title: node.title,
          ...(node.titleNamespace !== undefined
            ? { namespace: node.titleNamespace }
            : {}),
        },
      ]);
    return [];
  });
}

/**
 * The System settings modules a role editor lists, in the order of the settings menu: the application's menu when the
 * catalog gives one, otherwise the default menu, where only a submenu category such as AI keeps its modules under it.
 * A module the menu leaves out, such as one the application hides, still follows at the end, so it can be granted.
 */
export function settingsMenuEntries(
  catalog: PermissionPageCatalog,
): PermissionSettingsMenuEntry[] {
  const listed =
    catalog.settingsMenu ??
    permissionSettingsMenu(
      buildDefaultSettingsMenu(
        catalog.settings.map((category) => ({
          route: category.route,
          children: category.modules.map(({ route }) => ({
            route,
            children: [],
          })),
        })),
      ),
    );
  // The menu and the categories may hold copies of the same route: match them by id, keeping the category's.
  const modules = new Map(
    catalog.settings.flatMap((category) =>
      category.modules.map(({ route }) => [route.id, route] as const),
    ),
  );
  const menu = listed.map((entry) => ({
    ...entry,
    route: modules.get(entry.route.id) ?? entry.route,
  }));
  const seen = new Set(menu.map((entry) => entry.route.id));
  const rest = [...modules.values()]
    .filter((route) => !seen.has(route.id))
    .map((route) => ({ route }));
  return [...menu, ...rest];
}
