import { isDeepStrictEqual } from 'node:util';

import { DriveManager, type Disk } from 'flydrive';
import type { DriverContract } from 'flydrive/types';

import {
  createDriveDriverRegistry,
  createRegisteredDriver,
  type DriveDriverRegistry,
} from './drivers.js';
import type {
  AppDriveConfig,
  AppDriveDiskDefinition,
  CreateDriveManagerOptions,
  DriveUploadLimit,
  NocoBaseDriveManager,
} from './types.js';
import { DEFAULT_FILE_UPLOAD_LIMIT } from './upload-limits.js';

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
  private readonly drivers: Pick<DriveDriverRegistry, 'get' | 'list'>;
  private readonly missing = new Map<string, number>();

  constructor(
    config: AppDriveConfig,
    private readonly options: CreateDriveManagerOptions,
  ) {
    super({ default: config.default, fakes: options.fakes, services: {} });
    this.drivers = options.drivers ?? createDriveDriverRegistry();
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
                services: {
                  [name]: () =>
                    createRegisteredDriver(definition, this.drivers),
                },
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
