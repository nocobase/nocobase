import type { DriverContract } from 'flydrive/types';

import { builtinDriveDrivers } from './builtin-drivers.js';
import type { AppDriveDiskConfig, DriveVisibility } from './types.js';
import { DriveDiskConfigError, isRecord } from './disk-config.js';

/** A text of the settings page: as it is, or a key of a server locale with its English default. */
export type DriveText =
  | string
  | {
      readonly ns: string;
      readonly key: string;
      readonly defaultValue: string;
    };

/** What every disk of `drive.disks` has, whatever its driver. */
export interface DriveDiskSettings {
  driver: string;
  visibility: DriveVisibility;
  maxFileSizeMb?: number;
}

/** One field of the form a disk is added and changed with. */
export interface DriveDriverField {
  /** The field's path inside the disk's entry, such as `bucket` or `credentials.accessKeyId`. */
  readonly path: string;
  readonly type: 'string' | 'number' | 'boolean';
  readonly label: DriveText;
  readonly description?: DriveText;
  readonly placeholder?: string;
  /** Must have a value, while `when` holds. */
  readonly required?: boolean;
  /** A credential: sealed when it is saved, and never sent to the browser. */
  readonly secret?: boolean;
  /** Shown under a collapsed "Advanced"; for what most disks do not need. */
  readonly advanced?: boolean;
  /** Cannot change once the disk exists, like a field of the driver's `immutableFields`. */
  readonly immutable?: boolean;
  /** The values to choose from. An empty value leaves the field unset. */
  readonly options?: readonly {
    readonly value: string;
    readonly label: DriveText;
  }[];
  /**
   * Shown, required and kept only while another field has this value; `''` stands for an unset one. Saving clears a
   * field whose condition no longer holds.
   */
  readonly when?: { readonly field: string; readonly equals: string | boolean };
  /**
   * A choice of the form alone, never part of a disk's entry and no field of the API: it decides which of the fields
   * whose `when` names it are asked for. A new disk starts at the option with an empty value. For an existing one it
   * stands at the `when` value of whichever of those fields is set, and at `otherwise` while none is.
   */
  readonly formOnly?: { readonly otherwise: string };
  /** What an unset field means, so a switch can show it. It is never saved. */
  readonly default?: string | number | boolean;
  readonly min?: number;
  readonly max?: number;
  readonly unit?: DriveText;
}

/** Where a disk keeps its files, for people. Never put a credential or an absolute path of this machine in it. */
export interface DriveDiskLocation {
  /** A directory relative to the application's. */
  readonly path?: string;
  /** The directory is outside the application's, whose path is not told. */
  readonly outsideApp?: boolean;
  readonly bucket?: string;
  readonly region?: string;
  readonly endpointHost?: string;
  /** Any other place, in the driver's own words, such as `files.example.com/team`. */
  readonly summary?: string;
}

/** Why a disk cannot work as it is configured, found without connecting to it. */
export interface DriveDiskProblem {
  /** A stable code, such as `BUCKET_MISSING`. */
  readonly code: string;
  /** The field to correct. A problem in a field that cannot change keeps the disk from being edited. */
  readonly field?: string;
  /** What is wrong. Never put a configured value in it. */
  readonly message?: DriveText;
}

/** How files on a disk are downloaded. */
export type DriveDiskUrls = 'application' | 'public' | 'signed';

/**
 * A kind of storage: how a disk with this `driver` is validated, opened, described and edited. Plugins register theirs
 * with the application's `driveDriversToken` and declare its configuration with `defineDriveDriverVariant()`.
 */
export interface DriveDriverDefinition<
  C extends DriveDiskSettings = DriveDiskSettings,
> {
  /** The value of `driver` in a disk's entry. */
  readonly driver: string;
  /** The driver's name on the settings page; `driver` unless set. */
  readonly label?: DriveText;
  readonly description?: DriveText;
  /** Shown above the form while a disk is added; `{{name}}` stands for the disk's name. */
  readonly hint?: DriveText;
  /**
   * Checks an entry and returns what `createDriver()` needs. Throw a `DriveDiskConfigError` naming the field, never its
   * value. `driver` and `visibility` were checked before.
   */
  readonly parse: (entry: Readonly<Record<string, unknown>>) => C;
  /**
   * Stricter rules for a disk that is saved on the settings page, after `parse()`. Entries of the deployment are not
   * held to them, so tightening one never keeps an application from starting.
   */
  validate?(disk: C): void;
  /** Opens a disk. Called once per disk and configuration, on first use, and synchronously. */
  createDriver(disk: C): DriverContract;
  /**
   * Whether the driver's signed URLs carry the `contentDisposition` they are asked for, so the storage itself answers
   * with that header. A function also recognizes a driver that a factory in the application's code created.
   */
  readonly signedUrlsForceDisposition?:
    boolean | ((driver: DriverContract) => boolean);
  /** Fields fixed when a disk is created, because files already stored would be left behind. */
  readonly immutableFields?: readonly string[];
  /** Values of a new disk that nobody types, such as a local disk's own directory. */
  readonly newDisk?: (name: string) => Readonly<Record<string, unknown>>;
  /** Where a disk keeps its files. The entry may be incomplete, and holds no secret field. */
  describeLocation?(
    disk: Readonly<Partial<C>>,
    context: { readonly rootDir: string },
  ): DriveDiskLocation;
  /** How a disk's files are downloaded; through the application unless set. */
  readonly downloadUrls?: (disk: Readonly<Partial<C>>) => DriveDiskUrls;
  /** Everything wrong with an entry; what `parse()` refuses unless set. */
  diagnose?(disk: Readonly<Partial<C>>): readonly DriveDiskProblem[];
  /**
   * The settings form's fields, in order, besides `visibility` and `maxFileSizeMb`, which every disk has. A driver
   * without any cannot be chosen on the settings page.
   */
  readonly fields?: readonly DriveDriverField[];
}

