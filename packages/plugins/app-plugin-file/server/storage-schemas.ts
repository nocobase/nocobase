import { z } from 'zod';

import type {
  CheckResult,
  CreateDiskValues,
  DiskChange,
  DiskChanges,
  FileStorageView,
} from '../shared/storage.js';

// Schemas of the file storage routes in the API document at `/api/swagger/docs`. The responses are annotated with the
// types the handlers build, so the document cannot drift from what is sent.

export const DiskParams: z.ZodObject<{ disk: z.ZodString }> = z.object({
  disk: z
    .string()
    .min(1)
    .max(255)
    .meta({ description: 'The disk name, a key of `drive.disks`.' }),
});

const source = z.enum(['code', 'config', 'store', 'default']).meta({
  description:
    "Where the current value comes from: the application's code (`code`), its configuration files or environment (`config`), the configuration store settings pages save to (`store`), or Drive's own default (`default`).",
});

const text = z.union([
  z.string(),
  z.object({
    key: z.string(),
    ns: z.string().optional(),
    defaultValue: z.string().optional(),
  }),
]);

const checkStepSchema = z.object({
  step: z.enum(['write', 'read', 'url', 'delete', 'existing']).meta({
    description:
      '`existing` runs only before a changed disk is saved: files already on it must stay readable.',
  }),
  status: z.enum(['passed', 'failed', 'skipped']),
  detail: z.string().nullable().meta({
    description:
      "What the step found: the temporary file's key (`write`), the bytes compared (`read`), or how files are downloaded (`url`: `APPLICATION`, `PUBLIC` or `SIGNED`), or how many files were read (`existing`). For `CONFIG_INCOMPLETE`, the missing settings.",
  }),
  reason: z.string().nullable().meta({
    description:
      'A fixed code naming what failed: `CONFIG_INCOMPLETE`, `DISK_UNAVAILABLE`, `WRITE_FAILED`, `READ_FAILED`, `CONTENT_MISMATCH`, `URL_FAILED`, `DELETE_FAILED`, `EXISTING_FILE_UNREADABLE` or `EXISTING_FILES_UNKNOWN`.',
  }),
  errorName: z.string().nullable().meta({
    description:
      "The failing error's own name or code, such as `AccessDenied`. Never its message.",
  }),
});

export const CheckResultSchema: z.ZodType<CheckResult> = z
  .object({
    disk: z.string(),
    ok: z.boolean().meta({ description: 'Whether every step passed.' }),
    checkedAt: z.iso
      .datetime()
      .meta({ description: 'ISO 8601 time of the check.' }),
    steps: z.array(checkStepSchema),
  })
  .meta({ ref: 'FileStorageCheckResult' });

const fieldValue = z.union([z.string(), z.number(), z.boolean()]);

const driverSchema: z.ZodType<
  FileStorageView['configuration']['drivers'][number]
> = z
  .object({
    driver: z.string().meta({ description: "The value of a disk's `driver`." }),
    label: z.string(),
    description: z.string().nullable(),
    hint: z.string().nullable().meta({
      description:
        "Shown while a disk is added; `{{name}}` stands for the disk's name.",
    }),
    creatable: z.boolean().meta({
      description: 'Whether a disk of this driver can be added at runtime.',
    }),
    fields: z
      .array(
        z.object({
          path: z.string().meta({
            description:
              'The key of the field in `values`, such as `credentials.accessKeyId`.',
          }),
          type: z.enum(['string', 'number', 'boolean']),
          label: z.string(),
          description: z.string().nullable(),
          placeholder: z.string().nullable(),
          required: z.boolean(),
          secret: z.boolean().meta({
            description:
              'A credential, never returned; `management.secrets` says whether it is set.',
          }),
          advanced: z.boolean(),
          immutable: z.boolean().meta({
            description: 'Cannot change once the disk exists.',
          }),
          options: z
            .array(z.object({ value: z.string(), label: z.string() }))
            .nullable(),
          when: z
            .object({
              field: z.string(),
              equals: z.union([z.string(), z.boolean()]),
            })
            .nullable()
            .meta({
              description:
                'The field is part of a disk only while another one has this value; an empty text stands for an unset one.',
            }),
          formOnly: z.object({ otherwise: z.string() }).nullable().meta({
            description:
              'Set for a choice of the form alone, which decides what other fields are asked for. Never send it; to leave a choice, send null for the fields that depended on it.',
          }),
          default: fieldValue.nullable(),
          min: z.number().nullable(),
          max: z.number().nullable(),
          unit: z.string().nullable(),
        }),
      )
      .meta({ description: 'The settings of a disk, in display order.' }),
  })
  .meta({ ref: 'FileStorageDriver' });

