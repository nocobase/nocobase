// `<bin> update` for a CLI installed alone, and the hint that a newer one is served, against a fake server.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

import { HEADERS } from '@nocobase/agent-protocol';

import { appCliConfigOf, readAppCliPackage } from '../src/brand.ts';
import { detectInstallation } from '../src/install.ts';
import {
  installSkills,
  skillsEnvironment,
  type SkillsEnvironment,
} from '../src/skills.ts';
import {
  HINT_INTERVAL_MS,
  updateCli,
  updateEnvironment,
  updateHint,
  type UpdateEnvironment,
} from '../src/update.ts';
import { removeDir, tempDir } from './helpers.ts';

const scratch = tempDir('app-cli-client-update-');
afterAll(() => removeDir(scratch));

const target = 'linux-x64';
const bin = 'acme';
const session = {
  server: 'https://acme.example.com/app',
  headers: { [HEADERS.apiKey]: 'key-1' },
};

function tarball(version: string): Uint8Array {
  const staging = path.join(scratch, `staging-${version}`);
  mkdirSync(path.join(staging, 'acme', 'bin'), { recursive: true });
  mkdirSync(path.join(staging, 'acme', 'skills/nb-studio-cli'), {
    recursive: true,
  });
  writeFileSync(
    path.join(staging, 'acme', 'skills/nb-studio-cli/SKILL.md'),
    `instructions ${version}`,
  );
  const bin = path.join(staging, 'acme', 'bin', 'acme');
  writeFileSync(bin, `#!/bin/sh\necho acme ${version}\n`);
  chmodSync(bin, 0o755);
  const file = path.join(staging, 'out.tar.gz');
  execFileSync('tar', ['-czf', file, '-C', staging, 'acme']);
  return new Uint8Array(readFileSync(file));
}

/** A server serving `version`, which records the requests it gets. */
function fakeServer(version: string, requireKey = true) {
  const bytes = tarball(version);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const requests: { url: string; key: string | null }[] = [];
  const file = `/api/agents/dist/products/acme/versions/${version}/files/acme-v${version}-${target}.tar.gz`;
  const fetcher = (async (input: URL | RequestInfo, init?: RequestInit) => {
    const url = new URL(String(input));
    const key = new Headers(init?.headers).get(HEADERS.apiKey);
    requests.push({ url: url.pathname, key });
    if (requireKey && key !== 'key-1')
      return Response.json(
        { error: { reason: 'UNAUTHORIZED', message: 'Sign in.' } },
        { status: 401 },
      );
    if (url.pathname === `/app/api/agents/dist/products/acme/targets/${target}`)
      return Response.json({
        data: {
          product: 'acme',
          version,
          target,
          url: file,
          sha256,
          size: bytes.length,
          channel: 'stable',
        },
      });
    if (url.pathname === `/app${file}`) return new Response(bytes);
    return new Response('not found', { status: 404 });
  }) as typeof fetch;
  return { fetch: fetcher, requests };
}

/** A CLI installed alone at `version`, as the install script leaves it. */
function installCli(name: string, version: string, mode = 'cli') {
  const prefix = path.join(scratch, name);
  const dir = path.join(prefix, 'versions', version);
  mkdirSync(path.join(dir, 'bin'), { recursive: true });
  writeFileSync(path.join(dir, 'bin', 'acme'), '#!/bin/sh\n');
  symlinkSync(path.join('versions', version), path.join(prefix, 'current'));
  writeFileSync(
    path.join(prefix, 'install.json'),
    JSON.stringify({ prefix, binLink: '/x/acme', mode }),
  );
  return { prefix, installation: detectInstallation(dir) };
}

