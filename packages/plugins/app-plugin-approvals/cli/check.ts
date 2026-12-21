import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Args, Flags, type Command, type Interfaces } from '@oclif/core';

import type { ApprovalProblem } from '../shared/definition/problems.js';

/** One approval the check read. */
export interface ApprovalCheckEntry {
  readonly key: string;
  readonly directory: string;
  readonly problems: readonly ApprovalProblem[];
}

/** What `approval-flows check` returns; with errors it is the `details` of the failure. */
export interface ApprovalCheckResult {
  readonly approvals: readonly ApprovalCheckEntry[];
  readonly errors: number;
  readonly warnings: number;
}

function format(entry: ApprovalCheckEntry, problem: ApprovalProblem): string {
  const where = [problem.file, problem.line, problem.column]
    .filter((part) => part !== undefined)
    .join(':');
  const check = problem.check === undefined ? '' : ` #${problem.check}`;
  const path =
    problem.path === undefined || problem.path === ''
      ? ''
      : ` (${problem.path})`;
  return `  ${entry.key}/${where}  ${problem.level}${check} ${problem.code}: ${problem.message}${path}`;
}

/**
 * `nocobase approval-flows check [dir]`: the structure and semantic checks of approval packages (flow-json.md
 * section 4). With the application it also checks applicant fields and roles; `--offline` checks the files alone.
 */
