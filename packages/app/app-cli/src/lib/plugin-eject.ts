// Ejected copies of plugin files inside an application, and the two registration modules generated from them.
//
// The copies are the only record. Each one starts with a header naming the package, version, source file, hash and the
// units it serves, so `client/overrides/index.ts` and `server/overrides/index.ts` are always regenerated whole from
// what is on disk and never patched.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  mkdir,
  readFile,
  readdir,
  realpath,
  rm,
  rmdir,
  stat,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { parse } from '@babel/parser';
import { traverseFast } from '@babel/types';

import { formatPluginsFile } from './client-plugins.ts';
import { installedPluginDirectory } from './plugin-install.ts';
import {
  EJECT_SIDES,
  analyzeEjectableSource,
  applyEntryImportRewrites,
  compareText,
  readEjectablePackage,
  reviewEjectableSource,
  type EjectSide,
  type EjectablePackage,
  type EjectableUnit,
} from './plugin-eject-manifest.ts';

/** The directory of a side's copies, relative to the application root. */
export function overridesDirectory(side: EjectSide): string {
  return `${side}/overrides`;
}

/** The generated registration module of a side, relative to the application root. */
export function overridesIndexFile(side: EjectSide): string {
  return `${side}/overrides/index.ts`;
}

/**
 * Where an application keeps the route overrides it writes by hand, for routes nothing lets it eject. No package can be
 * named `_app`, so the directory never collides with a package's copies.
 */
export const APP_ROUTE_OVERRIDES_DIRECTORY = 'server/overrides/_app';

/** Where the copy of a package's file goes: `<side>/overrides/<package>/<path below the package's side directory>`. */
export function copyFileFor(
  packageName: string,
  unit: Pick<EjectableUnit, 'side' | 'source'>,
): string {
  return `${overridesDirectory(unit.side)}/${packageName}/${unit.source.slice(unit.side.length + 1)}`;
}

/** The first line of an ejected copy. */
export interface EjectHeader {
  readonly packageName: string;
  readonly version: string;
  /** The file relative to the package root, such as `client/pages/users/users.tsx`. */
  readonly source: string;
  /** The first 12 hexadecimal characters of the SHA-256 of the package's file when it was ejected or last merged. */
  readonly hash: string;
  /**
   * The units this copy serves, sorted. Absent only in a header written without the list; such a copy serves the one
   * unit the installed manifest declares for its file.
   */
  readonly units?: readonly string[];
}

const HEADER_PATTERN =
  /^\/\/ Ejected from (?<packageName>(?:@[^\s/@]+\/)?[^\s/@]+)@(?<version>[^\s:]+): (?<source>\S+) \(sha256:(?<hash>[0-9a-f]{12})\)(?: units: (?<units>[A-Za-z_$][\w$-]*(?:, [A-Za-z_$][\w$-]*)*))?$/u;

/** `// Ejected from <package>@<version>: <source> (sha256:<hash>) units: <unit>[, <unit>...]` */
export function formatEjectHeader(header: EjectHeader): string {
  const units =
    header.units === undefined || header.units.length === 0
      ? ''
      : ` units: ${[...header.units].sort(compareText).join(', ')}`;
  return `// Ejected from ${header.packageName}@${header.version}: ${header.source} (sha256:${header.hash})${units}`;
}

/** The header a line holds, or undefined when it is not one. */
export function parseEjectHeader(line: string): EjectHeader | undefined {
  const groups = HEADER_PATTERN.exec(line.replace(/\r$/u, ''))?.groups;
  if (groups === undefined) return undefined;
  if (groups.source.startsWith('server/') && groups.units?.includes('-'))
    return undefined;
  return {
    packageName: groups.packageName,
    version: groups.version,
    source: groups.source,
    hash: groups.hash,
    ...(groups.units === undefined
      ? {}
      : { units: groups.units.split(', ').sort(compareText) }),
  };
}

/** The hash a header records for a file's content. */
export function ejectHash(content: string | Uint8Array): string {
  return createHash('sha256').update(content).digest('hex').slice(0, 12);
}

/** The copy's text with its first line replaced by `header`. */
export function withEjectHeader(text: string, header: EjectHeader): string {
  const newline = text.indexOf('\n');
  return `${formatEjectHeader(header)}${newline === -1 ? '\n' : text.slice(newline)}`;
}

