import { USERS_NAMESPACE } from '../namespace.js';
import type { UserScopeTypeDefinition } from './registry.js';
import { RoleEditor, type RoleParams } from './role-editor.js';
import {
  SpecificUsersEditor,
  type SpecificUsersParams,
} from './specific-users-editor.js';

/** Specific people, chosen by name. Matches the server's built-in `users` type. */
export const specificUsersScopeType: UserScopeTypeDefinition<SpecificUsersParams> =
  {
    key: 'users',
    title: 'Specific users',
    titleI18nKey: 'userScopes.types.users',
    titleI18nNs: USERS_NAMESPACE,
    order: -20,
    defaultParams: () => ({ userIds: [] }),
    isComplete: (params) => params.userIds.length > 0,
    Editor: SpecificUsersEditor,
  };

/** Everyone holding one of the chosen roles. Matches the server's built-in `role` type. */
export const roleScopeType: UserScopeTypeDefinition<RoleParams> = {
  key: 'role',
  title: 'Users with a role',
  titleI18nKey: 'userScopes.types.role',
  titleI18nNs: USERS_NAMESPACE,
  order: -10,
  defaultParams: () => ({ scope: '', roles: [] }),
  isComplete: (params) => Boolean(params.scope) && params.roles.length > 0,
  Editor: RoleEditor,
};
