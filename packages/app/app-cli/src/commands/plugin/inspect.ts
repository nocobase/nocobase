import { Args, Flags } from '@oclif/core';
import type { Command, Interfaces } from '@oclif/core';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

import { readCliPlugins } from '../../lib/cli-plugins.ts';
import {
  createClientPluginsEditor,
  readClientPlugins,
} from '../../lib/client-plugins.ts';
import { installedPluginDirectory } from '../../lib/plugin-install.ts';
import {
  hasCliPluginEntry,
  hasClientPluginEntry,
  hasServerPluginEntry,
  pluginPackageName,
  readDeprecatedPluginEntries,
} from '../../lib/plugin-registration.ts';
import { classifyPluginError } from '../../lib/plugin-json.ts';
import {
  classifyPluginRegistration,
  listCliPluginRegistrations,
  resolvePluginSource,
  type PluginRegistrationIssueCode,
  type PluginRegistrationSurface,
  type PluginSource,
} from '@nocobase/app-server/plugins';
import {
  createServerPluginsEditor,
  readServerPlugins,
} from '../../lib/server-plugins.ts';
import { collectPluginSkills } from '../../lib/skills-sync.ts';
import { resolveAppRoot } from '../../lib/workspace-app.ts';
import { AppCommand } from '../../context.ts';

/** An inconsistency between the plugin's package and how the App records and wires it. */
export interface PluginInspectIssue {
  readonly code: string;
  readonly message: string;
  readonly severity: 'error' | 'warning';
}

/** A command that repairs an issue, as an executable and its arguments. */
export interface PluginInspectSuggestion {
  readonly command: string;
  readonly args: readonly string[];
}

/** Whether a composition root registers the plugin, and at which position. */
export interface PluginInspectComposition {
  readonly registered: boolean;
  readonly order?: number;
}

/** How the App's synchronized Skills compare with the ones the installed plugin ships. */
export interface PluginInspectSkills {
  readonly checked: boolean;
  /** Why the Skills were not compared, when `checked` is false. */
  readonly reason?: 'plugin-not-installed';
  readonly source: readonly string[];
  readonly synchronized: readonly string[];
  readonly missing: readonly string[];
  readonly stale: readonly string[];
  readonly contentMatches: boolean;
}

export interface PluginInspectResult {
  readonly app: { readonly packageName: string; readonly appRoot: string };
  readonly plugin: {
    readonly packageName: string;
    readonly installed: boolean;
    readonly pluginDirectory: string | undefined;
    /** Where the plugin comes from, as the App Foundation plugins page reports it. */
    readonly source: PluginSource;
    readonly pluginPolicy?: string;
    readonly exports: {
      readonly client: boolean;
      readonly serverPlugin: boolean;
      readonly cli: boolean;
    };
    /** The exported entries the plugin declares deprecated; none of them has to be registered. */
    readonly deprecatedEntries: readonly PluginRegistrationSurface[];
  };
  readonly dependency: {
    readonly field: 'dependencies' | 'devDependencies' | undefined;
    readonly range: string | undefined;
  };
  readonly registration: {
    readonly enabled: boolean;
    /** The plugin ships only Agent Skills, so `dependencies` alone enables it. */
    readonly skillsOnly: boolean;
  };
  readonly state:
    'absent' | 'preinstalled' | 'registered' | 'unregistered' | 'inconsistent';
  readonly composition: {
    readonly client: PluginInspectComposition;
    readonly server: PluginInspectComposition;
    readonly cli: PluginInspectComposition;
  };
  readonly skills: PluginInspectSkills;
  readonly consistent: boolean;
  readonly issues: readonly PluginInspectIssue[];
  /** Commands that repair the issues. An inconsistency is a finding, not a failure, so these live in the result. */
  readonly suggestions: readonly PluginInspectSuggestion[];
}

