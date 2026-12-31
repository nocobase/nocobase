// `nocobase cli build --universal`: the one tarball without a Node, which runs on the machine's Node.js 24 or newer,
// and the launcher that finds that Node, also under a user service whose PATH has none. The pack runs for real
// against a stand-in `@nocobase/app-cli-client` linked from outside node_modules, so it is vendored and nothing is
// fetched from a registry or nodejs.org.
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readlink,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { readCliApplication } from '../src/lib/cli-brand.ts';
import {
  checkPackOptions,
  CLI_TARGETS,
  packCli,
  packTargets,
  universalLauncherScript,
  UNIVERSAL_TARGET,
} from '../src/lib/cli-pack.ts';

const execFileAsync = promisify(execFile);
const created: string[] = [];

afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(
    created.splice(0).map((dir) => rm(dir, { force: true, recursive: true })),
  );
});

async function tempDir(): Promise<string> {
  // Real, as the launcher resolves its own directory with `pwd -P` (macOS links /var to /private/var).
  const dir = await realpath(
    await mkdtemp(path.join(os.tmpdir(), 'nb3-cli-universal-')),
  );
  created.push(dir);
  return dir;
}

/** A PATH directory holding only what the launcher runs besides Node, so no `node` of this machine comes along. */
async function shellTools(root: string): Promise<string> {
  const dir = path.join(root, 'tools');
  await mkdir(dir, { recursive: true });
  for (const tool of ['sh', 'dirname', 'readlink']) {
    const found = execFileSync('sh', ['-c', `command -v ${tool}`], {
      encoding: 'utf8',
    }).trim();
    await symlink(found, path.join(dir, tool));
  }
  return dir;
}

/** A stand-in `node` named `label`: of Node.js 24 or newer when `supported`, printing the script it runs otherwise. */
async function fakeNode(
  file: string,
  label: string,
  supported: boolean,
): Promise<string> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(
    file,
    `#!/bin/sh\nif [ "$1" = -e ]; then exit ${supported ? 0 : 1}; fi\nprintf '%s\\n' ${label} "$@"\n`,
  );
  await chmod(file, 0o755);
  return file;
}

/** An installation as the install script leaves it: `<prefix>/versions/2.0.0` current, linked from `<bin>/demo`. */
async function universalInstallation(root: string): Promise<{
  prefix: string;
  command: string;
}> {
  const prefix = path.join(root, 'share', 'demo');
  const top = path.join(prefix, 'versions', '2.0.0');
  await mkdir(path.join(top, 'bin'), { recursive: true });
  await writeFile(path.join(top, 'bin', 'run.js'), '');
  await writeFile(
    path.join(top, 'bin', 'demo'),
    universalLauncherScript('demo'),
  );
  await chmod(path.join(top, 'bin', 'demo'), 0o755);
  await symlink('versions/2.0.0', path.join(prefix, 'current'));
  await mkdir(path.join(root, 'bin'));
  const command = path.join(root, 'bin', 'demo');
  await symlink(path.join(prefix, 'current', 'bin', 'demo'), command);
  return { prefix, command };
}

async function launch(
  command: string,
  env: Record<string, string>,
): Promise<{ code: number; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(command, ['status'], {
      env,
    });
    return { code: 0, stdout, stderr };
  } catch (error) {
    const failed = error as { code: number; stdout: string; stderr: string };
    return { code: failed.code, stdout: failed.stdout, stderr: failed.stderr };
  }
}

