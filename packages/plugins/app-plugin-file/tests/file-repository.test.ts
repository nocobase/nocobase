// @vitest-environment node
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createServer, request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { mkdtemp, rm, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import {
  databaseManagerToken,
  type DatabaseManager,
  type RepositoryPolicy,
} from '@nocobase/db';
import { createTestDatabase } from '@nocobase/app-testing/server';
import { createDriveManager, type DriveDriverFactory } from '@nocobase/drive';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { createPublicBasePathAdapter } from '@nocobase/app-server/runtime';
import {
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer } from '@nocobase/service-provider';
import { createApiClient } from '@nocobase/api-client';
import {
  attachmentDisposition,
  sanitizeFilename,
  ServerFileRepositoryManager,
  uploadPolicy,
} from '../server/repository.js';
import {
  defineFileRepositoryApiRoutes,
  type FileRepositoryApiExposure,
} from '../server/routes.js';
import { serverFileRepositoryManagerToken } from '../server/token.js';
import { ClientFileRepositoryManager } from '../client/manager.js';
import { FileRepositoryServiceProvider } from '../server/providers/index.js';
import { ClientFileRepositoryServiceProvider } from '../client/providers/index.js';
import { clientFileRepositoryManagerToken } from '../client/token.js';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

/** Every action allowed; a test that restricts one declares its own Policy. */
const openPolicy: RepositoryPolicy = {
  read: true,
  create: true,
  update: true,
  delete: true,
};

/**
 * Stand in for the Repository an upload writes through.
 *
 * The manager binds a derived Policy for uploads, so a stub has to sit on the
 * instance `withPolicy` returns rather than on the one the manager was handed.
 */
function stubUploadRepository(db: DatabaseManager): {
  repository: ReturnType<DatabaseManager['repository']>;
  writable: ReturnType<ReturnType<DatabaseManager['repository']>['withPolicy']>;
} {
  const repository = db.repository('attachments');
  const writable = repository.withPolicy(uploadPolicy(openPolicy));
  vi.spyOn(repository, 'withPolicy').mockReturnValue(writable);
  vi.spyOn(db, 'repository').mockReturnValue(repository);
  return { repository, writable };
}

const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const fn of cleanup.splice(0).reverse()) await fn();
});
async function fixture(
  overrides: Partial<FileRepositoryApiExposure> = {},
  {
    publicBasePath = '/main',
    storageUrl = 'https://cdn.example.test/storage',
    databaseSize,
    databaseJsonField,
    createCustomDriver,
    diskLimits = {},
  }: {
    diskLimits?: Record<string, number>;
    publicBasePath?: string;
    storageUrl?: string;
    databaseSize?: (value: unknown) => unknown;
    databaseJsonField?: string;
    createCustomDriver?: (location: string) => ReturnType<DriveDriverFactory>;
  } = {},
) {
  const root = await mkdtemp(path.join(tmpdir(), 'file-repository-'));
  cleanup.push(() => rm(root, { recursive: true, force: true }));
  const testDatabase = await createTestDatabase();
  cleanup.push(() => testDatabase.destroy());
  const db = testDatabase.database;
  await db.builder().createCollection('attachments', (collection) => {
    collection.uuid('id').primary().notNull();
    collection.string('disk', { length: 255 }).notNull();
    collection.text('key').notNull();
    collection.text('filename').notNull();
    collection.string('ext', { length: 32 }).notNull();
    collection.string('mimeType', { length: 255 }).notNull();
    collection.bigInt('size').notNull();
    collection.datetime('createdAt').notNull();
    collection.datetime('updatedAt').notNull();
  });
  if (databaseSize) {
    // Exercise driver return types through real Repository queries and routes.
    const knex = await db.connection().client<{
      client: { config: { postProcessResponse?: (value: unknown) => unknown } };
    }>();
    const decode = (row: unknown): unknown => {
      if (!row || typeof row !== 'object') return row;
      const result =
        'size' in row ? { ...row, size: databaseSize(row.size) } : row;
      if (databaseJsonField && databaseJsonField in result) {
        const json: unknown = Reflect.get(result, databaseJsonField);
        if (typeof json === 'string')
          return {
            ...result,
            [databaseJsonField]: JSON.parse(json) as unknown,
          };
      }
      return result;
    };
    knex.client.config.postProcessResponse = (value) =>
      Array.isArray(value) ? value.map(decode) : decode(value);
  }
  const drive = createDriveManager({
    default: 'local',
    disks: {
      local: {
        driver: 'fs',
        location: root,
        visibility: 'private',
        maxFileSizeMb: diskLimits.local,
      },
      public: {
        driver: 'fs',
        location: path.join(root, 'public'),
        visibility: 'public',
        url: storageUrl,
        maxFileSizeMb: diskLimits.public,
      },
      // Object storage is never contacted: a test stubs the requests it needs, and signing is computed locally.
      s3: {
        driver: 's3',
        bucket: 'files',
        region: 'us-east-1',
        endpoint: 'http://127.0.0.1:9',
        forcePathStyle: true,
        credentials: { accessKeyId: 'test-id', secretAccessKey: 'test-secret' },
        visibility: 'private',
      },
      ...(createCustomDriver ? { custom: () => createCustomDriver(root) } : {}),
    },
  });
  const manager = new ServerFileRepositoryManager(db, drive);
  const files = manager.repository('attachments', {
    disk: overrides.disk ?? 'local',
    storagePrefix: overrides.storagePrefix,
    accessPath: overrides.accessPath ?? '/uploads/attachments',
    policy: overrides.policy ?? openPolicy,
  });
  const container = new ServiceContainer();
  container.instance(databaseManagerToken, db);
  container.instance(driveManagerToken, drive);
  container.instance(serverFileRepositoryManagerToken, manager);
  const appRouter = new Hono();
  appRouter.onError((error, c) =>
    c.json({ code: 'TEST_ERROR', message: error.message }, 500),
  );
  let apiRouter: Hono | undefined;
  for (const contribution of defineFileRepositoryApiRoutes({
    repositories: [
      {
        name: 'attachments',
        disk: 'local',
        policy: openPolicy,
        actions: {
          findMany: {},
          findOne: {},
          count: {},
          exists: {},
          createOne: {},
          updateOne: {},
          deleteOne: {},
          uploadOne: {},
          uploadMany: {},
        },
        ...overrides,
      },
    ],
  })) {
    const created = await contribution.createRouter({
      container,
      publicBasePath,
    });
    if (contribution.scope === 'api') apiRouter = created;
    appRouter.route(contribution.scope === 'api' ? '/api' : '/', created);
  }
  const mounted = createPublicBasePathAdapter(
    { fetch: (request) => Promise.resolve(appRouter.fetch(request)) },
    publicBasePath,
  );
  const router = new Hono();
  router.all('*', (c) => mounted.fetch(c.req.raw));
  const api = createApiClient({
    baseURL: `http://example.test${publicBasePath}/api`,
    fetch: (input, init) => router.fetch(new Request(input, init)),
  });
  const client = new ClientFileRepositoryManager(api).repository('attachments');
  return {
    root,
    db,
    drive,
    manager,
    files,
    router,
    api,
    client,
    apiRouter: apiRouter!,
    container,
  };
}
const file = (name = 'hello.txt', text = 'hello'): File =>
  new File([text], name, { type: 'text/plain' });

