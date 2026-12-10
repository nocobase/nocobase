import {
  compareAssignments,
  OrganizationIndex,
  type Assignment,
  type Department,
  type OrganizationModel,
  type OrganizationProblem,
  type Position,
} from './model.js';

const errorStatuses = {
  DEPARTMENT_NOT_FOUND: 404,
  ROOT_DEPARTMENT_EXISTS: 409,
  ROOT_DEPARTMENT_LOCKED: 400,
  DEPARTMENT_NAME_TAKEN: 409,
  INVALID_PARENT: 400,
  INVALID_DEPARTMENT_NAME: 400,
  DEPARTMENT_NOT_EMPTY: 400,
  HEAD_POSITION_MISSING: 400,
  MEMBER_POSITION_MISSING: 400,
  NOT_A_MEMBER: 400,
} as const;

export type OrganizationRuleReason = keyof typeof errorStatuses;

export class OrganizationRuleError extends Error {
  readonly status: (typeof errorStatuses)[OrganizationRuleReason];

  constructor(
    readonly reason: OrganizationRuleReason,
    message: string,
  ) {
    super(message);
    this.status = errorStatuses[reason];
  }
}

export interface AssignmentDefaults {
  today: string;
  createdAt: string;
  newId(): string;
}

export function requireDepartment(
  index: OrganizationIndex,
  id: string,
): Department {
  const department = index.departments.get(id);
  if (!department)
    throw new OrganizationRuleError(
      'DEPARTMENT_NOT_FOUND',
      'Department not found.',
    );
  return department;
}

function activeDepartment(index: OrganizationIndex, id: string): Department {
  const department = requireDepartment(index, id);
  if (department.status !== 'active') {
    throw new OrganizationRuleError(
      'DEPARTMENT_NOT_FOUND',
      'Active department not found.',
    );
  }
  return department;
}

function checkName(
  index: OrganizationIndex,
  name: string,
  parentId: string | null,
  id?: string,
): string {
  const trimmed = name.trim();
  if (trimmed.length === 0 || Array.from(trimmed).length > 100) {
    throw new OrganizationRuleError(
      'INVALID_DEPARTMENT_NAME',
      'Enter a department name between 1 and 100 characters.',
    );
  }
  if (
    index.children
      .get(parentId)
      ?.some(
        (row) =>
          row.id !== id && row.status === 'active' && row.name === trimmed,
      )
  ) {
    throw new OrganizationRuleError(
      'DEPARTMENT_NAME_TAKEN',
      'A department already has this name under the same parent.',
    );
  }
  return trimmed;
}

function nextSort(index: OrganizationIndex, parentId: string | null): number {
  return (
    1 +
    (index.children.get(parentId) ?? []).reduce(
      (max, row) => Math.max(max, row.sort),
      -1,
    )
  );
}

export function createDepartment(
  model: OrganizationModel,
  input: { name: string; parentId: string | null },
  defaults: { newId(): string; head: string; member: string },
): Department {
  const index = new OrganizationIndex(model);
  if (input.parentId === null) {
    if (model.departments.length > 0) {
      throw new OrganizationRuleError(
        'ROOT_DEPARTMENT_EXISTS',
        'The root department already exists.',
      );
    }
  } else if (index.departments.get(input.parentId)?.status !== 'active') {
    throw new OrganizationRuleError(
      'INVALID_PARENT',
      'Select an active parent department.',
    );
  }
  const department: Department = {
    id: defaults.newId(),
    name: checkName(index, input.name, input.parentId),
    parentId: input.parentId,
    sort: nextSort(index, input.parentId),
    status: 'active',
  };
  model.departments.push(department);
  model.positions.push(
    {
      id: defaults.newId(),
      departmentId: department.id,
      name: defaults.head,
      isHead: true,
      isDefault: true,
      sort: 0,
      status: 'active',
    },
    {
      id: defaults.newId(),
      departmentId: department.id,
      name: defaults.member,
      isHead: false,
      isDefault: true,
      sort: 1,
      status: 'active',
    },
  );
  return department;
}

export function renameDepartment(
  model: OrganizationModel,
  id: string,
  name: string,
): Department {
  const index = new OrganizationIndex(model);
  const department = activeDepartment(index, id);
  department.name = checkName(index, name, department.parentId, id);
  return department;
}