describe('<bin> update', () => {
  it('uses public distribution with the original update API and no download credential', async () => {
    const { prefix, installation } = installCli('public-api', '0.1.0');
    const server = fakeServer('0.2.0', false);
    const result = await updateCli(
      { server: session.server, headers: {} },
      {
        bin,
        running: '0.1.0',
        installation,
        target,
        fetch: server.fetch,
      },
      {},
    );
    expect(result.updated).toBe(true);
    expect(readlinkSync(path.join(prefix, 'current'))).toBe('versions/0.2.0');
    expect(server.requests).toHaveLength(2);
    expect(server.requests.every((request) => request.key === null)).toBe(true);
  });

  it('keeps the CLI upgrade successful while leaving all overlapping registered copies untouched', async () => {
    const { prefix, installation } = installCli('overlapping-skills', '0.1.0');
    const packageRoot = path.join(prefix, 'versions/0.1.0');
    mkdirSync(path.join(packageRoot, 'skills/nb-studio-cli'), {
      recursive: true,
    });
    writeFileSync(
      path.join(packageRoot, 'skills/nb-studio-cli/SKILL.md'),
      'old instructions',
    );
    const skills: SkillsEnvironment = {
      packageRoot,
      cliVersion: '0.1.0',
      bin,
      stateHome: path.join(prefix, 'state'),
      home: path.join(prefix, 'home'),
      env: { PATH: '' },
    };
    await installSkills(skills, ['codex']);
    const parent = path.join(skills.home!, '.agents/skills/nb-studio-cli');
    const child = path.join(parent, 'claude-config/skills/nb-studio-cli');
    mkdirSync(child, { recursive: true });
    writeFileSync(path.join(child, 'SKILL.md'), 'child instructions');
    const file = path.join(skills.stateHome, 'skills.json');
    const registry = JSON.parse(readFileSync(file, 'utf8'));
    registry.targets.push({
      skill: 'nb-studio-cli',
      tool: 'claude',
      path: child,
      hash: 'child-hash',
      cliVersion: '0.0.1',
    });
    writeFileSync(file, JSON.stringify(registry));
    const before = readFileSync(file, 'utf8');
    const result = await updateCli(
      session,
      {
        bin,
        running: '0.1.0',
        installation,
        target,
        skills,
        fetch: fakeServer('0.2.0').fetch,
      },
      {},
    );
    expect(result.updated).toBe(true);
    expect(readlinkSync(path.join(prefix, 'current'))).toBe('versions/0.2.0');
    expect(result.skills?.targets.map((target) => target.action)).toEqual([
      'failed',
      'failed',
    ]);
    expect(result.skills?.warnings).toHaveLength(2);
    expect(result.skills?.warnings.join('')).toContain('contain one another');
    expect(readFileSync(path.join(parent, 'SKILL.md'), 'utf8')).toBe(
      'old instructions',
    );
    expect(readFileSync(path.join(child, 'SKILL.md'), 'utf8')).toBe(
      'child instructions',
    );
    expect(readFileSync(file, 'utf8')).toBe(before);
  });

  it('syncs from the newly activated tarball and preserves the CLI upgrade and old Skill on a sync failure', async () => {
    for (const fail of [false, true]) {
      const { prefix, installation } = installCli(`skills-${fail}`, '0.1.0');
      const packageRoot = path.join(prefix, 'versions/0.1.0');
      mkdirSync(path.join(packageRoot, 'skills/nb-studio-cli'), {
        recursive: true,
      });
      writeFileSync(
        path.join(packageRoot, 'skills/nb-studio-cli/SKILL.md'),
        'old instructions',
      );
      const skills: SkillsEnvironment = {
        packageRoot,
        cliVersion: '0.1.0',
        bin,
        stateHome: path.join(prefix, 'state'),
        home: path.join(prefix, 'home'),
        env: { PATH: '' },
      };
      await installSkills(skills, ['codex']);
      const destination = path.join(
        skills.home!,
        '.agents/skills/nb-studio-cli',
      );
      const other = path.join(skills.home!, '.agents/skills/my-own-skill');
      mkdirSync(other);
      writeFileSync(path.join(other, 'SKILL.md'), 'preserve');
      // An unsafe destination fails the Skill sync without invalidating the activated CLI.
      if (fail) {
        const previous = `${destination}-previous`;
        renameSync(destination, previous);
        symlinkSync(previous, destination);
      }
      const server = fakeServer('0.2.0');
      const environment: UpdateEnvironment = {
        bin,
        running: '0.1.0',
        installation,
        target,
        skills,
        fetch: server.fetch,
      };
      expect(
        (await updateCli(session, environment, { check: true })).skills,
      ).toBeUndefined();
      expect(readFileSync(path.join(destination, 'SKILL.md'), 'utf8')).toBe(
        'old instructions',
      );
      const result = await updateCli(session, environment, {});
      expect(result.updated).toBe(true);
      expect(readlinkSync(path.join(prefix, 'current'))).toBe('versions/0.2.0');
      expect(result.skills?.targets[0]?.action).toBe(
        fail ? 'failed' : 'updated',
      );
      expect(result.skills?.warnings.length).toBe(fail ? 1 : 0);
      expect(readFileSync(path.join(destination, 'SKILL.md'), 'utf8')).toBe(
        fail ? 'old instructions' : 'instructions 0.2.0',
      );
      expect(readFileSync(path.join(other, 'SKILL.md'), 'utf8')).toBe(
        'preserve',
      );
    }
  });

  it('updates a CLI installed alone, keeping the previous version', async () => {
    const { prefix, installation } = installCli('cli', '0.1.0');
    expect(installation?.mode).toBe('cli');
    const server = fakeServer('0.2.0');
    const environment: UpdateEnvironment = {
      bin,
      running: '0.1.0',
      installation,
      target,
      fetch: server.fetch,
    };
    const checked = await updateCli(session, environment, { check: true });
    expect(checked).toEqual({
      current: '0.1.0',
      latest: '0.2.0',
      updated: false,
    });
    expect(readlinkSync(path.join(prefix, 'current'))).toBe('versions/0.1.0');

    const lines: string[] = [];
    const result = await updateCli(session, environment, {
      log: (line) => lines.push(line),
    });
    expect(result).toEqual({
      current: '0.1.0',
      latest: '0.2.0',
      updated: true,
      previous: '0.1.0',
    });
    expect(readlinkSync(path.join(prefix, 'current'))).toBe('versions/0.2.0');
    expect(
      readFileSync(path.join(prefix, 'versions/0.2.0/bin/acme'), 'utf8'),
    ).toContain('acme 0.2.0');
    expect(existsSync(path.join(prefix, 'versions/0.1.0'))).toBe(true);
    expect(lines.join('\n')).toContain('Updated acme 0.1.0 → 0.2.0');
    expect(server.requests.every((request) => request.key === 'key-1')).toBe(
      true,
    );

    expect(
      await updateCli(
        session,
        { ...environment, running: '0.2.0' },
        { log: (line) => lines.push(line) },
      ),
    ).toMatchObject({ updated: false });
    expect(lines.at(-1)).toContain('is up to date');
  });

  it('leaves a runner installation to the runner, and refuses an install it did not make', async () => {
    const runner = installCli('runner', '0.1.0', 'runner');
    const server = fakeServer('0.2.0');
    await expect(
      updateCli(
        session,
        {
          bin,
          running: '0.1.0',
          installation: runner.installation,
          target,
          fetch: server.fetch,
        },
        {},
      ),
    ).rejects.toThrow('installed for a runner');
    await expect(
      updateCli(session, { bin, running: '0.1.0', target }, {}),
    ).rejects.toThrow('was not installed by the install script');
    expect(server.requests).toEqual([]);
  });
});

