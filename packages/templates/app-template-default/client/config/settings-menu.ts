import type { AppClientRouteIcon } from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';

import {
  routeKey,
  type RouteNavigationItem,
} from '../routing/route-navigation.js';

/** A single clickable settings page entry in the settings menu. */
export interface SettingsMenuItemNode {
  readonly kind: 'item';
  readonly id: string;
  readonly item: RouteNavigationItem;
}

/** A collapsible submenu row with its icon and an indented list of child entries. */
export interface SettingsMenuSubmenuNode {
  readonly kind: 'submenu';
  readonly id: string;
  readonly title: string;
  readonly titleNamespace?: string;
  readonly icon?: AppClientRouteIcon;
  readonly defaultOpen?: boolean;
  /** Underlying category or submenu route when built from registered routes. */
  readonly route?: AppClientRegisteredRoute;
  readonly children: readonly SettingsMenuNode[];
}

/** A titled section grouping entries under a heading, static by default or collapsible when asked. */
export interface SettingsMenuGroupNode {
  readonly kind: 'group';
  readonly id: string;
  readonly title: string;
  readonly titleNamespace?: string;
  readonly collapsible?: boolean;
  readonly defaultOpen?: boolean;
  readonly children: readonly SettingsMenuNode[];
}

/** A visual separator line between adjacent sections or entries. */
export interface SettingsMenuDividerNode {
  readonly kind: 'divider';
  readonly id: string;
}

export type SettingsMenuNode =
  | SettingsMenuItemNode
  | SettingsMenuSubmenuNode
  | SettingsMenuGroupNode
  | SettingsMenuDividerNode;

export interface SettingsMenuItemOptions {
  /** When referencing a submenu-marked category (such as `'ai'`), flatten its entries into the current level instead of keeping the submenu wrapper. */
  readonly flatten?: boolean;
  /** When referencing a submenu-marked category, override whether it starts expanded (`true`) or collapsed (`false`). */
  readonly defaultOpen?: boolean;
}

export interface SettingsMenuItemSpec extends SettingsMenuItemOptions {
  readonly kind: 'item';
  /** Route `id`, `name`, or full route key of a settings page or category/submenu. */
  readonly route: string;
}

export interface SettingsMenuSubmenuSpec {
  readonly kind: 'submenu';
  readonly id: string;
  readonly title: string;
  readonly titleNamespace?: string;
  readonly icon?: AppClientRouteIcon;
  readonly defaultOpen?: boolean;
  readonly children: readonly SettingsMenuEntry[];
}

export interface SettingsMenuGroupSpec {
  readonly kind: 'group';
  readonly id: string;
  readonly title: string;
  readonly titleNamespace?: string;
  readonly collapsible?: boolean;
  readonly defaultOpen?: boolean;
  readonly children: readonly SettingsMenuEntry[];
}

export interface SettingsMenuDividerSpec {
  readonly kind: 'divider';
  readonly id?: string;
}

export interface SettingsMenuRemainingSpec {
  readonly kind: 'remaining';
}

export type SettingsMenuEntry =
  | SettingsMenuItemSpec
  | SettingsMenuSubmenuSpec
  | SettingsMenuGroupSpec
  | SettingsMenuDividerSpec
  | SettingsMenuRemainingSpec;

export interface SettingsMenuBuildContext {
  /** Permission-filtered settings categories from `buildSettingsNavigation` or `buildPersonalSettingsNavigation`. */
  readonly categories: readonly RouteNavigationItem[];
  /** Default resolved menu nodes before application-level customization. */
  readonly defaults: readonly SettingsMenuNode[];
}

export type SettingsMenuBuilder = (
  context: SettingsMenuBuildContext,
) => readonly SettingsMenuEntry[];

/** Reference a registered settings page or category/submenu by route `id`, `name`, or route key. */
export function item(
  route: string,
  options?: SettingsMenuItemOptions,
): SettingsMenuItemSpec {
  return { kind: 'item', route, ...options };
}

/** Compose a collapsible submenu row (collapsed by default unless `defaultOpen: true`). */
export function submenu(
  options: Omit<SettingsMenuSubmenuSpec, 'kind'>,
): SettingsMenuSubmenuSpec {
  return { kind: 'submenu', ...options };
}

