/**
 * How the page arranges `GET /api/config`: sections by top-level key under their categories, the leaves of named
 * entries gathered into entries, and the scalar settings that remain. Pure functions, so the page, the search and the
 * tests share one reading of the list.
 */
import type {
  ConfigFieldRegistration,
  ConfigFormRegistry,
  ConfigFormText,
  ConfigNamedEntryGroupView,
  ResolvedConfigSectionRegistration,
} from '@nocobase/app-client/config';

import type { ConfigItem, ConfigListMeta } from '../../lib/api.js';
import { BOOTSTRAP_CATEGORY, EXTENSIONS_CATEGORY } from '../../lib/builtin.js';
import { fieldFor } from '../../lib/registry.js';

export const sectionOf = (path: string): string => path.split('.')[0] ?? path;

/** The value a setting has once a waiting restart applies, which is what an entry is edited from. */
export const desiredValue = (item: ConfigItem): unknown =>
  item.pendingValue !== undefined ? item.pendingValue : item.value;

// ---------------------------------------------------------------------------------------------------------------------
// Named entries.
// ---------------------------------------------------------------------------------------------------------------------

export interface NamedEntry {
  readonly group: ConfigNamedEntryGroupView;
  readonly name: string;
  /** The entry's path, such as `mail.providers.google`. */
  readonly path: string;
  /** The discriminator's value after any waiting restart. */
  readonly variant: string | undefined;
  /** Leaves by their path within the entry, as they will be after any waiting restart. */
  readonly values: Readonly<Record<string, unknown>>;
  readonly leaves: readonly ConfigItem[];
  readonly protected: boolean;
  /** A value is stored online. */
  readonly stored: boolean;
  /** The entry exists without the store: in config.yml or as a default. */
  readonly hasBase: boolean;
  /** Where the entry's base comes from: the deployment file's name, or `undefined` for a default. */
  readonly baseSourceName: string | undefined;
  readonly pending: boolean;
  /** Removed in the store and gone after a restart: every leaf waits and none has a value after it. */
  readonly removing: boolean;
}

/** Whether a path is a leaf of an entry of the group, and the entry's name. */
export function entryNameOf(
  group: ConfigNamedEntryGroupView,
  path: string,
): string | undefined {
  if (!path.startsWith(group.path + '.')) return undefined;
  const name = path.slice(group.path.length + 1).split('.')[0];
  return name && !group.reserved.includes(name) ? name : undefined;
}

export function buildEntries(
  group: ConfigNamedEntryGroupView,
  items: readonly ConfigItem[],
): NamedEntry[] {
  const leavesByName = new Map<string, ConfigItem[]>();
  for (const item of items) {
    const name = entryNameOf(group, item.path);
    if (name === undefined) continue;
    const leaves = leavesByName.get(name) ?? [];
    leaves.push(item);
    leavesByName.set(name, leaves);
  }
  return [...leavesByName].map(([name, leaves]) => {
    const path = `${group.path}.${name}`;
    const values: Record<string, unknown> = {};
    for (const leaf of leaves)
      values[leaf.path.slice(path.length + 1)] = desiredValue(leaf);
    const discriminator = values[group.discriminator];
    const deployment = leaves.find(
      (leaf) => leaf.baseSource?.source === 'deployment',
    )?.baseSource;
    return {
      group,
      name,
      path,
      variant: typeof discriminator === 'string' ? discriminator : undefined,
      values,
      leaves,
      protected: group.protected.includes(name),
      stored: leaves.some(
        (leaf) => leaf.source === 'store' || leaf.storeValue !== undefined,
      ),
      hasBase: leaves.some((leaf) => leaf.baseValue !== undefined),
      baseSourceName:
        deployment?.source === 'deployment' ? deployment.sourceName : undefined,
      pending: leaves.some((leaf) => leaf.status === 'pendingRestart'),
      removing: leaves.every(
        (leaf) =>
          leaf.status === 'pendingRestart' && leaf.pendingValue === undefined,
      ),
    };
  });
}

