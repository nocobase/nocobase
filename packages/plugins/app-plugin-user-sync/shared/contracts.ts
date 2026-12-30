/** What the `/api/userSync` routes exchange with the settings pages. */

export type ConnectionMode = 'authenticator' | 'standalone';

/** Why a source cannot be synced, in the order they are checked. */
export const SOURCE_PROBLEMS = [
  'pluginDisabled',
  'authenticatorMissing',
  'identityChanged',
  'parentMissing',
  'departmentPluginOff',
  'departmentPluginOffOnly',
] as const;
export type SourceProblem = (typeof SOURCE_PROBLEMS)[number];

export const RUN_RESULTS = ['success', 'partial', 'failed'] as const;
export type RunResult = (typeof RUN_RESULTS)[number];

export const SOURCE_ORDERS = [
  'createdAt',
  'createdAt desc',
  'name',
  'name desc',
  'lastRunAt',
  'lastRunAt desc',
] as const;
export type SourceOrder = (typeof SOURCE_ORDERS)[number];

/** Values of a source's connection or options, by field path. */
export type SettingValues = Readonly<Record<string, unknown>>;

export interface UserSettings {
  readonly enabled: boolean;
  readonly linkByUsername: boolean;
  readonly linkByEmail: boolean;
  readonly createAccounts: boolean;
}

export interface DepartmentSettings {
  readonly enabled: boolean;
  readonly parentId: string | null;
  readonly createDepartment: boolean;
  readonly departmentName: string | null;
}

export interface SourceLastRun {
  readonly id: string;
  readonly result: RunResult;
  readonly startedAt: string;
}

export interface SourceSummary {
  readonly id: string;
  readonly name: string;
  readonly sourceType: string;
  readonly sourceTypeLabel: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticatorLabel: string | null;
  readonly syncUsers: boolean;
  readonly syncDepartments: boolean;
  readonly problems: readonly SourceProblem[];
  readonly lastRun: SourceLastRun | null;
}

/** The sync that is being written now; at most one exists. */
export interface WritingRun {
  readonly runId: string;
  readonly sourceId: string;
  readonly sourceName: string;
  /** Past the time it should have finished by. */
  readonly overdue: boolean;
}

export interface SourceListMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly writing: WritingRun | null;
  /** Whether the application can save settings changed on the page. */
  readonly storeWritable: boolean;
  /** Whether an enabled plugin offers a kind of source to add. */
  readonly hasSourceTypes: boolean;
}

export interface SourceDetail {
  readonly id: string;
  readonly name: string;
  readonly sourceType: string;
  readonly sourceTypeLabel: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticator: string | null;
  readonly authenticatorLabel: string | null;
  /** A secret is `{ set: true }`, never its value. */
  readonly connection: SettingValues;
  readonly options: SettingValues;
  readonly users: UserSettings;
  readonly departments: DepartmentSettings;
  readonly createdAt: string;
  /** Data was written, or is being written, so the source has to keep pointing at the same directory. */
  readonly identityLocked: boolean;
  readonly version: string;
  readonly problems: readonly SourceProblem[];
  /** People and departments that are always ignored. */
  readonly ignoredCount: number;
}

export interface SourceInput {
  readonly name: string;
  readonly sourceType: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticator?: string | null;
  readonly connection?: SettingValues;
  readonly options?: SettingValues;
  readonly users: UserSettings;
  readonly departments: DepartmentSettings;
}

/** A change of a source; fields left out keep their value. `version` is the one `SourceDetail` came with. */
export type SourceChange = Partial<Omit<SourceInput, 'sourceType'>> & {
  readonly version: string;
};

export interface SettingFieldView {
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean' | 'array';
  readonly label: string;
  readonly description?: string;
  readonly required: boolean;
  readonly secret: boolean;
  readonly options?: readonly {
    readonly value: string;
    readonly label: string;
  }[];
  readonly placeholder?: string;
  /** Only shown while this is synced. */
  readonly onlyFor?: 'users' | 'departments';
}

export interface AuthenticatorChoice {
  readonly name: string;
  readonly label: string;
  readonly enabled: boolean;
  /** The source that already uses it; one authenticator serves one source. */
  readonly usedBySourceId: string | null;
}

export interface SourceTypeView {
  readonly type: string;
  readonly label: string;
  /** Empty when the type only works through an authenticator. */
  readonly connectionFields: readonly SettingFieldView[];
  readonly optionFields: readonly SettingFieldView[];
  readonly identityFields: readonly string[];
  readonly supportsStandalone: boolean;
  readonly supportsAuthenticator: boolean;
  readonly canTest: boolean;
  readonly authenticators: readonly AuthenticatorChoice[];
}

export interface SourceTypeListMeta {
  readonly total: number;
  /** Whether a department plugin is enabled, which syncing departments needs. */
  readonly departmentsAvailable: boolean;
}

export interface DefaultsPreview {
  readonly options: SettingValues;
  /** Paths of secret options that have a default the administrator has to enter. */
  readonly secretFields: readonly string[];
}

export interface ParentDepartment {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  /** `syncedBySource`: the source's own department, or one below it. */
  readonly disabledReason: 'syncedBySource' | null;
}

export type ConnectionErrorCode =
  | 'CONFIG_INVALID'
  | 'UNREACHABLE'
  | 'ACCESS_DENIED'
  | 'INCOMPLETE'
  | 'INVALID_DATA'
  | 'UNKNOWN';
