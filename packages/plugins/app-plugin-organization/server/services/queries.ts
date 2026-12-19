import { ApiError } from '@nocobase/app-server/router';
import type {
  DirectoryPerson,
  UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import {
  compareDepartments,
  OrganizationIndex,
  requireDepartment,
  type Department,
  type OrganizationModel,
} from '../../shared/index.js';

export interface OrganizationUser {
  id: string;
  nickname: string;
  username: string | null;
  email: string;
}

export interface DepartmentView extends Department {
  head: Pick<OrganizationUser, 'id' | 'nickname'> | null;
  memberCount: number;
  /** Distinct members of the department and its active sub-departments, each person counted once. */
  totalMemberCount: number;
  /**
   * Whether the department still has active assignments, counting those of deleted accounts that `memberCount` leaves
   * out. A department cannot be deleted while this is true.
   */
  hasAssignments: boolean;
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
  departments: UserDepartment[];
}

export interface MemberPageMeta {
  total: number;
  page: number;
  pageSize: number;
}

/** `GET /organization/departments/{departmentId}/members`: both tab counts, whatever `includeDescendants` is. */
export interface DepartmentMemberCounts {
  withDescendants: number;
  own: number;
}

/** `GET /organization/departments/{departmentId}/members` with `includePeopleTotal`: the number beside "All people". */
export interface DepartmentMemberPageMeta extends MemberPageMeta {
  counts: DepartmentMemberCounts;
  peopleTotal?: number;
}

/** `GET /organization/members`: both tab counts, whatever `unassigned` is. */
export interface AllMemberCounts {
  all: number;
  unassigned: number;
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
}: DirectoryPerson): OrganizationUser {
  return { id, nickname: name, username: username ?? null, email };
}

/** The authentication plugin's literal search: case-insensitive text in the name, username or email. */
function matches(person: DirectoryPerson, q: string | undefined): boolean {
  const term = q?.trim().toLowerCase();
  if (!term) return true;
  return [person.name, person.username, person.email].some((value) =>
    value?.toLowerCase().includes(term),
  );
}

/**
 * People among `ids`, read through the authentication plugin's public service rather than its `user` table, in one
 * batched lookup. Pass the service bound to the caller's connection (`withConnection`) so a read inside a transaction
 * sees that transaction. Deleted accounts and service accounts are never returned, so assignments a deleted account
 * may still hold are left out of every caller.
 */
export async function findUsers(
  users: UserAdministrationService,
  ids: Iterable<string>,
  q?: string,
): Promise<OrganizationUser[]> {
  const people = await users.findPeopleByIds([...new Set(ids)]);
  return people.filter((person) => matches(person, q)).map(userView);
}

export async function requireUsers(
  users: UserAdministrationService,
  ids: readonly string[],
): Promise<Map<string, OrganizationUser>> {
  const found = new Map(
    (await findUsers(users, ids)).map((row) => [row.id, row]),
  );
  if (ids.some((id) => !found.has(id))) {
    throw new ApiError({
      status: 'NOT_FOUND',
      domain: 'organization',
      reason: 'USER_NOT_FOUND',
      message: 'A user was not found.',
    });
  }
  return found;
}

