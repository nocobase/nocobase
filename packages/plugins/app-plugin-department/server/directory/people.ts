import {
  declareUserScope,
  UserScopeError,
  type UserScopeDeclaration,
  type UserScopeService,
  type UserScopeResolution as Resolution,
  type UserScopeResolveContext as Context,
  type UserScopeText as Text,
  type UserScopeTraceStep as Step,
} from '@nocobase/app-plugin-users/server';
import type { DatabaseConnection } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import {
  leadersParams,
  membersParams,
  subjectLeadersParams,
  superiorsParams,
} from '../../shared/people-params.js';
import {
  fromSubject,
  peopleTitle,
  type Leaders,
  type Members,
  type SubjectDepartment,
  type Superiors,
} from '../../shared/people.js';
import type { DepartmentQueryService, DepartmentSummary } from '../tokens.js';

const TRACE = {
  up: 'Parent department, level {{up}}: {{department}}',
  level: 'Superior, level {{level}}',
  directSuperior: 'Direct superior',
  vacant: 'no leader',
  self: 'leads it in person',
  below: 'including subdepartments',
  noPrimary: 'No primary department',
  beyondRoot: 'No parent department at level {{up}}',
  noSuperior: 'none',
  byDepartment: 'no direct superior set, found by department',
} as const;

function trace(
  key: keyof typeof TRACE,
  values: Record<string, string | number> = {},
): Text {
  return {
    text: TRACE[key].replace(/\{\{(\w+)\}\}/gu, (_, name: string) =>
      String(values[name]),
    ),
    i18nKey: 'peopleTrace.' + key,
    i18nNs: '@nocobase/app-plugin-department',
    values,
  };
}
const at = (up: number, { name: department }: DepartmentSummary): Text =>
  up ? trace('up', { up, department }) : { text: department };

const membersType: UserScopeDeclaration<Members> = {
  ...peopleTitle('members'),
  params: membersParams,
  needs: (params) => (fromSubject(params) ? { subject: true } : {}),
};
const leadersType: UserScopeDeclaration<Leaders> = {
  ...peopleTitle('leaders'),
  params: leadersParams,
  needs: (params) => (fromSubject(params) ? { subject: true } : {}),
};
const subjectLeadersType: UserScopeDeclaration<Record<string, never>> = {
  ...peopleTitle('subjectLeaders'),
  params: subjectLeadersParams,
  needs: () => ({ subject: true }),
};
const subjectSuperiorsType: UserScopeDeclaration<Superiors> = {
  ...peopleTitle('subjectSuperiors'),
  params: superiorsParams,
  needs: () => ({ subject: true }),
};

/** The conditions `registerPeople()` resolves, for checks that run without the database. */
export function declarePeople(container: ServiceContainer): void {
  declareUserScope(container, membersType);
  declareUserScope(container, leadersType);
  declareUserScope(container, subjectLeadersType);
  declareUserScope(container, subjectSuperiorsType);
}

