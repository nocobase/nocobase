/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createServer, RequestListener, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { Context } from '@nocobase/actions';
import Database, { Repository } from '@nocobase/database';
import { createMockServer, MockServer } from '@nocobase/test';

describe('actions', () => {
  let app: MockServer;
  let db: Database;
  let repo: Repository;
  let agent: ReturnType<MockServer['agent']>;
  let resource: ReturnType<ReturnType<MockServer['agent']>['resource']>;
  let user;

  beforeAll(async () => {
    app = await createMockServer({
      registerActions: true,
      resourcer: { prefix: '/api' },
      acl: true,
      plugins: [
        'field-sort',
        'users',
        'auth',
        'acl',
        'action-custom-request',
        'data-source-manager',
        'ui-schema-storage',
        'system-settings',
      ],
    });
    db = app.db;
    repo = db.getRepository('customRequests');
    agent = app.agent();
    resource = ((agent as any).set('X-Role', 'admin') as any).resource('customRequests');
    user = await db.getRepository('users').findOne();
    await agent.login(user.id);
  });

  describe('send', () => {
    let params = null;
    beforeAll(async () => {
      app.resourcer.getResource('customRequests').addAction('test', (ctx: Context) => {
        params = ctx.action.params.values;
        return ctx.action.params.values;
      });
      await repo.create({
        values: {
          key: 'test',
          options: {
            url: '/api/customRequests:test',
            method: 'GET',
            data: {
              username: '{{ currentRecord.username }}',
            },
          },
        },
      });
    });

    test('basic', async () => {
      const res = await resource.send({
        filterByTk: 'test',
      });
      expect(res.status).toBe(200);
      expect(params).toMatchObject({});
    });

    test('currentRecord.data', async () => {
      const res = await resource.send({
        filterByTk: 'test',
        values: {
          currentRecord: {
            data: {
              username: 'testname',
            },
          },
        },
      });
      expect(res.status).toBe(200);
      expect(params).toMatchSnapshot();
    });

    test('parse o2m variables correctly', async () => {
      await repo.create({
        values: {
          key: 'o2m',
          options: {
            url: '/api/customRequests:test',
            method: 'GET',
            data: {
              o2m: '{{ currentRecord.o2m.id }}',
            },
          },
        },
      });

      const res = await resource.send({
        filterByTk: 'o2m',
        values: {
          currentRecord: {
            data: {
              o2m: [
                {
                  id: 1,
                },
                {
                  id: 2,
                },
              ],
            },
          },
        },
      });
      expect(res.status).toBe(200);
      expect(params).toMatchObject({
        o2m: [1, 2],
      });
    });

    test('currentRecord.id with collectionName works fine', async () => {
      await repo.create({
        values: {
          key: 'test2',
          options: {
            method: 'GET',
            headers: [],
            params: [{ name: 'userId', value: '{{currentRecord.id}}' }],
            url: '/api/users:get',
            collectionName: 'users',
            data: null,
          },
        },
      });

      const userId = user.id;
      const res = await resource.send({
        filterByTk: 'test2',
        values: {
          currentRecord: {
            id: userId,
          },
        },
      });
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(userId);
    });

    it('retains record associations declared in an older saved template and rejects ambiguous data sources', async () => {
      const config = await repo.create({
        values: {
          options: {
            method: 'POST',
            collectionName: 'users',
            url: '/api/customRequests:test',
            data: { roles: '{{currentRecord.roles.name}}' },
          },
        },
      });
      const sendRecord = (dataSourceKey: string, appends: string[]) =>
        resource.send({
          filterByTk: config.get('key'),
          values: {
            currentRecord: { id: user.id, dataSourceKey, appends },
          },
        });
      expect((await sendRecord('main', ['roles'])).status).toBe(200);
      expect(params.roles).toContain('admin');
      expect((await sendRecord('other', ['roles'])).status).toBe(400);
      expect((await sendRecord('main', ['unknown'])).status).toBe(400);
    });

    test('currentUser with association data', async () => {
      await repo.create({
        values: {
          key: 'currentUser-with-association-data',
          options: {
            method: 'POST',
            headers: [],
            data: {
              a: '{{currentUser.roles.name}}',
              b: '{{currentUser.roles.title}}',
              c: '{{currentUser.roles.rolesUsers.userId}}',
            },
            url: '/api/customRequests:test',
          },
        },
      });

      const res = await resource.send({
        filterByTk: 'currentUser-with-association-data',
      });
      expect(res.status).toBe(200);
      expect(expect.arrayContaining(params.a)).toMatchObject(['root', 'member', 'admin']);
      expect(expect.arrayContaining(params.b)).toMatchObject(['{{t("Member")}}', '{{t("Root")}}', '{{t("Admin")}}']);
      expect(expect.arrayContaining(params.c)).toMatchObject([user.id, user.id, user.id]);
    });

    test('vars payload should resolve ctx paths', async () => {
      await repo.create({
        values: {
          key: 'vars-payload',
          options: {
            method: 'POST',
            headers: [],
            data: {
              a: '{{ctx.user.name}}',
              b: '{{ctx.record.id}} + {{ctx.record.name}}',
            },
            url: '/api/customRequests:test',
          },
        },
      });

      const res = await resource.send({
        filterByTk: 'vars-payload',
        values: {
          vars: {
            'ctx.user.name': 'alice',
            'ctx.record.id': 100,
            'ctx.record.name': 'order-100',
          },
        },
      });

      expect(res.status).toBe(200);
      expect(params).toMatchObject({
        a: 'alice',
        b: '100 + order-100',
      });
    });

    test('runtime options cannot override request target', async () => {
      params = undefined;

      const res = await resource.send({
        filterByTk: 'test',
        values: {
          options: {
            url: 'http://169.254.169.254/latest/meta-data/',
            baseURL: 'http://169.254.169.254',
            proxy: {
              host: '169.254.169.254',
              port: 80,
            },
            socketPath: '/var/run/docker.sock',
          },
        },
      });

      expect(res.status).toBe(400);
      expect(params).toBeUndefined();
    });
  });

  describe('outbound credentials', () => {
    const servers: Server[] = [];
    let origin: string;
    let external: string;
    let externalCalls = 0;
    let localCalls = 0;

    async function listen(handle: RequestListener) {
      const server = createServer(handle);
      servers.push(server);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    }

    beforeAll(async () => {
      const receive: RequestListener = (req, res) => {
        // Return only the credential type. Keep the test user's actual token at the receiver.
        const auth = req.headers.authorization;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            userAuth: auth?.startsWith('Bearer ') && auth !== 'Bearer service-token',
            serviceAuth: auth === 'Bearer service-token',
            serviceKey: req.headers['x-api-key'] === 'service-key',
            orderId: req.headers['x-order-id'],
            pageToken: req.headers['x-page-token'],
            orderSignature: req.headers['x-order-signature'],
            hasAuth: Boolean(req.headers.authorization),
            hasCookie: Boolean(req.headers.cookie),
            hasVendorCredential: Boolean(req.headers['x-partner-id']),
            forwardedCallerHeader: 'x-partner-credential' in req.headers,
            path: req.url,
            method: req.method,
            templateHasToken: Boolean(req.headers['x-token']),
          }),
        );
      };
      external = await listen((req, res) => {
        externalCalls++;
        receive(req, res);
      });
      origin = await listen((req, res) => {
        localCalls++;
        if (req.url === '/api/redirect' || req.url?.startsWith('/api/query-redirect?')) {
          res.writeHead(307, { Location: external + '/api/receive' }).end();
        } else if (req.url === '/api/start-download') {
          res.writeHead(302, { Location: '/api/redirect' }).end();
        } else if (req.url === '/api/export') {
          res.writeHead(302, { Location: external + '/file?X-Amz-Signature=download-only' }).end();
        } else if (req.url === '/api/export-start') {
          res.writeHead(302, { Location: '/api/export-login' }).end();
        } else if (req.url === '/api/export-login') {
          res.writeHead(302, { Location: external + '/file?access_token=test-only' }).end();
        } else if (req.url === '/api/see-other') {
          res.writeHead(303, { Location: external + '/api/receive' }).end();
        } else if (req.url === '/api/redirect-outside-path') {
          res.writeHead(307, { Location: '/api-other' }).end();
        } else if (req.url === '/api/redirect-local') {
          res.writeHead(307, { Location: '/api/receive' }).end();
        } else {
          receive(req, res);
        }
      });
    });

    beforeEach(() => {
      vi.stubEnv('APP_PUBLIC_ORIGIN', origin);
    });

    afterEach(() => vi.unstubAllEnvs());
    afterAll(async () => {
      await Promise.all(servers.map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
    });

    async function sendTo(url: string, headers: { name: string; value: string }[] = []) {
      const config = await repo.create({ values: { options: { url, method: 'GET', headers } } });
      return resource.send({ filterByTk: config.get('key') });
    }

    it('authenticates relative and absolute app API requests', async () => {
      for (const url of ['/api/receive', origin + '/api/receive', '/api/redirect-local']) {
        const res = await sendTo(url);
        expect(res.status).toBe(200);
        expect(res.body.userAuth).toBe(true);
      }
    });

    it('omits the user token outside the API, including token templates and a different port', async () => {
      for (const url of [origin + '/api-other', external + '/api/receive']) {
        const res = await sendTo(url, [{ name: 'X-Token', value: '{{$nToken}}' }]);
        expect(res.status).toBe(200);
        expect(res.body.userAuth).toBeFalsy();
        expect(res.body.templateHasToken).toBe(false);
      }
    });

    it('preserves explicit third-party authentication', async () => {
      const res = await sendTo(external + '/api/receive', [
        { name: 'authorization', value: 'Bearer service-token' },
        { name: 'X-Api-Key', value: 'service-key' },
      ]);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ serviceAuth: true, serviceKey: true, userAuth: false });
    });

    it('removes the automatic credential before following a redirect out of the API', async () => {
      const res = await sendTo('/api/redirect-outside-path');
      expect(res.status).toBe(200);
      expect(res.body.userAuth).toBeFalsy();
    });

    it('keeps the saved destination and credentials when different users run the same request', async () => {
      const env = app.environment;
      env.setVariable('TICKET_SERVICE', external);
      env.setVariable('TICKET_KEY', 'service-key', { isSecret: true });
      try {
        const member = await db.getRepository('users').create({ values: { roles: ['member'] } });
        const memberAgent = await app.agent().login(member);
        const config = await repo.create({
          values: {
            options: {
              method: 'POST',
              url: '{{$env.TICKET_SERVICE}}/orders/{{ctx.order.id}}',
              headers: [{ name: 'X-Api-Key', value: '{{$env.TICKET_KEY}}' }],
            },
          },
        });
        const filterByTk = config.get('key');
        const first = await memberAgent
          .post('/api/customRequests:send')
          .query({ filterByTk })
          .set('X-Partner-Credential', 'caller-value')
          .send({
            vars: {
              'ctx.order.id': 'A/B',
              '$env.TICKET_SERVICE': origin,
              '$env.TICKET_KEY': 'caller-key',
              'ctx.extra': 'unused',
            },
          });
        expect(first.status).toBe(200);
        expect(first.body).toMatchObject({
          path: '/orders/A/B',
          method: 'POST',
          serviceKey: true,
          forwardedCallerHeader: false,
        });
        expect(first.body.userAuth).toBeFalsy();
        expect(env.getVariables()).toMatchObject({ TICKET_SERVICE: external, TICKET_KEY: 'service-key' });
        const second = await resource.send({ filterByTk, values: { vars: { 'ctx.order.id': 'B' } } });
        expect(second.status).toBe(200);
        expect(second.body).toMatchObject({ path: '/orders/B', serviceKey: true });
      } finally {
        env.removeVariable('TICKET_SERVICE');
        env.removeVariable('TICKET_KEY');
      }
    });

    it('rejects runtime HTTP configuration before contacting the saved service', async () => {
      const config = await repo.create({ values: { options: { url: external + '/orders', method: 'GET' } } });
      const before = externalCalls;
      for (const options of [
        { allowAbsoluteUrls: true },
        { method: 'POST' },
        { headers: [] },
        { params: [] },
        { data: 'replaced' },
      ]) {
        const res = await resource.send({ filterByTk: config.get('key'), values: { options } });
        expect(res.status).toBe(400);
      }
      expect(externalCalls).toBe(before);
    });

    it('does not use caller data to choose the origin or authenticate a request', async () => {
      const before = externalCalls;
      for (const options of [
        { url: 'http://{{ctx.service}}/orders' },
        { url: external, headers: [{ name: 'Authorization', value: '{{ctx.credential}}' }] },
      ]) {
        const config = await repo.create({ values: { options } });
        const res = await resource.send({
          filterByTk: config.get('key'),
          values: {
            vars: {
              'ctx.service': new URL(external).host,
              'ctx.credential': 'caller-key',
            },
          },
        });
        expect(res.status).toBe(400);
      }
      expect(externalCalls).toBe(before);
    });

    async function sendSaved(options: Record<string, unknown>, values: Record<string, unknown> = {}) {
      const config = await repo.create({ values: { options } });
      return resource.send({ filterByTk: config.get('key'), values });
    }

    it('keeps legacy path separators and existing escapes in V1 and V2 values', async () => {
      const res = await sendSaved(
        { url: external + '/files/{{currentRecord.folder}}/{{ctx.file}}?label={{ctx.label}}' },
        {
          currentRecord: { data: { folder: '2026/12' } },
          vars: { 'ctx.file': 'A%20B%2FC 资料.pdf', 'ctx.label': 'a%20b&c' },
        },
      );
      expect(res.status).toBe(200);
      expect(res.body.path).toBe('/files/2026/12/A%20B%2FC%20%E8%B5%84%E6%96%99.pdf?label=a%20b%26c');
    });

    it('rejects ambiguous legacy targets before contacting either receiver', async () => {
      const before = [localCalls, externalCalls];
      for (const url of ['{{ctx.endpoint}}', ' {{ctx.endpoint}}/orders', '{{currentRecord.url}}']) {
        const res = await sendSaved(
          { url },
          { vars: { 'ctx.endpoint': external }, currentRecord: { data: { url: external } } },
        );
        expect(res.status).toBe(400);
      }
      expect([localCalls, externalCalls]).toEqual(before);
    });

    it('keeps a full URL supplied by a server environment variable', async () => {
      app.environment.setVariable('EXPORT_URL', external + '/export/2026%20Q4');
      try {
        const res = await sendSaved({ url: '{{$env.EXPORT_URL}}' });
        expect(res.status).toBe(200);
        expect(res.body.path).toBe('/export/2026%20Q4');
      } finally {
        app.environment.removeVariable('EXPORT_URL');
      }
    });

    it('allows a relative path under a saved base and rejects a runtime destination', async () => {
      const options = { baseURL: external + '/export/', url: '{{ctx.path}}' };
      const res = await sendSaved(options, { vars: { 'ctx.path': '2026/A%20B.pdf' } });
      expect(res.status).toBe(200);
      expect(res.body.path).toBe('/export/2026/A%20B.pdf');
      const before = [localCalls, externalCalls];
      for (const path of [origin + '/orders', '../orders', '']) {
        expect((await sendSaved(options, { vars: { 'ctx.path': path } })).status).toBe(400);
      }
      expect([localCalls, externalCalls]).toEqual(before);
    });

    it('uses saved business headers for pagination and order data while protecting HTTP authentication', async () => {
      const values = { vars: { 'ctx.page': 'next-23' }, $nForm: { signature: 'approved' } };
      const headers = [
        { name: 'X-Page-Token', value: '{{ctx.page}}' },
        { name: 'X-Order-Signature', value: '{{$nForm.signature}}' },
        { name: 'Authorization', value: 'Bearer service-token' },
      ];
      const res = await sendSaved({ url: external + '/orders', headers }, values);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ pageToken: 'next-23', orderSignature: 'approved', serviceAuth: true });
      const before = externalCalls;
      for (const name of ['X-Api-Key', 'X-Auth-Token', 'Cookie', 'Host']) {
        const blocked = await sendSaved({ url: external, headers: [{ name, value: '{{ctx.page}}' }] }, values);
        expect(blocked.status).toBe(400);
      }
      expect(externalCalls).toBe(before);
    });

    it('uses Axios baseURL path joining and preserves declared business headers', async () => {
      for (const url of ['orders', '/orders']) {
        const res = await sendSaved(
          {
            baseURL: external + '/partner/v2/',
            url,
            method: 'PATCH',
            headers: [
              { name: 'X-Order-Id', value: '{{ctx.order.id}}' },
              { name: 'Authorization', value: 'Bearer service-token' },
            ],
          },
          { vars: { 'ctx.order.id': 'order-23' } },
        );
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
          path: '/partner/v2/orders',
          method: 'PATCH',
          orderId: 'order-23',
          serviceAuth: true,
        });
      }
    });

    it('retains the saved absolute URL policy and fails clearly on an invalid base', async () => {
      const res = await sendSaved({
        baseURL: external + '/partner',
        url: origin + '/orders',
        allowAbsoluteUrls: false,
      });
      expect(res.status).toBe(200);
      expect(res.body.path).toBe('/partner/' + origin + '/orders');
      const before = externalCalls;
      expect((await sendSaved({ baseURL: 'not-an-origin', url: '/orders' })).status).toBe(400);
      expect(externalCalls).toBe(before);
    });

    it('checks the resolved external base URL against the outbound whitelist', async () => {
      vi.stubEnv('SERVER_REQUEST_WHITELIST', 'example.invalid');
      const before = externalCalls;
      const res = await sendSaved({ baseURL: external + '/partner', url: 'orders' });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(externalCalls).toBe(before);
    });

    it('preserves a saved HTTP proxy and rejects unsupported endpoint overrides explicitly', async () => {
      const endpoint = new URL(external);
      const res = await sendSaved({
        url: origin + '/through-proxy',
        proxy: { protocol: 'http', host: endpoint.hostname, port: Number(endpoint.port) },
      });
      expect(res.status).toBe(200);
      expect(res.body.path).toBe(origin + '/through-proxy');
      expect((await sendSaved({ url: '/api/receive', socketPath: '/unsupported' })).status).toBe(400);
    });

    it('does not redirect a request carrying a query credential across origins', async () => {
      const before = externalCalls;
      const res = await sendSaved({ url: '/api/query-redirect', params: [{ name: 'api_key', value: 'test-only' }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(externalCalls).toBe(before);
    });

    it('honors a saved maxRedirects of zero', async () => {
      const before = externalCalls;
      expect((await sendSaved({ url: '/api/redirect', maxRedirects: 0 })).status).toBe(307);
      expect(externalCalls).toBe(before);
    });

    it('checks each redirect destination while allowing signed downloads', async () => {
      const before = externalCalls;
      for (const url of ['/api/export-login', '/api/export-start']) {
        expect((await sendSaved({ url })).status).toBeGreaterThanOrEqual(400);
      }
      expect(externalCalls).toBe(before);
      const download = await sendSaved({ url: '/api/export' });
      expect(download.status).toBe(200);
      expect(download.body).toMatchObject({ path: '/file?X-Amz-Signature=download-only', hasAuth: false });
    });

    it('follows a cross-origin download without forwarding credentials or custom headers', async () => {
      const res = await sendSaved({
        url: '/api/start-download',
        method: 'GET',
        auth: { username: 'integration', password: 'test-password' },
        headers: [
          { name: 'Cookie', value: 'test=1' },
          { name: 'X-Partner-Id', value: 'private-id' },
          { name: 'X-Api-Key', value: 'service-key' },
        ],
      });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        hasAuth: false,
        hasCookie: false,
        hasVendorCredential: false,
        serviceKey: false,
      });
    });

    it('allows a POST changed to GET but blocks a cross-origin body replay', async () => {
      const options = { method: 'POST', data: { ticket: 'order-23' } };
      const res = await sendSaved({ ...options, url: '/api/see-other' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ method: 'GET', hasAuth: false });
      const before = externalCalls;
      const blocked = await sendSaved({ ...options, url: '/api/redirect' });
      expect(blocked.status).toBeGreaterThanOrEqual(400);
      expect(externalCalls).toBe(before);
    });

    it('does not replay an explicitly templated user credential across origins', async () => {
      const res = await sendTo('/api/redirect', [{ name: 'X-Token', value: '{{$nToken}}' }]);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ hasAuth: false, templateHasToken: false });
    });
  });

  describe('SSRF protection via SERVER_REQUEST_WHITELIST', () => {
    const ENV_KEY = 'SERVER_REQUEST_WHITELIST';
    let savedEnv: string | undefined;

    beforeAll(async () => {
      await repo.create({
        values: {
          key: 'ssrf-relative',
          options: {
            url: '/api/customRequests:test',
            method: 'GET',
          },
        },
      });
      await repo.create({
        values: {
          key: 'ssrf-external',
          options: {
            url: 'http://169.254.169.254/latest/meta-data/',
            method: 'GET',
          },
        },
      });
    });

    beforeEach(() => {
      savedEnv = process.env[ENV_KEY];
    });

    afterEach(() => {
      if (savedEnv === undefined) {
        delete process.env[ENV_KEY];
      } else {
        process.env[ENV_KEY] = savedEnv;
      }
    });

    test('no whitelist: relative URL (same-server call) is allowed', async () => {
      delete process.env[ENV_KEY];
      const res = await resource.send({ filterByTk: 'ssrf-relative' });
      expect(res.status).toBe(200);
    });

    test('whitelist set: relative URL (same-server call) is still allowed', async () => {
      process.env[ENV_KEY] = 'api.example.com';
      const res = await resource.send({ filterByTk: 'ssrf-relative' });
      expect(res.status).toBe(200);
    });

    test('whitelist set: external absolute URL to unlisted host is blocked', async () => {
      process.env[ENV_KEY] = 'api.example.com';
      const res = await resource.send({ filterByTk: 'ssrf-external' });
      // checkUrlAgainstWhitelist throws, which becomes a 500
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('no whitelist: non-http scheme is always blocked', async () => {
      delete process.env[ENV_KEY];
      await repo.create({
        values: {
          key: 'ssrf-file-scheme',
          options: {
            url: 'file:///etc/passwd',
            method: 'GET',
          },
        },
      });
      const res = await resource.send({ filterByTk: 'ssrf-file-scheme' });
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