/** A file found in one of the fixed directories. */
export interface EjectedCopy {
  readonly side: EjectSide;
  /** Relative to the application root, with forward slashes. */
  readonly file: string;
  readonly text: string;
  /** Undefined when the first line is not a header. */
  readonly header: EjectHeader | undefined;
}

/**
 * Every file under `client/overrides/` and `server/overrides/`, sorted by path, except the two generated modules and
 * the route overrides written by hand.
 */
export async function readEjectedCopies(
  appRoot: string,
): Promise<EjectedCopy[]> {
  const copies: EjectedCopy[] = [];
  for (const side of EJECT_SIDES) {
    const root = path.join(appRoot, overridesDirectory(side));
    if (!existsSync(root)) continue;
    for (const entry of await readdir(root, {
      recursive: true,
      withFileTypes: true,
    })) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      const absolute = path.join(entry.parentPath, entry.name);
      const file = path.relative(appRoot, absolute).split(path.sep).join('/');
      if (
        file === overridesIndexFile(side) ||
        file.startsWith(`${APP_ROUTE_OVERRIDES_DIRECTORY}/`)
      )
        continue;
      const text = await readFile(absolute, 'utf8');
      copies.push({
        side,
        file,
        text,
        header: parseEjectHeader(text.split('\n', 1)[0] ?? ''),
      });
    }
  }
  return copies.sort((left, right) => compareText(left.file, right.file));
}