export function registerPeople(
  queries: DepartmentQueryService,
  users: Pick<UserScopeService, 'register'>,
): () => void {
  function subject({ subjectId }: Context) {
    if (!subjectId)
      throw new UserScopeError(
        'USER_SCOPE_SUBJECT_REQUIRED',
        'This condition requires a subject.',
        { field: 'subjectId' },
      );
    return subjectId;
  }
  async function checked(ids: string[], connection: DatabaseConnection) {
    const nodes = await queries.departmentsById(ids, { connection });
    if (ids.some((id) => !Object.hasOwn(nodes, id)))
      throw new UserScopeError(
        'USER_SCOPE_REFERENCE_NOT_FOUND',
        'The selected department no longer exists.',
        { field: 'params.departmentIds' },
      );
  }
  /** The departments from the subject's primary one up to the root, or where the search for one ended. */
  async function ownPath(ctx: Context) {
    const id = subject(ctx);
    const jobs = await queries.departmentsOf([id], ctx);
    const primary = jobs[id].find((job) => job.isPrimary);
    if (!primary) return [];
    const parents = await queries.departmentsById(primary.ancestorIds, ctx);
    return [
      primary,
      ...primary.ancestorIds.map((key) => parents[key]).reverse(),
    ];
  }
  /** The department `up` levels above the subject's own, with the steps that lead to it. */
  function locate(
    path: readonly DepartmentSummary[],
    { up }: SubjectDepartment,
  ) {
    if (!path.length) return { steps: [{ label: trace('noPrimary') }] };
    const steps: Step[] = up ? [{ label: at(0, path[0]) }] : [];
    if (up >= path.length)
      return { steps: [...steps, { label: trace('beyondRoot', { up }) }] };
    return { steps, department: path[up] };
  }
  const remove = [
    users.register({
      ...membersType,
      async resolve(params, ctx) {
        const { connection } = ctx;
        const { includeDescendants } = params;
        if (fromSubject(params)) {
          const { steps, department } = locate(await ownPath(ctx), params);
          if (!department) return { userIds: [], trace: steps };
          const people = await queries.membersOf([department.id], {
            connection,
            includeDescendants,
          });
          return {
            userIds: people.map((p) => p.id),
            trace: [
              ...steps,
              {
                label: at(params.up, department),
                ...(includeDescendants ? { note: trace('below') } : {}),
              },
            ],
          };
        }
        const { departmentIds } = params;
        await checked(departmentIds, connection);
        return (
          await queries.membersOf(departmentIds, {
            connection,
            includeDescendants,
          })
        ).map((p) => p.id);
      },
    }),
    users.register({
      ...leadersType,
      async resolve(params, ctx) {
        const { connection } = ctx;
        if (fromSubject(params)) {
          const path = await ownPath(ctx);
          const { steps, department } = locate(path, params);
          const found: Resolution = { userIds: [], trace: steps };
          if (!department) return found;
          const groups = await queries.leadersOf(
            path.slice(params.up).map((item) => item.id),
            ctx,
          );
          for (let up = params.up; up < path.length; up++) {
            const label = at(up, path[up]);
            const leaders = groups[path[up].id];
            // Nobody approves their own request: the department above decides, whatever `onVacant` says.
            if (leaders.some((p) => p.id === ctx.subjectId)) {
              steps.push({ label, note: trace('self') });
              continue;
            }
            const active = leaders.filter((p) => !p.disabled);
            if (active.length) {
              steps.push({ label });
              return { ...found, userIds: active.map((p) => p.id) };
            }
            steps.push({ label, note: trace('vacant') });
            if (params.onVacant === 'stop') break;
          }
          return found;
        }
        const { departmentIds } = params;
        await checked(departmentIds, connection);
        const groups = await queries.leadersOf(departmentIds, { connection });
        return departmentIds.flatMap((id) => groups[id].map((p) => p.id));
      },
    }),
    users.register({
      ...subjectLeadersType,
      async resolve(_, ctx) {
        // Kept as published flows rely on it: the primary department only, the subject included, nobody above it.
        const id = subject(ctx);
        const jobs = await queries.departmentsOf([id], ctx);
        const primary = jobs[id].find((j) => j.isPrimary);
        if (!primary)
          return { userIds: [], trace: [{ label: trace('noPrimary') }] };
        const groups = await queries.leadersOf([primary.id], ctx);
        const leaders = groups[primary.id];
        return {
          userIds: leaders.map((p) => p.id),
          trace: [
            {
              label: at(0, primary),
              ...(leaders.some((p) => !p.disabled)
                ? {}
                : { note: trace('vacant') }),
            },
          ],
        };
      },
    }),
    users.register({
      ...subjectSuperiorsType,
      async resolve({ level, type }, ctx) {
        const id = subject(ctx);
        const groups = await queries.superiorsOf([id], {
          connection: ctx.connection,
          levels: level,
          type,
        });
        const { levels, fallback } = groups[id];
        const steps = Array.from(
          { length: Math.min(level, levels.length + 1) },
          (_, index): Step => ({
            label: index
              ? trace('level', { level: index + 1 })
              : trace('directSuperior'),
            ...(!levels[index]
              ? { note: trace('noSuperior') }
              : !index && fallback === 'noDirectSuperior'
                ? { note: trace('byDepartment') }
                : {}),
            ...(index < level - 1 && levels[index]
              ? { userIds: levels[index].map((p) => p.id) }
              : {}),
          }),
        );
        return {
          userIds: levels[level - 1]?.map((p) => p.id) ?? [],
          trace: steps,
        };
      },
    }),
  ];
  return () => {
    for (const dispose of remove) dispose();
  };
}