describe('storage directories', () => {
  it.each([
    [undefined, 'objects/'],
    ['contracts', 'contracts/'],
    ['expenses/receipts', 'expenses/receipts/'],
    ['', ''],
    ['  /expenses//receipts///  ', 'expenses/receipts/'],
    ['///', ''],
    ['  ', ''],
    ['contracts.v1/_archive-2026', 'contracts.v1/_archive-2026/'],
  ])(
    'uses prefix %j for server and HTTP uploads',
    async (storagePrefix, expected) => {
      const { files, client, drive, router } = await fixture({ storagePrefix });
      const records = [
        (await files.uploadOne({ file: file('Report.PDF') })).record,
        ...(await files.uploadMany({ files: [file('no-extension'), file()] }))
          .records,
        (await client.uploadOne({ file: file('Report.PDF') })).record,
        ...(await client.uploadMany({ files: [file('no-extension'), file()] }))
          .records,
      ];
      for (const record of records) {
        expect(record.key).toBe(
          `${expected}${record.id}${record.ext ? `.${record.ext}` : ''}`,
        );
        expect(await drive.use('local').get(record.key)).toBe('hello');
        const response = await router.request(
          `/main/uploads/attachments/${record.id}${record.ext ? `.${record.ext}` : ''}`,
        );
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('hello');
        expect(
          await files.findOne({ filter: { id: record.id } }),
        ).toMatchObject({ key: record.key });
      }
    },
  );

  it('rejects invalid prefixes at declaration and repository creation before storage', async () => {
    const { manager, drive } = await fixture();
    const put = vi.spyOn(drive.use('local'), 'putStream');
    const invalid: unknown[] = [
      '.',
      '..',
      '../contracts',
      'contracts/..',
      'contracts/./drafts',
      'contracts/../drafts',
      'contracts\\drafts',
      'contracts /drafts',
      'contracts/ drafts',
      'my contracts',
      ' / / ',
      'contracts\n',
      '\tcontracts',
      'contracts/\u0000drafts',
      'contracts/\u007fdrafts',
      'contracts/\u0085drafts',
      'C:/contracts',
      '%2e%2e/contracts',
      null,
      123,
      {},
      () => 'contracts',
    ];
    for (const storagePrefix of invalid) {
      const options = {
        disk: 'local',
        accessPath: '/uploads/attachments',
        storagePrefix: storagePrefix as string,
        policy: openPolicy,
      };
      expect(() => manager.repository('attachments', options)).toThrow(
        'storagePrefix',
      );
      expect(() =>
        defineFileRepositoryApiRoutes({
          repositories: [
            { ...options, name: 'attachments', actions: { uploadOne: {} } },
          ],
        }),
      ).toThrow('storagePrefix');
    }
    expect(put).not.toHaveBeenCalled();
  });

  it.each(['uploadOne', 'uploadMany'])(
    'ignores request storage paths in %s',
    async (action) => {
      const { router, files } = await fixture({ storagePrefix: 'contracts' });
      const body = new FormData();
      body.append('file', file());
      body.append('storagePrefix', '../../outside');
      body.append('key', 'outside/override.txt');
      const response = await router.request(
        `/main/api/attachments/${action}?storagePrefix=outside`,
        { method: 'POST', body },
      );
      expect(response.status).toBe(201);
      const [record] = await files.findMany();
      expect(record!.key).toBe(`contracts/${record!.id}.txt`);
    },
  );

  it.each(['stream', 'redirect'] as const)(
    'keeps old records on the server but serves only the current prefix in %s mode',
    async (accessMode) => {
      const { client, container, files, manager } = await fixture({
        disk: 'public',
        accessMode,
      });
      const old = (await client.uploadOne({ file: file() })).record;
      const router = new Hono();
      for (const contribution of defineFileRepositoryApiRoutes({
        repositories: [
          {
            name: 'attachments',
            disk: 'public',
            storagePrefix: 'contracts',
            accessMode,
            policy: openPolicy,
            actions: { uploadOne: {} },
          },
        ],
      })) {
        router.route(
          contribution.scope === 'api' ? '/main/api' : '/main',
          await contribution.createRouter({
            container,
            publicBasePath: '/main',
          }),
        );
      }
      const body = new FormData();
      body.append('file', file());
      const uploaded = await router.request('/main/api/attachments/uploadOne', {
        method: 'POST',
        body,
      });
      expect(uploaded.status).toBe(201);
      const current = manager.repository('attachments', {
        disk: 'public',
        storagePrefix: 'contracts',
        accessPath: '/uploads/attachments',
        policy: openPolicy,
      });
      const records = await current.findMany();
      expect(records).toHaveLength(2);
      expect(old.key).toBe(`objects/${old.id}.txt`);
      expect(records.find((record) => record.id !== old.id)!.key).toMatch(
        /^contracts\//,
      );
      for (const record of records) {
        expect(await current.getStorageUrl(record)).toBe(
          `https://cdn.example.test/storage/${record.key}`,
        );
        expect(current.getUrl(record)).toBe(files.getUrl(record));
        const response = await router.request(`/main${current.getUrl(record)}`);
        // The content route serves exactly the key the exposure's uploads compose, so an object written under an
        // earlier prefix is no longer reachable through it.
        if (record.id === old.id) {
          expect(response.status).toBe(404);
          continue;
        }
        // A local disk never hands a download to a storage URL, so both modes stream the file.
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('hello');
      }
    },
  );
});

