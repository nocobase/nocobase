import type { DiskFieldValue, DiskFieldValues } from './storage.js';

/** The service address to which the driver sends authenticated requests. */
export function serviceAddressField(driver: string): string | undefined {
  if (driver === 's3') return 'endpoint';
  if (driver === 'oss') return 'domain';
  return undefined;
}

interface ConditionalField {
  readonly path: string;
  readonly when?: {
    readonly field: string;
    readonly equals: string | boolean;
  } | null;
  readonly formOnly?: { readonly otherwise: string } | null;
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

/** What each choice that exists only in the form stands at, for a disk with these fields set. */
export function formChoices(
  fields: readonly ConditionalField[],
  isSet: (path: string) => boolean,
): Record<string, string> {
  return Object.fromEntries(
    fields.flatMap(({ path, formOnly }) => {
      if (!formOnly) return [];
      const dependent = fields.find(
        (field) => field.when?.field === path && isSet(field.path),
      );
      return [[path, String(dependent?.when?.equals ?? formOnly.otherwise)]];
    }),
  );
}
