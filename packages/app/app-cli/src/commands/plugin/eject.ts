import { Args, Flags } from '@oclif/core';
import type { Command, Interfaces } from '@oclif/core';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { CommandError } from '../../command/errors.ts';
import { AppCommand } from '../../context.ts';
import {
  ejectedCopiesStatus,
  checkEjectedCopies,
  type EjectCheckProblem,
  type EjectedCopyStatus,
} from '../../lib/plugin-eject-check.ts';
import {
  analyzeEjectableSource,
  applyEntryImportRewrites,
  compareText,
  reviewEjectableSource,
  type EjectSide,
  type EjectablePackage,
  type EjectableUnit,
} from '../../lib/plugin-eject-manifest.ts';
import {
  InstalledEjectables,
  applyEjectChanges,
  copiesAfter,
  copyFileFor,
  copyHasLocalChanges,
  copyUnits,
  ejectHash,
  formatEjectHeader,
  indexChanges,
  readEjectedCopies,
  readOptional,
  resolveAppImport,
  withEjectHeader,
  type EjectFileChange,
  type EjectedCopy,
} from '../../lib/plugin-eject.ts';
import { classifyPluginError } from '../../lib/plugin-json.ts';
import { pluginPackageName } from '../../lib/plugin-registration.ts';
import { resolveAppRoot } from '../../lib/workspace-app.ts';

/** One unit as `--list` shows it. */
export interface PluginEjectListedUnit {
  readonly name: string;
  readonly side: EjectSide;
  /** The file in the package, relative to the package root. */
  readonly source: string;
  /** Its copy, relative to the application root: where it is when `ejected`, otherwise where ejecting puts it. */
  readonly copy: string;
  readonly ejected: boolean;
}

export interface PluginEjectListResult {
  readonly mode: 'list';
  readonly appRoot: string;
  readonly packageName: string;
  readonly version: string;
  readonly units: readonly PluginEjectListedUnit[];
}

/**
 * What happened to one unit. `copied`: its file was copied. `registered`: its file was already copied for another unit,
 * so only its registration was added. `already-ejected`: nothing to do. `removed`: its copy was deleted.
 * `unregistered`: its registration was removed and the copy stays for the other units it serves. `not-ejected`: there
 * was nothing to remove. `merged`: the header now records the installed version. `unchanged`: it already did.
 */
export type PluginEjectUnitAction =
  | 'copied'
  | 'registered'
  | 'already-ejected'
  | 'removed'
  | 'unregistered'
  | 'not-ejected'
  | 'merged'
  | 'unchanged';

export interface PluginEjectUnitOutcome {
  readonly name: string;
  readonly side: EjectSide;
  readonly copy: string;
  readonly action: PluginEjectUnitAction;
  /**
   * For a `removed` unit: whether the deleted copy differed from the package file its header records, that is, held
   * the application's own changes. Absent when that cannot be told, such as when the installed package changed.
   */
  readonly localChanges?: boolean;
}

/** A relative import of a public entry file, rewritten to the package specifier in the copy. */
export interface PluginEjectRewrittenImport {
  readonly copy: string;
  readonly from: string;
  readonly to: string;
}

/** A `#` import of a client copy that the application cannot resolve yet. */
export interface PluginEjectMissingImport {
  readonly copy: string;
  readonly specifier: string;
  /** The application files it would resolve to; empty when no `package.json#imports` entry matches it. */
  readonly candidates: readonly string[];
}

export interface PluginEjectFileChangeJson {
  readonly action: 'write' | 'delete';
  readonly file: string;
}

/** What ejecting, removing or merging did, or with `dryRun: true` would do. */
export interface PluginEjectChangeResult {
  readonly mode: 'eject' | 'remove' | 'merged';
  readonly dryRun: boolean;
  readonly appRoot: string;
  readonly packageName: string;
  /** The installed version; absent when `--remove` ran for a package that is no longer installed. */
  readonly version?: string;
  readonly units: readonly PluginEjectUnitOutcome[];
  readonly changes: readonly PluginEjectFileChangeJson[];
  readonly rewrittenImports?: readonly PluginEjectRewrittenImport[];
  readonly missingImports?: readonly PluginEjectMissingImport[];
}

