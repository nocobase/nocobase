/**
 * Notes which settings of an authenticator a source type looks at, so that a process that does not know the type can
 * still tell whether a change matters. Only paths are noted, never values.
 */
import { isDeepStrictEqual } from 'node:util';

import { isGroup, valueAt, type Values } from '../../shared/values.js';

export interface SettingReads {
  /** Paths that were read. Of a group, only that there is one. */
  readonly values: readonly string[];
  /** Groups whose keys were listed; the settings themselves have the path `''`. */
  readonly keys: readonly string[];
}

/** Runs `look` with settings that note what is read from them. What `look` answers must not be kept. */
export function readsOf(
  settings: Values,
  look: (settings: Values) => unknown,
): SettingReads {
  const values = new Set<string>();
  const keys = new Set<string>();
  const track = (group: Values, parent: string): Values => {
    const pathOf = (key: string) => (parent ? `${parent}.${key}` : key);
    const groups = new Map<string, Values>();
    const read = (key: string): unknown => {
      values.add(pathOf(key));
      const value = Object.hasOwn(group, key) ? group[key] : undefined;
      if (!isGroup(value)) return value;
      const known = groups.get(key) ?? track(value, pathOf(key));
      groups.set(key, known);
      return known;
    };
    // A copy, because a proxy may not answer anything else for a frozen property.
    return new Proxy<Record<string, unknown>>(
      { ...group },
      {
        get: (target, key) =>
          typeof key === 'string' && !(key in Object.prototype)
            ? read(key)
            : (Reflect.get(target, key) as unknown),
        has: (target, key) => {
          if (typeof key === 'string') values.add(pathOf(key));
          return Reflect.has(target, key);
        },
        ownKeys: (target) => {
          keys.add(parent);
          return Reflect.ownKeys(target);
        },
        getOwnPropertyDescriptor: (target, key) => {
          const found = Reflect.getOwnPropertyDescriptor(target, key);
          if (typeof key !== 'string') return found;
          const value = read(key);
          return found && { ...found, value };
        },
      },
    );
  };
  look(track(settings, ''));
  return { values: [...values].sort(), keys: [...keys].sort() };
}

/** Whether anything that was read is different in `after`. What was not read cannot have had an effect. */
export function readsDiffer(
  { values, keys }: SettingReads,
  before: Values,
  after: Values,
): boolean {
  const seen = (settings: Values) => [
    values.map((path) => {
      const value = valueAt(settings, path);
      return isGroup(value) ? { group: true } : { value };
    }),
    keys.map((path) => {
      const group = path ? valueAt(settings, path) : settings;
      return isGroup(group) ? Object.keys(group).sort() : null;
    }),
  ];
  return !isDeepStrictEqual(seen(before), seen(after));
}
