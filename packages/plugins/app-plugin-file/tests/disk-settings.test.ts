// @vitest-environment node
import { existsSync } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import {
  AppConfig,
  AppConfigInvalidError,
  defaultAppConfigs,
  defineAppConfig,
} from '@nocobase/app-server/config';
import {
  defineDriveConfig,
  defineDriveDriverVariant,
  driveDriversToken,
  DriveProvider,
  driveManagerToken,
} from '@nocobase/app-server/drive';
import {
  defineServerPlugin,
  defineServerPlugins,
  type AppPluginApplication,
} from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-server/runtime';
import { createTestDatabase } from '@nocobase/app-testing/server';
import {
  applyConfigStoreChanges,
  ConfigRevisionConflictError,
  ConfigStoreError,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import {
  createDriveDriverRegistry,
  DriveDiskConfigError,
  type AppDriveConfig,
  type DriveDiskSettings,
  type DriveDriverDefinition,
} from '@nocobase/drive';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ServerFileRepositoryManager } from '../server/repository.js';
import storageRoutes from '../server/routes/index.js';
import { storageRouteState } from '../server/route-kit.js';
import { serverFileRepositoryManagerToken } from '../server/token.js';
import type { FileUsageDefinition } from '../server/usages.js';
import type { FileStorageView } from '../shared/storage.js';

const cleanup: (() => unknown)[] = [];
afterEach(async () => {
  for (const fn of cleanup.splice(0).reverse()) await fn();
});

const SECRET = 'fixture-secret-access-key';
const KEY_ID = 'fixture-access-key-id';

/** The requests an S3 disk makes, against objects in memory. `deny` answers every request of a kind with 403. */
async function s3Server() {
  const objects = new Map<string, Buffer>();
  const denied = new Set<string>();
  const requests: string[] = [];
  let connections = 0;
  /** The access key each request was signed with. */
  const authorized: string[] = [];
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const key = decodeURIComponent(request.url!.split('?')[0]);
      const method = request.method!;
      requests.push(`${method} ${key}`);
      authorized.push(
        /Credential=([^/]+)/u.exec(request.headers.authorization ?? '')?.[1] ??
          '',
      );
      if (denied.has(method)) {
        response.writeHead(403, { 'content-type': 'application/xml' });
        response.end(
          `<Error><Code>AccessDenied</Code><Message>${SECRET}</Message></Error>`,
        );
      } else if (method === 'PUT') {
        // The SDK may send the body in signed chunks; the check compares the content, so keep only the data.
        const body = Buffer.concat(chunks).toString();
        const data = request.headers['x-amz-decoded-content-length']
          ? body.split('\r\n')[1]
          : body;
        objects.set(key, Buffer.from(data));
        response.end();
      } else if (method === 'DELETE') {
        objects.delete(key);
        response.writeHead(204).end();
      } else if (objects.has(key)) {
        response.end(method === 'HEAD' ? undefined : objects.get(key));
      } else {
        response.writeHead(404, { 'content-type': 'application/xml' });
        response.end(
          method === 'HEAD'
            ? undefined
            : '<Error><Code>NoSuchKey</Code></Error>',
        );
      }
    });
  });
  server.on('connection', () => connections++);
  await new Promise<void>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve()),
  );
  cleanup.push(() => {
    server.closeAllConnections();
    server.close();
  });
  const { port } = server.address() as AddressInfo;
  return {
    objects,
    connections: () => connections,
    denied,
    requests,
    authorized,
    disk: {
      driver: 's3',
      visibility: 'private',
      bucket: 'files',
      region: 'us-east-1',
      endpoint: `http://127.0.0.1:${port}`,
      forcePathStyle: true,
      credentials: { accessKeyId: KEY_ID, secretAccessKey: SECRET },
    } as const,
    /** The same disk as the settings page adds it. */
    added: (name: string) => ({
      name,
      driver: 's3',
      values: {
        visibility: 'private',
        bucket: 'files',
        region: 'us-east-1',
        endpoint: `http://127.0.0.1:${port}`,
        forcePathStyle: true,
        'credentials.accessKeyId': KEY_ID,
        'credentials.secretAccessKey': SECRET,
      },
    }),
  };
}