export interface PluginEjectStatusResult {
  readonly mode: 'status';
  readonly appRoot: string;
  readonly copies: readonly EjectedCopyStatus[];
}

export interface PluginEjectCheckResult {
  readonly mode: 'check';
  readonly appRoot: string;
  readonly copies: number;
  readonly problems: readonly EjectCheckProblem[];
}

/** What `--sync` wrote, or with `dryRun: true` would write; no change means both modules already matched. */
export interface PluginEjectSyncResult {
  readonly mode: 'sync';
  readonly dryRun: boolean;
  readonly appRoot: string;
  /** The files found in the override directories. */
  readonly copies: number;
  readonly changes: readonly PluginEjectFileChangeJson[];
}

export type PluginEjectResult =
  | PluginEjectListResult
  | PluginEjectChangeResult
  | PluginEjectStatusResult
  | PluginEjectCheckResult
  | PluginEjectSyncResult;

type Mode =
  'list' | 'eject' | 'remove' | 'merged' | 'status' | 'check' | 'sync';

const MODE_FLAGS = [
  'list',
  'remove',
  'merged',
  'status',
  'check',
  'sync',
] as const;

export default class PluginEject extends AppCommand {
  static override summary =
    "Copy a plugin's page or API route into this application to override it.";
  static override description =
    "Copies the source file of each named unit (a client route name or an endpoint's operationId, as the plugin's package.json declares under nocobase.ejectable) into client/overrides/<package>/ or server/overrides/<package>/ with a header recording its origin, and regenerates client/overrides/index.ts and server/overrides/index.ts from the copies on disk. Everything not ejected stays the plugin's. A route nothing lets the application eject is overridden by hand in a module under server/overrides/_app/, which --sync registers. Reads package.json and source files only; plugin code is never run.";

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> users --list',
    '<%= config.bin %> <%= command.id %> users settingsUsers usersListUsers',
    '<%= config.bin %> <%= command.id %> users settingsUsers --remove',
    '<%= config.bin %> <%= command.id %> --status',
    '<%= config.bin %> <%= command.id %> users settingsUsers --merged',
    '<%= config.bin %> <%= command.id %> --check',
    '<%= config.bin %> <%= command.id %> --sync',
  ];

  static override args: {
    name: Interfaces.Arg<string | undefined>;
  } = {
    name: Args.string({
      description:
        'Plugin: a short name such as users, or a full scoped app-plugin-* or app-portal-* package name, followed by the units to eject, remove or mark merged. Not used with --status, --check or --sync.',
    }),
  };

  // Unit names follow the package name.
  static override strict = false;

  static override flags: {
    list: Interfaces.BooleanFlag<boolean>;
    remove: Interfaces.BooleanFlag<boolean>;
    merged: Interfaces.BooleanFlag<boolean>;
    status: Interfaces.BooleanFlag<boolean>;
    check: Interfaces.BooleanFlag<boolean>;
    sync: Interfaces.BooleanFlag<boolean>;
    'dry-run': Interfaces.BooleanFlag<boolean>;
    dir: Interfaces.OptionFlag<string | undefined>;
    app: Interfaces.OptionFlag<string | undefined>;
    'workspace-root': Interfaces.OptionFlag<string | undefined>;
  } = {
    list: Flags.boolean({
      default: false,
      description:
        "List the plugin's ejectable units and which of them are ejected.",
      exclusive: ['remove', 'merged', 'status', 'check', 'sync', 'dry-run'],
    }),
    remove: Flags.boolean({
      default: false,
      description:
        'Remove the units: delete their copies and registrations, so the plugin serves them again. A copy that serves another ejected unit stays.',
      exclusive: ['list', 'merged', 'status', 'check', 'sync'],
    }),
    merged: Flags.boolean({
      default: false,
      description:
        "After merging the installed plugin's changes into the copies by hand, record the installed version and hash in their headers.",
      exclusive: ['list', 'remove', 'status', 'check', 'sync'],
    }),
    status: Flags.boolean({
      default: false,
      description:
        'For every copy, compare the version and hash its header records with the installed plugin.',
      exclusive: ['list', 'remove', 'merged', 'check', 'sync', 'dry-run'],
    }),
    check: Flags.boolean({
      default: false,
      description:
        'Fail when the copies, client/overrides/index.ts, server/overrides/index.ts and the installed plugins disagree, one line per problem.',
      exclusive: ['list', 'remove', 'merged', 'status', 'sync', 'dry-run'],
    }),
    sync: Flags.boolean({
      default: false,
      description:
        'Regenerate client/overrides/index.ts and server/overrides/index.ts from the copies on disk and the route overrides written by hand under server/overrides/_app/, creating the modules when there is nothing to register yet.',
      exclusive: ['list', 'remove', 'merged', 'status', 'check'],
    }),
    'dry-run': Flags.boolean({
      default: false,
      description: 'Print what would change without writing anything.',
    }),
    dir: Flags.string({
      description: 'App directory. Defaults to the current directory.',
    }),
    app: Flags.string({
      description:
        'Workspace app directory or package name. Requires --workspace-root.',
    }),
    'workspace-root': Flags.string({
      description:
        'Monorepo root. Selects app-template-default unless --app is provided.',
    }),
  };

  public async run(): Promise<PluginEjectResult> {
    const { argv, flags } = await this.parse(PluginEject);
    const [name, ...rest] = argv as string[];
    const units = [...new Set(rest)];
    const mode: Mode = MODE_FLAGS.find((flag) => flags[flag]) ?? 'eject';
    validateInvocation(mode, name, units);
    try {
      const appRoot = await resolveAppRoot({
        app: flags.app,
        dir: flags.dir,
        workspaceRoot: flags['workspace-root'],
      });
      switch (mode) {
        case 'status':
          return await this.status(appRoot);
        case 'check':
          return await this.check(appRoot);
        case 'sync':
          return await this.sync(appRoot, flags['dry-run']);
        case 'list':
          return await this.list(appRoot, pluginPackageName(name ?? ''));
        default:
          return await this.change(
            mode,
            appRoot,
            pluginPackageName(name ?? ''),
            units,
            flags['dry-run'],
          );
      }
    } catch (error) {
      throw classifyPluginError(error);
    }
  }

  private async list(
    appRoot: string,
    packageName: string,
  ): Promise<PluginEjectListResult> {
    const ejectable = await requireEjectable(appRoot, packageName);
    const ejected = await ejectedUnits(appRoot, packageName);
    const units = ejectable.units.map((unit) => ({
      name: unit.name,
      side: unit.side,
      source: unit.source,
      copy: ejected.get(unit.name)?.file ?? copyFileFor(packageName, unit),
      ejected: ejected.has(unit.name),
    }));
    this.log(
      `${packageName}@${ejectable.version}: ${units.length} ejectable ${units.length === 1 ? 'unit' : 'units'}`,
    );
    for (const unit of units) {
      this.log(
        `  ${unit.name} (${unit.side}) ${unit.source}${unit.ejected ? `, ejected to ${unit.copy}` : ''}`,
      );
    }
    for (const problem of ejectable.problems) this.warn(problem.message);
    return {
      mode: 'list',
      appRoot,
      packageName,
      version: ejectable.version,
      units,
    };
  }

  private async change(
    mode: 'eject' | 'remove' | 'merged',
    appRoot: string,
    packageName: string,
    names: readonly string[],
    dryRun: boolean,
  ): Promise<PluginEjectChangeResult> {
    const copies = await readEjectedCopies(appRoot);
    const installed = new InstalledEjectables(appRoot);
    const planned =
      mode === 'eject'
        ? await planEject(appRoot, packageName, names, copies, installed)
        : mode === 'remove'
          ? await planRemove(appRoot, packageName, names, copies, installed)
          : await planMerged(appRoot, packageName, names, copies, installed);
    const changes = [
      ...planned.changes,
      ...(mode === 'merged'
        ? []
        : await indexChanges(
            appRoot,
            planned.sides,
            copiesAfter(copies, planned.changes),
            installed,
          )),
    ];
    if (dryRun || changes.length === 0) this.setStatus('success-noop');
    if (!dryRun) await applyEjectChanges(appRoot, changes);

    for (const outcome of planned.units) {
      this.log(describeOutcome(outcome, dryRun));
      if (outcome.localChanges === true) {
        this.log(
          `  ${outcome.copy} ${dryRun ? 'has' : 'had'} local changes; the application's version control keeps them.`,
        );
      }
    }
    for (const change of changes) {
      this.log(`  ${dryRun ? 'would ' : ''}${change.action} ${change.file}`);
    }
    for (const rewrite of planned.rewrittenImports ?? []) {
      this.log(
        `  ${rewrite.copy}: rewrote "${rewrite.from}" to "${rewrite.to}"`,
      );
    }
    for (const missing of planned.missingImports ?? []) {
      this.warn(describeMissingImport(missing));
    }
    return {
      mode,
      dryRun,
      appRoot,
      packageName,
      ...(planned.version === undefined ? {} : { version: planned.version }),
      units: planned.units,
      changes: changes.map(({ action, file }) => ({ action, file })),
      ...(mode === 'eject'
        ? {
            rewrittenImports: planned.rewrittenImports ?? [],
            missingImports: planned.missingImports ?? [],
          }
        : {}),
    };
  }

  private async status(appRoot: string): Promise<PluginEjectStatusResult> {
    const copies = await ejectedCopiesStatus(appRoot);
    if (copies.length === 0) {
      this.log('No plugin file is ejected in this application.');
    }
    for (const copy of copies) {
      if (copy.state === 'malformed') {
        this.log(`${copy.copy}: no valid "Ejected from" header`);
        continue;
      }
      const installed =
        copy.installedVersion === null
          ? 'not installed'
          : `installed ${copy.installedVersion}`;
      const state =
        copy.state === 'upstream-changed'
          ? 'upstream changed since the eject: merge it, then run with --merged'
          : copy.state === 'source-missing'
            ? 'the installed package no longer has this file'
            : copy.state === 'not-installed'
              ? 'the package is not installed'
              : 'upstream unchanged';
      this.log(
        `${copy.copy}: ${copy.packageName} ${(copy.units ?? []).join(', ')}, ejected from ${copy.recordedVersion}, ${installed}, ${state}`,
      );
    }
    return { mode: 'status', appRoot, copies };
  }

  private async check(appRoot: string): Promise<PluginEjectCheckResult> {
    const report = await checkEjectedCopies(appRoot);
    if (report.problems.length > 0) {
      throw new CommandError(
        [
          `${report.problems.length} ${report.problems.length === 1 ? 'problem' : 'problems'} with the ejected plugin files:`,
          ...report.problems.map((problem) => problem.message),
        ].join('\n'),
        {
          code: 'EJECT_CHECK_FAILED',
          details: { copies: report.copies, problems: report.problems },
          suggestions: [
            'Remove a stray or broken copy, or eject its unit again; plugin eject <package> <unit> --remove deletes one cleanly.',
            {
              message:
                'Then regenerate the registration modules from the copies on disk:',
              run: this.cliCommand(['plugin', 'eject', '--sync']),
            },
          ],
        },
      );
    }
    this.log(
      `${report.copies} ejected ${report.copies === 1 ? 'copy' : 'copies'}, registrations consistent.`,
    );
    return { mode: 'check', appRoot, ...report };
  }

  private async sync(
    appRoot: string,
    dryRun: boolean,
  ): Promise<PluginEjectSyncResult> {
    const copies = await readEjectedCopies(appRoot);
    const changes = await indexChanges(
      appRoot,
      ['client', 'server'],
      copies,
      new InstalledEjectables(appRoot),
    );
    if (dryRun || changes.length === 0) this.setStatus('success-noop');
    if (!dryRun) await applyEjectChanges(appRoot, changes);
    if (changes.length === 0) {
      this.log(
        'client/overrides/index.ts and server/overrides/index.ts already match the overrides on disk.',
      );
    }
    for (const change of changes) {
      this.log(`${dryRun ? 'Would write' : 'Wrote'} ${change.file}`);
    }
    return {
      mode: 'sync',
      dryRun,
      appRoot,
      copies: copies.length,
      changes: changes.map(({ action, file }) => ({ action, file })),
    };
  }
}

