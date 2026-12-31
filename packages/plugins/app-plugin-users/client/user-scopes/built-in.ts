import { lazy } from 'react';

import { USERS_NAMESPACE } from '../namespace.js';
import type { UserScopeTypeDefinition } from './registry.js';
import type { RoleParams } from './role-editor.js';
import type { SpecificUsersParams } from './specific-users-editor.js';

// The types are registered at startup, on every page; their editors load when a picker shows one.
const RoleEditor = lazy(async () => ({
  default: (await import('./role-editor.js')).RoleEditor,
}));
const SpecificUsersEditor = lazy(async () => ({
  default: (await import('./specific-users-editor.js')).SpecificUsersEditor,
}));

/** Specific people, chosen by name. Matches the server's built-in `users` type. */
export const specificUsersScopeType: UserScopeTypeDefinition<SpecificUsersParams> =
  {
    key: 'users',
    title: 'Specific users',
    titleI18nKey: 'userScopes.types.users',
    titleI18nNs: USERS_NAMESPACE,
    order: -20,
    defaultParams: () => ({ userIds: [] }),
    validate: (params): params is SpecificUsersParams =>
      isRecord(params) && isStringArray(params.userIds),
    isComplete: (params) => params.userIds.length > 0,
    Editor: SpecificUsersEditor,
  };

/**
 * Everyone holding the chosen role, or one of the chosen roles with `multiple: true`. Matches the server's built-in
 * `role` type: settings saved before `multiple` existed may hold several roles without it and still name them all,
 * while an explicit `multiple: false` with several roles is refused there and shown as invalid here.
 */
export const roleScopeType: UserScopeTypeDefinition<RoleParams> = {
  key: 'role',
  title: 'Users with a role',
  titleI18nKey: 'userScopes.types.role',
  titleI18nNs: USERS_NAMESPACE,
  order: -10,
  defaultParams: () => ({ scope: '', roles: [] }),
  validate: (params): params is RoleParams =>
    isRecord(params) &&
    typeof params.scope === 'string' &&
    isStringArray(params.roles) &&
    (params.multiple === undefined || typeof params.multiple === 'boolean') &&
    (params.multiple !== false || params.roles.length <= 1),
  isComplete: (params) => Boolean(params.scope) && params.roles.length > 0,
  Editor: RoleEditor,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}
