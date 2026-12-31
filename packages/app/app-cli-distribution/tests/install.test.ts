import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readlink,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, it } from 'vitest';
import { installScript } from '../src/install.js';
import { publicInstallScript } from '../src/public-install.js';

const exec = promisify(execFile);

it.each([
  { script: publicInstallScript, distBase: undefined },
  { script: publicInstallScript, distBase: '/api/tools/dist' },
  { script: installScript, distBase: undefined },
  { script: installScript, distBase: '/api/tools/dist' },
])(
  'resolves and prints the download under the configured base in dry-run',
  async ({ script, distBase }) => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'cli-install-dry-run-'));
    const requests: string[] = [];
    const base = distBase ?? '/api/agents/dist';
    let version = '1.0.0';
    const archive = `${base}/products/acme/versions/1.0.0/files/acme.tar.gz`;
    const server = createServer((req, res) => {
      requests.push(req.url!);
      res.end(
        `version=${version}\nurl=${archive}\nsha256=${'0'.repeat(64)}\nuniversal=true\n`,
      );
    });
    try {
      await new Promise<void>((resolve) =>
        server.listen(0, '127.0.0.1', resolve),
      );
      const { port } = server.address() as { port: number };
      const app = `http://127.0.0.1:${port}/nested/main`;
      const file = path.join(root, 'install.sh');
      await writeFile(
        file,
        script({
          cli: 'acme',
          server: app,
          ...(distBase === undefined ? {} : { distBase }),
        }),
      );
      const { stdout } = await exec(
        'sh',
        [
          file,
          '--dry-run',
          '--prefix',
          path.join(root, 'installed'),
          '--bin-dir',
          path.join(root, 'bin'),
          ...(script === installScript ? ['--token', 'test-token'] : []),
        ],
        { env: { ...process.env, NOCOBASE_CLI_TARGET: 'linux-x64' } },
      );
      expect(requests).toEqual([
        `/nested/main${base}/products/acme/targets/linux-x64?format=env&accept=npm`,
      ]);
      expect(stdout).toContain(`${app}${archive}`);
      for (const option of ['--prefix', '--server', '--bin-dir', '--token'])
        await expect(exec('sh', [file, option])).rejects.toMatchObject({
          code: 2,
        });
      if (script === installScript)
        for (version of ['.', '..'])
          await expect(
            exec('sh', [file, '--dry-run', '--token', 'test-token']),
          ).rejects.toMatchObject({
            stderr: expect.stringContaining('unexpected version'),
          });
    } finally {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(root, { recursive: true, force: true });
    }
  },
);

