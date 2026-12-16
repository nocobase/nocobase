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
  PRIMARY_REQUIRED: 400,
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
  index: OrganizationIndex = new OrganizationIndex(model),
): Department {
  if (input.parentId === null) {
    // A root revoked by a rollback keeps its history; only an active root stops a new one.
    if (
      model.departments.some(
        (row) => row.parentId === null && row.status === 'active',
      )
    ) {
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
  // Keep the department lookups current for a batch of parent-first creations.
  index.departments.set(department.id, department);
  const siblings = index.children.get(input.parentId) ?? [];
  siblings.push(department);
  index.children.set(input.parentId, siblings);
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
  index: OrganizationIndex,
): void {
  const row: Assignment = {
    id: defaults.newId(),
    userId,
    positionId: position.id,
    isPrimary,
    startDate: defaults.today,
    endDate: null,
    status: 'active',
    createdAt: defaults.createdAt,
  };
  model.assignments.push(row);
  index.track(row);
}

function endAssignment(
  row: Assignment,
  today: string,
  index: OrganizationIndex,
): void {
  row.status = 'ended';
  row.endDate = today;
  index.untrack(row);
}

/** Ends all current assignments as one change when a person is deleted. */
export function endUserAssignments(
  model: OrganizationModel,
  userId: string,
  today: string,
): void {
  for (const row of model.assignments) {
    if (row.userId === userId && row.status === 'active') {
      row.status = 'ended';
      row.endDate = today;
    }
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
  index: OrganizationIndex = new OrganizationIndex(model),
): AddMembersResult {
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
        index,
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
  index: OrganizationIndex = new OrganizationIndex(model),
): void {
  activeDepartment(index, departmentId);
  const assignments = index.assignmentsIn(departmentId, userId);
  for (const row of assignments) endAssignment(row, today, index);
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
  if (source) endAssignment(source, defaults.today, index);
  const existing = index.positionAssignments
    .get(target.id)
    ?.find((row) => row.userId === userId && row.status === 'active');
  if (existing) existing.isPrimary ||= source?.isPrimary ?? false;
  else
    addAssignment(
      model,
      userId,
      target,
      source?.isPrimary ?? false,
      defaults,
      index,
    );
}

export function setDepartmentHead(
  model: OrganizationModel,
  departmentId: string,
  userId: string,
  isHead: boolean,
  defaults: AssignmentDefaults,
  index: OrganizationIndex = new OrganizationIndex(model),
): void {
  activeDepartment(index, departmentId);
  const current = index.assignmentsIn(departmentId, userId);
  if (!current.length)
    throw new OrganizationRuleError(
      'NOT_A_MEMBER',
      'The user does not belong to this department.',
    );
  const head = requirePosition(index, departmentId, true);
  // A copy: replacing a head ends assignments, which the index drops as they end.
  const heads = [...(index.positionAssignments.get(head.id) ?? [])];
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
  index: OrganizationIndex = new OrganizationIndex(model),
): void {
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
  // A rebase can combine independently valid rows with different IDs.
  // Identify each excess name by scope and occurrence, independently of load order.
  const names = new Map<string, number>();
  function checkUnique(
    reason: string,
    scope: string | null,
    name: string,
  ): void {
    const key = JSON.stringify([reason, scope, name]);
    const count = names.get(key) ?? 0;
    names.set(key, count + 1);
    if (!count) return;
    errors.push({
      category: 'structure',
      severity: 'error',
      key: JSON.stringify([reason, scope, name, count]),
      reason,
      message:
        reason === 'DEPARTMENT_NAME_TAKEN'
          ? `Active departments named "${name}" share the same parent.`
          : `Active positions named "${name}" share the same department.`,
    });
  }
  for (const row of model.departments)
    if (row.status === 'active')
      checkUnique('DEPARTMENT_NAME_TAKEN', row.parentId, row.name);
  // A merge can combine roots created independently in the live organization and a draft.
  const roots = model.departments
    .filter((row) => row.parentId === null && row.status === 'active')
    .sort((left, right) => left.id.localeCompare(right.id));
  for (const row of roots.slice(1))
    errors.push({
      category: 'structure',
      severity: 'error',
      key: JSON.stringify(['MULTIPLE_ROOT_DEPARTMENTS', row.id]),
      reason: 'MULTIPLE_ROOT_DEPARTMENTS',
      message: `"${row.name}" is one of several active root departments.`,
    });
  for (const row of model.positions)
    if (row.status === 'active')
      checkUnique('POSITION_NAME_TAKEN', row.departmentId, row.name);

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

/** One row of a person's departments when saving their whole list: the department, whether they head it and whether it is their primary. */
export interface UserDepartmentRow {
  departmentId: string;
  isMain: boolean;
  isHead: boolean;
}

/**
 * Saves a person's whole list of departments at once. Departments missing from `rows` are left, new ones
 * are joined, a changed head flag sets or clears the head (replacing another head), and the primary row becomes
 * the primary department. A department whose row did not change keeps its assignments untouched, start date
 * included. An empty list leaves every department. The caller runs this inside one change, so any refusal saves nothing.
 */
export function setUserDepartments(
  model: OrganizationModel,
  userId: string,
  rows: readonly UserDepartmentRow[],
  defaults: AssignmentDefaults,
): void {
  const index = new OrganizationIndex(model);
  const ids = new Set<string>();
  for (const row of rows) {
    activeDepartment(index, row.departmentId);
    if (ids.has(row.departmentId))
      throw new TypeError('Each department may appear only once.');
    ids.add(row.departmentId);
  }
  if (rows.length && rows.filter((row) => row.isMain).length !== 1) {
    throw new OrganizationRuleError(
      'PRIMARY_REQUIRED',
      'Choose exactly one primary department.',
    );
  }
  const current = new Map(
    index
      .memberships(userId)
      .map((membership) => [membership.department.id, membership]),
  );
  for (const row of rows) {
    const before = current.get(row.departmentId);
    if (!before) addMembers(model, row.departmentId, [userId], defaults, index);
    if ((before?.isHead ?? false) !== row.isHead)
      setDepartmentHead(
        model,
        row.departmentId,
        userId,
        row.isHead,
        defaults,
        index,
      );
  }
  // The new primary is chosen while the previous one is still in place, so the primary rule prefers the head position there. Leaving
  // the previous primary first would let leaving hand the primary to the earliest remaining assignment, which the primary rule then keeps.
  const main = rows.find((row) => row.isMain);
  if (main) setMainDepartment(model, main.departmentId, userId, index);
  for (const id of current.keys())
    if (!ids.has(id)) removeMember(model, id, userId, defaults.today, index);
}

export interface TransferMembersResult {
  /** People whose primary department moved to the target. */
  done: string[];
  /** People whose primary department already was the target. */
  skipped: string[];
}

/**
 * Moves several people's primary department to one active department. Their previous primary department is
 * left (`end`) or kept as another department (`keep`); their other departments stay. People already primary there
 * are skipped, people already in the department get it as primary (so a head stays head), and others join it.
 */
export function transferMembers(
  model: OrganizationModel,
  userIds: readonly string[],
  departmentId: string,
  previousMain: 'end' | 'keep',
  defaults: AssignmentDefaults,
): TransferMembersResult {
  // One index for the whole batch: each rule keeps it current as it adds and ends assignments.
  const index = new OrganizationIndex(model);
  activeDepartment(index, departmentId);
  const done: string[] = [];
  const skipped: string[] = [];
  for (const userId of new Set(userIds)) {
    const memberships = index.memberships(userId);
    const main = memberships.find((row) => row.isMain)?.department.id;
    if (main === departmentId) {
      skipped.push(userId);
      continue;
    }
    if (!memberships.some((row) => row.department.id === departmentId))
      addMembers(model, departmentId, [userId], defaults, index);
    setMainDepartment(model, departmentId, userId, index);
    if (main !== undefined && previousMain === 'end')
      removeMember(model, main, userId, defaults.today, index);
    done.push(userId);
  }
  return { done, skipped };
}

/** What the people a change touches belonged to, and every department's head, before the change. */
export interface MembershipSnapshot {
  users: Map<string, Map<string, { isMain: boolean; isHead: boolean }>>;
  heads: Map<string, string>;
}

/** Capture before changing the model: the indexes share its rows, and ending an assignment changes them in place. */
export function captureMemberships(
  model: OrganizationModel,
  userIds: Iterable<string>,
): MembershipSnapshot {
  const index = new OrganizationIndex(model);
  const heads = new Map<string, string>();
  for (const department of model.departments) {
    if (department.status !== 'active') continue;
    const head = index.head(department.id);
    if (head) heads.set(department.id, head.userId);
  }
  const users = new Map(
    [...new Set(userIds)].map((userId) => [
      userId,
      new Map(
        index
          .memberships(userId)
          .map(({ department, isMain, isHead }) => [
            department.id,
            { isMain, isHead },
          ]),
      ),
    ]),
  );
  return { users, heads };
}

export type MembershipChange =
  | {
      type: 'join';
      userId: string;
      departmentId: string;
      isMain: boolean;
      isHead: boolean;
    }
  | { type: 'leave'; userId: string; departmentId: string }
  | { type: 'main'; userId: string; departmentId: string }
  | { type: 'head'; userId: string; departmentId: string; isHead: boolean };

export type MembershipWarning =
  /** The department's previous head becomes a regular member. */
  | { type: 'headReplaced'; departmentId: string; userId: string }
  /** The department had a head and has none afterwards. */
  | { type: 'noHead'; departmentId: string }
  /** The person had departments and has none afterwards. */
  | { type: 'noDepartment'; userId: string };

/**
 * The per-person changes (join, leave, new primary, becomes or stops being head) and the warnings a change
 * produces, compared against a snapshot taken before it. Used for both the dry run and the saved change.
 */
export function describeMembershipChanges(
  before: MembershipSnapshot,
  model: OrganizationModel,
): { changes: MembershipChange[]; warnings: MembershipWarning[] } {
  const after = captureMemberships(model, before.users.keys());
  const changes: MembershipChange[] = [];
  const warnings: MembershipWarning[] = [];
  for (const [userId, previous] of before.users) {
    const next = after.users.get(userId)!;
    for (const [departmentId, now] of next) {
      const old = previous.get(departmentId);
      if (!old) {
        changes.push({ type: 'join', userId, departmentId, ...now });
        continue;
      }
      if (now.isMain && !old.isMain)
        changes.push({ type: 'main', userId, departmentId });
      if (now.isHead !== old.isHead)
        changes.push({
          type: 'head',
          userId,
          departmentId,
          isHead: now.isHead,
        });
    }
    for (const departmentId of previous.keys())
      if (!next.has(departmentId))
        changes.push({ type: 'leave', userId, departmentId });
    if (previous.size && !next.size)
      warnings.push({ type: 'noDepartment', userId });
  }
  for (const [departmentId, head] of before.heads) {
    const now = after.heads.get(departmentId);
    if (now === head) continue;
    if (now === undefined) warnings.push({ type: 'noHead', departmentId });
    else if (!before.users.has(head))
      warnings.push({ type: 'headReplaced', departmentId, userId: head });
  }
  return { changes, warnings };
}
