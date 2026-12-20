import type { ComponentType } from 'react';

import { assertVisibility } from './header-actions.js';
import type {
  AppClientContributionSource,
  AppClientNavigationVisibility,
} from './plugins.js';

const USER_MENU_ITEM_NAME_PATTERN = /^[a-z0-9][a-z0-9._-]*$/i;

/** Props handed to a user menu item rendered inside the signed-in account dropdown. */
export interface AppClientUserMenuItemProps {
  /** Closes the account dropdown menu, for example when an item opens a dialog. */
  readonly closeMenu: () => void;
}

/**
 * An entry in the signed-in account dropdown menu, by default below Personal settings and above Language/Theme; the
 * application's `userMenu` configuration may place it elsewhere.
 *
 * The item's `component` may return `null` when unavailable for the current viewer. Provide `overlay` when the item
 * opens a dialog or sheet so the overlay stays mounted outside the dropdown content after the menu closes.
 */
export interface AppClientUserMenuItemDefinition {
  /**
   * The item's name, unique across the application and its plugins. The application hides or replaces an item by it.
   */
  readonly name: string;
  /** Lower values appear higher in the menu; defaults to 0, with ties in registration order. */
  readonly order?: number;
  /** Menu item rendered inside the dropdown menu content. */
  readonly component: ComponentType<AppClientUserMenuItemProps>;
  /**
   * Optional overlay rendered beside the dropdown menu so dialogs survive menu dismissal. The shell mounts it only
   * while the item is part of the resolved account menu.
   */
  readonly overlay?: ComponentType;
  /**
   * `default` (the default) shows the item in the default account menu and in `remaining()`; `optional` shows it only
   * where the application's `userMenu` names it with `userMenuItem(name)`.
   */
  readonly visibility?: AppClientNavigationVisibility;
  /**
   * The page the item opens: `app:<routeName>` for a host application page or a package-qualified ID for a plugin
   * page. Excluding the target page hides the item, and the shell checks page access before rendering it. Unknown IDs
   * and route groups fail during runtime setup.
   */
  readonly routeId?: string;
}

export interface AppClientRegisteredUserMenuItem {
  readonly name: string;
  readonly order: number;
  readonly component: ComponentType<AppClientUserMenuItemProps>;
  readonly overlay?: ComponentType;
  /** Set only for `optional` items; absent means `default`. */
  readonly visibility?: AppClientNavigationVisibility;
  /** The page the item opens, with `app:` expanded to the application's package name. */
  readonly routeId?: string;
  readonly packageName: string;
  readonly source: AppClientContributionSource;
}

/**
 * How the application hides or replaces a registered user menu item by `name`. Only the application declares overrides,
 * and naming an unregistered item is an error.
 */
export type AppClientUserMenuItemOverride =
  | { readonly name: string; readonly hidden: true }
  | {
      readonly name: string;
      readonly hidden?: false;
      readonly component?: ComponentType<AppClientUserMenuItemProps>;
      readonly overlay?: ComponentType;
      readonly order?: number;
    };

export type AppClientUserMenuItems<TOptions = void> =
  | readonly AppClientUserMenuItemDefinition[]
  | ((options: TOptions) => readonly AppClientUserMenuItemDefinition[]);

/** Checks and freezes user menu items, for a plugin's or the application's `userMenuItems`. */
export function defineUserMenuItems(
  items: readonly AppClientUserMenuItemDefinition[],
): readonly AppClientUserMenuItemDefinition[] {
  return Object.freeze(
    items.map((item) => {
      const name = normalizeUserMenuItemName(item.name);
      if (!isComponent(item.component))
        throw new Error(`User menu item "${name}" must define a component.`);
      if (item.overlay !== undefined && !isComponent(item.overlay))
        throw new Error(
          `User menu item "${name}" overlay must be a component.`,
        );
      assertOrder(item.order, name);
      assertVisibility(item.visibility, `User menu item "${name}"`);
      const routeId = item.routeId?.trim();
      if (item.routeId !== undefined && !routeId)
        throw new Error(`User menu item "${name}" routeId must not be empty.`);
      return Object.freeze({ ...item, name, ...(routeId ? { routeId } : {}) });
    }),
  );
}