const secretFlags = z.record(z.string(), z.boolean()).nullable().meta({
  description:
    'Which secret or concealed fields hold a value, such as `credentials.secretAccessKey`. The value itself is never returned. Null without the `resource:fileStorage/configure` grant.',
});

const managementSchema: z.ZodType<
  FileStorageView['disks'][number]['management']
> = z.object({
  editable: z.boolean(),
  readonlyReason: z
    .enum([
      'code',
      'incomplete',
      'driver',
      'locked',
      'storeDisabled',
      'notWritable',
    ])
    .nullable(),
  restorable: z.boolean().meta({
    description:
      "Whether runtime changes hide the deployment's own settings, which `restore` brings back.",
  }),
  restoredVisibility: z.enum(['public', 'private']).nullable().meta({
    description:
      'The visibility `restore` brings back; null when the disk is not restorable.',
  }),
  deletable: z.boolean(),
  deleteRefusal: z
    .enum([
      'builtin',
      'code',
      'deployment',
      'readonly',
      'default',
      'referenced',
      'written',
      'hasFiles',
      'unknown',
    ])
    .nullable(),
  references: z.array(z.string()).meta({
    description: 'Settings that name the disk, such as `knowledge.disk`.',
  }),
  readonlyFields: z.array(z.string()).meta({
    description:
      'Fields of an editable disk that cannot change: all but `maxFileSizeMb` of a built-in one, and those the environment or a lock fixes.',
  }),
  values: z.record(z.string(), fieldValue).nullable().meta({
    description:
      'Current values by field path, without secrets. Null without the `resource:fileStorage/configure` grant.',
  }),
  secrets: secretFlags,
});

const diskSchema: z.ZodType<FileStorageView['disks'][number]> = z.object({
  name: z.string(),
  driver: z.string().meta({
    description:
      "`fs`, `s3`, `oss` or a plugin's driver; `custom` for a disk the application's code opens.",
  }),
  location: z
    .object({
      path: z.string().nullable(),
      outsideApp: z.boolean(),
      bucket: z.string().nullable(),
      region: z.string().nullable(),
      endpointHost: z.string().nullable().meta({
        description:
          'The host of an S3 custom endpoint or an OSS custom domain, without user information.',
      }),
      summary: z.string().nullable().meta({
        description: "Any other place, in the words of a plugin's driver.",
      }),
    })
    .meta({
      description:
        'A summary of where files are stored. A local directory is relative to the application directory; one outside it is only flagged. No credentials and no absolute path are ever included.',
    }),
  visibility: z.enum(['public', 'private']).nullable(),
  maxFileSizeMb: z.number().int().positive(),
  urls: z.enum(['application', 'public', 'signed']).meta({
    description:
      'How files are downloaded: served by the application, at a public URL, or at a signed URL.',
  }),
  isDefault: z.boolean(),
  complete: z.boolean(),
  problems: z.array(z.string()).meta({
    description:
      'Codes of what is wrong with the settings, such as `BUCKET_MISSING`, `NOT_LOADED`, or `DRIVER_NOT_REGISTERED` when the plugin providing the driver is missing.',
  }),
  problemMessages: z.record(z.string(), z.string()).meta({
    description: "What a plugin's driver says about its problems, by code.",
  }),
  source: source.meta({
    description:
      'Where the disk comes from: `store` for one added at runtime, whatever else was changed later.',
  }),
  sources: z.object({
    driver: source,
    location: source,
    visibility: source,
    maxFileSizeMb: source,
    urls: source.meta({
      description:
        'Where the settings deciding `urls` come from: the visibility and, for a local disk, its public URL.',
    }),
  }),
  lastCheck: CheckResultSchema.nullable().meta({
    description:
      "The latest check of the disk's current settings on this application instance since it started, or null.",
  }),
  management: managementSchema,
});

const count = z.number().int().nonnegative();

const usageSchema: z.ZodType<FileStorageView['usages'][number]> = z.object({
  id: z.string(),
  title: text,
  plugin: z.string().nullable(),
  collection: z.string(),
  connection: z.string().nullable(),
  disk: z.string().meta({ description: 'The disk new files go to.' }),
  diskSource: z.enum(['name', 'default', 'config']),
  configPath: z.string().nullable(),
  followsDefault: z.boolean(),
  download: z.enum(['authenticated', 'public']).meta({
    description:
      "`authenticated`: through the plugin's own routes, which check permission. `public`: through a public content URL anyone holding it can open.",
  }),
  stats: z
    .object({
      files: count,
      bytes: count,
      disks: z
        .array(z.object({ disk: z.string(), files: count, bytes: count }))
        .meta({
          description:
            "Every disk the Collection's records name, with their count and total size, including files left on a disk the feature no longer writes to.",
        }),
    })
    .nullable()
    .meta({
      description:
        "How many of the file Collection's records are on `disk` and their total size in bytes; null when they could not be counted.",
    }),
});