export default class PluginInspect extends AppCommand {
  static override summary = "Inspect a plugin's static registration state.";
  static override description =
    'Reads the installed package, dependency records, Client and Server composition roots, and synchronized Skills without modifying the App.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> audit-log --json',
    '<%= config.bin %> <%= command.id %> audit-log --workspace-root . --app app-template-default --json',
  ];
  static override args: {
    name: Interfaces.Arg<string>;
  } = {
    name: Args.string({
      description:
        'Plugin short name or full scoped app-plugin-* or app-portal-* name.',
      required: true,
    }),
  };
  static override flags: {
    dir: Interfaces.OptionFlag<string | undefined>;
    app: Interfaces.OptionFlag<string | undefined>;
    'workspace-root': Interfaces.OptionFlag<string | undefined>;
  } = {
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

  public async run(): Promise<PluginInspectResult> {
    const { args, flags } = await this.parse(PluginInspect);
    let result: PluginInspectResult;
    try {
      const appRoot = await resolveAppRoot({
        app: flags.app,
        dir: flags.dir,
        workspaceRoot: flags['workspace-root'],
      });
      result = await inspectPlugin(
        appRoot,
        pluginPackageName(args.name),
        targetArgs(flags),
      );
    } catch (error) {
      throw classifyPluginError(error);
    }
    const { issues, plugin } = result;
    if (plugin.pluginPolicy === 'deprecated') {
      this.warn(
        `${plugin.packageName} is deprecated (nocobase.pluginPolicy: deprecated). Existing applications can continue using it, but it is not recommended for new applications or features.`,
      );
    }
    this.log(
      `${plugin.packageName}: ${issues.length === 0 ? 'registration state is consistent' : `${issues.length} issue(s) found`}`,
    );
    for (const issue of issues) {
      this.log(`  ${issue.severity}: ${issue.message}`);
    }
    return result;
  }
}

