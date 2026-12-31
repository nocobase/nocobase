import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { Hono } from 'hono';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { injectSpaRuntimeHtml, registerSpaRoutes } from '../src/spa/index.js';
import type {
  SpaClientConfigMap,
  SpaClientConfigValue,
} from '../src/spa/types.js';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('SPA runtime HTML', () => {
  it('injects a safe versioned Client config data block', () => {
    const html = '<script type="module" src="/assets/index.js"></script>';
    const result = injectSpaRuntimeHtml(html, {
      clientConfig: {
        title: '</script><script>alert(1)</script>',
        separators: '\u2028\u2029',
      },
    });

    expect(result).toContain(
      '<script id="nocobase-runtime-config" type="application/json">',
    );
    expect(result).toContain('"version":1');
    expect(result).toContain('\\u003C/script\\u003E');
    expect(result).toContain('\\u2028\\u2029');
    expect(result.indexOf('nocobase-runtime-config')).toBeLessThan(
      result.indexOf('<script type="module"'),
    );
  });

  it('points relative URLs at the mount path', () => {
    const html = [
      '<link rel="icon" href="./assets/favicon.ico" />',
      // A file at the root of `public/`, which a relative base writes as `./favicon.svg`.
      '<link rel="icon" type="image/svg+xml" href="./favicon.svg" />',
      '<link rel="manifest" href="./manifest.webmanifest" />',
      '<meta property="og:image" content="./assets/logo.png" />',
      '<link rel="stylesheet" crossorigin href="./assets/index.css">',
      "<script type='module' src='./assets/index.js'></script>",
      '<a href="./settings">Settings</a>',
      '<a href="../outside">Outside</a>',
      '<img src="https://cdn.example.com/assets/a.png">',
      '<img src="/absolute/assets/b.png">',
    ].join('');

    const mounted = injectSpaRuntimeHtml(html, { publicBasePath: '/crm/' });

    expect(mounted).toContain('href="/crm/assets/favicon.ico"');
    expect(mounted).toContain('href="/crm/favicon.svg"');
    expect(mounted).toContain('href="/crm/manifest.webmanifest"');
    expect(mounted).toContain('content="/crm/assets/logo.png"');
    expect(mounted).toContain('href="/crm/assets/index.css"');
    expect(mounted).toContain("src='/crm/assets/index.js'");
    // The page is served for every route under the mount path, so a relative link in it means the mount path too.
    expect(mounted).toContain('href="/crm/settings"');
    // Only `./` is the build's spelling; anything else is left as written.
    expect(mounted).toContain('href="../outside"');
    expect(mounted).toContain('src="https://cdn.example.com/assets/a.png"');
    expect(mounted).toContain('src="/absolute/assets/b.png"');

    const atRoot = injectSpaRuntimeHtml(html, { publicBasePath: '' });
    expect(atRoot).toContain('href="/assets/favicon.ico"');
    expect(atRoot).toContain('href="/favicon.svg"');
  });

  it('leaves relative URLs alone without a mount path', () => {
    const html = '<script type="module" src="./assets/index.js"></script>';

    expect(injectSpaRuntimeHtml(html)).toContain('src="./assets/index.js"');
  });

  it('writes the configured title, icon and shared-link image into the head', () => {
    const html = [
      '<head>',
      '<link rel="icon" href="./assets/favicon.ico" sizes="32x32" />',
      '<link rel="icon" type="image/svg+xml" href="./assets/favicon.svg" />',
      '<meta data-rh="true" property="og:image" content="./assets/logo-mark.png" />',
      '<meta data-rh="true" name="twitter:image" content="./assets/logo-mark.png" />',
      '<title>NocoBase</title>',
      '</head>',
    ].join('\n');
    const brand = (app: SpaClientConfigMap, publicBasePath?: string) =>
      injectSpaRuntimeHtml(html, { clientConfig: { app }, publicBasePath });

    const mounted = brand(
      {
        title: 'Acme <Cloud>',
        favicon: '/assets/acme.ico',
        logo: { light: '/assets/acme.svg', mark: 'https://cdn.example/m.png' },
      },
      '/crm',
    );
    expect(mounted).toContain('<title>Acme &lt;Cloud&gt;</title>');
    expect(mounted.match(/<link rel="icon"[^>]*>/gu)).toEqual([
      '<link rel="icon" href="/crm/assets/acme.ico" />',
    ]);
    expect(mounted).toContain(
      '<meta data-rh="true" property="og:image" content="https://cdn.example/m.png" />',
    );
    expect(mounted).toContain(
      '<meta data-rh="true" name="twitter:image" content="https://cdn.example/m.png" />',
    );

    // Without a mark the full logo is shared; a string is every variant.
    expect(brand({ logo: { light: '/assets/acme.svg' } }, '')).toContain(
      'property="og:image" content="/assets/acme.svg"',
    );
    expect(brand({ logo: '/assets/acme.svg' })).toContain(
      'name="twitter:image" content="/assets/acme.svg"',
    );

    // Unsafe addresses and an unconfigured brand leave the head as it was.
    const head = (page: string) => page.split('<script id=')[0];
    expect(
      head(
        brand({ favicon: 'javascript:alert(1)', logo: '//evil.example/x.png' }),
      ),
    ).toBe(head(injectSpaRuntimeHtml(html)));
    expect(head(brand({}))).toBe(head(injectSpaRuntimeHtml(html)));
  });

  it('makes the configured icon a full URL on the configured public origin', () => {
    const html = '<head><link rel="icon" href="./assets/favicon.ico" /></head>';
    const icon = (
      favicon: string,
      location: { publicBasePath?: string; publicOrigin?: string },
    ) =>
      injectSpaRuntimeHtml(html, {
        clientConfig: { app: { favicon } },
        ...location,
      }).match(/<link rel="icon" href="([^"]*)"/u)?.[1];

    // A proxy rewriting root-relative page URLs that hold an assets segment leaves a full URL alone.
    expect(
      icon('/api/config/appearance/assets/a.svg', {
        publicBasePath: '/crm',
        publicOrigin: 'https://apps.example.com/',
      }),
    ).toBe('https://apps.example.com/crm/api/config/appearance/assets/a.svg');
    expect(
      icon('/favicon.svg', {
        publicBasePath: '',
        publicOrigin: 'https://apps.example.com',
      }),
    ).toBe('https://apps.example.com/favicon.svg');
    // Without a public origin the path stays under the mount path; URLs and inline images are kept.
    expect(
      icon('/api/config/appearance/assets/a.svg', { publicBasePath: '/crm' }),
    ).toBe('/crm/api/config/appearance/assets/a.svg');
    expect(
      icon('data:image/png;base64,AA==', {
        publicOrigin: 'https://apps.example.com',
      }),
    ).toBe('data:image/png;base64,AA==');
  });

  it('makes the shared-link image a full URL on the configured public origin', () => {
    const html =
      '<head><meta property="og:image" content="./assets/logo-mark.png" /><meta name="twitter:image" content="./assets/logo-mark.png" /></head>';
    const images = (
      logo: SpaClientConfigValue,
      location: { publicBasePath?: string; publicOrigin?: string },
    ) =>
      [
        ...injectSpaRuntimeHtml(html, {
          clientConfig: { app: { logo } },
          ...location,
        }).matchAll(/content="([^"]*)"/gu),
      ].map((match) => match[1]);

    // The mark, under the mount path on the public origin.
    expect(
      images(
        { light: '/assets/acme.svg', mark: '/assets/acme-mark.png' },
        { publicBasePath: '/crm', publicOrigin: 'https://apps.example.com/' },
      ),
    ).toEqual([
      'https://apps.example.com/crm/assets/acme-mark.png',
      'https://apps.example.com/crm/assets/acme-mark.png',
    ]);
    // Without a mark, the full logo; at the origin root.
    expect(
      images(
        { light: '/assets/acme.svg' },
        { publicBasePath: '', publicOrigin: 'https://apps.example.com' },
      ),
    ).toEqual([
      'https://apps.example.com/assets/acme.svg',
      'https://apps.example.com/assets/acme.svg',
    ]);
    // Without a public origin the path stays relative to the mount path, as before.
    expect(
      images({ mark: '/assets/acme-mark.png' }, { publicBasePath: '/crm' }),
    ).toEqual(['/crm/assets/acme-mark.png', '/crm/assets/acme-mark.png']);
    // An http(s) image is kept as configured.
    expect(
      images(
        { mark: 'https://cdn.example/m.png' },
        { publicBasePath: '/crm', publicOrigin: 'https://apps.example.com' },
      ),
    ).toEqual(['https://cdn.example/m.png', 'https://cdn.example/m.png']);
  });

  it('writes configured values containing replacement patterns literally', () => {
    const html =
      '<head><title>NocoBase</title><meta property="og:image" content="./assets/logo-mark.png" /></head>';
    const result = injectSpaRuntimeHtml(html, {
      clientConfig: {
        app: {
          title: "Acme $& $' $1",
          logo: "https://cdn.example/a$&b$'.png",
        },
      },
    });
    expect(result).toContain("<title>Acme $&amp; $' $1</title>");
    expect(result).toContain(
      '<meta property="og:image" content="https://cdn.example/a$&amp;b$\'.png" />',
    );
  });

  it('replaces only the icon links with the configured icon, and adds one to a page without', () => {
    const html = [
      '<head>',
      '<link rel="apple-touch-icon" href="./assets/touch.png" />',
      '<link rel="mask-icon" href="./assets/mask.svg" color="#000" />',
      '<link rel="shortcut icon" href="./assets/favicon.ico" />',
      '<link rel="icon" type="image/svg+xml" href="./assets/favicon.svg" />',
      '</head>',
    ].join('\n');
    const result = injectSpaRuntimeHtml(html, {
      clientConfig: { app: { favicon: '/assets/acme.ico' } },
      publicBasePath: '/crm',
    });
    expect(result.match(/<link[^>]*>/gu)).toEqual([
      '<link rel="apple-touch-icon" href="/crm/assets/touch.png" />',
      '<link rel="mask-icon" href="/crm/assets/mask.svg" color="#000" />',
      '<link rel="icon" href="/crm/assets/acme.ico" />',
    ]);

    // An unquoted rel is the icon; a data-rel on a touch icon is not.
    const unquoted = injectSpaRuntimeHtml(
      [
        '<head>',
        '<link rel="apple-touch-icon" data-rel="icon" href="/touch.png">',
        '<link rel=icon href=/favicon.ico>',
        '</head>',
      ].join('\n'),
      { clientConfig: { app: { favicon: '/assets/acme.ico' } } },
    );
    expect(unquoted.match(/<link[^>]*>/gu)).toEqual([
      '<link rel="apple-touch-icon" data-rel="icon" href="/touch.png">',
      '<link rel="icon" href="/assets/acme.ico" />',
    ]);

    // A head without an icon gets it right after its start tag, never inside a script that mentions </head>.
    const script = '<script>var marker = "</head>";</script>';
    const withScript = injectSpaRuntimeHtml(
      `<html><head lang="en">${script}<title>App</title></head><body></body></html>`,
      { clientConfig: { app: { favicon: '/assets/acme.ico' } } },
    );
    expect(withScript).toContain(
      `<head lang="en">\n<link rel="icon" href="/assets/acme.ico" />${script}`,
    );

    const bare = injectSpaRuntimeHtml(
      '<html><head><title>App</title></head><body></body></html>',
      { clientConfig: { app: { favicon: 'https://cdn.example/a.ico' } } },
    );
    expect(bare).toContain(
      '<head>\n<link rel="icon" href="https://cdn.example/a.ico" /><title>App</title>',
    );
  });

  it('uses en-US when the configured HTML language is invalid', () => {
    const withInvalidLocale = injectSpaRuntimeHtml(
      '<html lang="en-US"><body></body></html>',
      {
        clientConfig: {
          i18n: { defaultLocale: 'en-US" onload="alert(1)' },
        },
      },
    );

    expect(withInvalidLocale.match(/<html[^>]*>/)?.[0]).toBe(
      '<html lang="en-US">',
    );
  });
});