async function temporaryFolder(): Promise<string> {
  const folder = await mkdtemp(path.join(tmpdir(), 'disk-settings-site-'));
  cleanup.push(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

async function fixture({
  granted = ['read', 'check', 'configure'],
  store = true,
  locked,
  code = {},
  deployed = {},
  plugins = [],
}: {
  readonly granted?: readonly string[];
  readonly store?: boolean;
  readonly locked?: readonly string[];
  /** Disks of the application's code, beside `local`. */
  readonly code?: AppDriveConfig['disks'];
  /** Sections of config.yml. */
  readonly deployed?: Readonly<Record<string, unknown>>;
  readonly plugins?: Parameters<typeof defineServerPlugins>[0];
} = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'disk-settings-'));
  cleanup.push(() => rm(root, { recursive: true, force: true }));
  const testDatabase = await createTestDatabase();
  cleanup.push(() => testDatabase.destroy());
  const container = new ServiceContainer();
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () =>
        new AppConfig().load({
          name: 'configuration-file',
          read: async () => ({
            kind: 'map',
            value: {
              ...deployed,
              ...(locked ? { config: { locked: [...locked] } } : {}),
            } as never,
          }),
        }),
      defaultConfigs: defaultAppConfigs({
        drive: defineDriveConfig(({ paths }) => ({
          default: 'local',
          disks: {
            local: {
              driver: 'fs',
              location: paths.storage(),
              visibility: 'private',
            },
            ...code,
          },
        })),
        knowledge: defineAppConfig<{ disk?: string }>({
          defaults: () => ({ disk: '' }),
          writable: ['disk'],
          apply: 'live',
          fields: { disk: { type: 'string', references: 'drive.disks' } },
        }),
      }),
      plugins: defineServerPlugins(plugins),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'disk-settings-test',
      appName: 'disk-settings-test',
      basePath: '',
      mode: 'embedded',
      paths: { rootDir: root },
      env: {},
      registerDisposer(): void {},
    },
  );
  const { config } = runtime;
  let snapshot: ConfigStoreSnapshot = { revision: '1', entries: {} };
  const write = (changes: Parameters<typeof applyConfigStoreChanges>[1]) =>
    (snapshot = {
      revision: String(Number(snapshot.revision) + 1),
      entries: applyConfigStoreChanges(snapshot.entries, changes),
    });
  if (store)
    await config.attachStore({
      name: 'memory',
      shared: true,
      read: async () => snapshot,
      write: async (changes, { expectedRevision }) => {
        if (expectedRevision !== snapshot.revision)
          throw new ConfigRevisionConflictError();
        return write(changes);
      },
    });
  // The application installs the full translation; its statuses are what the routes pass on.
  config.toApiError = async (error) =>
    error instanceof ConfigStoreError
      ? new ApiError({
          status:
            error.code === 'CONFIG_REVISION_CONFLICT'
              ? 'ABORTED'
              : 'FAILED_PRECONDITION',
          reason: error.code,
          domain: 'config',
          message: error.message,
        })
      : error instanceof AppConfigInvalidError
        ? new ApiError({
            status: 'INVALID_ARGUMENT',
            reason: 'CONFIG_INVALID',
            domain: 'config',
            message: error.message,
          })
        : undefined;
  container.instance(authenticationToken, {
    required: () => async (context, next) => {
      context.set('auth', { user: { id: 'admin' }, session: {} });
      await next();
    },
  } as unknown as Auth);
  container.instance(authorizationToken, {
    middleware: () => async (context, next) => {
      context.set('authz', {
        can: async ({ action }: { action: string }) => granted.includes(action),
      });
      await next();
    },
  } as unknown as Authorization);
  const app = {
    appName: 'test',
    publicBasePath: '',
    paths: runtime.paths,
    config,
    router: new Hono(),
    container,
  } as unknown as AppPluginApplication;
  const provider = new DriveProvider(app);
  provider.register();
  await provider.boot();
  cleanup.push(() => provider.shutdown());
  const manager = new ServerFileRepositoryManager(
    testDatabase.database,
    () => container.resolve(driveManagerToken),
    config,
  );
  container.instance(serverFileRepositoryManagerToken, manager);
  const router = new Hono();
  for (const route of storageRoutes)
    router.route('/', await route.createRouter(app));

  const call = async (method: string, url: string, body?: object) => {
    const response = await router.request(`/file/${url}`, {
      method,
      ...(body && {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
      }),
    });
    const text = await response.text();
    return {
      status: response.status,
      text,
      body: text ? JSON.parse(text) : undefined,
    };
  };
  /** Sends a change with the current revision. */
  const change = (method: string, url: string, body: object = {}) =>
    method === 'DELETE'
      ? call(method, `${url}?revision=${snapshot.revision}`)
      : call(method, url, { revision: snapshot.revision, ...body });
  const view = async (): Promise<FileStorageView> =>
    (await call('GET', 'storage')).body.data;
  const disk = async (name: string) =>
    (await view()).disks.find((item) => item.name === name);
  /** A feature keeping files, with one record per given object key. */
  const feature = async (
    usage: Partial<FileUsageDefinition> & { readonly id: string },
    files: readonly { readonly disk: string; readonly key: string }[] = [],
  ) => {
    const column = usage.objectKey?.field ?? 'key';
    await testDatabase.database
      .builder()
      .createCollection(usage.id, (collection) => {
        collection.string('id').primary().notNull();
        collection.string('disk', { length: 255 }).notNull();
        collection.text(column).notNull();
        collection.bigInt('size').notNull();
      });
    for (const [index, file] of files.entries())
      await testDatabase.database.repository(usage.id).createOne({
        values: {
          id: String(index),
          disk: file.disk,
          [column]: file.key,
          size: 4,
        },
      });
    manager.registerUsage({
      title: usage.id,
      collection: usage.id,
      disk: { default: true },
      download: 'authenticated',
      ...usage,
    });
  };
  return {
    app,
    root,
    config,
    router,
    call,
    change,
    view,
    disk,
    feature,
    drive: () => container.resolve(driveManagerToken),
    entries: () => snapshot.entries,
    /** What another instance or the command line does: the store changes and this one hears of it. */
    elsewhere: async (changes: Parameters<typeof write>[0]) => {
      write(changes);
      await config.reload();
    },
    /** The store changes and this instance has not heard yet. */
    unheard: write,
  };
}

const photos = {
  name: 'photos',
  driver: 'fs',
  values: { visibility: 'private' },
};
const reasonOf = (response: { body: any }) => response.body.error.reason;