function validateInvocation(
  mode: Mode,
  name: string | undefined,
  units: readonly string[],
): void {
  const usage = (message: string): CommandError =>
    new CommandError(message, {
      code: 'INVALID_USAGE',
      exit: 2,
      suggestions: ['Run plugin eject --help for the invocations.'],
    });
  if (mode === 'status' || mode === 'check' || mode === 'sync') {
    if (name !== undefined)
      throw usage(`--${mode} covers every copy and takes no arguments.`);
    return;
  }
  if (name === undefined)
    throw usage(
      mode === 'list'
        ? '--list needs the plugin whose units to list.'
        : 'Name the plugin and the units, such as plugin eject users settingsUsers, or use --status, --check or --sync.',
    );
  if (mode === 'list') {
    if (units.length > 0)
      throw usage('--list takes only the plugin, not unit names.');
    return;
  }
  if (units.length === 0)
    throw usage(
      `Name at least one unit after ${name}. Run plugin eject ${name} --list to see them.`,
    );
}

interface PlannedChange {
  readonly version?: string;
  readonly units: PluginEjectUnitOutcome[];
  readonly changes: EjectFileChange[];
  /** The sides whose registration module must be regenerated. */
  readonly sides: EjectSide[];
  readonly rewrittenImports?: PluginEjectRewrittenImport[];
  readonly missingImports?: PluginEjectMissingImport[];
}

