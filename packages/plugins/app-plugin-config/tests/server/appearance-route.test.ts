import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppConfigItem } from '@nocobase/app-server/config';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { i18nToken } from '@nocobase/app-server/i18n';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { createDriveManager } from '@nocobase/drive';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  readAppearanceAsset,
  recordExistingAppearanceAssets,
} from '../../server/appearance-assets.js';
import appearanceRoute from '../../server/routes/appearance.js';
import assetRoute from '../../server/routes/assets.js';
import qualitySeed from '../fixtures/quality-seed.json';
import { appearanceAccess } from '../../shared/access.js';

let database: TestDatabase;
beforeAll(async () => {
  database = await createTestDatabase();
  await database.database
    .createMigrator({
      directory: path.resolve(import.meta.dirname, '../../database/migrations'),
      packageName: '@nocobase/app-plugin-config',
    })
    .latest();
});
afterAll(() => database.destroy());

type Grant = 'read' | 'manage';

const leaf = (
  path: string,
  overrides: Partial<AppConfigItem> = {},
): AppConfigItem => ({
  path,
  type: 'string',
  value: 'value',
  source: 'defaults',
  editable: true,
  storeWritable: true,
  stored: false,
  apply: 'live',
  secret: false,
  status: 'default',
  ...overrides,
});

const ITEMS = [
  leaf('client.app.title', { stored: true, source: 'store' }),
  leaf('client.app.logo', { storeWritable: false, editable: false }),
  leaf('client.systemSettings.enabled', { storeWritable: false }),
  // Values config.yml holds for a setting the application does not offer, as Community's sidebar footer text: a field,
  // and a parent set as one value.
  leaf('client.layout.sidebarFooter.title', {
    storeWritable: false,
    editable: false,
    readonlyReason: 'notWritable',
  }),
  leaf('client.layout.sidebarFooter', {
    value: 'compact',
    storeWritable: false,
    editable: false,
    readonlyReason: 'notWritable',
  }),
  leaf('i18n.defaultLocale', { value: 'en-US' }),
  leaf('logging.level'),
];

/** What the application declares it lets change at runtime: no sidebar footer text here. */
const DECLARED = {
  client: {
    writable: ['app.title', 'app.logo.light', 'app.logo.dark'],
    readonly: [] as string[],
  },
  i18n: { writable: ['defaultLocale'], readonly: [] as string[] },
};

/**
 * The routes for a caller holding `grants`, or for a caller without a session when `grants` is `null`, over a
 * configuration that records what it is asked to write.
 */
async function routes(
  grants: readonly Grant[] | null,
  store = 'database',
  sections: Record<
    string,
    { writable: string[]; readonly: string[] }
  > = DECLARED,
  /** The default disk's objects, or `null` for an application without a disk. */
  objects: Map<string, Uint8Array> | null = new Map(),
) {
  const container = new ServiceContainer();
  const held = new Set(
    (grants ?? []).map((grant) => JSON.stringify(appearanceAccess(grant))),
  );
  const can = (check: unknown) => held.has(JSON.stringify(check));
  container.instance(authenticationToken, {
    // As the application's authentication does: a route that requires a session refuses a caller without one.
    required: () => (_context: unknown, next: () => Promise<void>) =>
      grants
        ? next()
        : Promise.reject(
            new ApiError({
              status: 'UNAUTHENTICATED',
              reason: 'AUTHENTICATION_REQUIRED',
              domain: 'authentication',
              message: 'Sign in.',
            }),
          ),
  } as never);
  container.instance(authorizationToken, {
    middleware:
      () =>
      async (
        context: { set(key: string, value: unknown): void },
        next: () => Promise<void>,
      ) => {
        context.set('authz', {
          identity: { principal: { id: 'person-1' } },
          can: (check: unknown) => Promise.resolve(can(check)),
          require: (check: unknown) =>
            can(check)
              ? Promise.resolve()
              : Promise.reject(
                  new ApiError({
                    status: 'PERMISSION_DENIED',
                    reason: 'AUTHORIZATION_DENIED',
                    domain: 'authorization',
                    message: 'Denied.',
                  }),
                ),
        });
        await next();
      },
  } as never);
  container.instance(i18nToken, {
    getLocaleDefinitions: () => [
      { locale: 'en-US', label: 'English', direction: 'ltr' },
      { locale: 'zh-CN', label: '中文', direction: 'ltr' },
    ],
  } as never);
  if (objects) {
    const disk = {
      put: (key: string, bytes: Uint8Array) => {
        objects.set(key, bytes);
        return Promise.resolve();
      },
      exists: (key: string) => Promise.resolve(objects.has(key)),
      getBytes: (key: string) => Promise.resolve(objects.get(key)!),
    };
    container.instance(driveManagerToken, {
      use: () => disk,
      useRecorded: () => Promise.resolve(disk),
    } as never);
  }
  container.instance(databaseManagerToken, database.database);
  const update = vi.fn(() =>
    Promise.resolve({ takesEffect: 'now', hint: 'Applied.' }),
  );
  const application = {
    container,
    config: {
      get: () => ({ default: 'local' }),
      items: () => ITEMS,
      manifest: () => ({ schemaVersion: 1, sections }),
      status: () => ({ store: { name: store } }),
      revisions: () => ({ store: '7' }),
      isStored: (path: string) =>
        ITEMS.some((item) => item.path === path && item.stored),
      update,
    },
  } as unknown as AppPluginApplication;
  const router = await appearanceRoute.createRouter(application);
  const assets = await assetRoute.createRouter(application);
  const call = async (path: string, body?: unknown) => {
    const response = await router.request(path, {
      method: body === undefined ? 'GET' : 'PATCH',
      ...(body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
            headers: { 'content-type': 'application/json' },
          }),
    });
    return { status: response.status, body: await response.json() };
  };
  /** Uploads one file as the `file` field, or sends `body` as it is. */
  const upload = async (file: File | BodyInit, type?: string) => {
    let body: BodyInit;
    if (file instanceof File) {
      const form = new FormData();
      form.append('file', file);
      body = form;
    } else body = file;
    const response = await assets.request('/config/appearance/assets', {
      method: 'POST',
      body,
      ...(type ? { headers: { 'content-type': type } } : {}),
    });
    return { status: response.status, body: await response.json() };
  };
  return { router, assets, call, upload, update, objects };
}

