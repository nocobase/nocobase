import { Args, Flags } from '@oclif/core';
import type { Command, Interfaces } from '@oclif/core';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type { CommandSuccessStatus } from '@nocobase/cli-envelope';

import { CommandError } from '../../command/errors.ts';
import { AppCommand } from '../../context.ts';
import { snapshotDependencyFiles } from '../../lib/package-manager.ts';
import {
  addDependencyCommand,
  appPackageManager,
  declaredDependencyRange,
  installedPluginDirectory,
  installedPluginVersion,
} from '../../lib/plugin-install.ts';
import { planConfigUnregistration } from '@nocobase/app-server/plugins/config-registration';
import { pluginConfigIssue } from '../../lib/plugin-config.ts';
import {
  applyPluginRegistration,
  planPluginRegistration,
  planPluginUnregistration,
  pluginPackageName,
  type PluginRegistrationPlan,
} from '../../lib/plugin-registration.ts';
import {
  classifyPluginError,
  pluginCommandIssue,
  pluginError,
  pluginPlanForJson,
  type PluginCommandInvocation,
  type PluginCommandIssue,
  type PluginPlanJson,
} from '../../lib/plugin-json.ts';
import { isPluginPackageName } from '../../lib/plugin-package-name.ts';
import { checkRetainedPluginReferences } from '../../lib/plugin-references.ts';
import { runAttached, runCommand } from '../../lib/run-command.ts';
import { resolveAppRoot } from '../../lib/workspace-app.ts';
import {
  applySkillsSync,
  formatSkillsSyncSummary,
  planSkillsSync,
  readAppPackage,
  resolveRegisteredPluginNames,
  type SkillsSyncPlan,
} from '../../lib/skills-sync.ts';

/** The plugin was already registered exactly as asked; status `success-noop`. */
export interface PluginRegisterNoopResult {
  readonly appRoot: string;
  readonly packageName: string;
  readonly checked: readonly string[];
  readonly notChecked: readonly string[];
  /** Present, with status `partial-success`, when its configuration section still has to be registered by hand. */
  readonly issues?: readonly PluginCommandIssue[];
}

/**
 * A dry run for a plugin that is not installed yet. Its exports decide the registration plan, so the preview stops at
 * the install command; status `partial-success`.
 */
export interface PluginRegisterInstallRequiredResult {
  readonly appRoot: string;
  readonly packageName: string;
  readonly state: 'requires-installation';
  readonly commands: readonly PluginCommandInvocation[];
  readonly nextSteps: readonly string[];
}

/** Why the plugin's Skills were not copied. */
export interface PluginRegisterSkillsSkipped {
  readonly skipped: true;
  readonly reason: '--no-skills';
}

/**
 * What a registration did, or with `mode: 'dry-run'` would do. Status `partial-success` when a composition root has to
 * be edited by hand, or when the registration stands but its configuration section could not be added or its Skills
 * could not be copied (`issues`).
 */
export interface PluginRegisterPlanResult {
  readonly mode: 'dry-run' | 'register';
  readonly appRoot: string;
  readonly packageName: string;
  readonly plan: PluginPlanJson<PluginRegistrationPlan>;
  /** The Skills copied, or planned in a dry run; absent when copying them failed. */
  readonly skills?: SkillsSyncPlan | PluginRegisterSkillsSkipped;
  /** Package manager commands the registration would execute. */
  readonly commands?: readonly PluginCommandInvocation[];
  readonly issues?: readonly PluginCommandIssue[];
}

export type PluginRegisterResult =
  | PluginRegisterNoopResult
  | PluginRegisterInstallRequiredResult
  | PluginRegisterPlanResult;

/**
 * Several plugins registered in one run, in the order given: each one's result as a single registration reports it.
 * The run is `partial-success` when any of them is, and `success-noop` only when all of them are.
 */
export interface PluginRegisterManyResult {
  readonly plugins: readonly PluginRegisterResult[];
}

/**
 * `error.details` when registering several plugins fails part way: the ones before `failed` are registered and stay
 * so, and the ones after it were not attempted. Running the same command again finishes the rest.
 */
export interface PluginRegisterManyFailureDetails {
  readonly registered: readonly PluginRegisterResult[];
  readonly failed: string;
  readonly skipped: readonly string[];
}