/** The route overrides written by hand: every `.ts` module under `server/overrides/_app/`, sorted by path. */
export async function readAppRouteOverrides(
  appRoot: string,
): Promise<string[]> {
  const root = path.join(appRoot, APP_ROUTE_OVERRIDES_DIRECTORY);
  if (!existsSync(root)) return [];
  const files: string[] = [];
  for (const entry of await readdir(root, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !/^[^.].*(?<!\.d)\.ts$/u.test(entry.name)) continue;
    files.push(
      path
        .relative(appRoot, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join('/'),
    );
  }
  return files.sort(compareText);
}

/** An installed package's manifest, or why there is none. */
export type InstalledEjectable =
  | { readonly state: 'installed'; readonly ejectable: EjectablePackage }
  | { readonly state: 'not-installed' };

/**
 * Reads the manifest of the package installed at `node_modules/<packageName>`, following the symbolic link a workspace
 * or pnpm puts there. Reads `package.json` only.
 */
export async function readInstalledEjectable(
  appRoot: string,
  packageName: string,
): Promise<InstalledEjectable> {
  const directory = await installedPluginDirectory(appRoot, packageName);
  if (directory === undefined) return { state: 'not-installed' };
  return {
    state: 'installed',
    ejectable: await readEjectablePackage(await realpath(directory)),
  };
}

/** Caches installed manifests for one run, since every copy of a package asks for the same one. */
export class InstalledEjectables {
  readonly #appRoot: string;
  readonly #cache = new Map<string, Promise<InstalledEjectable>>();

  public constructor(appRoot: string) {
    this.#appRoot = appRoot;
  }

  public get(packageName: string): Promise<InstalledEjectable> {
    let found = this.#cache.get(packageName);
    if (found === undefined) {
      found = readInstalledEjectable(this.#appRoot, packageName);
      this.#cache.set(packageName, found);
    }
    return found;
  }
}

/** One unit a copy takes over: one entry in a generated registration module. */
export interface OverrideRegistration {
  readonly side: EjectSide;
  readonly packageName: string;
  readonly unit: string;
  /** The copy, relative to the application root. */
  readonly file: string;
}

/**
 * The units a copy serves: its header's list, or, for a header without one, the single unit the installed manifest
 * declares for its file. Undefined when that cannot be told.
 */
export async function copyUnits(
  copy: EjectedCopy,
  installed: InstalledEjectables,
): Promise<readonly string[] | undefined> {
  const { header } = copy;
  if (header === undefined) return undefined;
  if (header.units !== undefined) return header.units;
  const found = await installed.get(header.packageName);
  if (found.state !== 'installed') return undefined;
  const matching = found.ejectable.units.filter(
    (unit) => unit.side === copy.side && unit.source === header.source,
  );
  return matching.length === 1 ? [matching[0].name] : undefined;
}

/**
 * Whether a copy holds the application's own changes: its body, below the header, differs from what ejecting the
 * package file its header's hash records would produce. A body that still hashes to the header's hash is unchanged.
 * Otherwise the copy may only differ by the entry imports ejecting rewrote, so it is compared with the installed file
 * rewritten the same way, which works only while the installed file is still the recorded one. Undefined when the
 * comparison cannot be made.
 */
export async function copyHasLocalChanges(
  copy: EjectedCopy,
  installed: InstalledEjectables,
): Promise<boolean | undefined> {
  const { header } = copy;
  const newline = copy.text.indexOf('\n');
  if (header === undefined || newline === -1) return undefined;
  const body = copy.text.slice(newline + 1);
  if (ejectHash(body) === header.hash) return false;
  const found = await installed.get(header.packageName);
  if (found.state !== 'installed') return undefined;
  const original = await readOptional(
    path.join(found.ejectable.directory, header.source),
  );
  if (original === undefined || ejectHash(original) !== header.hash) {
    return undefined;
  }
  try {
    const { rewrites } = reviewEjectableSource(
      found.ejectable,
      { side: copy.side, source: header.source },
      analyzeEjectableSource(header.source, original),
    );
    return applyEntryImportRewrites(original, rewrites) !== body;
  } catch {
    return undefined;
  }
}

/** Whether a copy sits where its header says it belongs. */
export function isCopyInPlace(copy: EjectedCopy): boolean {
  const { header } = copy;
  return (
    header !== undefined &&
    header.source.startsWith(`${copy.side}/`) &&
    copyFileFor(header.packageName, {
      side: copy.side,
      source: header.source,
    }) === copy.file
  );
}

/** The registrations the copies on disk call for, ordered by package name and then unit name. */
export async function overrideRegistrations(
  copies: readonly EjectedCopy[],
  installed: InstalledEjectables,
): Promise<OverrideRegistration[]> {
  const registrations: OverrideRegistration[] = [];
  const seen = new Set<string>();
  for (const copy of copies) {
    if (!isCopyInPlace(copy)) continue;
    const units = await copyUnits(copy, installed);
    if (units === undefined) continue;
    const packageName = copy.header?.packageName ?? '';
    for (const unit of units) {
      const key = `${copy.side}\0${packageName}\0${unit}`;
      if (seen.has(key)) continue;
      seen.add(key);
      registrations.push({
        side: copy.side,
        packageName,
        unit,
        file: copy.file,
      });
    }
  }
  return registrations.sort(
    (left, right) =>
      compareText(left.packageName, right.packageName) ||
      compareText(left.unit, right.unit),
  );
}

export const GENERATED_HEADER =
  '// Generated by `nocobase plugin eject`. Do not edit: run the command to add or remove an override.';

const PRINT_WIDTH = 80;

/** A module path relative to `<side>/overrides/`, with `.js` in place of the source extension. */
function moduleSpecifier(side: EjectSide, file: string): string {
  const relative = file.slice(overridesDirectory(side).length + 1);
  return `./${relative.replace(/\.[jt]sx?$/u, '')}.js`;
}

/** `key: value,` on one line, or with the value on the next one when the line would be too long. */
function property(indent: string, key: string, value: string): string[] {
  const line = `${indent}${key}: ${value},`;
  return line.length <= PRINT_WIDTH
    ? [line]
    : [`${indent}${key}:`, `${indent}  ${value},`];
}

/** Renders `client/overrides/index.ts` as Prettier prints it with the default application configuration. */
export function renderClientOverridesIndex(
  registrations: readonly OverrideRegistration[],
): string {
  const entries = registrations.filter(({ side }) => side === 'client');
  const lines = [
    GENERATED_HEADER,
    'import {',
    '  defineClientRouteComponentOverrides,',
    '  type AppClientRouteComponentOverrideDefinition,',
    "} from '@nocobase/app-client/plugins';",
    '',
    'const routeComponentOverrides: readonly AppClientRouteComponentOverrideDefinition[] =',
  ];
  if (entries.length === 0) {
    lines.push('  defineClientRouteComponentOverrides([]);');
  } else {
    lines.push('  defineClientRouteComponentOverrides([');
    for (const entry of entries) {
      const indent = '      ';
      const specifier = moduleSpecifier('client', entry.file);
      const loader = `import('${specifier}')`;
      const loaderLine = `${indent}componentLoader: () => ${loader},`;
      lines.push(
        '    {',
        ...property(indent, 'routeId', `'${entry.packageName}:${entry.unit}'`),
        ...property(indent, 'componentEntry', `'${specifier}'`),
        ...(loaderLine.length <= PRINT_WIDTH
          ? [loaderLine]
          : [`${indent}componentLoader: () =>`, `${indent}  ${loader},`]),
        `${indent}presentation: 'inherit',`,
        '    },',
      );
    }
    lines.push('  ]);');
  }
  lines.push('', 'export default routeComponentOverrides;', '');
  return lines.join('\n');
}

const RESERVED_WORDS = new Set(
  'abstract arguments await boolean break byte case catch char class const continue debugger default delete do double else enum eval export extends false final finally float for function goto if implements import in instanceof int interface let long native new null package private protected public return short static super switch synchronized this throw throws transient true try typeof undefined var void volatile while with yield'.split(
    ' ',
  ),
);

/** The default import names of the server module: the unit name, made unique when two packages share one. */
function serverImportNames(entries: readonly OverrideRegistration[]): string[] {
  const counts = new Map<string, number>();
  for (const { unit } of entries) counts.set(unit, (counts.get(unit) ?? 0) + 1);
  return entries.map(({ packageName, unit }) => {
    let name = unit;
    if ((counts.get(unit) ?? 0) > 1) {
      const prefix = packageName
        .replace(/^@[^/]+\//u, '')
        .replace(/[^A-Za-z0-9]+(.)/gu, (_match, next: string) =>
          next.toUpperCase(),
        )
        .replace(/[^A-Za-z0-9]/gu, '');
      name = `${prefix}${unit.charAt(0).toUpperCase()}${unit.slice(1)}`;
    }
    return RESERVED_WORDS.has(name) ? `${name}Route` : name;
  });
}

/** `server/overrides/_app/auth/sign-up.ts` is imported as `appAuthSignUp`, made unique among the names in use. */
function appRouteImportNames(
  files: readonly string[],
  used: readonly string[],
): string[] {
  const taken = new Set(used);
  return files.map((file) => {
    const base = `app${file
      .slice(APP_ROUTE_OVERRIDES_DIRECTORY.length)
      .replace(/\.ts$/u, '')
      .split(/[^A-Za-z0-9]+/u)
      .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
      .join('')}`;
    let name = base;
    for (let count = 2; taken.has(name); count += 1) name = `${base}${count}`;
    taken.add(name);
    return name;
  });
}

/**
 * Renders `server/overrides/index.ts` as Prettier prints it with the default application configuration: the ejected
 * routes, then the ones written by hand.
 */
export function renderServerOverridesIndex(
  registrations: readonly OverrideRegistration[],
  appRoutes: readonly string[] = [],
): string {
  const ejected = registrations.filter(({ side }) => side === 'server');
  const ejectedNames = serverImportNames(ejected);
  const entries = [...ejected.map(({ file }) => file), ...appRoutes].map(
    (file) => ({ file }),
  );
  const names = [
    ...ejectedNames,
    ...appRouteImportNames(appRoutes, ejectedNames),
  ];
  const lines = [
    GENERATED_HEADER,
    "import type { Application } from '@nocobase/app-server/application';",
    "import type { AppApiRouteContribution } from '@nocobase/app-server/router';",
    '',
  ];
  if (entries.length > 0) {
    entries.forEach((entry, index) => {
      lines.push(
        `import ${names[index]} from '${moduleSpecifier('server', entry.file)}';`,
      );
    });
    lines.push('');
  }
  const declaration =
    'const apiRouteOverrides: readonly AppApiRouteContribution<Application>[] =';
  const inline = `${declaration} [${names.join(', ')}];`;
  if (inline.length <= PRINT_WIDTH) {
    lines.push(inline);
  } else {
    lines.push(`${declaration} [`, ...names.map((name) => `  ${name},`), '];');
  }
  lines.push('', 'export default apiRouteOverrides;', '');
  return lines.join('\n');
}

/** A side's registration module, rendered and then formatted with the application's own Prettier when it has one. */
export async function generateOverridesIndex(
  appRoot: string,
  side: EjectSide,
  registrations: readonly OverrideRegistration[],
): Promise<string> {
  const text =
    side === 'client'
      ? renderClientOverridesIndex(registrations)
      : renderServerOverridesIndex(
          registrations,
          await readAppRouteOverrides(appRoot),
        );
  return formatPluginsFile(
    appRoot,
    text,
    path.join(appRoot, overridesIndexFile(side)),
  );
}

/** What one entry of a registration module on disk names. */
export interface IndexedOverride {
  /** The client route id, or the server import's local name. */
  readonly key: string;
  /** The module the entry loads, relative to the application root, without extension. */
  readonly module: string;
}

/** The entries a registration module on disk holds, read statically. Throws when it does not parse. */
export function readOverridesIndex(
  side: EjectSide,
  sourceText: string,
): IndexedOverride[] {
  const { program } = parse(sourceText, {
    sourceType: 'module',
    createImportExpressions: true,
    plugins: ['typescript'],
  });
  const base = overridesDirectory(side);
  const toModule = (specifier: string): string =>
    path.posix
      .normalize(`${base}/${specifier}`)
      .replace(/\.[cm]?[jt]sx?$/u, '');
  const found: IndexedOverride[] = [];
  if (side === 'server') {
    for (const statement of program.body) {
      if (
        statement.type !== 'ImportDeclaration' ||
        !statement.source.value.startsWith('.')
      )
        continue;
      const local = statement.specifiers.find(
        (specifier) => specifier.type === 'ImportDefaultSpecifier',
      )?.local.name;
      found.push({
        key: local ?? '',
        module: toModule(statement.source.value),
      });
    }
    return found;
  }
  traverseFast(program, (node) => {
    if (node.type !== 'ObjectExpression') return;
    let routeId: string | undefined;
    let loader: string | undefined;
    for (const member of node.properties) {
      if (member.type !== 'ObjectProperty' || member.key.type !== 'Identifier')
        continue;
      if (
        member.key.name === 'routeId' &&
        member.value.type === 'StringLiteral'
      ) {
        routeId = member.value.value;
      }
      if (member.key.name === 'componentLoader') {
        traverseFast(member.value, (inner) => {
          if (
            inner.type === 'ImportExpression' &&
            inner.source.type === 'StringLiteral'
          ) {
            loader = inner.source.value;
          }
        });
      }
    }
    if (routeId !== undefined && loader !== undefined) {
      found.push({ key: routeId, module: toModule(loader) });
    }
  });
  return found;
}

/** One file a run writes or deletes, relative to the application root. */
export type EjectFileChange =
  | { readonly action: 'write'; readonly file: string; readonly text: string }
  | { readonly action: 'delete'; readonly file: string };

/**
 * The copies as they will be once `changes` are applied, so the registration modules of a dry run are generated from
 * the same state a real run would leave.
 */
export function copiesAfter(
  copies: readonly EjectedCopy[],
  changes: readonly EjectFileChange[],
): EjectedCopy[] {
  const byFile = new Map(copies.map((copy) => [copy.file, copy]));
  for (const change of changes) {
    if (change.action === 'delete') {
      byFile.delete(change.file);
      continue;
    }
    const side = EJECT_SIDES.find((candidate) =>
      change.file.startsWith(`${overridesDirectory(candidate)}/`),
    );
    if (
      side === undefined ||
      change.file === overridesIndexFile(side) ||
      change.file.startsWith(`${APP_ROUTE_OVERRIDES_DIRECTORY}/`)
    )
      continue;
    byFile.set(change.file, {
      side,
      file: change.file,
      text: change.text,
      header: parseEjectHeader(change.text.split('\n', 1)[0] ?? ''),
    });
  }
  return [...byFile.values()].sort((left, right) =>
    compareText(left.file, right.file),
  );
}

/**
 * The changes to the registration modules of `sides` that the copies call for. A module already holding exactly the
 * generated text is left alone.
 */
export async function indexChanges(
  appRoot: string,
  sides: Iterable<EjectSide>,
  copies: readonly EjectedCopy[],
  installed: InstalledEjectables,
): Promise<EjectFileChange[]> {
  const registrations = await overrideRegistrations(copies, installed);
  const changes: EjectFileChange[] = [];
  for (const side of new Set(sides)) {
    const file = overridesIndexFile(side);
    const text = await generateOverridesIndex(appRoot, side, registrations);
    const current = await readOptional(path.join(appRoot, file));
    if (current !== text) changes.push({ action: 'write', file, text });
  }
  return changes;
}

/** Writes and deletes the files, removing directories a deletion leaves empty up to the side's overrides directory. */
export async function applyEjectChanges(
  appRoot: string,
  changes: readonly EjectFileChange[],
): Promise<void> {
  for (const change of changes) {
    const absolute = path.join(appRoot, change.file);
    if (change.action === 'write') {
      await mkdir(path.dirname(absolute), { recursive: true });
      await writeFile(absolute, change.text);
      continue;
    }
    await rm(absolute, { force: true });
    const side = EJECT_SIDES.find((candidate) =>
      change.file.startsWith(`${overridesDirectory(candidate)}/`),
    );
    if (side === undefined) continue;
    const stop = path.join(appRoot, overridesDirectory(side));
    let directory = path.dirname(absolute);
    while (directory.startsWith(`${stop}${path.sep}`)) {
      if ((await readdir(directory)).length > 0) break;
      await rmdir(directory);
      directory = path.dirname(directory);
    }
  }
}

/** A module specifier the application resolves through `package.json#imports`, and where it looked. */
export interface AppImportResolution {
  readonly specifier: string;
  /** The file it resolves to, relative to the application root; undefined when none exists. */
  readonly file?: string;
  /** The files it would resolve to, relative to the application root, in the order they were tried. */
  readonly candidates: readonly string[];
}

/**
 * Resolves a `#` specifier the way the application's bundler and TypeScript do: an exact key of `imports` first, then
 * the `*` pattern with the longest prefix; a `.js` target also stands for its `.ts` or `.tsx` source, and a target
 * without an extension for a file with one or a directory's `index`.
 */
export async function resolveAppImport(
  appRoot: string,
  imports: Readonly<Record<string, unknown>>,
  specifier: string,
): Promise<AppImportResolution> {
  let target: string | undefined;
  if (Object.hasOwn(imports, specifier)) {
    target = firstTarget(imports[specifier]);
  } else {
    let best: { prefix: string; key: string } | undefined;
    for (const key of Object.keys(imports)) {
      const star = key.indexOf('*');
      if (star === -1 || key.indexOf('*', star + 1) !== -1) continue;
      const prefix = key.slice(0, star);
      const suffix = key.slice(star + 1);
      if (
        specifier.length >= key.length - 1 &&
        specifier.startsWith(prefix) &&
        specifier.endsWith(suffix) &&
        (best === undefined || prefix.length > best.prefix.length)
      ) {
        best = { prefix, key };
      }
    }
    if (best !== undefined) {
      const pattern = firstTarget(imports[best.key]);
      const suffix = best.key.slice(best.prefix.length + 1);
      const matched = specifier.slice(
        best.prefix.length,
        specifier.length - suffix.length,
      );
      target = pattern?.split('*').join(matched);
    }
  }
  if (target === undefined) return { specifier, candidates: [] };
  const base = path.posix.normalize(target).replace(/^\.\//u, '');
  const candidates: string[] = [];
  const extension = path.posix.extname(base);
  if (['.js', '.jsx', '.mjs'].includes(extension)) {
    const stem = base.slice(0, -extension.length);
    candidates.push(
      `${stem}${extension === '.mjs' ? '.mts' : '.ts'}`,
      `${stem}.tsx`,
      base,
    );
  } else if (extension === '') {
    for (const suffix of ['.ts', '.tsx', '.js', '.jsx']) {
      candidates.push(`${base}${suffix}`);
    }
    for (const suffix of ['.ts', '.tsx', '.js', '.jsx']) {
      candidates.push(`${base}/index${suffix}`);
    }
  } else {
    candidates.push(base);
  }
  for (const candidate of candidates) {
    if (await isFile(path.join(appRoot, candidate))) {
      return { specifier, file: candidate, candidates };
    }
  }
  return { specifier, candidates };
}

function firstTarget(target: unknown): string | undefined {
  if (typeof target === 'string') return target;
  if (Array.isArray(target)) {
    for (const item of target) {
      const found = firstTarget(item);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  if (typeof target === 'object' && target !== null) {
    for (const value of Object.values(target)) {
      const found = firstTarget(value);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

async function isFile(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

/** A file's text, or undefined when it does not exist. */
export async function readOptional(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}