describe('adding a disk', () => {
  it('saves a checked local disk in its own directory and uses it at once', async () => {
    const { change, view, disk, drive, root, entries } = await fixture();
    expect((await view()).configuration).toMatchObject({
      revision: '1',
      canConfigure: true,
      writable: true,
      readonlyReason: null,
      defaultWritable: true,
      drivers: [{ driver: 'fs' }, { driver: 's3' }, { driver: 'oss' }],
    });
    const created = await change('POST', 'disks', photos);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      disk: 'photos',
      revision: '2',
      takesEffect: 'now',
      check: { ok: true },
    });
    await drive().use('photos').put('a.txt', 'a');
    expect(existsSync(path.join(root, 'storage/uploads/photos/a.txt'))).toBe(
      true,
    );
    expect(
      await readdir(path.join(root, 'storage/uploads/photos/nocobase-check')),
    ).toEqual([]);
    expect(entries()['drive.disks.photos.location']).toBe(
      'storage/uploads/photos',
    );
    expect(await disk('photos')).toMatchObject({
      source: 'store',
      location: { path: 'storage/uploads/photos/' },
      sources: { driver: 'store', maxFileSizeMb: 'default' },
      lastCheck: { ok: true },
      management: {
        editable: true,
        restorable: false,
        deletable: true,
        deleteRefusal: null,
      },
    });
  });

  it('accepts names of 100 characters and refuses longer or malformed ones, a taken name and a path', async () => {
    const { change } = await fixture();
    expect(
      (await change('POST', 'disks', { ...photos, name: 'a'.repeat(100) }))
        .status,
    ).toBe(201);
    for (const name of ['a'.repeat(101), '1a', 'a.b', 'a/b', 'a b', '', '图'])
      expect([
        name,
        (await change('POST', 'disks', { ...photos, name })).status,
      ]).toEqual([name, 400]);
    for (const extra of [
      { location: '/etc' },
      { location: 'storage/uploads/other' },
      { bucket: 'files' },
      { maxFileSizeMb: 0 },
      { url: '/files' },
      { url: 'javascript:alert(1)', visibility: 'public' },
      { visibility: null },
      { visibility: 'open' },
    ])
      expect(
        (
          await change('POST', 'disks', {
            ...photos,
            values: { ...photos.values, ...extra },
          })
        ).status,
      ).toBe(400);
    const taken = await change('POST', 'disks', { ...photos, name: 'local' });
    expect([taken.status, reasonOf(taken)]).toEqual([409, 'DISK_NAME_TAKEN']);
  });

  it('refuses a directory equal to, inside or around the one of another disk', async () => {
    const { change, root } = await fixture({
      deployed: {
        drive: {
          disks: {
            nested: {
              driver: 'fs',
              visibility: 'private',
              location: 'storage/uploads/outer/inner',
            },
            upper: {
              driver: 'fs',
              visibility: 'private',
              location: 'storage/uploads/Upper',
            },
          },
        },
      },
    });
    // A link inside the upload directory leads to the directory of another disk.
    await mkdir(path.join(root, 'storage/uploads/outer/inner'), {
      recursive: true,
    });
    await symlink(
      path.join(root, 'storage/uploads/outer/inner'),
      path.join(root, 'storage/uploads/linked'),
    );
    for (const name of ['outer', 'UPPER', 'linked']) {
      const refused = await change('POST', 'disks', { ...photos, name });
      expect([name, refused.status, reasonOf(refused)]).toEqual([
        name,
        400,
        'DISK_LOCATION_OVERLAPS',
      ]);
    }
    expect(
      (await change('POST', 'disks', { ...photos, name: 'outer2' })).status,
    ).toBe(201);
  });

  it('saves nothing when the storage refuses, and reports codes but never a message or secret', async () => {
    const { change, entries, view } = await fixture();
    const s3 = await s3Server();
    s3.denied.add('DELETE');
    const refused = await change('POST', 'disks', s3.added('cloud'));
    expect([refused.status, reasonOf(refused)]).toEqual([
      400,
      'DISK_CHECK_FAILED',
    ]);
    expect(refused.body.error.metadata.check.steps).toMatchObject([
      { step: 'write', status: 'passed' },
      { step: 'read', status: 'passed' },
      { step: 'url', status: 'passed' },
      { step: 'delete', status: 'failed', errorName: 'AccessDenied' },
    ]);
    expect(refused.text).not.toContain(SECRET);
    expect(entries()).toEqual({});

    s3.denied.clear();
    expect((await change('POST', 'disks', s3.added('cloud'))).status).toBe(201);
    const text = JSON.stringify(await view());
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain(KEY_ID);
  });

  it('names an OSS field the driver refuses before contacting anything', async () => {
    const { change } = await fixture();
    const oss = {
      visibility: 'private',
      bucket: 'files',
      region: 'oss-cn-hangzhou',
      'credentials.provider': 'aliyun-ecs-ram-role',
    };
    const add = (values: object) =>
      change('POST', 'disks', { name: 'aliyun', driver: 'oss', values });
    const refused = await add({
      ...oss,
      domain: 'http://files.example.com',
    });
    expect(refused.body.error).toMatchObject({
      reason: 'DISK_SETTING_INVALID',
      fieldViolations: [{ field: 'domain' }],
    });
    for (const invalid of [
      [{ region: 'cn-hangzhou' }, 'region'],
      [{ 'credentials.provider': '' }, 'credentials.accessKeyId'],
      [
        { 'credentials.provider': '', 'credentials.accessKeyId': 'a' },
        'credentials.accessKeySecret',
      ],
      [{ 'credentials.accessKeyId': 'a' }, 'credentials.accessKeyId'],
    ] as const) {
      const response = await add({ ...oss, ...invalid[0] });
      expect(response.body.error).toMatchObject({
        reason: 'DISK_SETTING_INVALID',
        fieldViolations: [{ field: invalid[1] }],
      });
    }
  });
});

