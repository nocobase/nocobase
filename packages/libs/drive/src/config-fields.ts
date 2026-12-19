import type { AppDriveDiskConfig } from './types.js';

type Driver = AppDriveDiskConfig['driver'];
type Field<D extends Driver> = Exclude<
  keyof Extract<AppDriveDiskConfig, { driver: D }>,
  'driver'
>;
type FieldLists = { readonly [D in Driver]: readonly Field<D>[] };

const driverFields = {
  fs: ['location', 'visibility', 'url', 'maxFileSizeMb'],
  s3: [
    'bucket',
    'region',
    'endpoint',
    'cdnUrl',
    'forcePathStyle',
    'supportsACL',
    'encryption',
    'credentials',
    'visibility',
    'maxFileSizeMb',
  ],
  oss: [
    'region',
    'bucket',
    'internal',
    'domain',
    'timeout',
    'visibility',
    'supportsACL',
    'credentials',
    'maxFileSizeMb',
  ],
} as const satisfies FieldLists;

type Complete<T extends FieldLists> = {
  [D in Driver]: Exclude<Field<D>, T[D][number]>;
}[Driver] extends never
  ? FieldLists
  : never;

export const driveDiskConfigFields: FieldLists =
  driverFields satisfies Complete<typeof driverFields>;

/** Built-in Drive drivers currently accept no alternate configuration field names. */
export const driveDiskConfigAliases: Readonly<
  Partial<Record<Driver, Readonly<Record<string, string>>>>
> = {};

/** A runtime write must name the credentials of the selected driver, never arbitrary SDK options. */
export const driveDiskEntryFields: Readonly<Record<Driver, readonly string[]>> =
  {
    fs: driveDiskConfigFields.fs,
    s3: [
      ...driveDiskConfigFields.s3.filter((key) => key !== 'credentials'),
      'credentials.accessKeyId',
      'credentials.secretAccessKey',
    ],
    oss: [
      ...driveDiskConfigFields.oss.filter((key) => key !== 'credentials'),
      'credentials.accessKeyId',
      'credentials.accessKeySecret',
      'credentials.provider',
      'credentials.roleName',
    ],
  };
