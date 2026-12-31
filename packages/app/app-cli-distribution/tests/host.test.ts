import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm, rename } from 'node:fs/promises';
import type { ReadStream } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HEADERS, ProtocolError } from '@nocobase/agent-protocol';
import { Hono, type MiddlewareHandler } from 'hono';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createArtifactStore,
  createDistributionFileRoute,
  createDistributionManifestRoute,
  createDistributionResolveRoute,
  createDistributionRoutes,
  createDownloadTokenService,
  createInstallRoutes,
  downloadTokenAdmission,
  installScript,
} from '../src/index.js';
import { createPublicInstallRoutes } from '../src/public-install.js';
import { memoryTokens } from './tokens.js';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
async function fixture() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cli-distribution-'));
  roots.push(dir);
  for (const product of ['acme', 'nocobase-runner', 'other']) {
    await mkdir(path.join(dir, 'stable', product, '1.0.0'), {
      recursive: true,
    });
    const content = Buffer.alloc(8 * 1024 * 1024, 42);
    await writeFile(
      path.join(dir, 'stable', product, '1.0.0', 'cli.tar.gz'),
      content,
    );
    await writeFile(
      path.join(dir, 'stable', product, 'manifest.json'),
      JSON.stringify({
        schema: 1,
        product,
        versions: {
          '1.0.0': {
            targets: {
              'linux-x64': {
                file: '1.0.0/cli.tar.gz',
                size: content.length,
                sha256: createHash('sha256').update(content).digest('hex'),
              },
            },
          },
        },
      }),
    );
  }
  return { dir, artifacts: createArtifactStore({ dir }) };
}
const session: MiddlewareHandler = async (context, next) => {
  if (context.req.header('x-test-session') !== 'person')
    throw new ProtocolError('UNAUTHORIZED', 'Sign in.');
  await next();
};
const headers = { 'x-test-session': 'person' };
const prefix = '/api/agents/dist';
const file = `${prefix}/products/acme/versions/1.0.0/files/cli.tar.gz`;