describe('the universal launcher', () => {
  it("prefers NOCOBASE_NODE, then the installation's node, then node on PATH", async () => {
    const root = await tempDir();
    const tools = await shellTools(root);
    const { prefix, command } = await universalInstallation(root);
    const onPath = path.dirname(
      await fakeNode(path.join(root, 'path', 'node'), 'path', true),
    );
    const env = { PATH: `${onPath}:${tools}` };
    const script = path.join(prefix, 'versions', '2.0.0', 'bin', 'run.js');

    expect((await launch(command, env)).stdout.split('\n')).toEqual([
      'path',
      script,
      'status',
      '',
    ]);
    await fakeNode(path.join(prefix, 'node'), 'pinned', true);
    expect((await launch(command, env)).stdout).toMatch(/^pinned\n/u);
    const chosen = await fakeNode(path.join(root, 'chosen'), 'chosen', true);
    expect(
      (await launch(command, { ...env, NOCOBASE_NODE: chosen })).stdout,
    ).toMatch(/^chosen\n/u);
  });

  it('starts under a service without node on its PATH on the Node a previous standalone version carries', async () => {
    const root = await tempDir();
    const tools = await shellTools(root);
    const { prefix, command } = await universalInstallation(root);
    // What an older runner leaves when it updates itself to the universal version: the version it ran from.
    await fakeNode(
      path.join(prefix, 'versions', '1.0.0', 'bin', 'node'),
      'bundled',
      true,
    );
    // An older Node on PATH is passed over.
    const old = path.dirname(
      await fakeNode(path.join(root, 'old', 'node'), 'old', false),
    );
    const result = await launch(command, { PATH: `${old}:${tools}` });
    expect(result.code).toBe(0);
    expect(result.stdout).toMatch(/^bundled\n/u);
  });

  it('says how to get Node.js when there is none it can run on', async () => {
    const root = await tempDir();
    const tools = await shellTools(root);
    const { command } = await universalInstallation(root);
    const result = await launch(command, { PATH: tools });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      'demo needs Node.js 24 or newer, and found none.',
    );
    expect(result.stderr).toContain('NOCOBASE_NODE');
  });
});

