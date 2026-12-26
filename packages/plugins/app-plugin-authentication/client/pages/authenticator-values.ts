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

/** The settings of a type that only one choice of another setting uses, by type and path. */
const USED_WITH: Readonly<
  Record<
    string,
    Readonly<Record<string, { readonly path: string; readonly value: string }>>
  >
> = { social: { tenantId: { path: 'provider', value: 'microsoft' } } };

/** Whether the other settings leave this one a use, such as the tenant of Microsoft alone. */
export function isFieldUsed(
  type: string,
  path: string,
  values: AuthenticatorValues,
): boolean {
  const condition = USED_WITH[type]?.[path];
  return !condition || valueAt(values, condition.path) === condition.value;
}

/** The values with the unused settings empty, except for those that cannot be changed here. */
export function withoutUnused(
  type: string,
  fields: readonly AuthenticatorFieldView[],
  values: AuthenticatorValues,
  readonlyFields: ReadonlySet<string>,
): AuthenticatorValues {
  return fields.reduce(
    (kept, { path }) =>
      isFieldUsed(type, path, values) || readonlyFields.has(path)
        ? kept
        : withValue(kept, path, ''),
    values,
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

/** What was changed from `before`, over the values the server has now: the unchanged ones follow it. */
export function rebasedValues(
  before: AuthenticatorValues,
  values: AuthenticatorValues,
  after: AuthenticatorValues,
): AuthenticatorValues {
  return Object.fromEntries(
    [...new Set([...Object.keys(after), ...Object.keys(values)])].map((key) => {
      const [old, value, next] = [before[key], values[key], after[key]];
      if (isGroup(value) && isGroup(next))
        return [key, rebasedValues(isGroup(old) ? old : {}, value, next)];
      return [
        key,
        JSON.stringify(old) === JSON.stringify(value) ? next : value,
      ];
    }),
  );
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

/** Settings read together besides an identifier and its secret, by path. */
const PAIRS: Readonly<Record<string, string>> = {
  expiresIn: 'interval',
  issuer: 'trustDeviceDays',
};

/** The rows a type's fields are drawn in: one each, except for two that belong together, such as an id and its secret. */
export function fieldRows(
  fields: readonly AuthenticatorFieldView[],
): readonly (readonly AuthenticatorFieldView[])[] {
  const rows: AuthenticatorFieldView[][] = [];
  for (const field of fields) {
    const [before, second] = rows.at(-1) ?? [];
    const paired =
      before &&
      !second &&
      !before.options &&
      (PAIRS[before.path] === field.path ||
        (before.type === 'string' &&
          field.type === 'string' &&
          field.secret &&
          !before.secret));
    if (paired) rows.at(-1)!.push(field);
    else rows.push([field]);
  }
  return rows;
}