describe('SPA routes', () => {
  it('serves assets before the SPA fallback', async () => {
    const root = createSpaFixture();
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/main/test',
      indexPath: path.join(root, 'index.html'),
    });

    const response = await router.request(
      'http://localhost/main/test/assets/index.js',
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe(
      'text/javascript; charset=utf-8',
    );
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
    await expect(response.text()).resolves.toBe('console.log("asset");');
  });

  it('resolves the built index against the mount path on a deep route', async () => {
    const root = createSpaFixture(
      '<html lang="en-US"><script type="module" src="./assets/index.js"></script></html>',
    );
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/crm',
      publicBasePath: '/crm',
      indexPath: path.join(root, 'index.html'),
    });

    const html = await (
      await router.request('http://localhost/crm/admin/users/42')
    ).text();

    expect(html).toContain('<script type="module" src="/crm/assets/index.js">');
  });

  it('returns the runtime-injected index for SPA routes', async () => {
    const root = createSpaFixture();
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/main/test',
      indexPath: path.join(root, 'index.html'),
      clientConfig: {
        app: { title: 'NocoBase' },
        i18n: { defaultLocale: 'zh-CN' },
      },
    });

    const response = await router.request(
      'http://localhost/main/test/settings',
    );
    const html = await response.text();

    expect(response.status).toBe(200);
    // The configuration block is the client's only source of runtime values; nothing is put on `window`.
    expect(html).not.toContain('window.');
    expect(html).toContain('"app":{"title":"NocoBase"}');
    expect(html).toContain('<html lang="zh-CN">');
    expect(html).toContain(
      '<script type="module" src="/main/test/assets/index.js"></script>',
    );
  });

  it('injects the same runtime payload into proxied development HTML only', async () => {
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/main/test',
      indexPath: '/unused/index.html',
      clientConfig: {
        feature: { enabled: true },
        i18n: { defaultLocale: 'ja-JP' },
      },
      handler: (request) =>
        new URL(request.url).pathname.endsWith('.js')
          ? new Response('export default true;', {
              headers: { 'content-type': 'text/javascript' },
            })
          : new Response(
              '<html lang="en-US"><script type="module" src="/src/main.tsx"></script></html>',
              {
                headers: { 'content-type': 'text/html; charset=utf-8' },
              },
            ),
    });

    const htmlResponse = await router.request(
      'http://localhost/main/test/settings',
    );
    const assetResponse = await router.request(
      'http://localhost/main/test/src/main.js',
    );

    await expect(htmlResponse.text()).resolves.toContain('<html lang="ja-JP">');
    await expect(assetResponse.text()).resolves.toBe('export default true;');
  });

  it('does not return the SPA index for missing assets', async () => {
    const root = createSpaFixture();
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/main/test',
      indexPath: path.join(root, 'index.html'),
    });

    const response = await router.request(
      'http://localhost/main/test/assets/missing.js',
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: 'Not found',
    });
  });
});

