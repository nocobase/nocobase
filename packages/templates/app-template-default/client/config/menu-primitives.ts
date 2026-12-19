import type { AppClientRouteIcon } from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';

import {
  routeKey,
  type RouteNavigationItem,
} from '../routing/route-navigation.js';

/**
 * A menu label: a translation key / plain string, or a locale map such as
 * `{ 'en-US': 'Workspace', 'zh-CN': '工作台' }` for serializable configurations.
 */
export type MenuTitle = string | Readonly<Record<string, string>>;

/** A menu icon: a React icon component in code, or a registered icon name in serializable configurations. */
export type MenuIcon = AppClientRouteIcon | string;

/** A single clickable page entry in a composed sidebar menu. */
export interface MenuItemNode {
  readonly kind: 'item';
  readonly id: string;
  readonly item: RouteNavigationItem;
  /** Optional display title overriding the route's own `navigation.title`. */
  readonly title?: MenuTitle;
  /** Optional icon overriding the route's own `navigation.icon`. */
  readonly icon?: MenuIcon;
}

/** A collapsible submenu row with its icon and an indented list of child entries. */
export interface MenuSubmenuNode {
  readonly kind: 'submenu';
  readonly id: string;
  readonly title: MenuTitle;
  readonly titleNamespace?: string;
  readonly icon?: MenuIcon;
  readonly defaultOpen?: boolean;
  /** Underlying category or group route when built from registered routes. */
  readonly route?: AppClientRegisteredRoute;
  readonly children: readonly MenuNode[];
}

/** A titled section grouping entries under a heading, static by default or collapsible when asked. */
export interface MenuGroupNode {
  readonly kind: 'group';
  readonly id: string;
  readonly title: MenuTitle;
  readonly titleNamespace?: string;
  readonly collapsible?: boolean;
  readonly defaultOpen?: boolean;
  readonly children: readonly MenuNode[];
}

/** A visual separator line between adjacent sections or entries. */
export interface MenuDividerNode {
  readonly kind: 'divider';
  readonly id: string;
}

export type MenuNode =
  MenuItemNode | MenuSubmenuNode | MenuGroupNode | MenuDividerNode;

export interface MenuItemOptions {
  /** When referencing a category or route group, flatten its entries into the current level instead of keeping the wrapper. */
  readonly flatten?: boolean;
  /** When referencing a submenu-marked category or route group, override whether it starts expanded (`true`) or collapsed (`false`). */
  readonly defaultOpen?: boolean;
  /** Optional display title overriding the route's own `navigation.title`. */
  readonly title?: MenuTitle;
  /** Optional icon overriding the route's own `navigation.icon`. */
  readonly icon?: MenuIcon;
}

export interface MenuItemSpec extends MenuItemOptions {
  readonly kind: 'item';
  /** Route `id` (`<packageName>:<name>`), `name`, or full route key of a page, group, or settings category. */
  readonly route: string;
}

export interface MenuSubmenuSpec {
  readonly kind: 'submenu';
  readonly id: string;
  readonly title: MenuTitle;
  readonly titleNamespace?: string;
  readonly icon?: MenuIcon;
  readonly defaultOpen?: boolean;
  readonly children: readonly MenuEntry[];
}

export interface MenuGroupSpec {
  readonly kind: 'group';
  readonly id: string;
  readonly title: MenuTitle;
  readonly titleNamespace?: string;
  readonly collapsible?: boolean;
  readonly defaultOpen?: boolean;
  readonly children: readonly MenuEntry[];
}

export interface MenuDividerSpec {
  readonly kind: 'divider';
  readonly id?: string;
}

export interface MenuHideSpec {
  readonly kind: 'hide';
  /** Route `id`, `name`, or full route key references omitted from the composed menu and `remaining()`. */
  readonly routes: readonly string[];
}

export interface MenuRemainingSpec {
  readonly kind: 'remaining';
}

export type MenuEntry =
  | MenuItemSpec
  | MenuSubmenuSpec
  | MenuGroupSpec
  | MenuDividerSpec
  | MenuHideSpec
  | MenuRemainingSpec;

/** Reference a registered page, group, or settings category by route `id`, `name`, or route key. */
export function item(route: string, options?: MenuItemOptions): MenuItemSpec {
  return { kind: 'item', route, ...options };
}

