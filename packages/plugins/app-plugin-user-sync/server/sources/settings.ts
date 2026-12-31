/** Reading, checking and showing the values a source plugin's fields describe. */
import type {
  DepartmentSettings,
  SettingFieldView,
  SettingValues,
  UserSettings,
} from '../../shared/contracts.js';
import {
  isEmpty,
  isGroup,
  valueAt,
  withValue,
  type Values,
} from '../../shared/values.js';
import type { SourceEntry, StoredSource } from '../config.js';
import type { UserSyncField, UserSyncSourceType } from '../source-types.js';
import { invalidSetting, type RequestText } from '../text.js';

/** Which form the values belong to; the prefix of a field's path in an error. */
export type SettingGroup = 'connection' | 'options';

export interface CheckedSettings {
  readonly values: Values;
  /** The secrets left empty, which keep the saved value. */
  readonly keptSecrets: readonly string[];
}

/** The values to save: only declared fields, each of its type, and the saved secret wherever none was entered. */
export function checkSettings(
  text: RequestText,
  group: SettingGroup,
  fields: readonly UserSyncField[],
  input: SettingValues,
  saved: Values = {},
): CheckedSettings {
  const paths = new Set(fields.map(({ path }) => path));
  const unknown = leafPaths(input).find(
    (leaf) => !paths.has(leaf) && !belowField(leaf, paths),
  );
  if (unknown !== undefined)
    throw invalidSetting(text, `${group}.${unknown}`, 'errors.fieldUnknown', {
      field: unknown,
    });
  const keptSecrets: string[] = [];
  let values: Values = {};
  for (const field of fields) {
    const path = `${group}.${field.path}`;
    const label = text(field.label);
    let value = normalized(field, valueAt(input, field.path));
    if (field.secret && isEmpty(value)) {
      value = valueAt(saved, field.path);
      if (!isEmpty(value)) keptSecrets.push(field.path);
    }
    if (isEmpty(value)) {
      if (field.required)
        throw invalidSetting(text, path, 'errors.fieldRequired', { label });
      continue;
    }
    if (!hasType(field, value))
      throw invalidSetting(text, path, 'errors.fieldInvalid', { label });
    const problem = field.validate?.(value);
    if (problem) throw invalidSetting(text, path, problem, { label });
    values = withValue(values, field.path, value);
  }
  return { values, keptSecrets };
}

/** What a page may see: every value except the secrets, which only say that they are set. */
export function visibleSettings(
  fields: readonly UserSyncField[],
  values: Values = {},
): SettingValues {
  return fields.reduce<Values>((shown, field) => {
    const { path, secret } = field;
    const value = valueAt(values, path);
    if (isEmpty(value) || (!secret && !hasType(field, value))) return shown;
    return withValue(shown, path, secret ? { set: true } : value);
  }, {});
}

export function describeField(
  text: RequestText,
  field: UserSyncField,
): SettingFieldView {
  return {
    path: field.path,
    type: field.type,
    label: text(field.label),
    ...(field.description ? { description: text(field.description) } : {}),
    required: field.required ?? false,
    secret: field.secret ?? false,
    ...(field.options
      ? {
          options: field.options.map((option) =>
            typeof option === 'string'
              ? { value: option, label: option }
              : { value: option.value, label: text(option.label) },
          ),
        }
      : {}),
    ...(field.placeholder ? { placeholder: field.placeholder } : {}),
    ...(field.onlyFor ? { onlyFor: field.onlyFor } : {}),
  };
}

/**
 * The saved secrets that would reach a server they were not entered for. Whoever may change an address, but not read a
 * secret, could otherwise have it sent to a server of their own. Removing or reordering servers asks for nothing.
 */
export function secretsToEnterAgain(options: {
  readonly next: Values;
  readonly saved: Values;
  /** Paths of the secret fields, in `next` and `saved` alike. */
  readonly secrets: readonly string[];
  readonly kept: readonly string[];
}): readonly string[] {
  if (options.kept.length === 0) return [];
  const known = serversOf(options.saved, options.secrets);
  const added = [...serversOf(options.next, options.secrets)].some(
    (server) => !known.has(server),
  );
  return added ? options.kept : [];
}

