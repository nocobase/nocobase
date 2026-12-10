import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';
import {
  compareDepartments,
  OrganizationIndex,
  requireDepartment,
  type Department,
  type OrganizationModel,
} from '../../shared/index.js';

interface UserRow {
  id: string;
  name: string;
  username: string | null;
  email: string;
  deletedAt: Date | null;
  kind: 'person' | 'service';
}

export interface OrganizationUser {
  id: string;
  nickname: string;
  username: string | null;
  email: string;
}

export interface DepartmentView extends Department {
  head: Pick<OrganizationUser, 'id' | 'nickname'> | null;
  memberCount: number;
}

export interface UserDepartment {
  id: string;
  name: string;
  path: string[];
  isMain: boolean;
  isHead: boolean;
}

export interface MemberView {
  user: OrganizationUser;
  isHead: boolean;
  isMain: boolean;
  departments: Pick<UserDepartment, 'id' | 'name' | 'isMain'>[];
}

export interface OrganizationSearch {
  departments: { id: string; name: string; path: string[] }[];
  users: (OrganizationUser & { departments: UserDepartment[] })[];
}

function userView({
  id,
  name,
  username,
  email,
}: Pick<UserRow, 'id' | 'name' | 'username' | 'email'>): OrganizationUser {
  return { id, nickname: name, username, email };
}

export async function findUsers(
  connection: DatabaseConnection,
  ids: Iterable<string>,
  q?: string,
  { excludeDeleted = false }: { excludeDeleted?: boolean } = {},
): Promise<OrganizationUser[]> {
  const repository = connection.repository<UserRow>('user');
  const keys = [...new Set(ids)];
  const users: OrganizationUser[] = [];
  for (let i = 0; i < keys.length; i += 200) {
    const rows = await repository.findMany({
      filter: (filter) => {
        const selected = filter.or(
          keys.slice(i, i + 200).map((id) => filter.string('id').eq(id)),
        );
        return filter.and([
          selected,
          filter.string('kind').eq('person'),
          ...(excludeDeleted ? [filter.date('deletedAt').empty()] : []),
          ...(q
            ? [
                filter.or([
                  filter.string('name').includes(q, { mode: 'insensitive' }),
                  filter
                    .string('username')
                    .includes(q, { mode: 'insensitive' }),
                  filter.string('email').includes(q, { mode: 'insensitive' }),
                ]),
              ]
            : []),
        ]);
      },
      select: (select) => select.fields('id', 'name', 'username', 'email'),
    });
    users.push(...rows.map(userView));
  }
  return users;
}

export async function requireUsers(
  connection: DatabaseConnection,
  ids: readonly string[],
  options: { excludeDeleted?: boolean } = {},
): Promise<Map<string, OrganizationUser>> {
  const users = new Map(
    (await findUsers(connection, ids, undefined, options)).map((row) => [
      row.id,
      row,
    ]),
  );
  if (ids.some((id) => !users.has(id))) {
    throw new ApiError({
      status: 'NOT_FOUND',
      domain: 'organization',
      reason: 'USER_NOT_FOUND',
      message: 'A user was not found.',
    });
  }
  return users;
}

export async function listDepartments(
  model: OrganizationModel,
  connection: DatabaseConnection,
  includeRevoked: boolean,
): Promise<DepartmentView[]> {
  const index = new OrganizationIndex(model);
  const departments = model.departments
    .filter((row) => includeRevoked || row.status === 'active')
    .sort(compareDepartments);
  const heads = new Map(
    departments.map((row) => [row.id, index.head(row.id)?.userId]),
  );
  const users = new Map(
    (
      await findUsers(
        connection,
        [...heads.values()].filter((id) => id !== undefined),
      )
    ).map((user) => [user.id, user]),
  );
  return departments.map((row) => {
    const id = heads.get(row.id);
    const user = id === undefined ? undefined : users.get(id);
    return {
      ...row,
      head: user ? { id: user.id, nickname: user.nickname } : null,
      memberCount: index.members(row.id).size,
    };
  });
}

export function memberView(
  index: OrganizationIndex,
  user: OrganizationUser,
  membership: { isHead: boolean; isMain: boolean },
): MemberView {
  return {
    user,
    ...membership,
    departments: index.memberships(user.id).map(({ department, isMain }) => ({
      id: department.id,
      name: department.name,
      isMain,
    })),
  };
}

export async function listMembers(
  model: OrganizationModel,
  connection: DatabaseConnection,
  departmentId: string,
  {
    includeDescendants,
    q,
    page,
    pageSize,
  }: {
    includeDescendants: boolean;
    q?: string;
    page: number;
    pageSize: number;
  },
): Promise<{
  data: MemberView[];
  meta: { total: number; page: number; pageSize: number };
}> {
  const index = new OrganizationIndex(model);
  requireDepartment(index, departmentId);
  const members = index.members(departmentId, includeDescendants);
  const users = await findUsers(connection, members.keys(), q);
  users.sort(
    (a, b) => a.nickname.localeCompare(b.nickname) || a.id.localeCompare(b.id),
  );
  const offset = (page - 1) * pageSize;
  return {
    data: users
      .slice(offset, offset + pageSize)
      .map((user) => memberView(index, user, members.get(user.id)!)),
    meta: { total: users.length, page, pageSize },
  };
}

export function userDepartments(
  index: OrganizationIndex,
  id: string,
): UserDepartment[] {
  return index.memberships(id).map(({ department, isMain, isHead }) => ({
    id: department.id,
    name: department.name,
    path: index.path(department.id),
    isMain,
    isHead,
  }));
}

export async function searchOrganization(
  model: OrganizationModel,
  connection: DatabaseConnection,
  q: string,
): Promise<OrganizationSearch> {
  const index = new OrganizationIndex(model);
  const term = q.toLowerCase();
  const departments = model.departments
    .filter(
      (row) => row.status === 'active' && row.name.toLowerCase().includes(term),
    )
    .sort(compareDepartments)
    .slice(0, 20)
    .map(({ id, name }) => ({ id, name, path: index.path(id) }));
  const users = await connection.repository<UserRow>('user').findMany({
    filter: (filter) =>
      filter.and([
        filter.string('kind').eq('person'),
        filter.date('deletedAt').empty(),
        filter.or([
          filter.string('name').includes(q, { mode: 'insensitive' }),
          filter.string('username').includes(q, { mode: 'insensitive' }),
          filter.string('email').includes(q, { mode: 'insensitive' }),
        ]),
      ]),
    select: (select) => select.fields('id', 'name', 'username', 'email'),
    limit: 20,
    sort: (sort) => [sort.field('name').asc(), sort.field('id').asc()],
  });
  return {
    departments,
    users: users.map((user) => ({
      ...userView(user),
      departments: userDepartments(index, user.id),
    })),
  };
}