/** The installed package's manifest, or the error that says why it cannot be ejected from. */
async function requireEjectable(
  appRoot: string,
  packageName: string,
): Promise<EjectablePackage> {
  const found = await new InstalledEjectables(appRoot).get(packageName);
  if (found.state !== 'installed') {
    throw new CommandError(
      `${packageName} is not installed in ${appRoot}: node_modules/${packageName}/package.json does not exist.`,
      {
        code: 'PLUGIN_NOT_INSTALLED',
        suggestions: [
          'Install the application dependencies, or register the plugin first with plugin register.',
        ],
      },
    );
  }
  const { ejectable } = found;
  const missing = ejectable.problems.find(
    (problem) => problem.code === 'manifest-missing',
  );
  if (missing !== undefined || ejectable.units.length === 0) {
    throw new CommandError(
      missing?.message ??
        `${packageName} declares no valid ejectable units: ${ejectable.problems.map((problem) => problem.message).join(' ')}`,
      {
        code: 'EJECT_MANIFEST_MISSING',
        details: { problems: ejectable.problems },
        suggestions: [
          'Only a plugin that lists its pages and routes under nocobase.ejectable in package.json can be ejected from.',
        ],
      },
    );
  }
  return ejectable;
}

function unknownUnits(
  packageName: string,
  unknown: readonly string[],
  valid: readonly Pick<EjectableUnit, 'name' | 'side'>[],
): CommandError {
  const list = valid.map((unit) => `${unit.name} (${unit.side})`).join(', ');
  return new CommandError(
    `${packageName} has no ejectable ${unknown.length === 1 ? 'unit' : 'units'} ${unknown.join(', ')}. ${valid.length > 0 ? `Ejectable units: ${list}.` : 'It declares no ejectable units.'}`,
    {
      code: 'EJECT_UNKNOWN_UNIT',
      details: { unknown, valid: valid.map((unit) => unit.name) },
      suggestions: [`Run plugin eject ${packageName} --list to see them.`],
    },
  );
}

