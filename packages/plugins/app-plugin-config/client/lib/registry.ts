/**
 * The `configFormRegistryToken` registry: categories, sections and named entry variants registered by this plugin
 * (`builtin`), other plugins (`plugin`) and the application (`app`). A lookup merges every registration of a key by
 * priority, `app` over `plugin` over `builtin`: `fields` merge by key, each field's properties too, and every other
 * property comes from the highest registration that sets it.
 */
import type {
  ConfigCategoryRegistration,
  ConfigFieldRegistration,
  ConfigFormRegistrationSource,
  ConfigFormRegistry,
  ConfigSectionRegistration,
  ConfigVariantRegistration,
  ResolvedConfigSectionRegistration,
  ResolvedConfigVariantRegistration,
} from '@nocobase/app-client/config';

const PRIORITY: Readonly<Record<ConfigFormRegistrationSource, number>> = {
  builtin: 0,
  plugin: 1,
  app: 2,
};

interface Entry<T> {
  readonly value: T;
  readonly source: ConfigFormRegistrationSource;
  readonly seq: number;
}

type Registration = {
  readonly source?: ConfigFormRegistrationSource;
  readonly override?: boolean;
  readonly component?: unknown;
  readonly lazy?: unknown;
};

/** Registrations by key, kept in priority order; a same-priority component needs `override`. */
function createStore<T extends Registration>(describe: (value: T) => string) {
  const byKey = new Map<string, Entry<T>[]>();
  let seq = 0;
  return {
    add(key: string, value: T): () => void {
      const source = value.source ?? 'plugin';
      const list = byKey.get(key) ?? [];
      const takesOver =
        value.component !== undefined || value.lazy !== undefined;
      if (takesOver && !value.override) {
        const clash = list.find(
          (entry) =>
            entry.source === source &&
            (entry.value.component !== undefined ||
              entry.value.lazy !== undefined),
        );
        if (clash)
          throw new Error(
            `A ${source} configuration form for ${describe(value)} is already registered. Pass override: true to replace it.`,
          );
      }
      const entry: Entry<T> = { value, source, seq: seq++ };
      list.push(entry);
      list.sort(
        (a, b) => PRIORITY[a.source] - PRIORITY[b.source] || a.seq - b.seq,
      );
      byKey.set(key, list);
      return () => {
        const current = byKey.get(key);
        if (!current) return;
        const index = current.indexOf(entry);
        if (index >= 0) current.splice(index, 1);
        if (!current.length) byKey.delete(key);
      };
    },
    get(key: string): readonly Entry<T>[] | undefined {
      return byKey.get(key);
    },
    keys(): IterableIterator<string> {
      return byKey.keys();
    },
  };
}

function mergeFields(
  target: Record<string, ConfigFieldRegistration>,
  fields: Readonly<Record<string, ConfigFieldRegistration>> | undefined,
): void {
  // Like the registration itself, a field property given as `undefined` keeps what a lower priority set.
  for (const [key, field] of Object.entries(fields ?? {}))
    target[key] = {
      ...target[key],
      ...Object.fromEntries(
        Object.entries(field).filter(([, item]) => item !== undefined),
      ),
    };
}

/** Lowest priority first, so each later registration overrides what it sets. */
function merge<
  T extends Registration & {
    readonly fields?: Readonly<Record<string, ConfigFieldRegistration>>;
  },
>(
  entries: readonly Entry<T>[],
): Omit<T, 'source' | 'override' | 'fields'> & {
  fields: Record<string, ConfigFieldRegistration>;
  source: ConfigFormRegistrationSource;
} {
  const fields: Record<string, ConfigFieldRegistration> = {};
  let merged: Record<string, unknown> = {};
  for (const { value } of entries) {
    const {
      fields: own,
      source: _source,
      override: _override,
      ...rest
    } = value;
    // A registration that takes over the form replaces both ways of providing it.
    if (rest.component !== undefined || rest.lazy !== undefined) {
      delete merged.component;
      delete merged.lazy;
    }
    merged = {
      ...merged,
      ...Object.fromEntries(
        Object.entries(rest).filter(([, item]) => item !== undefined),
      ),
    };
    mergeFields(fields, own);
  }
  return {
    ...(merged as Omit<T, 'source' | 'override' | 'fields'>),
    fields,
    source: entries.at(-1)!.source,
  };
}

export function createConfigFormRegistry(): ConfigFormRegistry {
  const categories = createStore<ConfigCategoryRegistration & Registration>(
    (value) => `category ${value.id}`,
  );
  const sections = createStore<ConfigSectionRegistration>(
    (value) => `section ${value.section}`,
  );
  const variants = createStore<ConfigVariantRegistration>(
    (value) => `${value.path} variant ${value.variant}`,
  );
  const variantKey = (path: string, variant: string) =>
    `${path}\u0000${variant}`;
  return {
    categories: {
      register: (entry) => categories.add(entry.id, entry),
      list() {
        const list: ConfigCategoryRegistration[] = [];
        for (const id of categories.keys()) {
          const entries = categories.get(id)!;
          const { fields: _fields, ...category } = merge(entries);
          list.push(category);
        }
        return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      },
    },
    sections: {
      register: (entry) => sections.add(entry.section, entry),
      get(section) {
        const entries = sections.get(section);
        return entries
          ? (merge(entries) as ResolvedConfigSectionRegistration)
          : undefined;
      },
    },
    variants: {
      register: (entry) =>
        variants.add(variantKey(entry.path, entry.variant), entry),
      get(path, variant) {
        const entries = variants.get(variantKey(path, variant));
        return entries
          ? (merge(entries) as ResolvedConfigVariantRegistration)
          : undefined;
      },
    },
  };
}

/** Whether a registered field key matches a path: `*` stands for one segment, `**` for the rest. */
export function matchesFieldKey(key: string, path: string): boolean {
  const pattern = key.split('.');
  const segments = path.split('.');
  for (let index = 0; index < pattern.length; index++) {
    if (pattern[index] === '**') return true;
    if (index >= segments.length) return false;
    if (pattern[index] !== '*' && pattern[index] !== segments[index])
      return false;
  }
  return pattern.length === segments.length;
}

/** The field registration for a path: an exact key first, then the most specific wildcard key. */
export function fieldFor(
  fields: Readonly<Record<string, ConfigFieldRegistration>> | undefined,
  path: string,
): ConfigFieldRegistration | undefined {
  if (!fields) return undefined;
  if (Object.hasOwn(fields, path)) return fields[path];
  // The key naming the most segments literally is the most specific.
  let best: { key: string; literals: number } | undefined;
  for (const key of Object.keys(fields)) {
    if (!key.includes('*') || !matchesFieldKey(key, path)) continue;
    const literals = key
      .split('.')
      .filter((segment) => !segment.includes('*')).length;
    if (!best || literals > best.literals) best = { key, literals };
  }
  return best ? fields[best.key] : undefined;
}
