import {
  pluginCommandName,
  type FoundationLocalizedText,
  type FoundationPackageManager,
  type FoundationPluginView,
} from '../shared/plugins.js';

/** Why a plugin is listed first, in words a person can act on. */
export type PluginAttention =
  /** Registered elsewhere, but its pages (its client entry) are not. */
  | { readonly kind: 'partialPages' }
  /** Registered elsewhere, but its data and API (its server entry) are not. */
  | { readonly kind: 'partialData' }
  /** Registered elsewhere, but its commands (its CLI entry) are not. */
  | { readonly kind: 'partialCli' }
  | { readonly kind: 'devDependency' }
  /** Registered, but `package.json` does not declare it. */
  | { readonly kind: 'notDeclared' }
  | { readonly kind: 'missingRequires'; readonly packages: readonly string[] }
  | { readonly kind: 'other' };

export type PluginStatus =
  | 'enabled'
  | 'skillsOnly'
  | 'enabledAttention'
  | 'disabled'
  /** Not enabled, and declared in `devDependencies`, so a deployment does not have it. */
  | 'preinstalled'
  | 'disabledAttention'
  /** Only the CLI could register it, and this deployment was built before it recorded what the CLI registers. */
  | 'unknown';

export interface PluginRow {
  readonly plugin: FoundationPluginView;
  /** The plugin's own title in the current language, or its short name. */
  readonly title: string;
  readonly description?: string;
  readonly enabled: boolean;
  readonly status: PluginStatus;
  readonly attention: readonly PluginAttention[];
}

/**
 * Picks the text for `locale` from what a plugin declares: the exact locale, then the same language in another
 * region, then English, then whatever there is. Locale codes match whatever their case (`zh-cn` is `zh-CN`).
 */
export function localize(
  text: FoundationLocalizedText | undefined,
  locale: string,
): string | undefined {
  if (text === undefined || typeof text === 'string') return text;
  const entries = Object.entries(text).map(
    ([key, value]) => [key.toLowerCase(), value] as const,
  );
  const wanted = locale.toLowerCase();
  const language = wanted.split('-')[0];
  const find = (match: (key: string) => boolean) =>
    entries.find(([key]) => match(key))?.[1];
  return (
    find((key) => key === wanted) ??
    find((key) => key.split('-')[0] === language) ??
    find((key) => key === 'en-us') ??
    find((key) => key === 'en') ??
    entries[0]?.[1]
  );
}

/** A list of names joined the way the language joins them: "A, B, and C", "A、B 和 C". */
export function formatList(items: readonly string[], locale: string): string {
  try {
    return new Intl.ListFormat(locale, {
      style: 'long',
      type: 'conjunction',
    }).format(items);
  } catch {
    return items.join(', ');
  }
}

const HANDLED_ISSUES = new Set([
  'PARTIALLY_REGISTERED',
  'REGISTERED_DEV_DEPENDENCY',
  'DEPENDENCY_MISSING',
]);

function attentionOf(plugin: FoundationPluginView): PluginAttention[] {
  const reasons: PluginAttention[] = [];
  if (plugin.issues.includes('PARTIALLY_REGISTERED')) {
    // One reason for each part the application leaves out, never a claim about a part the plugin does not have.
    const missing = new Set(plugin.unregisteredEntries);
    if (missing.has('client')) reasons.push({ kind: 'partialPages' });
    if (missing.has('server')) reasons.push({ kind: 'partialData' });
    if (missing.has('cli')) reasons.push({ kind: 'partialCli' });
    if (missing.size === 0) reasons.push({ kind: 'other' });
  }
  if (plugin.issues.includes('REGISTERED_DEV_DEPENDENCY'))
    reasons.push({ kind: 'devDependency' });
  if (plugin.enabled && plugin.issues.includes('DEPENDENCY_MISSING'))
    reasons.push({ kind: 'notDeclared' });
  if (
    plugin.issues.some((code) => !HANDLED_ISSUES.has(code)) ||
    (!plugin.enabled && plugin.issues.includes('DEPENDENCY_MISSING'))
  )
    reasons.push({ kind: 'other' });
  // A plugin that is not enabled lists what it needs as the first step of enabling it, not as a problem.
  if (plugin.enabled && plugin.missingRequires.length > 0)
    reasons.push({ kind: 'missingRequires', packages: plugin.missingRequires });
  return reasons;
}

function statusOf(
  plugin: FoundationPluginView,
  attention: readonly PluginAttention[],
): PluginStatus {
  if (plugin.enabled)
    return attention.length > 0
      ? 'enabledAttention'
      : plugin.skillsOnly
        ? 'skillsOnly'
        : 'enabled';
  if (attention.length > 0) return 'disabledAttention';
  if (plugin.registrationUnknown) return 'unknown';
  return plugin.dependencyField === 'devDependencies'
    ? 'preinstalled'
    : 'disabled';
}

