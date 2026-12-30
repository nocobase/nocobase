/**
 * The interface of a sync source plugin. Experimental: it may still change until a second platform uses it.
 *
 * A source plugin only reads a directory and returns it in one format. User sync matches accounts, asks about
 * duplicates, writes and keeps the history, the same way for every source.
 */

/** A text shown in the user's language; `defaultValue` appears when the plugin has no translation. */
export interface UserSyncText {
  readonly key: string;
  /** The i18n namespace, which is the plugin's package name. */
  readonly ns: string;
  readonly defaultValue: string;
}

/** The values of a connection or of the source's options. Secrets arrive decrypted. */
export type UserSyncSettings = Readonly<Record<string, unknown>>;

/** One field of a settings form, for `connectionFields` and `optionFields` alike. */
export interface UserSyncField {
  /** Where the value is kept, such as `baseUrl` or `tls.ca`. */
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean' | 'array';
  readonly label: UserSyncText;
  /** Shown below the field. */
  readonly description?: UserSyncText;
  readonly required?: boolean;
  /** Never shown again once saved. */
  readonly secret?: boolean;
  /** The values to choose from. */
  readonly options?: readonly (
    string | { readonly value: string; readonly label: UserSyncText | string }
  )[];
  readonly placeholder?: string;
  /** For `optionFields`: only shown, required and validated while the source syncs users, or departments. */
  readonly onlyFor?: 'users' | 'departments';
  /** Why a value cannot be used, or `null`. */
  readonly validate?: (value: unknown) => UserSyncText | null;
}

/** How accounts are treated, taken from the authenticator. What it leaves out uses the default. */
export interface UserSyncAccountPolicy {
  /** Update the name at every sync. Default `true`. */
  readonly updateName?: boolean;
  /** Update the email at every sync. Default `false`. */
  readonly updateEmail?: boolean;
  /** Assigned only when an account is created. Default none. */
  readonly permissionSets?: readonly string[];
}

/** Turns an authenticator's settings into a connection. Neither function connects to the source. */
export interface UserSyncAuthenticatorSupport {
  /** The authenticator type, such as `ldap`. */
  readonly type: string;
  /** Throw `CONFIG_INVALID` when a setting the connection needs is missing. */
  toConnection(entry: UserSyncSettings): UserSyncSettings;
  accountPolicy?(entry: UserSyncSettings): UserSyncAccountPolicy;
}

export interface UserSyncReadContext {
  /** The source's options, with defaults filled in for what was left empty. */
  readonly options: UserSyncSettings;
  readonly includeUsers: boolean;
  readonly includeDepartments: boolean;
  /** Aborted when the sync is cancelled or takes too long. */
  readonly signal: AbortSignal;
}

export interface UserSyncUser {
  /** The external ID. It must never change for a person. */
  readonly id: string;
  readonly username?: string;
  readonly email?: string;
  /** Leave it out when the source has none; do not repeat the username. */
  readonly name?: string;
  /** Disabled in the source. */
  readonly disabled?: boolean;
  /** An empty array means the user belongs to no department. */
  readonly departments?: readonly {
    readonly id: string;
    readonly isLeader?: boolean;
  }[];
  readonly primaryDepartmentId?: string;
  /** Only for troubleshooting, such as a DN. */
  readonly path?: string;
}

export interface UserSyncDepartment {
  readonly id: string;
  readonly name: string;
  /** `null` for a top-level department of the source. */
  readonly parentId: string | null;
  readonly path?: string;
}

/** An entry that could not be read. */
export interface UserSyncIssue {
  /** A name or path. */
  readonly item: string;
  readonly code: 'MISSING_ID' | 'UNREADABLE';
}

export interface UserSyncSnapshot {
  readonly users?: readonly UserSyncUser[];
  readonly departments?: readonly UserSyncDepartment[];
  readonly issues: readonly UserSyncIssue[];
}

export type UserSyncSourceErrorCode =
  /** The settings cannot be used. */
  | 'CONFIG_INVALID'
  /** The source cannot be reached. */
  | 'UNREACHABLE'
  /** Wrong credentials, or no permission. */
  | 'ACCESS_DENIED'
  /** Interrupted, timed out, or a limit was reached. */
  | 'INCOMPLETE'
  /** The data does not meet the rules. */
  | 'INVALID_DATA';

/** What a source throws when it cannot connect or read. `text` is what the administrator sees. */
export class UserSyncSourceError extends Error {
  public constructor(
    public readonly code: UserSyncSourceErrorCode,
    public readonly text?: UserSyncText | string,
  ) {
    super(code);
    this.name = 'UserSyncSourceError';
  }
}

/** A kind of source, registered by a source plugin. It only reads: it matches no accounts and writes nothing. */
export interface UserSyncSourceType {
  /** A stable identifier, such as `ldap` or `hr`. Never change it once it is in use. */
  readonly type: string;
  readonly label: UserSyncText;
  /** Settings of this source besides its connection, such as the part of the directory to sync; may be empty. */
  readonly optionFields: readonly UserSyncField[];
  /** The settings of a separate connection. Without them a source can only use an authenticator. */
  readonly connectionFields?: readonly UserSyncField[];
  /** The `connectionFields` that decide the external ID. They cannot change once data was written. */
  readonly identityFields?: readonly string[];
  /** Provide it when a source can use an authenticator. Without it a source always has its own connection. */
  readonly authenticator?: UserSyncAuthenticatorSupport;
  /** Defaults of `optionFields` for a connection. It must not connect to the source. */
  defaultOptions?(connection: UserSyncSettings): UserSyncSettings;
  /** Tests a separate connection. Throw `UserSyncSourceError` when it fails. */
  test?(connection: UserSyncSettings, signal: AbortSignal): Promise<void>;
  /** Reads everything. Throw `UserSyncSourceError` when it fails; never return part of the data. */
  read(
    connection: UserSyncSettings,
    context: UserSyncReadContext,
  ): Promise<UserSyncSnapshot>;
}

export interface UserSyncSourceTypeRegistry {
  /** Adds a type and returns a function that removes it. */
  register(definition: UserSyncSourceType): () => void;
  get(type: string): UserSyncSourceType | undefined;
  list(): readonly UserSyncSourceType[];
}
