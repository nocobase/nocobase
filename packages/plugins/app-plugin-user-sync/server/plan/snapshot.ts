import type { RunIssue } from '../../shared/runs.js';
import {
  UserSyncSourceError,
  type UserSyncSnapshot,
  type UserSyncUser,
} from '../source-types.js';
import { serverText } from '../text.js';
import type { PlanDepartment, PlanUser } from './types.js';

/**
 * The most one sync reads. A larger directory has to be split into several sources. Writing the departments holds the
 * lock of the department directory, and whoever saves there gives up after ten seconds: this many take up to five on
 * MySQL with the change log of the Enterprise department plugin, twice as many nine.
 */
export const USER_LIMIT = 10_000;
export const DEPARTMENT_LIMIT = 2_500;
/** The longest value that still fits its column. */
const EXTERNAL_ID_LENGTH = 320;
const NAME_LENGTH = 255;
const EMAIL_LENGTH = 320;
const PATH_LENGTH = 1000;
/** How many unreadable entries are named; the rest is only counted by `complete`. */
const ISSUE_LIMIT = 200;

/** What a sync asked the source for. */
export interface SnapshotScope {
  readonly users: boolean;
  readonly departments: boolean;
}

export interface CheckedSnapshot {
  readonly users: readonly PlanUser[];
  readonly departments: readonly PlanDepartment[];
  readonly issues: readonly RunIssue[];
  /** Everything in scope is in `users` and `departments`. */
  readonly complete: boolean;
}

/**
 * Refuses a snapshot that breaks the rules of the interface, whoever wrote the source plugin: a wrong external ID would
 * give one person's account to another. A single value that cannot be stored is only left out.
 */
export function checkSnapshot(
  snapshot: UserSyncSnapshot,
  scope: SnapshotScope,
): CheckedSnapshot {
  if (!isObject(snapshot) || !Array.isArray(snapshot.issues)) throw invalid();
  // What a source returns without being asked was not agreed to be synced, and what it leaves out was not read.
  if (
    Array.isArray(snapshot.users) !== scope.users ||
    Array.isArray(snapshot.departments) !== scope.departments
  )
    throw invalid();
  const { users: people = [], departments: units = [] } = snapshot;
  if (people.length > USER_LIMIT)
    throw new UserSyncSourceError(
      'INCOMPLETE',
      serverText('connection.tooManyUsers'),
    );
  if (units.length > DEPARTMENT_LIMIT)
    throw new UserSyncSourceError(
      'INCOMPLETE',
      serverText('connection.tooManyDepartments'),
    );
  const departments = checkDepartments(units);
  const known = scope.departments
    ? new Set(departments.map(({ externalId }) => externalId))
    : null;
  const seen = new Set<string>();
  const users = people.map((user): PlanUser => {
    if (!isObject(user)) throw invalid();
    const id = checkId(user.id, seen);
    const email = textOf(user.email, EMAIL_LENGTH)?.toLowerCase() ?? null;
    return {
      externalId: id,
      username: textOf(user.username, NAME_LENGTH),
      email: email && /^[^\s@]+@[^\s@]+$/u.test(email) ? email : null,
      name: textOf(user.name, NAME_LENGTH),
      disabled: user.disabled === true,
      ...checkMemberships(user, known),
    };
  });
  return {
    users,
    departments,
    issues: snapshot.issues.slice(0, ISSUE_LIMIT).map((issue) => ({
      item: textOf(isObject(issue) ? issue.item : '', NAME_LENGTH) ?? '',
      code:
        isObject(issue) && issue.code === 'MISSING_ID'
          ? 'MISSING_ID'
          : 'UNREADABLE',
    })),
    complete: snapshot.issues.length === 0,
  };
}

function checkId(id: unknown, seen: Set<string>): string {
  if (
    typeof id !== 'string' ||
    !id.trim() ||
    id.length > EXTERNAL_ID_LENGTH ||
    seen.has(id)
  )
    throw invalid();
  seen.add(id);
  return id;
}

function checkDepartments(
  units: NonNullable<UserSyncSnapshot['departments']>,
): PlanDepartment[] {
  const seen = new Set<string>();
  const parents = new Map<string, string | null>();
  const departments = units.map((unit): PlanDepartment => {
    if (!isObject(unit)) throw invalid();
    const externalId = checkId(unit.id, seen);
    const parentId = unit.parentId ?? null;
    parents.set(externalId, parentId);
    return {
      externalId,
      name: typeof unit.name === 'string' ? unit.name : '',
      parentId,
      path: textOf(unit.path, PATH_LENGTH),
    };
  });
  const placed = new Set<string>();
  for (const { externalId } of departments) {
    const trail = new Set<string>();
    let id: string | null = externalId;
    while (id !== null && !placed.has(id)) {
      const parent = parents.get(id);
      if (parent === undefined || trail.has(id)) throw invalid();
      trail.add(id);
      id = parent;
    }
    for (const done of trail) placed.add(done);
  }
  return departments;
}

/** Departments of a user that were not read are `null`; an empty list says that there are none. */
function checkMemberships(
  { departments, primaryDepartmentId }: Partial<UserSyncUser>,
  known: ReadonlySet<string> | null,
): Pick<PlanUser, 'departments' | 'primaryDepartmentId'> {
  if (departments === undefined) {
    if (primaryDepartmentId !== undefined) throw invalid();
    return { departments: null, primaryDepartmentId: null };
  }
  if (!known || !Array.isArray(departments)) throw invalid();
  const ids = new Set<string>();
  for (const department of departments) {
    if (!isObject(department) || !known.has(department.id as string))
      throw invalid();
    ids.add(department.id as string);
  }
  if (ids.size === 0) {
    if (primaryDepartmentId !== undefined) throw invalid();
    return { departments: [], primaryDepartmentId: null };
  }
  if (primaryDepartmentId === undefined || !ids.has(primaryDepartmentId))
    throw invalid();
  return { departments: [...ids], primaryDepartmentId };
}

function textOf(value: unknown, length: number): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  return text && text.length <= length ? text : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const invalid = (): UserSyncSourceError =>
  new UserSyncSourceError('INVALID_DATA');
