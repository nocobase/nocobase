import type { DriveText } from './drivers.js';
import type {
  DriveVisibility,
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
  /** What the settings page shows under the field, translated; the message unless set. */
  readonly text?: DriveText;

  constructor(field: string, message: string, text?: DriveText) {
    super(message);
    this.name = 'DriveDiskConfigError';
    this.field = field;
    this.text = text;
  }
}

/** A text of the built-in drivers. The file plugin owns the translations; this English shows without it. */
export function driverText(key: string, defaultValue: string): DriveText {
  return {
    ns: '@nocobase/app-plugin-file',
    key: `drivers.${key}`,
    defaultValue,
  };
}

export function parseFsDisk(
  value: Readonly<Record<string, unknown>>,
): FsDriveDiskConfig {
  const disk: FsDriveDiskConfig = {
    driver: 'fs',
    location: requiredString(value, 'location'),
    visibility: value.visibility as DriveVisibility,
  };
  const url = optionalString(value, 'url');
  if (url !== undefined) disk.url = url;
  return disk;
}

export function parseS3Disk(
  value: Readonly<Record<string, unknown>>,
): S3DriveDiskConfig {
  // Without credentials the AWS SDK's default chain applies, such as an IAM role, as `createDriveManager` does.
  const credentials = value.credentials;
  if (credentials !== undefined && !isRecord(credentials))
    throw invalid('credentials', 'must be an object');
  const disk: S3DriveDiskConfig = {
    driver: 's3',
    bucket: requiredString(value, 'bucket'),
    region: requiredString(value, 'region'),
    visibility: value.visibility as DriveVisibility,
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

/** The rules the OSS driver applies when it is created, so a disk accepted here also starts. */
export function parseOssDisk(
  value: Readonly<Record<string, unknown>>,
): OssDriveDiskConfig {
  const region = requiredString(value, 'region');
  if (!/^oss-[a-z0-9-]+$/.test(region))
    throw invalid(
      'region',
      'must look like "oss-<region>"',
      driverText('errors.ossRegion', 'Use the form oss-<region>.'),
    );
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
    visibility: value.visibility as DriveVisibility,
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
      throw invalid(
        'domain',
        'must be an https origin',
        driverText(
          'errors.httpsOrigin',
          'Enter an https address without a path.',
        ),
      );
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
  value: Readonly<Record<string, unknown>>,
  key: string,
  prefix = '',
): string {
  const option = value[key];
  if (typeof option !== 'string' || !option.trim())
    throw invalid(`${prefix}${key}`, 'must be a non-empty string');
  return option;
}

function optionalString(
  value: Readonly<Record<string, unknown>>,
  key: string,
): string | undefined {
  const option = value[key];
  if (option === undefined) return undefined;
  if (typeof option !== 'string') throw invalid(key, 'must be a string');
  return option;
}

export function invalid(
  field: string,
  rule: string,
  text?: DriveText,
): DriveDiskConfigError {
  return new DriveDiskConfigError(
    field,
    `Disk field "${field}" ${rule}.`,
    text,
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
