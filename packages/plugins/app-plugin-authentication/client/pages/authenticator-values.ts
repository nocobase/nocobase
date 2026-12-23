import type { AuthenticatorFieldView } from '../settings/authenticators.js';

export type AuthenticatorValues = Readonly<Record<string, unknown>>;

/** The names an authenticator may have: at most 32 lowercase letters, digits and hyphens, starting with a letter. */
export const AUTHENTICATOR_NAME: RegExp = /^[a-z][a-z0-9-]{0,31}$/u;

export function valueAt(values: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (level, key) => (isGroup(level) ? level[key] : undefined),
      values,
    );
}

export function withValue(
  values: AuthenticatorValues,
  path: string,
  value: unknown,
): AuthenticatorValues {
  const [key, ...rest] = path.split('.');
  const child = values[key];
  return {
    ...values,
    [key]: rest.length
      ? withValue(isGroup(child) ? child : {}, rest.join('.'), value)
      : value,
  };
}

/** What a form starts with: the saved values over the defaults, and every secret empty. */
export function initialValues(
  fields: readonly AuthenticatorFieldView[],
  saved: AuthenticatorValues = {},
): AuthenticatorValues {
  return fields.reduce<AuthenticatorValues>(
    (values, field) =>
      withValue(
        values,
        field.path,
        field.secret
          ? ''
          : (valueAt(saved, field.path) ??
              field.default ??
              (field.type === 'boolean'
                ? false
                : field.type === 'array'
                  ? []
                  : '')),
      ),
    structuredClone(saved),
  );
}

/** The required fields that hold nothing; a saved secret counts as filled. */
export function missingFields(
  fields: readonly AuthenticatorFieldView[],
  values: AuthenticatorValues,
  savedSecrets: Readonly<Record<string, boolean>> = {},
): readonly string[] {
  return fields
    .filter(
      ({ path, required, secret }) =>
        required &&
        isEmpty(valueAt(values, path)) &&
        !(secret && savedSecrets[path]),
    )
    .map(({ path }) => path);
}

/**
 * The settings to send: those that differ from `initial`. One that was emptied is `null`, which removes the saved value,
 * except a secret, which starts empty and is only sent once something is typed.
 */
export function changedValues(
  initial: AuthenticatorValues,
  values: AuthenticatorValues,
): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  for (const key of new Set([
    ...Object.keys(initial),
    ...Object.keys(values),
  ])) {
    const before = initial[key];
    const after = values[key];
    if (isGroup(after) || (isGroup(before) && after === undefined)) {
      const nested = changedValues(
        isGroup(before) ? before : {},
        isGroup(after) ? after : {},
      );
      if (Object.keys(nested).length) changes[key] = nested;
    } else {
      const next = cleaned(after);
      if (JSON.stringify(next) !== JSON.stringify(cleaned(before)))
        changes[key] = next;
    }
  }
  return changes;
}

/** A value as it is saved: text without the space around it, a list without its empty lines, and `null` for nothing. */
function cleaned(value: unknown): unknown {
  const result: unknown =
    typeof value === 'string'
      ? value.trim()
      : Array.isArray(value)
        ? (value as unknown[]).map(cleaned).filter((item) => item !== null)
        : value;
  return isEmpty(result) ? null : result;
}

function isEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && !value.trim()) ||
    (Array.isArray(value) && value.every(isEmpty))
  );
}

function isGroup(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