async function inspectPlugin(
  appRoot: string,
  packageName: string,
  target: readonly string[],
): Promise<PluginInspectResult> {
  const manifest = JSON.parse(
    await readFile(path.join(appRoot, 'package.json'), 'utf8'),
  ) as {
    name?: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const pluginDirectory = await installedPluginDirectory(appRoot, packageName);
  const pluginPolicy = pluginDirectory
    ? await readPluginPolicy(pluginDirectory)
    : undefined;
  const dependencyField = manifest.dependencies?.[packageName]
    ? 'dependencies'
    : manifest.devDependencies?.[packageName]
      ? 'devDependencies'
      : undefined;
  const dependencyRange =
    manifest.dependencies?.[packageName] ??
    manifest.devDependencies?.[packageName];
  const clientExport = pluginDirectory
    ? await hasClientPluginEntry(pluginDirectory)
    : false;
  const serverExport = pluginDirectory
    ? await hasServerPluginEntry(pluginDirectory)
    : false;
  const cliExport = pluginDirectory
    ? await hasCliPluginEntry(pluginDirectory)
    : false;
  const deprecatedEntries = pluginDirectory
    ? await readDeprecatedPluginEntries(pluginDirectory)
    : [];
  const client = await inspectComposition(appRoot, packageName, 'client');
  const server = await inspectComposition(appRoot, packageName, 'server');
  const cli = await inspectComposition(appRoot, packageName, 'cli');
  // The same classification the App Foundation plugins page applies to the running application.
  const registration = classifyPluginRegistration({
    dependencyField,
    installed: pluginDirectory !== undefined,
    entries: { client: clientExport, server: serverExport, cli: cliExport },
    registered: {
      client: client.registered,
      server: server.registered,
      cli: cli.registered,
    },
    deprecatedEntries,
  });
  const { enabled, skillsOnly } = registration;
  const issues: PluginInspectIssue[] = registration.issues.map(
    ({ code, severity }) => ({
      code,
      severity,
      message: issueMessage(
        code,
        packageName,
        registration.unregisteredEntries,
      ),
    }),
  );

  const skills: PluginInspectSkills = pluginDirectory
    ? await inspectSkills(appRoot, packageName, pluginDirectory)
    : {
        checked: false,
        reason: 'plugin-not-installed',
        source: [],
        synchronized: [],
        missing: [],
        stale: [],
        contentMatches: false,
      };
  if (
    skills.checked &&
    (skills.missing.length > 0 ||
      skills.stale.length > 0 ||
      !skills.contentMatches)
  )
    issues.push({
      code: 'SKILLS_OUT_OF_DATE',
      message: `Synchronized Skills do not match ${packageName}.`,
      severity: 'warning',
    });

  return {
    app: { packageName: manifest.name ?? appRoot, appRoot },
    plugin: {
      packageName,
      installed: pluginDirectory !== undefined,
      pluginDirectory,
      source: await resolvePluginSource({ appRoot, manifest, packageName }),
      ...(pluginPolicy === undefined ? {} : { pluginPolicy }),
      exports: {
        client: clientExport,
        serverPlugin: serverExport,
        cli: cliExport,
      },
      deprecatedEntries,
    },
    dependency: { field: dependencyField, range: dependencyRange },
    state:
      // Skills drifting out of date is a warning and never changes the state the classification decided.
      registration.state,
    registration: { enabled, skillsOnly },
    composition: {
      client,
      server,
      cli,
    },
    skills,
    consistent: issues.length === 0,
    issues,
    suggestions: suggestionsFor(issues, packageName, target),
  };
}

async function readPluginPolicy(
  pluginDirectory: string,
): Promise<string | undefined> {
  const manifest = JSON.parse(
    await readFile(path.join(pluginDirectory, 'package.json'), 'utf8'),
  ) as { nocobase?: { pluginPolicy?: unknown } };
  return typeof manifest.nocobase?.pluginPolicy === 'string'
    ? manifest.nocobase.pluginPolicy
    : undefined;
}

async function inspectComposition(
  appRoot: string,
  packageName: string,
  kind: 'client' | 'server' | 'cli',
): Promise<PluginInspectComposition> {
  const file =
    kind === 'client'
      ? await readClientPlugins(appRoot)
      : kind === 'server'
        ? await readServerPlugins(appRoot)
        : await readCliPlugins(appRoot);
  if (!file.exists) return { registered: false };
  if (kind === 'cli') {
    // The same reading the App Foundation plugins page and `pnpm build` apply to `cli/plugins.ts`.
    const order = (
      await listCliPluginRegistrations(file.sourceText, { appRoot })
    ).indexOf(packageName);
    return order === -1
      ? { registered: false }
      : { registered: true, order: order + 1 };
  }
  const editor =
    kind === 'client'
      ? createClientPluginsEditor()
      : createServerPluginsEditor();
  const entries = editor.list(file.sourceText);
  const order = entries.findIndex((entry) => entry.packageName === packageName);
  return order === -1
    ? { registered: false }
    : { registered: true, order: order + 1 };
}

async function inspectSkills(
  appRoot: string,
  packageName: string,
  pluginDirectory: string,
): Promise<PluginInspectSkills> {
  const source = await collectPluginSkills({ packageName, pluginDirectory });
  const targetRoot = path.join(appRoot, '.agents', 'skills');
  const synchronized = await safeDirectoryNames(targetRoot);
  const owned = synchronized.filter(
    (name) => name === source.prefix || name.startsWith(`${source.prefix}-`),
  );
  const sourceNames = source.skills.map((skill) => skill.name);
  const missing = sourceNames.filter((name) => !owned.includes(name));
  const stale = owned.filter((name) => !sourceNames.includes(name));
  let contentMatches = missing.length === 0 && stale.length === 0;
  if (contentMatches) {
    for (const skill of source.skills) {
      if (
        (await hashDirectory(skill.sourcePath)) !==
        (await hashDirectory(path.join(targetRoot, skill.name)))
      ) {
        contentMatches = false;
        break;
      }
    }
  }
  return {
    checked: true,
    source: sourceNames,
    synchronized: owned,
    missing,
    stale,
    contentMatches,
  };
}

async function safeDirectoryNames(directory: string): Promise<string[]> {
  try {
    return (await readdir(directory, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return [];
    throw error;
  }
}

async function hashDirectory(directory: string): Promise<string> {
  const hash = createHash('sha256');
  const visit = async (current: string, relative = ''): Promise<void> => {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries.sort((left, right) =>
      left.name.localeCompare(right.name),
    )) {
      const childRelative = path.join(relative, entry.name);
      const child = path.join(current, entry.name);
      if (entry.isDirectory()) await visit(child, childRelative);
      else if (entry.isFile()) {
        hash.update(childRelative);
        hash.update(await readFile(child));
      }
    }
  };
  await visit(directory);
  return hash.digest('hex');
}

const SURFACE_NAMES = {
  client: 'Client',
  server: 'Server',
  cli: 'CLI',
} as const;

function issueMessage(
  code: PluginRegistrationIssueCode,
  packageName: string,
  unregistered: readonly (keyof typeof SURFACE_NAMES)[],
): string {
  switch (code) {
    case 'PLUGIN_NOT_INSTALLED':
      return `${packageName} is not installed in the App.`;
    case 'DEPENDENCY_MISSING':
      return `${packageName} is not declared as an App dependency.`;
    case 'REGISTERED_DEV_DEPENDENCY':
      return 'Run plugin register to include this registered plugin in deployment dependencies.';
    case 'PARTIALLY_REGISTERED':
      return `The ${unregistered.map((surface) => SURFACE_NAMES[surface]).join(' and ')} composition ${unregistered.length === 1 ? 'root does' : 'roots do'} not register this plugin, while another one does. Run plugin register to register the rest.`;
    case 'CLIENT_ENTRY_UNEXPECTED':
      return 'Client registration has no matching package export.';
    case 'SERVER_ENTRY_UNEXPECTED':
      return 'Server registration has no matching package export.';
    case 'CLI_ENTRY_UNEXPECTED':
      return 'CLI registration has no matching package export.';
  }
}

/**
 * The flags that located the application, repeated on every suggestion so it acts on the same App from the same
 * working directory.
 */
function targetArgs(flags: {
  readonly dir?: string;
  readonly app?: string;
  readonly 'workspace-root'?: string;
}): string[] {
  if (flags['workspace-root'] !== undefined) {
    return [
      '--workspace-root',
      flags['workspace-root'],
      ...(flags.app === undefined ? [] : ['--app', flags.app]),
    ];
  }
  return flags.dir === undefined ? [] : ['--dir', flags.dir];
}

function suggestionFor(
  code: string,
  packageName: string,
  target: readonly string[],
): PluginInspectSuggestion {
  const shortName = packageName.replace('@nocobase/app-plugin-', '');
  if (code === 'PLUGIN_NOT_INSTALLED' || code === 'REGISTERED_DEV_DEPENDENCY')
    return {
      command: 'pnpm',
      args: ['nocobase', 'plugin', 'register', shortName, ...target],
    };
  if (code === 'SKILLS_OUT_OF_DATE')
    return {
      command: 'pnpm',
      // `--package` with the full name, not the compatibility `--plugin`: agents copy suggested commands as they are.
      args: ['nocobase', 'skills', 'sync', '--package', packageName, ...target],
    };
  return {
    command: 'pnpm',
    args: [
      'nocobase',
      'plugin',
      'register',
      shortName,
      '--no-install',
      ...target,
    ],
  };
}

function suggestionsFor(
  issues: readonly PluginInspectIssue[],
  packageName: string,
  target: readonly string[],
): PluginInspectSuggestion[] {
  const notInstalled = issues.find(
    ({ code }) => code === 'PLUGIN_NOT_INSTALLED',
  );
  const actionableIssues = notInstalled ? [notInstalled] : issues;
  return uniqueSuggestions(
    actionableIssues.map((issue) =>
      suggestionFor(issue.code, packageName, target),
    ),
  );
}

function uniqueSuggestions(
  suggestions: readonly PluginInspectSuggestion[],
): PluginInspectSuggestion[] {
  const seen = new Set<string>();
  return suggestions.filter((suggestion) => {
    const key = JSON.stringify([suggestion.command, suggestion.args]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
