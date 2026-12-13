import type {
  AppDriveDiskConfig,
  FsDriveDiskConfig,
  OssDriveDiskConfig,
  S3DriveDiskConfig,
} from './types.js';

/**
 * Thrown for a disk configuration that no driver can use. The message names the offending field and never the
 * configured value, so credentials cannot leak into logs.
 */
export class DriveDiskConfigError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = 'DriveDiskConfigError';
    this.field = field;
  }
}

/**
 * Validates a disk configuration and returns a copy holding only the fields the drivers read. Optional fields that
 * are absent stay absent, so the driver applies its own defaults, as `createDriveManager` does.
 */
export function parseDriveDiskConfig(value: unknown): AppDriveDiskConfig {
  if (!isRecord(value))
    throw new DriveDiskConfigError('', 'Disk configuration must be an object.');
  const visibility = value.visibility;
  if (visibility !== 'private' && visibility !== 'public')
    throw invalid('visibility', 'must be "private" or "public"');

  if (value.driver === 'fs') {
    const disk: FsDriveDiskConfig = {
      driver: 'fs',
      location: requiredString(value, 'location'),
      visibility,
    };
    const url = optionalString(value, 'url');
    if (url !== undefined) disk.url = url;
    return disk;
  }

  if (value.driver === 's3') {
    // Without credentials the AWS SDK's default chain applies, such as an IAM role, as `createDriveManager` does.
    const credentials = value.credentials;
    if (credentials !== undefined && !isRecord(credentials))
      throw invalid('credentials', 'must be an object');
    const disk: S3DriveDiskConfig = {
      driver: 's3',
      bucket: requiredString(value, 'bucket'),
      region: requiredString(value, 'region'),
      visibility,
    };
    for (const key of ['endpoint', 'cdnUrl', 'encryption'] as const) {
      const option = optionalString(value, key);
      if (option !== undefined) disk[key] = option;
    }
    for (const key of ['forcePathStyle', 'supportsACL'] as const) {
      const option = value[key];
      if (option === undefined) continue;
      if (typeof option !== 'boolean') throw invalid(key, 'must be a boolean');
      disk[key] = option;
    }
    if (credentials !== undefined) {
      disk.credentials = {};
      for (const key of ['accessKeyId', 'secretAccessKey'] as const) {
        const option = credentials[key];
        if (option === undefined) continue;
        if (typeof option !== 'string')
          throw invalid(`credentials.${key}`, 'must be a string');
        disk.credentials[key] = option;
      }
    }
    return disk;
  }

  if (value.driver === 'oss') return parseOssDiskConfig(value, visibility);

  throw invalid('driver', 'must be "fs", "s3" or "oss"');
}

/** The rules the OSS driver applies when it is created, so a disk accepted here also starts. */
function parseOssDiskConfig(
  value: Record<string, unknown>,
  visibility: OssDriveDiskConfig['visibility'],
): OssDriveDiskConfig {
  const region = requiredString(value, 'region');
  if (!/^oss-[a-z0-9-]+$/.test(region))
    throw invalid('region', 'must look like "oss-<region>"');
  const credentials = value.credentials;
  if (!isRecord(credentials)) throw invalid('credentials', 'must be an object');
  let parsed: OssDriveDiskConfig['credentials'];
  if ('provider' in credentials) {
    if (credentials.provider !== 'aliyun-ecs-ram-role')
      throw invalid('credentials.provider', 'must be "aliyun-ecs-ram-role"');
    if ('accessKeyId' in credentials || 'accessKeySecret' in credentials)
      throw invalid(
        'credentials',
        'must hold either a provider or access keys, not both',
      );
    const roleName = optionalString(credentials, 'roleName');
    if (roleName !== undefined && !roleName.trim())
      throw invalid('credentials.roleName', 'must be a non-empty string');
    parsed =
      roleName === undefined
        ? { provider: 'aliyun-ecs-ram-role' }
        : { provider: 'aliyun-ecs-ram-role', roleName };
  } else {
    if ('roleName' in credentials)
      throw invalid('credentials.roleName', 'requires a provider');
    parsed = {
      accessKeyId: requiredString(credentials, 'accessKeyId', 'credentials.'),
      accessKeySecret: requiredString(
        credentials,
        'accessKeySecret',
        'credentials.',
      ),
    };
  }
  const disk: OssDriveDiskConfig = {
    driver: 'oss',
    region,
    bucket: requiredString(value, 'bucket'),
    credentials: parsed,
    visibility,
  };
  const domain = optionalString(value, 'domain');
  if (domain !== undefined && domain !== '') {
    let url: URL | undefined;
    try {
      url = new URL(domain);
    } catch {
      url = undefined;
    }
    if (
      !url ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    )
      throw invalid('domain', 'must be an https origin');
    disk.domain = domain;
  }
  const timeout = value.timeout;
  if (timeout !== undefined) {
    if (
      typeof timeout !== 'number' ||
      !Number.isInteger(timeout) ||
      timeout < 1 ||
      timeout > 2147483647
    )
      throw invalid('timeout', 'must be a positive integer of milliseconds');
    disk.timeout = timeout;
  }
  for (const key of ['internal', 'supportsACL'] as const) {
    const option = value[key];
    if (option === undefined) continue;
    if (typeof option !== 'boolean') throw invalid(key, 'must be a boolean');
    disk[key] = option;
  }
  return disk;
}

function requiredString(
  value: Record<string, unknown>,
  key: string,
  prefix = '',
): string {
  const option = value[key];
  if (typeof option !== 'string' || !option.trim())
    throw invalid(`${prefix}${key}`, 'must be a non-empty string');
  return option;
}

function optionalString(
  value: Record<string, unknown>,
  key: string,
): string | undefined {
  const option = value[key];
  if (option === undefined) return undefined;
  if (typeof option !== 'string') throw invalid(key, 'must be a string');
  return option;
}

function invalid(field: string, rule: string): DriveDiskConfigError {
  return new DriveDiskConfigError(field, `Disk field "${field}" ${rule}.`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
