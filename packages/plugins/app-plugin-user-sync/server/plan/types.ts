/** What a sync works out before it writes: the data read, what it was compared with, and what will happen. */
import type {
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
}

/** The settings a sync keeps from its start to its end. Later changes apply to the next sync. */
export interface PlanSettings {
  readonly linkByUsername: boolean;
  readonly linkByEmail: boolean;
  readonly createAccounts: boolean;
  readonly policy: Required<UserSyncAccountPolicy>;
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
