import { fieldApplies, fieldValue } from '../../../shared/disk-fields.js';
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
  const saved = disk?.management.values ?? {};
  return Object.fromEntries(
    (driver?.fields ?? []).map((field) => {
      const value = field.secret ? null : fieldValue(saved, field.path);
      return [field.path, value === null ? emptyValue(field) : draftOf(value)];
    }),
  );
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
): Readonly<Record<string, string>> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const { path, required, secret, type, min, max } = field;
    const value = values[path] ?? null;
    const text = typeof value === 'string' ? value.trim() : value;
    if (text === null || text === '') {
      // A saved credential left empty is kept; only removing it leaves the field without a value.
      const kept = secret && secrets[path] && value !== null;
      if (required && !kept) errors[path] = t('storage.form.errors.required');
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
  fields: readonly DiskFieldDescription[],
  values: DiskFormValues,
  initial: DiskFormValues,
  creating: boolean,
): Record<string, DiskFieldValue | null> {
  const changes: Record<string, DiskFieldValue | null> = {};
  for (const field of fields) {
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
