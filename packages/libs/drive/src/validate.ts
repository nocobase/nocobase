import {
  DriveDiskConfigError,
  invalid,
  isRecord,
  parseFsDisk,
  parseOssDisk,
  parseS3Disk,
} from './disk-config.js';
import type { DriveDriverRegistry } from './drivers.js';
import type { AppDriveDiskConfig } from './types.js';

export { DriveDiskConfigError } from './disk-config.js';

const builtinParsers: Readonly<
  Record<string, (value: Readonly<Record<string, unknown>>) => unknown>
> = { fs: parseFsDisk, s3: parseS3Disk, oss: parseOssDisk };

/**
 * Validates a disk configuration and returns a copy holding only the fields the drivers read. Optional fields that
 * are absent stay absent, so the driver applies its own defaults, as `createDriveManager` does. Pass the application's
 * driver registry to accept the drivers its plugins add; without it only the built-in ones are known.
 */
export function parseDriveDiskConfig(
  value: unknown,
  drivers?: Pick<DriveDriverRegistry, 'get' | 'list'>,
): AppDriveDiskConfig {
  if (!isRecord(value))
    throw new DriveDiskConfigError('', 'Disk configuration must be an object.');
  const { driver, visibility } = value;
  if (visibility !== 'private' && visibility !== 'public')
    throw invalid('visibility', 'must be "private" or "public"');
  const parse =
    typeof driver !== 'string'
      ? undefined
      : drivers
        ? drivers.get(driver)?.parse
        : Object.hasOwn(builtinParsers, driver)
          ? builtinParsers[driver]
          : undefined;
  if (!parse) {
    const known = (
      drivers?.list().map((item) => item.driver) ?? Object.keys(builtinParsers)
    ).map((name) => `"${name}"`);
    throw invalid(
      'driver',
      `must be ${known.slice(0, -1).join(', ')} or ${known.at(-1)}`,
    );
  }
  return {
    ...(parse(value) as AppDriveDiskConfig),
    driver,
    visibility,
  } as AppDriveDiskConfig;
}
