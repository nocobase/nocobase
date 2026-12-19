// What a plugin declares as ejectable, and the static rules an ejectable file follows.
//
// Everything here reads files only. A plugin's code is never imported: the manifest is `package.json` under
// `nocobase.ejectable`, and a source file is parsed, not run, so `plugin eject` works on a package whose dependencies
// are not even installed.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { parse } from '@babel/parser';
import { traverseFast, type Node } from '@babel/types';

/** Which half of a plugin a unit belongs to, which is also the directory its file lives in. */
export type EjectSide = 'client' | 'server';

export const EJECT_SIDES: readonly EjectSide[] = Object.freeze([
  'client',
  'server',
]);

/** One page or one API endpoint a plugin lets an application take over. */
export interface EjectableUnit {
  /** The client route name or the endpoint's OpenAPI `operationId`. */
  readonly name: string;
  readonly side: EjectSide;
  /** The file, relative to the package root, such as `client/pages/users/users.tsx`. */
  readonly source: string;
}

/** Why a plugin's ejectable files would not work as copies inside an application. */
export type EjectableManifestProblemCode =
  | 'manifest-missing'
  | 'manifest-invalid'
  | 'file-missing'
  | 'file-unreadable'
  | 'relative-import'
  | 'server-package-import'
  | 'server-use';

export interface EjectableManifestProblem {
  readonly code: EjectableManifestProblemCode;
  /** One line that names the unit or file and what is wrong with it. */
  readonly message: string;
  /** The unit concerned, when the problem belongs to one. */
  readonly unit?: string;
  /** The file concerned, relative to the package root. */
  readonly file?: string;
}

/** A package's manifest as far as ejecting is concerned. */
export interface EjectablePackage {
  readonly packageName: string;
  readonly version: string;
  /** The package directory with symbolic links resolved. */
  readonly directory: string;
  /** Every declared unit, ordered by side and then name. */
  readonly units: readonly EjectableUnit[];
  /** Problems with the declaration itself; a unit whose entry is malformed is left out of `units`. */
  readonly problems: readonly EjectableManifestProblem[];
  /** The package's public entry files, without extension, mapped to the specifier that imports them. */
  readonly entries: ReadonlyMap<string, string>;
}

interface PackageManifest {
  readonly name?: unknown;
  readonly version?: unknown;
  readonly exports?: unknown;
  readonly publishConfig?: { readonly exports?: unknown };
  readonly nocobase?: { readonly ejectable?: unknown };
}

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const SAFE_PATH = /^[A-Za-z0-9._@+-]+(?:\/[A-Za-z0-9._@+-]+)*$/u;
const UNIT_NAME = /^[A-Za-z_$][A-Za-z0-9_$]*$/u;
const CLIENT_UNIT_NAME = /^[A-Za-z_$][A-Za-z0-9_$-]*$/u;

/** Whether `name` can name a unit: a JavaScript identifier, because the server index imports a copy under that name. */
export function isUnitName(name: string): boolean {
  return UNIT_NAME.test(name);
}

/**
 * Reads the ejectable units a package declares. A package without a `nocobase.ejectable` key has no units and one
 * `manifest-missing` problem; this function throws only when `package.json` itself cannot be read.
 */
export async function readEjectablePackage(
  directory: string,
): Promise<EjectablePackage> {
  const manifest = JSON.parse(
    await readFile(path.join(directory, 'package.json'), 'utf8'),
  ) as PackageManifest;
  const packageName = typeof manifest.name === 'string' ? manifest.name : '';
  const version = typeof manifest.version === 'string' ? manifest.version : '';
  const { units, problems } = parseEjectableDeclaration(
    packageName,
    manifest.nocobase?.ejectable,
  );
  return {
    packageName,
    version,
    directory,
    units,
    problems,
    entries: packageEntryFiles(packageName, manifest),
  };
}

