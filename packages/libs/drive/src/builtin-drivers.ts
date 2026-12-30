import type { S3ClientConfig } from '@aws-sdk/client-s3';
import { S3Driver } from 'flydrive/drivers/s3';
import type { S3DriverOptions } from 'flydrive/drivers/s3/types';
import type { DriverContract } from 'flydrive/types';
import path from 'node:path';

import { BackupAwareFsDriver } from './backup-deletions.js';
import {
  driverText,
  invalid,
  isRecord,
  parseFsDisk,
  parseOssDisk,
  parseS3Disk,
} from './disk-config.js';
import type {
  DriveDiskLocation,
  DriveDiskProblem,
  DriveDriverDefinition,
  DriveDriverField,
  DriveText,
} from './drivers.js';
import { createOssDriver, isOssDriver } from './oss.js';
import type {
  FsDriveDiskConfig,
  OssDriveDiskConfig,
  S3DriveDiskConfig,
} from './types.js';
import { joinDriveUrl } from './url.js';

const bucket: DriveDriverField = {
  path: 'bucket',
  type: 'string',
  required: true,
  label: driverText('fields.bucket', 'Bucket'),
};
const accessKeyId: DriveDriverField = {
  path: 'credentials.accessKeyId',
  type: 'string',
  secret: true,
  label: driverText('fields.accessKeyId', 'Access key ID'),
};
const supportsACL: DriveDriverField = {
  path: 'supportsACL',
  type: 'boolean',
  advanced: true,
  default: true,
  label: driverText('fields.supportsACL', 'Set access per file (ACL)'),
  description: driverText(
    'fields.supportsACLHelp',
    'Turn off for a bucket or service that refuses ACLs.',
  ),
};

const fs: DriveDriverDefinition<FsDriveDiskConfig> = {
  driver: 'fs',
  label: driverText('fs.label', 'Local disk'),
  description: driverText(
    'fs.description',
    'A directory on the server. With several servers, it must be shared between them.',
  ),
  hint: driverText('fs.hint', 'Files are stored in storage/uploads/{{name}}.'),
  parse: parseFsDisk,
  validate(disk) {
    // A path on the application's own origin, such as one a reverse proxy serves, is an address too.
    if (disk.url && !/^\/(?!\/)/u.test(disk.url))
      assertWebAddress(
        disk.url,
        'url',
        driverText(
          'errors.publicAddress',
          'Enter an http or https address without a user name or password, or a path starting with /.',
        ),
      );
  },
  createDriver: createFsDriver,
  immutableFields: ['location'],
  newDisk: (name) => ({ location: `storage/uploads/${name}` }),
  describeLocation: (disk, { rootDir }) =>
    relativeLocation(nonEmpty(disk.location), rootDir),
  downloadUrls: (disk) =>
    disk.visibility === 'public' && nonEmpty(disk.url)
      ? 'public'
      : 'application',
  diagnose: (disk) => missing(disk, { location: 'LOCATION_MISSING' }),
  fields: [
    {
      path: 'url',
      type: 'string',
      label: driverText('fields.url', 'Public address'),
      description: driverText(
        'fields.urlHelp',
        'Where a web server serves this directory. Left empty, files are downloaded through the application.',
      ),
      placeholder: 'https://files.example.com',
      when: { field: 'visibility', equals: 'public' },
    },
  ],
};

const accessKeysOption = {
  value: '',
  label: driverText('fields.accessKeys', 'Access keys'),
} as const;
const SERVER_CREDENTIALS = 'server';
const withS3Keys = { field: 'credentialSource', equals: '' } as const;

