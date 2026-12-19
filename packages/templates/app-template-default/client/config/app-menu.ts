import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';

import {
  routeKey,
  selectedNavigationId,
  type RouteNavigationItem,
} from '../routing/route-navigation.js';
import {
  collectMenuRouteItems,
  collectRemainingSubtree,
  collectRouteItemKeys,
  divider,
  firstMenuPage,
  group,
  hide,
  isOptionalNavigationItem,
  item,
  normalizeMenu,
  pruneExcludedDescendants,
  remaining,
  stripOptionalRouteItems,
  submenu,
  toItemNode,
  type MenuDividerNode,
  type MenuDividerSpec,
  type MenuEntry,
  type MenuGroupNode,
  type MenuGroupSpec,
  type MenuHideSpec,
  type MenuIcon,
  type MenuItemNode,
  type MenuItemOptions,
  type MenuItemSpec,
  type MenuNode,
  type MenuRemainingSpec,
  type MenuSubmenuNode,
  type MenuSubmenuSpec,
  type MenuTitle,
} from './menu-primitives.js';

export { divider, group, hide, item, remaining, submenu };
export type {
  MenuDividerNode as AppMenuDividerNode,
  MenuDividerSpec as AppMenuDividerSpec,
  MenuEntry as AppMenuEntry,
  MenuGroupNode as AppMenuGroupNode,
  MenuGroupSpec as AppMenuGroupSpec,
  MenuHideSpec as AppMenuHideSpec,
  MenuIcon,
  MenuItemNode as AppMenuItemNode,
  MenuItemOptions as AppMenuItemOptions,
  MenuItemSpec as AppMenuItemSpec,
  MenuNode as AppMenuNode,
  MenuRemainingSpec as AppMenuRemainingSpec,
  MenuSubmenuNode as AppMenuSubmenuNode,
  MenuSubmenuSpec as AppMenuSubmenuSpec,
  MenuTitle,
};

export interface AppMenuBuildContext {
  /** Permission-filtered application navigation tree, including `visibility: 'optional'` built-in routes. */
  readonly items: readonly RouteNavigationItem[];
  /** Permission-filtered System settings categories available to promote into the main sidebar. */
  readonly settingsCategories: readonly RouteNavigationItem[];
  /** Default resolved application menu before custom composition. */
  readonly defaults: readonly MenuNode[];
}

export type AppMenuBuilder = (
  context: AppMenuBuildContext,
) => readonly MenuEntry[];

export type AppMenuConfig = AppMenuBuilder | readonly MenuEntry[];

/**
 * Custom layout for the main application sidebar menu. Leave `undefined` to use the default navigation built from
 * registered application routes (omitting routes marked `navigation.visibility: 'optional'`).
 *
 * Built-in optional pages (such as Mail, Team mailboxes, Agent conversations, or Inbox) and System settings pages
 * (such as Schedules or Organization) can be freely composed here alongside application business pages. A System
 * settings page placed in `appMenu` opens inside the main application sidebar without switching into the Settings
 * sidebar.
 *
 * Example:
 * ```ts
 * export const appMenu: AppMenuBuilder = () => [
 *   item('home'),
 *   group({
 *     id: 'workspace',
 *     title: { 'en-US': 'Workspace', 'zh-CN': '工作台' },
 *     children: [
 *       item('@nocobase/app-plugin-mail:mail'),
 *       item('@nocobase/app-plugin-agents:agentConversations'),
 *       item('@nocobase/app-plugin-notification-in-app:inbox'),
 *     ],
 *   }),
 *   divider(),
 *   item('@nocobase/app-plugin-scheduler:schedules'),
 *   hide('@nocobase/app-plugin-mail:mailTeam'),
 *   remaining(),
 * ];
 * ```
 */
export const appMenu: AppMenuConfig | undefined = undefined;

/**
 * Default main application menu from permission-filtered application navigation items: drops `visibility: 'optional'`
 * routes, converts top-level page-less groups without `section` children into static `group` headings, keeps nested
 * page-less groups and section-divided groups as collapsible `submenu` nodes, and preserves clickable parent pages and
 * leaf pages as `item` nodes.
 */
export function buildDefaultAppMenu(
  items: readonly RouteNavigationItem[],
): MenuNode[] {
  const visible = stripOptionalRouteItems(items);
  return normalizeMenu(visible.map((entry) => toDefaultNode(entry, true)));
}