function parseEjectableDeclaration(
  packageName: string,
  declaration: unknown,
): {
  units: EjectableUnit[];
  problems: EjectableManifestProblem[];
} {
  const label = packageName || 'The package';
  if (declaration === undefined) {
    return {
      units: [],
      problems: [
        {
          code: 'manifest-missing',
          message: `${label} declares no ejectable units: package.json has no nocobase.ejectable.`,
        },
      ],
    };
  }
  const units: EjectableUnit[] = [];
  const problems: EjectableManifestProblem[] = [];
  const invalid = (message: string, unit?: string): void => {
    problems.push({
      code: 'manifest-invalid',
      message,
      ...(unit === undefined ? {} : { unit }),
    });
  };
  if (!isRecord(declaration)) {
    invalid(
      `${label}: nocobase.ejectable must be an object with "client" and "server" maps.`,
    );
    return { units, problems };
  }
  for (const key of Object.keys(declaration)) {
    if (!EJECT_SIDES.includes(key as EjectSide)) {
      invalid(
        `${label}: nocobase.ejectable.${key} is not a side; use "client" or "server".`,
      );
    }
  }
  const seen = new Map<string, EjectSide>();
  for (const side of EJECT_SIDES) {
    const map = declaration[side];
    if (map === undefined) continue;
    if (!isRecord(map)) {
      invalid(
        `${label}: nocobase.ejectable.${side} must map unit names to file paths.`,
      );
      continue;
    }
    for (const [name, source] of Object.entries(map)) {
      if (
        !(side === 'client' ? CLIENT_UNIT_NAME.test(name) : isUnitName(name))
      ) {
        invalid(
          `${label}: unit name "${name}" must be a JavaScript identifier, such as a route name or an operationId.${side === 'client' ? ' Client route names may also contain hyphens.' : ''}`,
          name,
        );
        continue;
      }
      const other = seen.get(name);
      if (other !== undefined) {
        invalid(
          `${label}: unit ${name} is declared under both ${other} and ${side}; unit names are unique within a package.`,
          name,
        );
        continue;
      }
      if (
        typeof source !== 'string' ||
        !SAFE_PATH.test(source) ||
        source.split('/').some((segment) => /^\.+$/u.test(segment))
      ) {
        invalid(
          `${label}: unit ${name} must name a file relative to the package root, such as ${side}/pages/example.tsx.`,
          name,
        );
        continue;
      }
      if (!source.startsWith(`${side}/`)) {
        invalid(
          `${label}: ${side} unit ${name} must name a file under ${side}/, not ${source}.`,
          name,
        );
        continue;
      }
      if (
        !SOURCE_EXTENSIONS.includes(
          path.posix.extname(source) as (typeof SOURCE_EXTENSIONS)[number],
        ) ||
        source.endsWith('.d.ts')
      ) {
        invalid(
          `${label}: unit ${name} must name a ${SOURCE_EXTENSIONS.join(', ')} source file, not ${source}.`,
          name,
        );
        continue;
      }
      seen.set(name, side);
      units.push({ name, side, source });
    }
  }
  units.sort(
    (left, right) =>
      EJECT_SIDES.indexOf(left.side) - EJECT_SIDES.indexOf(right.side) ||
      compareText(left.name, right.name),
  );
  return { units, problems };
}

/**
 * The files a package's `exports` (and, for a workspace checkout, `publishConfig.exports`) point at, without their
 * extension, each mapped to the specifier that imports it. A published target under `dist/` also stands for its source
 * file, so `dist/server/index.js` maps `server/index` to `<package>/server`.
 */
function packageEntryFiles(
  packageName: string,
  manifest: PackageManifest,
): Map<string, string> {
  const entries = new Map<string, string>();
  for (const exportsField of [
    manifest.exports,
    manifest.publishConfig?.exports,
  ]) {
    if (exportsField === undefined) continue;
    const subpaths: [string, unknown][] =
      typeof exportsField === 'string' ||
      (isRecord(exportsField) &&
        !Object.keys(exportsField).some((key) => key.startsWith('.')))
        ? [['.', exportsField]]
        : isRecord(exportsField)
          ? Object.entries(exportsField)
          : [];
    for (const [subpath, target] of subpaths) {
      if (subpath.includes('*') || subpath.endsWith('/')) continue;
      const specifier =
        subpath === '.' ? packageName : `${packageName}/${subpath.slice(2)}`;
      for (const file of targetStrings(target)) {
        const normalized = path.posix.normalize(file);
        if (normalized.startsWith('..')) continue;
        for (const candidate of [
          normalized,
          normalized.startsWith('dist/') ? normalized.slice(5) : undefined,
        ]) {
          if (candidate === undefined) continue;
          const key = withoutExtension(candidate);
          if (!entries.has(key)) entries.set(key, specifier);
        }
      }
    }
  }
  return entries;
}

