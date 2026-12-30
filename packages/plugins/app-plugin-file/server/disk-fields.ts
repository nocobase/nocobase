import {
  immutableDriveFields,
  type DriveDriverDefinition,
  type DriveDriverField,
  type DriveText,
} from '@nocobase/drive';

import {
  fieldApplies,
  fieldValue,
  formChoices,
} from '../shared/disk-fields.js';
import type {
  DiskDriverDescription,
  DiskFieldValue,
  DiskFieldValues,
} from '../shared/storage.js';
import { invalidField } from './disk-errors.js';
import type { RequestText } from './request-text.js';

const text = (key: string, defaultValue: string): DriveText => ({
  ns: '@nocobase/app-plugin-file',
  key,
  defaultValue,
});

const VISIBILITY: DriveDriverField = {
  path: 'visibility',
  type: 'string',
  required: true,
  label: text('disk.visibility', 'Visibility'),
  default: 'private',
  options: [
    {
      value: 'private',
      label: text('disk.private', 'Private: downloaded with permission'),
    },
    {
      value: 'public',
      label: text('disk.public', 'Public: anyone with the link can download'),
    },
  ],
};
const MAX_FILE_SIZE: DriveDriverField = {
  path: 'maxFileSizeMb',
  type: 'number',
  advanced: true,
  min: 1,
  default: 20,
  label: text('disk.maxFileSize', 'Maximum size per file'),
  unit: text('disk.megabytes', 'MB'),
};

/** The fields of a disk's form that are part of its entry. */
export function entryFields(
  definition: DriveDriverDefinition,
): readonly DriveDriverField[] {
  return diskFields(definition).filter((field) => !field.formOnly);
}

/** Every field of a disk's form: the driver's own between those every disk has. */
export function diskFields(
  definition: DriveDriverDefinition,
): readonly DriveDriverField[] {
  return [VISIBILITY, ...(definition.fields ?? []), MAX_FILE_SIZE];
}

/** A driver as the settings page renders it, in the language of the request. */
export function describeDriver(
  definition: DriveDriverDefinition,
  translate: RequestText,
): DiskDriverDescription {
  const immutable = immutableDriveFields(definition);
  const optional = (value: DriveText | undefined) =>
    value === undefined ? null : translate(value);
  return {
    driver: definition.driver,
    label: translate(definition.label ?? definition.driver),
    description: optional(definition.description),
    hint: optional(definition.hint),
    creatable: definition.fields !== undefined,
    fields: diskFields(definition).map((field) => ({
      path: field.path,
      type: field.type,
      label: translate(field.label),
      description: optional(field.description),
      placeholder: field.placeholder ?? null,
      required: field.required ?? false,
      secret: field.secret ?? false,
      advanced: field.advanced ?? false,
      immutable: immutable.has(field.path),
      options:
        field.options?.map(({ value, label }) => ({
          value,
          label: translate(label),
        })) ?? null,
      when: field.when ?? null,
      formOnly: field.formOnly ?? null,
      default: field.default ?? null,
      min: field.min ?? null,
      max: field.max ?? null,
      unit: optional(field.unit),
    })),
  };
}

/** A value inside a disk's entry, such as `credentials.accessKeyId`. */
export function valueAt(entry: unknown, path: string): unknown {
  let value = entry;
  for (const key of path.split('.'))
    value =
      typeof value === 'object' && value !== null && Object.hasOwn(value, key)
        ? Reflect.get(value, key)
        : undefined;
  return value;
}

/** Values by field path as a disk's nested entry. */
export function nestValues(values: DiskFieldValues): Record<string, unknown> {
  const entry: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(values)) {
    const keys = path.split('.');
    const last = keys.pop()!;
    let target = entry;
    for (const key of keys)
      target = (target[key] ??= {}) as Record<string, unknown>;
    target[last] = value;
  }
  return entry;
}

/**
 * Checks what was typed against the driver's fields, and adds what follows from it: a saved field whose condition no
 * longer holds is cleared. `current` is the disk as it is, absent for a new one.
 */
export function resolveValues(
  definition: DriveDriverDefinition,
  input: DiskFieldValues,
  translate: RequestText,
  current?: Readonly<Record<string, unknown>>,
): DiskFieldValues {
  const form = diskFields(definition);
  const fields = entryFields(definition);
  const immutable = immutableDriveFields(definition);
  const values: Record<string, DiskFieldValue | null> = {};
  for (const [path, value] of Object.entries(input)) {
    const field = fields.find((item) => item.path === path);
    if (!field)
      throw invalidField(
        path,
        `A disk of driver "${definition.driver}" has no field "${path}".`,
      );
    if (current && immutable.has(path))
      throw invalidField(
        path,
        `"${path}" cannot change once the disk exists.`,
        {
          reason: 'DISK_FIELD_IMMUTABLE',
          text: text(
            'errors.immutable',
            'This cannot change once the disk exists.',
          ),
          translate,
        },
      );
    values[path] = checkedValue(field, value, translate);
  }
  const effective: Record<string, DiskFieldValue | null> = {};
  for (const { path } of fields)
    effective[path] = Object.hasOwn(values, path)
      ? values[path]
      : ((valueAt(current, path) as DiskFieldValue | undefined) ?? null);
  Object.assign(
    effective,
    formChoices(form, (path) => fieldValue(effective, path) !== null),
  );
  for (const field of fields) {
    const { path } = field;
    const value = fieldValue(effective, path);
    if (!fieldApplies(field, form, effective)) {
      if (value === null) continue;
      if (fieldValue(values, path) !== null)
        throw invalidField(
          path,
          `"${path}" does not apply to a disk with these settings.`,
        );
      values[path] = null;
    } else if (field.required && value === null)
      throw invalidField(path, `"${path}" is required.`, {
        text: text('errors.required', 'Enter a value.'),
        translate,
      });
  }
  return values;
}

function checkedValue(
  field: DriveDriverField,
  input: DiskFieldValue | null,
  translate: RequestText,
): DiskFieldValue | null {
  const { path, type, options, min, max } = field;
  const value = typeof input === 'string' ? input.trim() : input;
  if (value === null || value === '') return null;
  const refuse = (
    rule: string,
    reason: DriveText,
    params?: Record<string, number>,
  ) =>
    invalidField(path, `"${path}" ${rule}.`, {
      text: reason,
      params,
      translate,
    });
  if (typeof value !== type || Number.isNaN(value))
    throw refuse(
      `must be a ${type}`,
      text('errors.type', 'This value is not valid.'),
    );
  // What the browser would send back if a masked value were ever filled into the form.
  if (value === '[redacted]')
    throw refuse(
      'must not be a redacted value',
      text('errors.type', 'This value is not valid.'),
    );
  if (options && !options.some((option) => option.value === value))
    throw refuse(
      'must be one of its options',
      text('errors.option', 'Choose one of the options.'),
    );
  if (typeof value === 'number') {
    if (min !== undefined && value < min)
      throw refuse(
        `must be at least ${min}`,
        text('errors.min', 'Enter {{min}} or more.'),
        { min },
      );
    if (max !== undefined && value > max)
      throw refuse(
        `must be at most ${max}`,
        text('errors.max', 'Enter {{max}} or less.'),
        { max },
      );
  }
  return value;
}
