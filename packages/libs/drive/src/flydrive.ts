import { isDeepStrictEqual } from 'node:util';

import type { S3ClientConfig } from '@aws-sdk/client-s3';
import { DriveManager, type Disk } from 'flydrive';
import { BackupAwareFsDriver } from './backup-deletions.js';
import { S3Driver } from 'flydrive/drivers/s3';
import type { S3DriverOptions } from 'flydrive/drivers/s3/types';
import type { DriverContract } from 'flydrive/types';

import { createOssDriver, isOssDriver } from './oss.js';
import type {
  AppDriveConfig,
  AppDriveDiskDefinition,
  CreateDriveManagerOptions,
  DriveUploadLimit,
  FsDriveDiskConfig,
  NocoBaseDriveManager,
  S3DriveDiskConfig,
} from './types.js';
import { DEFAULT_FILE_UPLOAD_LIMIT } from './upload-limits.js';
import { joinDriveUrl } from './url.js';

/** After a reload did not bring a missing disk, how long records naming it wait before asking for another reload. */
const MISSING_DISK_RETRY_MS = 5_000;

type DriveManagerServices = Record<string, () => DriverContract>;

interface DiskEntry {
  readonly definition: AppDriveDiskDefinition;
  readonly limit: DriveUploadLimit;
  /** One manager per disk, since Flydrive's own never lets go of a disk it created. */
  readonly manager: DriveManager<DriveManagerServices>;
}

/**
 * A Flydrive manager whose disks can be replaced while it is in use. A disk already handed out keeps working on the
 * settings it was created with, so an upload or a download that has started is never cut off by an update.
 */
class LiveDriveManager extends DriveManager<DriveManagerServices> {
  private entries: ReadonlyMap<string, DiskEntry> = new Map();
  private defaultDisk = '';
  private uploadLimits: Readonly<Record<string, DriveUploadLimit>> = {};
  private readonly missing = new Map<string, number>();

  constructor(
    config: AppDriveConfig,
    private readonly options: CreateDriveManagerOptions,
  ) {
    super({ default: config.default, fakes: options.fakes, services: {} });
    this.update(config);
  }

  get limits(): Readonly<Record<string, DriveUploadLimit>> {
    return this.uploadLimits;
  }

  update(config: AppDriveConfig): void {
    const entries = new Map<string, DiskEntry>();
    for (const [name, definition] of Object.entries(config.disks)) {
      const current = this.entries.get(name);
      entries.set(
        name,
        current && isDeepStrictEqual(current.definition, definition)
          ? current
          : {
              definition,
              limit: {
                maxFileSizeMb:
                  definition.maxFileSizeMb ??
                  DEFAULT_FILE_UPLOAD_LIMIT.maxFileSizeMb,
              },
              manager: new DriveManager({
                default: name,
                fakes: this.options.fakes,
                services: { [name]: () => createDriver(definition) },
              }),
            },
      );
    }
    this.entries = entries;
    this.defaultDisk = config.default;
    this.uploadLimits = Object.fromEntries(
      Array.from(entries, ([name, { limit }]) => [name, limit]),
    );
    this.missing.clear();
  }

  override use(disk?: string): Disk {
    const name = disk || this.defaultDisk;
    return this.entry(name).manager.use(name);
  }

  async useRecorded(disk: string): Promise<Disk> {
    if (
      !this.entries.has(disk) &&
      this.options.reload &&
      Date.now() >= (this.missing.get(disk) ?? 0)
    ) {
      await this.options.reload();
      if (!this.entries.has(disk))
        this.missing.set(disk, Date.now() + MISSING_DISK_RETRY_MS);
    }
    return this.use(disk);
  }

  override fake(
    disk?: string,
  ): ReturnType<DriveManager<DriveManagerServices>['fake']> {
    const name = disk || this.defaultDisk;
    return this.entry(name).manager.fake(name);
  }

  override restore(disk?: string): void {
    const name = disk || this.defaultDisk;
    this.entries.get(name)?.manager.restore(name);
  }

  // An own property, so a caller may pass the method on without its manager.
  readonly getUploadLimit = (disk?: string): DriveUploadLimit =>
    this.entry(disk ?? this.defaultDisk).limit;

  private entry(name: string): DiskEntry {
    const entry = this.entries.get(name);
    if (!entry) throw new Error(`Drive disk "${name}" is not configured.`);
    return entry;
  }
}

export function createDriveManager(
  config: AppDriveConfig,
  options: CreateDriveManagerOptions = {},
): NocoBaseDriveManager {
  if (!options.allowUnavailableDefault) assertDefaultDisk(config);
  return new LiveDriveManager(config, options);
}

/**
 * Whether a driver's signed URLs carry the `contentDisposition` they are asked for (S3's `ResponseContentDisposition`,
 * OSS's `response-content-disposition`), so the storage itself answers with that header. A local disk, a public URL
 * or a custom driver gives no such guarantee.
 */
export function signedUrlsForceDisposition(driver: unknown): boolean {
  return driver instanceof S3Driver || isOssDriver(driver);
}

export function assertDefaultDisk(config: AppDriveConfig): void {
  if (
    !Object.hasOwn(config.disks, config.default) ||
    !config.disks[config.default]
  ) {
    throw new Error(
      `Default drive disk "${config.default}" is not configured.`,
    );
  }
}

function createDriver(disk: AppDriveDiskDefinition): DriverContract {
  if (typeof disk === 'function') {
    return disk();
  }

  if (disk.driver === 'fs') {
    return createFsDriver(disk);
  }

  if (disk.driver === 'oss') {
    return createOssDriver(disk);
  }

  if (disk.driver === 's3') {
    return createS3Driver(disk);
  }

  // A disk without a known driver used to become an S3 disk silently; name the problem instead.
  throw new Error(
    `Drive disk driver "${String((disk as { driver?: unknown }).driver)}" is not supported; use "fs", "s3", "oss" or a factory function.`,
  );
}

function createFsDriver(disk: FsDriveDiskConfig): DriverContract {
  return new BackupAwareFsDriver(
    compactObject({
      location: disk.location,
      visibility: disk.visibility,
      urlBuilder: disk.url
        ? {
            generateURL: async (key: string) => joinDriveUrl(disk.url!, key),
          }
        : undefined,
    }),
    disk.location,
  );
}

function createS3Driver(disk: S3DriveDiskConfig): DriverContract {
  const options = compactObject({
    bucket: disk.bucket,
    region: disk.region,
    endpoint: disk.endpoint,
    cdnUrl: disk.cdnUrl,
    forcePathStyle: disk.forcePathStyle,
    supportsACL: disk.supportsACL,
    encryption: disk.encryption,
    credentials: createS3Credentials(disk),
    visibility: disk.visibility,
  }) as S3DriverOptions;

  return new S3Driver(options);
}

/** Without both keys the AWS SDK's default chain applies, such as an IAM role, its environment or its profile. */
function createS3Credentials(
  disk: S3DriveDiskConfig,
): S3ClientConfig['credentials'] {
  const { accessKeyId, secretAccessKey } = disk.credentials ?? {};
  if (!accessKeyId || !secretAccessKey) {
    return undefined;
  }

  return {
    accessKeyId,
    secretAccessKey,
  };
}

function compactObject<TValue extends Record<string, unknown>>(
  value: TValue,
): TValue {
  for (const key of Object.keys(value)) {
    if (value[key] === undefined) {
      delete value[key];
    }
  }

  return value;
}