function targetStrings(target: unknown): string[] {
  if (typeof target === 'string') return [target];
  if (Array.isArray(target)) return target.flatMap(targetStrings);
  if (isRecord(target)) return Object.values(target).flatMap(targetStrings);
  return [];
}

/** A path without its source or declaration extension, so `index.ts`, `index.js` and `index.d.ts` compare equal. */
export function withoutExtension(file: string): string {
  return file.replace(/(?:\.d)?\.[cm]?[jt]sx?$/u, '');
}

/** One module specifier in a source file, with the offsets of its string literal. */
export interface SourceImport {
  readonly specifier: string;
  /** Offsets of the literal's text, quotes excluded. */
  readonly start: number;
  readonly end: number;
  readonly line: number;
}

/** What an ejectable file imports and calls, as far as the authoring rules care. */
export interface EjectableSourceAnalysis {
  readonly imports: readonly SourceImport[];
  /** Lines with a `.use(...)` call. */
  readonly useCalls: readonly number[];
}

/** Parses a source file and collects every module specifier and every `.use()` call. Throws on a syntax error. */
export function analyzeEjectableSource(
  file: string,
  sourceText: string,
): EjectableSourceAnalysis {
  const typescript = /\.[cm]?tsx?$/u.test(file);
  const jsx = !typescript || file.endsWith('.tsx');
  const { program } = parse(sourceText, {
    sourceFilename: file,
    sourceType: 'module',
    createImportExpressions: true,
    plugins: [
      ...(typescript ? ['typescript' as const] : []),
      ...(jsx ? ['jsx' as const] : []),
    ],
  });
  const imports: SourceImport[] = [];
  const useCalls: number[] = [];
  const add = (literal: Node | null | undefined): void => {
    if (literal?.type !== 'StringLiteral') return;
    const { start, end } = literal;
    if (start == null || end == null) return;
    imports.push({
      specifier: literal.value,
      start: start + 1,
      end: end - 1,
      line: literal.loc?.start.line ?? 0,
    });
  };
  traverseFast(program, (node) => {
    switch (node.type) {
      case 'ImportDeclaration':
        add(node.source);
        break;
      case 'ExportNamedDeclaration':
      case 'ExportAllDeclaration':
        add(node.source);
        break;
      case 'ImportExpression':
        add(node.source);
        break;
      case 'TSImportType':
        add(node.argument);
        break;
      case 'TSExternalModuleReference':
        add(node.expression);
        break;
      case 'CallExpression': {
        const { callee } = node;
        if (callee.type === 'Import') add(node.arguments[0]);
        if (
          callee.type === 'MemberExpression' &&
          !callee.computed &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'use'
        ) {
          useCalls.push(node.loc?.start.line ?? 0);
        }
        break;
      }
    }
  });
  imports.sort((left, right) => left.start - right.start);
  return { imports, useCalls };
}

/** A relative import an ejectable file may keep, because the copy can import the same module by package name. */
export interface EntryImportRewrite {
  readonly import: SourceImport;
  readonly specifier: string;
}

/** How an ejectable file's imports fare against the authoring rules. */
export interface EjectableImportReview {
  /** Relative imports of a public entry file, and the package specifier each becomes in the copy. */
  readonly rewrites: readonly EntryImportRewrite[];
  readonly problems: readonly EjectableManifestProblem[];
}

