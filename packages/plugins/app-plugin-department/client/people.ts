import { lazy } from 'react';

import type { ApiClient } from '@nocobase/app-client';
import type {
  UserScopeChoice,
  UserScopeDescribeContext,
  UserScopeTypeRegistry,
} from '@nocobase/app-plugin-users/client';

import { DEPARTMENT_NAMESPACE as ns } from './namespace.js';
import {
  createHttpDirectoryClient,
  NAMES_BATCH_LIMIT,
} from './lib/directory.js';
import {
  fromSubject,
  peopleTitle,
  type FixedDepartments,
  type Leaders,
  type Members,
  type Superiors,
} from '../shared/people.js';

// The types are registered at startup, on every page; their editors load when a picker shows one.
const LeadersEditor = lazy(async () => ({
  default: (await import('./people-editors.js')).LeadersEditor,
}));
const MembersEditor = lazy(async () => ({
  default: (await import('./people-editors.js')).MembersEditor,
}));
const PrimaryLeaders = lazy(async () => ({
  default: (await import('./people-editors.js')).PrimaryLeaders,
}));
const SuperiorEditor = lazy(async () => ({
  default: (await import('./people-editors.js')).SuperiorEditor,
}));

type Saved = Partial<Record<string, unknown>>;

function record(params: unknown): params is Saved {
  return !!params && typeof params === 'object' && !Array.isArray(params);
}
const level = (value: unknown, least: number) =>
  Number.isSafeInteger(value) && (value as number) >= least;

/** Parameters naming departments, or the subject's own; each key besides must pass its check when it is set. */
function valid(
  params: unknown,
  rest: Record<string, (value: unknown) => boolean>,
): boolean {
  if (!record(params)) return false;
  const { from, departmentIds, up, ...others } = params;
  const place =
    from === 'subject'
      ? departmentIds === undefined && (up === undefined || level(up, 0))
      : from === undefined &&
        up === undefined &&
        Array.isArray(departmentIds) &&
        departmentIds.every((id) => typeof id === 'string' && id.length > 0);
  return (
    place &&
    Object.entries(others).every(
      ([key, value]) => value === undefined || !!rest[key]?.(value),
    )
  );
}
const validMembers = (params: unknown): params is Members =>
  valid(params, { includeDescendants: (value) => typeof value === 'boolean' });
const validLeaders = (params: unknown): params is Leaders =>
  valid(params, {
    onVacant: (value) =>
      record(params) &&
      params.from === 'subject' &&
      (value === 'ascend' || value === 'stop'),
  });

/** The two ways either type is offered: the subject's department, or chosen ones. */
function choices<T extends Members | Leaders>(
  own: 'members' | 'leaders',
  fixed: 'fixedMembers' | 'fixedLeaders',
  first: T,
): UserScopeChoice<T>[] {
  return [
    {
      ...peopleTitle(own),
      key: 'subject',
      requires: { subject: true },
      defaultParams: () => first,
      matches: (params) => fromSubject(params),
    },
    {
      ...peopleTitle(fixed),
      key: 'fixed',
      defaultParams: () => ({ departmentIds: [] }) as unknown as T,
      matches: (params) => !fromSubject(params),
    },
  ];
}

function describeDepartments(
  { departmentIds }: FixedDepartments,
  kind: 'fixedLeaders' | 'fixedMembers',
  { t, name }: UserScopeDescribeContext,
): string {
  const names = departmentIds.map(name);
  // Until every name is known, or when one cannot be read, it says so in general.
  if (!names.length || names.some((item) => item === undefined))
    return t(`userScopes.${kind}`, { ns });
  return t(`userScopes.describe.${kind}`, {
    ns,
    departments: names.join(t('userScopes.describe.separator', { ns })),
  });
}

async function loadNames(
  api: ApiClient,
  ids: readonly string[],
): Promise<[string, string][]> {
  const client = createHttpDirectoryClient(api);
  const batches: Promise<[string, string][]>[] = [];
  for (let start = 0; start < ids.length; start += NAMES_BATCH_LIMIT)
    batches.push(
      client
        .names(ids.slice(start, start + NAMES_BATCH_LIMIT))
        .then((found) => found.map(({ id, name }) => [id, name])),
    );
  return (await Promise.all(batches)).flat();
}

export function addPeople(registry: UserScopeTypeRegistry): () => void {
  const relative = {
    requires: { subject: true },
    needs: () => ({ subject: true }),
  };
  const byParams = {
    needs: (params: Members | Leaders) =>
      fromSubject(params) ? { subject: true } : {},
    isComplete: (params: Members | Leaders) =>
      fromSubject(params) || params.departmentIds.length > 0,
    loadNames,
  };
  const remove = [
    registry.add<Superiors>({
      ...peopleTitle('subjectSuperiors'),
      ...relative,
      defaultParams: () => ({ level: 1, type: 'department' }),
      validate: (p): p is Superiors =>
        record(p) &&
        typeof p.level === 'number' &&
        (p.type === undefined ||
          p.type === 'direct' ||
          p.type === 'department'),
      isComplete: (p) => level(p.level, 1),
      describe: ({ level, type }, { t, subject }) => {
        const people =
          level === 1
            ? t('userScopes.describe.superior', { ns, subject })
            : t('userScopes.describe.superiorLevel', { ns, subject, level });
        return type === 'direct'
          ? t('userScopes.describe.direct', { ns, people })
          : people;
      },
      Editor: SuperiorEditor,
    }),
    registry.add<Leaders>({
      ...peopleTitle('leaders'),
      ...byParams,
      choices: choices<Leaders>('leaders', 'fixedLeaders', {
        from: 'subject',
        up: 0,
        onVacant: 'ascend',
      }),
      defaultParams: () => ({ departmentIds: [] }),
      validate: validLeaders,
      describe: (params, context) => {
        if (!fromSubject(params))
          return describeDepartments(params, 'fixedLeaders', context);
        const { t, subject } = context;
        const people = params.up
          ? t('userScopes.describe.leadersUp', { ns, subject, up: params.up })
          : t('userScopes.describe.leadersOwn', { ns, subject });
        return params.onVacant === 'stop'
          ? t('userScopes.describe.stop', { ns, people })
          : people;
      },
      Editor: LeadersEditor,
    }),
    registry.add<Members>({
      ...peopleTitle('members'),
      ...byParams,
      choices: choices<Members>('members', 'fixedMembers', {
        from: 'subject',
        up: 0,
        includeDescendants: false,
      }),
      defaultParams: () => ({ departmentIds: [], includeDescendants: false }),
      validate: validMembers,
      describe: (params, context) => {
        const { t, subject } = context;
        const people = !fromSubject(params)
          ? describeDepartments(params, 'fixedMembers', context)
          : params.up
            ? t('userScopes.describe.membersUp', { ns, subject, up: params.up })
            : t('userScopes.describe.membersOwn', { ns, subject });
        return params.includeDescendants
          ? t('userScopes.describe.below', { ns, people })
          : people;
      },
      Editor: MembersEditor,
    }),
    // Offered no longer: "Department leaders" of the subject's own department does the same and more. Published flows
    // still name it, so it keeps its meaning and stays readable.
    registry.add<Record<string, never>>({
      ...peopleTitle('subjectLeaders'),
      ...relative,
      retired: true,
      defaultParams: () => ({}),
      validate: (p): p is Record<string, never> =>
        record(p) && !Object.keys(p).length,
      describe: (_, { t, subject }) =>
        t('userScopes.describe.leadersPrimary', { ns, subject }),
      Editor: PrimaryLeaders,
    }),
  ];
  return () => {
    for (const off of remove) off();
  };
}