export function moveDepartment(
  model: OrganizationModel,
  id: string,
  parentId: string,
): Department {
  const index = new OrganizationIndex(model);
  const department = activeDepartment(index, id);
  if (department.parentId === null) {
    throw new OrganizationRuleError(
      'ROOT_DEPARTMENT_LOCKED',
      'The root department cannot be moved.',
    );
  }
  if (
    index.departments.get(parentId)?.status !== 'active' ||
    index.descendantIds(id).has(parentId)
  ) {
    throw new OrganizationRuleError(
      'INVALID_PARENT',
      'Select an active parent outside this department and its descendants.',
    );
  }
  if (department.parentId === parentId) return department;
  checkName(index, department.name, parentId, id);
  department.parentId = parentId;
  department.sort = nextSort(index, parentId);
  return department;
}

export function removeDepartment(
  model: OrganizationModel,
  id: string,
): Department {
  const index = new OrganizationIndex(model);
  const department = requireDepartment(index, id);
  if (department.parentId === null) {
    throw new OrganizationRuleError(
      'ROOT_DEPARTMENT_LOCKED',
      'The root department cannot be deleted.',
    );
  }
  const positions = new Set(
    (index.departmentPositions.get(id) ?? []).map((row) => row.id),
  );
  if (
    index.children.get(id)?.length ||
    [...positions].some((key) => index.positionAssignments.has(key))
  ) {
    throw new OrganizationRuleError(
      'DEPARTMENT_NOT_EMPTY',
      'Remove the members and child departments first.',
    );
  }
  model.assignments = model.assignments.filter(
    (row) => !positions.has(row.positionId),
  );
  model.positions = model.positions.filter((row) => !positions.has(row.id));
  model.departments = model.departments.filter((row) => row.id !== id);
  return department;
}

function requirePosition(
  index: OrganizationIndex,
  id: string,
  isHead: boolean,
): Position {
  const position = (index.departmentPositions.get(id) ?? []).find(
    (row) =>
      row.status === 'active' &&
      (isHead ? row.isHead : row.isDefault && !row.isHead),
  );
  if (!position) {
    throw new OrganizationRuleError(
      isHead ? 'HEAD_POSITION_MISSING' : 'MEMBER_POSITION_MISSING',
      isHead
        ? 'The department has no head position.'
        : 'The department has no member position.',
    );
  }
  return position;
}

function addAssignment(
  model: OrganizationModel,
  userId: string,
  position: Position,
  isPrimary: boolean,
  defaults: AssignmentDefaults,
): void {
  model.assignments.push({
    id: defaults.newId(),
    userId,
    positionId: position.id,
    isPrimary,
    startDate: defaults.today,
    endDate: null,
    status: 'active',
    createdAt: defaults.createdAt,
  });
}

function endAssignment(row: Assignment, today: string): void {
  row.status = 'ended';
  row.endDate = today;
}

/** R31 ends all current assignments as one change when a person is deleted. */
export function endUserAssignments(
  model: OrganizationModel,
  userId: string,
  today: string,
): void {
  for (const row of model.assignments) {
    if (row.userId === userId && row.status === 'active')
      endAssignment(row, today);
  }
}

export interface AddMembersResult {
  added: string[];
  skipped: string[];
}

export function addMembers(
  model: OrganizationModel,
  departmentId: string,
  userIds: readonly string[],
  defaults: AssignmentDefaults,
): AddMembersResult {
  const index = new OrganizationIndex(model);
  activeDepartment(index, departmentId);
  let position: Position | undefined;
  const added: string[] = [];
  const skipped: string[] = [];
  for (const userId of new Set(userIds)) {
    if (index.assignmentsIn(departmentId, userId).length) {
      skipped.push(userId);
    } else {
      position ??= requirePosition(index, departmentId, false);
      addAssignment(
        model,
        userId,
        position,
        !index.userAssignments.has(userId),
        defaults,
      );
      added.push(userId);
    }
  }
  return { added, skipped };
}

export function removeMember(
  model: OrganizationModel,
  departmentId: string,
  userId: string,
  today: string,
): void {
  const index = new OrganizationIndex(model);
  activeDepartment(index, departmentId);
  const assignments = index.assignmentsIn(departmentId, userId);
  for (const row of assignments) endAssignment(row, today);
  if (assignments.some((row) => row.isPrimary)) {
    const remaining = (index.userAssignments.get(userId) ?? [])
      .filter((row) => row.status === 'active')
      .sort(compareAssignments);
    for (const [i, row] of remaining.entries()) row.isPrimary = i === 0;
  }
}

function transfer(
  model: OrganizationModel,
  index: OrganizationIndex,
  userId: string,
  source: Assignment | undefined,
  target: Position,
  defaults: AssignmentDefaults,
): void {
  if (source) endAssignment(source, defaults.today);
  const existing = index.positionAssignments
    .get(target.id)
    ?.find((row) => row.userId === userId && row.status === 'active');
  if (existing) existing.isPrimary ||= source?.isPrimary ?? false;
  else
    addAssignment(model, userId, target, source?.isPrimary ?? false, defaults);
}