describe('independent host without Agents, a database or background jobs', () => {
  it('rejects an omitted product policy before registering routes', async () => {
    const { artifacts } = await fixture();
    expect(() =>
      // @ts-expect-error JavaScript callers must explicitly specify the product policy too.
      createDistributionRoutes({ artifacts }),
    ).toThrow("products must explicitly be an array or 'all'.");
  });
  it('defaults to protected downloads, with optional mint absent', async () => {
    const { artifacts } = await fixture();
    const app = new Hono().route(
      prefix,
      createDistributionRoutes({ artifacts, products: ['acme'] }),
    );
    expect((await app.request(`${prefix}/manifest`)).status).toBe(401);
    expect((await app.request(file)).status).toBe(401);
    expect(
      (await app.request(`${prefix}/downloadTokens`, { method: 'POST' }))
        .status,
    ).toBe(404);
  });
  it('serves each distribution endpoint independently on a custom path', async () => {
    const { artifacts } = await fixture();
    const options = { artifacts, products: ['acme'], fallback: session };
    const manifest = createDistributionManifestRoute(options, '/installer');
    const resolve = createDistributionResolveRoute(
      options,
      '/installer/:product/:target',
    );
    const files = createDistributionFileRoute(
      options,
      '/downloads/:product/:version/:file',
    );
    const manifestPath = '/installer';
    const resolvePath = '/installer/acme/linux-x64';
    const downloadPath = '/downloads/acme/1.0.0/cli.tar.gz';

    for (const [router, url, sibling] of [
      [manifest, manifestPath, resolvePath],
      [resolve, resolvePath, downloadPath],
      [files, downloadPath, manifestPath],
    ] as const) {
      const denied = await router.request(url);
      expect(denied.status).toBe(401);
      expect(await denied.json()).toMatchObject({
        error: { reason: 'UNAUTHORIZED' },
      });
      expect((await router.request(sibling, { headers })).status).toBe(404);
    }

    expect(
      await (await manifest.request(manifestPath, { headers })).json(),
    ).toEqual({
      data: {
        channel: 'stable',
        products: { acme: { version: '1.0.0', targets: ['linux-x64'] } },
      },
    });
    expect(
      (await resolve.request('/installer/other/linux-x64', { headers })).status,
    ).toBe(404);
    const resolution = await resolve.request(`${resolvePath}?format=env`, {
      headers,
    });
    expect(resolution.status).toBe(200);
    expect(resolution.headers.get('cache-control')).toBe('no-store');
    expect(await resolution.text()).toContain('product=acme\n');

    const download = await files.request(downloadPath, { headers });
    expect(download.status).toBe(200);
    expect(download.headers.get('cache-control')).toBe(
      'private, max-age=31536000, immutable',
    );
    const bytes = Buffer.from(await download.arrayBuffer());
    const expected = createHash('sha256')
      .update(Buffer.alloc(8 * 1024 * 1024, 42))
      .digest('hex');
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(expected);
    expect(download.headers.get('x-checksum-sha256')).toBe(expected);
  });
  it('serves only allowed products through an explicit session fallback', async () => {
    const { artifacts } = await fixture();
    const app = new Hono()
      .route(
        prefix,
        createDistributionRoutes({
          artifacts,
          products: ['acme'],
          fallback: session,
        }),
      )
      .route(prefix, createInstallRoutes({ cli: () => 'acme' }));
    expect(
      await (await app.request(`${prefix}/manifest`, { headers })).json(),
    ).toEqual({
      data: {
        channel: 'stable',
        products: { acme: { version: '1.0.0', targets: ['linux-x64'] } },
      },
    });
    const resolved = await app.request(
      `${prefix}/products/acme/targets/linux-x64?format=env`,
      { headers },
    );
    expect(resolved.status).toBe(200);
    expect(await resolved.text()).toContain('product=acme\n');
    for (const product of ['nocobase-runner', 'other', 'missing']) {
      expect(
        (
          await app.request(`${prefix}/products/${product}/targets/linux-x64`, {
            headers,
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await app.request(
            `${prefix}/products/${product}/versions/1.0.0/files/cli.tar.gz`,
            { headers },
          )
        ).status,
      ).toBe(404);
    }
    const download = await app.request(file, { headers });
    expect(download.headers.get('content-length')).toBe(
      String(8 * 1024 * 1024),
    );
    expect(download.headers.get('x-checksum-sha256')).toMatch(
      /^[a-f0-9]{64}$/u,
    );
    expect((await download.arrayBuffer()).byteLength).toBe(8 * 1024 * 1024);
    const script = await app.request(`${prefix}/installScript`);
    expect(script.headers.get('content-type')).toBe(
      'text/x-shellscript; charset=utf-8',
    );
    expect(await script.text()).not.toMatch(
      /runner|registration|@CLI@|@DEFAULT_SERVER@/iu,
    );
  });
  it('mints and admits only download credentials, never bypassing a rejected credential', async () => {
    const { artifacts, dir } = await fixture();
    const memory = memoryTokens();
    const tokens = createDownloadTokenService({
      product: 'acme',
      store: memory.store,
      clock: { now: () => new Date() },
      ids: { next: () => 'token-1' },
    });
    const app = new Hono().route(
      prefix,
      createDistributionRoutes({
        artifacts,
        products: ['acme'],
        admissions: [downloadTokenAdmission(tokens, artifacts)],
        fallback: session,
        mint: { guard: session, tokens, createdBy: () => 'person' },
      }),
    );
    expect(
      (await app.request(`${prefix}/downloadTokens`, { method: 'POST' }))
        .status,
    ).toBe(401);
    const minted = await app.request(`${prefix}/downloadTokens`, {
      method: 'POST',
      headers,
    });
    expect(minted.status).toBe(201);
    const { data } = (await minted.json()) as { data: { token: string } };
    expect([...memory.records.values()][0]?.tokenHash).not.toBe(data.token);
    const credential = { [HEADERS.downloadToken]: data.token };
    const archive = path.join(dir, 'stable/acme/1.0.0/cli.tar.gz');
    await rename(archive, archive + '.missing');
    expect(
      (
        await app.request(`${prefix}/products/acme/targets/linux-x64`, {
          headers: credential,
        })
      ).status,
    ).toBe(404);
    expect([...memory.records.values()][0]?.target).toBeNull();
    await rename(archive + '.missing', archive);
    for (const target of ['typo', 'darwin-arm64', 'linux-x64?format=bad']) {
      const url = `${prefix}/products/acme/targets/${target}`;
      expect(
        (
          await app.request(url, {
            headers: { [HEADERS.downloadToken]: 'invalid' },
          })
        ).status,
      ).toBe(401);
      expect([400, 404]).toContain(
        (await app.request(url, { headers: credential })).status,
      );
      expect([...memory.records.values()][0]?.target).toBeNull();
    }
    expect(
      (
        await app.request(`${prefix}/products/acme/targets/linux-x64`, {
          headers: credential,
        })
      ).status,
    ).toBe(200);
    expect([...memory.records.values()][0]?.target).toBe('linux-x64');
    const downloaded = await app.request(file, { headers: credential });
    expect(downloaded.status).toBe(200);
    await downloaded.body?.cancel();
    expect([...memory.records.values()][0]).toMatchObject({
      target: 'linux-x64',
      downloads: 1,
    });
    expect(
      (
        await app.request(file, {
          headers: { ...headers, [HEADERS.downloadToken]: 'invalid' },
        })
      ).status,
    ).toBe(401);
    expect(
      (await app.request('/api/business', { headers: credential })).status,
    ).toBe(404);
  });
  it('skips invalid manifests and refuses missing, unlisted and escaping files', async () => {
    const { artifacts, dir } = await fixture();
    await mkdir(path.join(dir, 'stable', 'invalid'));
    await writeFile(path.join(dir, 'stable', 'invalid', 'manifest.json'), '{}');
    const app = new Hono().route(
      prefix,
      createDistributionRoutes({
        artifacts,
        products: ['acme'],
        fallback: session,
      }),
    );
    expect((await artifacts.manifest()).products).not.toHaveProperty('invalid');
    expect(
      (
        await app.request(file.replace('cli.tar.gz', 'unlisted.tar.gz'), {
          headers,
        })
      ).status,
    ).toBe(404);
    await expect(
      artifacts.file('acme', '1.0.0', '../manifest.json'),
    ).rejects.toMatchObject({ code: 'DIST_FILE_NOT_FOUND' });
    await rm(path.join(dir, 'stable', 'acme', '1.0.0', 'cli.tar.gz'));
    expect((await app.request(file, { headers })).status).toBe(404);
  });
  it('refuses a manifest path that crosses into another product', async () => {
    const { artifacts, dir } = await fixture();
    await writeFile(
      path.join(dir, 'stable', 'acme', 'manifest.json'),
      JSON.stringify({
        schema: 1,
        product: 'acme',
        versions: {
          '1.0.0': {
            targets: {
              'linux-x64': {
                file: '../nocobase-runner/1.0.0/cli.tar.gz',
                sha256: '0'.repeat(64),
                size: 1,
              },
            },
          },
        },
      }),
    );
    await expect(
      artifacts.file('acme', '1.0.0', 'cli.tar.gz'),
    ).rejects.toMatchObject({ code: 'DIST_FILE_NOT_FOUND' });
  });
  it('closes the file stream when a consumer cancels mid-download', async () => {
    const { artifacts } = await fixture();
    let opened: ReadStream | undefined;
    const tracked = {
      ...artifacts,
      file: async (...args: Parameters<typeof artifacts.file>) => {
        const found = await artifacts.file(...args);
        return {
          ...found,
          open: () => {
            opened = found.open();
            return opened;
          },
        };
      },
    };
    const app = new Hono().route(
      prefix,
      createDistributionRoutes({
        artifacts: tracked,
        products: ['acme'],
        fallback: session,
      }),
    );
    const response = await app.request(file, { headers });
    const reader = response.body!.getReader();
    expect((await reader.read()).value?.byteLength).toBeGreaterThan(0);
    expect(opened?.closed).toBe(false);
    const closed = new Promise<void>((resolve) =>
      opened!.once('close', resolve),
    );
    await reader.cancel();
    await closed;
    expect(opened?.closed).toBe(true);
    expect(opened?.destroyed).toBe(true);
  });
  it('forwards the explicit public installer policy through the route factory', async () => {
    const app = new Hono().route(
      prefix,
      createPublicInstallRoutes({
        cli: () => 'acme',
        publicBasePath: '/nested/main',
      }),
    );
    const response = await app.request(`${prefix}/installScript`);
    const script = await response.text();
    expect(script).not.toContain('--token');
    expect(script).toContain('server="http://localhost/nested/main"');
    expect(script).toContain('Business access requires a separate login.');
  });
  it.each([createInstallRoutes, createPublicInstallRoutes])(
    'serves a custom distribution below the application mount',
    async (createInstaller) => {
      const { dir } = await fixture();
      const distBase = '/api/tools/dist';
      const mount = `/nested/main${distBase}`;
      const app = new Hono()
        .route(mount, createInstaller({ cli: () => 'acme', distBase }))
        .route(
          mount,
          createDistributionRoutes({
            artifacts: createArtifactStore({ dir }, distBase),
            products: ['acme'],
            fallback: session,
          }),
        );
      const installer = await app.request(`${mount}/installScript`, {
        headers: {
          'x-forwarded-host': 'public.example',
          'x-forwarded-proto': 'https, http',
        },
      });
      expect(installer.headers.get('cache-control')).toContain('no-store');
      const script = await installer.text();
      expect(script).toContain('server="https://public.example/nested/main"');
      expect(script).toContain(`${distBase}/products/`);

      const response = await app.request(
        `${mount}/products/acme/targets/linux-x64`,
        { headers },
      );
      expect(response.status).toBe(200);
      const { data } = (await response.json()) as {
        data: { url: string; sha256: string };
      };
      expect(data.url).toBe(
        `${distBase}/products/acme/versions/1.0.0/files/cli.tar.gz`,
      );
      const download = await app.request(`/nested/main${data.url}`, {
        headers,
      });
      expect(download.status).toBe(200);
      expect(download.headers.get('x-checksum-sha256')).toBe(data.sha256);
      await download.body?.cancel();
    },
  );
  it('keeps unsafe server addresses out of the shell script', () => {
    expect(
      installScript({ cli: 'acme', server: 'https://example.test/$(bad)' }),
    ).toContain('server=""');
    expect(() => installScript({ cli: 'bad;command' })).toThrow(
      'Not a CLI command name',
    );
  });

  it('prefers the primary directory and falls back to secondary directories per product', async () => {
    const primary = await mkdtemp(path.join(os.tmpdir(), 'cli-dist-primary-'));
    const fallback = await mkdtemp(
      path.join(os.tmpdir(), 'cli-dist-fallback-'),
    );
    roots.push(primary, fallback);

    const writeProduct = async (
      dir: string,
      product: string,
      version: string,
      body: string,
    ) => {
      const content = Buffer.from(body);
      await mkdir(path.join(dir, 'stable', product, version), {
        recursive: true,
      });
      await writeFile(
        path.join(dir, 'stable', product, version, 'cli.tar.gz'),
        content,
      );
      await writeFile(
        path.join(dir, 'stable', product, 'manifest.json'),
        JSON.stringify({
          schema: 1,
          product,
          versions: {
            [version]: {
              targets: {
                universal: {
                  file: `${version}/cli.tar.gz`,
                  size: content.length,
                  sha256: createHash('sha256').update(content).digest('hex'),
                },
              },
            },
          },
        }),
      );
    };

    await writeProduct(primary, 'acme', '2.0.0', 'primary-acme');
    await writeProduct(fallback, 'acme', '1.0.0', 'fallback-acme');
    await writeProduct(fallback, 'other', '1.2.0', 'fallback-other');

    const store = createArtifactStore({
      dir: primary,
      fallbackDirs: [fallback],
      npm: {
        other: { package: '@example/other', version: '1.0.0' },
        'nocobase-runner': {
          package: '@nocobase/agent-runner',
          version: '1.0.0',
        },
      },
    });

    const manifest = await store.manifest();
    expect(manifest.products).toEqual({
      acme: { version: '2.0.0', targets: ['universal'] },
      other: { version: '1.2.0', targets: ['universal'] },
    });

    const acmeFile = await store.file('acme', '2.0.0', 'cli.tar.gz');
    expect(acmeFile.path).toContain(primary);
    const otherFile = await store.file('other', '1.2.0', 'cli.tar.gz');
    expect(otherFile.path).toContain(fallback);

    expect(await store.npmPackage('other')).toBeNull();
    expect(await store.npmPackage('nocobase-runner')).toMatchObject({
      kind: 'npm',
      product: 'nocobase-runner',
      version: '1.0.0',
    });
  });
});