/** Compose a titled group section (static by default; set `collapsible: true` to fold). */
export function group(
  options: Omit<SettingsMenuGroupSpec, 'kind'>,
): SettingsMenuGroupSpec {
  return { kind: 'group', ...options };
}

/** Insert a separator between adjacent entries or sections; leading, trailing and duplicate dividers are trimmed. */
export function divider(id?: string): SettingsMenuDividerSpec {
  return { kind: 'divider', ...(id === undefined ? {} : { id }) };
}

/** Append all remaining permission-visible entries and submenus not placed explicitly. */
export function remaining(): SettingsMenuRemainingSpec {
  return { kind: 'remaining' };
}

/**
 * Layout of the System settings menu: four blocks split by dividers, then whatever no block names.
 *
 * 1. Accounts, organization and security: Users first, so `/settings` opens it, then the Organization submenu when that
 *    plugin is installed, then the rest of Accounts and permissions.
 * 2. AI, messages and automation: the AI submenu (MCP included), then Messages, then Workflows and automation.
 * 3. Data and files.
 * 4. Application and system: Application & appearance, Plugins, Deployment management when installed, then the rest of
 *    System.
 *
 * `remaining()` keeps the application's own categories and `other` visible after the last divider. Entries the viewer
 * may not open are filtered out before this runs, and an empty block leaves no leading, trailing or double divider.
 * Pages are named by route id and categories by route name, so a page or category of another package with the same
 * short name cannot take their place. Return a different list to rearrange the menu, or `undefined` for the flat
 * layout in category order, where only submenu-marked categories (such as AI) fold.
 */
export const systemSettingsMenu: SettingsMenuBuilder | undefined = () => [
  item('@nocobase/app-plugin-users:settingsUsers'),
  item('systemSettings.organization'),
  item('systemSettings.account'),
  divider('ai-messages-automation'),
  item('systemSettings.ai'),
  item('systemSettings.messages'),
  item('systemSettings.automation'),
  divider('data'),
  item('systemSettings.data'),
  divider('application-system'),
  item('systemSettings.application'),
  item('@nocobase/app-plugin-foundation:plugins'),
  item('systemSettings.deploymentManagement'),
  item('systemSettings.system'),
  divider('remaining'),
  remaining(),
];

/** Custom layout for the Personal settings menu (page and dialog alike). Leave `undefined` for the default flat list. */
export const personalSettingsMenu: SettingsMenuBuilder | undefined = undefined;

/**
 * Default settings menu: categories marked `submenu: true` (such as the built-in AI category) become default-collapsed
 * `submenu` nodes; all other categories flatten directly into top-level `item` nodes in route order.
 */
export function buildDefaultSettingsMenu(
  categories: readonly RouteNavigationItem[],
): SettingsMenuNode[] {
  const nodes: SettingsMenuNode[] = [];
  for (const category of categories) {
    if (category.children.length === 0) continue;
    if (category.route.submenu) {
      nodes.push({
        kind: 'submenu',
        id: routeKey(category.route),
        title: category.route.navigation?.title ?? category.route.name,
        titleNamespace: category.route.packageName,
        icon: category.route.navigation?.icon,
        defaultOpen: category.route.defaultOpen ?? false,
        route: category.route,
        children: category.children.map(toItemNode),
      });
    } else {
      for (const child of category.children) nodes.push(toItemNode(child));
    }
  }
  return normalizeSettingsMenu(nodes);
}

/**
 * Resolves the settings menu for a surface: applies the optional `builder` over the permission-filtered categories,
 * supporting `item`, `submenu`, `group`, `divider` and `remaining`, then strips empty containers and orphan dividers.
 */