/** Whether a leaf belongs to an entry of any group, so it is shown on the entry's card rather than as a row. */
export function isEntryLeaf(
  groups: readonly ConfigNamedEntryGroupView[],
  path: string,
): boolean {
  return groups.some((group) => entryNameOf(group, path) !== undefined);
}

/** The names a field referring to a group offers: its entries, except those removed and waiting for a restart. */
export function entryNames(
  group: ConfigNamedEntryGroupView | undefined,
  items: readonly ConfigItem[],
): string[] {
  if (!group) return [];
  return buildEntries(group, items)
    .filter((entry) => !entry.removing)
    .map((entry) => entry.name);
}

/** Settings outside an entry that name one, beyond `<section>.default`. */
const SCALAR_REFERENCES: Readonly<Record<string, string>> = {
  'auth.passwordReset.mailer': 'mailers',
};

/**
 * The values a select offers for a setting, or `undefined` for free input: the server's enum, the registered
 * options, or the entries of the group the setting names, such as `drive.default` offering `drive.disks`. The current
 * and pending values are always offered, so a select never hides the value in use.
 */
export function optionsOf(
  item: ConfigItem,
  items: readonly ConfigItem[],
  groups: readonly ConfigNamedEntryGroupView[],
  registered: readonly string[] | undefined,
): readonly string[] | undefined {
  if (item.type !== 'string' || item.secret) return undefined;
  const declared =
    Array.isArray(item.enum) &&
    item.enum.length > 0 &&
    item.enum.every((entry): entry is string => typeof entry === 'string')
      ? item.enum
      : undefined;
  let options = declared ?? registered;
  if (!options) {
    const [section, leaf, ...rest] = item.path.split('.');
    const referenced = SCALAR_REFERENCES[item.path];
    const group = referenced
      ? groups.find((candidate) => candidate.path === referenced)
      : leaf === 'default' && rest.length === 0
        ? groups.find((candidate) => candidate.section === section)
        : undefined;
    const names = entryNames(group, items);
    if (group && names.length) options = names;
  }
  if (!options) return undefined;
  const all = new Set(options);
  for (const value of [item.value, item.pendingValue, item.baseValue])
    if (typeof value === 'string' && value !== '' && value !== '[redacted]')
      all.add(value);
  return [...all];
}

// ---------------------------------------------------------------------------------------------------------------------
// Sections.
// ---------------------------------------------------------------------------------------------------------------------

export interface SectionInfo {
  readonly key: string;
  readonly category: string;
  readonly bootstrap: boolean;
  /** The registrations, limited to titles and descriptions for a startup section. */
  readonly registration: ResolvedConfigSectionRegistration | undefined;
  readonly items: readonly ConfigItem[];
  readonly groups: readonly ConfigNamedEntryGroupView[];
  /** Settings not inside a named entry. */
  readonly scalars: readonly ConfigItem[];
  /** Something here can be changed online by this caller. */
  readonly editable: boolean;
}

export interface CategoryInfo {
  readonly id: string;
  readonly title: ConfigFormText;
  readonly collapsible: boolean;
  readonly sections: readonly SectionInfo[];
}

/** A startup section cannot be taken over: only titles and descriptions are kept, for it and its fields. */
function restrictBootstrap(
  registration: ResolvedConfigSectionRegistration,
): ResolvedConfigSectionRegistration {
  const fields: Record<string, ConfigFieldRegistration> = {};
  for (const [key, { title, description }] of Object.entries(
    registration.fields,
  ))
    fields[key] = {
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
    };
  return {
    section: registration.section,
    source: registration.source,
    fields,
    ...(registration.title !== undefined ? { title: registration.title } : {}),
    ...(registration.description !== undefined
      ? { description: registration.description }
      : {}),
    ...(registration.order !== undefined ? { order: registration.order } : {}),
  };
}

/**
 * Every section the application has, under its category in order. A section is listed when the server describes it,
 * a leaf or an entry group belongs to it; an empty group such as `mail.providers: {}` still lists its section. A
 * category without sections is left out.
 */
