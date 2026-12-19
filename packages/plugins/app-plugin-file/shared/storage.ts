export type DiskDriver = 'fs' | 's3' | 'oss' | 'custom';
export type DiskVisibility = 'public' | 'private';
/** Where a setting's current value comes from. */
export type SettingSource = 'code' | 'config' | 'default';
/** How files on the disk are downloaded. */
export type DiskUrls = 'application' | 'public' | 'signed';

/** Why a disk cannot be used as configured. */
export type DiskProblem =
  | 'LOCATION_MISSING'
  | 'BUCKET_MISSING'
  | 'REGION_MISSING'
  | 'REGION_INVALID'
  | 'CREDENTIALS_MISSING'
  | 'CREDENTIALS_INVALID'
  | 'SETTINGS_INVALID'
  | 'NOT_LOADED';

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
  readonly sources: {
    readonly driver: SettingSource;
    readonly location: SettingSource;
    readonly visibility: SettingSource;
    readonly maxFileSizeMb: SettingSource;
    /** Where the settings deciding `urls` come from: the visibility and, for a local disk, its public URL. */
    readonly urls: SettingSource;
  };
}

export type CheckStepName = 'write' | 'read' | 'url' | 'delete';
export type CheckStepStatus = 'passed' | 'failed' | 'skipped';

export interface CheckStep {
  readonly step: CheckStepName;
  readonly status: CheckStepStatus;
  /**
   * What the step found. `write`: the temporary file's key; `read`: the bytes compared; `url`: `APPLICATION` (the
   * application serves the file), `PUBLIC` or `SIGNED`; `delete`: nothing.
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

export interface FileStorageView {
  readonly defaultDisk: string;
  /** Whether the caller holds the grant to check a disk. */
  readonly canCheck: boolean;
  readonly disks: readonly (DiskDescription & {
    readonly lastCheck: CheckResult | null;
  })[];
  readonly usages: readonly (FileUsageDescription & {
    readonly stats: FileUsageStats | null;
  })[];
}
