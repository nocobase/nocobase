import type { Disk, DriveManager } from 'flydrive';
import type { DriverContract, SignedURLOptions } from 'flydrive/types';

import type { DriveDriverRegistry } from './drivers.js';

export type DriveVisibility = 'public' | 'private';

export interface DriveUploadOptions {
  /** Single-file upload limit in MiB; omitted values use DEFAULT_FILE_UPLOAD_LIMIT. */
  maxFileSizeMb?: number;
}

export type DriveUploadLimit = { readonly maxFileSizeMb: number };

export interface FsDriveDiskConfig extends DriveUploadOptions {
  driver: 'fs';
  location: string;
  visibility: DriveVisibility;
  url?: string;
}

export interface S3DriveDiskConfig extends DriveUploadOptions {
  driver: 's3';
  bucket: string;
  region: string;
  endpoint?: string;
  cdnUrl?: string;
  /** Omitted, the S3 driver's default applies. */
  forcePathStyle?: boolean;
  /** Omitted, the S3 driver's default applies. */
  supportsACL?: boolean;
  encryption?: string;
  /** Omitted, or without both keys, the AWS SDK's default credential chain applies, such as an IAM role. */
  credentials?: {
    accessKeyId?: string;
    secretAccessKey?: string;
  };
  visibility: DriveVisibility;
}

export interface OssDriveDiskConfig extends DriveUploadOptions {
  driver: 'oss';
  region: string;
  bucket: string;
  internal?: boolean;
  domain?: string;
  /** OSS request timeout in milliseconds; defaults to 600000 (10 minutes). */
  timeout?: number;
  visibility: DriveVisibility;
  supportsACL?: boolean;
  credentials:
    | {
        accessKeyId: string;
        accessKeySecret: string;
        provider?: never;
        roleName?: never;
      }
    | {
        provider: 'aliyun-ecs-ram-role';
        roleName?: string;
        accessKeyId?: never;
        accessKeySecret?: never;
      };
}

/**
 * The configuration of each kind of disk, by `driver`. A plugin that adds a driver may augment this interface, so code
 * writing its disks in TypeScript is checked: `declare module '@nocobase/drive' { interface DriveDiskConfigs { … } }`.
 */
export interface DriveDiskConfigs {
  fs: FsDriveDiskConfig;
  s3: S3DriveDiskConfig;
  oss: OssDriveDiskConfig;
}

export type AppDriveDiskConfig = DriveDiskConfigs[keyof DriveDiskConfigs];

/** Creates a driver synchronously on first use, without a bound receiver. */
export type DriveDriverFactory = ((this: void) => DriverContract) &
  DriveUploadOptions;

export type AppDriveDiskDefinition = AppDriveDiskConfig | DriveDriverFactory;

export interface AppDriveConfig {
  default: string;
  disks: Record<string, AppDriveDiskDefinition>;
}

export type NocoBaseDriveDisk = Disk;

export type NocoBaseDriveManager = DriveManager<
  Record<string, () => DriverContract>
> & {
  /** The upload limit of every disk configured now. Read it on each use; an update replaces the object. */
  readonly limits: Readonly<Record<string, DriveUploadLimit>>;
  getUploadLimit(disk?: string): DriveUploadLimit;
  /**
   * Applies another configuration to this manager. Only disks whose definition changed are replaced; a disk already
   * handed out keeps the settings it was created with, so running uploads and downloads finish.
   */
  update(config: AppDriveConfig): void;
  /**
   * The disk a stored file's record names, for reading the file. Another instance may have added the disk moments ago,
   * so a name this process does not know reloads the configuration once before it fails as `use()` does. Do not call it
   * inside a database transaction: the reload reads the configuration store.
   */
  useRecorded(disk: string): Promise<NocoBaseDriveDisk>;
};

export interface FlydriveFakesConfig {
  location: string | URL;
  urlBuilder?: {
    generateURL?(key: string, filePath: string): Promise<string>;
    generateSignedURL?(
      key: string,
      filePath: string,
      options: SignedURLOptions,
    ): Promise<string>;
    generateSignedUploadURL?(
      key: string,
      filePath: string,
      options: SignedURLOptions,
    ): Promise<string>;
  };
}

export interface CreateDriveManagerOptions {
  /** The drivers disks may name; the built-in ones unless given. A driver is looked up when a disk is first used. */
  drivers?: Pick<DriveDriverRegistry, 'get' | 'list'>;
  fakes?: FlydriveFakesConfig;
  /**
   * Create the manager although its default disk is not configured; using the default disk then fails until an update
   * provides it, and the other disks work.
   */
  allowUnavailableDefault?: boolean;
  /** Reloads the configuration and applies it through `update()`, when a record names a disk that is not known. */
  reload?: () => Promise<void>;
}
