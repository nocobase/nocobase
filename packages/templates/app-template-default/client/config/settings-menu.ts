import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';

import {
  routeKey,
  type RouteNavigationItem,
} from '../routing/route-navigation.js';
import {
  collectRemainingSubtree,
  divider,
  firstMenuPage,
  group,
  hide,
  isOptionalNavigationItem,
  item,
  normalizeMenu,
  remaining,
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
  MenuDividerNode as SettingsMenuDividerNode,
  MenuDividerSpec as SettingsMenuDividerSpec,
  MenuEntry as SettingsMenuEntry,
  MenuGroupNode as SettingsMenuGroupNode,
  MenuGroupSpec as SettingsMenuGroupSpec,
  MenuHideSpec as SettingsMenuHideSpec,
  MenuIcon,
  MenuItemNode as SettingsMenuItemNode,
  MenuItemOptions as SettingsMenuItemOptions,
  MenuItemSpec as SettingsMenuItemSpec,
  MenuNode as SettingsMenuNode,
  MenuRemainingSpec as SettingsMenuRemainingSpec,
  MenuSubmenuNode as SettingsMenuSubmenuNode,
  MenuSubmenuSpec as SettingsMenuSubmenuSpec,
  MenuTitle,
};

export interface SettingsMenuBuildContext {
  /** Permission-filtered settings categories from `buildSettingsNavigation` or `buildPersonalSettingsNavigation`. */
  readonly categories: readonly RouteNavigationItem[];
  /** Default resolved menu nodes before application-level customization. */
  readonly defaults: readonly MenuNode[];
}

export type SettingsMenuBuilder = (
  context: SettingsMenuBuildContext,
) => readonly MenuEntry[];

export type SettingsMenuConfig = SettingsMenuBuilder | readonly MenuEntry[];

/**
 * Custom layout for the System settings menu. Leave `undefined` to use the default flat layout where only
 * submenu-marked suites (such as AI) collapse into a submenu.
 *
 * Example:
 * ```ts
 * export const systemSettingsMenu: SettingsMenuBuilder = () => [
 *   item('appearance'),
 *   divider(),
 *   group({
 *     id: 'access',
 *     title: 'Access',
 *     children: [item('settingsUsers'), item('settingsRoles')],
 *   }),
 *   divider(),
 *   remaining(),
 * ];
 * ```
 */
export const systemSettingsMenu: SettingsMenuConfig | undefined = undefined;

/** Custom layout for the Personal settings menu (page and dialog alike). Leave `undefined` for the default flat list. */
export const personalSettingsMenu: SettingsMenuConfig | undefined = undefined;

/**
 * Default settings menu: skips routes declared with `navigation.visibility: 'optional'`; categories marked
 * `submenu: true` (such as the built-in AI category) become default-collapsed `submenu` nodes; all other categories
 * flatten directly into top-level `item` nodes in route order.
 */
export function buildDefaultSettingsMenu(
  categories: readonly RouteNavigationItem[],
): MenuNode[] {
  const nodes: MenuNode[] = [];
  for (const category of categories) {
    if (isOptionalNavigationItem(category)) continue;
    const visibleChildren = category.children.filter(
      (child) => !isOptionalNavigationItem(child),
    );
    if (visibleChildren.length === 0) continue;
    if (category.route.submenu) {
      nodes.push({
        kind: 'submenu',
        id: routeKey(category.route),
        title: category.route.navigation?.title ?? category.route.name,
        titleNamespace: category.route.packageName,
        icon: category.route.navigation?.icon,
        defaultOpen: category.route.defaultOpen ?? false,
        route: category.route,
        children: visibleChildren.map((child) => toItemNode(child)),
      });
    } else {
      for (const child of visibleChildren) nodes.push(toItemNode(child));
    }
  }
  return normalizeMenu(nodes);
}

/**
 * Resolves the settings menu for a surface: applies the optional `config` over the permission-filtered categories,
 * supporting `item`, `submenu`, `group`, `divider`, `hide` and `remaining`, then strips empty containers and orphan
 * dividers.
 */
