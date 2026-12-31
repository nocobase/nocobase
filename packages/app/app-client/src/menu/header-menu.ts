import type { AppClientRegisteredHeaderAction } from '../header-actions.js';
import type { AppClientRegisteredUserMenuItem } from '../user-menu-items.js';
import {
  divider,
  remaining,
  type MenuDividerSpec,
  type MenuRemainingSpec,
  type MenuTitle,
} from './primitives.js';

/**
 * Composes the header's right-hand buttons and the account dropdown menu from the actions and items the application
 * and its plugins register, by name. Every entry is plain JSON, so a configuration can be stored or edited as data.
 *
 * Both menus follow the same rules: an unknown name, or one the viewer may not use, is ignored; a name placed twice
 * appears where it is first placed; `hideItems()` wins over explicit placement and `remaining()`; an item with
 * `visibility: 'optional'` appears only where it is named; empty groups and leading, trailing and repeated dividers are
 * dropped.
 */

type HeaderActionPlacement = 'auto' | 'beforeAccount';

/** Places a registered header action by name; `placement` replaces the action's own placement. */
export interface HeaderActionSpec {
  readonly kind: 'item';
  readonly name: string;
  readonly placement?: HeaderActionPlacement;
}

/** Places a registered account menu item by name. */
export interface UserMenuItemSpec {
  readonly kind: 'item';
  readonly name: string;
}

/** Leaves the named header actions or account menu items out, including from `remaining()`. */
export interface MenuHideItemsSpec {
  readonly kind: 'hide';
  readonly names: readonly string[];
}

/** A titled section of the account menu, rendered as a dropdown menu group with a label. */
export interface UserMenuGroupSpec {
  readonly kind: 'group';
  readonly id: string;
  readonly title: MenuTitle;
  /** Translation namespace for a string `title`; locale maps need none. */
  readonly titleNamespace?: string;
  readonly children: readonly UserMenuGroupChildEntry[];
}

export type HeaderActionsMenuEntry =
  HeaderActionSpec | MenuDividerSpec | MenuHideItemsSpec | MenuRemainingSpec;

export type UserMenuGroupChildEntry =
  UserMenuItemSpec | MenuDividerSpec | MenuHideItemsSpec | MenuRemainingSpec;

export type UserMenuEntry = UserMenuGroupChildEntry | UserMenuGroupSpec;

export interface HeaderActionsMenuItemNode {
  readonly kind: 'item';
  readonly id: string;
  /** The action, with a placement given by `headerAction(name, { placement })` applied. */
  readonly action: AppClientRegisteredHeaderAction;
}

export interface HeaderActionsMenuDividerNode {
  readonly kind: 'divider';
  readonly id: string;
}

export type HeaderActionsMenuNode =
  HeaderActionsMenuItemNode | HeaderActionsMenuDividerNode;

export interface UserMenuItemNode {
  readonly kind: 'item';
  readonly id: string;
  readonly item: AppClientRegisteredUserMenuItem;
}

export interface UserMenuDividerNode {
  readonly kind: 'divider';
  readonly id: string;
}

export interface UserMenuGroupNode {
  readonly kind: 'group';
  readonly id: string;
  readonly title: MenuTitle;
  readonly titleNamespace?: string;
  readonly children: readonly (UserMenuItemNode | UserMenuDividerNode)[];
}

export type UserMenuNode =
  UserMenuItemNode | UserMenuDividerNode | UserMenuGroupNode;

export interface HeaderActionsMenuBuildContext {
  /** The header actions the viewer may use, in header order, including `optional` ones. */
  readonly actions: readonly AppClientRegisteredHeaderAction[];
  /** The header the application shows without a configuration. */
  readonly defaults: readonly HeaderActionsMenuNode[];
}

export interface UserMenuBuildContext {
  /** The account menu items the viewer may use, built-in and registered, including `optional` ones. */
  readonly items: readonly AppClientRegisteredUserMenuItem[];
  /** The account menu the application shows without a configuration. */
  readonly defaults: readonly UserMenuNode[];
}

/** `undefined` keeps the default header; `[]` shows no header actions. */
export type HeaderActionsMenuConfig =
  | readonly HeaderActionsMenuEntry[]
  | ((
      context: HeaderActionsMenuBuildContext,
    ) => readonly HeaderActionsMenuEntry[])
  | undefined;

/** `undefined` keeps the default account menu; `[]` leaves only the identity at its top. */
export type UserMenuConfig =
  | readonly UserMenuEntry[]
  | ((context: UserMenuBuildContext) => readonly UserMenuEntry[])
  | undefined;

