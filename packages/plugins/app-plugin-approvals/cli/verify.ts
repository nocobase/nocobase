import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Args, type Interfaces } from '@oclif/core';
import type { ApprovalBuildResult } from './build.ts';

export default class ApprovalFlowsVerify extends AppCommand {
  static override description =
    'Check delivered files, compiled hooks and manifest hashes against the application sources. The extracted directory defaults to dist/approvals.';
  static override examples: string[] = [
    'pnpm nocobase approvals verify ./dist/approvals',
  ];
  static override summary =
    'Compare approvals from an extracted deployment archive with this checkout and the build manifest.';
  static override args: {
    dir: Interfaces.Arg<string | undefined, Interfaces.CustomOptions>;
  } = {
    dir: Args.string({
      description:
        'The dist/approvals directory extracted from the final archive.',
    }),
  };

  public async run(): Promise<ApprovalBuildResult> {
    const { args } = await this.parse(ApprovalFlowsVerify);
    const path = await import('node:path');
    const { findApprovalDirectories, readApprovalPackage } =
      await import('../server/definitions/directory.js');
    const { readBuildManifest, indexApprovals, packageHash } =
      await import('../server/definitions/manifest.js');
    const { checkApprovalPackage } =
      await import('../server/definitions/check.js');
    const { approvalExtensions, readRegistrations, usesPluginScopes } =
      await import('./extensions.ts');
    const { appDefaultLocale, gitCommit } = await import('./local.ts');
    const out =
      args.dir === undefined
        ? path.join(this.rootDir, 'dist', 'approvals')
        : path.resolve(args.dir);
    const source = path.join(this.rootDir, 'approvals');
    const expected = await findApprovalDirectories(source);
    if (!expected.length)
      throw new CommandError(
        'No approval sources found in approvals/. Check the release checkout.',
        { code: 'APPROVALS_SOURCE_MISSING' },
      );
    const manifest = await readBuildManifest(out).catch(() => undefined);
    if (!manifest?.approvals || !manifest.builtAt)
      throw new CommandError(
        'Missing or invalid dist/approvals/manifest.json. Register @nocobase/app-plugin-approvals in cli/plugins.ts and rebuild.',
        { code: 'APPROVALS_MANIFEST_INVALID' },
      );
    const commit = await gitCommit(this.rootDir);
    const problems: string[] = [];
    if (commit && commit !== manifest.commit)
      problems.push('The manifest commit does not match HEAD.');
    const extensions = await approvalExtensions(this.rootDir);
    const defaultLocale = await appDefaultLocale(this.rootDir);
    const invalid = [];
    let userScopes: import('./extensions.ts').ApprovalRegistrations['userScopes'];
    const declared = indexApprovals(manifest.approvals);
    const delivered = await findApprovalDirectories(out);
    const actual = new Map(delivered.map((dir) => [path.basename(dir), dir]));
    const approvals = [];
    for (const directory of expected) {
      const pkg = await readApprovalPackage(directory);
      const { key } = pkg;
      const hash = packageHash(pkg);
      const { isHookFile, restoreHooks } =
        await import('../server/code/hooks.js');
      if (
        [...pkg.files.keys()].some(isHookFile) &&
        !restoreHooks(
          pkg.files,
          manifest.approvals.find((entry) => entry.key === key)?.compiledHooks,
        )
      )
        problems.push(key + ': missing or invalid compiled hooks.');
      approvals.push({ key, hash });
      if (declared.get(key) !== hash)
        problems.push(
          key + ': missing, duplicate or mismatched manifest entry.',
        );
      const built = actual.get(key);
      const deliveredPackage = built && (await readApprovalPackage(built));
      if (!deliveredPackage || packageHash(deliveredPackage) !== hash)
        problems.push(key + ': missing or changed definition in the archive.');
      else {
        // Inspect the extracted data without executing archive code. Environment files are outside the hash.
        if (
          !userScopes &&
          (await usesPluginScopes(deliveredPackage, extensions))
        )
          ({ userScopes } = await this.withApp(({ app }) =>
            readRegistrations(app),
          ));
        const errors = checkApprovalPackage(deliveredPackage, {
          ...(defaultLocale ? { defaultLocale } : {}),
          ...(userScopes ? { userScopes } : {}),
          extensions,
        }).filter((p) => p.level === 'error');
        if (errors.length) invalid.push({ key, problems: errors });
      }
      declared.delete(key);
      actual.delete(key);
    }
    for (const key of new Set([...declared.keys(), ...actual.keys()]))
      problems.push(key + ': unexpected approval.');
    if (problems.length)
      throw new CommandError(problems.join(' '), {
        code: 'APPROVALS_BUILD_MISMATCH',
        details: { problems, commit, manifestCommit: manifest.commit ?? null },
      });
    if (invalid.length)
      throw new CommandError('Invalid approval definitions in the archive.', {
        code: 'APPROVALS_CHECK_FAILED',
        details: { approvals: invalid },
      });
    this.log(
      `Verified ${approvals.length} approval(s). ${commit ?? 'Git unavailable. Compare the release hashes.'}`,
    );
    return { out, approvals, commit };
  }
}