export function resolveSettingsMenu(
  categories: readonly RouteNavigationItem[],
  builder?: SettingsMenuBuilder,
): SettingsMenuNode[] {
  const defaults = buildDefaultSettingsMenu(categories);
  if (!builder) return defaults;

  const lookup = buildLookup(categories);
  const entries = builder({ categories, defaults });

  // Pass 1: collect all leaf route keys claimed explicitly so `remaining()` can appear anywhere in the menu.
  const claimed = new Set<string>();
  const collectClaimed = (specs: readonly SettingsMenuEntry[]): void => {
    for (const spec of specs) {
      if (spec.kind === 'item') {
        const match = lookup.resolve(spec.route);
        if (match?.kind === 'item') claimed.add(routeKey(match.item.route));
        else if (match?.kind === 'category')
          for (const child of match.category.children)
            claimed.add(routeKey(child.route));
      } else if (spec.kind === 'submenu' || spec.kind === 'group') {
        collectClaimed(spec.children);
      }
    }
  };
  collectClaimed(entries);

  // Pass 2: materialize entries into render nodes without duplicating any leaf item.
  const emitted = new Set<string>();
  let dividerSeq = 0;

  const takeItem = (
    entry: RouteNavigationItem,
  ): SettingsMenuItemNode | null => {
    const key = routeKey(entry.route);
    if (emitted.has(key)) return null;
    emitted.add(key);
    return toItemNode(entry);
  };

  const materialize = (
    specs: readonly SettingsMenuEntry[],
  ): SettingsMenuNode[] => {
    const out: SettingsMenuNode[] = [];
    for (const spec of specs) {
      if (spec.kind === 'divider') {
        dividerSeq += 1;
        out.push({ kind: 'divider', id: spec.id ?? `divider:${dividerSeq}` });
        continue;
      }
      if (spec.kind === 'item') {
        const match = lookup.resolve(spec.route);
        if (!match) continue;
        if (match.kind === 'item') {
          const node = takeItem(match.item);
          if (node) out.push(node);
        } else {
          const children = match.category.children
            .map(takeItem)
            .filter((node): node is SettingsMenuItemNode => node !== null);
          if (children.length === 0) continue;
          if (match.category.route.submenu && !spec.flatten) {
            out.push({
              kind: 'submenu',
              id: routeKey(match.category.route),
              title:
                match.category.route.navigation?.title ??
                match.category.route.name,
              titleNamespace: match.category.route.packageName,
              icon: match.category.route.navigation?.icon,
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
      // `remaining`: emit unreferenced default items/submenus in their original route order.
      for (const node of defaults) {
        if (node.kind === 'item') {
          const key = routeKey(node.item.route);
          if (claimed.has(key) || emitted.has(key)) continue;
          emitted.add(key);
          out.push(node);
        } else if (node.kind === 'submenu') {
          const remainingChildren = collectRemainingSubtree(
            node.children,
            claimed,
            emitted,
          );
          if (remainingChildren.length > 0)
            out.push({ ...node, children: remainingChildren });
        }
      }
    }
    return out;
  };

  return normalizeSettingsMenu(materialize(entries));
}

/** The first clickable page in a resolved settings menu, used as the `/settings` and `/me` landing target. */
export function firstSettingsMenuPage(
  nodes: readonly SettingsMenuNode[],
): AppClientRegisteredRoute | undefined {
  for (const node of nodes) {
    if (node.kind === 'item') return node.item.route;
    if (node.kind === 'submenu' || node.kind === 'group') {
      const nested = firstSettingsMenuPage(node.children);
      if (nested) return nested;
    }
  }
  return undefined;
}

/**
 * Strips empty `submenu` and `group` containers and removes leading, trailing, and consecutive `divider` nodes so
 * permission filtering or search never leaves broken headings or double lines behind.
 */
export function normalizeSettingsMenu(
  nodes: readonly SettingsMenuNode[],
): SettingsMenuNode[] {
  const cleaned: SettingsMenuNode[] = [];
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
    const children = normalizeSettingsMenu(node.children);
    if (children.length === 0) continue;
    cleaned.push({ ...node, children });
  }
  while (cleaned.at(-1)?.kind === 'divider') cleaned.pop();
  return cleaned;
}

function toItemNode(entry: RouteNavigationItem): SettingsMenuItemNode {
  return { kind: 'item', id: routeKey(entry.route), item: entry };
}

function collectRemainingSubtree(
  nodes: readonly SettingsMenuNode[],
  claimed: ReadonlySet<string>,
  emitted: Set<string>,
): SettingsMenuNode[] {
  const result: SettingsMenuNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'item') {
      const key = routeKey(node.item.route);
      if (claimed.has(key) || emitted.has(key)) continue;
      emitted.add(key);
      result.push(node);
    } else if (node.kind === 'submenu' || node.kind === 'group') {
      const children = collectRemainingSubtree(node.children, claimed, emitted);
      if (children.length > 0) result.push({ ...node, children });
    }
  }
  return result;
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
