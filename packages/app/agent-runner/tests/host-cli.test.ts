// Finding and installing code host CLIs (agent/host-cli.ts): the machine's official CLI first, the runner's copy next,
// otherwise the pinned release checked against its SHA-256, installed once however many calls want it.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  findHostCli,
  forgetHostToolProbes,
  HOST_CLI_RELEASES,
  HostCliUnavailableError,
  installHostCli,
  installTarget,
  managedBin,
  probeHostTools,
  redactHostToolError,
  type HostCliRelease,
} from '../src/agent/host-cli.ts';
import { HOST_TOOL_PLATFORMS } from '../src/protocol/index.ts';
import { removeDir, tempDir } from './helpers.ts';

const exec = promisify(execFile);

/** A CLI that answers `--version` with `answer`, and counts how often it was asked in `<file>.calls`. */
async function fakeCli(
  dir: string,
  name: string,
  answer: string,
): Promise<string> {
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, name);
  await writeFile(
    file,
    `#!/bin/sh\necho x >> '${file}.calls'\nprintf '%s\\n' '${answer}'\n`,
  );
  await chmod(file, 0o755);
  return file;
}

const calls = async (file: string): Promise<number> =>
  (await readFile(`${file}.calls`, 'utf8').catch(() => ''))
    .split('\n')
    .filter(Boolean).length;