it.each([
  { public: true, redirect: false },
  { public: false, redirect: false },
  { public: false, redirect: true },
])(
  'installs using the public=$public policy with redirect=$redirect',
  async (policy) => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'cli-install-policy-'));
    const requests: Array<{ url: string; credential: string | undefined }> = [];
    const server = createServer();
    try {
      await mkdir(path.join(root, 'package/bin'), { recursive: true });
      await writeFile(
        path.join(root, 'package/bin/acme'),
        '#!/bin/sh\nexit 0\n',
      );
      await chmod(path.join(root, 'package/bin/acme'), 0o755);
      const archive = path.join(root, 'cli.tar.gz');
      await exec('tar', ['-czf', archive, '-C', root, 'package']);
      const bytes = await readFile(archive);
      server.on('request', (req, res) => {
        requests.push({
          url: req.url!,
          credential: req.headers['x-nocobase-download-token'] as
            string | undefined,
        });
        if (
          !policy.public &&
          req.headers['x-nocobase-download-token'] !== 'test-token'
        ) {
          res.writeHead(401).end('Unauthorized');
        } else if (policy.redirect && !req.url!.includes('_esa=')) {
          const url = new URL(req.url!, 'http://' + req.headers.host);
          url.searchParams.set('_esa', 'test');
          res
            .writeHead(302, {
              location: req.url!.includes('/targets/') ? url.search : url.href,
            })
            .end();
        } else if (req.url!.includes('/targets/')) {
          res.end(
            `version=1.0.0\nurl=/api/agents/dist/cli.tar.gz\nsha256=${createHash('sha256').update(bytes).digest('hex')}\nuniversal=true\n`,
          );
        } else res.end(bytes);
      });
      await new Promise<void>((resolve) =>
        server.listen(0, '127.0.0.1', resolve),
      );
      const address = server.address() as { port: number };
      const script = path.join(root, 'install.sh');
      const contents = (policy.public ? publicInstallScript : installScript)({
        cli: 'acme',
        server: `http://127.0.0.1:${address.port}/nested/main`,
      });
      await writeFile(script, contents);
      await exec('sh', ['-n', script]);
      const args = [
        script,
        '--prefix',
        path.join(root, 'inst"all\\ed'),
        '--bin-dir',
        path.join(root, 'bin'),
      ];
      if (!policy.public) {
        await expect(exec('sh', args)).rejects.toMatchObject({ code: 2 });
        expect(requests).toEqual([]);
        args.push('--token', 'test-token');
      } else {
        expect(contents).not.toMatch(
          /--token|x-nocobase-download-token|\$token/,
        );
        await expect(
          exec('sh', [...args, '--token', 'test-token']),
        ).rejects.toMatchObject({ code: 2 });
        expect(requests).toEqual([]);
      }
      await exec('sh', args);
      expect(await readlink(path.join(root, 'inst"all\\ed/current'))).toBe(
        'versions/1.0.0',
      );
      expect(
        JSON.parse(
          await readFile(path.join(root, 'inst"all\\ed/install.json'), 'utf8'),
        ).prefix,
      ).toBe(args[2]);
      expect(requests).toHaveLength(policy.redirect ? 4 : 2);
      expect(
        requests.every((req) =>
          req.url.startsWith('/nested/main/api/agents/dist/'),
        ),
      ).toBe(true);
      expect(
        requests.every(
          (req) =>
            req.credential === (policy.public ? undefined : 'test-token'),
        ),
      ).toBe(true);
    } finally {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(root, { recursive: true, force: true });
    }
  },
);

it('fails a public install on a protected response instead of retaining an existing installation', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'cli-install-denied-'));
  const server = createServer((_req, res) =>
    res.writeHead(401).end('Sign in.'),
  );
  try {
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as { port: number };
    const prefix = path.join(root, 'prefix');
    await mkdir(path.join(prefix, 'current/bin'), { recursive: true });
    await writeFile(
      path.join(prefix, 'current/bin/acme'),
      '#!/bin/sh\nexit 0\n',
    );
    await chmod(path.join(prefix, 'current/bin/acme'), 0o755);
    const script = path.join(root, 'install.sh');
    await writeFile(
      script,
      publicInstallScript({
        cli: 'acme',
        server: `http://127.0.0.1:${port}/main`,
      }),
    );
    await expect(
      exec('sh', [
        script,
        '--prefix',
        prefix,
        '--bin-dir',
        path.join(root, 'bin'),
      ]),
    ).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('answered 401'),
    });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
});

it.each(['another origin', 'a loop'])(
  'stops protected installation on a redirect to %s',
  async (destination) => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'cli-install-redirect-'));
    let hits = 0;
    const server = createServer((_req, res) => {
      hits++;
      res
        .writeHead(302, {
          location:
            destination === 'a loop'
              ? '/main/again'
              : 'https://other.invalid/cli',
        })
        .end();
    });
    try {
      await new Promise<void>((resolve) =>
        server.listen(0, '127.0.0.1', resolve),
      );
      const { port } = server.address() as { port: number };
      const script = path.join(root, 'install.sh');
      await writeFile(
        script,
        installScript({ cli: 'acme', server: `http://127.0.0.1:${port}/main` }),
      );
      await expect(
        exec('sh', [script, '--dry-run', '--token', 'test-token']),
      ).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining(
          destination === 'a loop'
            ? 'Too many redirects'
            : 'redirect to the same server',
        ),
      });
      expect(hits).toBe(destination === 'a loop' ? 6 : 1);
    } finally {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(root, { recursive: true, force: true });
    }
  },
);