describe('changing a disk', () => {
  it('keeps the saved secret, tests with it, and never answers it', async () => {
    const { change, call, disk, config } = await fixture();
    const s3 = await s3Server();
    await change('POST', 'disks', s3.added('cloud'));
    expect((await disk('cloud'))!.management).toMatchObject({
      values: {
        bucket: 'files',
        endpoint: s3.disk.endpoint,
        forcePathStyle: true,
      },
      secrets: {
        'credentials.accessKeyId': true,
        'credentials.secretAccessKey': true,
      },
    });
    const checked = await call('POST', 'disks/check', {
      disk: 'cloud',
      values: { maxFileSizeMb: 5 },
    });
    expect(checked.body.data).toMatchObject({ disk: 'cloud', ok: true });
    expect((await disk('cloud'))!.maxFileSizeMb).toBe(20);

    const updated = await change('PATCH', 'disks/cloud', {
      values: { maxFileSizeMb: 5 },
    });
    expect(updated.status).toBe(200);
    expect(updated.text).not.toContain(SECRET);
    expect(config.get('drive.disks.cloud')).toMatchObject({
      maxFileSizeMb: 5,
      credentials: { accessKeyId: KEY_ID, secretAccessKey: SECRET },
    });
    // Null returns a field to its default.
    await change('PATCH', 'disks/cloud', {
      values: { maxFileSizeMb: null },
    });
    expect((await disk('cloud'))!.maxFileSizeMb).toBe(20);
  });

  it('moves an S3 disk from its keys to the credentials of the server and back', async () => {
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'server-key-id');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'server-secret');
    cleanup.push(() => vi.unstubAllEnvs());
    const s3 = await s3Server();
    const { change, disk, config, entries } = await fixture();
    await change('POST', 'disks', s3.added('cloud'));
    const keys = (id: string | null, secret: string | null) => ({
      'credentials.accessKeyId': id,
      'credentials.secretAccessKey': secret,
    });
    // One key alone is refused, and so is the choice itself, which only the form knows.
    for (const values of [
      { 'credentials.accessKeyId': null },
      { 'credentials.secretAccessKey': null },
      { credentialSource: 'server' },
    ])
      expect(reasonOf(await change('PATCH', 'disks/cloud', { values }))).toBe(
        'DISK_SETTING_INVALID',
      );

    s3.authorized.length = 0;
    const switched = await change('PATCH', 'disks/cloud', {
      values: keys(null, null),
    });
    expect(switched.status).toBe(200);
    expect(new Set(s3.authorized)).toEqual(new Set(['server-key-id']));
    expect((await disk('cloud'))!.management.secrets).toEqual({
      'credentials.accessKeyId': false,
      'credentials.secretAccessKey': false,
    });
    const { credentials } = config.get<{
      credentials?: Record<string, unknown>;
    }>('drive.disks.cloud')!;
    expect(Object.values(credentials ?? {}).filter(Boolean)).toEqual([]);
    expect(JSON.stringify(entries())).not.toContain(SECRET);

    s3.authorized.length = 0;
    await change('PATCH', 'disks/cloud', { values: keys(KEY_ID, SECRET) });
    expect(new Set(s3.authorized)).toEqual(new Set([KEY_ID]));
    expect(config.get('drive.disks.cloud')).toMatchObject({
      credentials: { accessKeyId: KEY_ID, secretAccessKey: SECRET },
    });
  });

  it('adds an S3 disk that uses the credentials of the server', async () => {
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'server-key-id');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'server-secret');
    cleanup.push(() => vi.unstubAllEnvs());
    const s3 = await s3Server();
    const { change, config } = await fixture();
    const {
      'credentials.accessKeyId': _id,
      'credentials.secretAccessKey': _secret,
      ...values
    } = s3.added('cloud').values;
    const added = await change('POST', 'disks', {
      name: 'cloud',
      driver: 's3',
      values,
    });
    expect(added.status).toBe(201);
    expect(new Set(s3.authorized)).toEqual(new Set(['server-key-id']));
    expect(config.get('drive.disks.cloud')).not.toHaveProperty('credentials');
  });

  it('refuses the fields fixed at creation, those of another driver and redacted values', async () => {
    const { change, disk } = await fixture();
    await change('POST', 'disks', photos);
    for (const [values, reason] of [
      [{ driver: 's3' }, 'DISK_SETTING_INVALID'],
      [{ bucket: 'b' }, 'DISK_SETTING_INVALID'],
      [{ location: 'storage/uploads/other' }, 'DISK_SETTING_INVALID'],
      [{ name: 'other' }, 'DISK_SETTING_INVALID'],
      [{ 'credentials.accessKeyId': null }, 'DISK_SETTING_INVALID'],
      [{ url: '[redacted]' }, 'DISK_SETTING_INVALID'],
    ] as const)
      expect([
        values,
        reasonOf(await change('PATCH', 'disks/photos', { values })),
      ]).toEqual([values, reason]);
    for (const body of [
      { visibility: 'public' },
      { restore: true, values: { maxFileSizeMb: 1 } },
    ])
      expect((await change('PATCH', 'disks/photos', body)).status).toBe(400);
    expect(await disk('photos')).toMatchObject({ visibility: 'private' });
  });

  it('requires fresh access keys before either route contacts a new service address', async () => {
    const target = await s3Server();
    const { call, change } = await fixture({
      deployed: {
        drive: {
          disks: {
            aliyun: {
              driver: 'oss',
              visibility: 'private',
              bucket: 'files',
              region: 'oss-cn-hangzhou',
              credentials: { accessKeyId: KEY_ID, accessKeySecret: SECRET },
            },
          },
        },
      },
    });
    const first = await s3Server();
    expect((await change('POST', 'disks', first.added('cloud'))).status).toBe(
      201,
    );
    for (const [disk, address, secret] of [
      [
        'cloud',
        { endpoint: target.disk.endpoint },
        'credentials.secretAccessKey',
      ],
      ['cloud', { endpoint: null }, 'credentials.secretAccessKey'],
      [
        'aliyun',
        { domain: target.disk.endpoint.replace('http:', 'https:') },
        'credentials.accessKeySecret',
      ],
    ] as const) {
      for (const [values, field] of [
        [address, 'credentials.accessKeyId'],
        [{ ...address, 'credentials.accessKeyId': KEY_ID }, secret],
      ] as const) {
        for (const response of [
          await call('POST', 'disks/check', { disk, values }),
          await change('PATCH', `disks/${disk}`, { values }),
        ])
          expect(response.body.error).toMatchObject({
            reason: 'DISK_SETTING_INVALID',
            fieldViolations: [{ field }],
          });
      }
    }
    expect(target.connections()).toBe(0);
    const values = {
      endpoint: target.disk.endpoint,
      'credentials.accessKeyId': KEY_ID,
      'credentials.secretAccessKey': SECRET,
    };
    expect(
      (await call('POST', 'disks/check', { disk: 'cloud', values })).body.data
        .ok,
    ).toBe(true);
    expect((await change('PATCH', 'disks/cloud', { values })).status).toBe(200);
    expect(target.requests.length).toBeGreaterThan(0);
  });

  it('keeps the settings in use when the changed ones fail', async () => {
    const { change, config, disk, drive } = await fixture();
    const s3 = await s3Server();
    await change('POST', 'disks', s3.added('cloud'));
    const before = structuredClone(config.get('drive.disks.cloud'));
    const refused = await change('PATCH', 'disks/cloud', {
      values: {
        endpoint: 'http://127.0.0.1:1',
        'credentials.accessKeyId': KEY_ID,
        'credentials.secretAccessKey': SECRET,
      },
    });
    expect(reasonOf(refused)).toBe('DISK_CHECK_FAILED');
    expect(refused.body.error.metadata.check.steps[0]).toMatchObject({
      status: 'failed',
      errorName: 'ECONNREFUSED',
    });
    expect(config.get('drive.disks.cloud')).toEqual(before);
    expect((await disk('cloud'))!.lastCheck).toMatchObject({ ok: true });
    await drive().use('cloud').put('still.txt', 'here');
  });

  it('reads files already on the disk with the changed settings before saving', async () => {
    const { change, feature, disk } = await fixture();
    const [first, second] = [await s3Server(), await s3Server()];
    await change('POST', 'disks', first.added('cloud'));
    first.objects.set('/files/kept/1', Buffer.from('kept'));
    await feature(
      { id: 'attachments', objectKey: { field: 'path', prefix: 'kept/' } },
      [
        // A record whose object was lost earlier does not stand in the way.
        { disk: 'cloud', key: 'lost' },
        { disk: 'cloud', key: '1' },
      ],
    );
    const moved = {
      values: {
        endpoint: second.disk.endpoint,
        'credentials.accessKeyId': KEY_ID,
        'credentials.secretAccessKey': SECRET,
      },
    };
    const refused = await change('PATCH', 'disks/cloud', moved);
    expect(refused.body.error.metadata.check.steps).toMatchObject([
      { step: 'write', status: 'passed' },
      { step: 'read', status: 'passed' },
      { step: 'url', status: 'passed' },
      { step: 'delete', status: 'passed' },
      {
        step: 'existing',
        status: 'failed',
        reason: 'EXISTING_FILE_UNREADABLE',
        errorName: 'NoSuchKey',
      },
    ]);
    second.objects.set('/files/kept/1', Buffer.from('kept'));
    const saved = await change('PATCH', 'disks/cloud', moved);
    expect(saved.status).toBe(200);
    expect(saved.body.data.check.steps.at(-1)).toMatchObject({
      step: 'existing',
      status: 'passed',
      detail: '1',
    });
    expect((await disk('cloud'))!.lastCheck!.steps).toHaveLength(4);
  });

  it('switches the visibility both ways, and keeps a public address only while public', async () => {
    const { change, disk, feature, drive, entries } = await fixture();
    await change('POST', 'disks', photos);
    await drive().use('photos').put('kept.txt', 'kept');
    await feature({ id: 'albums' }, [{ disk: 'photos', key: 'kept.txt' }]);
    const url = 'https://files.example.com';
    // An address means nothing on a private disk.
    expect(
      reasonOf(await change('PATCH', 'disks/photos', { values: { url } })),
    ).toBe('DISK_SETTING_INVALID');

    const opened = await change('PATCH', 'disks/photos', {
      values: { visibility: 'public', url },
    });
    expect(opened.status).toBe(200);
    expect(opened.body.data.check.steps.at(-1)).toMatchObject({
      step: 'existing',
      status: 'passed',
    });
    expect(await disk('photos')).toMatchObject({
      visibility: 'public',
      urls: 'public',
      management: { values: { url } },
    });
    expect(await drive().use('photos').getUrl('kept.txt')).toBe(
      `${url}/kept.txt`,
    );

    const closed = await change('PATCH', 'disks/photos', {
      values: { visibility: 'private' },
    });
    expect(closed.status).toBe(200);
    expect(await disk('photos')).toMatchObject({
      visibility: 'private',
      urls: 'application',
    });
    expect(entries()).not.toHaveProperty(['drive.disks.photos.url']);
    expect(await drive().use('photos').get('kept.txt')).toBe('kept');
  });

  it('keeps the visibility of an S3 disk that fails its check with the new one', async () => {
    const { change, disk } = await fixture();
    const s3 = await s3Server();
    await change('POST', 'disks', s3.added('cloud'));
    const open = { values: { visibility: 'public' } };
    s3.denied.add('PUT');
    expect(reasonOf(await change('PATCH', 'disks/cloud', open))).toBe(
      'DISK_CHECK_FAILED',
    );
    expect(await disk('cloud')).toMatchObject({ visibility: 'private' });
    s3.denied.clear();
    expect((await change('PATCH', 'disks/cloud', open)).status).toBe(200);
    expect(await disk('cloud')).toMatchObject({
      visibility: 'public',
      urls: 'public',
    });
  });

  it('ignores the public address of the deployment while the disk is private', async () => {
    const location = await temporaryFolder();
    const url = 'https://files.example.com';
    const { change, disk, drive } = await fixture({
      deployed: {
        drive: {
          disks: {
            site: {
              driver: 'fs',
              location,
              visibility: 'public',
              url,
            },
          },
        },
      },
    });
    const patch = async (values: object) =>
      (await change('PATCH', 'disks/site', { values })).status;
    const address = () => drive().use('site').getUrl('a.txt');
    await expect(address()).resolves.toBe(`${url}/a.txt`);
    expect(await patch({ visibility: 'private' })).toBe(200);
    expect(await patch({ maxFileSizeMb: 7 })).toBe(200);
    await expect(address()).rejects.toThrow();
    expect(await disk('site')).toMatchObject({
      visibility: 'private',
      urls: 'application',
      maxFileSizeMb: 7,
      management: { restorable: true, restoredVisibility: 'public' },
    });
  });

  it('never lets the default disk become public, not even by restoring it', async () => {
    const location = await temporaryFolder();
    const { change, disk, drive } = await fixture({
      deployed: {
        drive: {
          disks: {
            site: {
              driver: 'fs',
              location,
              visibility: 'public',
            },
          },
        },
      },
    });
    const open = { values: { visibility: 'public' } };
    await change('PATCH', 'disks/site', { values: { visibility: 'private' } });
    await change('PUT', 'storage/default', { disk: 'site' });
    for (const body of [open, { restore: true }]) {
      expect(reasonOf(await change('PATCH', 'disks/site', body))).toBe(
        'DISK_NOT_PRIVATE',
      );
      expect(await disk('site')).toMatchObject({ visibility: 'private' });
    }
    await drive().use().put('still.txt', 'private');

    await change('PUT', 'storage/default', { disk: 'local' });
    expect(
      (await change('PATCH', 'disks/site', { restore: true })).status,
    ).toBe(200);
    expect(await disk('site')).toMatchObject({
      visibility: 'public',
      management: { restorable: false, restoredVisibility: null },
    });
  });

  it('changes only the size limit of a built-in disk, at once', async () => {
    const { change, call, disk, drive, entries } = await fixture();
    expect((await disk('local'))!.management).toMatchObject({
      editable: true,
      readonlyReason: null,
      deletable: false,
      deleteRefusal: 'builtin',
      restorable: false,
    });
    for (const values of [
      { visibility: 'public' },
      { visibility: 'private' },
      { url: 'https://files.example.com' },
      { url: null },
      { location: 'storage/uploads' },
      { maxFileSizeMb: 5, visibility: 'public' },
    ]) {
      const refused = await change('PATCH', 'disks/local', { values });
      expect([values, reasonOf(refused)]).toEqual([
        values,
        'DISK_FIELD_READONLY',
      ]);
    }
    expect(
      reasonOf(
        await change('PATCH', 'disks/local', { values: { driver: 's3' } }),
      ),
    ).toBe('DISK_SETTING_INVALID');
    expect(entries()).toEqual({});

    const opened = drive().use('local');
    await opened.put('kept.txt', 'kept');
    const tested = await call('POST', 'disks/check', {
      disk: 'local',
      values: { maxFileSizeMb: 5 },
    });
    expect(tested.body.data).toMatchObject({ disk: 'local', ok: true });
    expect(
      (await change('PATCH', 'disks/local', { values: { maxFileSizeMb: 5 } }))
        .status,
    ).toBe(200);
    expect(entries()).toEqual({ 'drive.disks.local.maxFileSizeMb': 5 });
    expect(drive().getUploadLimit('local')).toEqual({ maxFileSizeMb: 5 });
    expect(await drive().use('local').get('kept.txt')).toBe('kept');
    expect(await disk('local')).toMatchObject({
      maxFileSizeMb: 5,
      management: { restorable: true, restoredVisibility: 'private' },
    });
    expect(reasonOf(await change('DELETE', 'disks/local'))).toBe(
      'DISK_NOT_DELETABLE',
    );

    await change('PATCH', 'disks/local', { restore: true });
    expect(entries()).toEqual({});
    expect(drive().getUploadLimit('local')).toEqual({ maxFileSizeMb: 20 });
  });

  it('refuses a disk of the application code, and says why', async () => {
    const { change, disk } = await fixture({
      code: { custom: (() => undefined) as never },
    });
    expect((await disk('custom'))!.management).toMatchObject({
      editable: false,
      readonlyReason: 'code',
      deletable: false,
      deleteRefusal: 'code',
      restorable: false,
    });
    const refused = await change('PATCH', 'disks/custom', {
      values: { maxFileSizeMb: 1 },
    });
    expect(refused.body.error).toMatchObject({
      reason: 'DISK_NOT_EDITABLE',
      metadata: { readonlyReason: 'code' },
    });
    expect(reasonOf(await change('PATCH', 'disks/none', {}))).toBe(
      'DISK_NOT_FOUND',
    );
  });
});