describe('appearance route', () => {
  it('asks for read to see the settings and manage to change them', async () => {
    const path = '/config/appearance';
    const change = { revision: '7', title: 'Acme' };
    const stranger = await routes([]);
    expect((await stranger.call(path)).status).toBe(403);
    expect((await stranger.call(path, change)).status).toBe(403);

    const reader = await routes(['read']);
    const read = await reader.call(path);
    expect(read.status).toBe(200);
    expect(read.body.data.canManage).toBe(false);
    expect(
      read.body.data.items.flatMap(
        (item: { actions: string[] }) => item.actions,
      ),
    ).toEqual([]);
    expect((await reader.call(path, change)).status).toBe(403);
    expect(reader.update).not.toHaveBeenCalled();

    const manager = await routes(['read', 'manage']);
    expect((await manager.call(path, change)).status).toBe(200);
    expect(manager.update).toHaveBeenCalledOnce();
  });

  it('lists only the settings of the page the application offers, with a parent config.yml sets as one value', async () => {
    const { call } = await routes(['read', 'manage']);
    const { data } = (await call('/config/appearance')).body;
    expect(data).toMatchObject({ revision: '7', storeEnabled: true });
    expect(
      data.items.map((item: { path: string; actions: string[] }) => [
        item.path,
        item.actions,
      ]),
    ).toEqual([
      ['client.app.title', ['set', 'reset']],
      ['client.app.logo', []],
      ['i18n.defaultLocale', ['set']],
    ]);
  });

  it('follows the application’s writable and read-only patterns', async () => {
    const { call } = await routes(['read', 'manage'], 'database', {
      client: { writable: ['**'], readonly: ['app.title'] },
      i18n: { writable: ['**'], readonly: [] },
    });
    const { data } = (await call('/config/appearance')).body;
    expect(data.items.map((item: { path: string }) => item.path)).toEqual([
      'client.app.logo',
      'client.layout.sidebarFooter.title',
      'client.layout.sidebarFooter',
      'i18n.defaultLocale',
    ]);
  });

  it('maps fields to their paths, removes a stored value for null and refuses any other field', async () => {
    const { call, update } = await routes(['read', 'manage']);
    const response = await call('/config/appearance', {
      revision: '7',
      title: null,
      // Nothing is stored for it, so there is nothing to remove.
      favicon: null,
      // Empty is a value of its own: no watermark.
      watermark: '',
      logoMarkDark: '/mark.svg',
    });
    expect(response.body.data).toMatchObject({
      takesEffect: 'now',
      revision: '7',
    });
    expect(update).toHaveBeenCalledWith(
      [
        { op: 'unset', path: 'client.app.title' },
        { op: 'set', path: 'client.app.watermark', value: '' },
        { op: 'set', path: 'client.app.logo.markDark', value: '/mark.svg' },
      ],
      { expectedRevision: '7', actor: 'person-1' },
    );
    update.mockClear();
    for (const extra of [
      { 'logging.level': 'debug' },
      { 'i18n.defaultLocale': 'zh-CN' },
    ])
      expect(
        (await call('/config/appearance', { revision: '7', ...extra })).status,
      ).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it('offers the languages of the application and refuses another', async () => {
    const { call, update } = await routes(['read', 'manage']);
    expect((await call('/config/appearance')).body.data.locales).toEqual([
      { locale: 'en-US', label: 'English' },
      { locale: 'zh-CN', label: '中文' },
    ]);
    const refused = await call('/config/appearance', {
      revision: '7',
      defaultLocale: 'fr-FR',
    });
    expect(refused.status).toBe(400);
    expect(refused.body.error.reason).toBe('CONFIG_LOCALE_UNSUPPORTED');
    expect(update).not.toHaveBeenCalled();
  });

  it('offers no change while the application has no configuration store', async () => {
    const { call } = await routes(['read', 'manage'], 'none');
    const { data } = (await call('/config/appearance')).body;
    expect(data).toMatchObject({ storeEnabled: false, canManage: true });
    expect(data.items[0].actions).toEqual([]);
  });

  it('declares every route in the API document', async () => {
    const { router } = await routes([]);
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Test', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  });
});

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';

describe('brand images', () => {
  it('stores an image a manager uploads and serves it to anyone, cached and sandboxed', async () => {
    const { assets, upload, objects } = await routes(['read', 'manage']);
    const stored = await upload(
      new File([SVG], 'Logo.SVG', { type: 'image/svg+xml' }),
    );
    expect(stored.status).toBe(201);
    const url = stored.body.data.url as string;
    // A path from the mount point, which the shell, the tab icon and shared links resolve against the base path.
    expect(url).toMatch(
      /^\/api\/config\/appearance\/assets\/[0-9a-f-]{36}\.svg$/u,
    );
    const name = url.split('/').pop()!;
    expect([...objects!.keys()]).toEqual([`appearance/${name}`]);

    const served = await assets.request(`/config/appearance/assets/${name}`);
    expect(served.status).toBe(200);
    expect(served.headers.get('content-type')).toBe('image/svg+xml');
    expect(served.headers.get('x-content-type-options')).toBe('nosniff');
    expect(served.headers.get('content-security-policy')).toMatch(
      /^sandbox\b/u,
    );
    expect(served.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(await served.text()).toBe(SVG);

    const png = await upload(
      new File([PNG], 'mark.png', { type: 'image/png' }),
    );
    const pngServed = await assets.request(
      png.body.data.url.replace(/^\/api/u, ''),
    );
    expect(pngServed.headers.get('content-type')).toBe('image/png');
    expect(pngServed.headers.get('content-security-policy')).toBeNull();

    // An editor's export: a declaration, a doctype with an internal subset and a comment before the svg root.
    const exported = await upload(
      new File(
        [
          '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" [<!ENTITY a "b">]>\n<!-- Generator: editor -->\n<svg xmlns="http://www.w3.org/2000/svg"/>',
        ],
        'export.svg',
        { type: 'image/svg+xml' },
      ),
    );
    expect(exported.status).toBe(201);
  });

  it('refuses an upload without manage, of another kind of file or too large, and stores nothing', async () => {
    const reader = await routes(['read']);
    expect(
      (await reader.upload(new File([PNG], 'a.png', { type: 'image/png' })))
        .status,
    ).toBe(403);
    expect(reader.objects!.size).toBe(0);

    const { upload, objects } = await routes(['read', 'manage']);
    const refusals = [
      // Not an accepted extension.
      new File(['<html></html>'], 'page.html', { type: 'text/html' }),
      // An HTML page renamed to look like an image.
      new File(['<html><script></script></html>'], 'logo.png', {
        type: 'image/png',
      }),
      // A type the extension does not allow.
      new File([PNG], 'logo.png', { type: 'text/html' }),
      new File(['plain text'], 'logo.svg', { type: 'image/svg+xml' }),
      // An XML document whose root is not svg, though it holds one.
      new File(
        [
          '<?xml version="1.0"?><!-- logo --><document><svg xmlns="http://www.w3.org/2000/svg"/></document>',
        ],
        'logo.svg',
        { type: 'image/svg+xml' },
      ),
    ];
    for (const file of refusals) {
      const refused = await upload(file);
      expect(refused.status).toBe(400);
      expect(refused.body.error.reason).toBe('INVALID_FILE');
    }
    const large = new Uint8Array(2 * 1024 * 1024 + 1);
    large.set(PNG);
    const tooLarge = await upload(
      new File([large], 'big.png', { type: 'image/png' }),
    );
    expect(tooLarge.status).toBe(413);
    expect(tooLarge.body.error.reason).toBe('FILE_TOO_LARGE');
    const notMultipart = await upload('{}', 'application/json');
    expect(notMultipart.status).toBe(415);
    expect(objects!.size).toBe(0);
  });

  it('refuses an upload without a session but serves the image to it', async () => {
    const { assets, upload, objects } = await routes(null);
    const refused = await upload(
      new File([PNG], 'a.png', { type: 'image/png' }),
    );
    expect(refused.status).toBe(401);
    expect(objects!.size).toBe(0);

    // The image the quality seed names for the read route's file parameter.
    const name = qualitySeed.bindings.paths.file;
    objects!.set(qualitySeed.entities.appearanceImages[0]!.key, PNG);
    const served = await assets.request(`/config/appearance/assets/${name}`);
    expect(served.status).toBe(200);
    expect(served.headers.get('content-type')).toBe('image/png');
  });

  it('serves only names an upload gives, from its own folder', async () => {
    const { assets, objects } = await routes([]);
    objects!.set('secret.png', PNG);
    objects!.set('appearance/../secret.png', PNG);
    for (const name of [
      'secret.png',
      '..%2Fsecret.png',
      '00000000-0000-0000-0000-000000000000.html',
      '00000000-0000-0000-0000-000000000000.png',
    ]) {
      const response = await assets.request(
        `/config/appearance/assets/${name}`,
      );
      expect(response.status).toBe(404);
    }
  });

  it('says whether images can be uploaded, and refuses them without a disk or a store', async () => {
    const withDisk = await routes(['read', 'manage']);
    expect(
      (await withDisk.call('/config/appearance')).body.data.uploadsEnabled,
    ).toBe(true);

    const noDisk = await routes(['read', 'manage'], 'database', DECLARED, null);
    expect(
      (await noDisk.call('/config/appearance')).body.data.uploadsEnabled,
    ).toBe(false);
    const refused = await noDisk.upload(
      new File([PNG], 'a.png', { type: 'image/png' }),
    );
    expect(refused.body.error.reason).toBe('DRIVE_UNAVAILABLE');

    const noStore = await routes(['read', 'manage'], 'none');
    expect(
      (await noStore.upload(new File([PNG], 'a.png', { type: 'image/png' })))
        .body.error.reason,
    ).toBe('CONFIG_STORE_DISABLED');
  });

  it('records the disk of images stored before records existed, where the default disk has them', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'brand-images-'));
    try {
      const drive = {
        default: 'local',
        disks: Object.fromEntries(
          ['local', 'archive', 'empty'].map((name) => [
            name,
            {
              driver: 'fs' as const,
              location: path.join(root, name),
              visibility: 'private' as const,
            },
          ]),
        ),
      };
      const container = new ServiceContainer();
      const manager = createDriveManager(drive);
      container.instance(driveManagerToken, manager);
      container.instance(databaseManagerToken, database.database);
      const app = {
        container,
        config: { get: () => drive },
      } as unknown as AppPluginApplication;
      const old = `${randomUUID()}.png`;
      await manager.use('local').put(`appearance/${old}`, PNG);
      await manager.use('local').put('appearance/notes.txt', 'not an image');

      await recordExistingAppearanceAssets(app);
      drive.default = 'empty';
      manager.update(drive);
      // Nothing was ever uploaded to this disk, and an image already recorded keeps its disk.
      await recordExistingAppearanceAssets(app);
      expect(await readAppearanceAsset(app, old)).toEqual(PNG);
      expect(
        await database.database
          .repository('configAppearanceAssets')
          .findMany({ filter: { file: old } }),
      ).toMatchObject([{ file: old, disk: 'local', size: PNG.length }]);
      expect(
        await database.database
          .repository('configAppearanceAssets')
          .exists({ filter: { file: 'notes.txt' } }),
      ).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('declares both routes in the API document, the image as public', async () => {
    const { assets } = await routes([]);
    expect(findUndeclaredApiRoutes(assets)).toEqual([]);
    const document = await generateApiDocument(assets, {
      info: { title: 'Test', version: '1.0.0' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    // The published addresses: saved settings and cached pages keep pointing at them.
    expect(
      document.paths?.['/api/config/appearance/assets']?.post?.operationId,
    ).toBe('configUploadAppearanceAsset');
    expect(
      document.paths?.['/api/config/appearance/assets/{file}']?.get?.security,
    ).toEqual([]);
  });
});