/** The kinds of storage an application can use. */
export interface DriveDriverRegistry {
  /** Adds a driver and returns a function that removes it. A second driver of the same name is refused. */
  register<C extends DriveDiskSettings>(
    definition: DriveDriverDefinition<C>,
  ): () => void;
  get(driver: string): DriveDriverDefinition | undefined;
  list(): readonly DriveDriverDefinition[];
}

/** A registry that holds the built-in `fs`, `s3` and `oss` drivers. */
export function createDriveDriverRegistry(): DriveDriverRegistry {
  const drivers = new Map<string, DriveDriverDefinition>();
  const registry: DriveDriverRegistry = {
    register(definition) {
      const { driver } = definition;
      if (!/^[\w-]+$/u.test(driver))
        throw new Error('A Drive driver needs a name without spaces or dots.');
      // What a disk opened by a factory in the application's code is called.
      if (driver === 'custom')
        throw new Error('The Drive driver name "custom" is reserved.');
      if (drivers.has(driver))
        throw new Error(`Drive driver "${driver}" is already registered.`);
      const registered = definition as unknown as DriveDriverDefinition;
      drivers.set(driver, registered);
      return () => {
        if (drivers.get(driver) === registered) drivers.delete(driver);
      };
    },
    get: (driver) => drivers.get(driver),
    list: () => [...drivers.values()],
  };
  for (const definition of builtinDriveDrivers) registry.register(definition);
  return registry;
}

/** The fields of a driver that cannot change once a disk exists. */
export function immutableDriveFields(
  definition: Pick<DriveDriverDefinition, 'fields' | 'immutableFields'>,
): ReadonlySet<string> {
  return new Set([
    ...(definition.immutableFields ?? []),
    ...(definition.fields ?? []).flatMap((field) =>
      field.immutable ? [field.path] : [],
    ),
  ]);
}

/** Everything wrong with a disk's entry, found without connecting to it. */
export function diagnoseDriveDisk(
  definition: DriveDriverDefinition,
  entry: Readonly<Record<string, unknown>>,
): readonly DriveDiskProblem[] {
  if (definition.diagnose) return definition.diagnose(entry);
  try {
    definition.parse(entry);
    return [];
  } catch (error) {
    if (!(error instanceof DriveDiskConfigError)) throw error;
    return [
      { code: 'SETTINGS_INVALID', field: error.field, message: error.message },
    ];
  }
}

const dispositionDrivers = new WeakSet<object>();

/** Opens the driver of a disk through the registry. */
export function createRegisteredDriver(
  disk: AppDriveDiskConfig | (() => DriverContract),
  drivers: Pick<DriveDriverRegistry, 'get' | 'list'>,
): DriverContract {
  if (typeof disk === 'function') {
    const driver = disk();
    if (
      drivers
        .list()
        .some(
          ({ signedUrlsForceDisposition: forces }) =>
            typeof forces === 'function' && forces(driver),
        )
    )
      dispositionDrivers.add(driver);
    return driver;
  }
  const name: unknown = isRecord(disk) ? disk.driver : undefined;
  const definition = typeof name === 'string' ? drivers.get(name) : undefined;
  if (!definition)
    throw new Error(
      `Drive disk driver "${String(name)}" is not supported; use ${drivers
        .list()
        .map((item) => `"${item.driver}"`)
        .join(
          ', ',
        )} or a factory function, or register the plugin that provides it.`,
    );
  const driver = definition.createDriver(disk);
  const forces = definition.signedUrlsForceDisposition;
  if (typeof forces === 'function' ? forces(driver) : forces)
    dispositionDrivers.add(driver);
  return driver;
}

/**
 * Whether a disk's driver answers a signed URL with the `contentDisposition` the URL was asked for, as its definition
 * says. A local disk, a public URL or a custom driver gives no such guarantee.
 */
export function signedUrlsForceDisposition(driver: unknown): boolean {
  return (
    typeof driver === 'object' &&
    driver !== null &&
    dispositionDrivers.has(driver)
  );
}
