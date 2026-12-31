/** What a sync works out before it writes: the data read, what it was compared with, and what will happen. */
import type {
  DepartmentAction,
  ItemChange,
  ItemNote,
  ItemResult,
  ReviewAction,
} from '../../shared/runs.js';
import type { UserSyncAccountPolicy } from '../source-types.js';

/** A user of the source after `checkSnapshot()`: trimmed, and without values that cannot be stored. */
export interface PlanUser {
  readonly externalId: string;
  readonly username: string | null;
  readonly email: string | null;
  readonly name: string | null;
  readonly disabled: boolean;
  /** The departments in the source by external ID; `null` when they were not read, which changes nothing. */
  readonly departments: readonly string[] | null;
  readonly primaryDepartmentId: string | null;
}

/** A department of the source. Its name is what the source says; the plan makes it fit. */
export interface PlanDepartment {
  readonly externalId: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly path: string | null;
}

export type SourceState = 'active' | 'disabled' | 'missing';

/** One source an account belongs to, from `userSyncUsers`. */
export interface AccountLink {
  readonly sourceId: string;
  readonly externalId: string;
  readonly linkedAt: string;
  readonly state: SourceState;
  /** This source updates the name and the email of the account. */
  readonly owned: boolean;
  /** The memberships this source created. */
  readonly assignmentIds: readonly string[];
  /** The department this source last called the primary one. */
  readonly primaryDepartmentId: string | null;
}

/** A current membership of an account. */
export interface AccountAssignment {
  readonly id: string;
  readonly departmentId: string;
  readonly primary: boolean;
  readonly leader: boolean;
  readonly startedAt: string;
}

/** An account as it was when the source was read. */
export interface AccountBase {
  readonly id: string;
  readonly name: string;
  readonly username: string | null;
  readonly email: string;
  readonly disabled: boolean;
  readonly deleted: boolean;
  readonly service: boolean;
  /** Holds a permission set without restrictions. Only worked out for accounts that could be linked. */
  readonly unrestricted: boolean;
  /** The external IDs the account is bound to for signing in through the source's authenticator. */
  readonly boundIds: readonly string[];
  readonly links: readonly AccountLink[];
  /** Empty while departments are not synced. */
  readonly assignments: readonly AccountAssignment[];
}

/** Which accounts one user of the source leads to. Compared again right before the user is written. */
export interface UserBase {
  /** The account signing in with this external ID leads to. */
  readonly boundTo: string | null;
  /** The account an earlier sync of this source recorded. */
  readonly mappedTo: string | null;
  readonly byUsername: string | null;
  readonly byEmail: string | null;
  /** Every account named above. */
  readonly accounts: readonly AccountBase[];
}

/** Another configured source, for deciding which one updates an account. */
export interface PlanSource {
  readonly name: string;
  readonly syncUsers: boolean;
  readonly syncDepartments: boolean;
}

/** The settings a sync keeps from its start to its end. Later changes apply to the next sync. */
export interface PlanSettings {
  readonly linkByUsername: boolean;
  readonly linkByEmail: boolean;
  readonly createAccounts: boolean;
  readonly policy: Required<UserSyncAccountPolicy>;
  /** Where departments go; `null` while they are not synced. */
  readonly departments: DepartmentPlacement | null;
}

export interface DepartmentPlacement {
  /** The existing department everything goes below; `null` for the top level. */
  readonly parentId: string | null;
  /** A department to create below `parentId` for this source. */
  readonly containerName: string | null;
}

export interface Choice {
  readonly action: ReviewAction;
  readonly targetId: string | null;
}

export interface PlanInput {
  readonly sourceId: string;
  readonly sourceName: string;
  /** The part of placeholder emails that tells sources apart, and the provider accounts are bound to. */
  readonly providerId: string;
  readonly settings: PlanSettings;
  /** Every user was read, so whoever is missing has left the source. */
  readonly complete: boolean;
  readonly sources: Readonly<Record<string, PlanSource>>;
  /** Decides the order in which sources took over an account that this sync links. */
  readonly now: string;
  readonly users: readonly PlanEntry[];
  /** What happens to the departments; `null` while they are not synced. */
  readonly departments: DepartmentsPlan | null;
}

export interface PlanEntry {
  /** `null` for someone who was synced before and is no longer in the source. */
  readonly user: PlanUser | null;
  readonly externalId: string;
  readonly base: UserBase;
  /** Chosen in an earlier sync; restoring it in the settings of the source ends it. */
  readonly alwaysIgnored: boolean;
  readonly choice: Choice | null;
}

/** What to do with an account. `none` still records that the user was seen, once an account is known. */
export interface UserPlan {
  readonly action: 'create' | 'link' | 'update' | 'none';
  /** The account to link, update or record; `null` for a new account and for a user that stays out. */
  readonly accountId: string | null;
  readonly create?: {
    readonly name: string;
    readonly username: string | null;
    readonly email: string;
  };
  readonly profile?: { readonly name?: string; readonly email?: string };
  /** This source updates the account from now on. */
  readonly owns: boolean;
  /** Linked without asking, so the names have to be the same still. */
  readonly auto: boolean;
  /** What to do with the departments of the account; missing when they stay as they are. */
  readonly membership?: MembershipPlan;
}

