import type { RunIssue } from '../../shared/runs.js';
import { UserSyncSourceError, type UserSyncSnapshot } from '../source-types.js';
import { serverText } from '../text.js';
import type { PlanUser } from './types.js';

/** The most one sync reads. A larger directory has to be split into several sources. */
export const USER_LIMIT = 20_000;
export const DEPARTMENT_LIMIT = 5_000;
/** The longest value that still fits its column. */
const EXTERNAL_ID_LENGTH = 320;
const NAME_LENGTH = 255;
const EMAIL_LENGTH = 320;
/** How many unreadable entries are named; the rest is only counted by `complete`. */
const ISSUE_LIMIT = 200;

export interface CheckedSnapshot {
  readonly users: readonly PlanUser[];
  readonly issues: readonly RunIssue[];
  /** Every user in scope is in `users`. */
  readonly complete: boolean;
}

/**
 * Refuses a snapshot that breaks the rules of the interface, whoever wrote the source plugin: a wrong external ID would
 * give one person's account to another. A single value that cannot be stored is only left out.
 */
export function checkSnapshot(snapshot: UserSyncSnapshot): CheckedSnapshot {
  if (!isObject(snapshot) || !Array.isArray(snapshot.users)) throw invalid();
  // Not asked for: what a source returns nevertheless was not agreed to be synced.
  if (snapshot.departments !== undefined) throw invalid();
  if (!Array.isArray(snapshot.issues)) throw invalid();
  if (snapshot.users.length > USER_LIMIT)
    throw new UserSyncSourceError(
      'INCOMPLETE',
      serverText('connection.tooManyUsers'),
    );
  const seen = new Set<string>();
  const users = snapshot.users.map((user): PlanUser => {
    if (!isObject(user)) throw invalid();
    const { id } = user;
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      id.length > EXTERNAL_ID_LENGTH ||
      seen.has(id)
    )
      throw invalid();
    seen.add(id);
    const email = textOf(user.email, EMAIL_LENGTH)?.toLowerCase() ?? null;
    return {
      externalId: id,
      username: textOf(user.username, NAME_LENGTH),
      email: email && /^[^\s@]+@[^\s@]+$/u.test(email) ? email : null,
      name: textOf(user.name, NAME_LENGTH),
      disabled: user.disabled === true,
    };
  });
  return {
    users,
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

function textOf(value: unknown, length: number): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  return text && text.length <= length ? text : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const invalid = (): UserSyncSourceError =>
  new UserSyncSourceError('INVALID_DATA');
