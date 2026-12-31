import {
  checkConfigStorePath,
  configStoreValue,
  ConfigStoreError,
  type ConfigChange,
  type ConfigMap,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import {
  acceptsVariantField,
  configValueAt,
  dynamicEntryOf,
  isConfigMapping,
  isSecret,
  scopedVariantOf,
  entryWritable,
  matchesConfigPath,
  matchesReadonlyRule,
  own,
  type ConfigRules,
  type DynamicEntry,
} from './config-rules.js';
import { configEntries } from './declaration-issues.js';

export function acceptsEntryLeaf(
  rules: ConfigRules,
  entry: DynamicEntry,
  selector: unknown,
): boolean {
  const fields =
    typeof selector === 'string' && own(entry.variant.fields, selector);
  const relative = entry.path + '.' + entry.field;
  const match = scopedVariantOf(rules, relative, selector);
  return (
    !!fields &&
    entry.valid &&
    entryWritable(rules, entry.path, entry.variant.by) &&
    (entry.field === entry.variant.by ||
      (match?.scoped
        ? match.scoped.writable.includes(match.field)
        : acceptsVariantField(fields, entry.field) &&
          rules.writable.some((pattern) =>
            matchesConfigPath(pattern, relative),
          ))) &&
    !matchesReadonlyRule(rules, relative, match)
  );
}

function refuse(path: string): never {
  throw new ConfigStoreError(
    'CONFIG_PATH_NOT_WRITABLE',
    'The named configuration entry or field is not writable.',
    [{ path, reason: 'notWritable' }],
  );
}

function invalid(path: string): never {
  throw new ConfigStoreError(
    'CONFIG_TYPE_MISMATCH',
    'Supply a complete named entry with a supported discriminator and fields.',
    { path },
  );
}

/** Flatten only declared entries. Dots in object keys must never create new path segments. */
function* leaves(
  path: string,
  value: ConfigMap,
): Generator<Extract<ConfigChange, { op: 'set' }>> {
  if (!Object.keys(value).length) invalid(path);
  for (const [key, child] of Object.entries(value)) {
    if (key.includes('.')) invalid(path);
    const next = path + '.' + key;
    checkConfigStorePath(next);
    if (isConfigMapping(child)) yield* leaves(next, child);
    else yield { op: 'set', path: next, value: configStoreValue(child) };
  }
}

/** Expand against the same snapshot used for validation and CAS, including rows that could not be opened. */
export function expandEntryChanges(
  changes: readonly ConfigChange[],
  sections: ReadonlyMap<string, ConfigRules>,
  snapshot: ConfigStoreSnapshot,
  current: ConfigMap,
  locked: (path: string, selector?: string) => boolean,
): { changes: ConfigChange[]; expanded: Set<string> } {
  const result = new Map<string, ConfigChange>();
  const expanded = new Set<string>();
  const stored = [
    ...Object.keys(snapshot.entries),
    ...(snapshot.unsealable ?? []).map(({ path }) => path),
  ];
  // Repeated operations on an entry use the last one, just like ordinary leaf changes.
  const latest = new Map(changes.map((change) => [change.path, change]));
  const roots = new Set<string>();
  const leafRoots = new Set<string>();
  for (const change of changes) {
    const { path } = change;
    checkConfigStorePath(path);
    const [section, ...parts] = path.split('.');
    const rules = sections.get(section);
    const entry = rules && dynamicEntryOf(rules, parts.join('.'));
    if (!rules || !entry || entry.field) {
      if (entry) {
        const root = section + '.' + entry.path;
        if (roots.has(root)) invalid(root);
        leafRoots.add(root);
      }
      if (change.op === 'set') {
        if (change.value === '[redacted]') continue;
        configStoreValue(change.value);
      }
      result.set(path, change);
      continue;
    }
    if (
      !entry.valid ||
      entry.protected ||
      !entryWritable(rules, entry.path, entry.variant.by)
    )
      refuse(path);
    if (latest.get(path) !== change) continue;
    if (leafRoots.has(path)) invalid(path);
    roots.add(path);
    const replacement = new Map<string, ConfigChange>();
    const keep = new Set<string>();
    let nextSelector: string | undefined;
    if (change.op === 'set') {
      if (!isConfigMapping(change.value)) invalid(path);
      const selector = own(change.value, entry.variant.by);
      if (typeof selector !== 'string' || !own(entry.variant.fields, selector))
        invalid(path);
      nextSelector = selector;
      for (const leaf of leaves(path, change.value)) {
        const field = leaf.path.slice(path.length + 1);
        if (!acceptsEntryLeaf(rules, { ...entry, field }, selector))
          refuse(path);
        if (
          leaf.value === '[redacted]' &&
          isSecret(rules, entry.path + '.' + field, selector)
        ) {
          if (
            configValueAt(current, leaf.path) === undefined ||
            configValueAt(current, path + '.' + entry.variant.by) !== selector
          )
            invalid(leaf.path);
          keep.add(leaf.path);
        } else replacement.set(leaf.path, leaf);
      }
    }
    for (const key of stored) {
      if (
        (key === path || key.startsWith(path + '.')) &&
        !keep.has(key) &&
        !replacement.has(key)
      )
        replacement.set(key, { op: 'unset', path: key });
    }
    // An entry replacement must also respect locks on inherited fields it would hide.
    const previous = configValueAt(current, path);
    const checkLock = (key: string, selector?: string) => {
      if (locked(key, selector))
        throw new ConfigStoreError(
          'CONFIG_PATH_NOT_WRITABLE',
          'The configuration path is locked.',
          [{ path: key, reason: 'locked' }],
        );
    };
    checkLock(path);
    if (
      isConfigMapping(previous) &&
      change.op === 'set' &&
      configValueAt(change.value, entry.variant.by) !==
        own(previous, entry.variant.by)
    ) {
      for (const [key] of configEntries(previous, path)) checkLock(key);
    }
    for (const [key, leaf] of replacement) {
      checkLock(key, leaf.op === 'set' ? nextSelector : undefined);
      expanded.add(key);
      result.set(key, leaf);
    }
  }
  return { changes: [...result.values()], expanded };
}