const s3: DriveDriverDefinition<S3DriveDiskConfig> = {
  driver: 's3',
  label: driverText('s3.label', 'S3-compatible storage'),
  description: driverText(
    's3.description',
    'Amazon S3, MinIO, Cloudflare R2 and other compatible services.',
  ),
  parse: parseS3Disk,
  validate(disk) {
    for (const key of ['endpoint', 'cdnUrl'] as const)
      if (disk[key]) assertWebAddress(disk[key], key);
  },
  createDriver: createS3Driver,
  signedUrlsForceDisposition: (driver) => driver instanceof S3Driver,
  immutableFields: ['bucket', 'region'],
  describeLocation: (disk) => bucketLocation(disk, disk.endpoint),
  downloadUrls: (disk) => (disk.visibility === 'public' ? 'public' : 'signed'),
  diagnose: (disk) =>
    missing(disk, { bucket: 'BUCKET_MISSING', region: 'REGION_MISSING' }),
  fields: [
    bucket,
    {
      path: 'region',
      type: 'string',
      required: true,
      label: driverText('fields.region', 'Region'),
      description: driverText(
        'fields.regionHelp',
        'A compatible service without regions usually takes us-east-1 or auto.',
      ),
      placeholder: 'us-east-1',
    },
    {
      path: 'endpoint',
      type: 'string',
      label: driverText('fields.endpoint', 'Endpoint'),
      description: driverText(
        'fields.endpointHelp',
        'Only for a compatible service. Leave empty for Amazon S3.',
      ),
      placeholder: 'https://s3.example.com',
    },
    {
      // An entry without keys already means the server's own credentials, so the choice itself is not saved.
      path: 'credentialSource',
      type: 'string',
      formOnly: { otherwise: SERVER_CREDENTIALS },
      label: driverText('fields.credentials', 'Credentials'),
      description: driverText(
        's3.credentialsHelp',
        'Choose the IAM role for a server that has one attached, such as on AWS EC2 or EKS.',
      ),
      options: [
        accessKeysOption,
        {
          value: SERVER_CREDENTIALS,
          label: driverText(
            's3.iamRole',
            'IAM role of the server (default credentials)',
          ),
        },
      ],
    },
    { ...accessKeyId, required: true, when: withS3Keys },
    {
      path: 'credentials.secretAccessKey',
      type: 'string',
      secret: true,
      required: true,
      when: withS3Keys,
      label: driverText('fields.secretAccessKey', 'Secret access key'),
    },
    {
      path: 'cdnUrl',
      type: 'string',
      advanced: true,
      label: driverText('fields.cdnUrl', 'Public download address'),
      description: driverText(
        'fields.cdnUrlHelp',
        'A CDN or domain in front of the bucket, used for links to public files.',
      ),
      placeholder: 'https://cdn.example.com',
    },
    {
      path: 'forcePathStyle',
      type: 'boolean',
      advanced: true,
      default: false,
      label: driverText('fields.forcePathStyle', 'Path-style addresses'),
      description: driverText(
        'fields.forcePathStyleHelp',
        'Off: https://bucket.s3.example.com/file. On: https://s3.example.com/bucket/file (usually needed for MinIO).',
      ),
    },
    supportsACL,
    {
      path: 'encryption',
      type: 'string',
      advanced: true,
      label: driverText('fields.encryption', 'Server-side encryption'),
      description: driverText(
        'fields.encryptionHelp',
        'The method the storage encrypts new files with.',
      ),
      placeholder: 'AES256',
    },
  ],
};

const ECS_RAM_ROLE = 'aliyun-ecs-ram-role';
const withKeys = { field: 'credentials.provider', equals: '' } as const;

const oss: DriveDriverDefinition<OssDriveDiskConfig> = {
  driver: 'oss',
  label: driverText('oss.label', 'Alibaba Cloud OSS'),
  description: driverText(
    'oss.description',
    'Object storage of Alibaba Cloud.',
  ),
  parse: parseOssDisk,
  createDriver: createOssDriver,
  signedUrlsForceDisposition: isOssDriver,
  immutableFields: ['bucket', 'region'],
  describeLocation: (disk) => bucketLocation(disk, disk.domain),
  downloadUrls: (disk) => (disk.visibility === 'public' ? 'public' : 'signed'),
  diagnose: diagnoseOss,
  fields: [
    bucket,
    {
      path: 'region',
      type: 'string',
      required: true,
      label: driverText('fields.region', 'Region'),
      placeholder: 'oss-cn-hangzhou',
    },
    {
      path: 'credentials.provider',
      type: 'string',
      label: driverText('fields.credentials', 'Credentials'),
      options: [
        accessKeysOption,
        {
          value: ECS_RAM_ROLE,
          label: driverText('oss.ramRole', 'RAM role of the ECS server'),
        },
      ],
    },
    { ...accessKeyId, required: true, when: withKeys },
    {
      path: 'credentials.accessKeySecret',
      type: 'string',
      secret: true,
      required: true,
      when: withKeys,
      label: driverText('fields.accessKeySecret', 'Access key secret'),
    },
    {
      path: 'credentials.roleName',
      type: 'string',
      when: { field: 'credentials.provider', equals: ECS_RAM_ROLE },
      label: driverText('fields.roleName', 'Role name'),
      description: driverText(
        'fields.roleNameHelp',
        'Left empty, the role attached to the server is looked up.',
      ),
    },
    {
      path: 'domain',
      type: 'string',
      advanced: true,
      label: driverText('fields.domain', 'Custom domain'),
      description: driverText(
        'fields.domainHelp',
        'An HTTPS domain bound to the bucket.',
      ),
      placeholder: 'https://files.example.com',
    },
    {
      path: 'internal',
      type: 'boolean',
      advanced: true,
      default: false,
      label: driverText('fields.internal', 'Use the internal network'),
      description: driverText(
        'fields.internalHelp',
        'Only for a server in the same region of Alibaba Cloud.',
      ),
    },
    supportsACL,
    {
      path: 'timeout',
      type: 'number',
      advanced: true,
      min: 1,
      max: 2147483647,
      default: 600_000,
      label: driverText('fields.timeout', 'Request timeout'),
      unit: driverText('units.ms', 'ms'),
    },
  ],
};