describe('restoring the settings of the deployment', () => {
  it('checks them first and keeps the runtime changes when they fail', async () => {
    const [deployed, runtime] = [await s3Server(), await s3Server()];
    const { change, call, disk, entries, config } = await fixture({
      deployed: { drive: { disks: { cloud: deployed.disk } } },
    });
    expect(await disk('cloud')).toMatchObject({
      source: 'config',
      management: {
        editable: true,
        restorable: false,
        deleteRefusal: 'deployment',
      },
    });
    expect(
      reasonOf(await change('PATCH', 'disks/cloud', { restore: true })),
    ).toBe('DISK_NOT_RESTORABLE');
    // A field the deployment sets cannot be cleared here: the deployment's value would come back.
    for (const values of [
      { endpoint: null },
      {
        'credentials.accessKeyId': null,
        'credentials.secretAccessKey': null,
      },
    ])
      expect(reasonOf(await change('PATCH', 'disks/cloud', { values }))).toBe(
        'DISK_FIELD_READONLY',
      );

    await change('PATCH', 'disks/cloud', {
      values: {
        endpoint: runtime.disk.endpoint,
        'credentials.accessKeyId': KEY_ID,
        'credentials.secretAccessKey': SECRET,
        maxFileSizeMb: 3,
      },
    });
    expect(await disk('cloud')).toMatchObject({
      source: 'config',
      sources: { location: 'store', maxFileSizeMb: 'store' },
      management: { restorable: true },
    });

    deployed.denied.add('PUT');
    const checked = await call('POST', 'disks/check', {
      disk: 'cloud',
      restore: true,
    });
    expect(checked.body.data.ok).toBe(false);
    expect(
      reasonOf(await change('PATCH', 'disks/cloud', { restore: true })),
    ).toBe('DISK_CHECK_FAILED');
    expect(config.get('drive.disks.cloud.endpoint')).toBe(
      runtime.disk.endpoint,
    );

    deployed.denied.clear();
    const restored = await change('PATCH', 'disks/cloud', { restore: true });
    expect(restored.status).toBe(200);
    expect(entries()).toEqual({});
    expect(await disk('cloud')).toMatchObject({
      maxFileSizeMb: 20,
      management: { restorable: false },
    });
  });
});

