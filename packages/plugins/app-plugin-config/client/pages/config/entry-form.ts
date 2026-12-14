/**
 * The entry dialog's form as data: which inputs a variant has, what they start from, and the whole entry they write.
 * An entry is always written whole (`set <group>.<name>`), so editing keeps leaves the variant accepts but the form does
 * not show, and a secret left blank is sent back as `[redacted]`, which keeps the stored secret. A leaf an environment
 * variable hides is written as the store or config.yml holds it, never as the variable's value; one only the variable
 * provides is left out of the write.
 */
import type {
  ConfigNamedEntryFieldView,
  ConfigNamedEntryGroupView,
  ConfigNamedEntryVariantView,
} from '@nocobase/app-client/config';

import { REDACTED } from '../../lib/format.js';
import type { NamedEntry } from './model.js';

/** One input: a declared field, or a map such as `templates` that wildcard fields (`templates.*.templateId`) describe. */
export interface FormField extends ConfigNamedEntryFieldView {
  /** A map edited as a JSON object. */
  readonly map?: boolean;
}

/** What the inputs hold: booleans as booleans, everything else as the text typed. */
export type FormValues = Readonly<Record<string, unknown>>;

export type FieldError = 'required' | 'number' | 'json' | 'sealed';

export function formFields(
  variant: ConfigNamedEntryVariantView | undefined,
): FormField[] {
  const fields: FormField[] = [];
  const maps = new Set<string>();
  for (const field of variant?.fields ?? []) {
    const segments = field.path.split('.');
    const wildcard = segments.indexOf('*');
    if (wildcard < 0) {
      fields.push(field);
      continue;
    }
    const path = segments.slice(0, wildcard).join('.');
    if (!path || maps.has(path)) continue;
    maps.add(path);
    fields.push({
      path,
      type: 'object',
      map: true,
      ...(field.required ? { required: true } : {}),
      ...(field.advanced ? { advanced: true } : {}),
    });
  }
  return fields;
}

/** A nested object from paths within an entry. */
export function nest(
  values: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const root: Record<string, unknown> =
    values[''] && typeof values[''] === 'object' && !Array.isArray(values[''])
      ? structuredClone(values[''] as Record<string, unknown>)
      : {};
  for (const [path, value] of Object.entries(values)) {
    if (path === '') continue;
    setPath(root, path, value);
  }
  return root;
}

