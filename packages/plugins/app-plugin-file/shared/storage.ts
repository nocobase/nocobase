/**
 * A disk's driver: `fs`, `s3`, `oss` or one a plugin registered. A disk that a factory in the application's code opens
 * is `custom`.
 */
export type DiskDriver = string;
export type DiskVisibility = 'public' | 'private';
/**
 * Where a setting's current value comes from: the application's code, its configuration files or environment, the
 * configuration store settings pages save to, or Drive's own default.
 */
export type SettingSource = 'code' | 'config' | 'store' | 'default';
/** How files on the disk are downloaded. */
export type DiskUrls = 'application' | 'public' | 'signed';

/**
 * Why a disk cannot be used as configured: a code of its driver, such as `BUCKET_MISSING`, or one every disk can have:
 * `NOT_LOADED`, or `DRIVER_NOT_REGISTERED` when the plugin providing the driver is missing.
 */
export type DiskProblem = string;

export interface DiskLocation {
  /** fs: the directory relative to the application directory; null when it lies outside it. */
  readonly path: string | null;
  /** fs: whether the directory lies outside the application directory. */
  readonly outsideApp: boolean;
  /** s3 and oss: the bucket; null when it is empty. */
  readonly bucket: string | null;
  readonly region: string | null;
  /** s3: the host of a custom endpoint; oss: the host of its custom domain. Never any user information. */
  readonly endpointHost: string | null;
  /** Any other place, in the words of the driver. */
  readonly summary: string | null;
}

export interface DiskDescription {
  readonly name: string;
  readonly driver: DiskDriver;
  readonly location: DiskLocation;
  readonly visibility: DiskVisibility | null;
  readonly maxFileSizeMb: number;
  readonly urls: DiskUrls;
  readonly isDefault: boolean;
  readonly complete: boolean;
  readonly problems: readonly DiskProblem[];
  /** What the driver says about its problems, by code; a code without one is known to the page. */
  readonly problemMessages: Readonly<Record<string, string>>;
  /** Where the disk comes from; `store` only for a disk added at runtime. */
  readonly source: SettingSource;
  readonly sources: {
    readonly driver: SettingSource;
    readonly location: SettingSource;
    readonly visibility: SettingSource;
    readonly maxFileSizeMb: SettingSource;
    /** Where the settings deciding `urls` come from: the visibility and, for a local disk, its public URL. */
    readonly urls: SettingSource;
  };
}

/** `existing` runs only before a changed disk is saved: files already on it must stay readable. */
export type CheckStepName = 'write' | 'read' | 'url' | 'delete' | 'existing';
export type CheckStepStatus = 'passed' | 'failed' | 'skipped';

export interface CheckStep {
  readonly step: CheckStepName;
  readonly status: CheckStepStatus;
  /**
   * What the step found. `write`: the temporary file's key; `read`: the bytes compared; `url`: `APPLICATION` (the
   * application serves the file), `PUBLIC` or `SIGNED`; `delete`: nothing; `existing`: how many files were read.
   */
  readonly detail: string | null;
  /** A fixed code naming what failed, such as `WRITE_FAILED` or `CONFIG_INCOMPLETE`. */
  readonly reason: string | null;
  /** The failing error's own `name` or `code`, such as `AccessDenied`, when it is a plain identifier. */
  readonly errorName: string | null;
}

export interface CheckResult {
  readonly disk: string;
  readonly ok: boolean;
  readonly checkedAt: string;
  readonly steps: readonly CheckStep[];
}

/** A title as the browser receives it: plain text, or a key in a client locale namespace. */
export type FileUsageText =
  | string
  | {
      readonly key: string;
      readonly ns?: string;
      readonly defaultValue?: string;
    };

/**
 * How a stored file is downloaded.
 *
 * - `authenticated`: through the plugin's own routes, which require a signed-in caller with permission.
 * - `public`: through a public content URL, such as the one `defineFileRepositoryApiRoutes` serves under
 *   `accessPath`; anyone holding the URL can download the file.
 */
export type FileUsageDownload = 'authenticated' | 'public';

/** A registered feature with its disk resolved against the current configuration. */
export interface FileUsageDescription {
  readonly id: string;
  readonly title: FileUsageText;
  readonly plugin: string | null;
  readonly collection: string;
  readonly connection: string | null;
  /** The disk new files go to now. */
  readonly disk: string;
  /** How `disk` was chosen: a fixed name, the default disk, or a configuration key. */
  readonly diskSource: 'name' | 'default' | 'config';
  /** The configuration key, when `diskSource` is `config`. */
  readonly configPath: string | null;
  /** Whether `disk` is the default disk because the feature follows it, directly or through an empty key. */
  readonly followsDefault: boolean;
  readonly download: FileUsageDownload;
}

/** How many file records name one disk, and the sum of their `size`. */
export interface FileDiskUsageStats {
  readonly disk: string;
  readonly files: number;
  readonly bytes: number;
}

/**
 * What a file Collection holds on the disk asked about: how many records, and the sum of their `size`. `disks` breaks
 * the whole Collection down by the disk each record names, so files left on a disk the feature no longer writes to
 * stay visible instead of being counted on the new one.
 */
export interface FileUsageStats {
  readonly files: number;
  readonly bytes: number;
  readonly disks: readonly FileDiskUsageStats[];
}

