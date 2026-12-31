import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Args, Flags, type Command, type Interfaces } from '@oclif/core';

import type { TestReport } from '../server/package-tests/runner.js';

/** What `approvals test` returns; with a failure it is the `details` of the error. */
export interface ApprovalTestResult {
  readonly approvals: readonly (TestReport & {
    readonly key: string;
    readonly directory: string;
  })[];
  readonly failed: number;
}

/**
 * `nocobase approvals test [dir]`: runs the JSON test cases of the approvals in a directory
 * (agent-and-dev.md section 5), each case on a throwaway SQLite engine, the same runner `approvals test run` uses
 * online. Uses the app only to resolve the registered signatures when a package has function substitutes. Test code (`*.test.ts(x)`) is listed as `localOnly`: run it
 * with the application's test runner.
 */
export default class ApprovalFlowsTest extends AppCommand {
  static override summary = "Run the approvals' test cases.";
  static override description =
    "Runs tests/**/*.test.json of each approval in the directory, each case on a throwaway SQLite database with the plugin's migrations, the test people of tests/fixtures/people.json and the approval imported and enabled. A failed or errored case, or an error in the test files, exits with code 1. Cases that need a browser or a later assertion are reported, not run.";

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> approvals/expense-claim --json',
    '<%= config.bin %> <%= command.id %> approvals --only large-amount --tag smoke',
  ];

  static override args: {
    dir: Interfaces.Arg<string | undefined, Interfaces.CustomOptions>;
  } = {
    dir: Args.string({
      description:
        'An approval directory, or the approvals directory; defaults to approvals/ in the application.',
      required: false,
    }),
  };

  static override flags: {
    only: Interfaces.OptionFlag<string | undefined>;
    tag: Interfaces.OptionFlag<string | undefined>;
  } = {
    only: Flags.string({
      description:
        'Only the case with this id: its path below tests/ without .test.json.',
    }),
    tag: Flags.string({ description: 'Only the cases with this tag.' }),
  };

  public async run(): Promise<ApprovalTestResult> {
    const { args, flags } = await this.parse(ApprovalFlowsTest);
    const path = await import('node:path');
    const { stat } = await import('node:fs/promises');
    const { findApprovalDirectories, readApprovalPackage } =
      await import('../server/definitions/directory.js');
    const { runPackageTests } =
      await import('../server/package-tests/runner.js');

    const dir =
      args.dir === undefined
        ? path.join(this.rootDir, 'approvals')
        : path.resolve(args.dir);
    if (
      !(await stat(dir).then(
        (info) => info.isDirectory(),
        () => false,
      ))
    )
      throw new CommandError(`No approvals directory at ${dir}.`, {
        code: 'INVALID_USAGE',
        exit: 2,
      });

    const { appDefaultLocale } = await import('./local.ts');
    const defaultLocale = await appDefaultLocale(this.rootDir);
    const { FUNCTIONS_FILE } =
      await import('../server/package-tests/hook-fixtures.js');
    const {
      approvalActionsToken,
      approvalFunctionsToken,
      approvalLocalSyncToken,
    } = await import('../server/tokens.js');
    const packages = await Promise.all(
      (await findApprovalDirectories(dir)).map(async (directory) => ({
        directory,
        pkg: await readApprovalPackage(directory),
      })),
    );
    const { approvalExtensions, readRegistrations, usesPluginScopes } =
      await import('./extensions.ts');
    const extensions = await approvalExtensions(this.rootDir);
    const pluginScopes = (
      await Promise.all(
        packages.map(({ pkg }) => usesPluginScopes(pkg, extensions)),
      )
    ).some(Boolean);
    const services = packages.some(
      ({ pkg }) =>
        pkg.files.has(FUNCTIONS_FILE) ||
        pkg.files.get('flow.json')?.includes('"extensions"'),
    )
      ? await this.withApp(async ({ app }) => {
          if (!app.container.has(approvalLocalSyncToken))
            app.container.instance(approvalLocalSyncToken, true);
          await app.start();
          return {
            userScopes: (await readRegistrations(app)).userScopes,
            functions: app.container.resolve(approvalFunctionsToken),
            actions: app.container.has(approvalActionsToken)
              ? app.container.resolve(approvalActionsToken)
              : undefined,
          };
        })
      : undefined;
    const userScopes = !pluginScopes
      ? undefined
      : (services?.userScopes ??
        (await this.withApp(({ app }) => readRegistrations(app))).userScopes);
    const approvals: ApprovalTestResult['approvals'][number][] = [];
    for (const { directory, pkg } of packages) {
      const report = await runPackageTests(pkg, {
        defaultLocale,
        functions: services?.functions,
        actions: services?.actions,
        userScopes,
        extensions,
        ...(flags.only === undefined ? {} : { only: flags.only }),
        ...(flags.tag === undefined ? {} : { tag: flags.tag }),
      });
      approvals.push({ key: pkg.key, directory, ...report });
      const { executed, notRun, summary } = report;
      this.log(
        `${pkg.key}: ${executed} executed (${summary.passed} passed, ${summary.failed} failed), ${notRun} not run (${summary.error} errors)`,
      );
      for (const problem of report.problems)
        this.log(
          `  ${problem.file}  ${problem.level} ${problem.code}: ${problem.message}`,
        );
      for (const result of report.cases) {
        const status =
          result.status === 'passed' || result.status === 'failed'
            ? result.status
            : `not run (${result.status})`;
        this.log(
          `  ${status} ${result.id}${result.failedStep === undefined ? '' : ` (step ${result.failedStep})`}${result.message ? `: ${result.message}` : ''}`,
        );
        if (result.expected !== undefined || result.actual !== undefined)
          this.log(
            `    expected: ${JSON.stringify(result.expected)}, actual: ${JSON.stringify(result.actual)}`,
          );
        if (result.nodePath?.length)
          this.log(`    node: ${result.nodePath.join(' / ')}`);
        for (const condition of result.conditions ?? [])
          this.log(
            `    ${condition.gate} / ${condition.branch} / ${condition.node}: ${condition.when ?? 'else'}`,
          );
      }
    }
    if (approvals.length === 0) this.log('No approvals found.');

    const failed = approvals.reduce(
      (sum, report) =>
        sum +
        report.summary.failed +
        report.summary.error +
        report.problems.filter((problem) => problem.level === 'error').length,
      0,
    );
    const result: ApprovalTestResult = { approvals, failed };
    if (failed > 0)
      throw new CommandError(
        `${failed} failed or errored test case(s) or test file error(s).`,
        {
          code: 'APPROVAL_TESTS_FAILED',
          details: result,
          suggestions: [
            'Fix failing cases and rerun pnpm nocobase approvals test.',
          ],
        },
      );
    return result;
  }
}
