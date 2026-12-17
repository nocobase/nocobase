import {
  compareAssignments,
  type OrganizationIndex,
  type Position,
} from '../../shared/index.js';
import type {
  ManagementLineFactory,
  OrganizationDepartmentInfo,
  OrganizationManagerLevel,
  OrganizationMembership,
  OrganizationPerson,
} from '../tokens.js';

function activePosition(
  index: OrganizationIndex,
  id: string,
): Position | undefined {
  const position = index.positions.get(id);
  return position?.status === 'active' &&
    index.departments.get(position.departmentId)?.status === 'active'
    ? position
    : undefined;
}

function ancestorIds(index: OrganizationIndex, id: string): string[] {
  const seen = new Set([id]);
  const result: string[] = [];
  let parent = index.departments.get(id)?.parentId;
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    const row = index.departments.get(parent);
    if (row?.status !== 'active') break;
    result.push(parent);
    parent = row.parentId;
  }
  return result.reverse();
}

export function departmentInfo(
  index: OrganizationIndex,
  id: string,
): OrganizationDepartmentInfo | null {
  const row = index.departments.get(id);
  if (!row) return null;
  return {
    id,
    name: row.name,
    status: row.status,
    ancestorIds: ancestorIds(index, id),
    descendantIds: [...index.descendantIds(id)].filter(
      (child) =>
        child !== id && index.departments.get(child)?.status === 'active',
    ),
  };
}

export function memberships(
  index: OrganizationIndex,
  userId: string,
): OrganizationMembership[] {
  return index.memberships(userId).map(({ department, isMain, isHead }) => ({
    departmentId: department.id,
    isMain,
    isHead,
    ancestorIds: ancestorIds(index, department.id),
  }));
}

// The next position is independent of whether it has an occupant.
export const defaultManagementLine: ManagementLineFactory = (model, index) => {
  const heads = new Map<string, string>();
  for (const row of model.positions) {
    if (
      row.isHead &&
      activePosition(index, row.id) &&
      !heads.has(row.departmentId)
    )
      heads.set(row.departmentId, row.id);
  }
  return (id) => {
    const position = activePosition(index, id);
    if (!position) return null;
    const seen = new Set<string>();
    let department: string | null | undefined = position.departmentId;
    while (department && !seen.has(department)) {
      seen.add(department);
      const head = heads.get(department);
      if (head && head !== id) return head;
      department = index.departments.get(department)?.parentId;
    }
    return null;
  };
};

export interface QuerySnapshot {
  index: OrganizationIndex;
  next: ReturnType<ManagementLineFactory>;
}

export interface CandidateLevel {
  departmentId: string;
  userIds: string[];
}

// Sorting a filtered array leaves the index untouched.
function startingPosition(
  index: OrganizationIndex,
  userId: string,
  departmentId?: string,
): string | undefined {
  const assignments = index.userAssignments.get(userId) ?? [];
  if (departmentId === undefined)
    return assignments.find((row) => row.isPrimary)?.positionId;
  const local = assignments.filter(
    (row) =>
      activePosition(index, row.positionId)?.departmentId === departmentId,
  );
  return (
    local.find((row) => index.positions.get(row.positionId)?.isHead) ??
    local.sort(compareAssignments)[0]
  )?.positionId;
}

export function primaryDepartmentId(
  index: OrganizationIndex,
  userId: string,
): string | null {
  const id = startingPosition(index, userId);
  return id ? (activePosition(index, id)?.departmentId ?? null) : null;
}

// Follow positions, never a manager's own primary assignment.
export function managementCandidates(
  { index, next }: QuerySnapshot,
  userId: string,
  departmentId?: string,
): CandidateLevel[] {
  const start = startingPosition(index, userId, departmentId);
  if (!start || !activePosition(index, start)) return [];
  const seenPositions = new Set([start]);
  const seenPeople = new Set([userId]);
  const levels: CandidateLevel[] = [];
  for (let id = next(start); id && !seenPositions.has(id); id = next(id)) {
    seenPositions.add(id);
    const position = activePosition(index, id);
    if (!position) break;
    const userIds: string[] = [];
    const assignments = index.positionAssignments.get(id) ?? [];
    for (const row of [...assignments].sort(compareAssignments)) {
      if (!seenPeople.has(row.userId)) {
        seenPeople.add(row.userId);
        userIds.push(row.userId);
      }
    }
    if (userIds.length)
      levels.push({ departmentId: position.departmentId, userIds });
  }
  return levels;
}

// Deleted and service accounts leave a vacancy, including at the starting position.
export function managementChain(
  userId: string,
  levels: readonly CandidateLevel[],
  accounts: ReadonlyMap<string, OrganizationPerson>,
): OrganizationManagerLevel[] {
  if (!accounts.has(userId)) return [];
  const chain: OrganizationManagerLevel[] = [];
  for (const { departmentId, userIds } of levels) {
    const people = userIds.flatMap((id) => accounts.get(id) ?? []);
    if (people.length) chain.push({ departmentId, people });
  }
  return chain;
}