describe('<old> update after the application renamed the command', () => {
  /** `acme` as the install script leaves it, signed in, with its Skill installed for Codex. */
  async function installed(name: string) {
    const root = path.join(scratch, name);
    const prefix = path.join(root, 'prefix');
    const versionDir = path.join(prefix, 'versions', '0.1.0');
    const binDir = path.join(root, 'bin');
    const home = path.join(root, 'home');
    for (const dir of [
      path.join(versionDir, 'bin'),
      path.join(versionDir, 'skills/acme-cli'),
      binDir,
      home,
    ])
      mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(versionDir, 'bin/acme'), '#!/bin/sh\necho 0.1.0\n');
    chmodSync(path.join(versionDir, 'bin/acme'), 0o755);
    writeFileSync(
      path.join(versionDir, 'skills/acme-cli/SKILL.md'),
      '---\nname: acme-cli\n---\nRun `acme whoami`.\n',
    );
    writeFileSync(
      path.join(versionDir, 'package.json'),
      JSON.stringify({
        version: '0.1.0',
        nocobase: {
          cli: {
            bin: 'acme',
            displayName: 'Acme',
            envPrefix: 'ACME',
            auth: { clientId: 'acme-client' },
          },
        },
      }),
    );
    symlinkSync('versions/0.1.0', path.join(prefix, 'current'));
    symlinkSync(
      path.join(prefix, 'current/bin/acme'),
      path.join(binDir, 'acme'),
    );
    writeFileSync(
      path.join(prefix, 'install.json'),
      JSON.stringify({
        prefix,
        binLink: path.join(binDir, 'acme'),
        mode: 'cli',
      }),
    );
    /** The environment `update` runs in, read from disk as a new process does. */
    const environment = (dir: string, fetcher: typeof fetch) => {
      const { brand, info } = readAppCliPackage(dir);
      const config = appCliConfigOf(brand, info);
      return {
        config,
        environment: {
          ...updateEnvironment(config)!,
          target,
          fetch: fetcher,
          skills: {
            ...skillsEnvironment(config),
            stateHome: path.join(home, config.stateDir),
            home,
            env: { PATH: '' },
          },
        } satisfies UpdateEnvironment,
      };
    };
    return { prefix, versionDir, binDir, home, environment };
  }

  /** `server`, also saying what the application calls the CLI. */
  const naming = (
    server: { fetch: typeof fetch },
    brand: { bin: string; displayName: string; envPrefix: string },
  ) =>
    ((input: URL | RequestInfo, init?: RequestInit) =>
      new URL(String(input)).pathname === '/app/api/agents/cli/info'
        ? Promise.resolve(Response.json({ data: brand }))
        : server.fetch(input, init)) as typeof fetch;

  it('switches to the new command at the same version, keeping the sign-in, the old command and the Skill', async () => {
    const cli = await installed('rename');
    const fetcher = naming(fakeServer('0.1.0'), {
      bin: 'acme-crm',
      displayName: "Acme $' CRM",
      envPrefix: 'ACME_CRM',
    });
    const before = cli.environment(cli.versionDir, fetcher);
    await installSkills(before.environment.skills, ['codex']);

    // --check only says so.
    expect(
      await updateCli(session, before.environment, { check: true }),
    ).toMatchObject({
      updated: false,
      renamed: { from: 'acme', to: 'acme-crm' },
    });
    expect(existsSync(path.join(cli.binDir, 'acme-crm'))).toBe(false);

    const lines: string[] = [];
    const result = await updateCli(session, before.environment, {
      log: (line) => lines.push(line),
    });
    expect(result).toMatchObject({
      updated: false,
      renamed: { from: 'acme', to: 'acme-crm' },
    });
    expect(result.skills?.warnings).toEqual([]);
    expect(lines.join('\n')).toContain('Renamed acme to acme-crm');

    for (const name of ['acme', 'acme-crm'])
      expect(
        execFileSync(path.join(cli.binDir, name), { encoding: 'utf8' }),
      ).toBe('0.1.0\n');
    expect(detectInstallation(cli.versionDir)?.binLink).toBe(
      path.join(cli.binDir, 'acme-crm'),
    );
    const after = cli.environment(cli.versionDir, fetcher);
    expect(after.config).toMatchObject({
      bin: 'acme-crm',
      displayName: "Acme $' CRM",
      envPrefix: 'ACME_CRM',
      auth: { clientId: 'acme-client' },
      // Where the sign-in is: unchanged.
      stateDir: before.config.stateDir,
      keychainService: 'acme-cli',
      runCredentialsFile: before.config.runCredentialsFile,
    });
    const skillsDir = path.join(cli.home, '.agents/skills');
    expect(existsSync(path.join(skillsDir, 'acme-cli'))).toBe(false);
    expect(
      readFileSync(path.join(skillsDir, 'acme-crm-cli/SKILL.md'), 'utf8'),
    ).toContain('Run `acme-crm whoami`.');

    // Nothing is left to do.
    expect(
      await updateCli(session, after.environment, {
        log: (line) => lines.push(line),
      }),
    ).not.toHaveProperty('renamed');
    expect(lines.at(-1)).toContain('acme-crm 0.1.0 is up to date');
  });

  it('renames together with a newer version, and earlier names survive later updates', async () => {
    const cli = await installed('rename-newer');
    const brand = {
      bin: 'acme-crm',
      displayName: 'Acme CRM',
      envPrefix: 'ACME_CRM',
    };
    const first = await updateCli(
      session,
      cli.environment(cli.versionDir, naming(fakeServer('0.2.0'), brand))
        .environment,
      {},
    );
    expect(first).toMatchObject({
      updated: true,
      previous: '0.1.0',
      renamed: { to: 'acme-crm' },
    });
    const second = path.join(cli.prefix, 'versions/0.2.0');
    writeFileSync(
      path.join(second, 'package.json'),
      readFileSync(path.join(cli.versionDir, 'package.json'), 'utf8').replace(
        '0.1.0',
        '0.2.0',
      ),
    );
    await updateCli(
      session,
      cli.environment(
        second,
        naming(fakeServer('0.3.0'), { ...brand, bin: 'crm' }),
      ).environment,
      {},
    );
    for (const name of ['acme', 'acme-crm', 'crm'])
      expect(
        execFileSync(path.join(cli.binDir, name), { encoding: 'utf8' }),
      ).toBe('acme 0.3.0\n');
  });

  it('changes nothing when the new name is another command', async () => {
    const cli = await installed('rename-taken');
    const taken = path.join(cli.binDir, 'acme-crm');
    writeFileSync(taken, 'someone else');
    const { environment } = cli.environment(
      cli.versionDir,
      naming(fakeServer('0.2.0'), {
        bin: 'acme-crm',
        displayName: 'Acme CRM',
        envPrefix: 'ACME_CRM',
      }),
    );
    await expect(updateCli(session, environment, {})).rejects.toThrow(
      'is another command',
    );
    expect(readFileSync(taken, 'utf8')).toBe('someone else');
    expect(readlinkSync(path.join(cli.prefix, 'current'))).toBe(
      'versions/0.1.0',
    );
  });
});