export async function listDepartments(
  model: OrganizationModel,
  users: UserAdministrationService,
  includeRevoked: boolean,
): Promise<DepartmentView[]> {
  const index = new OrganizationIndex(model);
  const departments = model.departments
    .filter((row) => includeRevoked || row.status === 'active')
    .sort(compareDepartments);
  const members = new Map(
    departments.map((row) => [row.id, index.members(row.id)]),
  );
  // Heads and counts leave out deleted accounts, including assignments left from before the removal hook existed.
  const people = new Map(
    (
      await findUsers(
        users,
        [...members.values()].flatMap((rows) => [...rows.keys()]),
      )
    ).map((user) => [user.id, user]),
  );
  // Count each current person once in every ancestor of each department they belong to.
  const totals = new Map<string, Set<string>>();
  for (const [departmentId, rows] of members) {
    for (const userId of rows.keys()) {
      if (!people.has(userId)) continue;
      const seen = new Set<string>();
      for (
        let id: string | null | undefined = departmentId;
        id != null && !seen.has(id);
        id = index.departments.get(id)?.parentId
      ) {
        seen.add(id);
        const set = totals.get(id) ?? new Set<string>();
        set.add(userId);
        totals.set(id, set);
      }
    }
  }
  return departments.map((row) => {
    const id = index.head(row.id)?.userId;
    const user = id === undefined ? undefined : people.get(id);
    return {
      ...row,
      head: user ? { id: user.id, nickname: user.nickname } : null,
      memberCount: [...members.get(row.id)!.keys()].filter((id) =>
        people.has(id),
      ).length,
      totalMemberCount: totals.get(row.id)?.size ?? 0,
      hasAssignments: (index.departmentPositions.get(row.id) ?? []).some(
        (position) => index.positionAssignments.has(position.id),
      ),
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
    departments: userDepartments(index, user.id),
  };
}

export async function listMembers(
  model: OrganizationModel,
  users: UserAdministrationService,
  departmentId: string,
  {
    includeDescendants,
    includePeopleTotal = false,
    q,
    page,
    pageSize,
  }: {
    includeDescendants: boolean;
    includePeopleTotal?: boolean;
    q?: string;
    page: number;
    pageSize: number;
  },
): Promise<{ data: MemberView[]; meta: DepartmentMemberPageMeta }> {
  const index = new OrganizationIndex(model);
  requireDepartment(index, departmentId);
  const members = index.members(departmentId, true);
  const own = index.members(departmentId);
  // One lookup of the whole subtree answers both counts; the own members are a subset of it. The number of all people,
  // asked for by a page opened on a department, is the service's own total of person accounts, unassigned included.
  const [subtree, peopleTotal] = await Promise.all([
    findUsers(users, members.keys(), q),
    includePeopleTotal ? users.countPeople() : undefined,
  ]);
  const people = includeDescendants
    ? subtree
    : subtree.filter((user) => own.has(user.id));
  people.sort(
    (a, b) => a.nickname.localeCompare(b.nickname) || a.id.localeCompare(b.id),
  );
  const offset = (page - 1) * pageSize;
  return {
    data: people
      .slice(offset, offset + pageSize)
      .map((user) =>
        memberView(
          index,
          user,
          (includeDescendants ? members : own).get(user.id)!,
        ),
      ),
    meta: {
      total: people.length,
      page,
      pageSize,
      counts: {
        withDescendants: subtree.length,
        own: subtree.filter((user) => own.has(user.id)).length,
      },
      ...(peopleTotal === undefined ? {} : { peopleTotal }),
    },
  };
}

/** People with at least one active assignment in an active department and position. */
function assignedUserIds(index: OrganizationIndex): Set<string> {
  const ids = new Set<string>();
  for (const [userId, rows] of index.userAssignments) {
    if (
      rows.some((row) => {
        const position = index.positions.get(row.positionId);
        return (
          position?.status === 'active' &&
          index.departments.get(position.departmentId)?.status === 'active'
        );
      })
    )
      ids.add(userId);
  }
  return ids;
}

/**
 * Every current person account, paged by the authentication plugin in name order rather than read whole, with
 * `unassigned` limited to people without any department. Both tab counts are computed: the tab shown is the page's
 * total, and the other is one count query that leaves out or keeps the assigned people.
 */
export async function listAllMembers(
  model: OrganizationModel,
  users: UserAdministrationService,
  {
    q,
    unassigned,
    page,
    pageSize,
  }: { q?: string; unassigned: boolean; page: number; pageSize: number },
): Promise<{
  data: MemberView[];
  meta: MemberPageMeta & { counts: AllMemberCounts };
}> {
  const index = new OrganizationIndex(model);
  const excludeUserIds = [...assignedUserIds(index)];
  const search = q ? { search: q } : {};
  const [result, other] = await Promise.all([
    users.listPeople({
      ...search,
      ...(unassigned ? { excludeUserIds } : {}),
      page,
      pageSize,
    }),
    users.countPeople({ ...search, ...(unassigned ? {} : { excludeUserIds }) }),
  ]);
  const counts = unassigned
    ? { all: other, unassigned: result.total }
    : { all: result.total, unassigned: other };
  return {
    data: result.items.map((person) => {
      const memberships = index.memberships(person.id);
      return memberView(index, userView(person), {
        isHead: memberships.some((row) => row.isHead),
        isMain: memberships.some((row) => row.isMain),
      });
    }),
    meta: { total: result.total, page, pageSize, counts },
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
  users: UserAdministrationService,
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
  const { items } = await users.listPeople({ search: q, pageSize: 20 });
  return {
    departments,
    users: items.map((user) => ({
      ...userView(user),
      departments: userDepartments(index, user.id),
    })),
  };
}