/** The scheme, host and port of every address, whatever its field is called. */
function serversOf(values: Values, secrets: readonly string[]): Set<string> {
  const servers = new Set<string>();
  const visit = (value: unknown, path: string): void => {
    if (secrets.includes(path)) return;
    if (typeof value === 'string') {
      // Some sources take several addresses in one text.
      for (const part of value.split(/[\s,;]+/u)) {
        const url = URL.canParse(part) ? new URL(part) : undefined;
        if (url?.host) servers.add(`${url.protocol}//${url.host}`);
      }
    } else if (typeof value === 'object' && value !== null)
      for (const [key, child] of Object.entries(value))
        visit(child, path ? `${path}.${key}` : key);
  };
  visit(values, '');
  return servers;
}

function normalized(field: UserSyncField, value: unknown): unknown {
  // What a page received for a saved secret means that nothing was entered.
  if (field.secret && isGroup(value) && value.set === true) return undefined;
  if (typeof value === 'string') return field.secret ? value : value.trim();
  if (Array.isArray(value))
    return value
      .map((item: unknown) => (typeof item === 'string' ? item.trim() : item))
      .filter((item) => !isEmpty(item));
  return value;
}

function hasType(field: UserSyncField, value: unknown): boolean {
  if (field.type === 'array')
    return (
      Array.isArray(value) &&
      value.every((item) => typeof item === 'string' && allowed(field, item))
    );
  if (field.type === 'number')
    return Number.isFinite(value) && allowed(field, value);
  return typeof value === field.type && allowed(field, value);
}

function allowed(field: UserSyncField, value: unknown): boolean {
  return (
    !field.options ||
    field.options.some(
      (option) =>
        (typeof option === 'string' ? option : option.value) === String(value),
    )
  );
}

export function leafPaths(values: Values, prefix = ''): string[] {
  return Object.entries(values).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return isGroup(value) && Object.keys(value).length
      ? leafPaths(value, path)
      : [path];
  });
}

function belowField(leaf: string, paths: ReadonlySet<string>): boolean {
  // `{ set: true }` in place of a saved secret.
  return leaf.endsWith('.set') && paths.has(leaf.slice(0, -'.set'.length));
}

export function userSettings(entry: SourceEntry): UserSettings {
  const { users = {} } = entry;
  return {
    enabled: users.enabled !== false,
    linkByUsername: users.linkByUsername !== false,
    linkByEmail: users.linkByEmail !== false,
    createAccounts: users.createAccounts !== false,
  };
}

export function departmentSettings(entry: SourceEntry): DepartmentSettings {
  const { departments = {} } = entry;
  return {
    enabled: departments.enabled === true,
    parentId: departments.parentId || null,
    createDepartment: departments.createDepartment === true,
    departmentName: departments.departmentName || null,
  };
}

/** Merge nested fields, giving sealed values precedence over their ordinary counterparts. */
function combine(ordinary: Values = {}, sealed: Values = {}): Values {
  const result = { ...ordinary };
  for (const [key, value] of Object.entries(sealed)) {
    const previous = ordinary[key];
    result[key] =
      isGroup(previous) && isGroup(value) ? combine(previous, value) : value;
  }
  return result;
}

export function readSource({
  ordinaryConnection,
  ordinaryOptions,
  ...entry
}: StoredSource): SourceEntry {
  return {
    ...entry,
    ...(ordinaryConnection && {
      connection: combine(ordinaryConnection, entry.connection),
    }),
    ...(ordinaryOptions && {
      options: combine(ordinaryOptions, entry.options),
    }),
  };
}

/** Only recognized leaves with the declared shape may leave the sealed paths. */
export function storeSource(
  { connection, options, ...entry }: SourceEntry,
  type?: UserSyncSourceType,
): StoredSource {
  const result: Record<string, Values> = {};
  function split(
    group: SettingGroup,
    plain: string,
    values: Values = {},
    fields: readonly UserSyncField[] = [],
  ) {
    const known = new Map(fields.map((field) => [field.path, field]));
    for (const path of leafPaths(values)) {
      const field = known.get(path);
      const value = valueAt(values, path);
      const key =
        field && !field.secret && hasType(field, value) ? plain : group;
      result[key] = withValue(result[key] ?? {}, path, value);
    }
  }
  split('connection', 'ordinaryConnection', connection, type?.connectionFields);
  split('options', 'ordinaryOptions', options, type?.optionFields);
  return { ...entry, ...result };
}