/** The rows in display order: enabled plugins, then the others, each with the ones needing attention first. */
export function pluginRows(
  plugins: readonly FoundationPluginView[],
  locale: string,
): PluginRow[] {
  const rows = plugins.map((plugin): PluginRow => {
    const attention = attentionOf(plugin);
    const description = localize(plugin.description, locale);
    return {
      plugin,
      title: localize(plugin.title, locale) ?? plugin.name,
      ...(description ? { description } : {}),
      enabled: plugin.enabled,
      status: statusOf(plugin, attention),
      attention,
    };
  });
  const rank = (row: PluginRow) =>
    (row.enabled ? 0 : 2) + (row.attention.length > 0 ? 0 : 1);
  return rows
    .map((row, index) => ({ row, index }))
    .sort(
      (left, right) =>
        rank(left.row) - rank(right.row) || left.index - right.index,
    )
    .map(({ row }) => row);
}

/** A plugin's title as the list shows it, also for a plugin the list does not hold. */
export function titleOf(
  packageName: string,
  rows: readonly PluginRow[],
): string {
  return (
    rows.find((row) => row.plugin.packageName === packageName)?.title ??
    pluginCommandName(packageName)
  );
}

/**
 * The plugins `plugin register` has to name to enable `row`: the plugins it needs that are not enabled, each after
 * the ones it needs in turn, and the plugin itself last.
 */
export function registrationOrder(
  row: PluginRow,
  rows: readonly PluginRow[],
): string[] {
  const byPackage = new Map(
    rows.map((item) => [item.plugin.packageName, item]),
  );
  const order: string[] = [];
  const visiting = new Set<string>();
  const visit = (packageName: string) => {
    if (order.includes(packageName) || visiting.has(packageName)) return;
    visiting.add(packageName);
    for (const required of byPackage.get(packageName)?.plugin.missingRequires ??
      [])
      visit(required);
    order.push(packageName);
  };
  visit(row.plugin.packageName);
  return order;
}

/** How the application runs its `nocobase` script with its package manager. */
export function nocobaseCommand(
  packageManager: FoundationPackageManager,
): string {
  switch (packageManager) {
    case 'npm':
      return 'npm run nocobase --';
    case 'yarn':
      return 'yarn nocobase';
    default:
      return 'pnpm nocobase';
  }
}

/** `pnpm nocobase plugin register …` for the packages given, in that order. */
export function registerCommand(
  packages: readonly string[],
  packageManager: FoundationPackageManager = 'pnpm',
): string {
  return `${nocobaseCommand(packageManager)} plugin register ${packages.map(pluginCommandName).join(' ')}`;
}

/** `pnpm nocobase plugin <action> <name>` for one plugin. */
export function pluginCommand(
  action: 'update' | 'unregister',
  row: PluginRow,
  packageManager: FoundationPackageManager = 'pnpm',
): string {
  return `${nocobaseCommand(packageManager)} plugin ${action} ${row.plugin.name}`;
}

/**
 * The enabled plugins that build on `row`. `required` are those that cannot start without it, directly or through
 * another plugin that cannot (`A <- B <- C` lists B and C for A), in the order they have to be disabled in: each one
 * before the plugins it requires. `optional` are the plugins that use it optionally: they keep working without it and
 * only lose the features that need it.
 */
export function dependentsOf(
  row: PluginRow,
  rows: readonly PluginRow[],
): { readonly required: PluginRow[]; readonly optional: PluginRow[] } {
  const { packageName } = row.plugin;
  const enabled = rows.filter((item) => item.enabled);
  const requiredBy = (name: string) =>
    enabled.filter(
      (item) =>
        item.plugin.requires.includes(name) &&
        !item.plugin.optionalRequires.includes(name),
    );
  const required: PluginRow[] = [];
  const visiting = new Set<string>([packageName]);
  const visit = (name: string) => {
    for (const dependent of requiredBy(name)) {
      const dependentName = dependent.plugin.packageName;
      if (visiting.has(dependentName)) continue;
      visiting.add(dependentName);
      visit(dependentName);
      required.push(dependent);
    }
  };
  visit(packageName);
  return {
    required,
    optional: enabled.filter(
      (item) =>
        item.plugin.optionalRequires.includes(packageName) &&
        !required.includes(item),
    ),
  };
}

/** The optional plugins `row` can use that the application has not enabled. */
export function missingOptional(
  row: PluginRow,
  rows: readonly PluginRow[],
): string[] {
  const enabled = new Set(
    rows.filter((item) => item.enabled).map((item) => item.plugin.packageName),
  );
  return row.plugin.optionalRequires.filter((name) => !enabled.has(name));
}

/** Whether a row matches the search text, by title or package name. */
export function matchesSearch(row: PluginRow, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return [row.title, row.plugin.packageName, row.plugin.name].some((value) =>
    value.toLowerCase().includes(needle),
  );
}