/** Compose a collapsible submenu row (collapsed by default unless `defaultOpen: true`). */
export function submenu(
  options: Omit<MenuSubmenuSpec, 'kind'>,
): MenuSubmenuSpec {
  return { kind: 'submenu', ...options };
}

/** Compose a titled group section (static by default; set `collapsible: true` to fold). */
export function group(options: Omit<MenuGroupSpec, 'kind'>): MenuGroupSpec {
  return { kind: 'group', ...options };
}

/** Insert a separator between adjacent entries or sections; leading, trailing and duplicate dividers are trimmed. */
export function divider(id?: string): MenuDividerSpec {
  return { kind: 'divider', ...(id === undefined ? {} : { id }) };
}

/**
 * Omit one or more routes (or route groups/categories) from the menu, including from `remaining()`.
 * Hiding a menu entry only changes navigation presentation; page URLs and authorization checks remain active.
 */
export function hide(
  ...routes: readonly (string | readonly string[])[]
): MenuHideSpec {
  const flat: string[] = [];
  for (const entry of routes) {
    if (typeof entry === 'string') flat.push(entry);
    else flat.push(...entry);
  }
  return { kind: 'hide', routes: flat };
}

/** Append all remaining permission-visible default entries not explicitly placed or hidden. */
export function remaining(): MenuRemainingSpec {
  return { kind: 'remaining' };
}

/**
 * Strips empty `submenu` and `group` containers and removes leading, trailing, and consecutive `divider` nodes so
 * permission filtering or search never leaves broken headings or double lines behind.
 */
export function normalizeMenu(nodes: readonly MenuNode[]): MenuNode[] {
  const cleaned: MenuNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'divider') {
      if (cleaned.length > 0 && cleaned.at(-1)?.kind !== 'divider')
        cleaned.push(node);
      continue;
    }
    if (node.kind === 'item') {
      cleaned.push(node);
      continue;
    }
    const children = normalizeMenu(node.children);
    if (children.length === 0) continue;
    cleaned.push({ ...node, children });
  }
  while (cleaned.at(-1)?.kind === 'divider') cleaned.pop();
  return cleaned;
}

/** The first clickable page in a resolved menu. */
export function firstMenuPage(
  nodes: readonly MenuNode[],
  predicate?: (route: AppClientRegisteredRoute) => boolean,
): AppClientRegisteredRoute | undefined {
  for (const node of nodes) {
    if (node.kind === 'item') {
      if (!predicate || predicate(node.item.route)) return node.item.route;
      continue;
    }
    if (node.kind === 'submenu' || node.kind === 'group') {
      const nested = firstMenuPage(node.children, predicate);
      if (nested) return nested;
    }
  }
  return undefined;
}

/** Collects every clickable `RouteNavigationItem` contained in a resolved menu tree. */
export function collectMenuRouteItems(
  nodes: readonly MenuNode[],
): RouteNavigationItem[] {
  const items: RouteNavigationItem[] = [];
  for (const node of nodes) {
    if (node.kind === 'item') items.push(node.item);
    else if (node.kind === 'submenu' || node.kind === 'group')
      items.push(...collectMenuRouteItems(node.children));
  }
  return items;
}

/** Converts a `RouteNavigationItem` into a `MenuItemNode`, applying optional label/icon overrides. */
export function toItemNode(
  entry: RouteNavigationItem,
  overrides?: Pick<MenuItemOptions, 'title' | 'icon'>,
): MenuItemNode {
  return {
    kind: 'item',
    id: routeKey(entry.route),
    item: entry,
    ...(overrides?.title !== undefined ? { title: overrides.title } : {}),
    ...(overrides?.icon !== undefined ? { icon: overrides.icon } : {}),
  };
}

