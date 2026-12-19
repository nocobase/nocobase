// `plugin eject --status` and `--check`: how the copies in an application compare with each other, with the generated
// registration modules and with the installed plugins. Both only read.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import {
  EJECT_SIDES,
  compareText,
  type EjectSide,
} from './plugin-eject-manifest.ts';
import {
  InstalledEjectables,
  copyFileFor,
  copyUnits,
  ejectHash,
  generateOverridesIndex,
  isCopyInPlace,
  overrideRegistrations,
  overridesIndexFile,
  readAppRouteOverrides,
  readEjectedCopies,
  readOptional,
  readOverridesIndex,
  type EjectedCopy,
  type IndexedOverride,
  APP_ROUTE_OVERRIDES_DIRECTORY,
} from './plugin-eject.ts';

/** How a copy compares with the installed package's file. */
export type EjectedCopyState =
  /** The installed file is the one the copy was ejected from, or last merged with. */
  | 'current'
  /** The installed file changed since: merge it into the copy, then run `--merged`. */
  | 'upstream-changed'
  | 'not-installed'
  /** The installed package no longer has the file. */
  | 'source-missing'
  /** The copy has no valid header. */
  | 'malformed';

export interface EjectedCopyStatus {
  /** The copy, relative to the application root. */
  readonly copy: string;
  readonly side: EjectSide;
  readonly state: EjectedCopyState;
  readonly packageName?: string;
  readonly units?: readonly string[];
  /** The file in the package, relative to the package root. */
  readonly source?: string;
  readonly recordedVersion?: string;
  readonly installedVersion: string | null;
  /** Whether the installed file differs from the one the header's hash records; null when it cannot be compared. */
  readonly upstreamChanged: boolean | null;
}

/** Every copy in the application and how it compares with the installed package. */
export async function ejectedCopiesStatus(
  appRoot: string,
): Promise<EjectedCopyStatus[]> {
  const installed = new InstalledEjectables(appRoot);
  const statuses: EjectedCopyStatus[] = [];
  for (const copy of await readEjectedCopies(appRoot)) {
    const { header } = copy;
    if (header === undefined) {
      statuses.push({
        copy: copy.file,
        side: copy.side,
        state: 'malformed',
        installedVersion: null,
        upstreamChanged: null,
      });
      continue;
    }
    const units = await copyUnits(copy, installed);
    const base = {
      copy: copy.file,
      side: copy.side,
      packageName: header.packageName,
      ...(units === undefined ? {} : { units }),
      source: header.source,
      recordedVersion: header.version,
    };
    const found = await installed.get(header.packageName);
    if (found.state !== 'installed') {
      statuses.push({
        ...base,
        state: 'not-installed',
        installedVersion: null,
        upstreamChanged: null,
      });
      continue;
    }
    const upstream = await readOptional(
      path.join(found.ejectable.directory, header.source),
    );
    if (upstream === undefined) {
      statuses.push({
        ...base,
        state: 'source-missing',
        installedVersion: found.ejectable.version,
        upstreamChanged: null,
      });
      continue;
    }
    const changed = ejectHash(upstream) !== header.hash;
    statuses.push({
      ...base,
      state: changed ? 'upstream-changed' : 'current',
      installedVersion: found.ejectable.version,
      upstreamChanged: changed,
    });
  }
  return statuses;
}

/** What `--check` reports. */
export type EjectCheckProblemCode =
  | 'malformed-header'
  | 'misplaced-copy'
  | 'unknown-units'
  | 'duplicate-unit'
  | 'package-not-installed'
  | 'unit-not-declared'
  | 'unit-moved'
  | 'index-missing'
  | 'index-unreadable'
  | 'unregistered-copy'
  | 'registration-without-file'
  | 'registration-mismatch'
  | 'index-stale';

export interface EjectCheckProblem {
  readonly code: EjectCheckProblemCode;
  /** The copy or registration module concerned, relative to the application root. */
  readonly file: string;
  /** One line, starting with the file. */
  readonly message: string;
}

/** The result of checking every copy and both registration modules. */
export interface EjectCheckReport {
  readonly copies: number;
  readonly problems: readonly EjectCheckProblem[];
}

/**
 * Finds every way the copies, the generated registration modules and the installed plugins disagree: a copy that is not
 * registered, a registration without a copy, a malformed header, a unit the installed plugin no longer declares.
 */
