// The plugin's public client surface. The default export is the registration factory an application lists in
// its client/plugins.ts.
export { default } from './plugin.js';
export type { UsersClientOptions } from './plugin.js';
export {
  INVITE_ROUTE_ID,
  USERS_ROUTE_ID,
  USER_CREATE_ROUTE_ID,
  USER_EDIT_ROUTE_ID,
} from './routes.js';
export { UsersClient } from './user-client.js';
export type {
  ResolvedUserScope,
  UserScopeCandidatePage,
  UserScopeCondition,
  UserScopeUser,
  ManagedUser,
  UserRoleScopeOption,
  UserRoleValue,
  UsersOptions,
} from './user-client.js';
export {
  RoleSelection,
  UserForm,
  type UserFormOutletContext,
} from './pages/users/user-form.js';
export {
  UserScopePicker,
  type UserScopePickerProps,
} from './user-scopes/user-scope-picker.js';
export {
  UserScopeTypeRegistry,
  userScopeTypesToken,
  useUserScopeTypeRegistry,
  useUserScopeTypes,
  type UserScopeParamsEditorProps,
  type UserScopeTypeDefinition,
} from './user-scopes/registry.js';
export {
  roleScopeType,
  specificUsersScopeType,
} from './user-scopes/built-in.js';
export { RoleEditor, type RoleParams } from './user-scopes/role-editor.js';
export {
  UserScopeChoiceField,
  type UserScopeChoiceFieldProps,
  type UserScopeChoiceOption,
} from './user-scopes/choice-field.js';
export {
  SpecificUsersEditor,
  type SpecificUsersParams,
} from './user-scopes/specific-users-editor.js';