/**
 * Resolves the main application sidebar menu: applies `config` over the permission-filtered application routes
 * (including `visibility: 'optional'` routes) and optional `settingsCategories` (for promoting System settings pages
 * into the main sidebar), supporting `item`, `submenu`, `group`, `divider`, `hide`, and `remaining`.
 *
 * `remaining()` emits only unclaimed, non-hidden default application routes — never unreferenced System settings or
 * `visibility: 'optional'` routes.
 */
export function resolveAppMenu(
  items: readonly RouteNavigationItem[],
  config?: AppMenuConfig,
  settingsCategories: readonly RouteNavigationItem[] = [],
): MenuNode[] {
  const defaults = buildDefaultAppMenu(items);
  if (!config) return defaults;

  const lookup = buildAppLookup(items, settingsCategories);
  const entries =
    typeof config === 'function'
      ? config({ items, settingsCategories, defaults })
      : config;

  // Pass 1: collect hidden and explicitly claimed keys so `hide()` and `remaining()` work in any order.
  const claimed = new Set<string>();
  const hidden = new Set<string>();
  const addMatchKeys = (target: Set<string>, match: AppLookupMatch): void => {
    if (match.kind === 'item') {
      for (const key of collectRouteItemKeys(match.item)) target.add(key);
    } else {
      for (const child of match.category.children)
        target.add(routeKey(child.route));
    }
  };
  const collectSpecs = (specs: readonly MenuEntry[]): void => {
    for (const spec of specs) {
      if (spec.kind === 'item') {
        const match = lookup.resolve(spec.route);
        if (match) addMatchKeys(claimed, match);
      } else if (spec.kind === 'hide') {
        for (const ref of spec.routes) {
          const match = lookup.resolve(ref);
          if (match) addMatchKeys(hidden, match);
        }
      } else if (spec.kind === 'submenu' || spec.kind === 'group') {
        collectSpecs(spec.children);
      }
    }
  };
  collectSpecs(entries);

  const excludedForRemaining = new Set<string>([...claimed, ...hidden]);

  // Pass 2: materialize entries without duplicating any route or emitting hidden ones.
  const emitted = new Set<string>();
  let dividerSeq = 0;

  const takeLeafOrParent = (
    entry: RouteNavigationItem,
    overrides?: Pick<MenuItemOptions, 'title' | 'icon'>,
    omitChildren = false,
  ): MenuItemNode | null => {
    const key = routeKey(entry.route);
    if (hidden.has(key) || emitted.has(key)) return null;
    const pruned = omitChildren
      ? { ...entry, children: [] }
      : pruneExcludedDescendants(entry, hidden, true);
    emitted.add(key);
    if (!omitChildren) {
      for (const descendantKey of collectRouteItemKeys(pruned))
        emitted.add(descendantKey);
    }
    return toItemNode(pruned, overrides);
  };

  const materializeGroupEntry = (
    entry: RouteNavigationItem,
    spec: MenuItemSpec,
    topLevel: boolean,
  ): MenuNode[] => {
    const key = routeKey(entry.route);
    if (hidden.has(key)) return [];
    const visibleChildren = entry.children.filter(
      (child) =>
        !hidden.has(routeKey(child.route)) && !isOptionalNavigationItem(child),
    );
    if (spec.flatten) {
      const flat: MenuNode[] = [];
      if (entry.route.componentLoader) {
        const parentNode = takeLeafOrParent(entry, spec, true);
        if (parentNode) flat.push(parentNode);
      }
      for (const child of visibleChildren)
        flat.push(
          ...materializeAppItem(child, { kind: 'item', route: '' }, topLevel),
        );
      return flat;
    }
    if (entry.route.componentLoader) {
      const node = takeLeafOrParent(entry, spec);
      return node ? [node] : [];
    }
    const children = visibleChildren.flatMap((child) =>
      materializeAppItem(child, { kind: 'item', route: '' }, false),
    );
    if (children.length === 0) return [];
    const asGroup =
      topLevel &&
      spec.defaultOpen === undefined &&
      !entry.children.some((child) => child.section);
    const title =
      spec.title ?? entry.route.navigation?.title ?? entry.route.name;
    const titleNamespace =
      spec.title !== undefined ? undefined : entry.route.packageName;
    if (asGroup) {
      return [
        {
          kind: 'group',
          id: key,
          title,
          titleNamespace,
          collapsible: false,
          defaultOpen: true,
          children,
        },
      ];
    }
    return [
      {
        kind: 'submenu',
        id: key,
        title,
        titleNamespace,
        icon: spec.icon ?? entry.route.navigation?.icon,
        defaultOpen: spec.defaultOpen ?? entry.route.defaultOpen ?? false,
        route: entry.route,
        children,
      },
    ];
  };

  const materializeAppItem = (
    entry: RouteNavigationItem,
    spec: MenuItemSpec,
    topLevel: boolean,
  ): MenuNode[] => {
    if (!entry.route.componentLoader && entry.children.length > 0)
      return materializeGroupEntry(entry, spec, topLevel);
    if (
      entry.route.componentLoader &&
      entry.children.length > 0 &&
      spec.flatten
    )
      return materializeGroupEntry(entry, spec, topLevel);
    const node = takeLeafOrParent(entry, spec);
    return node ? [node] : [];
  };

  const materialize = (
    specs: readonly MenuEntry[],
    topLevel: boolean,
  ): MenuNode[] => {
    const out: MenuNode[] = [];
    for (const spec of specs) {
      if (spec.kind === 'hide') continue;
      if (spec.kind === 'divider') {
        dividerSeq += 1;
        out.push({ kind: 'divider', id: spec.id ?? `divider:${dividerSeq}` });
        continue;
      }
      if (spec.kind === 'item') {
        const match = lookup.resolve(spec.route);
        if (!match) continue;
        if (match.kind === 'item') {
          out.push(...materializeAppItem(match.item, spec, topLevel));
        } else {
          const children = match.category.children
            .filter((child) => !isOptionalNavigationItem(child))
            .map((child) => takeLeafOrParent(child))
            .filter((node): node is MenuItemNode => node !== null);
          if (children.length === 0) continue;
          if (match.category.route.submenu && !spec.flatten) {
            out.push({
              kind: 'submenu',
              id: routeKey(match.category.route),
              title:
                spec.title ??
                match.category.route.navigation?.title ??
                match.category.route.name,
              titleNamespace:
                spec.title !== undefined
                  ? undefined
                  : match.category.route.packageName,
              icon: spec.icon ?? match.category.route.navigation?.icon,
              defaultOpen:
                spec.defaultOpen ?? match.category.route.defaultOpen ?? false,
              route: match.category.route,
              children,
            });
          } else {
            out.push(...children);
          }
        }
        continue;
      }
      if (spec.kind === 'submenu') {
        out.push({
          kind: 'submenu',
          id: spec.id,
          title: spec.title,
          titleNamespace: spec.titleNamespace,
          icon: spec.icon,
          defaultOpen: spec.defaultOpen ?? false,
          children: materialize(spec.children, false),
        });
        continue;
      }
      if (spec.kind === 'group') {
        out.push({
          kind: 'group',
          id: spec.id,
          title: spec.title,
          titleNamespace: spec.titleNamespace,
          collapsible: spec.collapsible ?? false,
          defaultOpen: spec.defaultOpen ?? true,
          children: materialize(spec.children, false),
        });
        continue;
      }
      // `remaining`: emit unreferenced, non-hidden default application menu entries in route order.
      out.push(
        ...collectRemainingSubtree(defaults, excludedForRemaining, emitted),
      );
    }
    return out;
  };

  return normalizeMenu(materialize(entries, true));
}