function declaredUnits(
  ejectable: EjectablePackage,
  packageName: string,
  names: readonly string[],
): EjectableUnit[] {
  const unknown = names.filter(
    (name) => !ejectable.units.some((unit) => unit.name === name),
  );
  if (unknown.length > 0)
    throw unknownUnits(packageName, unknown, ejectable.units);
  return names.map((name) =>
    ejectable.units.find((unit) => unit.name === name)!,
  );
}

/** The units of `packageName` the copies on disk record, mapped to the copy. */
async function ejectedUnits(
  appRoot: string,
  packageName: string,
  copies?: readonly EjectedCopy[],
  installed: InstalledEjectables = new InstalledEjectables(appRoot),
): Promise<Map<string, EjectedCopy>> {
  const found = new Map<string, EjectedCopy>();
  for (const copy of copies ?? (await readEjectedCopies(appRoot))) {
    if (copy.header?.packageName !== packageName) continue;
    for (const unit of (await copyUnits(copy, installed)) ?? []) {
      if (!found.has(unit)) found.set(unit, copy);
    }
  }
  return found;
}

async function planEject(
  appRoot: string,
  packageName: string,
  names: readonly string[],
  copies: readonly EjectedCopy[],
  installed: InstalledEjectables,
): Promise<PlannedChange> {
  const ejectable = await requireEjectable(appRoot, packageName);
  const units = declaredUnits(ejectable, packageName, names);
  const ejected = await ejectedUnits(appRoot, packageName, copies, installed);
  const outcomes: PluginEjectUnitOutcome[] = [];
  const changes: EjectFileChange[] = [];
  const rewrittenImports: PluginEjectRewrittenImport[] = [];
  const missingImports: PluginEjectMissingImport[] = [];
  const appImports = await readAppImports(appRoot);

  const bySource = new Map<string, EjectableUnit[]>();
  for (const unit of units) {
    bySource.set(unit.source, [...(bySource.get(unit.source) ?? []), unit]);
  }
  for (const [source, group] of bySource) {
    const { side } = group[0];
    const file = copyFileFor(packageName, group[0]);
    for (const unit of group) {
      const holder = ejected.get(unit.name);
      if (holder !== undefined && holder.file !== file) {
        throw new CommandError(
          `${packageName}'s ${unit.name} is already ejected in ${holder.file}, from ${holder.header?.source ?? 'another file'}; the installed plugin declares it in ${source}. Remove it with --remove before ejecting it again.`,
          { code: 'EJECT_COPY_CONFLICT' },
        );
      }
    }
    const existing = copies.find((copy) => copy.file === file);
    if (existing !== undefined) {
      const { header } = existing;
      if (
        header === undefined ||
        header.packageName !== packageName ||
        header.source !== source
      ) {
        throw new CommandError(
          `${file} exists and is not a copy of ${packageName}'s ${source}; refusing to overwrite it.`,
          {
            code: 'EJECT_COPY_CONFLICT',
            suggestions: [
              'Move the file out of the overrides directory, which holds ejected copies only, and run the command again.',
            ],
          },
        );
      }
      const current = (await copyUnits(existing, installed)) ?? [];
      const added = group.filter((unit) => !current.includes(unit.name));
      for (const unit of group) {
        outcomes.push({
          name: unit.name,
          side,
          copy: file,
          action: added.includes(unit) ? 'registered' : 'already-ejected',
        });
      }
      if (added.length > 0) {
        changes.push({
          action: 'write',
          file,
          text: withEjectHeader(existing.text, {
            ...header,
            units: [...current, ...added.map((unit) => unit.name)].sort(
              compareText,
            ),
          }),
        });
      }
      continue;
    }

    const original = await readOptional(path.join(ejectable.directory, source));
    if (original === undefined) {
      throw new CommandError(
        `${packageName}@${ejectable.version} declares ${group.map((unit) => unit.name).join(', ')} in ${source}, which the installed package does not contain.`,
        {
          code: 'EJECT_SOURCE_MISSING',
          suggestions: [
            'Report it to the plugin: the published package must ship the files its manifest lists.',
          ],
        },
      );
    }
    let analysis;
    try {
      analysis = analyzeEjectableSource(source, original);
    } catch (error) {
      throw new CommandError(
        `${packageName}'s ${source} cannot be parsed: ${error instanceof Error ? error.message : String(error)}`,
        { code: 'EJECT_INVALID_SOURCE', cause: error },
      );
    }
    const review = reviewEjectableSource(ejectable, group[0], analysis);
    if (review.problems.length > 0) {
      throw new CommandError(
        [
          `${packageName}'s ${source} cannot be ejected as it is:`,
          ...review.problems.map((problem) => problem.message),
        ].join('\n'),
        {
          code: 'EJECT_INVALID_SOURCE',
          details: { problems: review.problems },
          suggestions: [
            'Report it to the plugin: an ejectable file imports only package names and, on the client, # aliases.',
          ],
        },
      );
    }
    const header = formatEjectHeader({
      packageName,
      version: ejectable.version,
      source,
      hash: ejectHash(original),
      units: group.map((unit) => unit.name).sort(compareText),
    });
    changes.push({
      action: 'write',
      file,
      text: `${header}\n${applyEntryImportRewrites(original, review.rewrites)}`,
    });
    for (const rewrite of review.rewrites) {
      rewrittenImports.push({
        copy: file,
        from: rewrite.import.specifier,
        to: rewrite.specifier,
      });
    }
    for (const unit of group) {
      outcomes.push({ name: unit.name, side, copy: file, action: 'copied' });
    }
    if (side === 'client') {
      const seen = new Set<string>();
      for (const { specifier } of analysis.imports) {
        if (!specifier.startsWith('#') || seen.has(specifier)) continue;
        seen.add(specifier);
        const resolution = await resolveAppImport(
          appRoot,
          appImports,
          specifier,
        );
        if (resolution.file === undefined) {
          missingImports.push({
            copy: file,
            specifier,
            candidates: resolution.candidates,
          });
        }
      }
    }
  }
  return {
    version: ejectable.version,
    units: outcomes,
    changes,
    sides: [...new Set(units.map((unit) => unit.side))],
    rewrittenImports,
    missingImports,
  };
}

