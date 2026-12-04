import type { UserScopeTypeDefinition } from '@nocobase/app-plugin-users/client';

import {
  DepartmentEditor,
  LeaderEditor,
  type DepartmentParams,
  type LeaderParams,
} from '#components/user-scope-editors';

import {
  MAX_LEADER_LEVELS,
  USER_SCOPE_EXAMPLE_TYPES,
} from '../../shared/user-scopes.js';

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Matches the server's `examples.department` type in `server/providers/user-scope-examples.ts`. */
export const departmentScopeType: UserScopeTypeDefinition<DepartmentParams> = {
  key: USER_SCOPE_EXAMPLE_TYPES.department,
  title: 'Department members (example)',
  titleI18nKey: 'userScopeExample.types.department',
  defaultParams: () => ({ departmentIds: [] }),
  // The server's rule: one department unless `multiple`, so the preview never shows what resolution would refuse.
  validate: (params): params is DepartmentParams => {
    const value = params as Partial<DepartmentParams> | null;
    return (
      isStringArray(value?.departmentIds) &&
      (value.multiple === undefined || typeof value.multiple === 'boolean') &&
      (value.multiple === true || value.departmentIds.length <= 1)
    );
  },
  isComplete: (params) => params.departmentIds.length > 0,
  Editor: DepartmentEditor,
};

/** Matches the server's `examples.leaders` type, resolved relative to the person the scope is for. */
export const leaderScopeType: UserScopeTypeDefinition<LeaderParams> = {
  key: USER_SCOPE_EXAMPLE_TYPES.leaders,
  title: 'Leaders above the person (example)',
  titleI18nKey: 'userScopeExample.types.leaders',
  defaultParams: () => ({ levels: 1 }),
  validate: (params): params is LeaderParams => {
    const levels = (params as Partial<LeaderParams> | null)?.levels;
    return (
      typeof levels === 'number' &&
      Number.isInteger(levels) &&
      levels >= 1 &&
      levels <= MAX_LEADER_LEVELS
    );
  },
  Editor: LeaderEditor,
};
