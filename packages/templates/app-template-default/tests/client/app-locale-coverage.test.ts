import fs from 'node:fs';
import path from 'node:path';

import { resolveLocalesContribution } from '@nocobase/i18n';
import { describe, expect, it } from 'vitest';

import enUS from '../../client/locales/en-US.ts';
import zhCN from '../../client/locales/zh-CN.ts';
import clientPlugins from '../../client/plugins.ts';

const clientDirectory = path.resolve(import.meta.dirname, '../../client');

/** Every addressable key of a locale, as the dot-separated path `t()` is called with. */
function translationKeys(
  resource: Record<string, unknown>,
  prefix = '',
): string[] {
  return Object.entries(resource).flatMap(([key, value]) => {
    if (!prefix && key === 'overrides') return [];
    const keyPath = prefix ? prefix + '.' + key : key;
    return value && typeof value === 'object'
      ? translationKeys(value as Record<string, unknown>, keyPath)
      : [keyPath.replace(/_(?:zero|one|two|few|many|other)$/u, '')];
  });
}

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(entryPath);
    return /\.tsx?$/u.test(entry.name) &&
      !entryPath.includes(`${path.sep}locales${path.sep}`)
      ? [entryPath]
      : [];
  });
}

const english = new Set(translationKeys(enUS as Record<string, unknown>));
const chinese = new Set(translationKeys(zhCN as Record<string, unknown>));
/** The literal first argument of `t()`: `t('projects.title')`, but not the prefix of `t('appearance.' + mode)`. */
const calledKey =
  /\bt\(\s*'([^'$]+)'(?!\s*\+)(?:\s*,\s*\{\s*ns:\s*'([^']+)')?/gu;
/** A key completed by concatenation, `t('appearance.' + mode)`: only its prefix is static. */
const concatenatedKey = /\bt\(\s*'([^']+)'\s*\+/gu;
/** A key a route or registry names for later translation: `navigation: { title: 'navigation.projects' }`. */
const namedKey =
  /\b(?:title|labelKey):\s*'([a-zA-Z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)+)'/gu;
/** A key the code completes at runtime, such as ``t(`projects.status.${status}`)``: only its prefix is static. */
const interpolatedKey = /\bt\(\s*\x60([^\x60]*?)\x24\{/gu;
/**
 * `useTranslation('@nocobase/app-plugin-users')`: the file translates in a plugin's namespace first, as a page ejected
 * with `nocobase plugin eject` does, and falls back to the application's for a key the plugin does not have.
 */
const pluginNamespace = /\buseTranslation\(\s*'([^']+)'/u;
/** `t('userManagement.phone', { ns: APP_NS })`: a key of the application's own, wherever the file translates. */
const applicationKey =
  /\bt\(\s*'([^'$]+)'\s*,\s*\{[^}]*\bns:\s*APP_NS\b[^}]*\}/gu;

/**
 * The keys of a plugin this application registers, or `undefined` for a namespace it does not register. A key
 * the plugin has is translated by the plugin; any other key in a file translating in its namespace is the
 * application's, added to a copy of one of its pages.
 */
async function pluginKeys(
  namespace: string,
  locale = 'en-US',
): Promise<ReadonlySet<string> | undefined> {
  const plugin = clientPlugins.plugins.find(
    (candidate) => candidate.packageName === namespace,
  );
  if (!plugin?.locales) return undefined;
  const module = await resolveLocalesContribution(plugin.locales);
  const loaders = ('default' in module ? module.default : module) as Record<
    string,
    () => Promise<Record<string, unknown>>
  >;
  const loaded = await loaders[locale]?.();
  if (!loaded) return undefined;
  const resource = (loaded.default ?? loaded) as Record<string, unknown>;
  return new Set(translationKeys(resource));
}

interface References {
  readonly file: string;
  readonly keys: readonly string[];
  readonly prefixes: readonly string[];
}

/**
 * The keys and key prefixes one source file references. Comment lines are skipped, and the rest is scanned as one
 * text, so a `t(` call that Prettier wrapped onto several lines is still read.
 */
function scan(source: string): {
  readonly keys: Set<string>;
  readonly prefixes: Set<string>;
  readonly applicationKeys: Set<string>;
} {
  const code = source
    .split('\n')
    .filter((line) => !/^\s*(?:\/\/|\*)/u.test(line))
    .join('\n');
  const keys = new Set<string>();
  const prefixes = new Set<string>();
  for (const [, key, namespace] of code.matchAll(calledKey))
    keys.add(namespace ? namespace + ':' + key : key);
  for (const match of code.matchAll(namedKey)) keys.add(match[1]);
  for (const match of code.matchAll(interpolatedKey)) prefixes.add(match[1]);
  for (const match of code.matchAll(concatenatedKey)) prefixes.add(match[1]);
  const applicationKeys = new Set<string>();
  for (const match of code.matchAll(applicationKey))
    applicationKeys.add(match[1]);
  return { keys, prefixes, applicationKeys };
}