function getPath(target: Record<string, unknown>, path: string): unknown {
  let current: unknown = target;
  for (const segment of path.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function setPath(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const segments = path.split('.');
  let current = target;
  for (const segment of segments.slice(0, -1)) {
    const next = current[segment];
    if (!next || typeof next !== 'object' || Array.isArray(next))
      current[segment] = {};
    current = current[segment] as Record<string, unknown>;
  }
  current[segments.at(-1)!] = value;
}

function deletePath(target: Record<string, unknown>, path: string): void {
  const segments = path.split('.');
  const parents: Record<string, unknown>[] = [];
  let current: unknown = target;
  for (const segment of segments.slice(0, -1)) {
    if (!current || typeof current !== 'object') return;
    parents.push(current as Record<string, unknown>);
    current = (current as Record<string, unknown>)[segment];
  }
  if (!current || typeof current !== 'object') return;
  delete (current as Record<string, unknown>)[segments.at(-1) ?? ''];
  // An emptied parent goes too, so clearing the only credential leaves no empty object behind.
  for (let index = parents.length - 1; index >= 0; index--) {
    const parent = parents[index];
    const key = segments[index];
    if (!parent || key === undefined) break;
    const child = parent[key];
    if (child && typeof child === 'object' && Object.keys(child).length === 0)
      delete parent[key];
    else break;
  }
}

const textOf = (value: unknown): string =>
  value === undefined || value === null
    ? ''
    : typeof value === 'string'
      ? value
      : typeof value === 'number'
        ? String(value)
        : JSON.stringify(value);

/**
 * The entry's leaves a write of `variant` keeps: those under a top-level key one of its fields names, plus the
 * discriminator. A leaf of another variant, or an alias such as a channel's legacy `provider`, is left out, since the
 * server refuses to store it.
 */
function acceptedValues(
  entry: NamedEntry,
  variant: ConfigNamedEntryVariantView | undefined,
): Record<string, unknown> {
  const roots = new Set(
    (variant?.fields ?? []).map((field) => field.path.split('.')[0]),
  );
  return Object.fromEntries(
    Object.entries(entry.writeValues).filter(
      ([path]) =>
        path === entry.group.discriminator || roots.has(path.split('.')[0]),
    ),
  );
}

/**
 * What the inputs start with: what the entry keeps when it keeps its variant, else the variant's defaults. A secret
 * starts blank, which keeps it. A leaf an environment variable hides starts from the stored value, since that is what
 * the write keeps.
 */
export function initialValues(
  fields: readonly FormField[],
  entry: NamedEntry | undefined,
  variant: string,
): FormValues {
  const same = entry !== undefined && entry.variant === variant;
  const current = same ? nest(entry.writeValues) : {};
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    const value = same ? getPath(current, field.path) : field.default;
    if (field.secret) values[field.path] = '';
    else if (field.type === 'boolean')
      values[field.path] = typeof value === 'boolean' ? value : undefined;
    else values[field.path] = textOf(value);
  }
  return values;
}

/** The secrets the entry already stores, including one saved and waiting for a restart, which a blank input keeps. */
export function storedSecrets(
  entry: NamedEntry | undefined,
  variant: string,
): Set<string> {
  if (!entry || entry.variant !== variant) return new Set();
  return new Set(
    entry.leaves
      .filter((leaf) => {
        const value = entry.writeValues[leaf.path.slice(entry.path.length + 1)];
        return leaf.secret && value !== undefined && value !== '';
      })
      .map((leaf) => leaf.path.slice(entry.path.length + 1)),
  );
}

export interface BuiltEntry {
  readonly value: Record<string, unknown>;
  readonly errors: Readonly<Record<string, FieldError>>;
  /** Secrets this write sets anew. */
  readonly newSecrets: readonly string[];
}

/** A value a custom control hands over already typed, checked against the field's type. */
function typedValue(field: FormField, raw: unknown): unknown {
  switch (field.type) {
    case 'number':
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : undefined;
    case 'boolean':
      return typeof raw === 'boolean' ? raw : undefined;
    case 'array':
      return Array.isArray(raw) ? raw : undefined;
    case 'object':
      return raw && typeof raw === 'object' && !Array.isArray(raw)
        ? raw
        : undefined;
    default:
      return typeof raw === 'number' ? String(raw) : undefined;
  }
}

/**
 * The whole entry the form writes. Editing without changing the variant starts from what the entry keeps, so leaves
 * the form does not show stay; changing the variant replaces it. Inputs hold text; a custom control may hand over a
 * typed value instead.
 */
export function buildEntryValue({
  group,
  variant,
  fields,
  values,
  entry,
  sealed,
}: {
  readonly group: ConfigNamedEntryGroupView;
  readonly variant: string;
  readonly fields: readonly FormField[];
  readonly values: FormValues;
  readonly entry: NamedEntry | undefined;
  readonly sealed: boolean;
}): BuiltEntry {
  const same = entry !== undefined && entry.variant === variant;
  const value = same
    ? nest(acceptedValues(entry, group.variants[variant]))
    : {};
  const kept = storedSecrets(entry, variant);
  // A required leaf only an environment variable provides has nothing to write: left blank it is omitted, and the
  // server's checks, which see the variable, decide whether the entry is complete.
  const fromEnvironment = (path: string): boolean =>
    same &&
    entry?.shadowed[path] !== undefined &&
    entry.writeValues[path] === undefined;
  const errors: Record<string, FieldError> = {};
  const newSecrets: string[] = [];
  for (const field of fields) {
    const raw = values[field.path];
    if (field.secret) {
      const typed = typeof raw === 'string' ? raw : '';
      if (typed !== '') {
        setPath(value, field.path, typed);
        newSecrets.push(field.path);
        if (!sealed) errors[field.path] = 'sealed';
      } else if (kept.has(field.path)) setPath(value, field.path, REDACTED);
      else {
        deletePath(value, field.path);
        if (field.required && !fromEnvironment(field.path))
          errors[field.path] = 'required';
      }
      continue;
    }
    if (field.type === 'boolean') {
      if (typeof raw === 'boolean') setPath(value, field.path, raw);
      else deletePath(value, field.path);
      continue;
    }
    if (raw !== undefined && raw !== null && typeof raw !== 'string') {
      const typed = typedValue(field, raw);
      if (typed === undefined)
        errors[field.path] = field.type === 'number' ? 'number' : 'json';
      else setPath(value, field.path, typed);
      continue;
    }
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (text === '') {
      deletePath(value, field.path);
      if (field.required && !fromEnvironment(field.path))
        errors[field.path] = 'required';
      continue;
    }
    if (field.type === 'number') {
      const number = Number(text);
      if (Number.isFinite(number)) setPath(value, field.path, number);
      else errors[field.path] = 'number';
    } else if (field.type === 'array' || field.type === 'object') {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = undefined;
      }
      const valid =
        field.type === 'array'
          ? Array.isArray(parsed)
          : !!parsed && typeof parsed === 'object' && !Array.isArray(parsed);
      if (valid) setPath(value, field.path, parsed);
      else errors[field.path] = 'json';
    } else setPath(value, field.path, typeof raw === 'string' ? raw : text);
  }
  value[group.discriminator] = variant;
  return { value, errors, newSecrets };
}

