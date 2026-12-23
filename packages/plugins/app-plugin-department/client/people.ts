import { lazy } from 'react';

import type { UserScopeTypeRegistry } from '@nocobase/app-plugin-users/client';
import {
  peopleTitle,
  type Members,
  type Leaders,
  type Superiors,
} from '../shared/people.js';

// The types are registered at startup, on every page; their editors load when a picker shows one.
const MembersEditor = lazy(async () => ({
  default: (await import('./people-editors.js')).MembersEditor,
}));
const Departments = lazy(async () => ({
  default: (await import('./people-editors.js')).Departments,
}));
const SuperiorEditor = lazy(async () => ({
  default: (await import('./people-editors.js')).SuperiorEditor,
}));

function validIds(params: unknown): params is Members {
  return (
    !!params &&
    typeof params === 'object' &&
    'departmentIds' in params &&
    Array.isArray(params.departmentIds) &&
    params.departmentIds.every(
      (id) => typeof id === 'string' && id.length > 0,
    ) &&
    (!('includeDescendants' in params) ||
      typeof params.includeDescendants === 'boolean')
  );
}
export function addPeople(registry: UserScopeTypeRegistry): () => void {
  const relative = {
    requires: { subject: true },
    needs: () => ({ subject: true }),
  };
  const remove = [
    registry.add<Members>({
      ...peopleTitle('members'),
      defaultParams: () => ({ departmentIds: [], includeDescendants: false }),
      validate: validIds,
      isComplete: (p) => p.departmentIds.length > 0,
      Editor: MembersEditor,
    }),
    registry.add<Leaders>({
      ...peopleTitle('leaders'),
      defaultParams: () => ({ departmentIds: [] }),
      validate: validIds,
      isComplete: (p) => p.departmentIds.length > 0,
      Editor: Departments,
    }),
    registry.add<Record<string, never>>({
      ...peopleTitle('subjectLeaders'),
      ...relative,
      defaultParams: () => ({}),
      validate: (p): p is Record<string, never> =>
        !!p &&
        typeof p === 'object' &&
        !Array.isArray(p) &&
        !Object.keys(p).length,
      Editor: () => null,
    }),
    registry.add<Superiors>({
      ...peopleTitle('subjectSuperiors'),
      ...relative,
      defaultParams: () => ({ level: 1, type: 'department' }),
      validate: (p): p is Superiors =>
        !!p &&
        typeof p === 'object' &&
        'level' in p &&
        typeof p.level === 'number' &&
        (!('type' in p) || p.type === 'direct' || p.type === 'department'),
      isComplete: (p) => Number.isSafeInteger(p.level) && p.level > 0,
      Editor: SuperiorEditor,
    }),
  ];
  return () => {
    for (const off of remove) off();
  };
}