describe('proxied SPA cache validators', () => {
  const etag = 'W/"upstream-html"';
  const lastModified = 'Wed, 01 Jan 2025 00:00:00 GMT';
  const conditionalHeaders = {
    'if-none-match': etag,
    'if-modified-since': lastModified,
  };

  it.each([
    { 'if-none-match': etag },
    { 'if-modified-since': lastModified },
    conditionalHeaders,
  ])(
    'refreshes public configuration with old validators %j',
    async (conditions) => {
      let title = 'Old title';
      let publicConfig: SpaClientConfigMap = {
        app: { version: 'fixture-old', displayName: 'Old application' },
        i18n: { defaultLocale: 'en-US' },
      };
      const handler = vi.fn((request: Request) => {
        if (
          request.headers.has('if-none-match') ||
          request.headers.has('if-modified-since')
        ) {
          return new Response(null, { status: 304 });
        }
        return new Response('<html lang="en-US"><body>page</body></html>', {
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'content-length': '53',
            etag,
            'last-modified': lastModified,
          },
        });
      });
      const router = new Hono();
      registerSpaRoutes(router, {
        basePath: '/main',
        indexPath: '/unused',
        handler,
        clientConfig: () => ({ app: { title } }),
        publicConfig: () => publicConfig,
      });
      const url = 'http://localhost/main/settings';
      const first = await router.request(url);
      expect(await first.text()).toContain('fixture-old');
      title = 'New title';
      publicConfig = {
        app: { version: 'fixture-new', displayName: 'New application' },
        i18n: { defaultLocale: 'zh-CN' },
      };
      const request = new Request(url, {
        headers: { ...conditions, accept: 'text/html', 'x-test': 'preserved' },
      });
      const response = await router.request(request);
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('no-cache');
      for (const header of ['etag', 'last-modified', 'content-length']) {
        expect(response.headers.has(header)).toBe(false);
      }
      const html = await response.text();
      expect(html).toContain('"title":"New title"');
      expect(html).toContain('"version":"fixture-new"');
      expect(html).toContain('"displayName":"New application"');
      expect(html).toContain('<html lang="zh-CN">');
      const upstream = handler.mock.calls.at(-1)![0];
      expect(upstream.headers.get('x-test')).toBe('preserved');
      expect(upstream.url).toBe(request.url);
      expect(request.headers.get('if-none-match')).toBe(
        conditions['if-none-match'] ?? null,
      );
    },
  );

  it.each([
    ['/main', undefined],
    ['/main/', '*/*'],
    ['/main/admin/users/42?tab=profile', undefined],
    ['/main/admin/users/42', '*/*'],
    ['/main/index.html?fresh=1', '*/*'],
    ['/main/reports.html', 'text/html,application/xhtml+xml'],
    ['/', undefined],
    ['/admin/users/42', 'text/html'],
  ])(
    'removes validators from page %s accepting %s',
    async (pathname, accept) => {
      const handler = vi.fn<(request: Request) => Response>(
        () =>
          new Response('<html></html>', {
            headers: { 'content-type': 'text/html' },
          }),
      );
      const router = new Hono();
      registerSpaRoutes(router, {
        basePath: pathname.startsWith('/main') ? '/main' : '',
        indexPath: '/unused',
        handler,
      });
      const response = await router.request(`http://localhost${pathname}`, {
        headers: { ...conditionalHeaders, ...(accept ? { accept } : {}) },
      });
      expect(response.status).toBe(200);
      const upstream = handler.mock.calls[0]![0];
      expect(upstream.headers.has('if-none-match')).toBe(false);
      expect(upstream.headers.has('if-modified-since')).toBe(false);
    },
  );

  it('returns HTML HEAD headers without injecting a body', async () => {
    const handler = vi.fn<(request: Request) => Response>(
      () =>
        new Response(null, {
          headers: {
            'content-type': 'text/html',
            etag,
            'last-modified': lastModified,
          },
        }),
    );
    const publicConfig = vi.fn(() => ({ app: { version: 'fixture' } }));
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/main',
      indexPath: '/unused',
      handler,
      publicConfig,
    });
    const response = await router.request('http://localhost/main/', {
      method: 'HEAD',
      headers: conditionalHeaders,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-cache');
    expect(response.headers.has('etag')).toBe(false);
    expect(response.headers.has('last-modified')).toBe(false);
    await expect(response.text()).resolves.toBe('');
    expect(publicConfig).not.toHaveBeenCalled();
    const upstream = handler.mock.calls[0]![0];
    expect(upstream.method).toBe('HEAD');
    expect(upstream.headers.has('if-none-match')).toBe(false);
    expect(upstream.headers.has('if-modified-since')).toBe(false);
  });

  it.each([
    ['/src/main.js', '*/*', ''],
    ['/src/main.tsx', 'text/html', ''],
    ['/src/style.css', '*/*', ''],
    ['/favicon.svg', '*/*', ''],
    ['/@vite/client', '*/*', ''],
    ['/@react-refresh', undefined, ''],
    ['/@id/virtual:client', '*/*', ''],
    ['/@fs/source/module', '*/*', ''],
    ['/assets/extensionless', '*/*', ''],
    ['/index.html?html-proxy&index=0.js', '*/*', ''],
    ['/index.html?import', '*/*', ''],
    ['/index.html?raw', '*/*', ''],
    ['/module?url', '*/*', ''],
    ['/module?worker', '*/*', ''],
    ['/module?sharedworker', '*/*', ''],
    ['/extensionless', '*/*', 'script'],
    ['/extensionless', '*/*', 'style'],
    ['/extensionless', 'application/json', ''],
  ])(
    'preserves resource caching for %s',
    async (pathname, accept, destination) => {
      const handler = vi.fn(
        (request: Request) =>
          new Response(
            request.headers.has('if-none-match') ? null : 'resource',
            {
              status: request.headers.has('if-none-match') ? 304 : 200,
              headers: {
                etag,
                'last-modified': lastModified,
                'content-length': '8',
              },
            },
          ),
      );
      const router = new Hono();
      registerSpaRoutes(router, {
        basePath: '/main',
        indexPath: '/unused',
        handler,
      });
      const url = `http://localhost/main${pathname}`;
      const initial = await router.request(url);
      expect(initial.headers.get('etag')).toBe(etag);
      expect(initial.headers.get('last-modified')).toBe(lastModified);
      expect(initial.headers.get('content-length')).toBe('8');
      await expect(initial.text()).resolves.toBe('resource');
      const request = new Request(url, {
        headers: {
          ...conditionalHeaders,
          ...(accept ? { accept } : {}),
          ...(destination ? { 'sec-fetch-dest': destination } : {}),
        },
      });
      const response = await router.request(request);
      expect(response.status).toBe(304);
      expect(handler.mock.calls.at(-1)![0]).toBe(request);
      expect(response.headers.get('etag')).toBe(etag);
      expect(response.headers.get('last-modified')).toBe(lastModified);
    },
  );

  it('preserves non-page request bodies and validators', async () => {
    const handler = vi.fn(
      async (request: Request) => new Response(await request.text()),
    );
    const router = new Hono();
    registerSpaRoutes(router, {
      basePath: '/main',
      indexPath: '/unused',
      handler,
    });
    const request = new Request('http://localhost/main/action', {
      method: 'POST',
      headers: conditionalHeaders,
      body: 'payload',
    });
    await expect((await router.request(request)).text()).resolves.toBe(
      'payload',
    );
    expect(handler.mock.calls[0]![0]).toBe(request);
  });
});

function createSpaFixture(
  index = '<html lang="en-US"><script type="module" src="/main/test/assets/index.js"></script></html>',
): string {
  const root = mkdtempSync(path.join(tmpdir(), 'nocobase-app-server-spa-'));
  tempDirs.push(root);
  mkdirSync(path.join(root, 'assets'));
  writeFileSync(rootPath(root, 'index.html'), index);
  writeFileSync(rootPath(root, 'assets/index.js'), 'console.log("asset");');
  return root;
}

function rootPath(root: string, pathInsideRoot: string): string {
  return path.join(root, pathInsideRoot);
}