/** Checks and freezes the application's user menu item overrides. */
export function defineUserMenuItemOverrides(
  overrides: readonly AppClientUserMenuItemOverride[],
): readonly AppClientUserMenuItemOverride[] {
  return Object.freeze(
    overrides.map((override) => {
      const name = normalizeUserMenuItemName(override.name);
      if (override.hidden === true) {
        const {
          name: _name,
          hidden: _hidden,
          ...rest
        } = override as Record<string, unknown>;
        if (Object.keys(rest).length)
          throw new Error(
            `User menu item override "${name}" cannot both hide the item and replace it.`,
          );
      } else {
        if (
          override.component !== undefined &&
          !isComponent(override.component)
        )
          throw new Error(
            `User menu item override "${name}" component must be a component.`,
          );
        if (override.overlay !== undefined && !isComponent(override.overlay))
          throw new Error(
            `User menu item override "${name}" overlay must be a component.`,
          );
        assertOrder(override.order, name);
      }
      return Object.freeze({ ...override, name });
    }),
  );
}

/**
 * The user menu items of the application and its plugins, ordered by `order` with ties in contribution order. Each name
 * may be registered once.
 */
export function resolveUserMenuItems(
  contributions: readonly {
    readonly packageName: string;
    readonly source: AppClientContributionSource;
    readonly userMenuItems?: readonly AppClientUserMenuItemDefinition[];
  }[],
): readonly AppClientRegisteredUserMenuItem[] {
  const host = contributions.find(({ source }) => source === 'application');
  const byName = new Map<string, AppClientRegisteredUserMenuItem>();
  for (const contribution of contributions)
    for (const item of defineUserMenuItems(contribution.userMenuItems ?? [])) {
      const previous = byName.get(item.name);
      if (previous)
        throw new Error(
          `User menu item "${item.name}" from "${contribution.packageName}" is already registered by "${previous.packageName}".`,
        );
      const routeId =
        host && item.routeId?.startsWith('app:')
          ? host.packageName + item.routeId.slice('app'.length)
          : item.routeId;
      byName.set(
        item.name,
        Object.freeze({
          name: item.name,
          order: item.order ?? 0,
          component: item.component,
          ...(item.overlay ? { overlay: item.overlay } : {}),
          ...(item.visibility === 'optional'
            ? { visibility: 'optional' as const }
            : {}),
          ...(routeId ? { routeId } : {}),
          packageName: contribution.packageName,
          source: contribution.source,
        }),
      );
    }
  return sortUserMenuItems([...byName.values()]);
}

/** Applies the application's overrides to the registered user menu items and sorts the result again. */
export function applyUserMenuItemOverrides(
  items: readonly AppClientRegisteredUserMenuItem[],
  overrides: readonly AppClientUserMenuItemOverride[],
): readonly AppClientRegisteredUserMenuItem[] {
  const byName = new Map(items.map((item) => [item.name, item]));
  const seen = new Set<string>();
  for (const override of defineUserMenuItemOverrides(overrides)) {
    if (seen.has(override.name))
      throw new Error(
        `User menu item "${override.name}" is overridden more than once.`,
      );
    seen.add(override.name);
    const item = byName.get(override.name);
    if (!item)
      throw new Error(
        `User menu item override references missing user menu item "${override.name}".`,
      );
    if (override.hidden === true) {
      byName.delete(override.name);
      continue;
    }
    byName.set(
      override.name,
      Object.freeze({
        ...item,
        ...(override.component ? { component: override.component } : {}),
        ...(override.overlay ? { overlay: override.overlay } : {}),
        ...(override.order !== undefined ? { order: override.order } : {}),
      }),
    );
  }
  return sortUserMenuItems(
    items.flatMap((item) => byName.get(item.name) ?? []),
  );
}

function sortUserMenuItems(
  items: readonly AppClientRegisteredUserMenuItem[],
): readonly AppClientRegisteredUserMenuItem[] {
  return Object.freeze(
    [...items].sort((left, right) => left.order - right.order),
  );
}

function normalizeUserMenuItemName(name: unknown): string {
  const normalized = typeof name === 'string' ? name.trim() : '';
  if (!normalized)
    throw new Error('A user menu item must define a non-empty name.');
  if (!USER_MENU_ITEM_NAME_PATTERN.test(normalized))
    throw new Error(
      `User menu item name "${normalized}" contains unsupported characters.`,
    );
  return normalized;
}

function assertOrder(order: unknown, name: string): void {
  if (
    order !== undefined &&
    (typeof order !== 'number' || !Number.isFinite(order))
  )
    throw new Error(`User menu item "${name}" order must be a finite number.`);
}

function isComponent(component: unknown): boolean {
  return (
    typeof component === 'function' ||
    (typeof component === 'object' &&
      component !== null &&
      '$$typeof' in component)
  );
}