async function planRemove(
  appRoot: string,
  packageName: string,
  names: readonly string[],
  copies: readonly EjectedCopy[],
  installed: InstalledEjectables,
): Promise<PlannedChange> {
  const ejected = await ejectedUnits(appRoot, packageName, copies, installed);
  const found = await installed.get(packageName);
  const declared = found.state === 'installed' ? found.ejectable.units : [];
  const unknown = names.filter(
    (name) =>
      !ejected.has(name) && !declared.some((unit) => unit.name === name),
  );
  if (unknown.length > 0) {
    const valid = [
      ...declared,
      ...[...ejected]
        .filter(([name]) => !declared.some((unit) => unit.name === name))
        .map(([name, copy]) => ({ name, side: copy.side })),
    ];
    throw unknownUnits(packageName, unknown, valid);
  }
  const outcomes: PluginEjectUnitOutcome[] = [];
  const remaining = new Map<string, Set<string>>();
  const sides = new Set<EjectSide>();
  for (const name of names) {
    const copy = ejected.get(name);
    if (copy === undefined) {
      const unit = declared.find((candidate) => candidate.name === name)!;
      outcomes.push({
        name,
        side: unit.side,
        copy: copyFileFor(packageName, unit),
        action: 'not-ejected',
      });
      continue;
    }
    sides.add(copy.side);
    let left = remaining.get(copy.file);
    if (left === undefined) {
      left = new Set((await copyUnits(copy, installed)) ?? []);
      remaining.set(copy.file, left);
    }
    left.delete(name);
    outcomes.push({
      name,
      side: copy.side,
      copy: copy.file,
      action: 'unregistered',
    });
  }
  const changes: EjectFileChange[] = [];
  for (const [file, left] of remaining) {
    const copy = copies.find((candidate) => candidate.file === file)!;
    if (left.size === 0) {
      changes.push({ action: 'delete', file });
      const localChanges = await copyHasLocalChanges(copy, installed);
      for (const outcome of outcomes) {
        if (outcome.copy === file && outcome.action === 'unregistered') {
          outcomes[outcomes.indexOf(outcome)] = {
            ...outcome,
            action: 'removed',
            ...(localChanges === undefined ? {} : { localChanges }),
          };
        }
      }
      continue;
    }
    changes.push({
      action: 'write',
      file,
      text: withEjectHeader(copy.text, {
        ...copy.header!,
        units: [...left].sort(compareText),
      }),
    });
  }
  return {
    ...(found.state === 'installed'
      ? { version: found.ejectable.version }
      : {}),
    units: outcomes,
    changes,
    sides: [...sides],
  };
}