describe('upload policy boundaries', () => {
  it("leaves direct repository uploads unrestricted and holds HTTP uploads to the disk's limit", async () => {
    const f = await fixture({}, { diskLimits: { local: 1 } });
    const mib = 1024 * 1024;
    const uploaded = new File([new Uint8Array(2 * mib)], 'limit.bin');
    const repository = f.manager.repository('attachments', {
      disk: 'local',
      accessPath: '/uploads/attachments',
      policy: openPolicy,
    });
    expect((await repository.uploadOne({ file: uploaded })).record.size).toBe(
      2 * mib,
    );
    expect(
      (await repository.uploadMany({ files: [uploaded] })).createdCount,
    ).toBe(1);
    // Without an explicit maxSize the disk's maxFileSizeMb applies to every file.
    expect(
      (
        await f.client.uploadOne({
          file: new File([new Uint8Array(mib)], 'exact.bin'),
        })
      ).record.size,
    ).toBe(mib);
    await expect(f.client.uploadOne({ file: uploaded })).rejects.toMatchObject({
      status: 413,
      reason: 'BODY_TOO_LARGE',
      domain: 'file',
    });
    const justOver = new File([new Uint8Array(mib + 1)], 'over.bin');
    await expect(f.client.uploadOne({ file: justOver })).rejects.toMatchObject({
      status: 413,
      reason: 'FILE_TOO_LARGE',
      domain: 'file',
    });
    await expect(
      f.client.uploadMany({
        files: [new File([new Uint8Array(10)], 'small.bin'), justOver],
      }),
    ).rejects.toMatchObject({ status: 413, reason: 'FILE_TOO_LARGE' });
    // The limit is read per request, so the files a batch may carry follow the disk too.
    expect(
      (
        await f.client.uploadMany({
          files: [
            new File([new Uint8Array(mib)], 'a.bin'),
            new File([new Uint8Array(mib)], 'b.bin'),
          ],
        })
      ).createdCount,
    ).toBe(2);
  });

  it('counts and measures file parts in every field while the body streams, refusing the whole batch', async () => {
    const f = await fixture({
      actions: { uploadMany: { maxSize: 700, maxFiles: 2 } },
    });
    const put = vi.spyOn(f.drive.use('local'), 'putStream');
    const send = async (parts: [string, File][]) => {
      const body = new FormData();
      for (const [name, value] of parts) body.append(name, value);
      return f.router.request('/main/api/attachments/uploadMany', {
        method: 'POST',
        body,
      });
    };
    // A third file under another field name is still a third file.
    const hidden = await send([
      ['file', file('a', 'x')],
      ['file', file('b', 'x')],
      ['other', file('c', 'x')],
    ]);
    expect(hidden.status).toBe(400);
    expect(await hidden.json()).toMatchObject({
      error: { reason: 'TOO_MANY_FILES' },
    });
    // Within the count, a file outside `file` is refused rather than silently dropped.
    const stray = await send([
      ['file', file('a', 'x')],
      ['other', file('b', 'x')],
    ]);
    expect(stray.status).toBe(400);
    expect(await stray.json()).toMatchObject({
      error: { reason: 'INVALID_FILES' },
    });
    const large = await send([
      ['file', file('a', 'x')],
      ['other', file('b', 'x'.repeat(701))],
    ]);
    expect(large.status).toBe(413);
    expect(await large.json()).toMatchObject({
      error: { reason: 'FILE_TOO_LARGE' },
    });
    expect(put).not.toHaveBeenCalled();
    expect(await f.files.count()).toBe(0);
  });
  describe('a body without a declared length', () => {
    const boundary = 'test-boundary';
    const filePart = (index: number, content = 'x') =>
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${index}.txt"\r\nContent-Type: text/plain\r\n\r\n${content}\r\n`;
    const textPart = (content: string) =>
      `--${boundary}\r\nContent-Disposition: form-data; name="note"\r\n\r\n${content}\r\n`;
    const end = `--${boundary}--\r\n`;
    /** The body in 256-byte chunks. */
    const chunks = (body: string): Buffer[] => {
      const bytes = Buffer.from(body);
      const result: Buffer[] = [];
      for (let offset = 0; offset < bytes.length; offset += 256)
        result.push(bytes.subarray(offset, offset + 256));
      return result;
    };
    const cases: [string, string, number, string][] = [
      [
        'more files than maxFiles',
        Array.from({ length: 40 }, (_item, index) => filePart(index)).join('') +
          end,
        400,
        'TOO_MANY_FILES',
      ],
      [
        'a file over maxSize',
        filePart(0, 'x'.repeat(8 * 1024)) + end,
        413,
        'FILE_TOO_LARGE',
      ],
      [
        'more bytes than the body may hold',
        textPart('x'.repeat(100 * 1024)) + end,
        413,
        'BODY_TOO_LARGE',
      ],
    ];
    const exposure = { actions: { uploadMany: { maxSize: 700, maxFiles: 2 } } };

    it.each(cases)(
      'stops reading a streamed body with %s',
      async (_name, body, status, reason) => {
        const f = await fixture(exposure);
        const put = vi.spyOn(f.drive.use('local'), 'putStream');
        const parts = chunks(body);
        let read = 0;
        let index = 0;
        const response = await f.router.request(
          '/main/api/attachments/uploadMany',
          {
            method: 'POST',
            headers: {
              'content-type': `multipart/form-data; boundary=${boundary}`,
            },
            body: new ReadableStream<Uint8Array>({
              pull(controller) {
                const next = parts[index++];
                if (!next) return controller.close();
                read += next.length;
                controller.enqueue(next);
              },
            }),
            duplex: 'half',
          } as RequestInit,
        );
        expect(response.status).toBe(status);
        expect(await response.json()).toMatchObject({ error: { reason } });
        // Refused at the part that broke the limit, long before the end of the body.
        expect(read).toBeLessThan(Buffer.byteLength(body) / 2);
        expect(put).not.toHaveBeenCalled();
        expect(await f.files.count()).toBe(0);
      },
    );

    it.each(cases)(
      'stops reading a chunked HTTP request with %s',
      async (_name, body, status, reason) => {
        const f = await fixture(exposure);
        const put = vi.spyOn(f.drive.use('local'), 'putStream');
        let read = 0;
        // A real HTTP server, so the request arrives with `Transfer-Encoding: chunked` and no length.
        const server = createServer((request, reply) => {
          let encoding = request.headers['transfer-encoding'];
          // Pulled one chunk at a time, so `read` is what the route actually consumed.
          const incoming = request[
            Symbol.asyncIterator
          ]() as AsyncIterator<Buffer>;
          const counted = new ReadableStream<Uint8Array>({
            async pull(controller) {
              const next = await incoming.next();
              if (next.done) return controller.close();
              read += next.value.byteLength;
              controller.enqueue(new Uint8Array(next.value));
            },
            async cancel() {
              await incoming.return?.();
            },
          });
          void f.router
            .fetch(
              new Request(`http://example.test${request.url}`, {
                method: request.method,
                headers: request.headers as Record<string, string>,
                body: counted,
                duplex: 'half',
              } as RequestInit),
            )
            .then(async (response) => {
              reply.writeHead(response.status, {
                'content-type': 'application/json',
                'x-request-encoding': String(encoding),
              });
              reply.end(Buffer.from(await response.arrayBuffer()));
              encoding = undefined;
            });
        });
        await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
        cleanup.push(
          () => new Promise<void>((done) => server.close(() => done())),
        );
        const { port } = server.address() as AddressInfo;
        const answer = await new Promise<{
          status: number;
          encoding: string;
          body: string;
        }>((resolve, reject) => {
          const request = httpRequest(
            {
              host: '127.0.0.1',
              port,
              method: 'POST',
              path: '/main/api/attachments/uploadMany',
              headers: {
                'content-type': `multipart/form-data; boundary=${boundary}`,
              },
            },
            (response) => {
              let text = '';
              response.on('data', (chunk: Buffer) => (text += chunk));
              response.on('end', () =>
                resolve({
                  status: response.statusCode!,
                  encoding: String(response.headers['x-request-encoding']),
                  body: text,
                }),
              );
            },
          );
          // The server answers early and stops reading, which may reset the upload mid-write.
          request.on('error', () => {});
          request.on('close', () => {});
          for (const part of chunks(body)) request.write(part);
          request.end();
          request.on('error', reject);
        });
        expect(answer.encoding).toBe('chunked');
        expect(answer.status).toBe(status);
        expect(JSON.parse(answer.body)).toMatchObject({ error: { reason } });
        expect(read).toBeLessThan(Buffer.byteLength(body) / 2);
        expect(put).not.toHaveBeenCalled();
        expect(await f.files.count()).toBe(0);
      },
    );

    it('accepts a streamed body within every limit', async () => {
      const f = await fixture(exposure);
      const body = filePart(0, 'x'.repeat(700)) + filePart(1, 'y') + end;
      const response = await f.router.request(
        '/main/api/attachments/uploadMany',
        {
          method: 'POST',
          headers: {
            'content-type': `multipart/form-data; boundary=${boundary}`,
          },
          body: Readable.toWeb(Readable.from(chunks(body))),
          duplex: 'half',
        } as RequestInit,
      );
      expect(response.status).toBe(201);
      expect(await f.files.count()).toBe(2);
    });
  });
  it('caps the files of one batch at 20 unless the exposure sets maxFiles', async () => {
    const small = (count: number) =>
      Array.from({ length: count }, (_item, index) => file(`${index}.txt`));
    const f = await fixture();
    expect((await f.client.uploadMany({ files: small(20) })).createdCount).toBe(
      20,
    );
    const put = vi.spyOn(f.drive.use('local'), 'putStream');
    await expect(
      f.client.uploadMany({ files: small(21) }),
    ).rejects.toMatchObject({
      status: 400,
      reason: 'TOO_MANY_FILES',
      domain: 'file',
    });
    expect(put).not.toHaveBeenCalled();
    const limited = await fixture({
      actions: { uploadMany: { maxFiles: 2 } },
    });
    expect(
      (await limited.client.uploadMany({ files: small(2) })).createdCount,
    ).toBe(2);
    await expect(
      limited.client.uploadMany({ files: small(3) }),
    ).rejects.toMatchObject({ status: 400, reason: 'TOO_MANY_FILES' });
  });
});