export function setDepartmentHead(
  model: OrganizationModel,
  departmentId: string,
  userId: string,
  isHead: boolean,
  defaults: AssignmentDefaults,
): void {
  const index = new OrganizationIndex(model);
  activeDepartment(index, departmentId);
  const current = index.assignmentsIn(departmentId, userId);
  if (!current.length)
    throw new OrganizationRuleError(
      'NOT_A_MEMBER',
      'The user does not belong to this department.',
    );
  const head = requirePosition(index, departmentId, true);
  const heads = index.positionAssignments.get(head.id) ?? [];
  const own = heads.find((row) => row.userId === userId);
  if (Boolean(own) === isHead) return;
  if (!isHead && own) {
    transfer(
      model,
      index,
      userId,
      own,
      requirePosition(index, departmentId, false),
      defaults,
    );
    return;
  }
  for (const previous of heads) {
    transfer(
      model,
      index,
      previous.userId,
      previous,
      requirePosition(index, departmentId, false),
      defaults,
    );
  }
  const member = current.find((row) => {
    const position = index.positions.get(row.positionId);
    return (
      position?.isDefault && !position.isHead && position.status === 'active'
    );
  });
  transfer(model, index, userId, member, head, defaults);
}

export function setMainDepartment(
  model: OrganizationModel,
  departmentId: string,
  userId: string,
): void {
  const index = new OrganizationIndex(model);
  activeDepartment(index, departmentId);
  const current = index.assignmentsIn(departmentId, userId);
  if (current.some((row) => row.isPrimary)) return;
  const selected =
    current.find((row) => index.positions.get(row.positionId)?.isHead) ??
    current.sort(compareAssignments)[0];
  if (!selected)
    throw new OrganizationRuleError(
      'NOT_A_MEMBER',
      'The user does not belong to this department.',
    );
  for (const row of index.userAssignments.get(userId) ?? [])
    row.isPrimary = row.id === selected.id;
}

export function validateOrganization(
  model: OrganizationModel,
): OrganizationProblem[] {
  const index = new OrganizationIndex(model);
  const errors: OrganizationProblem[] = [];
  const error = (
    category: string,
    code: string,
    id: string,
    message: string,
  ): void => {
    errors.push({
      category,
      key: JSON.stringify([code, id]),
      severity: 'error',
      message,
    });
  };
  for (const [userId, assignments] of index.userAssignments) {
    const count = assignments.filter((row) => row.isPrimary).length;
    if (count === 0)
      error(
        'primary',
        'missingPrimary',
        userId,
        'A user with active assignments needs a primary assignment.',
      );
    if (count > 1)
      error(
        'primary',
        'multiplePrimary',
        userId,
        'A user has multiple primary assignments.',
      );
    const activePositions = new Set<string>();
    for (const row of assignments) {
      const position = index.positions.get(row.positionId);
      if (
        !position ||
        position.status !== 'active' ||
        index.departments.get(position.departmentId)?.status !== 'active'
      ) {
        error(
          'primary',
          'inactiveAssignmentTarget',
          row.id,
          'An active assignment needs an active position and department.',
        );
      }
      if (activePositions.has(row.positionId))
        error(
          'structure',
          'duplicateAssignment',
          row.id,
          'A user has multiple active assignments to one position.',
        );
      activePositions.add(row.positionId);
    }
  }
  for (const row of model.departments) {
    if (
      row.status === 'active' &&
      row.parentId !== null &&
      index.departments.get(row.parentId)?.status !== 'active'
    ) {
      error(
        'structure',
        'inactiveParent',
        row.id,
        'An active department needs an active parent.',
      );
    }
    const heads = (index.departmentPositions.get(row.id) ?? []).filter(
      (position) => position.isHead && position.status === 'active',
    );
    if (heads.length > 1)
      error(
        'structure',
        'multipleHeadPositions',
        row.id,
        'A department has multiple active head positions.',
      );
  }
  for (const row of model.positions) {
    if (row.status !== 'active') continue;
    if (index.departments.get(row.departmentId)?.status !== 'active') {
      error(
        'structure',
        'inactiveDepartment',
        row.id,
        'An active position needs an active department.',
      );
    }
    if (
      row.isHead &&
      (index.positionAssignments.get(row.id)?.length ?? 0) > 1
    ) {
      error(
        'structure',
        'multipleHeads',
        row.id,
        'A head position has multiple active assignments.',
      );
    }
  }
  return errors;
}