async function planMerged(
  appRoot: string,
  packageName: string,
  names: readonly string[],
  copies: readonly EjectedCopy[],
  installed: InstalledEjectables,
): Promise<PlannedChange> {
  const ejectable = await requireEjectable(appRoot, packageName);
  const units = declaredUnits(ejectable, packageName, names);
  const ejected = await ejectedUnits(appRoot, packageName, copies, installed);
  const outcomes: PluginEjectUnitOutcome[] = [];
  const changes: EjectFileChange[] = [];
  for (const unit of units) {
    const copy = ejected.get(unit.name);
    if (copy === undefined) {
      throw new CommandError(
        `${packageName}'s ${unit.name} is not ejected, so there is no copy to mark merged.`,
        {
          code: 'EJECT_NOT_EJECTED',
          suggestions: [`Run plugin eject ${packageName} --list to see them.`],
        },
      );
    }
    const header = copy.header!;
    if (header.source !== unit.source) {
      throw new CommandError(
        `${copy.file} was ejected from ${header.source}, but the installed ${packageName}@${ejectable.version} declares ${unit.name} in ${unit.source}. Remove the copy with --remove, eject the unit again and reapply the application's changes.`,
        { code: 'EJECT_UNIT_MOVED' },
      );
    }
    const original = await readOptional(
      path.join(ejectable.directory, unit.source),
    );
    if (original === undefined) {
      throw new CommandError(
        `The installed ${packageName}@${ejectable.version} does not contain ${unit.source}.`,
        { code: 'EJECT_SOURCE_MISSING' },
      );
    }
    const pending = changes.find((change) => change.file === copy.file);
    const next = {
      ...header,
      version: ejectable.version,
      hash: ejectHash(original),
      units: header.units ?? (await copyUnits(copy, installed)) ?? [unit.name],
    };
    const unchanged =
      header.version === next.version &&
      header.hash === next.hash &&
      header.units !== undefined;
    outcomes.push({
      name: unit.name,
      side: unit.side,
      copy: copy.file,
      action: unchanged ? 'unchanged' : 'merged',
    });
    if (!unchanged && pending === undefined) {
      changes.push({
        action: 'write',
        file: copy.file,
        text: withEjectHeader(copy.text, next),
      });
    }
  }
  return {
    version: ejectable.version,
    units: outcomes,
    changes,
    sides: [],
  };
}