describe('server repository and Client API', () => {
  it('uploads, queries metadata, and downloads content through a custom disk factory', async () => {
    const createCustomDriver = vi.fn(
      (location: string) =>
        createDriveManager({
          default: 'local',
          disks: { local: { driver: 'fs', location, visibility: 'private' } },
        }).use().driver,
    );
    const { client, router, drive } = await fixture(
      { disk: 'custom' },
      { createCustomDriver },
    );
    expect(createCustomDriver).not.toHaveBeenCalled();
    const { record } = await client.uploadOne({ file: file() });
    expect(record).toMatchObject({
      disk: 'custom',
      filename: 'hello.txt',
      size: 5,
    });
    expect(await client.findOne({ filter: { id: record.id } })).toMatchObject({
      id: record.id,
      disk: 'custom',
    });
    const response = await router.request(record.contentUrl!);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('hello');
    expect(await drive.use('custom').get(record.key)).toBe('hello');
    expect(createCustomDriver).toHaveBeenCalledOnce();
  });

  it('encloses uploads in a caller transaction and removes objects on rollback', async () => {
    const { db, manager, drive } = await fixture();
    const rolledBackKeys: string[] = [];
    await expect(
      db.transaction(async (transaction) => {
        const files = manager.repository('attachments', {
          disk: 'local',
          accessPath: '/files',
          policy: openPolicy,
          storagePrefix: 'expenses/receipts',
          transaction,
        });
        const result = await files.uploadOne({ file: file() });
        const batch = await files.uploadMany({
          files: [file(), file('second.txt')],
        });
        for (const record of [result.record, ...batch.records]) {
          rolledBackKeys.push(record.key);
          expect(record.key).toBe(`expenses/receipts/${record.id}.txt`);
        }
        expect(await transaction.repository('attachments').count()).toBe(3);
        throw new Error('Rollback upload');
      }),
    ).rejects.toThrow('Rollback upload');
    expect(await db.repository('attachments').count()).toBe(0);
    for (const key of rolledBackKeys)
      expect(await drive.use('local').exists(key)).toBe(false);
    const result = await db.transaction(async (transaction) =>
      manager
        .repository('attachments', {
          disk: 'local',
          accessPath: '/files',
          policy: openPolicy,
          transaction,
        })
        .uploadMany({ files: [file(), file('second.txt')] }),
    );
    expect(result.records).toHaveLength(2);
    expect(await db.repository('attachments').count()).toBe(2);
    for (const record of result.records)
      expect(await drive.use('local').exists(record.key)).toBe(true);
  });
  it.each(['string', 'bigint'])(
    'normalizes %s sizes for Server uploads, queries and mutations',
    async (representation) => {
      const { files, db } = await fixture(
        {},
        {
          databaseSize: (value) =>
            representation === 'string' ? String(value) : BigInt(String(value)),
        },
      );
      const { record } = await files.uploadOne({ file: file() });
      expect(record.size).toBe(5);
      expect(
        typeof (
          await db
            .repository('attachments')
            .findOne({ filter: { id: record.id } })
        )?.size,
      ).toBe('string');
      expect(
        (await files.uploadMany({ files: [file()] })).records[0]?.size,
      ).toBe(5);
      expect((await files.findOne({ filter: { id: record.id } }))?.size).toBe(
        5,
      );
      expect((await files.findMany())[0]?.size).toBe(5);
      for await (const row of files.findMany({
        select: (s) => s.fields('size'),
      }))
        expect(row).toEqual({ size: 5 });
      const updated = await files.updateOne({
        filter: { id: record.id },
        values: { filename: 'renamed.txt' },
      });
      expect(updated.record.size).toBe(5);
      const deleted = await files.deleteOne({
        filter: { id: record.id },
        select: (s) => s.fields('size'),
      });
      expect(deleted.record?.size).toBe(5);
    },
  );
  it.each(['record', 'records'])(
    'preserves the custom %s field while normalizing file metadata',
    async (field) => {
      const { files, client, db } = await fixture(
        {
          policy: {
            read: true,
            create: true,
            update: { scope: true, fields: ['filename'] },
            delete: false,
          },
          actions: {
            findOne: {},
            findMany: {},
            updateOne: {},
          },
        },
        { databaseSize: String, databaseJsonField: field },
      );
      await db.builder().alterCollection('attachments', (collection) => {
        collection.json(field);
      });
      const { record } = await files.uploadOne({ file: file() });
      const businessValue = { size: 'business-size' };
      await db.repository('attachments').updateOne({
        filter: { id: record.id },
        values: { [field]: businessValue },
      });
      const stored = await db
        .repository('attachments')
        .findOne({ filter: { id: record.id } });
      expect(stored?.size).toBe('5');
      const storedBusinessValue = stored?.[field];
      expect(storedBusinessValue).toEqual(businessValue);
      expect(await files.findOne({ filter: { id: record.id } })).toMatchObject({
        size: 5,
        [field]: storedBusinessValue,
      });
      expect(
        await files.findOne({
          filter: { id: record.id },
          select: (s) => s.fields(field),
        }),
      ).toEqual({ [field]: storedBusinessValue });
      expect(
        await client.findOne({
          filter: { id: record.id },
          select: (s) => s.fields(field),
        }),
      ).toEqual({ [field]: storedBusinessValue });
      const streamed = [];
      for await (const row of client.findMany({
        select: (s) => s.fields('size', field),
      }))
        streamed.push(row);
      expect(streamed).toEqual([{ size: 5, [field]: storedBusinessValue }]);
      const clientUpdated = await client.updateOne({
        filter: { id: record.id },
        values: { filename: 'client-renamed.txt' },
        select: (s) => s.fields('size', field),
      });
      expect(clientUpdated.record).toEqual({
        size: 5,
        [field]: storedBusinessValue,
      });
      const updated = await files.updateOne({
        filter: { id: record.id },
        values: { filename: 'renamed.txt' },
      });
      expect(updated.record).toMatchObject({
        size: 5,
        [field]: storedBusinessValue,
      });
      const deleted = await files.deleteMany({
        filter: { id: record.id },
        select: (s) => s.fields('size', field),
      });
      expect(deleted.records).toEqual([
        { size: 5, [field]: storedBusinessValue },
      ]);
    },
  );
  it('normalizes PostgreSQL-style string sizes in HTTP queries and NDJSON projections', async () => {
    const { client } = await fixture({}, { databaseSize: String });
    const { record } = await client.uploadOne({ file: file() });
    expect(record.size).toBe(5);
    expect(
      (await client.uploadMany({ files: [file()] })).records[0]?.size,
    ).toBe(5);
    expect((await client.findOne({ filter: { id: record.id } }))?.size).toBe(5);
    expect((await client.findMany())[0]?.size).toBe(5);
    expect(await client.findMany({ select: (s) => s.fields('size') })).toEqual([
      { size: 5 },
      { size: 5 },
    ]);
    for await (const row of client.findMany({
      select: (s) => s.fields('size'),
    }))
      expect(row).toEqual({ size: 5 });
    const deleted = await client.deleteOne({
      filter: { id: record.id },
      select: (s) => s.fields('size'),
    });
    expect(deleted.record?.size).toBe(5);
  });
  it.each(['-1', '9007199254740992', 'not-a-size'])(
    'rejects invalid database file size %s',
    async (size) => {
      const { files, client, db } = await fixture(
        {},
        { databaseSize: () => size },
      );
      await expect(files.uploadOne({ file: file() })).rejects.toMatchObject({
        code:
          size === 'not-a-size'
            ? 'INVALID_STORED_VALUE'
            : 'INVALID_FILE_METADATA',
      });
      expect(await db.repository('attachments').count()).toBe(
        size === 'not-a-size' ? 0 : 1,
      );
      if (size === 'not-a-size') {
        await expect(client.findMany()).resolves.toEqual([]);
      } else {
        await expect(client.findMany()).rejects.toMatchObject({
          reason: 'INVALID_FILE_METADATA',
        });
      }
    },
  );
  it('uploads through the client, lists, streams, and deletes metadata only', async () => {
    const { client, files, router, drive } = await fixture();
    const { record } = await client.uploadOne({ file: file('../你好.TXT') });
    expect(record).toMatchObject({
      filename: '你好.TXT',
      ext: 'txt',
      size: 5,
      disk: 'local',
      mimeType: 'text/plain',
    });
    expect(record.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(record.key).toBe(`objects/${record.id}.txt`);
    expect(record.contentUrl).toBe(
      `/main/uploads/attachments/${record.id}.txt`,
    );
    expect(files.getUrl(record)).toBe(`/uploads/attachments/${record.id}.txt`);
    const response = await router.request(record.contentUrl!);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/plain');
    expect(response.headers.get('content-length')).toBe('5');
    expect(response.headers.get('content-disposition')).toContain(
      "filename*=UTF-8''",
    );
    expect(await response.text()).toBe('hello');
    expect(
      (await router.request(`/main/api/uploads/attachments/${record.id}.txt`))
        .status,
    ).toBe(404);
    expect(
      (await router.request(`/main/uploads/attachments/${record.id}.jpg`))
        .status,
    ).toBe(404);
    expect(await client.count()).toBe(1);
    expect(await client.exists({ filter: { id: record.id } })).toBe(true);
    expect((await client.findMany())[0]?.contentUrl).toBe(record.contentUrl);
    const streamed = [];
    for await (const row of client.findMany()) streamed.push(row);
    expect(streamed[0]?.contentUrl).toBe(record.contentUrl);
    const selected = await client.findMany({
      select: (s) => s.fields('filename'),
    });
    expect(selected).toEqual([{ filename: '你好.TXT' }]);
    await client.deleteOne({ filter: { id: record.id } });
    expect(await drive.use('local').exists(record.key)).toBe(true);
    expect((await router.request(record.contentUrl!)).status).toBe(404);
  });
  it.each([
    ['evil\u202Efdp.exe', 'evilfdp.exe'],
    ['a\u2066b\u2069\u200Fc.txt', 'abc.txt'],
    ['c1\u0085\u009Bname.txt', 'c1name.txt'],
    ['dir\\nested/  tab\tname.txt ', 'tabname.txt'],
    ['\u202E', 'file'],
    [`${'长'.repeat(300)}.pdf`, `${'长'.repeat(251)}.pdf`],
    ['x'.repeat(300), 'x'.repeat(255)],
  ])('stores the client filename %j as %j', (name, expected) => {
    expect(sanitizeFilename(name)).toBe(expected);
    expect(attachmentDisposition(name)).toBe(
      `attachment; filename*=UTF-8''${encodeURIComponent(expected)}`,
    );
  });
  it('uploads many in one createMany and supports extensionless files', async () => {
    const { client, router } = await fixture();
    const result = await client.uploadMany({
      files: [file('README'), file('second.txt')],
    });
    expect(result.createdCount).toBe(2);
    expect(result.records).toHaveLength(2);
    const record = result.records.find((row) => row.filename === 'README')!;
    expect(record.ext).toBe('');
    expect(record.contentUrl).toBe(`/main/uploads/attachments/${record.id}`);
    expect((await router.request(record.contentUrl!)).status).toBe(200);
  });
  it('answers an upload with 201 and the created record', async () => {
    const { router } = await fixture();
    for (const action of ['uploadOne', 'uploadMany']) {
      const body = new FormData();
      body.append('file', file());
      const response = await router.request(`/main/api/attachments/${action}`, {
        method: 'POST',
        body,
      });
      expect(response.status).toBe(201);
      const { data } = (await response.json()) as {
        data: { record?: { contentUrl?: string }; records?: unknown[] };
      };
      expect(data.record?.contentUrl ?? data.records).toBeDefined();
    }
  });
  it('keeps server findMany lazy and async iterable', async () => {
    const { files } = await fixture();
    const query = files.findMany();
    await files.uploadOne({ file: file() });
    const rows = [];
    for await (const row of query) rows.push(row);
    expect(rows).toHaveLength(1);
  });
  it('refuses a create the Policy does not grant and does not expose unconfigured actions', async () => {
    const { client, router, drive, root } = await fixture({
      policy: {
        read: true,
        create: false,
        update: true,
        delete: true,
      },
      actions: { createOne: {}, uploadOne: { maxSize: 512 }, uploadMany: {} },
    });
    await expect(client.createOne({ values: {} })).rejects.toMatchObject({
      reason: 'WRITE_FORBIDDEN',
    });
    const put = vi.spyOn(drive.use('local'), 'putStream');
    // An upload creates a record too, so the same refusal answers 403 rather than an opaque 500, and it is decided
    // before the body is read: nothing reaches storage, not even an object that would be removed again.
    for (const action of ['uploadOne', 'uploadMany']) {
      const body = new FormData();
      body.append('file', file());
      const upload = await router.request(`/main/api/attachments/${action}`, {
        method: 'POST',
        body,
      });
      expect(upload.status).toBe(403);
      expect(await upload.json()).toMatchObject({
        error: {
          status: 'PERMISSION_DENIED',
          reason: 'WRITE_FORBIDDEN',
          domain: 'app',
        },
      });
    }
    // Permission precedes validation: an oversized body or a wrong content type is still refused as 403.
    const oversized = new FormData();
    oversized.append('file', file('large.txt', 'x'.repeat(1024)));
    const tooLarge = await router.request('/main/api/attachments/uploadOne', {
      method: 'POST',
      body: oversized,
    });
    expect(tooLarge.status).toBe(403);
    const notMultipart = await router.request(
      '/main/api/attachments/uploadOne',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      },
    );
    expect(notMultipart.status).toBe(403);
    expect(put).not.toHaveBeenCalled();
    await expect(readdir(root)).resolves.not.toContain('objects');
    expect(
      (
        await router.request('/main/api/attachments/createMany', {
          method: 'POST',
        })
      ).status,
    ).toBe(404);
  });
  it('validates schema before storage and guards CRUD/content access', async () => {
    const { db, files, drive, client, router } = await fixture();
    await db.builder().dropCollection('attachments');
    await db.builder().createCollection('attachments', (c) => {
      c.uuid('id').primary();
    });
    const put = vi.spyOn(drive.use('local'), 'putStream');
    await expect(files.uploadOne({ file: file() })).rejects.toMatchObject({
      code: 'INVALID_FILE_COLLECTION',
    });
    expect(put).not.toHaveBeenCalled();
    await expect(client.findMany()).rejects.toMatchObject({
      status: 500,
      reason: 'INVALID_FILE_COLLECTION',
      domain: 'file',
    });
    expect(
      (
        await router.request(
          '/main/uploads/attachments/00000000-0000-0000-0000-000000000000.txt',
        )
      ).status,
    ).toBe(500);
  });
  it('cleans every object when batch metadata or DB insertion fails', async () => {
    const { files, drive, root, db } = await fixture({
      storagePrefix: 'expenses/receipts',
    });
    const disk = drive.use('local');
    vi.spyOn(disk, 'getMetaData').mockRejectedValueOnce(
      new Error('metadata unavailable'),
    );
    await expect(files.uploadMany({ files: [file(), file()] })).rejects.toThrow(
      'metadata unavailable',
    );
    expect(await readdir(path.join(root, 'expenses/receipts'))).toEqual([]);
    vi.restoreAllMocks();
    await db.builder().alterCollection('attachments', {
      addFields: [
        { name: 'requiredBusinessField', type: 'string', nullable: false },
      ],
    });
    await expect(
      files.uploadMany({ files: [file(), file()] }),
    ).rejects.toThrow();
    expect(await readdir(path.join(root, 'expenses/receipts'))).toEqual([]);
    expect(await files.count()).toBe(0);
  });
  it.each(['', 'expenses/receipts'])(
    'cleans a partially written object under prefix %j',
    async (storagePrefix) => {
      const { files, drive, root } = await fixture({ storagePrefix });
      const disk = drive.use('local');
      const original = disk.putStream.bind(disk);
      const put = vi
        .spyOn(disk, 'putStream')
        .mockImplementationOnce(async (...args) => {
          await original(...args);
          throw new Error('write acknowledgement lost');
        });
      const remove = vi.spyOn(disk, 'delete');
      await expect(files.uploadOne({ file: file() })).rejects.toThrow(
        'write acknowledgement lost',
      );
      const key = put.mock.calls[0]![0];
      expect(remove).toHaveBeenCalledWith(key);
      expect(await disk.exists(key)).toBe(false);
      const directory = path.join(root, storagePrefix);
      const entries = await readdir(directory, { withFileTypes: true });
      expect(entries.map((entry) => entry.name)).toEqual(
        storagePrefix ? [] : ['.nocobase-backup'],
      );
      if (!storagePrefix) expect(entries[0]?.isDirectory()).toBe(true);
      expect(await files.count()).toBe(0);
    },
  );
  it('reports failed compensation without hiding the upload failure', async () => {
    const { files, drive } = await fixture();
    vi.spyOn(drive.use('local'), 'getMetaData').mockRejectedValueOnce(
      new Error('metadata unavailable'),
    );
    vi.spyOn(drive.use('local'), 'delete').mockRejectedValueOnce(
      new Error('delete unavailable'),
    );
    await expect(files.uploadOne({ file: file() })).rejects.toMatchObject({
      code: 'FILE_CLEANUP_FAILED',
      cause: expect.any(AggregateError),
    });
  });
});

