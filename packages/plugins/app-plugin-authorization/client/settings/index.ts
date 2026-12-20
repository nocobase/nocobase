// The Roles and permissions page's extension points. This entry stays light: a rule plugin's client service provider
// imports it at startup, so it holds types, the service token and lazy loaders, never a component.
export {
  AuthorizationSettings,
  AuthorizationTabRegistry,
  type AuthorizationCheckSubject,
  type AuthorizationCheckSubjectPickerProps,
  type AuthorizationContentTab,
  type AuthorizationTabTarget,
  type AuthorizationPageTab,
  type AuthorizationRoleTabProps,
  type AuthorizationRoleTabSummary,
  type AuthorizationRuleTabProps,
  type AuthorizationSettingsOptions,
  tabOwnsSurface,
} from './extensions.js';
export {
  defaultPermissionPageCatalog,
  permissionSettingsMenu,
  type PermissionMenuTitle,
  type PermissionNavigationItem,
  type PermissionPageCatalog,
  type PermissionPageCatalogSource,
  type PermissionSettingsCategory,
  type PermissionSettingsMenuEntry,
} from './page-catalog.js';
// What the role editor lists as page permissions, for an application's check that every page is named.
export {
  pagePermissionResources,
  pagePermissionTitle,
  type PagePermissionTitles,
} from './page-permissions.js';
export type { PermissionWorkspaceSelection } from './workspace-selection.js';
export type {
  PermissionSettingsMenuSlot,
  SettingsMenuResource,
} from './settings-menu-slots.js';
export { DATA_RULES_TAB, PERMISSION_CHECK_TAB, ROLES_TAB } from './tab-keys.js';
export { authorizationSettingsToken } from '../tokens.js';

/** The Default access rules, for the Default access plugin's tab under Data rules. */
export const loadDefaultAccessRules = (): Promise<
  typeof import('./default-access.js')
> => import('./default-access.js');

/** The Sharing rules, for the Sharing rules plugin's tab under Data rules. */
export const loadSharingRules = (): Promise<
  typeof import('./sharing-rules.js')
> => import('./sharing-rules.js');

/** The Restriction rules, for the Restriction rules plugin's tab under Data rules. */
export const loadRestrictionRules = (): Promise<
  typeof import('./restriction-rules.js')
> => import('./restriction-rules.js');

// What a credential such as an API key may do, limited to what the person giving it holds: for the API keys plugin.
export type {
  KeyPermissionCeiling,
  KeyPermissionCeilingAction,
  KeyHiddenObject,
  KeyPermissionEditorProps,
  KeyQuickSettings,
  KeyScopeRecordsProps,
} from './key-permission-editor.js';

/** The permission table of a credential such as an API key, loaded when a page shows it. */
export const loadKeyPermissionEditor = (): Promise<
  typeof import('./key-permission-editor.js')
> => import('./key-permission-editor.js');

/** Quick bar and hidden-permissions summary shared by credential and agent permission editors. */
export const loadKeyPermissionParts = (): Promise<
  typeof import('./key-permission-parts.js')
> => import('./key-permission-parts.js');

/** The role editor's System settings rows (`useSettingsMenuSlots`), for an editor that lists settings by resource. */
export const loadSettingsMenuSlots = (): Promise<
  typeof import('./settings-menu-slots.js')
> => import('./settings-menu-slots.js');

/** Localized labels hook for `PermissionEditor`, loaded lazily by host plugins. */
export const loadPermissionEditorLabels = (): Promise<
  typeof import('./permission-editor-labels.js')
> => import('./permission-editor-labels.js');

/**
 * The role editor's table, people-only tag and lapsed-grant chip, for extension tabs such as Multi-portal and
 * Multi-app, so they look like Business operations.
 */
export const loadPermissionTable = (): Promise<
  typeof import('./permission-table.js')
> => import('./permission-table.js');