export default class ApprovalFlowsCheck extends AppCommand {
  static override summary = 'Check approval packages.';
  static override description =
    'In development apps with imports enabled, an online check also delivers valid packages as candidates for review. Use --offline for a file-only check. Checks approval.json, flow.json, permissions.json, the env files, steps and locales of each approval in the directory: their schemas, then the semantic checks. A directory holding flow.json is checked alone. Errors exit with code 1; warnings alone do not.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> approvals/purchase --json',
    '<%= config.bin %> <%= command.id %> approvals --offline',
  ];

  static override args: {
    dir: Interfaces.Arg<string | undefined, Interfaces.CustomOptions>;
  } = {
    dir: Args.string({
      description:
        'An approval directory, or the approvals directory; defaults to approvals.dir.',
      required: false,
    }),
  };

  static override flags: {
    version: Interfaces.OptionFlag<number | undefined>;
    offline: Interfaces.BooleanFlag<boolean>;
    env: Interfaces.OptionFlag<string | undefined>;
  } = {
    version: Flags.integer({
      min: 1,
      exclusive: ['offline', 'env'],
      description:
        'Check one directory with this version’s stored personnel without importing it.',
    }),
    offline: Flags.boolean({
      default: false,
      description:
        'Check the package and its form fields without the application. Application roles and custom applicant fields require the application.',
    }),
    env: Flags.string({
      helpValue: 'name',
      description:
        'The environment file to check for missing values, as approvals.env.file names it (prod reads env.prod.json).',
    }),
  };

  public async run(): Promise<ApprovalCheckResult> {
    const { args, flags } = await this.parse(ApprovalFlowsCheck);
    const path = await import('node:path');
    const { checkApprovalPackageFully } =
      await import('../server/code/check.js');
    const { findApprovalDirectories, readApprovalPackage } =
      await import('../server/definitions/directory.js');

    if (flags.offline && args.dir === undefined)
      throw new CommandError('--offline needs the directory to check.', {
        code: 'INVALID_USAGE',
        exit: 2,
      });

    const { approvalExtensions } = await import('./extensions.ts');
    const extensions = flags.offline
      ? await approvalExtensions(this.rootDir)
      : [];
    const pageExtension = extensions.find((extension) => extension.checkPages);
    const { appDefaultLocale } = await import('./local.ts');
    const { isDevelopment } = await import('../server/settings/config.js');
    const { withStoredPeople } = await import('../server/definitions/env.js');
    const { ApprovalFlowsError } = await import('../server/errors.js');
    const check = async (
      directory: string,
      pagesFor:
        | ((
            pkg: import('../server/definitions/check.js').ApprovalPackage,
          ) => Promise<readonly ApprovalProblem[]>)
        | undefined,
      inspect: (
        pkg: import('../server/definitions/check.js').ApprovalPackage,
        canDeliver: boolean,
      ) => Promise<readonly ApprovalProblem[]>,
    ): Promise<ApprovalCheckEntry[]> => {
      const entries: ApprovalCheckEntry[] = [];
      const directories = await findApprovalDirectories(directory);
      if (
        flags.version !== undefined &&
        (directories.length !== 1 || directories[0] !== path.resolve(directory))
      )
        throw new CommandError('--version needs one approval directory.', {
          code: 'INVALID_USAGE',
          exit: 2,
        });
      const { readBuildManifest } =
        await import('../server/definitions/manifest.js');
      const { restoreHooks } = await import('../server/code/hooks.js');
      const manifest = await readBuildManifest(
        path.join(this.rootDir, 'approvals'),
      );
      for (const found of directories) {
        const pkg = await readApprovalPackage(found);
        restoreHooks(
          pkg.files,
          manifest?.approvals?.find((entry) => entry.key === pkg.key)
            ?.compiledHooks,
        );
        const pages = pagesFor ? await pagesFor(pkg) : [];
        const problems = await inspect(pkg, pages.length === 0);
        entries.push({
          key: pkg.key,
          directory: found,
          problems: [...problems, ...pages],
        });
      }
      return entries;
    };
    const envFile = flags.env;
    const offline = async () => {
      const defaultLocale = await appDefaultLocale(this.rootDir);
      return check(
        path.resolve(this.rootDir, args.dir!),
        pageExtension?.checkPages
          ? (pkg) => pageExtension.checkPages!(pkg, this.rootDir)
          : undefined,
        (pkg) =>
          checkApprovalPackageFully(pkg, {
            ...(defaultLocale ? { defaultLocale } : {}),
            ...(envFile === undefined ? {} : { envFile }),
            extensions,
          }),
      );
    };
    const approvals = flags.offline
      ? await offline()
      : await this.withApp(async ({ app }) => {
          const {
            approvalsConfigToken,
            approvalLocalSyncToken,
            approvalDefinitionsServiceToken,
            approvalManagementToken,
          } = await import('../server/tokens.js');
          const { loadCheckContext } =
            await import('../server/definitions/check-context.js');
          const { container } = app;
          if (!container.has(approvalLocalSyncToken))
            container.instance(approvalLocalSyncToken, true);
          await app.start();
          const config = container.resolve(approvalsConfigToken);
          const directory =
            args.dir === undefined
              ? config.dir
              : path.resolve(this.rootDir, args.dir);
          const context = await loadCheckContext(app as never);
          const pages = context.extensions?.find(
            (ext) => ext.runtime.uiCode?.problems,
          )?.runtime.uiCode?.problems;
          return check(
            directory,
            pages
              ? (pkg) => pages(pkg.key, Object.fromEntries(pkg.files))
              : undefined,
            async (pkg, canDeliver) => {
              const definitions = container.has(approvalDefinitionsServiceToken)
                ? container.resolve(approvalDefinitionsServiceToken)
                : undefined;
              if (
                flags.version === undefined &&
                canDeliver &&
                definitions &&
                config.import.enabled &&
                envFile === undefined &&
                isDevelopment(app.nodeEnv, this.rootDir)
              ) {
                const result = await definitions.importPackage(pkg, {
                  origin: { cli: 'check' },
                });
                return result.versionNo === undefined
                  ? result.problems
                  : withStoredPeople(result.problems, result.missingEnv);
              }
              if (
                envFile === undefined &&
                (flags.version !== undefined ||
                  (await definitions?.flow(pkg.key)))
              ) {
                try {
                  return await container
                    .resolve(approvalManagementToken)
                    .checkDirectory(pkg, flags.version);
                } catch (error) {
                  if (error instanceof ApprovalFlowsError)
                    throw new CommandError(error.message, {
                      code: error.code,
                      details: error.details,
                    });
                  throw error;
                }
              }
              return checkApprovalPackageFully(pkg, {
                ...context,
                ...(envFile === undefined ? {} : { envFile }),
              });
            },
          );
        });

    const all = approvals.flatMap((entry) => entry.problems);
    const result: ApprovalCheckResult = {
      approvals,
      errors: all.filter((problem) => problem.level === 'error').length,
      warnings: all.filter((problem) => problem.level === 'warning').length,
    };
    for (const entry of approvals) {
      this.log(
        `${entry.key}: ${entry.problems.length === 0 ? 'no problems' : `${entry.problems.length} problem(s)`}`,
      );
      for (const problem of entry.problems) this.log(format(entry, problem));
    }
    if (approvals.length === 0) this.log('No approvals found.');
    if (result.errors > 0)
      throw new CommandError(
        `${result.errors} error(s) and ${result.warnings} warning(s) in the approvals.`,
        {
          code: 'APPROVALS_CHECK_FAILED',
          details: result,
        },
      );
    return result;
  }
}
