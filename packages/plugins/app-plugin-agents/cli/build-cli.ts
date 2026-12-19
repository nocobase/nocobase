import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { AppCommand } from '@nocobase/app-cli';
import { Flags } from '@oclif/core';
import type { Interfaces } from '@oclif/core';

const EXACT_VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const RUNNER_NPM_METADATA_FILE = 'runner-npm.json';

function findInstalledPackageManifest(
  startDir: string,
  packageName: string,
): string | undefined {
  let current = path.resolve(startDir);
  const parts = packageName.split('/');
  for (;;) {
    const candidate = path.join(
      current,
      'node_modules',
      ...parts,
      'package.json',
    );
    if (existsSync(candidate)) return candidate;
    const parent = path.dirname(current);
    if (parent === current) return undefined;
    current = parent;
  }
}

export interface BuildCliResult {
  readonly built: boolean;
  readonly skippedReason?: string;
  readonly out?: string;
  readonly runnerNpmVersion?: string;
}

/**
 * Records the installed `@nocobase/agent-runner` version into `<out>/runner-npm.json` so production deployments
 * (whose `dist/node_modules` omit `devDependencies`) still pin the matching npm runner automatically unless
 * overridden by `agents.dist.npm` or a runner tarball.
 */
export function recordInstalledRunnerNpm(
  rootDir: string,
  outDir: string,
): string | undefined {
  const manifestPath = path.join(rootDir, 'package.json');
  if (!existsSync(manifestPath)) return undefined;
  const runnerManifest = findInstalledPackageManifest(
    rootDir,
    '@nocobase/agent-runner',
  );
  if (!runnerManifest) return undefined;
  try {
    const pkg = JSON.parse(readFileSync(runnerManifest, 'utf8')) as {
      version?: unknown;
    };
    if (
      typeof pkg.version !== 'string' ||
      !EXACT_VERSION_PATTERN.test(pkg.version)
    )
      return undefined;
    const resolvedOut = path.resolve(rootDir, outDir);
    mkdirSync(resolvedOut, { recursive: true });
    writeFileSync(
      path.join(resolvedOut, RUNNER_NPM_METADATA_FILE),
      `${JSON.stringify({ package: '@nocobase/agent-runner', version: pkg.version }, null, 2)}\n`,
    );
    return pkg.version;
  } catch {
    return undefined;
  }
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
    const runnerNpmVersion = recordInstalledRunnerNpm(this.rootDir, flags.out);

    if (process.env.NOCOBASE_SKIP_CLI_BUILD === '1') {
      this.log(
        'Skipped application CLI build because NOCOBASE_SKIP_CLI_BUILD=1.',
      );
      return {
        built: false,
        skippedReason: 'env',
        ...(runnerNpmVersion ? { runnerNpmVersion } : {}),
      };
    }

    const manifestPath = path.join(this.rootDir, 'package.json');
    if (!existsSync(manifestPath)) {
      return {
        built: false,
        skippedReason: 'no-manifest',
        ...(runnerNpmVersion ? { runnerNpmVersion } : {}),
      };
    }

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      nocobase?: { cli?: { bin?: unknown } };
    };
    const bin = manifest.nocobase?.cli?.bin;
    if (typeof bin !== 'string' || bin.trim() === '') {
      return {
        built: false,
        skippedReason: 'no-cli-brand',
        ...(runnerNpmVersion ? { runnerNpmVersion } : {}),
      };
    }

    try {
      createRequire(manifestPath).resolve(
        '@nocobase/app-cli-client/package.json',
      );
    } catch {
      this.log(
        'Skipped application CLI build because @nocobase/app-cli-client is not installed.',
      );
      return {
        built: false,
        skippedReason: 'no-cli-client',
        ...(runnerNpmVersion ? { runnerNpmVersion } : {}),
      };
    }

    const isWindows = process.platform === 'win32';
    const result = spawnSync(
      isWindows ? 'pnpm.cmd' : 'pnpm',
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
        ...(isWindows ? { shell: true } : {}),
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0)
      this.error(
        `Failed to build the application CLI (${bin}) into ${flags.out}.`,
        { exit: result.status ?? 1 },
      );

    return {
      built: true,
      out: flags.out,
      ...(runnerNpmVersion ? { runnerNpmVersion } : {}),
    };
  }
}