export function resolveSettingsMenu(
  categories: readonly RouteNavigationItem[],
  config?: SettingsMenuConfig,
): MenuNode[] {
  const defaults = buildDefaultSettingsMenu(categories);
  if (!config) return defaults;

  const lookup = buildLookup(categories);
  const entries =
    typeof config === 'function' ? config({ categories, defaults }) : config;

  // Pass 1: collect hidden and claimed leaf route keys so `remaining()` and `hide()` work regardless of order.
  const claimed = new Set<string>();
  const hidden = new Set<string>();
  const addMatchKeys = (target: Set<string>, match: LookupMatch): void => {
    if (match.kind === 'item') target.add(routeKey(match.item.route));
    else
      for (const child of match.category.children)
        target.add(routeKey(child.route));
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

  // Pass 2: materialize entries into render nodes without duplicating any leaf item.
  const emitted = new Set<string>();
  let dividerSeq = 0;

  const takeItem = (
    entry: RouteNavigationItem,
    overrides?: Pick<MenuItemOptions, 'title' | 'icon'>,
  ): MenuItemNode | null => {
    const key = routeKey(entry.route);
    if (hidden.has(key) || emitted.has(key)) return null;
    emitted.add(key);
    return toItemNode(entry, overrides);
  };

  const materialize = (specs: readonly MenuEntry[]): MenuNode[] => {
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
          const node = takeItem(match.item, spec);
          if (node) out.push(node);
        } else {
          const children = match.category.children
            .filter((child) => !isOptionalNavigationItem(child))
            .map((child) => takeItem(child))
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
          children: materialize(spec.children),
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
          children: materialize(spec.children),
        });
        continue;
      }
      // `remaining`: emit unreferenced, non-hidden default items/submenus in their original route order.
      out.push(
        ...collectRemainingSubtree(defaults, excludedForRemaining, emitted),
      );
    }
    return out;
  };

  return normalizeMenu(materialize(entries));
}

/** The first clickable page in a resolved settings menu, used as the `/settings` and `/me` landing target. */
export function firstSettingsMenuPage(
  nodes: readonly MenuNode[],
  predicate?: (route: AppClientRegisteredRoute) => boolean,
): AppClientRegisteredRoute | undefined {
  return firstMenuPage(nodes, predicate);
}

/**
 * Strips empty `submenu` and `group` containers and removes leading, trailing, and consecutive `divider` nodes so
 * permission filtering or search never leaves broken headings or double lines behind.
 */
export function normalizeSettingsMenu(nodes: readonly MenuNode[]): MenuNode[] {
  return normalizeMenu(nodes);
}

type LookupMatch =
  | { readonly kind: 'item'; readonly item: RouteNavigationItem }
  | { readonly kind: 'category'; readonly category: RouteNavigationItem };

function buildLookup(categories: readonly RouteNavigationItem[]): {
  readonly resolve: (ref: string) => LookupMatch | undefined;
} {
  const byKey = new Map<string, LookupMatch>();
  const byId = new Map<string, LookupMatch>();
  const byName = new Map<string, LookupMatch | 'ambiguous'>();
  const registerName = (name: string, match: LookupMatch): void => {
    const existing = byName.get(name);
    if (existing === match) return;
    byName.set(name, existing ? 'ambiguous' : match);
  };

  for (const category of categories) {
    const categoryMatch: LookupMatch = { kind: 'category', category };
    byKey.set(routeKey(category.route), categoryMatch);
    byId.set(category.route.id, categoryMatch);
    registerName(category.route.name, categoryMatch);
    if (category.route.category)
      registerName(category.route.category, categoryMatch);
    for (const child of category.children) {
      const itemMatch: LookupMatch = { kind: 'item', item: child };
      byKey.set(routeKey(child.route), itemMatch);
      byId.set(child.route.id, itemMatch);
      registerName(child.route.name, itemMatch);
      if (child.moduleRoute) {
        byKey.set(routeKey(child.moduleRoute), itemMatch);
        byId.set(child.moduleRoute.id, itemMatch);
        registerName(child.moduleRoute.name, itemMatch);
      }
    }
  }

  return {
    resolve: (ref) => {
      const direct = byKey.get(ref) ?? byId.get(ref);
      if (direct) return direct;
      const named = byName.get(ref);
      return named && named !== 'ambiguous' ? named : undefined;
    },
  };
}
