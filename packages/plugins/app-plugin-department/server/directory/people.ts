import {
  UserScopeError,
  type UserScopeService,
  type UserScopeResolveContext as Context,
} from '@nocobase/app-plugin-users/server';
import type { DatabaseConnection } from '@nocobase/db';
import {
  leadersParams,
  membersParams,
  subjectLeadersParams,
  superiorsParams,
} from '../../shared/people-params.js';
import { peopleTitle } from '../../shared/people.js';
import type { DepartmentQueryService } from '../tokens.js';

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
  const remove = [
    users.register({
      ...peopleTitle('members'),
      params: membersParams,
      async resolve({ departmentIds, includeDescendants }, { connection }) {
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
      ...peopleTitle('leaders'),
      params: leadersParams,
      async resolve({ departmentIds }, { connection }) {
        await checked(departmentIds, connection);
        const groups = await queries.leadersOf(departmentIds, { connection });
        return departmentIds.flatMap((id) => groups[id].map((p) => p.id));
      },
    }),
    users.register({
      ...peopleTitle('subjectLeaders'),
      params: subjectLeadersParams,
      needs: () => ({ subject: true }),
      async resolve(_, ctx) {
        const id = subject(ctx);
        const jobs = await queries.departmentsOf([id], ctx);
        const primary = jobs[id].find((j) => j.isPrimary);
        if (!primary) return [];
        const groups = await queries.leadersOf([primary.id], ctx);
        return groups[primary.id].map((p) => p.id);
      },
    }),
    users.register({
      ...peopleTitle('subjectSuperiors'),
      params: superiorsParams,
      needs: () => ({ subject: true }),
      async resolve({ level, type }, ctx) {
        const id = subject(ctx);
        const groups = await queries.superiorsOf([id], {
          connection: ctx.connection,
          levels: level,
          type,
        });
        return groups[id].levels[level - 1]?.map((p) => p.id) ?? [];
      },
    }),
  ];
  return () => {
    for (const dispose of remove) dispose();
  };
}
