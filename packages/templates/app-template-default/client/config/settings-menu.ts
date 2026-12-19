import type { SettingsMenuConfig } from '@nocobase/app-client';

export {
  buildDefaultSettingsMenu,
  divider,
  firstSettingsMenuPage,
  group,
  hide,
  item,
  normalizeSettingsMenu,
  remaining,
  resolveSettingsMenu,
  submenu,
  type MenuIcon,
  type MenuTitle,
  type SettingsMenuBuildContext,
  type SettingsMenuBuilder,
  type SettingsMenuConfig,
  type SettingsMenuDividerNode,
  type SettingsMenuDividerSpec,
  type SettingsMenuEntry,
  type SettingsMenuGroupNode,
  type SettingsMenuGroupSpec,
  type SettingsMenuHideSpec,
  type SettingsMenuItemNode,
  type SettingsMenuItemOptions,
  type SettingsMenuItemSpec,
  type SettingsMenuNode,
  type SettingsMenuRemainingSpec,
  type SettingsMenuSubmenuNode,
  type SettingsMenuSubmenuSpec,
} from '@nocobase/app-client';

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
