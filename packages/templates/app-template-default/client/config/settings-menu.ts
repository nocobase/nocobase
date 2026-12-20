import type { SettingsMenuConfig } from '@nocobase/app-client';

/**
 * Custom layout for the System settings menu. Leave `undefined` to use the default flat layout where only
 * submenu-marked suites (such as AI) collapse into a submenu.
 *
 * Example:
 * ```ts
 * import {
 *   divider,
 *   group,
 *   item,
 *   remaining,
 *   type SettingsMenuConfig,
 * } from '@nocobase/app-client';
 *
 * export const systemSettingsMenu: SettingsMenuConfig = [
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