export const FileStorageSchema: z.ZodType<FileStorageView> = z
  .object({
    defaultDisk: z.string(),
    configuration: z.object({
      revision: z.string().meta({
        description:
          "The configuration store's revision; every change carries it.",
      }),
      canConfigure: z.boolean().meta({
        description:
          'Whether the caller may change disks: holds `resource:fileStorage/configure`.',
      }),
      writable: z
        .boolean()
        .meta({ description: 'Whether disks can be added at runtime.' }),
      readonlyReason: z
        .enum(['storeDisabled', 'locked', 'notWritable'])
        .nullable(),
      defaultWritable: z.boolean(),
      drivers: z.array(driverSchema).meta({
        description:
          'Every kind of storage the application can use, with the fields of its form in the language of the request.',
      }),
    }),
    canCheck: z.boolean().meta({
      description:
        'Whether the caller may check a disk: holds `resource:fileStorage/check`.',
    }),
    disks: z.array(diskSchema),
    usages: z.array(usageSchema),
  })
  .meta({ ref: 'FileStorage' });

// Inputs. The driver's fields decide what `values` may hold, so their rules apply in the handler.

const revision = z.string().min(1).max(200).meta({
  description:
    '`configuration.revision` of `GET /file/storage`. An outdated one answers 409 `CONFIG_REVISION_CONFLICT`.',
});

const diskName = z
  .string()
  .max(100)
  .regex(/^[A-Za-z][A-Za-z0-9_-]*$/)
  .meta({
    description:
      'Letters, digits, `_` and `-`, starting with a letter. File records keep it, so it cannot change.',
  });

const values = z
  .record(
    z.string().max(200),
    // A credential may be a whole key file.
    z.union([z.string().max(20_000), z.number(), z.boolean(), z.null()]),
  )
  .meta({
    description:
      'Settings by the `path` of the driver\'s fields, such as `{ "bucket": "files", "credentials.accessKeyId": "…" }`. Null returns a field to its default. When changing a disk, a field left out is kept, a secret included.',
  });

const newDisk = {
  name: diskName,
  driver: z.string().min(1).max(100).meta({
    description:
      'A driver of `configuration.drivers`. A disk of `fs` gets the directory `storage/uploads/<name>`.',
  }),
  values,
};
const restore = z.literal(true).optional().meta({
  description:
    'Drops every runtime change, so the settings of the deployment apply again. Allows no `values`.',
});
const restoresAlone = (input: {
  readonly restore?: true;
  readonly values?: unknown;
}): boolean => !input.restore || input.values === undefined;
const RESTORE_ALONE = 'Restoring takes no other changes.';

export const CreateDiskInput: z.ZodType<
  CreateDiskValues & { readonly revision: string }
> = z.strictObject({ revision, ...newDisk });

export const UpdateDiskInput: z.ZodType<
  DiskChanges & { readonly revision: string }
> = z
  .strictObject({ revision, restore, values: values.optional() })
  .refine(restoresAlone, RESTORE_ALONE);

export const CheckDiskSettingsInput: z.ZodType<
  CreateDiskValues | (DiskChanges & { readonly disk: string })
> = z.union([
  z.strictObject(newDisk),
  z
    .strictObject({
      disk: z.string().min(1).max(255).meta({
        description: 'A configured disk the changes are applied to.',
      }),
      restore,
      values: values.optional(),
    })
    .refine(restoresAlone, RESTORE_ALONE),
]);

export const DeleteDiskQuery: z.ZodType<{ revision: string }> = z.object({
  revision,
});

export const SetDefaultDiskInput: z.ZodType<{
  disk: string;
  revision: string;
}> = z.strictObject({ disk: z.string().min(1).max(255), revision });

export const DiskChangeSchema: z.ZodType<DiskChange> = z
  .object({
    disk: z.string(),
    revision: z.string(),
    check: CheckResultSchema.nullable().meta({
      description:
        'The check the change passed before it was saved; null when nothing had to change.',
    }),
    takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']),
  })
  .meta({ ref: 'FileStorageDiskChange' });
