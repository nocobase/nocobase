export interface Department {
  id: string;
  name: string;
  parentId: string | null;
  sort: number;
  status: 'active' | 'revoked';
}

export interface Position {
  id: string;
  departmentId: string;
  name: string;
  isHead: boolean;
  isDefault: boolean;
  sort: number;
  status: 'active' | 'revoked';
}

export interface Assignment {
  id: string;
  userId: string;
  positionId: string;
  isPrimary: boolean;
  startDate: string;
  endDate: string | null;
  status: 'active' | 'ended';
  createdAt: string;
}

export type OrganizationRecord = object;

export interface OrganizationModel {
  departments: Department[];
  positions: Position[];
  assignments: Assignment[];
  [collection: string]: OrganizationRecord[];
}

export type OrganizationChange =
  | {
      collection: string;
      id: string;
      op: 'create' | 'remove';
      record: OrganizationRecord;
    }
  | {
      collection: string;
      id: string;
      op: 'update';
      field: string;
      from: unknown;
      to: unknown;
    };

export interface OrganizationProblem {
  category: string;
  /** Stable identity for this violation, independent of its presentation. */
  key: string;
  message: string;
  /** Optional API reason for a new blocking validation error. */
  reason?: string;
  severity: 'error' | 'warning';
}

export function groupBy<T, K>(
  rows: Iterable<T>,
  key: (row: T) => K,
): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const row of rows) {
    const value = key(row);
    const group = groups.get(value);
    if (group) group.push(row);
    else groups.set(value, [row]);
  }
  return groups;
}

export function compareDepartments(a: Department, b: Department): number {
  return (
    a.sort - b.sort || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  );
}

export function compareAssignments(a: Assignment, b: Assignment): number {
  return (
    a.startDate.localeCompare(b.startDate) ||
    Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
    a.id.localeCompare(b.id)
  );
}

export interface DepartmentNode extends Department {
  children: DepartmentNode[];
}

export interface Membership {
  department: Department;
  isMain: boolean;
  isHead: boolean;
}

/** Reuse one index for related lookups against the same model snapshot. */
export class OrganizationIndex {
  readonly departments: Map<string, Department>;
  readonly children: Map<string | null, Department[]>;
  readonly positions: Map<string, Position>;
  readonly departmentPositions: Map<string, Position[]>;
  readonly userAssignments: Map<string, Assignment[]>;
  readonly positionAssignments: Map<string, Assignment[]>;

  constructor(model: OrganizationModel) {
    this.departments = new Map(model.departments.map((row) => [row.id, row]));
    this.children = groupBy(model.departments, (row) => row.parentId);
    this.positions = new Map(model.positions.map((row) => [row.id, row]));
    this.departmentPositions = groupBy(
      model.positions,
      (row) => row.departmentId,
    );
    const active = model.assignments.filter((row) => row.status === 'active');
    this.userAssignments = groupBy(active, (row) => row.userId);
    this.positionAssignments = groupBy(active, (row) => row.positionId);
  }

  /** Records an assignment a rule just added, so one index can serve every step of a batch. */
  track(row: Assignment): void {
    for (const [map, key] of [
      [this.userAssignments, row.userId],
      [this.positionAssignments, row.positionId],
    ] as const) {
      const rows = map.get(key);
      if (rows) rows.push(row);
      else map.set(key, [row]);
    }
  }

  /** Forgets an assignment a rule just ended; a person or position left without assignments drops out of the maps. */
  untrack(row: Assignment): void {
    for (const [map, key] of [
      [this.userAssignments, row.userId],
      [this.positionAssignments, row.positionId],
    ] as const) {
      const rows = map.get(key)?.filter((item) => item !== row) ?? [];
      if (rows.length) map.set(key, rows);
      else map.delete(key);
    }
  }

  descendantIds(id: string): Set<string> {
    const ids = new Set([id]);
    const pending = [id];
    for (const parent of pending) {
      for (const child of this.children.get(parent) ?? []) {
        if (ids.has(child.id)) continue;
        ids.add(child.id);
        pending.push(child.id);
      }
    }
    return ids;
  }

  tree(includeRevoked = false): DepartmentNode[] {
    const build = (parentId: string | null): DepartmentNode[] =>
      (this.children.get(parentId) ?? [])
        .filter((row) => includeRevoked || row.status === 'active')
        .sort(compareDepartments)
        .map((row) => ({ ...row, children: build(row.id) }));
    return build(null);
  }

  path(id: string): string[] {
    const seen = new Set<string>();
    const path: string[] = [];
    for (let row = this.departments.get(id); row && !seen.has(row.id);) {
      seen.add(row.id);
      path.push(row.name);
      row =
        row.parentId === null ? undefined : this.departments.get(row.parentId);
    }
    return path.reverse();
  }

  assignmentsIn(departmentId: string, userId: string): Assignment[] {
    return (this.userAssignments.get(userId) ?? []).filter(
      (row) =>
        this.positions.get(row.positionId)?.departmentId === departmentId,
    );
  }

  head(departmentId: string): Assignment | undefined {
    const position = (this.departmentPositions.get(departmentId) ?? []).find(
      (row) => row.isHead && row.status === 'active',
    );
    return position && this.positionAssignments.get(position.id)?.[0];
  }

  members(
    departmentId: string,
    includeDescendants = false,
  ): Map<string, { isMain: boolean; isHead: boolean }> {
    const members = new Map<string, { isMain: boolean; isHead: boolean }>();
    const ids = includeDescendants
      ? this.descendantIds(departmentId)
      : [departmentId];
    for (const id of ids) {
      if (this.departments.get(id)?.status !== 'active') continue;
      for (const position of this.departmentPositions.get(id) ?? []) {
        if (position.status !== 'active') continue;
        for (const row of this.positionAssignments.get(position.id) ?? []) {
          const membership = members.get(row.userId) ?? {
            isMain: false,
            isHead: false,
          };
          membership.isMain ||= row.isPrimary;
          membership.isHead ||= position.isHead;
          members.set(row.userId, membership);
        }
      }
    }
    return members;
  }

  memberships(userId: string): Membership[] {
    const departments = new Map<string, Membership>();
    for (const assignment of this.userAssignments.get(userId) ?? []) {
      const position = this.positions.get(assignment.positionId);
      const department =
        position && this.departments.get(position.departmentId);
      if (department?.status !== 'active' || position?.status !== 'active')
        continue;
      const membership = departments.get(department.id) ?? {
        department,
        isMain: false,
        isHead: false,
      };
      membership.isMain ||= assignment.isPrimary;
      membership.isHead ||= position.isHead;
      departments.set(department.id, membership);
    }
    return [...departments.values()].sort(
      (a, b) =>
        Number(b.isMain) - Number(a.isMain) ||
        compareDepartments(a.department, b.department),
    );
  }
}