async function readAppImports(
  appRoot: string,
): Promise<Readonly<Record<string, unknown>>> {
  try {
    const manifest = JSON.parse(
      await readFile(path.join(appRoot, 'package.json'), 'utf8'),
    ) as { imports?: unknown };
    return typeof manifest.imports === 'object' && manifest.imports !== null
      ? (manifest.imports as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function describeOutcome(
  outcome: PluginEjectUnitOutcome,
  dryRun: boolean,
): string {
  const would = dryRun ? 'would be ' : '';
  switch (outcome.action) {
    case 'copied':
      return `${outcome.name} (${outcome.side}): ${would}copied to ${outcome.copy}`;
    case 'registered':
      return `${outcome.name} (${outcome.side}): ${would}registered for the existing copy ${outcome.copy}`;
    case 'already-ejected':
      return `${outcome.name} (${outcome.side}): already ejected in ${outcome.copy}`;
    case 'removed':
      return `${outcome.name} (${outcome.side}): ${would}removed, ${outcome.copy} ${dryRun ? 'would be' : 'is'} deleted`;
    case 'unregistered':
      return `${outcome.name} (${outcome.side}): ${would}removed, ${outcome.copy} stays for its other units`;
    case 'not-ejected':
      return `${outcome.name} (${outcome.side}): not ejected, nothing to remove`;
    case 'merged':
      return `${outcome.name} (${outcome.side}): ${outcome.copy} ${dryRun ? 'would record' : 'records'} the installed version`;
    case 'unchanged':
      return `${outcome.name} (${outcome.side}): ${outcome.copy} already records the installed version`;
  }
}

function describeMissingImport(missing: PluginEjectMissingImport): string {
  return missing.candidates.length === 0
    ? `${missing.copy} imports ${missing.specifier}, which no entry of the application's package.json#imports matches. Add the component to the application from the UI Library.`
    : `${missing.copy} imports ${missing.specifier}, which the application does not have: none of ${missing.candidates.join(', ')} exists. Add it to the application from the UI Library.`;
}