/**
 * Returns the System settings items promoted into the main application menu (`surface === 'systemSettings'`).
 */
export function promotedSettingsItems(
  nodes: readonly MenuNode[],
): RouteNavigationItem[] {
  return collectMenuRouteItems(nodes).filter(
    (entry) => entry.route.surface === 'systemSettings',
  );
}

/**
 * Returns every route key owned by System settings pages promoted into the main application menu, including their
 * module tabs and descendant pages.
 */
export function promotedSettingsRouteKeys(
  nodes: readonly MenuNode[],
): ReadonlySet<string> {
  const keys = new Set<string>();
  for (const entry of promotedSettingsItems(nodes)) {
    keys.add(routeKey(entry.route));
    for (const active of entry.activeRouteKeys ?? []) keys.add(active);
  }
  return keys;
}

/**
 * Whether `pathname` resolves to a System settings page that has been promoted into the main application menu, so the
 * layout keeps the main application sidebar active instead of switching into the Settings sidebar.
 */
export function isPromotedSettingsPath(
  nodes: readonly MenuNode[],
  routes: readonly AppClientRegisteredRoute[],
  pathname: string,
  denied: ReadonlySet<string>,
): boolean {
  const promoted = promotedSettingsItems(nodes);
  if (promoted.length === 0) return false;
  return selectedNavigationId(routes, pathname, denied, promoted) !== undefined;
}

