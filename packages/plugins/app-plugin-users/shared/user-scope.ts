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
