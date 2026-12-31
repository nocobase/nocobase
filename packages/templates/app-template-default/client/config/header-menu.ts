import type {
  HeaderActionsMenuConfig,
  UserMenuConfig,
} from '@nocobase/app-client';

/**
 * Custom layout for the header's right-hand buttons, left of the account menu. Leave `undefined` for the default: every
 * registered action not marked `visibility: 'optional'`, in `order`, then System settings when
 * `client.systemSettings.entry` is `header`.
 *
 * Entries name registered actions (`headerAction(name, { placement? })`), add vertical lines (`divider()`), leave
 * actions out (`hideItems(...)`) and append the rest (`remaining()`). `systemSettings` is a built-in name: with
 * `entry: sidebar` it is optional, so naming it adds System settings to the header as well. Unknown names and actions
 * the viewer may not use are ignored, and the account menu always stays last.
 *
 * Example:
 * ```ts
 * import { divider, headerAction, hideItems, remaining } from '@nocobase/app-client';
 *
 * export const headerActionsMenu: HeaderActionsMenuConfig = [
 *   headerAction('inbox'),
 *   remaining(),
 *   divider(),
 *   headerAction('systemSettings', { placement: 'beforeAccount' }),
 *   hideItems('task-center'),
 * ];
 * ```
 */
export const headerActionsMenu: HeaderActionsMenuConfig = undefined;

/**
 * Custom layout for the account dropdown menu below the signed-in person's name and email. Leave `undefined` for the
 * default: `[userMenuItem('personalSettings'), remaining(), userMenuItem('language'), userMenuItem('theme'), divider(),
 * userMenuItem('signOut')]`.
 *
 * Built-in names are `personalSettings` (only when the application has Personal settings pages), `language`, `theme`
 * and `signOut`; plugins and `client/user-menu.ts` register the others. `userMenuGroup()` adds a titled section, and a
 * `visibility: 'optional'` item appears only where it is named.
 *
 * Example:
 * ```ts
 * import { divider, hideItems, remaining, userMenuGroup, userMenuItem } from '@nocobase/app-client';
 *
 * export const userMenu: UserMenuConfig = [
 *   userMenuItem('personalSettings'),
 *   userMenuGroup({
 *     id: 'agents',
 *     title: { 'en-US': 'Agents', 'zh-CN': '智能体' },
 *     children: [userMenuItem('agents.cli'), userMenuItem('agents.mcp')],
 *   }),
 *   remaining(),
 *   divider(),
 *   userMenuItem('signOut'),
 *   hideItems('theme'),
 * ];
 * ```
 */
export const userMenu: UserMenuConfig = undefined;