/** The failure of one plugin among several, keeping what was already registered so a caller can tell. */
function registerManyFailure(
  error: CommandError,
  details: PluginRegisterManyFailureDetails,
): CommandError {
  if (details.registered.length === 0 && details.skipped.length === 0)
    return error;
  const done =
    details.registered.length > 0
      ? ` after registering ${details.registered.map(({ packageName }) => packageName).join(', ')}`
      : '';
  const rest =
    details.skipped.length > 0
      ? `; ${details.skipped.join(', ')} ${details.skipped.length === 1 ? 'was' : 'were'} not attempted`
      : '';
  return new CommandError(
    `${error.message} Registering stopped at ${details.failed}${done}${rest}.`,
    {
      code: error.errorCode,
      suggestions: error.commandSuggestions,
      exit: error.exitCode,
      details,
      cause: error,
    },
  );
}

export default class PluginRegister extends AppCommand {
  static override summary =
    'Install a plugin and wire it into this application.';
  static override description =
    'Installs a plugin, registers its exported client, server and CLI contributions and its configuration section, and synchronizes its Skills. Use --disabled to preinstall it as a development dependency with its Skills.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> audit-log',
    '<%= config.bin %> <%= command.id %> @nocobase/app-plugin-audit-log',
    '<%= config.bin %> <%= command.id %> audit-log --version 1.2.0',
    '<%= config.bin %> <%= command.id %> audit-log --dry-run',
    '<%= config.bin %> <%= command.id %> agents knowledge',
    '<%= config.bin %> <%= command.id %> audit-log --workspace-root . --app app-template-default',
  ];

  static override args: {
    name: Interfaces.Arg<string>;
  } = {
    name: Args.string({
      description:
        'Plugin to register: a short name such as audit-log, or a full scoped app-plugin-* or app-portal-* package name. Name several to register them in that order, a plugin after the ones it builds on.',
      required: true,
    }),
  };

  // Further names follow the first one.
  static override strict = false;

  #lastStatus: CommandSuccessStatus = 'success';
  /** Every plugin this run registers, so one may require another named in the same command. */
  #registering: ReadonlySet<string> = new Set();

  static override flags: {
    dir: Interfaces.OptionFlag<string | undefined>;
    app: Interfaces.OptionFlag<string | undefined>;
    'workspace-root': Interfaces.OptionFlag<string | undefined>;
    version: Interfaces.OptionFlag<string | undefined>;
    'allow-deprecated': Interfaces.BooleanFlag<boolean>;
    disabled: Interfaces.BooleanFlag<boolean>;
    'no-install': Interfaces.BooleanFlag<boolean>;
    'no-skills': Interfaces.BooleanFlag<boolean>;
    'dry-run': Interfaces.BooleanFlag<boolean>;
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
    version: Flags.string({
      description:
        'Version range to install. Defaults to workspace:^ in workspace mode, otherwise the declared range or the latest published version for a new plugin.',
    }),
    'allow-deprecated': Flags.boolean({
      default: false,
      description: 'Allow first-time registration of deprecated plugins.',
    }),
    disabled: Flags.boolean({
      default: false,
      description:
        'Preinstall as a development dependency, synchronize Skills and leave all runtime entries unregistered.',
    }),
    'no-install': Flags.boolean({
      default: false,
      description:
        'Do not run the package manager; the plugin must already be installed.',
    }),
    'no-skills': Flags.boolean({
      default: false,
      description: "Do not copy the plugin's skills into this app.",
    }),
    'dry-run': Flags.boolean({
      default: false,
      description: 'Print what would change without writing anything.',
    }),
  };

  public async run(): Promise<PluginRegisterResult | PluginRegisterManyResult> {
    const { argv, flags } = await this.parse(PluginRegister);
    const names = [...new Set(argv as string[])];
    try {
      this.#registering = new Set(names.map((name) => pluginPackageName(name)));
      if (names.length === 1) return await this.register(names[0], flags);
      if (flags.version !== undefined)
        throw pluginError(
          '--version applies to one plugin. Register a plugin that needs a version on its own.',
        );
      // A misspelt name fails the command before anything is written.
      const packageNames = names.map((name) => pluginPackageName(name));
      const plugins: PluginRegisterResult[] = [];
      const statuses: CommandSuccessStatus[] = [];
      for (const [index, name] of names.entries()) {
        this.#lastStatus = 'success';
        try {
          plugins.push(await this.register(name, flags));
        } catch (error) {
          throw registerManyFailure(classifyPluginError(error), {
            registered: plugins,
            failed: packageNames[index],
            skipped: packageNames.slice(index + 1),
          });
        }
        statuses.push(this.#lastStatus);
      }
      super.setStatus(
        statuses.includes('partial-success')
          ? 'partial-success'
          : statuses.every((status) => status === 'success-noop')
            ? 'success-noop'
            : 'success',
      );
      return { plugins };
    } catch (error) {
      throw classifyPluginError(error);
    }
  }

  protected override setStatus(status: CommandSuccessStatus): void {
    this.#lastStatus = status;
    super.setStatus(status);
  }

  private async register(
    name: string,
    flags: {
      readonly dir?: string;
      readonly app?: string;
      readonly 'workspace-root'?: string;
      readonly version?: string;
      readonly 'allow-deprecated': boolean;
      readonly disabled: boolean;
      readonly 'no-install': boolean;
      readonly 'no-skills': boolean;
      readonly 'dry-run': boolean;
    },
  ): Promise<PluginRegisterResult> {
    const appRoot = await resolveAppRoot({
      app: flags.app,
      dir: flags.dir,
      workspaceRoot: flags['workspace-root'],
    });
    const dryRun = flags['dry-run'];
    const packageName = pluginPackageName(name);

    if (
      flags.disabled &&
      (await resolveRegisteredPluginNames(appRoot)).includes(packageName)
    ) {
      throw pluginError(
        `${packageName} is registered. Run plugin unregister to keep it preinstalled.`,
      );
    }
    if (flags.disabled)
      await this.checkConfigUnregistered(
        appRoot,
        packageName,
        // The suggested command has to reach the application this one was pointed at.
        (flags.dir ?? flags.app ?? flags['workspace-root'])
          ? ['--dir', appRoot]
          : [],
      );
    // Installation can add a dependency, which by itself enables a Skills-only plugin.
    const wasDependency = Object.hasOwn(
      (await readAppPackage(appRoot)).dependencies ?? {},
      packageName,
    );
    if (flags.disabled && wasDependency) {
      await checkRetainedPluginReferences(
        appRoot,
        await planPluginUnregistration({ appRoot, packageName }),
      );
    }
    const installed = await this.install({
      development: flags.disabled,
      appRoot,
      dryRun,
      packageName,
      skipInstall: flags['no-install'],
      version:
        flags.version ??
        (await declaredDependencyRange(appRoot, packageName)) ??
        (flags['workspace-root'] === undefined ? undefined : 'workspace:^'),
    });
    if (!('directory' in installed)) {
      // Only a dry run stops here, and a dry run changes nothing.
      this.setStatus('success-noop');
      return installed;
    }

    const manifest = await readManifest(installed.directory);
    if (manifest.nocobase?.pluginPolicy === 'deprecated') {
      if (
        !flags['allow-deprecated'] &&
        !(wasDependency && hasNoRuntimeEntries(manifest)) &&
        !(await resolveRegisteredPluginNames(appRoot)).includes(packageName)
      ) {
        // Skills sync and CLI discovery also scan unregistered dependencies.
        await installed.restore?.();
        const replacement =
          packageName === '@nocobase/app-plugin-approval' ||
          packageName === '@nocobase/app-plugin-task-center'
            ? 'Register @nocobase/app-plugin-approvals for new approvals. The Default template preinstalls it without enabling it. Existing approval data stays in the deprecated plugin.'
            : packageName === '@nocobase/app-plugin-organization' ||
                packageName === '@nocobase/app-plugin-organization-pro'
              ? 'Use @nocobase/app-plugin-department for new applications. The Default template enables it by default. Existing organization data stays in the deprecated plugin.'
              : 'Check the plugin documentation for a supported replacement.';
        throw new CommandError(
          `${packageName} is deprecated and was not registered.`,
          {
            code: 'PLUGIN_DEPRECATED',
            suggestions: [
              replacement,
              'To register it anyway, rerun the command with --allow-deprecated.',
            ],
          },
        );
      }
      this.warn(
        `${packageName} is deprecated (nocobase.pluginPolicy: deprecated). Existing applications can continue using it, but it is not recommended for new applications or features.`,
      );
    }

    if (!flags.disabled)
      await this.checkRequiredPlugins(appRoot, packageName, manifest);

    let plan: PluginRegistrationPlan;
    try {
      plan = await planPluginRegistration({
        appRoot,
        dependencyRange: await this.dependencyRange(appRoot, packageName),
        enabled: !flags.disabled,
        packageName,
        pluginDirectory: installed.directory,
      });
    } catch (error) {
      // Nothing was registered, so the dependency the install just added goes as well.
      await installed.restore?.();
      throw error;
    }

    const configIssue = pluginConfigIssue(packageName, {
      ...(plan.skippedConfig === undefined
        ? {}
        : { skipped: plan.skippedConfig }),
      section: plan.configSection,
      configFile: plan.configFile,
      templateText: plan.configTemplateText,
    });
    const configIssues = configIssue ? [pluginCommandIssue(configIssue)] : [];

    // The package manager may have just enabled a Skills-only plugin by adding the dependency.
    if (!plan.changed && !flags.disabled && wasDependency) {
      this.setStatus(
        configIssue && !dryRun ? 'partial-success' : 'success-noop',
      );
      this.log(`${packageName} is already registered.`);
      if (configIssue) this.warnConfigIssue(configIssue);
      return {
        appRoot,
        packageName,
        checked: [
          'dependency',
          'client/plugins.ts',
          'server/plugins.ts',
          'cli/plugins.ts',
          ...(plan.configSection === undefined ? [] : ['server/config']),
        ],
        notChecked: ['skills-content', 'runtime-behavior'],
        ...(configIssues.length ? { issues: configIssues } : {}),
      };
    }
    const skillsPlan = flags['no-skills']
      ? undefined
      : await planSkillsSync({
          appPackageName: packageName,
          appRoot,
          plugins: [{ packageName, pluginDirectory: installed.directory }],
        });
    const skipped: PluginRegisterSkillsSkipped = {
      skipped: true,
      reason: '--no-skills',
    };
    if (dryRun) {
      // A dry run reports the plan without writing it.
      this.setStatus('success-noop');
      this.log(this.describe(plan, appRoot, true));
      if (configIssue) this.warnConfigIssue(configIssue);
      return {
        mode: 'dry-run',
        appRoot,
        packageName,
        plan: pluginPlanForJson(plan),
        skills: skillsPlan ?? skipped,
        commands: installed.commands,
        ...(configIssues.length ? { issues: configIssues } : {}),
      };
    }

    await applyPluginRegistration(appRoot, plan);
    this.log(this.describe(plan, appRoot, false));
    if (configIssue) {
      this.warnConfigIssue(configIssue);
      this.setStatus('partial-success');
    }
    const registered = {
      mode: 'register',
      appRoot,
      packageName,
      plan: pluginPlanForJson(plan),
      ...(configIssues.length ? { issues: configIssues } : {}),
    } as const;

    if (skillsPlan === undefined) {
      return { ...registered, skills: skipped };
    }
    // Skills are documentation: a failure here is reported but never undoes a registration that already succeeded.
    try {
      const synced = await applySkillsSync(skillsPlan);
      if (synced.copies.length > 0 || synced.removals.length > 0) {
        this.log(formatSkillsSyncSummary(synced));
      }
      return { ...registered, skills: synced };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.warn(
        `${packageName} was registered, but its skills were not copied: ${reason}`,
      );
      this.setStatus('partial-success');
      return {
        ...registered,
        issues: [...configIssues, pluginCommandIssue(error)],
      };
    }
  }

  /**
   * Refuses to preinstall a plugin whose configuration section is still wired, before anything is installed: left in
   * place, the section would import a development dependency.
   */
  private async checkConfigUnregistered(
    appRoot: string,
    packageName: string,
    location: readonly string[],
  ): Promise<void> {
    const { edits, retained } = await planConfigUnregistration(
      appRoot,
      packageName,
    );
    if (edits.length === 0 && retained.length === 0) return;
    // `plugin unregister` keeps a declared dependency; without one there is nothing for it to keep.
    const command =
      (await declaredDependencyRange(appRoot, packageName)) === undefined
        ? ['remove', packageName, '--no-install']
        : ['unregister', packageName];
    const files = [...edits, ...retained].map((item) => item.path).join(', ');
    throw new CommandError(
      `The configuration section of ${packageName} is still registered in ${files}. Nothing was changed.`,
      {
        code: 'PLUGIN_CONFIG_STILL_REGISTERED',
        suggestions: [
          {
            message: `Run plugin ${command[0]} to remove it, then run this command again.`,
            run: {
              command: 'pnpm',
              args: ['nocobase', 'plugin', ...command, ...location],
            },
          },
        ],
      },
    );
  }

  /** Says what to register by hand, with the code to add, which a warning's wrapped lines would break up. */
  private warnConfigIssue(issue: CommandError): void {
    this.warn(issue.message);
    for (const { message } of issue.commandSuggestions) this.log(message);
  }

  /**
   * Refuses to enable a plugin whose required plugins — the `app-plugin-*` and `app-portal-*` packages among its
   * `dependencies` and non-optional `peerDependencies`, the rule the Plugins page applies — are not enabled and not
   * named in this command: the application would fail to start. A required plugin is enabled when a composition root
   * registers it, or when it ships only Skills and the application declares it in `dependencies`. An optional peer only
   * adds features and is never required.
   */
  private async checkRequiredPlugins(
    appRoot: string,
    packageName: string,
    manifest: PluginManifest,
  ): Promise<void> {
    const required = [
      ...new Set([
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.peerDependencies ?? {}).filter(
          (name) => manifest.peerDependenciesMeta?.[name]?.optional !== true,
        ),
      ]),
    ].filter((name) => isPluginPackageName(name) && name !== packageName);
    if (required.length === 0) return;
    const registered = new Set(await resolveRegisteredPluginNames(appRoot));
    const declared = (await readAppPackage(appRoot)).dependencies;
    const missing: string[] = [];
    for (const name of required.sort()) {
      if (registered.has(name) || this.#registering.has(name)) continue;
      if (
        typeof declared === 'object' &&
        declared !== null &&
        Object.hasOwn(declared, name) &&
        (await isSkillsOnly(appRoot, name))
      )
        continue;
      missing.push(name);
    }
    if (missing.length === 0) return;
    throw pluginError(
      `${packageName} requires ${missing.join(', ')}, which ${missing.length === 1 ? 'is' : 'are'} not registered; nothing was registered. Register ${missing.length === 1 ? 'it' : 'them'} in the same command, before it: nocobase plugin register ${[...missing, packageName].join(' ')}`,
    );
  }

  /**
   * The range to record in the manifest. After an install the package manager has already written one, so it wins;
   * otherwise the installed version supplies a caret range. A package with no readable version records `*`, which is
   * honest about not knowing rather than inventing a range the registry would reject.
   */
  private async dependencyRange(
    appRoot: string,
    packageName: string,
  ): Promise<string> {
    const declared = await declaredDependencyRange(appRoot, packageName);
    if (declared !== undefined) {
      return declared;
    }
    const version = await installedPluginVersion(appRoot, packageName);
    return version === undefined ? '*' : `^${version}`;
  }

  /**
   * Ensures the package is present and returns where it lives. A dry run for a package that is not installed returns
   * the result that reports the install instead, because without the package there is nothing to plan from.
   */
  private async install({
    appRoot,
    dryRun,
    packageName,
    skipInstall,
    development,
    version,
  }: {
    appRoot: string;
    dryRun: boolean;
    packageName: string;
    skipInstall: boolean;
    development: boolean;
    version?: string;
  }): Promise<
    | {
        directory: string;
        commands: PluginCommandInvocation[];
        restore?: () => Promise<void>;
      }
    | PluginRegisterInstallRequiredResult
  > {
    const existing = await installedPluginDirectory(appRoot, packageName);
    if (skipInstall) {
      if (existing === undefined) {
        throw pluginError(
          `${packageName} is not installed in ${appRoot} and --no-install was given.`,
        );
      }
      return { directory: existing, commands: [] };
    }

    const range =
      version ?? (await declaredDependencyRange(appRoot, packageName));
    const specifier =
      range === undefined ? packageName : `${packageName}@${range}`;
    const { args, packageManager } = addDependencyCommand(
      await appPackageManager(appRoot),
      specifier,
      development,
    );

    if (dryRun) {
      // Without the package there is nothing to inspect, so a dry run reports the install and stops rather than
      // guessing at edits it cannot compute.
      if (existing === undefined) {
        this.log(
          `Would run: ${packageManager} ${args.join(' ')}\nThen register ${packageName}.`,
        );
        return {
          appRoot,
          packageName,
          state: 'requires-installation',
          commands: [{ command: packageManager, args, cwd: appRoot }],
          nextSteps: [
            'Install the plugin.',
            'Run nocobase plugin register again to inspect exports and compute the registration plan.',
          ],
        };
      }
      return {
        directory: existing,
        commands: [{ command: packageManager, args, cwd: appRoot }],
      };
    }

    const restore = await snapshotDependencyFiles(appRoot, packageManager);
    this.log(`${packageManager} ${args.join(' ')}`);
    // Under --json the package manager's own output would corrupt the one document on stdout, so it is collected
    // instead of shown; a failure then surfaces as the error the run fails with.
    if (this.jsonEnabled()) {
      await runCommand(packageManager, [...args], { cwd: appRoot });
    } else {
      const exitCode = await runAttached(packageManager, [...args], {
        cwd: appRoot,
      });
      if (exitCode !== 0) {
        throw pluginError(
          `${packageManager} exited with code ${exitCode}. Nothing was registered.`,
          { exit: exitCode },
        );
      }
    }

    const directory = await installedPluginDirectory(appRoot, packageName);
    if (directory === undefined) {
      throw pluginError(
        `${packageManager} reported success but ${packageName} is not in node_modules.`,
      );
    }
    return { directory, commands: [], restore };
  }

  private describe(
    plan: PluginRegistrationPlan,
    appRoot: string,
    dryRun: boolean,
  ): string {
    const lines = [
      `${dryRun ? 'Would register' : 'Registered'} ${plan.packageName} as ${plan.enabled ? 'enabled' : 'disabled'}`,
    ];
    if (plan.manifestChanged) {
      lines.push('  package.json: dependency');
    }
    if (plan.clientPluginsChanged) {
      lines.push(
        `  ${path.relative(appRoot, plan.clientPluginsPath)}: import and registration`,
      );
    }
    if (plan.serverPluginsChanged) {
      lines.push(
        `  ${path.relative(appRoot, plan.serverPluginsPath)}: import and registration`,
      );
    }
    if (plan.cliPluginsChanged) {
      lines.push(
        `  ${path.relative(appRoot, plan.cliPluginsPath)}: import and registration`,
      );
    }
    if (plan.skippedClientEntry === 'no-client-entry') {
      lines.push(
        '  client/plugins.ts: skipped, this plugin ships no client entry',
      );
    }
    if (plan.skippedClientEntry === 'disabled') {
      lines.push('  client/plugins.ts: skipped, the plugin is disabled');
    }
    if (plan.skippedServerEntry === 'no-server-entry') {
      lines.push(
        '  server/plugins.ts: skipped, this plugin ships no server entry',
      );
    }
    if (plan.skippedServerEntry === 'disabled') {
      lines.push('  server/plugins.ts: skipped, the plugin is disabled');
    }
    if (plan.skippedCliEntry === 'no-cli-entry') {
      lines.push('  cli/plugins.ts: skipped, this plugin ships no CLI entry');
    }
    if (plan.skippedCliEntry === 'disabled') {
      lines.push('  cli/plugins.ts: skipped, the plugin is disabled');
    }
    for (const [file, skipped] of [
      ['client/plugins.ts', plan.skippedClientEntry],
      ['server/plugins.ts', plan.skippedServerEntry],
      ['cli/plugins.ts', plan.skippedCliEntry],
    ] as const) {
      if (skipped === 'deprecated')
        lines.push(`  ${file}: skipped, this plugin's entry is deprecated`);
    }
    for (const file of plan.configFiles) {
      lines.push(`  ${file}: "${plan.configSection}" configuration section`);
    }
    if (plan.skippedConfig === 'section-exists') {
      lines.push(
        `  server/config: skipped, the application already registers the "${plan.configSection}" configuration section`,
      );
    }
    if (plan.skippedConfig === 'no-template') {
      lines.push(
        `  server/config: skipped, this version of the plugin ships no template for its "${plan.configSection}" configuration section; register it as the plugin's README describes`,
      );
    }
    return lines.join('\n');
  }
}

interface PluginManifest {
  readonly exports?: Record<string, unknown>;
  readonly dependencies?: Record<string, string>;
  readonly peerDependencies?: Record<string, string>;
  readonly peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  readonly nocobase?: { readonly pluginPolicy?: unknown };
}

async function readManifest(directory: string): Promise<PluginManifest> {
  return JSON.parse(
    await readFile(path.join(directory, 'package.json'), 'utf8'),
  ) as PluginManifest;
}

/** An installed plugin that exports no client, server or CLI entry: declaring it in `dependencies` enables it. */
async function isSkillsOnly(
  appRoot: string,
  packageName: string,
): Promise<boolean> {
  const directory = await installedPluginDirectory(appRoot, packageName);
  if (directory === undefined) return false;
  return hasNoRuntimeEntries(await readManifest(directory));
}

function hasNoRuntimeEntries(manifest: PluginManifest): boolean {
  const exports = manifest.exports ?? {};
  return ['./client', './server', './cli'].every(
    (entry) => exports[entry] == null,
  );
}
