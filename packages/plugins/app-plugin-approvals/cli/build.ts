import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

import type { ApprovalCheckEntry } from './check.ts';

/** What `approvals build` returns. */
export interface ApprovalBuildResult {
  /** Where the approvals were copied; null when there was no approvals directory. */
  readonly out: string | null;
  readonly approvals: readonly {
    readonly key: string;
    readonly hash: string;
  }[];
  readonly commit: string | null;
}

/**
 * `nocobase approvals build`: the build step of an application's approvals (versioning.md section 2,
 * agent-and-dev.md section 4.5). Checks every approval offline, fails the build on an error, then copies the approvals
 * directory into `dist/approvals/` with a `manifest.json` of each approval's content hash and the commit it was built
 * from, which the import at startup records as the version's origin. Registered as a build hook, so an application
 * with the plugin runs it on `pnpm build`.
 */
export default class ApprovalFlowsBuild extends AppCommand {
  static override summary = 'Check the approvals and copy them into the build.';
  static override description =
    "Checks each approval in the approvals directory against registered function signatures without starting services, and stops on an error. Then replaces dist/approvals with a copy of the directory and writes dist/approvals/manifest.json with each approval's content hash, the commit and the build time. Without an approvals directory there is nothing to do.";

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --dir approvals --out dist/approvals --json',
  ];

  static override flags: {
    dir: Interfaces.OptionFlag<string | undefined>;
    out: Interfaces.OptionFlag<string | undefined>;
  } = {
    dir: Flags.string({
      description:
        'The approvals directory; defaults to approvals/ in the application.',
    }),
    out: Flags.string({
      description:
        'Where to copy it; defaults to dist/approvals/ in the application.',
    }),
  };

  public async run(): Promise<ApprovalBuildResult> {
    const { flags } = await this.parse(ApprovalFlowsBuild);
    const path = await import('node:path');
    const { cp, mkdir, rm, stat, writeFile } = await import('node:fs/promises');
    const { checkApprovalPackageFully } =
      await import('../server/code/check.js');
    const { findApprovalDirectories, readApprovalPackage } =
      await import('../server/definitions/directory.js');
    const { packageHash } = await import('../server/definitions/manifest.js');

    const { appDefaultLocale, gitCommit } = await import('./local.ts');
    const defaultLocale = await appDefaultLocale(this.rootDir);
    const dir = path.resolve(this.rootDir, flags.dir ?? 'approvals');
    const out = path.resolve(this.rootDir, flags.out ?? 'dist/approvals');
    const exists = await stat(dir).then(
      (info) => info.isDirectory(),
      () => false,
    );
    if (!exists) {
      this.log(`No approvals directory at ${dir}; nothing to build.`);
      return { out: null, approvals: [], commit: null };
    }

    const { approvalExtensions } = await import('./extensions.ts');
    const extensions = await approvalExtensions(this.rootDir);
    const pageExtension = extensions.find((extension) => extension.checkPages);
    const checked: ApprovalCheckEntry[] = [];
    const { isHookFile, compiledHooks } =
      await import('../server/code/hooks.js');
    let functions: import('../server/definitions/check.js').ApprovalCheckContext['functions'];
    const approvals: { key: string; hash: string; compiledHooks?: string }[] =
      [];
    for (const directory of await findApprovalDirectories(dir)) {
      const pkg = await readApprovalPackage(directory);
      if (!functions && [...pkg.files.keys()].some(isHookFile)) {
        const { approvalFunctionsToken } = await import('../server/tokens.js');
        functions = await this.withApp(async ({ app }) => {
          app.registerProviders();
          return app.container.resolve(approvalFunctionsToken).list();
        });
      }
      checked.push({
        key: pkg.key,
        directory,
        problems: [
          ...(await checkApprovalPackageFully(pkg, {
            ...(defaultLocale ? { defaultLocale } : {}),
            extensions,
            ...(functions ? { functions } : {}),
          })),
          ...(pageExtension?.checkPages
            ? await pageExtension.checkPages(pkg, this.rootDir)
            : []),
        ],
      });
      const artifact = compiledHooks(pkg.files);
      approvals.push({
        ...(artifact ? { compiledHooks: artifact } : {}),
        key: pkg.key,
        hash: packageHash(pkg),
      });
    }
    const errors = checked.flatMap((entry) =>
      entry.problems.filter((problem) => problem.level === 'error'),
    );
    if (errors.length > 0) {
      for (const entry of checked)
        for (const problem of entry.problems.filter((p) => p.level === 'error'))
          this.log(
            `  ${entry.key}/${[problem.file, problem.line].filter((part) => part !== undefined).join(':')}  ${problem.code}: ${problem.message}`,
          );
      throw new CommandError(
        `${errors.length} error(s) in the approvals: the build stops.`,
        {
          code: 'APPROVALS_CHECK_FAILED',
          details: {
            approvals: checked,
            errors: errors.length,
            warnings:
              checked.flatMap((entry) => entry.problems).length - errors.length,
          },
        },
      );
    }

    const commit = await gitCommit(this.rootDir);

    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });
    await cp(dir, out, {
      recursive: true,
      // The sync record and other dot files are the developer's, not the build's.
      filter: (source) => {
        const name = path.basename(source);
        return (
          source === dir || (!name.startsWith('.') && name !== 'node_modules')
        );
      },
    });
    await writeFile(
      path.join(out, 'manifest.json'),
      `${JSON.stringify(
        {
          approvals,
          ...(commit ? { commit } : {}),
          builtAt: new Date().toISOString(),
        },
        null,
        2,
      )}\n`,
    );
    this.log(
      `Copied ${approvals.length} approval(s) to ${path.relative(this.rootDir, out) || out}.`,
    );
    return {
      out,
      approvals: approvals.map(({ key, hash }) => ({ key, hash })),
      commit,
    };
  }
}