/** Reviews one ejectable file's imports and calls against the authoring rules. */
export function reviewEjectableSource(
  ejectable: Pick<EjectablePackage, 'packageName' | 'entries'>,
  unit: Pick<EjectableUnit, 'side' | 'source'>,
  analysis: EjectableSourceAnalysis,
): EjectableImportReview {
  const rewrites: EntryImportRewrite[] = [];
  const problems: EjectableManifestProblem[] = [];
  const file = unit.source;
  for (const sourceImport of analysis.imports) {
    const { specifier, line } = sourceImport;
    if (specifier.startsWith('.') || specifier.startsWith('/')) {
      const target = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), specifier),
      );
      const entry = ejectable.entries.get(withoutExtension(target));
      if (entry !== undefined && !specifier.startsWith('/')) {
        rewrites.push({ import: sourceImport, specifier: entry });
        continue;
      }
      problems.push({
        code: 'relative-import',
        file,
        message: `${file}:${line} imports "${specifier}"; an ejectable file imports only package names${unit.side === 'client' ? ' and # aliases' : ''}. Import it from ${ejectable.packageName}'s public entries instead.`,
      });
      continue;
    }
    if (unit.side === 'server' && specifier.startsWith('#')) {
      problems.push({
        code: 'server-package-import',
        file,
        message: `${file}:${line} imports "${specifier}"; a server ejectable file imports only package names, because the application has no server # aliases.`,
      });
    }
  }
  if (unit.side === 'server') {
    for (const line of analysis.useCalls) {
      problems.push({
        code: 'server-use',
        file,
        message: `${file}:${line} calls use(); an ejectable route registers one endpoint with all middleware inline on it.`,
      });
    }
  }
  return { rewrites, problems };
}

/** The source text with each rewritable relative import replaced by its package specifier. */
export function applyEntryImportRewrites(
  sourceText: string,
  rewrites: readonly EntryImportRewrite[],
): string {
  let text = sourceText;
  for (const rewrite of [...rewrites].sort(
    (left, right) => right.import.start - left.import.start,
  )) {
    text =
      text.slice(0, rewrite.import.start) +
      rewrite.specifier +
      text.slice(rewrite.import.end);
  }
  return text;
}

/**
 * Checks a plugin's `nocobase.ejectable` manifest without running any of its code: every listed file exists, a listed
 * file imports no relative path other than one of the package's own public entry files, a listed server file imports
 * no `#` alias and calls no `use()`. Returns the problems, an empty list when there are none, so a plugin's own test
 * can assert `expect(await validateEjectableManifest(packageRoot)).toEqual([])`.
 */
export async function validateEjectableManifest(
  packageDirectory: string,
): Promise<readonly EjectableManifestProblem[]> {
  let ejectable: EjectablePackage;
  try {
    ejectable = await readEjectablePackage(packageDirectory);
  } catch (error) {
    return [
      {
        code: 'manifest-invalid',
        message: `Cannot read ${path.join(packageDirectory, 'package.json')}: ${error instanceof Error ? error.message : String(error)}`,
      },
    ];
  }
  const problems: EjectableManifestProblem[] = [...ejectable.problems];
  const reviewed = new Set<string>();
  for (const unit of ejectable.units) {
    const absolute = path.join(packageDirectory, unit.source);
    if (!existsSync(absolute)) {
      problems.push({
        code: 'file-missing',
        unit: unit.name,
        file: unit.source,
        message: `${unit.side} unit ${unit.name} names ${unit.source}, which does not exist.`,
      });
      continue;
    }
    if (reviewed.has(unit.source)) continue;
    reviewed.add(unit.source);
    let analysis: EjectableSourceAnalysis;
    try {
      analysis = analyzeEjectableSource(
        unit.source,
        await readFile(absolute, 'utf8'),
      );
    } catch (error) {
      problems.push({
        code: 'file-unreadable',
        unit: unit.name,
        file: unit.source,
        message: `${unit.source} cannot be parsed: ${error instanceof Error ? error.message : String(error)}`,
      });
      continue;
    }
    problems.push(
      ...reviewEjectableSource(ejectable, unit, analysis).problems.map(
        (problem) => ({ ...problem, unit: unit.name }),
      ),
    );
  }
  return problems;
}

export function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