it('installs a dynamically named CLI from a fixed runtime product tarball and writes brand.json', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'cli-install-brand-'));
  const requests: string[] = [];
  const server = createServer();
  try {
    await mkdir(path.join(root, 'package/bin'), { recursive: true });
    await writeFile(
      path.join(root, 'package/bin/nocobase-app'),
      '#!/bin/sh\necho "ran:$0"\n',
    );
    await chmod(path.join(root, 'package/bin/nocobase-app'), 0o755);
    const archive = path.join(root, 'nocobase-app.tar.gz');
    await exec('tar', ['-czf', archive, '-C', root, 'package']);
    const bytes = await readFile(archive);
    server.on('request', (req, res) => {
      requests.push(req.url!);
      if (
        req.url?.startsWith(
          '/main/api/agents/dist/products/nocobase-app/targets/',
        )
      ) {
        res.end(
          `version=2.0.0\nurl=/main/api/agents/dist/products/nocobase-app/versions/2.0.0/files/nocobase-app.tar.gz\nsha256=${createHash('sha256').update(bytes).digest('hex')}\nuniversal=true\n`,
        );
        return;
      }
      if (req.url?.endsWith('/files/nocobase-app.tar.gz')) {
        res.end(bytes);
        return;
      }
      res.writeHead(404).end();
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as { port: number };
    const scriptPath = path.join(root, 'install.sh');
    await writeFile(
      scriptPath,
      installScript({
        cli: 'acme',
        product: 'nocobase-app',
        displayName: "Acme 'Ops'",
        envPrefix: 'ACME',
        server: `http://127.0.0.1:${port}/main`,
      }),
    );
    const prefix = path.join(root, 'prefix');
    const binDir = path.join(root, 'bin');
    await exec(
      'sh',
      [
        scriptPath,
        '--token',
        'test-token',
        '--prefix',
        prefix,
        '--bin-dir',
        binDir,
      ],
      { env: { ...process.env, NOCOBASE_CLI_TARGET: 'linux-x64' } },
    );

    expect(requests[0]).toBe(
      '/main/api/agents/dist/products/nocobase-app/targets/linux-x64?format=env&accept=npm',
    );
    expect(await readlink(path.join(binDir, 'acme'))).toBe(
      path.join(prefix, 'current/bin/acme'),
    );
    expect(await readlink(path.join(prefix, 'versions/2.0.0/bin/acme'))).toBe(
      'nocobase-app',
    );
    expect(
      JSON.parse(await readFile(path.join(prefix, 'brand.json'), 'utf8')),
    ).toEqual({
      bin: 'acme',
      product: 'nocobase-app',
      displayName: "Acme 'Ops'",
      envPrefix: 'ACME',
    });
    expect(
      JSON.parse(await readFile(path.join(prefix, 'install.json'), 'utf8')),
    ).toMatchObject({
      prefix,
      binLink: path.join(binDir, 'acme'),
      mode: 'cli',
    });

    // Renamed again and installed into the same directory at the same version: the new command works, and so does the
    // one before it. Then back to the packaged name, which leaves no brand behind.
    for (const cli of ['northwind', 'nocobase-app']) {
      await writeFile(
        scriptPath,
        installScript({
          cli,
          product: 'nocobase-app',
          server: `http://127.0.0.1:${port}/main`,
        }),
      );
      const { stdout } = await exec(
        'sh',
        [
          scriptPath,
          '--token',
          'test-token',
          '--prefix',
          prefix,
          '--bin-dir',
          binDir,
        ],
        { env: { ...process.env, NOCOBASE_CLI_TARGET: 'linux-x64' } },
      );
      expect(stdout).toContain('already installed');
      for (const name of [cli, 'acme'])
        expect((await exec(path.join(binDir, name))).stdout).toContain('ran:');
    }
    await expect(
      readFile(path.join(prefix, 'brand.json'), 'utf8'),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
});

it.each([
  "A $' B",
  'A $` B',
  'A $& B',
  'A $$ B',
  "$'; touch pwned; '",
  '@DEFAULT_SERVER@ @CLI_ENV_PREFIX@',
  'A "$(touch pwned)" `touch pwned` \\',
])('writes the display name %s into the script as it is', async (name) => {
  const script = installScript({ cli: 'acme', displayName: name });
  const line = script
    .split('\n')
    .find((entry) => entry.startsWith('cli_display_name='))!;
  const { stdout } = await exec('sh', [
    '-c',
    `${line}\nprintf %s "$cli_display_name"`,
  ]);
  expect(stdout).toBe(name);
  expect(script.replace(line, '')).toBe(
    installScript({ cli: 'acme', displayName: 'x' }).replace(
      "cli_display_name='x'",
      '',
    ),
  );
});