export async function checkEjectedCopies(
  appRoot: string,
): Promise<EjectCheckReport> {
  const installed = new InstalledEjectables(appRoot);
  const copies = await readEjectedCopies(appRoot);
  const problems: EjectCheckProblem[] = [];
  const add = (
    code: EjectCheckProblemCode,
    file: string,
    message: string,
  ): void => {
    problems.push({ code, file, message: `${file}: ${message}` });
  };
  const holders = new Map<string, string[]>();

  for (const copy of copies) {
    const { header } = copy;
    if (header === undefined) {
      add(
        'malformed-header',
        copy.file,
        `the first line is not an "// Ejected from <package>@<version>: <path> (sha256:<hash>) units: <unit>" header. Only ejected copies belong here; a route override written by hand goes under ${APP_ROUTE_OVERRIDES_DIRECTORY}/.`,
      );
      continue;
    }
    if (!isCopyInPlace(copy)) {
      const expected = header.source.startsWith(`${copy.side}/`)
        ? copyFileFor(header.packageName, {
            side: copy.side,
            source: header.source,
          })
        : undefined;
      add(
        'misplaced-copy',
        copy.file,
        expected === undefined
          ? `the header names ${header.source}, which is not a ${copy.side} file.`
          : `the header names ${header.packageName}'s ${header.source}, whose copy belongs at ${expected}.`,
      );
      continue;
    }
    const units = await copyUnits(copy, installed);
    if (units === undefined) {
      add(
        'unknown-units',
        copy.file,
        `the header lists no units and the installed ${header.packageName} does not tell which unit ${header.source} serves; add "units: <unit>" to the header.`,
      );
    }
    for (const unit of units ?? []) {
      const key = `${header.packageName}:${unit}`;
      holders.set(key, [...(holders.get(key) ?? []), copy.file]);
    }
    const found = await installed.get(header.packageName);
    if (found.state !== 'installed') {
      add(
        'package-not-installed',
        copy.file,
        `${header.packageName} is not installed, so nothing is overridden by this copy.`,
      );
      continue;
    }
    for (const unit of units ?? []) {
      const declared = found.ejectable.units.find(
        (candidate) => candidate.name === unit,
      );
      if (declared === undefined || declared.side !== copy.side) {
        add(
          'unit-not-declared',
          copy.file,
          `the installed ${header.packageName}@${found.ejectable.version} no longer declares the ${copy.side} unit ${unit}.`,
        );
      } else if (declared.source !== header.source) {
        add(
          'unit-moved',
          copy.file,
          `the installed ${header.packageName}@${found.ejectable.version} declares ${unit} in ${declared.source}, not ${header.source}.`,
        );
      }
    }
  }
  for (const [key, files] of [...holders].sort(([left], [right]) =>
    compareText(left, right),
  )) {
    if (files.length < 2) continue;
    for (const file of files) {
      add(
        'duplicate-unit',
        file,
        `${key} is also ejected in ${files.filter((other) => other !== file).join(', ')}.`,
      );
    }
  }

  const registrations = await overrideRegistrations(copies, installed);
  for (const side of EJECT_SIDES) {
    problems.push(
      ...(await checkIndex(
        appRoot,
        side,
        copies,
        await generateOverridesIndex(appRoot, side, registrations),
      )),
    );
  }
  return { copies: copies.length, problems };
}

async function checkIndex(
  appRoot: string,
  side: EjectSide,
  copies: readonly EjectedCopy[],
  expectedText: string,
): Promise<EjectCheckProblem[]> {
  const file = overridesIndexFile(side);
  const problems: EjectCheckProblem[] = [];
  const add = (code: EjectCheckProblemCode, message: string): void => {
    problems.push({ code, file, message: `${file}: ${message}` });
  };
  const sideCopies = copies.filter((copy) => copy.side === side);
  const appRoutes =
    side === 'server' ? await readAppRouteOverrides(appRoot) : [];
  let actualText: string | undefined;
  try {
    actualText = await readFile(path.join(appRoot, file), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (actualText === undefined) {
    if (sideCopies.length + appRoutes.length > 0) {
      add(
        'index-missing',
        `is missing, so no ${side} override is registered. Run plugin eject --sync to regenerate it.`,
      );
    }
    return problems;
  }
  let actual: IndexedOverride[];
  try {
    actual = readOverridesIndex(side, actualText);
  } catch (error) {
    add(
      'index-unreadable',
      `does not parse: ${error instanceof Error ? error.message : String(error)}`,
    );
    return problems;
  }
  const expected = readOverridesIndex(side, expectedText);
  const id = (entry: IndexedOverride): string =>
    `${entry.key}\0${entry.module}`;
  const actualIds = new Set(actual.map(id));
  const expectedIds = new Set(expected.map(id));
  const label = side === 'client' ? 'route' : 'route override';
  for (const entry of expected) {
    if (actualIds.has(id(entry))) continue;
    add(
      'unregistered-copy',
      `does not register ${label} ${entry.key} from ${entry.module}, which exists.`,
    );
  }
  for (const entry of actual) {
    if (expectedIds.has(id(entry))) continue;
    const exists = sideCopies.some(
      (copy) => copy.file.replace(/\.[jt]sx?$/u, '') === entry.module,
    );
    // A hand-written route that is registered under another name: only the generated text differs.
    if (appRoutes.some((route) => route.replace(/\.ts$/u, '') === entry.module))
      continue;
    add(
      exists ? 'registration-mismatch' : 'registration-without-file',
      exists
        ? `registers ${label} ${entry.key} from ${entry.module}, whose header does not record it.`
        : `registers ${label} ${entry.key} from ${entry.module}, which does not exist.`,
    );
  }
  if (problems.length === 0 && actualText !== expectedText) {
    add(
      'index-stale',
      'differs from what plugin eject generates; it is generated, so do not edit it. Run plugin eject --sync to regenerate it.',
    );
  }
  return problems;
}