describe('upload boundary and access modes', () => {
  it('holds every file to an explicit maxSize and the body to maxFiles such files, before storage', async () => {
    const { client, router, drive } = await fixture({
      actions: {
        uploadOne: { maxSize: 512 },
        uploadMany: { maxSize: 700, maxFiles: 2 },
      },
    });
    const put = vi.spyOn(drive.use('local'), 'putStream');
    // maxSize replaces the disk's limit for each file.
    await expect(
      client.uploadOne({ file: file('large.txt', 'x'.repeat(1024)) }),
    ).rejects.toMatchObject({
      status: 413,
      reason: 'FILE_TOO_LARGE',
      domain: 'file',
      payload: { error: { metadata: { maxSize: 512 } } },
    });
    await expect(
      client.uploadMany({
        files: [file('a', 'x'.repeat(400)), file('b', 'x'.repeat(701))],
      }),
    ).rejects.toMatchObject({ status: 413, reason: 'FILE_TOO_LARGE' });
    // The body may carry maxFiles files of that size plus their multipart envelope (16 KiB per file) and no more,
    // refused before it is parsed.
    await expect(
      client.uploadOne({ file: file('huge.txt', 'x'.repeat(20 * 1024)) }),
    ).rejects.toMatchObject({ status: 413, reason: 'BODY_TOO_LARGE' });
    await expect(
      client.uploadMany({
        files: [file('huge.txt', 'x'.repeat(40 * 1024))],
      }),
    ).rejects.toMatchObject({ status: 413, reason: 'BODY_TOO_LARGE' });
    await expect(
      client.uploadMany({
        files: [file('a', 'x'), file('b', 'x'), file('c', 'x')],
      }),
    ).rejects.toMatchObject({ status: 400, reason: 'TOO_MANY_FILES' });
    expect(put).not.toHaveBeenCalled();
    // Two files of 400 bytes together exceed maxSize, but neither alone does.
    expect(
      (
        await client.uploadMany({
          files: [file('a', 'x'.repeat(400)), file('b', 'x'.repeat(400))],
        })
      ).createdCount,
    ).toBe(2);
    expect(
      (await client.uploadOne({ file: file('ok.txt', 'x'.repeat(512)) })).record
        .size,
    ).toBe(512);
    put.mockClear();
    const body = new FormData();
    body.append('file', file());
    body.append('file', file());
    const twoFiles = await router.request('/main/api/attachments/uploadOne', {
      method: 'POST',
      body,
    });
    expect(twoFiles.status).toBe(400);
    expect(await twoFiles.json()).toMatchObject({
      error: {
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_FILE',
        domain: 'file',
      },
    });
    await expect(client.uploadMany({ files: [] })).rejects.toMatchObject({
      status: 400,
      reason: 'INVALID_FILES',
    });
    const textBody = new FormData();
    textBody.append('file', 'text');
    const text = await router.request('/main/api/attachments/uploadMany', {
      method: 'POST',
      body: textBody,
    });
    expect(text.status).toBe(400);
    expect(await text.json()).toMatchObject({
      error: { reason: 'INVALID_FILES' },
    });
    const notMultipart = await router.request(
      '/main/api/attachments/uploadOne',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      },
    );
    expect(notMultipart.status).toBe(415);
    expect(await notMultipart.json()).toMatchObject({
      error: {
        code: 415,
        status: 'INVALID_ARGUMENT',
        reason: 'UNSUPPORTED_MEDIA_TYPE',
        domain: 'file',
      },
    });
  });
  it.each(['public', 'local'])(
    'streams a file on the %s fs disk as an attachment in redirect mode, since no storage URL forces a download',
    async (disk) => {
      const { client, router, drive } = await fixture({
        accessMode: 'redirect',
        disk,
      });
      const { record } = await client.uploadOne({
        file: new File(['<script>alert(1)</script>'], 'page.html', {
          type: 'text/html',
        }),
      });
      const signed = vi.spyOn(drive.use(disk), 'getSignedUrl');
      const publicUrl = vi.spyOn(drive.use(disk), 'getUrl');
      const response = await router.request(record.contentUrl!);
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('content-disposition')).toBe(
        "attachment; filename*=UTF-8''page.html",
      );
      expect(response.headers.get('content-security-policy')).toBe(
        "sandbox; default-src 'none'",
      );
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(await response.text()).toBe('<script>alert(1)</script>');
      expect(signed).not.toHaveBeenCalled();
      expect(publicUrl).not.toHaveBeenCalled();
      await drive.use(disk).delete(record.key);
      expect((await router.request(record.contentUrl!)).status).toBe(404);
    },
  );
  it('stores every upload as an attachment so a direct storage URL never renders it', async () => {
    const { client, drive } = await fixture({ accessMode: 'redirect' });
    const put = vi.spyOn(drive.use('local'), 'putStream');
    await client.uploadOne({
      file: new File(['<script>alert(1)</script>'], 'page.html', {
        type: 'text/html',
      }),
    });
    expect(put).toHaveBeenCalledWith(expect.any(String), expect.anything(), {
      contentType: 'text/html',
      contentLength: 25,
      contentDisposition: "attachment; filename*=UTF-8''page.html",
    });
  });
  it.each<[string, string | undefined]>([
    ['the objects directory', undefined],
    ['the disk root', ''],
  ])(
    'serves only records whose disk and key an upload to %s composes',
    async (_name, storagePrefix) => {
      const { client, files, router, root, drive } = await fixture({
        storagePrefix,
      });
      const { record } = await client.uploadOne({ file: file() });
      expect((await router.request(record.contentUrl!)).status).toBe(200);
      await writeFile(path.join(root, 'config-store.yml'), 'secret: value');
      // The other disk holds an object under the very same key, so only the disk check can refuse it.
      await drive.use('public').put(record.key, 'other disk');
      const prefix = storagePrefix === '' ? '' : 'objects/';
      const original = { disk: 'local', key: record.key };
      // Each forged record differs from the real one in exactly one column.
      for (const forged of [
        { key: 'config-store.yml' },
        { key: `../${record.key}` },
        { key: `other/${record.id}.txt` },
        { key: `${prefix}${randomUUID()}.txt` },
        { disk: 'public' },
      ]) {
        await files.updateOne({
          filter: { id: record.id },
          values: { ...original, ...forged },
        });
        const response = await router.request(record.contentUrl!);
        expect(response.status).toBe(404);
        expect(await response.text()).not.toMatch(/secret|other disk/);
      }
      await files.updateOne({ filter: { id: record.id }, values: original });
      expect(await (await router.request(record.contentUrl!)).text()).toBe(
        'hello',
      );
    },
  );
  /** A record on the S3 disk, written as an upload would; the bucket is never contacted. */
  async function s3Record(
    files: Awaited<ReturnType<typeof fixture>>['files'],
    filename = 'page.html',
  ) {
    const id = randomUUID();
    const now = new Date().toISOString().slice(0, -1);
    await files.createOne({
      values: {
        id,
        disk: 's3',
        key: `objects/${id}.html`,
        filename,
        ext: 'html',
        mimeType: 'text/html',
        size: 5,
        createdAt: now,
        updatedAt: now,
      },
    });
    return {
      id,
      key: `objects/${id}.html`,
      contentUrl: `/main/uploads/attachments/${id}.html`,
    };
  }
  it('redirects to a signed S3 URL that forces a download, and answers 404 for a missing object', async () => {
    const { files, router, drive } = await fixture({
      accessMode: 'redirect',
      disk: 's3',
    });
    const record = await s3Record(files, 'report <1>.html');
    const driver = drive.use('s3').driver;
    const exists = vi.spyOn(driver, 'exists').mockResolvedValue(true);
    const response = await router.request(record.contentUrl);
    expect(response.status).toBe(302);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    const location = new URL(response.headers.get('location')!);
    expect(location.origin).toBe('http://127.0.0.1:9');
    expect(location.pathname).toBe(`/files/${record.key}`);
    // The storage itself answers with the attachment header, whatever was stored with the object.
    expect(location.searchParams.get('response-content-disposition')).toBe(
      "attachment; filename*=UTF-8''report%20%3C1%3E.html",
    );
    expect(location.searchParams.get('X-Amz-Expires')).toBe('300');
    exists.mockResolvedValue(false);
    const missing = await router.request(record.contentUrl);
    expect(missing.status).toBe(404);
    expect(missing.headers.get('location')).toBeNull();
  });
  it('signs a storage URL for a bare disk and key as an attachment named after the key', async () => {
    const { files, drive } = await fixture();
    const signed = vi
      .spyOn(drive.use('local'), 'getSignedUrl')
      .mockResolvedValue('https://storage.example.test/private?signature=test');
    vi.spyOn(drive.use('local'), 'getVisibility').mockResolvedValue('private');
    expect(
      await files.getStorageUrl({ disk: 'local', key: 'objects/a b.pdf' }),
    ).toBe('https://storage.example.test/private?signature=test');
    expect(signed).toHaveBeenCalledWith('objects/a b.pdf', {
      expiresIn: '5 mins',
      contentDisposition: "attachment; filename*=UTF-8''a%20b.pdf",
    });
  });
  it('streams an S3 object by opening it once, and answers 404 when the bucket has no such object', async () => {
    const { files, router, drive } = await fixture({ disk: 's3' });
    const record = await s3Record(files);
    const driver = drive.use('s3').driver;
    const exists = vi.spyOn(driver, 'exists');
    const stream = vi
      .spyOn(driver, 'getStream')
      .mockResolvedValue(Readable.from([Buffer.from('hello')]));
    const response = await router.request(record.contentUrl);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toBe(
      "attachment; filename*=UTF-8''page.html",
    );
    expect(await response.text()).toBe('hello');
    stream.mockRejectedValue(
      Object.assign(new Error('The specified key does not exist.'), {
        name: 'NoSuchKey',
        $metadata: { httpStatusCode: 404 },
      }),
    );
    expect((await router.request(record.contentUrl)).status).toBe(404);
    expect(stream).toHaveBeenCalledTimes(2);
    expect(exists).not.toHaveBeenCalled();
  });
  it.each(['', '/review-files'])(
    'rejects a storage URL that redirects into the file route with base path "%s"',
    async (publicBasePath) => {
      const { files, router, drive } = await fixture(
        {
          accessMode: 'redirect',
          accessPath: '/uploads/attachments',
          disk: 's3',
        },
        { publicBasePath },
      );
      const record = await s3Record(files);
      vi.spyOn(drive.use('s3').driver, 'exists').mockResolvedValue(true);
      vi.spyOn(drive.use('s3').driver, 'getSignedUrl').mockResolvedValue(
        '/uploads/attachments/other.txt',
      );
      const response = await router.request(
        `${publicBasePath}/uploads/attachments/${record.id}.html`,
      );
      expect(response.status).toBe(503);
      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(await response.json()).toMatchObject({
        error: { reason: 'STORAGE_URL_UNAVAILABLE' },
      });
    },
  );
  it.each<[string, string | null]>([
    ['/review-files/uploads', null],
    ['http://localhost/review-files/uploads', null],
    ['/storage', '/review-files/storage'],
    ['/review-files/storage', '/review-files/storage'],
    ['http://localhost/storage', 'http://localhost/storage'],
    ['http://localhost/uploads', 'http://localhost/uploads'],
    [
      'https://cdn.example.test/review-files/uploads',
      'https://cdn.example.test/review-files/uploads',
    ],
  ])(
    'checks the final hosted redirect target for storage URL %s',
    async (storageUrl, expectedBase) => {
      const { files, router, drive } = await fixture(
        {
          accessMode: 'redirect',
          accessPath: '/uploads/objects',
          disk: 's3',
        },
        { publicBasePath: '/review-files' },
      );
      const record = await s3Record(files);
      vi.spyOn(drive.use('s3').driver, 'exists').mockResolvedValue(true);
      vi.spyOn(drive.use('s3').driver, 'getSignedUrl').mockImplementation(
        async (key) => `${storageUrl}/${key}`,
      );
      const response = await router.request(
        `/review-files/uploads/objects/${record.id}.html`,
      );
      if (expectedBase === null) {
        expect(response.status).toBe(503);
        expect(response.headers.get('location')).toBeNull();
        expect(await response.json()).toMatchObject({
          error: { reason: 'STORAGE_URL_UNAVAILABLE' },
        });
      } else {
        expect(response.status).toBe(302);
        expect(response.headers.get('location')).toBe(
          `${expectedBase}/${record.key}`,
        );
      }
    },
  );
  it('validates access paths and upload configuration', () => {
    const entry = {
      name: 'attachments',
      disk: 'local',
      policy: openPolicy,
      actions: {},
    };
    expect(() =>
      defineFileRepositoryApiRoutes({
        repositories: [
          entry,
          { ...entry, name: 'second', accessPath: '/uploads/attachments' },
        ],
      }),
    ).toThrow('Conflicting');
    expect(() =>
      defineFileRepositoryApiRoutes({
        repositories: [{ ...entry, accessPath: '/uploads/:name' }],
      }),
    ).toThrow('accessPath');
    expect(() =>
      defineFileRepositoryApiRoutes({
        repositories: [{ ...entry, actions: { uploadOne: { maxSize: 0 } } }],
      }),
    ).toThrow('maxSize');
    expect(() =>
      defineFileRepositoryApiRoutes({
        repositories: [{ ...entry, actions: { uploadMany: { maxFiles: 0 } } }],
      }),
    ).toThrow('maxFiles');
    expect(() =>
      defineFileRepositoryApiRoutes({
        repositories: [
          {
            ...entry,
            actions: { uploadOne: { maxFiles: 2 } as { maxSize?: number } },
          },
        ],
      }),
    ).toThrow('Invalid upload action configuration.');
  });
});