/** Places a registered header action by name, optionally replacing its placement. */
export function headerAction(
  name: string,
  options?: { readonly placement?: HeaderActionPlacement },
): HeaderActionSpec {
  return {
    kind: 'item',
    name,
    ...(options?.placement === undefined
      ? {}
      : { placement: options.placement }),
  };
}

/** Places a built-in or registered account menu item by name. */
export function userMenuItem(name: string): UserMenuItemSpec {
  return { kind: 'item', name };
}

/** A titled section of the account menu. */
export function userMenuGroup(
  options: Omit<UserMenuGroupSpec, 'kind'>,
): UserMenuGroupSpec {
  return { kind: 'group', ...options };
}

/**
 * Leaves header actions or account menu items out by name, including from `remaining()`. Hiding an entry only changes
 * the menu; the page it opens keeps its own access checks.
 */
export function hideItems(
  ...names: readonly (string | readonly string[])[]
): MenuHideItemsSpec {
  const flat: string[] = [];
  for (const entry of names) {
    if (typeof entry === 'string') flat.push(entry);
    else flat.push(...entry);
  }
  return { kind: 'hide', names: flat };
}

/**
 * The account menu without a configuration: Personal settings, then the items plugins and the application register,
 * Language and Theme, a divider and Sign out.
 */
export const DEFAULT_USER_MENU: readonly UserMenuEntry[] = Object.freeze([
  userMenuItem('personalSettings'),
  remaining(),
  userMenuItem('language'),
  userMenuItem('theme'),
  divider(),
  userMenuItem('signOut'),
]);

/** The default header: every action that is not `optional`, in header order. */
export function buildDefaultHeaderActionsMenu(
  actions: readonly AppClientRegisteredHeaderAction[],
): HeaderActionsMenuNode[] {
  return resolveNamedMenu(actions, [remaining()], 0).map(toHeaderNode);
}

/**
 * The header actions to show, in order with dividers: `config` applied to the actions the viewer may use. `undefined`
 * keeps the default header.
 */
export function resolveHeaderActionsMenu(
  actions: readonly AppClientRegisteredHeaderAction[],
  config?: HeaderActionsMenuConfig,
): HeaderActionsMenuNode[] {
  const defaults = buildDefaultHeaderActionsMenu(actions);
  if (config === undefined) return defaults;
  const entries =
    typeof config === 'function' ? config({ actions, defaults }) : config;
  return resolveNamedMenu(actions, entries, 0).map(toHeaderNode);
}

/** The actions of a resolved header, in order, without its dividers. */
export function collectHeaderActionItems(
  nodes: readonly HeaderActionsMenuNode[],
): AppClientRegisteredHeaderAction[] {
  return nodes.flatMap((node) => (node.kind === 'item' ? [node.action] : []));
}

/** The default account menu over the built-in and registered items the viewer may use. */
export function buildDefaultUserMenu(
  items: readonly AppClientRegisteredUserMenuItem[],
): UserMenuNode[] {
  return resolveNamedMenu(items, DEFAULT_USER_MENU, 1).map(toUserMenuNode);
}

/**
 * The account menu to show, below its identity heading: `config` applied to the built-in and registered items the viewer
 * may use. `undefined` keeps the default account menu.
 */
export function resolveUserMenu(
  items: readonly AppClientRegisteredUserMenuItem[],
  config?: UserMenuConfig,
): UserMenuNode[] {
  const defaults = buildDefaultUserMenu(items);
  if (config === undefined) return defaults;
  const entries =
    typeof config === 'function' ? config({ items, defaults }) : config;
  return resolveNamedMenu(items, entries, 1).map(toUserMenuNode);
}

/** The items of a resolved account menu, groups included, in order. */
export function collectUserMenuItems(
  nodes: readonly UserMenuNode[],
): AppClientRegisteredUserMenuItem[] {
  return nodes.flatMap((node) =>
    node.kind === 'item'
      ? [node.item]
      : node.kind === 'group'
        ? collectUserMenuItems(node.children)
        : [],
  );
}

interface NamedEntry {
  readonly name: string;
  readonly visibility?: string;
}

type ResolvedNode<T> =
  | {
      readonly kind: 'item';
      readonly entry: T;
      readonly placement?: HeaderActionPlacement;
    }
  | { readonly kind: 'divider'; readonly id: string }
  | {
      readonly kind: 'group';
      readonly spec: UserMenuGroupSpec;
      readonly children: readonly ResolvedNode<T>[];
    };