describe('nocobase cli build --universal', () => {
  it('asks for the universal tarball alone, or beside the platforms named', () => {
    expect(packTargets(undefined, false)).toEqual([...CLI_TARGETS]);
    expect(packTargets(undefined, true)).toEqual([UNIVERSAL_TARGET]);
    expect(packTargets('linux-x64, darwin-arm64', true)).toEqual([
      'linux-x64',
      'darwin-arm64',
      UNIVERSAL_TARGET,
    ]);
    expect(packTargets('linux-x64', false)).toEqual(['linux-x64']);
    expect(() =>
      checkPackOptions({
        channel: 'stable',
        targets: [UNIVERSAL_TARGET],
        nodeVersion: '24.1.0',
      }),
    ).not.toThrow();
  });

  it("packs one tarball without a Node that runs on this machine's Node.js", async () => {
    const root = await tempDir();
    // The client, linked from a source checkout as a workspace package is: vendored into the tarball.
    const client = path.join(root, 'client');
    await mkdir(client, { recursive: true });
    await writeFile(
      path.join(client, 'package.json'),
      JSON.stringify({
        name: '@nocobase/app-cli-client',
        version: '0.0.1',
        type: 'module',
        exports: './index.js',
        bin: { probe: './probe.js' },
      }),
    );
    await writeFile(
      path.join(client, 'index.js'),
      [
        'export async function runAppCliPackage(root, argv) {',
        '  process.stdout.write(JSON.stringify({ root, argv, node: process.execPath }));',
        '}',
        '',
      ].join('\n'),
    );
    await writeFile(path.join(client, 'probe.js'), '#!/usr/bin/env node\n');
    await chmod(path.join(client, 'probe.js'), 0o755);
    const longName = `${'long-directory-'.repeat(10)}/data.txt`;
    await mkdir(path.dirname(path.join(client, longName)), { recursive: true });
    await writeFile(path.join(client, longName), 'long path contents');
    const app = path.join(root, 'app');
    await mkdir(path.join(app, 'node_modules', '@nocobase'), {
      recursive: true,
    });
    await symlink(
      client,
      path.join(app, 'node_modules', '@nocobase', 'app-cli-client'),
    );
    await writeFile(
      path.join(app, 'package.json'),
      JSON.stringify({
        name: 'demo-app',
        version: '1.2.3',
        nocobase: { cli: { bin: 'demo', displayName: 'Demo' } },
      }),
    );

    const out = path.join(root, 'out');
    // Make GNU tar emit the same unknown PAX key as macOS tar, even on Linux CI. The packer must not inherit
    // host-specific archive metadata. BSD tar exercises its native metadata behavior without GNU-only options.
    if (
      execFileSync('tar', ['--version'], { encoding: 'utf8' }).includes(
        'GNU tar',
      )
    )
      vi.stubEnv(
        'TAR_OPTIONS',
        '--pax-option=LIBARCHIVE.xattr.com.apple.provenance=fixture',
      );
    const result = await packCli({
      application: await readCliApplication(app),
      runner: false,
      out,
      channel: 'stable',
      targets: [UNIVERSAL_TARGET],
      nodeVersion: process.versions.node,
      hostNode: false,
      skipBuild: true,
      keepStaging: false,
      log: () => undefined,
    });
    vi.unstubAllEnvs();
    const name = `demo-v1.2.3-${UNIVERSAL_TARGET}.tar.gz`;
    const archive = path.join(out, 'stable', 'demo', '1.2.3', name);
    expect(
      gunzipSync(await readFile(archive)).includes(
        Buffer.from('LIBARCHIVE.xattr.'),
      ),
    ).toBe(false);
    expect(result.node).toBe('system');
    expect(Object.keys(result.targets)).toEqual([UNIVERSAL_TARGET]);
    const manifest = JSON.parse(
      await readFile(path.join(out, 'stable', 'demo', 'manifest.json'), 'utf8'),
    );
    expect(manifest).toMatchObject({
      schema: 1,
      product: 'demo',
      bin: 'demo',
      versions: {
        '1.2.3': {
          node: 'system',
          targets: {
            [UNIVERSAL_TARGET]: {
              file: `1.2.3/${name}`,
              sha256: result.targets[UNIVERSAL_TARGET]?.sha256,
            },
          },
        },
      },
    });

    // Installed as the install script does it, and started with this machine's Node.js found on PATH.
    const version = path.join(root, 'share', 'demo', 'versions', '1.2.3');
    await mkdir(version, { recursive: true });
    const extraction = await execFileAsync('tar', [
      '-xzf',
      archive,
      '-C',
      version,
      '--strip-components=1',
    ]);
    expect(extraction.stderr).toBe('');
    const installedClient = path.join(
      version,
      'node_modules',
      '@nocobase',
      'app-cli-client',
    );
    expect(await readFile(path.join(installedClient, longName), 'utf8')).toBe(
      'long path contents',
    );
    expect(
      await readlink(path.join(version, 'node_modules', '.bin', 'probe')),
    ).toBe('../@nocobase/app-cli-client/probe.js');
    expect(existsSync(path.join(version, 'bin', 'node'))).toBe(false);
    expect(existsSync(path.join(version, 'vendor'))).toBe(false);
    const tools = await shellTools(root);
    const { stdout } = await execFileAsync(
      path.join(version, 'bin', 'demo'),
      ['--version'],
      { env: { PATH: `${path.dirname(process.execPath)}:${tools}` } },
    );
    expect(JSON.parse(stdout)).toEqual({
      root: version,
      argv: ['--version'],
      node: process.execPath,
    });
  }, 180_000);
});

