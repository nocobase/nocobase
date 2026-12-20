import type { AppMenuConfig, SidebarMenusConfig } from '@nocobase/app-client';

/**
 * Custom layout for the main application sidebar menu. Leave `undefined` to use the default navigation built from
 * registered application routes (omitting routes marked `navigation.visibility: 'optional'`).
 *
 * Built-in optional pages (such as Agent conversations or Inbox), workspace pages (such as Mail or Approvals), and
 * System settings pages (such as Schedules or Organization) can be freely composed here alongside application business
 * pages. A System settings page placed in `appMenu` opens inside the main application sidebar without switching into
 * the Settings sidebar.
 *
 * Example:
 * ```ts
 * import {
 *   divider,
 *   group,
 *   hide,
 *   item,
 *   remaining,
 *   type AppMenuConfig,
 * } from '@nocobase/app-client';
 *
 * export const appMenu: AppMenuConfig = [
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
 * Menus of independent route sidebars: a route declaring `sidebar` in `defineAppRoutes()` (like System settings, with
 * Back above its own menu) shows its children there instead of in the main menu, where it stays one entry. Key each
 * entry by the route's ID (an application route may use its name) and arrange its own subtree with the same primitives
 * as `appMenu`, or give `false` to turn that sidebar off and keep the route with its children in the main sidebar.
 * Leave `undefined` for the default menus, which omit routes marked `navigation.visibility: 'optional'`.
 *
 * Example:
 * ```ts
 * import {
 *   hide,
 *   item,
 *   remaining,
 *   type SidebarMenusConfig,
 * } from '@nocobase/app-client';
 *
 * export const sidebarMenus: SidebarMenusConfig = {
 *   '@nocobase/app-plugin-approvals:approvals': [
 *     item('@nocobase/app-plugin-approvals:approvals-pending'),
 *     item('@nocobase/app-plugin-approvals:approvals-mine', {
 *       title: { 'en-US': 'My requests', 'zh-CN': '我的申请' },
 *     }),
 *     hide('@nocobase/app-plugin-approvals:approvals-cc'),
 *     remaining(),
 *   ],
 *   // Keep a module in the main sidebar instead of switching to its own:
 *   // projects: false,
 * };
 * ```
 */
export const sidebarMenus: SidebarMenusConfig | undefined = undefined;
