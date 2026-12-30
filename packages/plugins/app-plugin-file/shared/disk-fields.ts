import type { DiskFieldValue, DiskFieldValues } from './storage.js';

interface ConditionalField {
  readonly path: string;
  readonly when?: {
    readonly field: string;
    readonly equals: string | boolean;
  } | null;
  readonly default?: DiskFieldValue | null;
}

/** The value of a field, or null when it has none; an empty text is none. */
export function fieldValue(
  values: DiskFieldValues,
  path: string,
): DiskFieldValue | null {
  const value = Object.hasOwn(values, path) ? values[path] : null;
  return value === '' ? null : value;
}

/** Whether a field is part of a disk with these values, or left out because its `when` does not hold. */
export function fieldApplies(
  field: ConditionalField,
  fields: readonly ConditionalField[],
  values: DiskFieldValues,
): boolean {
  if (!field.when) return true;
  const { field: path, equals } = field.when;
  const value =
    fieldValue(values, path) ??
    fields.find((item) => item.path === path)?.default ??
    (typeof equals === 'boolean' ? false : '');
  return value === equals;
}
