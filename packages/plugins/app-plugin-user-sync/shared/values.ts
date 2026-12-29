/** Nested setting values addressed by a dotted path such as `tls.ca`. */
export type Values = Readonly<Record<string, unknown>>;

export function isGroup(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function valueAt(values: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (level, key) =>
        isGroup(level) && Object.hasOwn(level, key) ? level[key] : undefined,
      values,
    );
}

/** A copy of `values` with `path` set. */
export function withValue(
  values: Values,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const [key, ...rest] = path.split('.');
  const child = Object.hasOwn(values, key) ? values[key] : undefined;
  return {
    ...values,
    [key]: rest.length
      ? withValue(isGroup(child) ? child : {}, rest.join('.'), value)
      : value,
  };
}

/** Nothing was entered: absent, blank text, or a list of blanks. */
export function isEmpty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && !value.trim()) ||
    (Array.isArray(value) && value.every(isEmpty))
  );
}