describe('code host CLIs', () => {
  let root: string;
  let home: string;

  beforeEach(async () => {
    root = tempDir('nocobase-runner-host-cli-');
    home = path.join(root, 'home');
    await forgetHostToolProbes();
  });
  afterEach(() => removeDir(root));

  it('installs automatically on macOS and Linux for amd64 and arm64 only, with a checked release for each', () => {
    for (const [platform, arch] of [
      ['linux', 'x64'],
      ['linux', 'arm64'],
      ['darwin', 'x64'],
      ['darwin', 'arm64'],
    ] as const) {
      const target = installTarget(platform, arch)!;
      expect(target).toBe(`${platform}-${arch}`);
      for (const name of HOST_TOOL_PLATFORMS) {
        const { source } = HOST_CLI_RELEASES[name];
        if (source.kind === 'download')
          expect(source.assets[target].sha256).toMatch(/^[0-9a-f]{64}$/u);
      }
    }
    expect(installTarget('win32', 'x64')).toBeUndefined();
    expect(installTarget('linux', 'ia32')).toBeUndefined();
    // Gitea's CLI comes from Gitea's releases, not Graphite's npm package or `tea`.
    expect(HOST_CLI_RELEASES.gitea.source).toMatchObject({ kind: 'download' });
    expect(
      Object.values(
        (HOST_CLI_RELEASES.gitea.source as { assets: object }).assets,
      )[0],
    ).toMatchObject({
      url: expect.stringContaining(
        'https://gitea.com/gitea/cli/releases/download/',
      ),
    });
  });

  it("prefers the machine's official CLI, ignores another project's gt, and asks each binary --version only once", async () => {
    const system = path.join(root, 'system');
    const gh = await fakeCli(
      system,
      'gh',
      'gh version 2.90.1 (2026-01-01)\nhttps://github.com/cli/cli/releases/tag/v2.90.1',
    );
    const graphite = await fakeCli(system, 'gt', '1.4.3');
    const managedGt = managedBin(home, 'gitea');
    await mkdir(path.dirname(managedGt), { recursive: true });
    await writeFile(managedGt, '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    const first = await probeHostTools(home, system);
    expect(first.tools).toEqual([
      {
        platform: 'github',
        bin: 'gh',
        status: 'ready',
        source: 'system',
        version: '2.90.1',
      },
      { platform: 'gitlab', bin: 'glab', status: 'missing' },
      {
        platform: 'gitea',
        bin: 'gt',
        status: 'ready',
        source: 'managed',
        version: HOST_CLI_RELEASES.gitea.version,
      },
      { platform: 'gitee', bin: 'gitee', status: 'missing' },
    ]);
    expect(
      await findHostCli('gitea', { home, searchPath: system }),
    ).toMatchObject({ path: managedGt });
    // An official gt later on PATH, behind Graphite's, is the machine's own and comes before the runner's copy.
    const later = path.join(root, 'later');
    const officialGt = await fakeCli(
      later,
      'gt',
      'gt version 2.3.1\nhttps://gitea.com/gitea/cli',
    );
    expect(
      await findHostCli('gitea', {
        home,
        searchPath: [system, later].join(path.delimiter),
      }),
    ).toMatchObject({ path: officialGt, source: 'system', version: '2.3.1' });
    // Steady heartbeats start no process; "Detect again" asks again.
    await probeHostTools(home, system);
    expect([await calls(gh), await calls(graphite)]).toEqual([1, 1]);
    await forgetHostToolProbes();
    await probeHostTools(home, system);
    expect(await calls(gh)).toBe(2);
  });

  it('skips a CLI whose --version failed, even when it printed the official answer, and asks it again next time', async () => {
    const system = path.join(root, 'system');
    await mkdir(system, { recursive: true });
    // Its first `--version` prints the official answer on stderr and exits 1 (as a broken install would); it works
    // afterwards.
    const gh = path.join(system, 'gh');
    await writeFile(
      gh,
      `#!/bin/sh\nif [ ! -e '${gh}.once' ]; then : > '${gh}.once'; echo 'gh version 2.90.1' >&2; echo 'https://github.com/cli/cli' >&2; exit 1; fi\necho 'gh version 2.90.1'; echo 'https://github.com/cli/cli'\n`,
      { mode: 0o755 },
    );
    // The runner's copy is what both the heartbeat and the call use meanwhile.
    const managed = await fakeCli(
      path.dirname(managedBin(home, 'github')),
      'gh',
      'gh version 2.108.0 https://github.com/cli/cli',
    );
    expect(
      await findHostCli('github', { home, searchPath: system }),
    ).toMatchObject({ path: managed, source: 'managed' });
    expect(await installHostCli('github', { home, target: 'linux-x64' })).toBe(
      managed,
    );
    expect(
      await findHostCli('github', { home, searchPath: system }),
    ).toMatchObject({ path: gh, source: 'system', version: '2.90.1' });
  });

  it("installs the runner's copy again when it lost its execute permission, and says what to do when that fails", async () => {
    const body = Buffer.from(
      '#!/bin/sh\necho "gh version 9.9.9 https://github.com/cli/cli"\n',
    );
    const asset = {
      url: 'https://releases.test/gh',
      sha256: createHash('sha256').update(body).digest('hex'),
      kind: 'binary' as const,
    };
    // The pinned version, so the heartbeat looks at the same copy the call installs.
    const release: HostCliRelease = {
      ...HOST_CLI_RELEASES.github,
      source: {
        kind: 'download',
        assets: {
          'linux-x64': asset,
          'linux-arm64': asset,
          'darwin-x64': asset,
          'darwin-arm64': asset,
        },
      },
    };
    const releases = { ...HOST_CLI_RELEASES, github: release };
    const bin = managedBin(home, 'github', release);
    await mkdir(path.dirname(bin), { recursive: true });
    await writeFile(bin, body, { mode: 0o644 });
    const none = path.join(root, 'none');

    // Not executable: the heartbeat says missing, and the call does not hand it out.
    expect(
      (await probeHostTools(home, none)).tools.find(
        (tool) => tool.bin === 'gh',
      ),
    ).toMatchObject({ status: 'missing' });
    const failed = await installHostCli('github', {
      home,
      releases,
      target: 'linux-x64',
      fetch: (async () =>
        new Response('', { status: 503 })) as unknown as typeof fetch,
    }).catch((error: unknown) => error);
    expect(failed).toBeInstanceOf(HostCliUnavailableError);
    expect(
      (await probeHostTools(home, none)).tools.find(
        (tool) => tool.bin === 'gh',
      ),
    ).toMatchObject({
      status: 'failed',
      error: expect.stringContaining('503'),
    });

    let downloads = 0;
    const installed = await installHostCli('github', {
      home,
      releases,
      target: 'linux-x64',
      fetch: (async () => {
        downloads += 1;
        return new Response(body);
      }) as unknown as typeof fetch,
    });
    expect([installed, downloads]).toEqual([bin, 1]);
    expect((await exec(installed, ['--version'])).stdout).toContain('9.9.9');
  });

  it('installs once for concurrent calls, checks the SHA-256, records a failure and clears it on success', async () => {
    const body = Buffer.from('#!/bin/sh\necho "glab 9.9.9 (test)"\n');
    const sha256 = createHash('sha256').update(body).digest('hex');
    const asset = {
      url: 'https://releases.test/glab',
      sha256,
      kind: 'binary' as const,
    };
    const release: HostCliRelease = {
      ...HOST_CLI_RELEASES.gitlab,
      version: '9.9.9',
      source: {
        kind: 'download',
        assets: {
          'linux-x64': asset,
          'linux-arm64': asset,
          'darwin-x64': asset,
          'darwin-arm64': asset,
        },
      },
    };
    const releases = { ...HOST_CLI_RELEASES, gitlab: release };
    let downloads = 0;
    let bytes = Buffer.from('tampered');
    const fetchStub = (async () => {
      downloads += 1;
      await new Promise((resolve) => setTimeout(resolve, 50));
      return new Response(bytes);
    }) as unknown as typeof fetch;
    const options = {
      home,
      releases,
      fetch: fetchStub,
      target: 'linux-x64' as const,
      lockTimeoutMs: 10_000,
    };

    const failed = await installHostCli('gitlab', options).catch(
      (error: unknown) => error,
    );
    expect(failed).toBeInstanceOf(HostCliUnavailableError);
    expect(String((failed as Error).message)).toContain(
      'does not match its published SHA-256',
    );
    const reported = (
      await probeHostTools(home, path.join(root, 'none'))
    ).tools.find((tool) => tool.bin === 'glab');
    expect(reported).toMatchObject({
      status: 'failed',
      error: expect.stringContaining('SHA-256'),
    });

    bytes = body;
    downloads = 0;
    const [one, two, three] = await Promise.all([
      installHostCli('gitlab', options),
      installHostCli('gitlab', options),
      installHostCli('gitlab', options),
    ]);
    expect(downloads).toBe(1);
    expect(new Set([one, two, three])).toEqual(
      new Set([managedBin(home, 'gitlab', release)]),
    );
    expect((await exec(one, ['--version'])).stdout).toContain('glab 9.9.9');
    expect(
      existsSync(path.join(home, 'host-tools', 'gitlab', 'failure.json')),
    ).toBe(false);
    // No temporary directory is left beside the installation.
    expect(
      (
        await import('node:fs/promises').then(({ readdir }) =>
          readdir(path.join(home, 'host-tools', 'gitlab')),
        )
      ).sort(),
    ).toEqual(['9.9.9']);
  });

  it('refuses to install where it does not support the system, without downloading', async () => {
    let downloads = 0;
    const error = await installHostCli('github', {
      home,
      target: undefined,
      fetch: (async () => {
        downloads += 1;
        return new Response('');
      }) as unknown as typeof fetch,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HostCliUnavailableError);
    expect(downloads).toBe(0);
    // A call that failed this way is reported as failed, not as merely missing.
    expect(
      (await probeHostTools(home, path.join(root, 'none'))).tools.find(
        (tool) => tool.bin === 'gh',
      ),
    ).toMatchObject({
      status: 'failed',
      error: expect.stringContaining('does not install gh automatically'),
    });
  });

  it('reports a failed package manager without its command line or any path of this machine', async () => {
    const error = await installHostCli('gitee', {
      home,
      target: 'linux-x64',
      npm: async () => {
        throw new Error(
          `Command failed: /opt/node/bin/node /opt/npm/pnpm.cjs add @gitee/gitee-cli@0.3.4 --ignore-workspace\n ERR_PNPM_FETCH_404 GET https://registry.npmjs.org/@gitee%2Fgitee-cli: Not Found - 404 (cache ${root}/store, C:\\Users\\me\\AppData)`,
        );
      },
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HostCliUnavailableError);
    const reported = (
      await probeHostTools(home, path.join(root, 'none'))
    ).tools.find((tool) => tool.bin === 'gitee');
    expect(reported).toMatchObject({ status: 'failed' });
    const text = JSON.stringify(reported);
    for (const local of ['/opt/node', '/opt/npm', 'pnpm.cjs', root, 'Users'])
      expect(text).not.toContain(local);
    expect(text).toContain('ERR_PNPM_FETCH_404');
    expect(text).toContain('https://registry.npmjs.org/@gitee%2Fgitee-cli');
  });

  it('keeps reported reasons free of secrets, credentials in URLs and home directories, and bounded', () => {
    const reason = redactHostToolError(
      `fetch https://user:ghp_${'a'.repeat(36)}@proxy.test failed in ${root}/home/host-tools\n${'x'.repeat(400)}`,
      `${root}/home`,
    );
    expect(reason).not.toContain('ghp_');
    expect(reason).not.toContain('user:');
    expect(reason).not.toContain(root);
    expect(reason).not.toContain('\n');
    expect(reason.length).toBeLessThanOrEqual(300);
  });
});
