import {
  driveDiskConfigAliases,
  driveDiskEntryFields,
  DriveDiskConfigError,
  parseDriveDiskConfig,
  storedUploadLocation,
  validateStoredUploadLocation,
  DEFAULT_FILE_UPLOAD_LIMIT,
  readMaxFileSizeMb,
  type AppDriveConfig,
} from '@nocobase/drive';
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
  type AppConfig,
  type AppConfigAccessor,
  type AppPaths,
  type ConfigValidator,
  type NormalizedConfigVariant,
} from '../config/index.js';
export type { AppDriveConfig, DriveUploadLimit } from '@nocobase/drive';

export const validateDriveConfig: ConfigValidator<AppDriveConfig> = (
  value,
  context,
) => {
  for (const [disk, entry] of Object.entries(value.disks ?? {})) {
    if (readMaxFileSizeMb(entry) === undefined)
      context.error(
        `disks.${disk}.maxFileSizeMb`,
        'Must be a positive integer in MiB.',
      );
  }
};

const variants = {
  'disks.*': {
    by: 'driver',
    fields: driveDiskEntryFields,
    aliases: driveDiskConfigAliases,
  },
};

/**
 * Opt into runtime disk management. Application-owned disks may extend the built-in protection: a protected disk
 * cannot be replaced or removed, and only its file size limit can change.
 */
export function defineDriveConfig(
  defaults: AppConfigDefinition<AppDriveConfig>['defaults'],
  options: { readonly protected?: readonly string[] } = {},
): AppConfigFactory<AppDriveConfig> {
  const protectedDisks = [...new Set(['local', ...(options.protected ?? [])])];
  const fields = new Set(Object.values(driveDiskEntryFields).flat());
  return defineAppConfig<AppDriveConfig>({
    defaults,
    variants,
    dynamicEntries: {
      'disks.*': {
        keyPattern: '^[A-Za-z][A-Za-z0-9_-]*$',
        protected: protectedDisks,
        protectedWritable: ['maxFileSizeMb'],
      },
    },
    writable: [
      'default',
      'disks.*.driver',
      ...Array.from(fields, (field) => 'disks.*.' + field),
    ],
    apply: 'live',
    liveMode: 'subscribe',
    secret: [
      'disks.*.credentials.accessKeyId',
      'disks.*.credentials.secretAccessKey',
      'disks.*.credentials.accessKeySecret',
    ],
    fields: {
      default: { type: 'string', references: 'drive.disks' },
      'disks.*.visibility': {
        required: true,
        enum: ['private', 'public'],
        default: 'private',
      },
      'disks.*.location': { required: true },
      'disks.*.region': { required: true },
      'disks.*.bucket': { required: true },
      'disks.*.maxFileSizeMb': {
        type: 'number',
        advanced: true,
        default: DEFAULT_FILE_UPLOAD_LIMIT.maxFileSizeMb,
      },
      'disks.*.internal': { type: 'boolean', advanced: true },
      'disks.*.forcePathStyle': { type: 'boolean', advanced: true },
      'disks.*.supportsACL': { type: 'boolean', advanced: true },
      'disks.*.timeout': { type: 'number', advanced: true },
      'disks.*.encryption': { advanced: true },
      'disks.*.credentials.provider': {
        secret: false,
        enum: ['aliyun-ecs-ram-role'],
      },
      'disks.*.credentials.roleName': { secret: false, advanced: true },
    },
  });
}

/**
 * Checks the disks the store holds. A plugin's driver is checked by the variant that declares it, which also runs where
 * no plugin has booted, such as `config check`; a driver nobody declares is refused.
 */
function validateStoredDisks(
  storageDir: string,
  declaredDrivers: ReadonlySet<string>,
): ConfigValidator<AppDriveConfig> {
  return async (value, context) => {
    if (
      context.isStored?.('default') &&
      (typeof value.default !== 'string' ||
        !Object.hasOwn(value.disks ?? {}, value.default))
    ) {
      context.error('default', 'Select a configured drive disk.');
    }
    for (const [name, entry] of Object.entries(value.disks ?? {})) {
      const path = 'disks.' + name;
      if (!context.isStored?.(path)) continue;
      if (typeof entry !== 'function' && declaredDrivers.has(entry?.driver))
        continue;
      try {
        const disk = parseDriveDiskConfig(entry);
        // Only a location saved here is bound to the upload directory; the deployment chooses its own freely.
        if (disk.driver === 'fs' && context.isStored(path + '.location'))
          await validateStoredUploadLocation(storageDir, disk.location);
      } catch (error) {
        if (!(error instanceof DriveDiskConfigError)) throw error;
        context.error(
          error.field ? path + '.' + error.field : path,
          error.message,
        );
      }
    }
  };
}

/** Register Drive's built-in rules before application configuration is validated. */
export function registerDriveConfig(
  config: AppConfig,
  storageDir = 'storage',
  pluginVariants: readonly NormalizedConfigVariant[] = [],
): void {
  const declaredDrivers = new Set(
    pluginVariants.flatMap(({ section, group, variant }) =>
      section === 'drive' && group === 'disks.*' ? [variant] : [],
    ),
  );
  config.defineSections(
    new Map([
      [
        'drive',
        {
          validators: [
            validateDriveConfig,
            validateStoredDisks(storageDir, declaredDrivers),
          ],
          public: [],
          secret: [
            'disks.*.**.accessKey',
            'disks.*.**.accessKeyId',
            'disks.*.**.accessKeySecret',
            'disks.*.**.secretKey',
            'disks.*.**.secretAccessKey',
            'disks.*.**.sessionToken',
          ],
          variants,
        },
      ],
    ]),
  );
}

/** The Drive presented to the application and its maintenance commands. */
export function resolveAppDriveConfig(
  config: Pick<AppConfigAccessor, 'get' | 'isStored'>,
  paths?: Pick<AppPaths, 'storageDir'>,
): AppDriveConfig | undefined {
  const configured = config.get<AppDriveConfig>('drive');
  if (!configured) return undefined;
  const drive = { ...configured, disks: { ...configured.disks } };
  if (paths) {
    for (const [name, disk] of Object.entries(drive.disks)) {
      const entry = 'drive.disks.' + name;
      if (
        typeof disk === 'function' ||
        disk.driver !== 'fs' ||
        !config.isStored?.(entry)
      )
        continue;
      try {
        drive.disks[name] = {
          ...disk,
          location: storedUploadLocation(paths.storageDir, disk.location),
        };
      } catch (error) {
        // The deployment may keep a disk anywhere; saving its other settings at runtime does not move it.
        if (config.isStored(entry + '.location')) throw error;
      }
    }
  }
  const s3 = drive.disks.s3;
  // An `s3` disk whose bucket is empty or only spaces is a placeholder no driver can use.
  if (
    typeof s3 === 'function' ||
    s3?.driver !== 's3' ||
    (typeof s3.bucket === 'string' && s3.bucket.trim())
  )
    return drive;
  const { s3: _s3, ...disks } = drive.disks;
  return { ...drive, disks };
}