describe('choosing the default disk', () => {
  it('takes a private disk that passes its check now, never a public or failing one', async () => {
    const { change, view } = await fixture();
    const s3 = await s3Server();
    await change('POST', 'disks', {
      ...photos,
      name: 'open',
      values: { visibility: 'public' },
    });
    await change('POST', 'disks', s3.added('cloud'));
    expect(
      reasonOf(await change('PUT', 'storage/default', { disk: 'open' })),
    ).toBe('DISK_NOT_PRIVATE');
    s3.denied.add('GET');
    // The disk passed when it was added; what counts is that it works now.
    expect(
      reasonOf(await change('PUT', 'storage/default', { disk: 'cloud' })),
    ).toBe('DISK_CHECK_FAILED');
    expect((await view()).defaultDisk).toBe('local');
    s3.denied.clear();
    const chosen = await change('PUT', 'storage/default', { disk: 'cloud' });
    expect(chosen.status).toBe(200);
    expect((await view()).defaultDisk).toBe('cloud');
    expect(
      (await change('PUT', 'storage/default', { disk: 'local' })).status,
    ).toBe(200);
    expect((await view()).defaultDisk).toBe('local');
  });
});

describe('deleting a disk', () => {
  it('refuses a disk in use and deletes it once nothing uses it', async () => {
    const { change, feature, elsewhere, disk } = await fixture();
    const refusal = async () => {
      const listed = (await disk('photos'))!.management;
      const response = await change('DELETE', 'disks/photos');
      expect(response.status).toBe(400);
      expect(response.body.error).toMatchObject({
        reason: 'DISK_NOT_DELETABLE',
        metadata: { refusal: listed.deleteRefusal },
      });
      return [listed.deleteRefusal, ...listed.references];
    };
    await change('POST', 'disks', photos);
    await change('PUT', 'storage/default', { disk: 'photos' });
    expect(await refusal()).toEqual(['default']);

    await elsewhere([
      { op: 'unset', path: 'drive.default' },
      { op: 'set', path: 'knowledge.disk', value: 'photos' },
    ]);
    expect(await refusal()).toEqual(['referenced', 'knowledge.disk']);

    await elsewhere([{ op: 'unset', path: 'knowledge.disk' }]);
    await feature({ id: 'albums', disk: { name: 'photos' } });
    expect(await refusal()).toEqual(['written']);
  });

  it('refuses a disk that holds files or whose files cannot be counted', async () => {
    const { change, feature, app, disk, root } = await fixture();
    await change('POST', 'disks', photos);
    await change('POST', 'disks', { ...photos, name: 'empty' });
    await feature({ id: 'albums' }, [{ disk: 'photos', key: 'a' }]);
    const refused = await change('DELETE', 'disks/photos');
    expect(refused.body.error.metadata.refusal).toBe('hasFiles');

    const deleted = await change('DELETE', 'disks/empty');
    expect(deleted.status).toBe(204);
    expect(await disk('empty')).toBeUndefined();
    // Deleting the settings leaves the directory alone.
    expect(existsSync(path.join(root, 'storage/uploads/empty'))).toBe(true);

    await change('POST', 'disks', { ...photos, name: 'empty' });
    app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
      id: 'broken',
      title: 'Broken',
      collection: 'missing',
      disk: { default: true },
      download: 'authenticated',
    });
    expect(
      (await change('DELETE', 'disks/empty')).body.error.metadata.refusal,
    ).toBe('unknown');
  });

  it('decides from the latest configuration, not from what this instance last heard', async () => {
    const { change, call, unheard, view } = await fixture();
    await change('POST', 'disks', photos);
    const { revision } = (await view()).configuration;
    unheard([{ op: 'set', path: 'drive.default', value: 'photos' }]);
    const conflict = await call('DELETE', `disks/photos?revision=${revision}`);
    expect([conflict.status, reasonOf(conflict)]).toEqual([
      409,
      'CONFIG_REVISION_CONFLICT',
    ]);
    const refused = await change('DELETE', 'disks/photos');
    expect(refused.body.error.metadata.refusal).toBe('default');
  });
});

