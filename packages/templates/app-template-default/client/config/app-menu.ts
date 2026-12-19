import type { AppMenuConfig } from '@nocobase/app-client';

export {
  buildDefaultAppMenu,
  divider,
  firstAppMenuPage,
  group,
  hide,
  isPromotedSettingsPath,
  item,
  promotedSettingsItems,
  promotedSettingsRouteKeys,
  remaining,
  resolveAppMenu,
  submenu,
  type AppMenuBuildContext,
  type AppMenuBuilder,
  type AppMenuConfig,
  type AppMenuDividerNode,
  type AppMenuDividerSpec,
  type AppMenuEntry,
  type AppMenuGroupNode,
  type AppMenuGroupSpec,
  type AppMenuHideSpec,
  type AppMenuItemNode,
  type AppMenuItemOptions,
  type AppMenuItemSpec,
  type AppMenuNode,
  type AppMenuRemainingSpec,
  type AppMenuSubmenuNode,
  type AppMenuSubmenuSpec,
  type MenuIcon,
  type MenuTitle,
} from '@nocobase/app-client';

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