describe('nocobase cli build --package', () => {
  const cli = path.resolve(import.meta.dirname, '../bin/run.js');
  const packageName = '@example/demo-tool';
  const entry = 'vendor/run$local.cjs';

  async function appWithPackage(
    bin?: unknown,
    linked = false,
  ): Promise<string> {
    const root = await tempDir();
    const app = path.join(root, 'app');
    const installed = path.join(app, 'node_modules', packageName);
    const dependency = linked ? path.join(root, 'tool') : installed;
    await mkdir(path.dirname(installed), { recursive: true });
    await mkdir(path.dirname(path.join(dependency, entry)), {
      recursive: true,
    });
    if (linked) {
      await symlink(dependency, installed);
      const helper = path.join(root, 'helper');
      await mkdir(helper);
      await writeFile(
        path.join(helper, 'package.json'),
        JSON.stringify({
          name: 'fixture-helper',
          version: '1.0.0',
        }),
      );
      await writeFile(
        path.join(helper, 'index.js'),
        'module.exports = (argument) => argument;\n',
      );
      const modules = path.join(dependency, 'node_modules');
      await mkdir(modules);
      await symlink(helper, path.join(modules, 'fixture-helper'));
    }
    await writeFile(
      path.join(app, 'package.json'),
      JSON.stringify({
        name: 'app',
        nocobase: { templateKind: 'default' },
        devDependencies: { [packageName]: '1.2.3' },
      }),
    );
    await writeFile(
      path.join(dependency, 'package.json'),
      JSON.stringify({
        name: packageName,
        version: '1.2.3',
        bin,
        ...(linked ? { dependencies: { 'fixture-helper': '1.0.0' } } : {}),
      }),
    );
    await writeFile(
      path.join(dependency, entry),
      linked
        ? "#!/usr/bin/env node\nconsole.log(require('fixture-helper')(process.argv[2]));\n"
        : '#!/usr/bin/env node\nconsole.log(process.argv[2]);\n',
    );
    return app;
  }

  function build(app: string, args: string[] = []) {
    return execFileAsync(
      process.execPath,
      [
        cli,
        'cli',
        'build',
        '--package',
        packageName,
        '--universal',
        '--json',
        ...args,
      ],
      { cwd: app },
    );
  }

  it.each([
    { bin: { 'fixture-tool': entry }, product: 'fixture-tool', linked: true },
    { bin: entry, product: 'demo-tool', linked: false },
  ])(
    'runs $product and records the archive checksum',
    async ({ bin, product, linked }) => {
      const app = await appWithPackage(bin, linked);
      const { stdout } = await build(app);
      const { result } = JSON.parse(stdout) as { result: { manifest: string } };
      const { versions, ...metadata } = JSON.parse(
        await readFile(result.manifest, 'utf8'),
      );
      expect(metadata).toEqual({ schema: 1, product, bin: product });
      const target = versions['1.2.3'].targets.universal;
      const archive = path.join(path.dirname(result.manifest), target.file);
      const bytes = await readFile(archive);
      expect(target).toEqual({
        file: `1.2.3/${product}-v1.2.3-universal.tar.gz`,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        size: bytes.length,
      });
      await execFileAsync('tar', ['-xzf', archive, '-C', app]);
      const packaged = await execFileAsync(
        path.join(app, product, 'bin', product),
        ['hello'],
        {
          env: { ...process.env, NOCOBASE_NODE: process.execPath },
        },
      );
      expect(packaged.stdout.trim()).toBe('hello');
    },
    60_000,
  );

  it.each([
    { bin: undefined, message: 'package.json has no bin entry' },
    { bin: { one: entry, two: entry }, message: 'exactly one bin entry' },
    { bin: { one: 'missing.js' }, message: 'bin entry missing.js is missing' },
  ])('reports $message', async ({ bin, message }) => {
    const app = await appWithPackage(bin);
    const error = await build(app).catch((error: unknown) => error);
    expect(error).toMatchObject({ code: 1 });
    expect(JSON.parse((error as { stdout: string }).stdout)).toMatchObject({
      ok: false,
      error: {
        code: 'CLI_PACKAGE_BIN_INVALID',
        message: expect.stringContaining(message),
      },
    });
  });

  it('rejects selecting a package and the Runner together', async () => {
    const app = await appWithPackage(entry);
    const error = await build(app, ['--runner']).catch(
      (error: unknown) => error,
    );
    expect(error).toMatchObject({ code: 2 });
    expect(JSON.parse((error as { stdout: string }).stdout)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_USAGE' },
    });
  });
});