describe('every change', () => {
  it('needs the current revision', async () => {
    const { change, call, entries } = await fixture();
    await change('POST', 'disks', photos);
    const before = entries();
    for (const [method, url, body] of [
      ['POST', 'disks', { ...photos, name: 'other', revision: '1' }],
      [
        'PATCH',
        'disks/photos',
        { values: { maxFileSizeMb: 1 }, revision: '1' },
      ],
      ['PUT', 'storage/default', { disk: 'photos', revision: '1' }],
      ['DELETE', 'disks/photos?revision=1', undefined],
    ] as const) {
      const response = await call(method, url, body);
      expect([method, response.status, reasonOf(response)]).toEqual([
        method,
        409,
        'CONFIG_REVISION_CONFLICT',
      ]);
    }
    expect((await call('POST', 'disks', photos)).status).toBe(400);
    expect((await call('DELETE', 'disks/photos')).status).toBe(400);
    expect(entries()).toEqual(before);
  });

  it('needs the configure grant, which also guards the current values', async () => {
    const { change, view } = await fixture({ granted: ['read', 'check'] });
    for (const [method, url] of [
      ['POST', 'disks'],
      ['POST', 'disks/check'],
      ['PATCH', 'disks/local'],
      ['DELETE', 'disks/local'],
      ['PUT', 'storage/default'],
    ]) {
      const response = await change(method, url);
      expect([method, response.status, reasonOf(response)]).toEqual([
        method,
        403,
        'FILE_STORAGE_CONFIGURE_REQUIRED',
      ]);
    }
    const { configuration, disks } = await view();
    expect(configuration.canConfigure).toBe(false);
    expect(disks[0].management).toMatchObject({ values: null, secrets: null });
  });

  it('is refused without a configuration store or while disks are locked', async () => {
    for (const [options, readonlyReason] of [
      [{ store: false }, 'storeDisabled'],
      [{ locked: ['drive.disks.**'] }, 'locked'],
    ] as const) {
      const { change, view } = await fixture(options);
      expect((await view()).configuration).toMatchObject({
        writable: false,
        readonlyReason,
      });
      expect((await change('POST', 'disks', photos)).body.error).toMatchObject({
        reason: 'FILE_STORAGE_READ_ONLY',
        metadata: { readonlyReason },
      });
    }
  });
});

describe('the latest check', () => {
  it('is forgotten when the disk changes, is deleted, or is changed elsewhere', async () => {
    const { app, change, call, disk, elsewhere } = await fixture();
    const last = async () => (await disk('photos'))?.lastCheck ?? null;
    await change('POST', 'disks', photos);
    expect(await last()).toMatchObject({ ok: true });
    await elsewhere([
      { op: 'set', path: 'drive.disks.photos.maxFileSizeMb', value: 9 },
    ]);
    expect(await last()).toBeNull();

    await call('POST', 'disks/photos/check');
    expect(await last()).toMatchObject({ ok: true });
    const { checkedAt } = (await last())!;
    // A change of another disk leaves it alone.
    await change('POST', 'disks', { ...photos, name: 'other' });
    expect((await last())!.checkedAt).toBe(checkedAt);

    await change('DELETE', 'disks/photos');
    expect(storageRouteState(app).checks.has('photos')).toBe(false);
    await elsewhere([
      { op: 'set', path: 'drive.disks.photos.driver', value: 'fs' },
      { op: 'set', path: 'drive.disks.photos.visibility', value: 'private' },
      {
        op: 'set',
        path: 'drive.disks.photos.location',
        value: 'storage/uploads/photos',
      },
    ]);
    expect(await last()).toBeNull();
  });
});

