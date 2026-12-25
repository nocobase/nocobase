import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection, RepositoryPolicy } from '@nocobase/db';
import type {
  DepartmentQueryService,
  DepartmentSourcesRegistry,
  DepartmentSummary,
} from '../tokens.js';
import { assignments, batches, tree, type DepartmentRow } from './read.js';

function summary(
  node: DepartmentSummary,
  nodes: Map<string, DepartmentSummary>,
) {
  const { id, name, ancestorIds } = node;
  const path = [...ancestorIds.map((key) => nodes.get(key)?.name), name].join(
    '/',
  );
  return { id, name, path };
}

export interface MyDepartment {
  id: string;
  name: string;
  path: string;
  isPrimary: boolean;
  isLeader: boolean;
  jobTitleName: string | null;
}
export interface DepartmentOption {
  id: string;
  name: string;
  path: string;
  parentId: string | null;
  selectable: boolean;
}
export interface DepartmentName {
  id: string;
  name: string;
  path: string;
  deleted: boolean;
}

export async function myDepartments(
  db: DatabaseConnection,
  userId: string,
): Promise<MyDepartment[]> {
  const nodes = await tree(db);
  const jobs = await assignments(db, [userId], nodes);
  return jobs[userId].map((job) => ({
    ...summary(job, nodes),
    isPrimary: job.isPrimary,
    isLeader: job.isLeader,
    jobTitleName: job.jobTitle?.name ?? null,
  }));
}

export async function departmentOptions(
  db: DatabaseConnection,
  sources: DepartmentSourcesRegistry,
  userId: string,
  source: string,
  search = '',
): Promise<DepartmentOption[]> {
  const allowed = await sources.options(source, userId);
  const selectable = new Set(allowed.map((d) => d.id));
  const term = search.trim().toLowerCase();
  const visible = new Set<string>();
  for (const node of allowed) {
    if (!node.name.toLowerCase().includes(term)) continue;
    visible.add(node.id);
    for (const key of node.ancestorIds) visible.add(key);
  }
  if (visible.size > 2000)
    throw new ApiError({
      status: 'INVALID_ARGUMENT',
      domain: 'department',
      reason: 'TOO_MANY_DEPARTMENT_OPTIONS',
      message:
        'More than 2,000 departments match. Narrow your search and try again.',
    });
  const nodes =
    allowed.length === visible.size && allowed.every((d) => visible.has(d.id))
      ? new Map(allowed.map((d) => [d.id, d]))
      : await tree(db);
  return [...nodes.values()]
    .filter((n) => visible.has(n.id))
    .map((node) => ({
      ...summary(node, nodes),
      parentId: node.ancestorIds.at(-1) ?? null,
      selectable: selectable.has(node.id),
    }));
}

// A deleted department may have deleted ancestors. Fetch only the missing
// parents for this batch, without scanning the entire archive.
export async function departmentNames(
  db: DatabaseConnection,
  ids: readonly string[],
): Promise<DepartmentName[]> {
  const rows = new Map<string, DepartmentRow>();
  let missing = [...new Set(ids)];
  while (missing.length) {
    const found = await batches(missing, (part) =>
      db.query
        .selectFrom('departments')
        .select(['id', 'name', 'parentId', 'deletedAt'])
        .where('id', 'in', part)
        .execute<DepartmentRow>(),
    );
    for (const row of found) rows.set(row.id, row);
    missing = found.flatMap((row) =>
      row.parentId && !rows.has(row.parentId) ? [row.parentId] : [],
    );
  }
  const result: DepartmentName[] = [];
  for (const id of new Set(ids)) {
    const row = rows.get(id);
    if (!row) continue;
    const parts = [row.name],
      seen = new Set([id]);
    let parent = row.parentId;
    while (parent && !seen.has(parent)) {
      seen.add(parent);
      const ancestor = rows.get(parent);
      if (!ancestor) break;
      parts.push(ancestor.name);
      parent = ancestor.parentId;
    }
    result.push({
      id,
      name: row.name,
      path: parts.reverse().join('/'),
      deleted: row.deletedAt != null,
    });
  }
  return result;
}

/** The most people one `ids` lookup names; also the largest page. */
export const CANDIDATE_IDS_LIMIT = 50;
/** A person a business people picker may offer: nothing beyond what identifies them. */
export interface DepartmentCandidate {
  id: string;
  name: string;
  username?: string;
}
export interface DepartmentCandidatesInput {
  departmentId?: string;
  includeDescendants: boolean;
  q?: string;
  ids?: readonly string[];
  page: number;
  pageSize: number;
}
export interface DepartmentCandidatesPage {
  data: DepartmentCandidate[];
  meta: { total: number; page: number; pageSize: number };
}
/** The account reads `departmentCandidates` needs, from `userAdministrationServiceToken`. */
export interface CandidateAccounts {
  list(
    input: {
      userIds?: readonly string[];
      search?: string;
      status: 'enabled';
      kind: 'person';
      sort: 'name';
      page: number;
      pageSize: number;
    },
    policy: RepositoryPolicy,
  ): Promise<{
    items: readonly { id: string; name: string; username?: string }[];
    total: number;
    page: number;
    pageSize: number;
  }>;
}

/**
 * The enabled people the caller's `users.view` policy shows, optionally limited to a department (and its
 * sub-departments) and to `ids`, searched by name, username or email and ordered by name, then ID. The total and every
 * page come from the same condition, so people the caller cannot see are neither listed nor counted. A department
 * without members answers an empty page, never everyone.
 */
export async function departmentCandidates(
  queries: Pick<DepartmentQueryService, 'departmentsById' | 'membersOf'>,
  accounts: CandidateAccounts,
  policy: RepositoryPolicy | undefined,
  input: DepartmentCandidatesInput,
): Promise<DepartmentCandidatesPage> {
  if (!policy)
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      domain: 'department',
      reason: 'PERMISSION_DENIED',
      message: 'Viewing users is not allowed.',
    });
  const { departmentId, includeDescendants, ids } = input;
  let userIds: readonly string[] | undefined;
  if (departmentId !== undefined) {
    const found = await queries.departmentsById([departmentId]);
    if (!Object.hasOwn(found, departmentId))
      throw new ApiError({
        status: 'NOT_FOUND',
        domain: 'department',
        reason: 'NOT_FOUND',
        message: 'The department was not found.',
      });
    userIds = (
      await queries.membersOf([departmentId], { includeDescendants })
    ).map((person) => person.id);
  }
  if (ids) {
    const members = userIds && new Set(userIds);
    userIds = [...new Set(ids)].filter((id) => !members || members.has(id));
  }
  const page = ids ? 1 : input.page;
  const pageSize = ids ? CANDIDATE_IDS_LIMIT : input.pageSize;
  if (userIds?.length === 0)
    return { data: [], meta: { total: 0, page, pageSize } };
  const result = await accounts.list(
    {
      ...(userIds ? { userIds } : {}),
      ...(input.q ? { search: input.q } : {}),
      status: 'enabled',
      kind: 'person',
      sort: 'name',
      page,
      pageSize,
    },
    policy,
  );
  return {
    data: result.items.map(({ id, name, username }) => ({
      id,
      name,
      ...(username ? { username } : {}),
    })),
    meta: { total: result.total, page: result.page, pageSize: result.pageSize },
  };
}