export const builtinDriveDrivers: readonly DriveDriverDefinition[] = [
  fs,
  s3,
  oss,
] as unknown as readonly DriveDriverDefinition[];

function createFsDriver(disk: FsDriveDiskConfig): DriverContract {
  return new BackupAwareFsDriver(
    compactObject({
      location: disk.location,
      visibility: disk.visibility,
      // A private disk may still carry the address its deployment gave it while it was public.
      urlBuilder:
        disk.visibility === 'public' && disk.url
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
  const { accessKeyId: id, secretAccessKey } = disk.credentials ?? {};
  if (!id || !secretAccessKey) {
    return undefined;
  }

  return {
    accessKeyId: id,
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

function missing(
  disk: Readonly<Record<string, unknown>> | object,
  codes: Readonly<Record<string, string>>,
): DriveDiskProblem[] {
  return Object.entries(codes).flatMap(([field, code]) =>
    nonEmpty(Reflect.get(disk, field)) ? [] : [{ code, field }],
  );
}

function diagnoseOss(
  disk: Readonly<Partial<OssDriveDiskConfig>>,
): DriveDiskProblem[] {
  const problems = missing(disk, {
    bucket: 'BUCKET_MISSING',
    region: 'REGION_MISSING',
  });
  const region = nonEmpty(disk.region);
  if (region && !/^oss-[a-z0-9-]+$/.test(region))
    problems.push({ code: 'REGION_INVALID', field: 'region' });
  const credentials: unknown = disk.credentials;
  const invalidCredentials: DriveDiskProblem = {
    code: 'CREDENTIALS_INVALID',
    field: 'credentials',
  };
  const missingCredentials: DriveDiskProblem = {
    code: 'CREDENTIALS_MISSING',
    field: 'credentials',
  };
  if (!isRecord(credentials)) problems.push(missingCredentials);
  else if ('provider' in credentials) {
    if (
      credentials.provider !== ECS_RAM_ROLE ||
      'accessKeyId' in credentials ||
      'accessKeySecret' in credentials ||
      (credentials.roleName !== undefined && !nonEmpty(credentials.roleName))
    )
      problems.push(invalidCredentials);
  } else if ('roleName' in credentials) problems.push(invalidCredentials);
  else if (
    !nonEmpty(credentials.accessKeyId) ||
    !nonEmpty(credentials.accessKeySecret)
  )
    problems.push(missingCredentials);
  try {
    // The fields judged above replaced by valid ones, so only the remaining ones can fail.
    parseOssDisk({
      ...disk,
      bucket: 'bucket',
      region: 'oss-region',
      credentials: { provider: ECS_RAM_ROLE },
    });
  } catch {
    problems.push({ code: 'SETTINGS_INVALID' });
  }
  return problems;
}

function bucketLocation(
  disk: { readonly bucket?: unknown; readonly region?: unknown },
  endpoint: unknown,
): DriveDiskLocation {
  return {
    bucket: nonEmpty(disk.bucket),
    region: nonEmpty(disk.region),
    endpointHost: hostOf(endpoint),
  };
}

function relativeLocation(
  location: string | undefined,
  rootDir: string,
): DriveDiskLocation {
  if (!location) return {};
  const relative = path.relative(rootDir, path.resolve(rootDir, location));
  // Only a `..` segment leaves the directory; a directory named `..files` is inside it.
  if (
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  )
    return { outsideApp: true };
  return {
    path: relative ? `${relative.split(path.sep).join('/')}/` : './',
  };
}

function hostOf(endpoint: unknown): string | undefined {
  if (typeof endpoint !== 'string' || !endpoint) return undefined;
  try {
    // `host` leaves out user information and the path, which may carry credentials or tokens.
    return new URL(endpoint).host || undefined;
  } catch {
    return undefined;
  }
}

function nonEmpty(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function assertWebAddress(
  value: string,
  field: string,
  text: DriveText = driverText(
    'errors.webAddress',
    'Enter an http or https address without a user name or password.',
  ),
): void {
  let url: URL | undefined;
  try {
    url = new URL(value);
  } catch {
    url = undefined;
  }
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw invalid(
      field,
      'must be an http or https address without a user name or password',
      text,
    );
}