describe('a driver a plugin adds', () => {
  /** Keeps files in a directory of its own, behind a PIN, as a plugin outside this package would declare it. */
  const shelf: DriveDriverDefinition = {
    driver: 'shelf',
    label: { ns: 'shelf', key: 'label', defaultValue: 'Shelf' },
    hint: 'Kept on the shelf {{name}}.',
    immutableFields: ['shelf'],
    signedUrlsForceDisposition: false,
    parse(entry) {
      if (String(entry.shelf).includes('/'))
        throw new DriveDiskConfigError('shelf', 'Name a shelf, not a path.');
      return entry as unknown as DriveDiskSettings;
    },
    validate(disk) {
      if (Reflect.get(disk, 'shelf') === 'attic')
        throw new DriveDiskConfigError('shelf', 'The attic is closed.');
    },
    createDriver(disk) {
      if (Reflect.get(Reflect.get(disk, 'access'), 'pin') === 'wrong')
        throw new Error(`refused ${SECRET}`);
      return createDriveDriverRegistry()
        .get('fs')!
        .createDriver({
          ...disk,
          driver: 'fs',
          location: path.join(shelves, Reflect.get(disk, 'shelf')),
        } as DriveDiskSettings);
    },
    describeLocation: (disk) => ({
      summary: JSON.stringify(disk),
    }),
    diagnose: (disk) =>
      Reflect.get(disk, 'shelf') === 'gone'
        ? [{ code: 'SHELF_GONE', field: 'shelf', message: 'No such shelf.' }]
        : [],
    fields: [
      { path: 'shelf', type: 'string', label: 'Shelf', required: true },
      {
        path: 'mode',
        type: 'string',
        label: 'Mode',
        options: [
          { value: '', label: 'Open' },
          { value: 'labelled', label: 'Labelled' },
        ],
      },
      {
        path: 'note',
        type: 'string',
        label: 'Note',
        required: true,
        when: { field: 'mode', equals: 'labelled' },
      },
      { path: 'access.pin', type: 'string', label: 'PIN', secret: true },
    ],
  };
  let shelves = '';
  const added = {
    name: 'books',
    driver: 'shelf',
    values: { visibility: 'private', shelf: 'top', 'access.pin': SECRET },
  };
  const installed = async (
    options: Parameters<typeof fixture>[0] = {},
  ): Promise<
    Awaited<ReturnType<typeof fixture>> & { readonly remove: () => void }
  > => {
    const baseDir = await mkdtemp(path.join(tmpdir(), 'plugin-shelf-'));
    cleanup.push(() => rm(baseDir, { recursive: true, force: true }));
    const packageName = '@example/plugin-shelf';
    await writeFile(
      path.join(baseDir, 'package.json'),
      JSON.stringify({ name: packageName, version: '1.0.0' }),
    );
    const plugin = defineServerPlugin({
      packageName,
      baseDir,
      requiredConfigSections: ['drive'],
      configVariants: [defineDriveDriverVariant(shelf)],
    });
    const context = await fixture({ ...options, plugins: [plugin] });
    shelves = path.join(context.root, 'shelves');
    const remove = context.app.container
      .resolve(driveDriversToken)
      .register(shelf);
    return { ...context, remove };
  };

  it('is listed with its form and goes through adding, changing, choosing and deleting a disk', async () => {
    const { change, call, view, disk, drive, elsewhere, config } =
      await installed();
    expect((await view()).configuration.drivers.at(-1)).toMatchObject({
      driver: 'shelf',
      label: 'Shelf',
      hint: 'Kept on the shelf {{name}}.',
      creatable: true,
      fields: [
        { path: 'visibility', immutable: false },
        { path: 'shelf', required: true, immutable: true },
        { path: 'mode', options: [{ value: '' }, { value: 'labelled' }] },
        { path: 'note', when: { field: 'mode', equals: 'labelled' } },
        { path: 'access.pin', secret: true },
        { path: 'maxFileSizeMb', advanced: true },
      ],
    });
    for (const [values, field] of [
      [{ shelf: '' }, 'shelf'],
      [{ shelf: 'a/b' }, 'shelf'],
      [{ shelf: 'attic' }, 'shelf'],
      [{ mode: 'labelled' }, 'note'],
      [{ mode: 'closed' }, 'mode'],
      [{ note: 'unused' }, 'note'],
    ] as const) {
      const refused = await change('POST', 'disks', {
        ...added,
        values: { ...added.values, ...values },
      });
      expect(refused.body.error.fieldViolations).toMatchObject([{ field }]);
    }
    const failed = await call('POST', 'disks/check', {
      ...added,
      values: { ...added.values, 'access.pin': 'wrong' },
    });
    expect(failed.body.data).toMatchObject({
      ok: false,
      steps: [{ reason: 'DISK_UNAVAILABLE' }, {}, {}, {}],
    });

    expect((await change('POST', 'disks', added)).status).toBe(201);
    await drive().use('books').put('a.txt', 'a');
    expect(existsSync(path.join(shelves, 'top/a.txt'))).toBe(true);
    const listed = await view();
    expect(JSON.stringify(listed)).not.toContain(SECRET);
    expect(listed.disks.at(-1)).toMatchObject({
      driver: 'shelf',
      complete: true,
      location: { summary: expect.stringContaining('"shelf":"top"') },
      management: {
        editable: true,
        values: { shelf: 'top' },
        secrets: { 'access.pin': true },
      },
    });

    expect(
      reasonOf(
        await change('PATCH', 'disks/books', { values: { shelf: 'other' } }),
      ),
    ).toBe('DISK_FIELD_IMMUTABLE');
    const labelled = { mode: 'labelled', note: 'Novels' };
    expect(
      (await change('PATCH', 'disks/books', { values: labelled })).status,
    ).toBe(200);
    expect(config.get('drive.disks.books')).toMatchObject({
      ...labelled,
      access: { pin: SECRET },
    });
    // A field whose condition no longer holds goes with it.
    await change('PATCH', 'disks/books', { values: { mode: '' } });
    expect(config.get('drive.disks.books')).not.toHaveProperty('note');

    await elsewhere([
      { op: 'set', path: 'drive.disks.books.maxFileSizeMb', value: 7 },
    ]);
    expect(await disk('books')).toMatchObject({
      maxFileSizeMb: 7,
      lastCheck: null,
    });
    expect(
      (await change('PUT', 'storage/default', { disk: 'books' })).status,
    ).toBe(200);
    // Its visibility may change, but not while it is the default disk.
    expect(
      reasonOf(
        await change('PATCH', 'disks/books', {
          values: { visibility: 'public' },
        }),
      ),
    ).toBe('DISK_NOT_PRIVATE');
    await change('PUT', 'storage/default', { disk: 'local' });
    expect((await change('DELETE', 'disks/books')).status).toBe(204);
  });

  it('reports what is wrong with a deployed disk, and that its plugin is missing', async () => {
    const { disk, remove, change } = await installed({
      deployed: {
        drive: {
          disks: {
            // The page's own rules do not hold for the deployment, nor for a change of something else.
            old: {
              driver: 'shelf',
              visibility: 'private',
              shelf: 'attic',
              access: { pin: '1' },
            },
            bare: { driver: 'shelf', visibility: 'private', shelf: 'gone' },
          },
        },
      },
    });
    expect(
      (await change('PATCH', 'disks/old', { values: { maxFileSizeMb: 3 } }))
        .status,
    ).toBe(200);
    expect(await disk('bare')).toMatchObject({
      problems: ['SHELF_GONE'],
      problemMessages: { SHELF_GONE: 'No such shelf.' },
      management: { editable: false, readonlyReason: 'incomplete' },
    });
    remove();
    expect(await disk('old')).toMatchObject({
      driver: 'shelf',
      problems: ['DRIVER_NOT_REGISTERED'],
      management: { editable: false, readonlyReason: 'driver' },
    });
    expect(
      reasonOf(await change('POST', 'disks', { ...added, name: 'late' })),
    ).toBe('DISK_DRIVER_UNKNOWN');
  });
});
