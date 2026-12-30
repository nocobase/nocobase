import {
  DriveDiskConfigError,
  type DriveDiskSettings,
  type DriveDriverDefinition,
  type DriveDriverField,
} from '@nocobase/drive';

import {
  defineConfigVariant,
  type ConfigVariantField,
  type ConfigVariantValidator,
  type NormalizedConfigVariant,
} from '../config/index.js';

export interface DriveDriverVariantOptions {
  /** Fields of an entry the settings form does not show, by their path, or more about one it does. */
  readonly fields?: Readonly<Record<string, ConfigVariantField>>;
  readonly aliases?: Readonly<Record<string, string>>;
  /** More checks of an entry, after the driver's own `parse()`. */
  readonly validate?:
    ConfigVariantValidator | readonly ConfigVariantValidator[];
}

/**
 * Declares the configuration of a Drive driver: the fields of a `drive.disks.*` entry with this `driver`, for the
 * plugin's `configVariants`. The driver's own form fields and `parse()` are the source, so the settings page, the
 * configuration files and `config check` accept the same entries. `visibility` and `maxFileSizeMb` are added to every
 * driver. Register the driver itself with `driveDriversToken` when the application starts.
 */
export function defineDriveDriverVariant<C extends DriveDiskSettings>(
  definition: Pick<DriveDriverDefinition<C>, 'driver' | 'fields' | 'parse'>,
  options: DriveDriverVariantOptions = {},
): NormalizedConfigVariant {
  const { driver, fields = [], parse } = definition;
  const declared: Record<string, ConfigVariantField> = {
    visibility: {
      type: 'string',
      enum: ['private', 'public'],
      required: true,
      writable: true,
    },
    maxFileSizeMb: { type: 'number', advanced: true, writable: true },
    ...Object.fromEntries(
      fields.flatMap((field) =>
        field.formOnly ? [] : [[field.path, configField(field)]],
      ),
    ),
  };
  for (const [path, field] of Object.entries(options.fields ?? {}))
    declared[path] = { writable: true, ...declared[path], ...field };
  const required = Object.keys(declared).filter(
    (path) => declared[path].required,
  );
  const checkEntry: ConfigVariantValidator = (entry, context) => {
    // A missing required field is already reported by its declaration.
    if (required.some((path) => isMissing(entry, path))) return;
    try {
      parse(entry);
    } catch (error) {
      if (!(error instanceof DriveDiskConfigError)) throw error;
      context.error(error.field, error.message);
    }
  };
  return defineConfigVariant({
    section: 'drive',
    group: 'disks.*',
    variant: driver,
    fields: declared,
    ...(options.aliases && { aliases: options.aliases }),
    validate: [checkEntry, ...[options.validate ?? []].flat()],
  });
}

function configField(field: DriveDriverField): ConfigVariantField {
  const { type, label, secret, advanced, required, when, options } = field;
  const choices = options?.flatMap(({ value }) => (value ? [value] : []));
  return {
    type,
    description: typeof label === 'string' ? label : label.defaultValue,
    writable: true,
    secret: secret ?? false,
    ...(advanced && { advanced }),
    // Another field decides whether this one is needed, which `parse()` knows.
    ...(required && !when && { required }),
    ...(choices?.length && { enum: choices }),
  };
}

function isMissing(entry: unknown, path: string): boolean {
  let value: unknown = entry;
  for (const key of path.split('.'))
    value =
      value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && !value.trim())
  );
}
