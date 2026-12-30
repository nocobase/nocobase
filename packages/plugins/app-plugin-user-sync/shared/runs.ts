/** What the sync and history routes exchange with the pages. */
import type { ConnectionMode, RunResult } from './contracts.js';

export const ITEM_KINDS = ['user', 'department'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** In the order the pages list them. */
export const ITEM_RESULTS = [
  'create',
  'link',
  'update',
  'error',
  'ignore',
  'reminder',
] as const;
export type ItemResult = (typeof ITEM_RESULTS)[number];

export const REVIEW_ACTIONS = [
  'link',
  'create',
  'ignoreOnce',
  'ignoreAlways',
] as const;
export type ReviewAction = (typeof REVIEW_ACTIONS)[number];

/** `rename` gives the existing department another name. */
export const DEPARTMENT_ACTIONS = [
  'rename',
  'ignoreOnce',
  'ignoreAlways',
] as const;
export type DepartmentAction = (typeof DEPARTMENT_ACTIONS)[number];

/** What happened to an item, or why. The pages have a text for each code. */
export const NOTE_CODES = [
  'PERMISSION_SET_MISSING',
  'CHANGED_SINCE_REVIEW',
  'WRITE_FAILED',
  'IGNORED_ONCE',
  'IGNORED_ALWAYS',
  'CREATE_DISABLED',
  'SOURCE_DISABLED',
  'SOURCE_MISSING',
  'LOCAL_DISABLED',
  'LOCAL_DELETED',
  'LINKED_AUTO',
  'LINKED_DISABLED',
  'PROFILE_KEPT',
  'PROFILE_TAKEN',
  'USERNAME_EMPTY',
  'EMAIL_MISSING',
  'EMAIL_TAKEN',
  'EMAIL_SHARED',
  'EMAIL_KEPT',
  'DEPARTMENT_NAME_INVALID',
  'REPORTING_CYCLE',
  'DEPARTMENT_RENAMED',
  'DEPARTMENT_MOVED_BACK',
  'DEPARTMENT_STAY',
  'DEPARTMENT_SKIPPED',
  'DEPARTMENT_RECREATED',
  'DEPARTMENT_NAME_CONVERTED',
  'PARENT_SKIPPED',
  'MEMBERSHIP_NOT_WRITTEN',
  'MEMBERSHIP_KEPT',
  'LEADER_VACANT',
] as const;
export type NoteCode = (typeof NOTE_CODES)[number];

export interface ItemNote {
  readonly code: NoteCode;
  readonly params?: Readonly<Record<string, string>>;
}

export const CHANGE_FIELDS = [
  'account',
  'name',
  'email',
  'primaryDepartment',
  'department',
  'parent',
] as const;
export interface ItemChange {
  /**
   * `account` names the account a user was linked to. `primaryDepartment` and `department`, an additional one, belong to
   * users and `parent` to departments; all three name a department with those above it.
   */
  readonly field: (typeof CHANGE_FIELDS)[number];
  readonly from: string | null;
  readonly to: string | null;
}

export interface RunCounts {
  readonly created: number;
  readonly linked: number;
  readonly updated: number;
  readonly errors: number;
  readonly ignored: number;
  readonly reminders: number;
}

export type RunStatus = 'draft' | 'writing' | 'finished';
export type RunPhase = 'reading' | 'ready' | 'readFailed';

export interface RunIssue {
  readonly item: string;
  readonly code: 'MISSING_ID' | 'UNREADABLE';
}

export interface RunView {
  readonly id: string;
  readonly sourceId: string;
  readonly sourceName: string;
  readonly sourceTypeLabel: string;
  readonly connectionMode: ConnectionMode;
  readonly actorName: string;
  readonly status: RunStatus;
  readonly phase: RunPhase | null;
  /** Why the source could not be read, in the language of the request. */
  readonly error: { readonly code: string; readonly message: string } | null;
  readonly invalidReason: 'sourceChanged' | 'sourceDeleted' | null;
  readonly result: RunResult | null;
  /** Expected while it is a draft with a preview, and what happened once it finished. */
  readonly counts: RunCounts;
  readonly planVersion: string | null;
  /** Whether confirming the preview writes anything. */
  readonly hasWrites: boolean;
  /** How many users have to be reviewed. */
  readonly reviewCount: number;
  /** How many departments have to be reviewed. */
  readonly departmentReviewCount: number;
  readonly usersRead: number | null;
  readonly departmentsRead: number | null;
  readonly complete: boolean;
  readonly issues: readonly RunIssue[];
  /** Past the time it should have finished by. */
  readonly overdue: boolean;
  readonly syncUsers: boolean;
  readonly syncDepartments: boolean;
  readonly startedAt: string;
  readonly finishedAt: string | null;
}

export interface ReviewAccount {
  readonly id: string;
  readonly name: string;
  readonly username: string | null;
  /** `null` when the account has none and only holds a placeholder. */
  readonly email: string | null;
  readonly disabled: boolean;
  readonly match: 'username' | 'email' | 'both';
  /** Why it cannot be linked. */
  readonly blocked:
    'deleted' | 'service' | 'unrestricted' | 'linkedOther' | null;
  /** The source that updates its name and email, and whether this sync would take that over. */
  readonly owner: {
    readonly name: string;
    readonly after: 'kept' | 'taken';
  } | null;
}

export interface ReviewUser {
  /** Names the user when choices are sent. */
  readonly position: number;
  readonly externalId: string;
  readonly name: string | null;
  readonly username: string | null;
  readonly email: string | null;
  readonly candidates: readonly ReviewAccount[];
  readonly nameDiffers: boolean;
  /** Several users of the source match the same account. */
  readonly shared: boolean;
  readonly actions: readonly ReviewAction[];
  /** `link in bulk` applies to it. */
  readonly bulkLinkable: boolean;
  readonly preset: {
    readonly action: ReviewAction;
    readonly targetId: string | null;
  } | null;
}

/** A department of the source whose name another department has in the same place. */
export interface ReviewDepartment {
  /** Names the department when choices are sent. */
  readonly position: number;
  readonly externalId: string;
  /** The external ID of the department above it in the source. */
  readonly parentId: string | null;
  readonly name: string;
  /** The names of the departments above it after the sync. */
  readonly parentPath: readonly string[];
  readonly existing: {
    readonly id: string;
    readonly name: string;
    readonly memberCount: number;
    /** The other source that syncs it. It cannot be renamed then. */
    readonly sourceName: string | null;
    /** This source synced it before and does not have it any more. */
    readonly wasSynced: boolean;
  };
  readonly canRename: boolean;
  /** Synced before, so ignoring it keeps its name and place. */
  readonly stays: boolean;
  /** A free name for the existing department. */
  readonly suggestedName: string;
  /** Where in `RunReview.levels` the names of its place are. */
  readonly level: number;
  /** Everything below it that follows its choice, parents first. */
  readonly children: readonly {
    readonly externalId: string;
    readonly name: string;
    readonly parentId: string;
  }[];
  readonly preset: DepartmentChoiceView | null;
}

export interface DepartmentChoiceView {
  readonly action: DepartmentAction;
  readonly newName: string | null;
}

export interface RunReview {
  readonly departments: readonly ReviewDepartment[];
  /** The names taken in each place that has a department to review, in lower case. */
  readonly levels: readonly (readonly string[])[];
  readonly users: readonly ReviewUser[];
}

export interface DepartmentChoiceInput {
  readonly item: number;
  readonly action: DepartmentAction;
  readonly newName?: string;
}

export interface UserChoice {
  readonly item: number;
  readonly action: ReviewAction;
  /** Only needed when more than one account can be linked. */
  readonly targetId?: string;
}

export interface PreviewSummary {
  readonly planVersion: string;
  readonly counts: RunCounts;
  readonly hasWrites: boolean;
}

export interface RunItem {
  readonly externalId: string;
  readonly kind: ItemKind;
  readonly name: string | null;
  readonly username: string | null;
  readonly email: string | null;
  /** The names of the departments above a department. */
  readonly path: readonly string[];
  /** `null` for a department nothing happens to, which only a preview lists. */
  readonly result: ItemResult | null;
  readonly accountWritten: boolean;
  readonly departmentWritten: boolean;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[];
}

export interface RunItemListMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  /** How many items have each result, whatever `result` asks for. */
  readonly results: Readonly<Partial<Record<ItemResult, number>>>;
  readonly planVersion: string | null;
  /** The department the source's departments go below, in a preview of departments. */
  readonly root: {
    readonly path: readonly string[];
    readonly created: boolean;
  } | null;
}

export interface RunSummary {
  readonly id: string;
  readonly sourceId: string;
  readonly sourceName: string;
  readonly sourceDeleted: boolean;
  readonly result: RunResult;
  readonly counts: RunCounts;
  readonly actorName: string;
  readonly startedAt: string;
  readonly finishedAt: string | null;
}

export interface RunSource {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly deleted: boolean;
}

export interface IgnoredItem {
  readonly kind: ItemKind;
  readonly externalId: string;
  readonly name: string | null;
  readonly actorName: string;
  readonly createdAt: string;
}

export interface ListMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}
