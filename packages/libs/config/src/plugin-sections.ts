/** A configuration section one plugin contributes, after normalization. */
export interface PluginConfigSection<TFactory> {
  readonly factory: TFactory;
  /** The package whose declaration of the same section this one takes over. */
  readonly replaces?: string;
}

export type PluginConfigSections<TFactory> = Readonly<
  Record<string, PluginConfigSection<TFactory>>
>;

export interface NormalizePluginConfigSectionsOptions {
  /** Starts the error messages, such as `Server` in `Server plugin "…"`. */
  readonly side: string;
  readonly packageName: string;
  /** Names the accepted factory in the error for a malformed entry, such as `an AppConfigFactory`. */
  readonly factoryDescription: string;
  /** Validates and trims the package named by `replaces`. */
  readonly normalizePackageName: (packageName: string) => string;
  /** Sections the runtime owns, which a plugin must not declare. */
  readonly reservedSections?: ReadonlySet<string>;
}

const SECTION_PATTERN = /^[a-z][A-Za-z0-9]*$/u;

/**
 * Validates the sections a plugin declares and rewrites each entry, a factory or `{ factory, replaces }`, to one
 * frozen shape. Server and client plugins share it, so it depends on nothing of either runtime.
 */
export function normalizePluginConfigSections<
  TFactory extends (...args: never[]) => unknown,
>(
  config:
    | Readonly<Record<string, TFactory | PluginConfigSection<TFactory>>>
    | undefined,
  options: NormalizePluginConfigSectionsOptions,
): PluginConfigSections<TFactory> | undefined {
  if (config === undefined) return undefined;
  const entries = Object.entries(config);
  if (entries.length === 0) {
    throw new Error(
      `${options.side} plugin "${options.packageName}" config must declare at least one section.`,
    );
  }
  const normalized: Record<string, PluginConfigSection<TFactory>> = {};
  for (const [section, entry] of entries) {
    assertSectionName(section, options);
    normalized[section] = normalizeEntry(section, entry, options);
  }
  return Object.freeze(normalized);
}

function assertSectionName(
  section: string,
  options: NormalizePluginConfigSectionsOptions,
): void {
  if (!SECTION_PATTERN.test(section)) {
    throw new Error(
      `${options.side} plugin "${options.packageName}" config section "${section}" must be a camelCase identifier.`,
    );
  }
  if (options.reservedSections?.has(section)) {
    throw new Error(
      `${options.side} plugin "${options.packageName}" cannot declare reserved bootstrap configuration section "${section}".`,
    );
  }
}

function normalizeEntry<TFactory extends (...args: never[]) => unknown>(
  section: string,
  entry: TFactory | PluginConfigSection<TFactory>,
  options: NormalizePluginConfigSectionsOptions,
): PluginConfigSection<TFactory> {
  if (typeof entry === 'function') return Object.freeze({ factory: entry });
  if (
    typeof entry !== 'object' ||
    entry === null ||
    typeof entry.factory !== 'function'
  ) {
    throw new TypeError(
      `${options.side} plugin "${options.packageName}" config section "${section}" must be ${options.factoryDescription} or { factory, replaces }.`,
    );
  }
  if (entry.replaces === undefined)
    return Object.freeze({ factory: entry.factory });
  const replaces = options.normalizePackageName(entry.replaces);
  if (replaces === options.packageName) {
    throw new Error(
      `${options.side} plugin "${options.packageName}" config section "${section}" cannot replace itself.`,
    );
  }
  return Object.freeze({ factory: entry.factory, replaces });
}

interface SectionCandidate<TFactory> extends PluginConfigSection<TFactory> {
  readonly packageName: string;
}

/**
 * Picks the factory of every section the plugins declare. A section several plugins declare needs one of them left
 * once each `replaces` is applied; a fork, a cycle or an undeclared conflict throws.
 */
export function resolvePluginConfigSections<TFactory>(
  plugins: Iterable<{
    readonly packageName: string;
    readonly config?: PluginConfigSections<TFactory>;
  }>,
  side: string,
): ReadonlyMap<string, TFactory> {
  const bySection = new Map<string, SectionCandidate<TFactory>[]>();
  for (const { packageName, config } of plugins) {
    for (const [section, entry] of Object.entries(config ?? {})) {
      const candidates = bySection.get(section) ?? [];
      candidates.push({ ...entry, packageName });
      bySection.set(section, candidates);
    }
  }
  const resolved = new Map<string, TFactory>();
  for (const [section, candidates] of bySection) {
    resolved.set(
      section,
      selectCandidate(
        candidates,
        `${side} plugin configuration section "${section}"`,
      ).factory,
    );
  }
  return resolved;
}

function selectCandidate<TFactory>(
  candidates: readonly SectionCandidate<TFactory>[],
  subject: string,
): SectionCandidate<TFactory> {
  if (candidates.length === 1) return candidates[0];
  // Only a package that declares the section here counts: replacing an absent plugin has no effect.
  const declared = new Set(candidates.map(({ packageName }) => packageName));
  const targets = new Map<string, string>();
  for (const { packageName, replaces } of candidates) {
    if (replaces !== undefined && declared.has(replaces))
      targets.set(packageName, replaces);
  }
  const replaced = assertSingleReplacer(targets, subject);
  assertAcyclic(targets, subject);
  const winners = candidates.filter(
    ({ packageName }) => !replaced.has(packageName),
  );
  if (winners.length !== 1) {
    throw new Error(
      `${subject} is declared by multiple plugins: ${winners.map(({ packageName }) => packageName).join(', ')}. Use { factory, replaces } to replace another plugin's section.`,
    );
  }
  return winners[0];
}

/** Returns the replaced packages; throws when two plugins replace the same one. */
function assertSingleReplacer(
  targets: ReadonlyMap<string, string>,
  subject: string,
): ReadonlySet<string> {
  const replacedBy = new Map<string, string>();
  for (const [packageName, target] of targets) {
    const existing = replacedBy.get(target);
    if (existing !== undefined) {
      throw new Error(
        `${subject} has multiple plugins replacing "${target}": ${existing}, ${packageName}.`,
      );
    }
    replacedBy.set(target, packageName);
  }
  return new Set(replacedBy.keys());
}

/** Each package replaces at most one other, so following the chain from every package finds any cycle. */
function assertAcyclic(
  targets: ReadonlyMap<string, string>,
  subject: string,
): void {
  const settled = new Set<string>();
  for (const start of targets.keys()) {
    const trail: string[] = [];
    let current: string | undefined = start;
    while (current !== undefined && !settled.has(current)) {
      const cycleStart = trail.indexOf(current);
      if (cycleStart !== -1) {
        throw new Error(
          `${subject} has circular replaces declarations: ${[...trail.slice(cycleStart), current].join(' -> ')}.`,
        );
      }
      trail.push(current);
      current = targets.get(current);
    }
    for (const name of trail) settled.add(name);
  }
}
