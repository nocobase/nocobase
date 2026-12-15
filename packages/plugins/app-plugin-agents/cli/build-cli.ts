import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { AppCommand } from '@nocobase/app-cli';
import { Flags } from '@oclif/core';
import type { Interfaces } from '@oclif/core';

export interface BuildCliResult {
  readonly built: boolean;
  readonly skippedReason?: string;
  readonly out?: string;
}

/**
 * Builds the application's universal CLI tarball into `dist/runners` during `pnpm build` (`afterServerBuild` hook).
 * Skips cleanly when `NOCOBASE_SKIP_CLI_BUILD=1`, when `package.json` declares no `nocobase.cli`, or when
 * `@nocobase/app-cli-client` is not installed.
 */
export default class BuildCli extends AppCommand {
  static override summary =
    "Build the application's universal CLI tarball when nocobase.cli is configured.";
  static override hidden = true;
  static override flags: {
    out: Interfaces.OptionFlag<string>;
  } = {
    out: Flags.string({
      default: 'dist/runners',
      description: 'Directory to write the built CLI channel into.',
    }),
  };

  public async run(): Promise<BuildCliResult> {
    const { flags } = await this.parse(BuildCli);
    if (process.env.NOCOBASE_SKIP_CLI_BUILD === '1') {
      this.log(
        'Skipped application CLI build because NOCOBASE_SKIP_CLI_BUILD=1.',
      );
      return { built: false, skippedReason: 'env' };
    }

    const manifestPath = path.join(this.rootDir, 'package.json');
    if (!existsSync(manifestPath)) {
      return { built: false, skippedReason: 'no-manifest' };
    }

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      nocobase?: { cli?: { bin?: unknown } };
    };
    const bin = manifest.nocobase?.cli?.bin;
    if (typeof bin !== 'string' || bin.trim() === '') {
      return { built: false, skippedReason: 'no-cli-brand' };
    }

    try {
      createRequire(manifestPath).resolve(
        '@nocobase/app-cli-client/package.json',
      );
    } catch {
      this.log(
        'Skipped application CLI build because @nocobase/app-cli-client is not installed.',
      );
      return { built: false, skippedReason: 'no-cli-client' };
    }

    const result = spawnSync(
      'pnpm',
      [
        'exec',
        'nocobase',
        'cli',
        'build',
        '--universal',
        '--skip-build',
        '--out',
        flags.out,
      ],
      {
        cwd: this.rootDir,
        env: process.env,
        stdio: 'inherit',
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0)
      this.error(
        `Failed to build the application CLI (${bin}) into ${flags.out}.`,
        { exit: result.status ?? 1 },
      );

    return { built: true, out: flags.out };
  }
}
