import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppConfigItem } from '@nocobase/app-server/config';
import { i18nToken } from '@nocobase/app-server/i18n';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import appearanceRoute from '../../server/routes/appearance.js';
import { appearanceAccess } from '../../shared/access.js';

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

/** The routes for a caller holding `grants`, over a configuration that records what it is asked to write. */
async function routes(
  grants: readonly Grant[],
  store = 'database',
  sections: Record<
    string,
    { writable: string[]; readonly: string[] }
  > = DECLARED,
) {
  const container = new ServiceContainer();
  const held = new Set(
    grants.map((grant) => JSON.stringify(appearanceAccess(grant))),
  );
  const can = (check: unknown) => held.has(JSON.stringify(check));
  container.instance(authenticationToken, {
    required: () => (_context: unknown, next: () => Promise<void>) => next(),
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
  const update = vi.fn(() =>
    Promise.resolve({ takesEffect: 'now', hint: 'Applied.' }),
  );
  const router = await appearanceRoute.createRouter({
    container,
    config: {
      items: () => ITEMS,
      manifest: () => ({ schemaVersion: 1, sections }),
      status: () => ({ store: { name: store } }),
      revisions: () => ({ store: '7' }),
      isStored: (path: string) =>
        ITEMS.some((item) => item.path === path && item.stored),
      update,
    },
  } as unknown as AppPluginApplication);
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
  return { router, call, update };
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
      watermark: false,
      logoMarkDark: '/mark.svg',
    });
    expect(response.body.data).toMatchObject({
      takesEffect: 'now',
      revision: '7',
    });
    expect(update).toHaveBeenCalledWith(
      [
        { op: 'unset', path: 'client.app.title' },
        { op: 'set', path: 'client.app.watermark', value: false },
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
