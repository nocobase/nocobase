import {
  fieldApplies,
  fieldValue,
  formChoices,
} from '../../../shared/disk-fields.js';
import type {
  DiskDriverDescription,
  DiskFieldDescription,
  DiskFieldValue,
} from '../../../shared/storage.js';
import type { DiskFormValues } from '../../drivers.js';
import type { StorageDisk } from './data.js';
import type { Translate } from './disk-text.js';

export const DISK_NAME_PATTERN: RegExp = /^[A-Za-z][A-Za-z0-9_-]{0,99}$/u;

/** What the form starts with: the disk's saved values, or the defaults of a new one. Credentials start empty. */
export function initialValues(
  driver: DiskDriverDescription | undefined,
  disk?: StorageDisk,
): DiskFormValues {
  const fields = driver?.fields ?? [];
  const saved = disk?.management.values ?? {};
  const secrets = disk?.management.secrets ?? {};
  return {
    ...Object.fromEntries(
      fields.map((field) => {
        const value = field.secret ? null : fieldValue(saved, field.path);
        return [
          field.path,
          value === null ? emptyValue(field) : draftOf(value),
        ];
      }),
    ),
    ...(disk &&
      formChoices(
        fields,
        (path) => secrets[path] === true || fieldValue(saved, path) !== null,
      )),
  };
}

/** A number is edited as text, so an unfinished one is kept as it was typed. */
function draftOf(value: DiskFieldValue): DiskFieldValue {
  return typeof value === 'number' ? String(value) : value;
}

function emptyValue(field: DiskFieldDescription): DiskFieldValue {
  if (field.type === 'boolean') return field.default === true;
  // A choice shows its default as chosen; anything else shows it as a placeholder.
  return field.options && typeof field.default === 'string'
    ? field.default
    : '';
}

/** The fields that are part of the disk with these values. */
export function shownFields(
  driver: DiskDriverDescription | undefined,
  values: DiskFormValues,
): readonly DiskFieldDescription[] {
  const fields = driver?.fields ?? [];
  return fields.filter((field) => fieldApplies(field, fields, values));
}

/** What is wrong with the typed values, by field path. */
export function valueErrors(
  fields: readonly DiskFieldDescription[],
  values: DiskFormValues,
  secrets: Readonly<Record<string, boolean>>,
  t: Translate,
  addressChanged: boolean,
): Readonly<Record<string, string>> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const { path, required, secret, type, min, max } = field;
    const value = values[path] ?? null;
    const text = typeof value === 'string' ? value.trim() : value;
    if (text === null || text === '') {
      // A saved credential left empty is kept; only removing it leaves the field without a value.
      const kept = secret && secrets[path] && value !== null;
      if (kept && addressChanged)
        errors[path] = t('storage.form.addressChanged');
      else if (required && !kept)
        errors[path] = t('storage.form.errors.required');
      continue;
    }
    if (type !== 'number') continue;
    const number = Number(text);
    if (!Number.isFinite(number))
      errors[path] = t('storage.form.errors.number');
    else if (min !== null && number < min)
      errors[path] = t('storage.form.errors.min', { min });
    else if (max !== null && number > max)
      errors[path] = t('storage.form.errors.max', { max });
  }
  return errors;
}

/** What to send: every value of a new disk, or what changed of an existing one. */
export function changedValues(
  driver: DiskDriverDescription | undefined,
  values: DiskFormValues,
  initial: DiskFormValues,
  secrets: Readonly<Record<string, boolean>>,
  creating: boolean,
): Record<string, DiskFieldValue | null> {
  const changes: Record<string, DiskFieldValue | null> = {};
  const all = driver?.fields ?? [];
  const shown = shownFields(driver, values);
  // The server never hears of a choice that exists only here, so what the choice left behind is cleared by name.
  for (const field of creating ? [] : all) {
    const choice = all.find((item) => item.path === field.when?.field);
    if (
      choice?.formOnly &&
      !shown.includes(field) &&
      (secrets[field.path] || (initial[field.path] ?? '') !== '')
    )
      changes[field.path] = null;
  }
  for (const field of shown) {
    if (field.formOnly) continue;
    const value = values[field.path] ?? null;
    const empty =
      value === null || (typeof value === 'string' && value.trim() === '');
    if (creating) {
      // Left at its default, a field stays unset, so a later default applies to it too.
      const unset =
        field.type === 'boolean' ? (field.default ?? false) : field.default;
      if (empty || (!field.required && value === unset)) continue;
    } else if (field.immutable || value === initial[field.path]) continue;
    changes[field.path] = empty
      ? null
      : field.type === 'number'
        ? Number(value)
        : typeof value === 'string'
          ? value.trim()
          : value;
  }
  return changes;
}

/** Refusals by field path, with one of a field that a choice of the form hides moved to that choice. */
export function placedErrors(
  errors: Readonly<Record<string, string>>,
  driver: DiskDriverDescription | undefined,
  shown: readonly DiskFieldDescription[],
): Readonly<Record<string, string>> {
  const fields = driver?.fields ?? [];
  return Object.fromEntries(
    Object.entries(errors).map(([path, message]) => {
      const field = fields.find((item) => item.path === path);
      const choice =
        field && !shown.includes(field)
          ? fields.find(
              (item) => item.formOnly && item.path === field.when?.field,
            )
          : undefined;
      return [choice?.path ?? path, message];
    }),
  );
}