/** The first clickable page in a resolved application menu. */
export function firstAppMenuPage(
  nodes: readonly MenuNode[],
): AppClientRegisteredRoute | undefined {
  return firstMenuPage(nodes);
}

function toDefaultNode(
  entry: RouteNavigationItem,
  topLevel: boolean,
): MenuNode {
  if (entry.route.componentLoader) return toItemNode(entry);
  const children = entry.children.map((child) => toDefaultNode(child, false));
  const isSectionGroup =
    topLevel && !entry.children.some((child) => child.section);
  if (isSectionGroup) {
    return {
      kind: 'group',
      id: routeKey(entry.route),
      title: entry.route.navigation?.title ?? entry.route.name,
      titleNamespace: entry.route.packageName,
      collapsible: false,
      defaultOpen: true,
      children,
    };
  }
  return {
    kind: 'submenu',
    id: routeKey(entry.route),
    title: entry.route.navigation?.title ?? entry.route.name,
    titleNamespace: entry.route.packageName,
    icon: entry.route.navigation?.icon,
    defaultOpen: entry.route.defaultOpen ?? false,
    route: entry.route,
    children,
  };
}

type AppLookupMatch =
  | { readonly kind: 'item'; readonly item: RouteNavigationItem }
  | {
      readonly kind: 'settingsCategory';
      readonly category: RouteNavigationItem;
    };

function buildAppLookup(
  appItems: readonly RouteNavigationItem[],
  settingsCategories: readonly RouteNavigationItem[],
): {
  readonly resolve: (ref: string) => AppLookupMatch | undefined;
} {
  const byKey = new Map<string, AppLookupMatch>();
  const byId = new Map<string, AppLookupMatch>();
  const appByName = new Map<string, AppLookupMatch | 'ambiguous'>();
  const settingsByName = new Map<string, AppLookupMatch | 'ambiguous'>();

  const registerName = (
    table: Map<string, AppLookupMatch | 'ambiguous'>,
    name: string,
    match: AppLookupMatch,
  ): void => {
    const existing = table.get(name);
    if (existing === match) return;
    table.set(name, existing ? 'ambiguous' : match);
  };

  const indexApp = (list: readonly RouteNavigationItem[]): void => {
    for (const entry of list) {
      const match: AppLookupMatch = { kind: 'item', item: entry };
      byKey.set(routeKey(entry.route), match);
      byId.set(entry.route.id, match);
      registerName(appByName, entry.route.name, match);
      if (entry.children.length > 0) indexApp(entry.children);
    }
  };
  indexApp(appItems);

  for (const category of settingsCategories) {
    const categoryMatch: AppLookupMatch = {
      kind: 'settingsCategory',
      category,
    };
    const catKey = routeKey(category.route);
    if (!byKey.has(catKey)) byKey.set(catKey, categoryMatch);
    if (!byId.has(category.route.id))
      byId.set(category.route.id, categoryMatch);
    registerName(settingsByName, category.route.name, categoryMatch);
    if (category.route.category)
      registerName(settingsByName, category.route.category, categoryMatch);

    for (const child of category.children) {
      const itemMatch: AppLookupMatch = { kind: 'item', item: child };
      const childKey = routeKey(child.route);
      if (!byKey.has(childKey)) byKey.set(childKey, itemMatch);
      if (!byId.has(child.route.id)) byId.set(child.route.id, itemMatch);
      registerName(settingsByName, child.route.name, itemMatch);
      if (child.moduleRoute) {
        const modKey = routeKey(child.moduleRoute);
        if (!byKey.has(modKey)) byKey.set(modKey, itemMatch);
        if (!byId.has(child.moduleRoute.id))
          byId.set(child.moduleRoute.id, itemMatch);
        registerName(settingsByName, child.moduleRoute.name, itemMatch);
      }
    }
  }

  return {
    resolve: (ref) => {
      const direct = byKey.get(ref) ?? byId.get(ref);
      if (direct) return direct;
      const appNamed = appByName.get(ref);
      if (appNamed && appNamed !== 'ambiguous') return appNamed;
      if (appNamed === 'ambiguous') return undefined;
      const settingsNamed = settingsByName.get(ref);
      return settingsNamed && settingsNamed !== 'ambiguous'
        ? settingsNamed
        : undefined;
    },
  };
}