/** Collects remaining unreferenced and non-hidden entries from a default menu subtree. */
export function collectRemainingSubtree(
  nodes: readonly MenuNode[],
  excluded: ReadonlySet<string>,
  emitted: Set<string>,
): MenuNode[] {
  const result: MenuNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'item') {
      const key = routeKey(node.item.route);
      if (excluded.has(key) || emitted.has(key)) continue;
      const filteredItem = pruneExcludedDescendants(node.item, excluded);
      emitted.add(key);
      for (const descendantKey of collectRouteItemKeys(filteredItem))
        emitted.add(descendantKey);
      result.push(
        filteredItem === node.item ? node : { ...node, item: filteredItem },
      );
    } else if (node.kind === 'submenu' || node.kind === 'group') {
      const children = collectRemainingSubtree(
        node.children,
        excluded,
        emitted,
      );
      if (children.length > 0) result.push({ ...node, children });
    }
  }
  return result;
}

/** Collects the route key of `entry` and all of its nested children. */
export function collectRouteItemKeys(entry: RouteNavigationItem): string[] {
  const keys = [routeKey(entry.route)];
  for (const child of entry.children) keys.push(...collectRouteItemKeys(child));
  return keys;
}

/** Whether a navigation entry opts out of default menus unless explicitly placed by `item(...)`. */
export function isOptionalNavigationItem(entry: RouteNavigationItem): boolean {
  return (
    entry.route.navigation?.visibility === 'optional' ||
    entry.moduleRoute?.navigation?.visibility === 'optional'
  );
}

/** Strips `navigation.visibility === 'optional'` entries (and groups emptied by removing them) from a navigation tree. */
export function stripOptionalRouteItems(
  items: readonly RouteNavigationItem[],
): RouteNavigationItem[] {
  const result: RouteNavigationItem[] = [];
  for (const entry of items) {
    if (isOptionalNavigationItem(entry)) continue;
    const children = stripOptionalRouteItems(entry.children);
    if (!entry.route.componentLoader && children.length === 0) continue;
    result.push(
      children.length === entry.children.length &&
        children.every((child, index) => child === entry.children[index])
        ? entry
        : { ...entry, children },
    );
  }
  return result;
}

/**
 * Drops any nested children whose route key is in `excluded` (such as hidden or explicitly claimed descendants) and,
 * when `excludeOptional` is true, also drops `navigation.visibility === 'optional'` descendants so they appear only
 * when explicitly placed by `item(...)`.
 */
export function pruneExcludedDescendants(
  entry: RouteNavigationItem,
  excluded: ReadonlySet<string>,
  excludeOptional = false,
): RouteNavigationItem {
  if (entry.children.length === 0) return entry;
  let changed = false;
  const children: RouteNavigationItem[] = [];
  for (const child of entry.children) {
    const key = routeKey(child.route);
    if (
      excluded.has(key) ||
      (excludeOptional && isOptionalNavigationItem(child))
    ) {
      changed = true;
      continue;
    }
    const next = pruneExcludedDescendants(child, excluded, excludeOptional);
    if (next !== child) changed = true;
    if (next.route.componentLoader || next.children.length > 0)
      children.push(next);
    else changed = true;
  }
  return changed ? { ...entry, children } : entry;
}

/** Resolves a `MenuTitle` (translation key/string or locale map) into display text for the active language. */
export function resolveMenuTitle(
  title: MenuTitle,
  t: (
    key: string,
    options?: { readonly ns?: string; readonly defaultValue?: string },
  ) => string,
  language: string,
  namespace?: string,
): string {
  if (typeof title === 'string') {
    return namespace
      ? t(title, { ns: namespace, defaultValue: title })
      : t(title, { defaultValue: title });
  }
  const exact = title[language];
  if (typeof exact === 'string' && exact.trim()) return exact;
  const base = language.split('-')[0];
  if (base) {
    for (const [locale, value] of Object.entries(title)) {
      if (
        (locale === base || locale.startsWith(`${base}-`)) &&
        typeof value === 'string' &&
        value.trim()
      )
        return value;
    }
  }
  const english = title['en-US'] ?? title.en;
  if (typeof english === 'string' && english.trim()) return english;
  for (const value of Object.values(title)) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return '';
}

/** Resolves a `MenuIcon` (component or registered name) to a renderable icon component. */
export function resolveMenuIcon(
  icon: MenuIcon | undefined,
  registry?: Readonly<Record<string, AppClientRouteIcon>>,
): AppClientRouteIcon | undefined {
  if (!icon) return undefined;
  if (typeof icon === 'function') return icon;
  return registry?.[icon];
}
