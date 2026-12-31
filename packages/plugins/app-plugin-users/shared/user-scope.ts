/** Context a host can supply without exposing any values to the editor. */
export interface UserScopeCapabilities {
  readonly subject?: boolean;
  readonly variables?: boolean;
}

/** Dependencies of one condition after parameter validation. */
export interface UserScopeNeeds {
  readonly subject?: boolean;
  readonly variables?: readonly string[];
}

/** A short text whoever reads it sees in their own language; `text` is the readable English fallback. */
export interface UserScopeText {
  readonly text: string;
  readonly i18nKey?: string;
  readonly i18nNs?: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

/** One step of how a condition reached its people, such as a department it looked in. */
export interface UserScopeTraceStep {
  readonly label: UserScopeText;
  /** Why the step went on or ended, such as "no leader". */
  readonly note?: UserScopeText;
  /** People the step passed through, such as the first-level superiors on the way to the second level. */
  readonly userIds?: readonly string[];
}