describe('update hint', () => {
  it('says a newer acme is served, asking the server at most twice a day', async () => {
    const { installation } = installCli('hint', '0.1.0');
    const server = fakeServer('0.2.0');
    let now = 1_000_000;
    const environment: UpdateEnvironment = {
      bin,
      running: '0.1.0',
      installation,
      target,
      fetch: server.fetch,
      cacheFile: path.join(scratch, 'hint-cache.json'),
      now: () => now,
    };
    const hint = 'A newer acme (0.2.0) is available; run `acme update`.';
    expect(await updateHint(session, environment)).toBe(hint);
    expect(await updateHint(session, environment)).toBe(hint);
    expect(server.requests).toHaveLength(1);
    expect(
      await updateHint(session, { ...environment, running: '0.2.0' }),
    ).toBeUndefined();
    now += HINT_INTERVAL_MS;
    await updateHint(session, environment);
    expect(server.requests).toHaveLength(2);
    // Nothing for a runner's installation, which updates itself, or for one the script did not make.
    const runner = installCli('hint-runner', '0.1.0', 'runner');
    expect(
      await updateHint(session, {
        ...environment,
        installation: runner.installation,
      }),
    ).toBeUndefined();
    expect(
      await updateHint(session, { ...environment, installation: undefined }),
    ).toBeUndefined();
    // A server that cannot answer gives no hint.
    expect(
      await updateHint(
        { ...session, headers: { [HEADERS.apiKey]: 'other' } },
        { ...environment, cacheFile: path.join(scratch, 'other.json') },
      ),
    ).toBeUndefined();
  });
});