/** Why a disk cannot be changed on the settings page. */
export type DiskReadonlyReason =
  /** A driver created by the application's code. */
  | 'code'
  /** The deployment left out or misspelled a field that cannot be changed at runtime, such as the bucket. */
  | 'incomplete'
  /** The plugin providing its driver is not installed or enabled. */
  | 'driver'
  /** `config.locked` covers it. */
  | 'locked'
  | 'storeDisabled'
  | 'notWritable';

/** Why a disk cannot be deleted. */
export type DiskDeleteRefusal =
  /** The application's own disk, such as `local`. */
  | 'builtin'
  | 'code'
  /** A configuration file or the environment defines it. */
  | 'deployment'
  | 'readonly'
  | 'default'
  /** A setting names it; see `references`. */
  | 'referenced'
  /** A feature stores its new files on it. */
  | 'written'
  | 'hasFiles'
  /** The files of a feature could not be counted. */
  | 'unknown';

/** What can be done with a disk on the settings page. */
export interface DiskManagement {
  readonly editable: boolean;
  readonly readonlyReason: DiskReadonlyReason | null;
  /** Whether runtime changes hide the deployment's own settings, which can be restored. */
  readonly restorable: boolean;
  /** The visibility the disk returns to when restored; null when it is not restorable. */
  readonly restoredVisibility: DiskVisibility | null;
  readonly deletable: boolean;
  readonly deleteRefusal: DiskDeleteRefusal | null;
  /** The settings naming the disk, such as `knowledge.disk`. */
  readonly references: readonly string[];
  /**
   * Fields of an editable disk that cannot be changed: all but the file size limit of a built-in one, and those the
   * environment or a lock fixes.
   */
  readonly readonlyFields: readonly string[];
  /** Current values by field path, without secrets; null for a caller who may not configure disks. */
  readonly values: DiskFieldValues | null;
  /** Which secret or concealed fields hold a value; null for a caller who may not configure disks. */
  readonly secrets: Readonly<Record<string, boolean>> | null;
}

export type DiskFieldValue = string | number | boolean;
/** Values of a disk by field path, such as `credentials.accessKeyId`. Null returns a field to its default. */
export type DiskFieldValues = Readonly<Record<string, DiskFieldValue | null>>;

/** One field of the form a disk is added and changed with, with its texts in the language of the request. */
export interface DiskFieldDescription {
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean';
  readonly label: string;
  readonly description: string | null;
  readonly placeholder: string | null;
  /** Must have a value, while `when` holds. */
  readonly required: boolean;
  /** A credential: only whether it is set is ever returned. */
  readonly secret: boolean;
  /** What most disks do not need. */
  readonly advanced: boolean;
  /** Cannot change once the disk exists. */
  readonly immutable: boolean;
  /** The values to choose from; an empty one leaves the field unset. */
  readonly options:
    readonly { readonly value: string; readonly label: string }[] | null;
  /** Part of the disk only while another field has this value; `''` stands for an unset one. */
  readonly when: {
    readonly field: string;
    readonly equals: string | boolean;
  } | null;
  /**
   * A choice of the form alone, which decides what other fields are asked for and is never sent: `otherwise` is
   * chosen while an existing disk has none of the fields whose `when` names it.
   */
  readonly formOnly: { readonly otherwise: string } | null;
  /** What an unset field means. */
  readonly default: DiskFieldValue | null;
  readonly min: number | null;
  readonly max: number | null;
  readonly unit: string | null;
}

/** A kind of storage the application can use. */
export interface DiskDriverDescription {
  readonly driver: string;
  readonly label: string;
  readonly description: string | null;
  /** Shown while a disk is added; `{{name}}` stands for its name. */
  readonly hint: string | null;
  /** Whether a disk of this driver can be added on the settings page. */
  readonly creatable: boolean;
  readonly fields: readonly DiskFieldDescription[];
}

/** Whether and how disks can be configured at runtime. */
export interface FileStorageConfiguration {
  /** The configuration store's revision every change must carry. */
  readonly revision: string;
  /** Whether the caller holds the grant to configure disks. */
  readonly canConfigure: boolean;
  /** Whether disks can be added. */
  readonly writable: boolean;
  readonly readonlyReason: 'storeDisabled' | 'locked' | 'notWritable' | null;
  /** Whether another default disk can be chosen. */
  readonly defaultWritable: boolean;
  /** Every registered driver, built in or from a plugin. */
  readonly drivers: readonly DiskDriverDescription[];
}

/** The answer of every saved change. */
export interface DiskChange {
  readonly disk: string;
  readonly revision: string;
  /** The check the change passed before it was saved; null when nothing had to change. */
  readonly check: CheckResult | null;
  readonly takesEffect: 'now' | 'restart' | 'restartAll' | 'shadowed';
}

export interface FileStorageView {
  readonly defaultDisk: string;
  readonly configuration: FileStorageConfiguration;
  /** Whether the caller holds the grant to check a disk. */
  readonly canCheck: boolean;
  readonly disks: readonly (DiskDescription & {
    readonly lastCheck: CheckResult | null;
    readonly management: DiskManagement;
  })[];
  readonly usages: readonly (FileUsageDescription & {
    readonly stats: FileUsageStats | null;
  })[];
}

/** The settings of a disk to add. */
export interface CreateDiskValues {
  readonly name: string;
  readonly driver: string;
  readonly values: DiskFieldValues;
}

/** Changes to a disk: a field left out is kept. */
export interface DiskChanges {
  /** Drops every runtime change instead, so the settings of the deployment apply again. */
  readonly restore?: true | undefined;
  readonly values?: DiskFieldValues | undefined;
}
