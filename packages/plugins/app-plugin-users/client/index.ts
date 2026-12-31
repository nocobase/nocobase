import { lazy, type LazyExoticComponent, type ReactElement } from 'react';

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
  UserScopePerson,
  UserScopeTraceResult,
  UserScopeTraceStepView,
  UserScopeUser,
  ManagedUser,
  ManagedUserPage,
  CreateUserInput,
  UpdateUserInput,
  ListUsersInput,
  UserRoleOption,
  UserRoleScopeOption,
  UserRoleValue,
  UsersOptions,
  PublicUserInvitation,
  UserInvitation,
  UserInvitationResult,
  InviteUsersInput,
} from './user-client.js';
export { USERS_NAMESPACE } from './namespace.js';
export { useUserPermission } from './pages/users/hooks.js';
export {
  useUsersList,
  type UserRoleFilterChoice,
  type UsersList,
  type UsersListSearch,
  type UsersListTable,
} from './pages/users/use-users-list.js';
export { RefreshButton } from './components/refresh-button.js';
export {
  NewUserButton,
  UserActions,
  UserCard,
  UserCreatedAt,
  UserName,
  UserRoles,
  UserRoleFilter,
  UserSearch,
  UserStatus,
  UserStatusFilter,
  UsersReturnLink,
  UsersTable,
  type UsersTableProps,
} from './pages/users/user-list-components.js';
export {
  InviteUsersButton,
  UserInvitations,
} from './pages/users/user-invitations.js';
export {
  useUserInvitations,
  type UserInvitationsState,
} from './pages/users/use-user-invitations.js';
export {
  useUserForm,
  type NoExtraUserFields,
  type UserFormFieldState,
  type UserFormFrameState,
  type UserFormOptions,
  type UserFormOutletContext,
  type UserOptionsRequest,
  type UserFormRoles,
  type UserFormState,
  type UserFormTextFieldName,
  type UserFormValues,
} from './pages/users/use-user-form.js';
export {
  RoleSelection,
  UserFormFrame,
  UserFormRoleFields,
  UserFormTextField,
  type UserFormTextFieldProps,
} from './pages/users/user-form-components.js';
/**
 * The default New user and Edit user page, loaded when first rendered. The page imports this entry, as an ejectable
 * page does, so it is not imported here: the entry stays free of an import cycle and of the page's module tree. Render
 * it inside a `<Suspense>` boundary, as route pages are.
 */
export const UserForm: LazyExoticComponent<() => ReactElement> = lazy(
  () => import('./pages/users/user-form.js'),
);
export {
  useInvitationPage,
  type InvitationLookup,
  type InvitationPageState,
} from './pages/invitation/use-invitation-page.js';
export {
  InvitationAcceptForm,
  InvitationLanguageSelect,
  InvitationLoginLink,
  InvitationProblem,
  InvitationSignInAgain,
} from './pages/invitation/invitation-components.js';
export type {
  UserScopeCapabilities,
  UserScopeNeeds,
  UserScopeText,
} from '../shared/user-scope.js';
export {
  UserScopeTrace,
  type UserScopeTraceProps,
} from './user-scopes/trace.js';
export { useUserScopeDescriber } from './user-scopes/describe.js';
export {
  UserScopePicker,
  type UserScopePickerProps,
} from './user-scopes/user-scope-picker.js';
export {
  UserScopeTypeRegistry,
  userScopeTypesToken,
  useUserScopeTypeRegistry,
  useUserScopeTypes,
  type UserScopeScene,
  type UserScopeParamsEditorProps,
  type UserScopeTypeDefinition,
  type UserScopeChoice,
  type UserScopeDescribeContext,
  type UserScopeGroup,
  type UserScopeGroupKey,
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
