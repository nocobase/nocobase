import type { AppConfigAccessor } from './app-config-types.js';
import { configValueAt, isConfigMapping, own } from './config-rules.js';

/** A setting that names an entry of another section, such as a notification channel's `authenticator`. */
export interface ConfigReference {
  /** The setting's full path, such as `notification.channels.team.authenticator`. */
  readonly path: string;
  /** The group of named entries the setting belongs to, such as `notification.channels`, or its section. */
  readonly section: string;
  /** The named entry that holds the setting; absent for a setting of the section itself. */
  readonly name?: string;
}

/**
 * The settings in use that name the entry `name` of `group`, such as `auth.authenticators`. A setting takes part by
 * declaring `references: group`, in its section's `fields` or in a configuration variant. Check it before removing or
 * renaming an entry.
 */
export function findConfigReferences(
  config: Pick<AppConfigAccessor, 'get' | 'sectionRules'>,
  group: string,
  name: string,
): readonly ConfigReference[] {
  const found = new Map<string, ConfigReference>();
  const add = (section: string, path: string, parts: readonly string[]) => {
    const [entry] = parts;
    const full = [section, path].filter(Boolean).join('.');
    found.set(full, {
      path: full,
      section: [section, ...parts.slice(1)].join('.'),
      ...(entry ? { name: entry } : {}),
    });
  };
  const names = (value: unknown): boolean =>
    value === name || (Array.isArray(value) && value.includes(name));

  for (const [section, rules] of config.sectionRules?.() ?? []) {
    // The raw values: a setting's name may look like a credential, whose value a redacted view would hide.
    const values = config.get(section);
    for (const [pattern, field] of Object.entries(rules.fields ?? {})) {
      if (field.references !== group) continue;
      const depth = pattern.split('.').indexOf('*');
      for (const [path, value] of matching(values, pattern.split('.'))) {
        if (!names(value)) continue;
        const parts = path.split('.');
        add(
          section,
          path,
          depth < 0 ? [] : [parts[depth], ...parts.slice(0, depth)],
        );
      }
    }
    for (const [collection, variants] of Object.entries(
      rules.scopedVariants ?? {},
    )) {
      const by = own(rules.variants, collection)?.by;
      if (!by) continue;
      for (const [path, entry] of matching(values, collection.split('.'))) {
        const type = configValueAt(entry, by);
        const variant =
          typeof type === 'string' ? own(variants, type) : undefined;
        for (const [field, declared] of Object.entries(variant?.fields ?? {})) {
          if (declared.references !== group) continue;
          const aliases = Object.entries(variant?.aliases ?? {}).flatMap(
            ([alias, target]) => (target === field ? [alias] : []),
          );
          const parts = path.split('.');
          if (
            [field, ...aliases].some((key) => names(configValueAt(entry, key)))
          )
            add(section, `${path}.${field}`, [
              parts.at(-1)!,
              ...parts.slice(0, -1),
            ]);
        }
      }
    }
  }
  return [...found.values()];
}

/** Every value at a pattern whose `*` segments stand for any key. */
function* matching(
  value: unknown,
  pattern: readonly string[],
  prefix: readonly string[] = [],
): Generator<readonly [path: string, value: unknown]> {
  const [segment, ...rest] = pattern;
  if (segment === undefined) {
    yield [prefix.join('.'), value];
    return;
  }
  if (!isConfigMapping(value)) return;
  for (const [key, child] of Object.entries(value))
    if (segment === '*' || segment === key)
      yield* matching(child, rest, [...prefix, key]);
}
