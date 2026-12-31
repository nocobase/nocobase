import type { ConfigMap, ConfigValue } from '@nocobase/config';

export function isMapping(value: unknown): value is ConfigMap {
  return (
    !!value &&
    typeof value === 'object' &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  );
}

export function valueAt(root: ConfigMap, key: string): ConfigValue {
  let value: ConfigValue = root;
  for (const part of key.split('.')) {
    if (!isMapping(value) || !Object.hasOwn(value, part)) return undefined;
    value = value[part];
  }
  return value;
}