export function buildCategories(
  items: readonly ConfigItem[],
  meta: Pick<ConfigListMeta, 'sections' | 'namedEntries'>,
  registry: ConfigFormRegistry,
  canEdit: boolean,
): CategoryInfo[] {
  const keys = new Set<string>();
  for (const { section } of meta.sections) keys.add(section);
  for (const item of items) keys.add(sectionOf(item.path));
  for (const group of meta.namedEntries) keys.add(group.section);
  const bootstrapKeys = new Set(
    meta.sections
      .filter((entry) => entry.bootstrap)
      .map((entry) => entry.section),
  );
  const categories = registry.categories.list();
  const known = new Set(categories.map((category) => category.id));
  const sections: SectionInfo[] = [];
  for (const key of keys) {
    const own = items.filter((item) => sectionOf(item.path) === key);
    const bootstrap =
      bootstrapKeys.has(key) ||
      (own.length > 0 &&
        own.every((item) => item.readonlyReason === 'bootstrap'));
    const resolved = registry.sections.get(key);
    const registration =
      resolved && bootstrap ? restrictBootstrap(resolved) : resolved;
    const category = bootstrap
      ? BOOTSTRAP_CATEGORY
      : resolved?.category &&
          resolved.category !== BOOTSTRAP_CATEGORY &&
          known.has(resolved.category)
        ? resolved.category
        : EXTENSIONS_CATEGORY;
    const groups = meta.namedEntries.filter((group) => group.section === key);
    sections.push({
      key,
      category,
      bootstrap,
      registration,
      items: own,
      groups,
      scalars: own.filter((item) => !isEntryLeaf(groups, item.path)),
      editable:
        canEdit &&
        (own.some((item) => item.actions.includes('set')) ||
          groups.some((group) => group.writable)),
    });
  }
  sections.sort(
    (a, b) =>
      (a.registration?.order ?? 1000) - (b.registration?.order ?? 1000) ||
      a.key.localeCompare(b.key),
  );
  const result: CategoryInfo[] = categories.map((category) => ({
    id: category.id,
    title: category.title,
    collapsible: category.collapsible === true,
    sections: sections.filter((section) => section.category === category.id),
  }));
  // The two fallback categories exist even if an application removed their registrations.
  for (const id of [EXTENSIONS_CATEGORY, BOOTSTRAP_CATEGORY])
    if (!known.has(id))
      result.push({
        id,
        title: id,
        collapsible: id === BOOTSTRAP_CATEGORY,
        sections: sections.filter((section) => section.category === id),
      });
  return result.filter((category) => category.sections.length > 0);
}

/**
 * The registration describing a path: the field of the entry's variant when the path is inside a named entry, then the
 * section's field.
 */
export function fieldRegistrationOf(
  path: string,
  registry: ConfigFormRegistry,
  groups: readonly ConfigNamedEntryGroupView[],
  items: readonly ConfigItem[],
  bootstrap: (section: string) => boolean,
): ConfigFieldRegistration | undefined {
  const section = sectionOf(path);
  for (const group of groups) {
    const name = entryNameOf(group, path);
    if (name === undefined) continue;
    const entryPath = `${group.path}.${name}`;
    const discriminator = items.find(
      (item) => item.path === `${entryPath}.${group.discriminator}`,
    );
    const variant = discriminator ? desiredValue(discriminator) : undefined;
    if (typeof variant === 'string') {
      const field = fieldFor(
        registry.variants.get(group.path, variant)?.fields,
        path.slice(entryPath.length + 1),
      );
      if (field) return field;
    }
  }
  const registration = registry.sections.get(section);
  const field = fieldFor(registration?.fields, path.slice(section.length + 1));
  if (!field || !bootstrap(section)) return field;
  return {
    ...(field.title !== undefined ? { title: field.title } : {}),
    ...(field.description !== undefined
      ? { description: field.description }
      : {}),
  };
}