describe('API document', () => {
  it("declares the upload endpoints beside the exposure's data endpoints", async () => {
    const { apiRouter } = await fixture({
      actions: { findMany: {}, uploadOne: {}, uploadMany: { maxSize: 1024 } },
    });

    expect(findUndeclaredApiRoutes(apiRouter)).toEqual([]);
    const document = await generateApiDocument(apiRouter, {
      info: { title: 'test', version: '0.0.0' },
    });
    const operations = Object.entries(document.paths ?? {}).flatMap(
      ([path, item]) =>
        Object.entries(item ?? {}).map(([method, operation]) => [
          `${method.toUpperCase()} ${path}`,
          (operation as { operationId?: string }).operationId,
          (operation as { tags?: string[] }).tags,
        ]),
    );
    expect(operations).toEqual(
      expect.arrayContaining([
        [
          'POST /api/attachments/uploadOne',
          'attachmentsUploadOne',
          ['Attachments'],
        ],
        [
          'POST /api/attachments/uploadMany',
          'attachmentsUploadMany',
          ['Attachments'],
        ],
        [
          'POST /api/attachments/findMany',
          'attachmentsFindMany',
          ['Attachments'],
        ],
      ]),
    );
    expect(operations).toHaveLength(3);
    const upload = document.paths?.['/api/attachments/uploadMany']?.post;
    expect(upload?.requestBody).toMatchObject({
      content: {
        'multipart/form-data': {
          schema: {
            properties: {
              file: { type: 'array', items: { format: 'binary' } },
            },
          },
        },
      },
    });
    expect(Object.keys(upload?.responses ?? {}).sort()).toEqual([
      '201',
      '400',
      '401',
      '403',
      '413',
      '415',
      '500',
    ]);
    expect(upload?.description).toContain('1024 bytes');
  });

  it('documents every computed field the responses carry, read-only in the record schema', async () => {
    const { apiRouter, router, db } = await fixture();
    const document = await generateApiDocument(apiRouter, {
      info: { title: 'test', version: '0.0.0' },
    });
    const record = document.components?.schemas?.AttachmentsRecord as {
      properties: Record<string, { readOnly?: boolean; type?: string }>;
    };
    expect(record.properties.contentUrl).toMatchObject({
      type: 'string',
      readOnly: true,
    });
    expect(
      (
        document.components!.schemas!.AttachmentsCreateValues as {
          properties: Record<string, unknown>;
        }
      ).properties,
    ).not.toHaveProperty('contentUrl');
    // The computed fields are the record properties the Collection does not have.
    const collection = await db.collections().get('attachments');
    const stored = new Set((collection?.fields ?? []).map(({ name }) => name));
    const computed = Object.keys(record.properties).filter(
      (name) => !stored.has(name),
    );
    expect(computed).toEqual(['contentUrl']);

    const post = async (action: string, body: unknown) => {
      const response = await router.request(`/main/api/attachments/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      expect(response.status).toBe(200);
      return ((await response.json()) as { data: Record<string, unknown> })
        .data;
    };
    const now = new Date().toISOString().slice(0, 23);
    const created = (await post('createOne', {
      values: {
        id: '7b0e8a52-3c1d-4e9a-9f2b-0c6d5e4f3a21',
        disk: 'local',
        key: 'manual/report.pdf',
        filename: 'report.pdf',
        ext: 'pdf',
        mimeType: 'application/pdf',
        size: '42',
        createdAt: now,
        updatedAt: now,
      },
    })) as { record: Record<string, unknown> };
    const found = await post('findOne', {
      filter: { id: '7b0e8a52-3c1d-4e9a-9f2b-0c6d5e4f3a21' },
    });
    const [listed] = (await post('findMany', {})) as unknown as Record<
      string,
      unknown
    >[];
    for (const returned of [created.record, found, listed]) {
      for (const name of computed)
        expect({ [name]: returned?.[name] }).toEqual({
          [name]: expect.any(String),
        });
    }
    expect(found.contentUrl).toBe(
      '/main/uploads/attachments/7b0e8a52-3c1d-4e9a-9f2b-0c6d5e4f3a21.pdf',
    );
  });
});

describe('service providers and uncertain commits', () => {
  it('registers lazy singleton managers using application-owned tokens', async () => {
    const { db, drive, api } = await fixture();
    const container = new ServiceContainer();
    container.instance(databaseManagerToken, db);
    container.instance(driveManagerToken, drive);
    container.instance(apiClientToken, api);
    new FileRepositoryServiceProvider({
      container,
    } as AppPluginApplication).register();
    new ClientFileRepositoryServiceProvider({
      container,
    } as ClientApplication).register();
    expect(
      container.resolveIfCreated(serverFileRepositoryManagerToken),
    ).toBeUndefined();
    const manager = container.resolve(serverFileRepositoryManagerToken);
    expect(container.resolve(serverFileRepositoryManagerToken)).toBe(manager);
    const client = container.resolve(clientFileRepositoryManagerToken);
    expect(container.resolve(clientFileRepositoryManagerToken)).toBe(client);
    const result = await client
      .repository('attachments')
      .uploadOne({ file: file() });
    expect(
      await manager
        .repository('attachments', {
          disk: 'local',
          accessPath: '/uploads/attachments',
          policy: openPolicy,
        })
        .exists({ filter: { id: result.record.id } }),
    ).toBe(true);
  });
  it('keeps an object when createOne committed before reporting an error', async () => {
    const { db, manager, root } = await fixture();
    const { repository, writable } = stubUploadRepository(db);
    const create = writable.createOne.bind(writable);
    vi.spyOn(writable, 'createOne').mockImplementation(async (input) => {
      await create(input);
      throw new Error('commit acknowledgement lost');
    });
    const files = manager.repository('attachments', {
      disk: 'local',
      accessPath: '/uploads/attachments',
      policy: openPolicy,
    });
    await expect(files.uploadOne({ file: file() })).rejects.toThrow(
      'commit acknowledgement lost',
    );
    expect(await readdir(path.join(root, 'objects'))).toHaveLength(1);
    expect(await repository.count()).toBe(1);
  });
  it('retains objects if the database cannot verify commit status', async () => {
    const { db, manager, root } = await fixture();
    const { repository, writable } = stubUploadRepository(db);
    vi.spyOn(writable, 'createMany').mockRejectedValue(
      new Error('database disconnected'),
    );
    vi.spyOn(repository, 'exists').mockRejectedValue(
      new Error('database disconnected'),
    );
    const files = manager.repository('attachments', {
      disk: 'local',
      accessPath: '/uploads/attachments',
      policy: openPolicy,
    });
    await expect(
      files.uploadMany({ files: [file(), file()] }),
    ).rejects.toMatchObject({ code: 'FILE_COMMIT_UNCERTAIN' });
    expect(await readdir(path.join(root, 'objects'))).toHaveLength(2);
  });
  it('does not remove committed objects when URL decoration fails', async () => {
    const { db, manager, root } = await fixture();
    const { repository, writable } = stubUploadRepository(db);
    const create = writable.createOne.bind(writable);
    vi.spyOn(writable, 'createOne').mockImplementation(async (input) => {
      const result = await create(input);
      return { ...result, record: { ...result.record, id: '\ud800' } };
    });
    await expect(
      manager
        .repository('attachments', {
          disk: 'local',
          accessPath: '/uploads/attachments',
          policy: openPolicy,
        })
        .uploadOne({ file: file() }),
    ).rejects.toThrow(URIError);
    expect(await readdir(path.join(root, 'objects'))).toHaveLength(1);
    expect(await repository.count()).toBe(1);
  });
});