type AnyEntry = HeaderActionsMenuEntry | UserMenuEntry;

/** `groupDepth` is how deep groups may nest: 0 for the header, 1 for the account menu; deeper groups are ignored. */
function resolveNamedMenu<T extends NamedEntry>(
  catalog: readonly T[],
  entries: readonly AnyEntry[],
  groupDepth: number,
): ResolvedNode<T>[] {
  const byName = new Map<string, T>();
  for (const entry of catalog)
    if (!byName.has(entry.name)) byName.set(entry.name, entry);

  // Pass 1: hidden and placed names, so `hideItems()` and `remaining()` work wherever they appear.
  const hidden = new Set<string>();
  const placed = new Set<string>();
  const collect = (specs: readonly AnyEntry[]): void => {
    for (const spec of specs) {
      if (spec.kind === 'item') placed.add(spec.name);
      else if (spec.kind === 'hide')
        for (const name of spec.names) hidden.add(name);
      else if (spec.kind === 'group') collect(spec.children);
    }
  };
  collect(entries);

  // Pass 2: each name at most once, where it is first placed.
  const emitted = new Set<string>();
  let dividers = 0;
  const materialize = (
    specs: readonly AnyEntry[],
    depth: number,
  ): ResolvedNode<T>[] => {
    const nodes: ResolvedNode<T>[] = [];
    for (const spec of specs) {
      if (spec.kind === 'item') {
        const entry = byName.get(spec.name);
        if (!entry || hidden.has(spec.name) || emitted.has(spec.name)) continue;
        emitted.add(spec.name);
        nodes.push({
          kind: 'item',
          entry,
          ...('placement' in spec && spec.placement !== undefined
            ? { placement: spec.placement }
            : {}),
        });
      } else if (spec.kind === 'remaining') {
        for (const entry of catalog) {
          if (
            entry.visibility === 'optional' ||
            hidden.has(entry.name) ||
            placed.has(entry.name) ||
            emitted.has(entry.name)
          )
            continue;
          emitted.add(entry.name);
          nodes.push({ kind: 'item', entry });
        }
      } else if (spec.kind === 'divider') {
        dividers += 1;
        nodes.push({ kind: 'divider', id: spec.id ?? `divider-${dividers}` });
      } else if (spec.kind === 'group' && depth < groupDepth) {
        nodes.push({
          kind: 'group',
          spec,
          children: materialize(spec.children, depth + 1),
        });
      }
    }
    return nodes;
  };
  return normalizeNamedMenu(materialize(entries, 0));
}

function normalizeNamedMenu<T>(
  nodes: readonly ResolvedNode<T>[],
): ResolvedNode<T>[] {
  const cleaned: ResolvedNode<T>[] = [];
  for (const node of nodes) {
    if (node.kind === 'divider') {
      if (cleaned.length > 0 && cleaned.at(-1)?.kind !== 'divider')
        cleaned.push(node);
      continue;
    }
    if (node.kind === 'group') {
      const children = normalizeNamedMenu(node.children);
      if (children.length > 0) cleaned.push({ ...node, children });
      continue;
    }
    cleaned.push(node);
  }
  while (cleaned.at(-1)?.kind === 'divider') cleaned.pop();
  return cleaned;
}

function toHeaderNode(
  node: ResolvedNode<AppClientRegisteredHeaderAction>,
): HeaderActionsMenuNode {
  if (node.kind === 'divider') return { kind: 'divider', id: node.id };
  // Groups never resolve in the header (`groupDepth` 0).
  if (node.kind === 'group') throw new Error('Unexpected header group.');
  const { entry, placement } = node;
  return {
    kind: 'item',
    id: entry.name,
    action:
      placement === undefined || placement === entry.placement
        ? entry
        : Object.freeze({ ...entry, placement }),
  };
}

function toUserMenuNode(
  node: ResolvedNode<AppClientRegisteredUserMenuItem>,
): UserMenuNode {
  if (node.kind === 'divider') return { kind: 'divider', id: node.id };
  if (node.kind === 'item')
    return { kind: 'item', id: node.entry.name, item: node.entry };
  const { spec } = node;
  return {
    kind: 'group',
    id: spec.id,
    title: spec.title,
    ...(spec.titleNamespace === undefined
      ? {}
      : { titleNamespace: spec.titleNamespace }),
    children: node.children.map((child) => {
      const converted = toUserMenuNode(child);
      // Groups resolve one level deep only (`groupDepth` 1).
      if (converted.kind === 'group')
        throw new Error('Unexpected nested group.');
      return converted;
    }),
  };
}
