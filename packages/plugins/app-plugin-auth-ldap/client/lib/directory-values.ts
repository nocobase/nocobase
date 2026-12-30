/** Reading and changing the values of a directory's settings, as its forms hold them. */
import { ATTRIBUTE_DEFAULTS } from '../../shared/directory-defaults.js';

export type Values = Readonly<Record<string, unknown>>;
type Defaults = (typeof ATTRIBUTE_DEFAULTS)[keyof typeof ATTRIBUTE_DEFAULTS];

/** As many servers as the server accepts (`MAX_SERVERS`). */
export const MAX_SERVERS = 10;
/** An address the server may still refuse, but that is not obviously another kind of address. */
const SERVER_URL = /^ldaps?:\/\/[^\s/@?#]+\/?$/iu;

export function valueAt(values: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (level, key) =>
        typeof level === 'object' && level !== null
          ? Reflect.get(level, key)
          : undefined,
      values,
    );
}

export function withValue(
  values: Values,
  path: string,
  value: unknown,
): Values {
  const [key, ...rest] = path.split('.');
  const child = values[key];
  return {
    ...values,
    [key]: rest.length
      ? withValue(
          typeof child === 'object' && child !== null ? (child as Values) : {},
          rest.join('.'),
          value,
        )
      : value,
  };
}

export const textOf = (value: unknown): string =>
  typeof value === 'string' ? value : '';
export const listOf = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.map(textOf) : [];
export const defaultsOf = (directoryType: unknown): Defaults =>
  ATTRIBUTE_DEFAULTS[
    directoryType === 'openldap' ? 'openldap' : 'activeDirectory'
  ];

/** The settings that have a default of the directory type, by path. */
const TYPE_DEFAULTS = {
  'attributes.id': 'id',
  'attributes.username': 'username',
  'attributes.email': 'email',
  'attributes.name': 'name',
  'userSearch.filter': 'userFilter',
} as const satisfies Record<string, keyof Defaults>;

/** The servers as the form lists them: one empty line when there is none. */
export function serversOf(value: Values): readonly string[] {
  const saved = listOf(value.url);
  return saved.length ? saved : [''];
}

export function isWrongServer(server: string): boolean {
  const address = server.trim();
  if (!address) return false;
  const port = /:(\d+)\/?$/u.exec(address)?.[1];
  return (
    !SERVER_URL.test(address) ||
    (port !== undefined && (Number(port) < 1 || Number(port) > 65_535))
  );
}

/** The values after another directory type is chosen: what still is a default of the old type becomes one of the new. */
export function withDirectoryType(
  value: Values,
  directoryType: string,
  keeps: (path: string) => boolean,
): Values {
  const defaults = defaultsOf(value.directoryType);
  const next = defaultsOf(directoryType);
  return Object.entries(TYPE_DEFAULTS).reduce<Values>(
    (values, [path, key]) =>
      !keeps(path) && valueAt(value, path) === defaults[key]
        ? withValue(values, path, next[key])
        : values,
    withValue(value, 'directoryType', directoryType),
  );
}
