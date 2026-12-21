// `nocobase-runner host-tools install <platform>…`: installs a code host's official CLI into the runner's own directory
// ahead of the first run that calls it (agent/host-cli.ts), the same way a run would on its first call. A CLI the
// machine already has on PATH is used as it is.
import { Args, type Interfaces } from '@oclif/core';

import {
  findHostCli,
  HOST_CLI_RELEASES,
  HostCliUnavailableError,
  installHostCli,
  useEnvironmentProxy,
} from '../agent/host-cli.ts';
import { RunnerCommand, UsageError } from '../lib/command.ts';
import {
  EXIT_CODES,
  HOST_TOOL_PLATFORMS,
  type HostToolPlatform,
} from '../protocol/index.ts';

interface Installed {
  platform: HostToolPlatform;
  bin: string;
  source: 'system' | 'managed';
  version?: string;
}

export class HostToolsInstall extends RunnerCommand {
  static override summary: string =
    "Install code hosts' official CLIs (gh, glab, gt, gitee) for the runs of this runner.";
  static override description: string =
    "Installs each platform's pinned release into the runner's directory, without sudo and without changing the " +
    "system PATH, after checking its SHA-256 (Gitee's with the runner's pnpm). A CLI already installed on this " +
    'machine is used as it is. Runs install a missing CLI on its first call anyway; install ahead here, or by hand, ' +
    'when this machine reaches the internet only through you. Platforms: github (gh), gitlab (glab), gitea (gt), gitee.';
  static override strict = false;
  static override args: { platform: Interfaces.Arg<string> } = {
    platform: Args.string({
      description: 'github, gitlab, gitea or gitee; several may follow.',
      required: true,
      options: [...HOST_TOOL_PLATFORMS],
    }),
  };

  async run(): Promise<{ installed: Installed[] }> {
    const { argv } = await this.parse(HostToolsInstall);
    const platforms = [...new Set(argv as string[])].map((name) => {
      const platform = HOST_TOOL_PLATFORMS.find((known) => known === name);
      if (platform === undefined)
        throw new UsageError(
          `Unknown platform ${name}; use ${HOST_TOOL_PLATFORMS.join(', ')}.`,
        );
      return platform;
    });
    useEnvironmentProxy();
    const installed: Installed[] = [];
    for (const platform of platforms) {
      const release = HOST_CLI_RELEASES[platform];
      let found = await findHostCli(platform, { home: this.paths.home });
      if (found === undefined) {
        this.log(`Installing ${release.name} ${release.version}…`);
        try {
          await installHostCli(platform, {
            home: this.paths.home,
            log: () => undefined,
          });
        } catch (error) {
          throw error instanceof HostCliUnavailableError
            ? new UsageError(
                `${release.bin} could not be installed: ${error.message}. Install it by hand: ${release.docs}`,
                EXIT_CODES.general,
              )
            : error;
        }
        found = await findHostCli(platform, { home: this.paths.home });
      }
      if (found === undefined) continue;
      installed.push({
        platform,
        bin: release.bin,
        source: found.source,
        ...(found.version ? { version: found.version } : {}),
      });
      this.log(
        `${release.bin.padEnd(6)} ${found.source === 'system' ? 'installed on this machine' : "installed in the runner's directory"}${found.version ? ` (${found.version})` : ''}`,
      );
    }
    return { installed };
  }
}
