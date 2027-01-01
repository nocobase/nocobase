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
import type { SourceEntry } from '../config.js';
import type { DepartmentPlacement } from '../plan/types.js';
import type { UserSyncField } from '../source-types.js';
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
  return fields.reduce<Values>((shown, { path, secret }) => {
    const value = valueAt(values, path);
    if (isEmpty(value)) return shown;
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
  const next = serversOf(options.next, options.secrets, known);
  for (const [path, servers] of next) {
    const saved = known.get(path);
    if ([...servers].some((server) => !saved?.has(server))) return options.kept;
  }
  return [];
}

/** Keep addresses scoped to their field. Array positions do not identify servers. */
function serversOf(
  values: Values,
  secrets: readonly string[],
  known?: ReadonlyMap<string, Set<string>>,
): Map<string, Set<string>> {
  const servers = new Map<string, Set<string>>();
  const visit = (value: unknown, path: string): void => {
    if (secrets.includes(path)) return;
    if (typeof value === 'string') {
      // A field that used to hold a URL must not silently turn into an unknown target.
      const url = URL.parse(value);
      if (!known?.has(path) && !url?.host && !looksLikeAddress(value)) return;
      const targets = servers.get(path) ?? new Set<string>();
      targets.add(serverOf(value, url));
      servers.set(path, targets);
    } else if (Array.isArray(value)) {
      for (const item of value) visit(item, path);
    } else if (isGroup(value)) {
      for (const [key, child] of Object.entries(value))
        visit(child, path ? `${path}.${key}` : key);
    }
  };
  visit(values, '');
  return servers;
}

function looksLikeAddress(value: string): boolean {
  return (
    value.includes('://') || /^\s*(?:\/\/|[a-z][a-z\d+.-]*:)/iu.test(value)
  );
}

// A source may interpret separators differently from URL. Only an exact match is safe then.
function serverOf(value: string, url: URL | null): string {
  if (
    !url?.host ||
    !/^[a-z][a-z\d+.-]*:\/\//iu.test(value) ||
    /[\s\p{Cc},;\\]/u.test(value) ||
    url.username ||
    url.password
  )
    return `raw:${value}`;
  return `${url.protocol}//${url.host}`;
}

function trimSetting(value: string): string {
  // Keep leading control characters visible to the target check, even when URL strips them.
  if (
    /^\s*\p{Cc}/u.test(value) &&
    (looksLikeAddress(value) || URL.parse(value)?.host)
  )
    return value;
  return value.trim();
}

function normalized(field: UserSyncField, value: unknown): unknown {
  // What a page received for a saved secret means that nothing was entered.
  if (field.secret && isGroup(value) && value.set === true) return undefined;
  if (typeof value === 'string')
    return field.secret ? value : trimSetting(value);
  if (Array.isArray(value))
    return value
      .map((item: unknown) =>
        typeof item === 'string' ? trimSetting(item) : item,
      )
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

function leafPaths(values: Values, prefix = ''): string[] {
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

/** Where the departments of a source go, or `null` while they are not synced. */
export const placementOf = ({
  enabled,
  parentId,
  createDepartment,
  departmentName,
}: DepartmentSettings): DepartmentPlacement | null =>
  enabled
    ? { parentId, containerName: createDepartment ? departmentName : null }
    : null;

export function departmentSettings(entry: SourceEntry): DepartmentSettings {
  const { departments = {} } = entry;
  return {
    enabled: departments.enabled === true,
    parentId: departments.parentId || null,
    createDepartment: departments.createDepartment === true,
    departmentName: departments.departmentName || null,
  };
}