/**
 * The keys and key prefixes of one source file the application has to translate. In a file translating in a plugin's
 * namespace, such as a page ejected from the plugin, those are the keys asked for with `{ ns: APP_NS }`, and any other
 * key the plugin lacks, which falls back to the application's namespace; the plugin's own keys are left out. A file in
 * the namespace of a package this application does not register is checked for its `APP_NS` keys alone.
 */
async function applicationReferences(source: string): Promise<{
  readonly keys: ReadonlySet<string>;
  readonly prefixes: ReadonlySet<string>;
}> {
  const { keys, prefixes, applicationKeys } = scan(source);
  const namespace = pluginNamespace.exec(source)?.[1];
  if (namespace === undefined) return { keys, prefixes };
  const owned = await pluginKeys(namespace);
  if (!owned) return { keys: applicationKeys, prefixes: new Set() };
  return {
    keys: new Set(
      [...keys].filter((key) => applicationKeys.has(key) || !owned.has(key)),
    ),
    prefixes: new Set(
      [...prefixes].filter(
        (prefix) => ![...owned].some((key) => key.startsWith(prefix)),
      ),
    ),
  };
}

async function referencedKeys(): Promise<References[]> {
  const references: References[] = [];
  for (const file of sourceFiles(clientDirectory)) {
    const found = await applicationReferences(fs.readFileSync(file, 'utf8'));
    references.push({
      file: path.relative(clientDirectory, file),
      keys: [...found.keys].sort(),
      prefixes: [...found.prefixes].sort(),
    });
  }
  return references;
}

const references = await referencedKeys();

// A literal namespace on a call selects that plugin's catalog, even outside React.
const namespaces = new Set(
  references.flatMap(({ keys }) =>
    keys.filter((key) => key.includes(':')).map((key) => key.split(':')[0]),
  ),
);
for (const namespace of namespaces) {
  for (const [locale, written] of [
    ['en-US', english],
    ['zh-CN', chinese],
  ] as const) {
    for (const key of (await pluginKeys(namespace, locale)) ?? [])
      written.add(namespace + ':' + key);
  }
}

describe('application translations', () => {
  const missing = (written: ReadonlySet<string>): string[] =>
    references.flatMap(({ file, keys }) =>
      keys
        .filter((key) => !written.has(key))
        .map((key) => key + ' (' + file + ')'),
    );
  const missingFamilies = (written: ReadonlySet<string>): string[] =>
    references.flatMap(({ file, prefixes }) =>
      prefixes
        .filter((prefix) => ![...written].some((key) => key.startsWith(prefix)))
        .map((prefix) => prefix + '… (' + file + ')'),
    );

  it('reads the keys the application uses', () => {
    // Guards the scan itself: a regex that quietly stops matching would turn this suite into a no-op.
    expect(
      references.reduce((total, { keys }) => total + keys.length, 0),
    ).toBeGreaterThan(10);
  });

  it('reads a t() call that Prettier wrapped onto several lines', () => {
    expect([
      ...scan("t(\n  'projects.delete.title',\n  { name },\n)").keys,
    ]).toEqual(['projects.delete.title']);
  });

  it('checks a literal plugin namespace separately from an application key with the same name', () => {
    expect([
      ...scan("t('title'); runtime.t('title', { ns: 'orders' });").keys,
    ]).toEqual(['title', 'orders:title']);
  });

  it("reads only the application's own keys in a page translating in a plugin's namespace", async () => {
    // An ejected copy of a plugin page keeps the plugin's keys and adds the application's, such as a column header.
    // `management.name` is also a key of the plugin's, but `{ ns: APP_NS }` asks for the application's.
    const copy = [
      "const { t } = useTranslation('@nocobase/app-plugin-users');",
      "t('management.users');",
      "t('userManagement.phone', { ns: APP_NS });",
      "t('management.name', { ns: APP_NS });",
      't(`management.${field}`);',
    ].join('\n');
    await expect(applicationReferences(copy)).resolves.toEqual({
      keys: new Set(['userManagement.phone', 'management.name']),
      prefixes: new Set(),
    });
  });

  it('translates every key the application uses into English', () => {
    expect(missing(english)).toEqual([]);
  });

  it('translates every key the application uses into Chinese', () => {
    expect(missing(chinese)).toEqual([]);
  });

  it('translates the key families the application completes at runtime', () => {
    expect(missingFamilies(english)).toEqual([]);
    expect(missingFamilies(chinese)).toEqual([]);
  });
});