export type NameError = 'required' | 'pattern' | 'reserved' | 'exists';

/** Why a new entry cannot take a name. */
export function nameError(
  group: ConfigNamedEntryGroupView,
  name: string,
  existing: readonly string[],
): NameError | undefined {
  if (!name) return 'required';
  if (group.keyPattern && !new RegExp(group.keyPattern, 'u').test(name))
    return 'pattern';
  if (group.reserved.includes(name) || group.protected.includes(name))
    return 'reserved';
  if (existing.includes(name)) return 'exists';
  return undefined;
}

/**
 * The input an error names: the nearest input at or above its path, such as `templates` for
 * `templates.otp.templateId`, else the first input below it, such as `credentials.accessKeyId` for `credentials`.
 */
export function inputOf(
  fields: readonly FormField[],
  path: string,
): string | undefined {
  let best: string | undefined;
  for (const field of fields)
    if (
      (path === field.path || path.startsWith(field.path + '.')) &&
      (!best || field.path.length > best.length)
    )
      best = field.path;
  return (
    best ?? fields.find((field) => field.path.startsWith(path + '.'))?.path
  );
}

/**
 * Where a refused write's errors go: by input when an input of `fields` shows the path, else into the summary. With no
 * fields to place them on, as for a custom form, every error inside the entry is kept by its path within the entry.
 */
export function placeErrors(
  entryPath: string,
  paths: readonly {
    readonly path: string;
    readonly message?: string;
    readonly reason?: string;
  }[],
  fields: readonly FormField[] | undefined,
): { fields: Record<string, string>; other: string[] } {
  const placed: Record<string, string> = {};
  const other: string[] = [];
  for (const entry of paths) {
    const message = entry.message ?? entry.reason ?? entry.path;
    const relative = entry.path.startsWith(entryPath + '.')
      ? entry.path.slice(entryPath.length + 1)
      : undefined;
    const input =
      relative === undefined
        ? undefined
        : fields
          ? inputOf(fields, relative)
          : relative;
    if (input !== undefined && placed[input] === undefined)
      placed[input] = message;
    else
      other.push(
        entry.path === entryPath || relative !== undefined
          ? relative === undefined
            ? message
            : `${relative}: ${message}`
          : `${entry.path}: ${message}`,
      );
  }
  return { fields: placed, other };
}

/** A short line of an entry's leading values, such as `smtp.example.com · 465`, without secrets or switches. */
export function defaultSummary(
  entry: NamedEntry,
  variant: ConfigNamedEntryVariantView | undefined,
): string | undefined {
  const declared = variant?.fields ?? [];
  const order = [
    ...declared.filter((field) => field.required),
    ...declared.filter((field) => !field.required && !field.advanced),
  ]
    .filter(
      (field) =>
        !field.secret && field.type !== 'boolean' && !field.path.includes('*'),
    )
    .map((field) => field.path);
  const paths = order.length
    ? order
    : Object.keys(entry.values).filter(
        (path) => path !== entry.group.discriminator,
      );
  const secrets = new Set(
    entry.leaves.filter((leaf) => leaf.secret).map((leaf) => leaf.path),
  );
  const parts: string[] = [];
  for (const path of paths) {
    if (secrets.has(`${entry.path}.${path}`)) continue;
    const value = entry.values[path];
    if (
      (typeof value === 'string' && value !== '' && value !== REDACTED) ||
      typeof value === 'number'
    )
      parts.push(String(value));
    if (parts.length === 3) break;
  }
  return parts.length ? parts.join(' · ') : undefined;
}