/**
 * The key of a department: its ID, or `+` and its external ID while it does not exist yet. `NEW_CONTAINER` stands for
 * the department the source's settings ask for.
 */
export type DepartmentKey = string;
export const NEW_CONTAINER: DepartmentKey = '+';

export interface MembershipPlan {
  /** Whether a membership or the primary department changes. Otherwise only `marker` is kept. */
  readonly changes: boolean;
  readonly add: readonly DepartmentKey[];
  /** The IDs of the memberships that end. */
  readonly remove: readonly string[];
  /** The departments of those memberships. */
  readonly leaves: readonly string[];
  readonly primary: DepartmentKey | null;
  /** What this source calls the primary department. */
  readonly marker: { readonly departmentId: DepartmentKey | null };
}

export interface ReviewCandidate {
  readonly accountId: string;
  readonly match: 'username' | 'email' | 'both';
  readonly blocked:
    'deleted' | 'service' | 'unrestricted' | 'linkedOther' | null;
}

/** Why a user has to be reviewed. */
export interface UserReview {
  readonly candidates: readonly ReviewCandidate[];
  /** Other users of the source match the same account. */
  readonly shared: boolean;
  readonly noName: boolean;
  readonly nameDiffers: boolean;
  readonly bulkLinkable: boolean;
}

export interface PlannedItem {
  readonly result: ItemResult | null;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[];
  readonly plan: UserPlan;
  readonly review: UserReview | null;
}

/** A department of this system. */
export interface DirectoryDepartment {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
}

/** The departments as they were when the source was read. */
export interface DirectoryBase {
  readonly departments: readonly DirectoryDepartment[];
  /** The department each external ID belongs to, also when it was deleted since. */
  readonly mapped: Readonly<Record<string, string>>;
  /** The department created for these settings, also when it was deleted since. */
  readonly containerId: string | null;
  /** The other source that syncs a department, by department. */
  readonly owners: Readonly<Record<string, string>>;
  readonly leaders: Readonly<Record<string, readonly string[]>>;
  readonly members: Readonly<Record<string, number>>;
  /** Where the source's departments went last time; missing before the first sync. */
  readonly lastRoot?: string | null;
}

export interface DepartmentChoice {
  readonly action: DepartmentAction;
  /** The new name of the existing department. */
  readonly newName: string | null;
}

export interface DepartmentEntry {
  /** `null` for a department that was synced before and is no longer in the source. */
  readonly department: PlanDepartment | null;
  readonly externalId: string;
  readonly alwaysIgnored: boolean;
  readonly choice: DepartmentChoice | null;
}

export interface DepartmentPlan {
  readonly action: 'create' | 'update' | 'none';
  /** The department it belongs to; `null` when there is none and none is created. */
  readonly key: DepartmentKey | null;
  /** The name and the place after the sync. */
  readonly name: string;
  readonly parentKey: DepartmentKey | null;
  /** The existing department that gives its name away. */
  readonly rename?: { readonly id: string; readonly newName: string };
}

/** Why a department has to be reviewed: another one has its name in the same place. */
export interface DepartmentReview {
  readonly existingId: string;
  /** The other source that syncs the existing department, which therefore cannot be renamed. */
  readonly owner: string | null;
}

export interface PlannedDepartment {
  readonly result: ItemResult | null;
  readonly notes: readonly ItemNote[];
  readonly changes: readonly ItemChange[];
  /** The names of the departments above it after the sync. */
  readonly path: readonly string[];
  readonly plan: DepartmentPlan;
  readonly review: DepartmentReview | null;
}

export interface DepartmentsPlan {
  /** In the order of the entries. */
  readonly items: readonly PlannedDepartment[];
  /** The department everything goes below. */
  readonly root: DepartmentKey | null;
  /** The name of the department to create for the source, if any. */
  readonly container: string | null;
  /** The department each one of the source belongs to after the sync, by external ID; others are not synced. */
  readonly targets: ReadonlyMap<string, DepartmentKey>;
  /** The names the departments of the source have after the sync, by external ID. */
  readonly sourceNames: ReadonlyMap<string, string>;
  readonly before: DepartmentTree;
  readonly after: DepartmentTree;
  /** A department with those above it, before and after the sync. */
  readonly names: {
    readonly from: (key: DepartmentKey | null) => string | null;
    readonly to: (key: DepartmentKey | null) => string | null;
    /** The same after the sync, name by name. */
    readonly path: (key: DepartmentKey | null) => readonly string[];
  };
  readonly leaders: DirectoryBase['leaders'];
}

export type DepartmentTree = ReadonlyMap<
  DepartmentKey,
  { readonly name: string; readonly parentId: DepartmentKey | null }
>;
