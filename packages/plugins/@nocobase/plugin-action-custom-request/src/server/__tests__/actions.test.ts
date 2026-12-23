/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Context } from '@nocobase/actions';
import Database, { Repository } from '@nocobase/database';
import { createMockServer, MockServer } from '@nocobase/test';
import axios from 'axios';
import { vi } from 'vitest';
import CustomRequestPlugin from '../plugin';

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
        'error-handler',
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

  describe('request logging', () => {
    let plugin: CustomRequestPlugin;

    beforeAll(() => {
      plugin = app.pm.get(CustomRequestPlugin);
    });

    afterEach(() => {
      app.environment.removeVariable('REQUEST_SECRET');
      vi.restoreAllMocks();
    });

    it.each(['Authorization', 'authorization'])('sends resolved values without logging them with %s', async (name) => {
      const info = vi.spyOn(plugin.logger, 'info');
      const request = vi.spyOn(axios, 'request').mockResolvedValueOnce({ data: { ok: true }, headers: {} });
      const secret = 'test-request-secret';
      app.environment.setVariable('REQUEST_SECRET', secret, { isSecret: true });
      const value = '{{ $env.REQUEST_SECRET }}';
      const options = {
        url: '/api/receive',
        method: 'POST',
        headers: [
          { name, value: `Bearer ${value}` },
          { name: 'X-Api-Key', value },
        ],
        params: [{ name: 'query', value }],
        data: { nested: { value } },
      };
      const config = await repo.create({ values: { options } });
      const key = config.get('key');
      const res = await resource.send({ filterByTk: key });

      expect(res.status).toBe(200);
      const [outgoing] = request.mock.calls[0];
      expect(outgoing.headers).toMatchObject({ [name]: `Bearer ${secret}`, 'X-Api-Key': secret });
      expect(outgoing.params).toEqual({ query: secret });
      expect(outgoing.data).toEqual({ nested: { value: secret } });
      expect(info.mock.calls).toEqual([
        [`custom-request:send:${key} method POST`],
        [`custom-request:send:${key} success`],
      ]);
    });

    it.each([
      { status: 400, error: { isAxiosError: true, response: { status: 400, data: { message: 'echoed value' } } } },
      { status: 500, error: new Error('request details') },
    ])('logs only the request key and status on a $status error', async ({ status, error }) => {
      const log = vi.spyOn(plugin.logger, 'error');
      vi.spyOn(axios, 'request').mockRejectedValueOnce(error);
      const config = await repo.create({ values: { options: { url: '/api/receive', method: 'GET' } } });
      const key = config.get('key');
      const res = await resource.send({ filterByTk: key });

      expect(res.status).toBe(status);
      expect(log.mock.calls).toEqual([[`custom-request:send:${key} error. status: ${status}`]]);
    });
  });

  describe('outbound authorization', () => {
    const server = createServer();
    let origin: string;
    let sameOrigin: typeof resource;

    beforeAll(async () => {
      const handle = app.callback();
      server.on('request', (req, res) => {
        if (req.url?.startsWith('/api/customRequests:send/') || req.url === '/api/roles:list') {
          return handle(req, res);
        }
        if (req.url === '/api/forbidden') {
          res.writeHead(403, { 'Content-Type': 'application/json' }).end(JSON.stringify({ message: 'Forbidden' }));
          return;
        }
        const auth = req.headers.authorization;
        if (req.url === '/api/redirect') {
          res.writeHead(307, { Location: '/api/receive' }).end();
          return;
        }
        if (req.url === '/api/leave') {
          res.writeHead(307, { Location: '/public' }).end();
          return;
        }
        if (req.url === '/api/absolute') {
          res.writeHead(307, { Location: origin + '/api/receive' }).end();
          return;
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            hasAuthorization: auth !== undefined,
            usesServiceAuth: auth === 'Bearer service-token',
            usesServiceKey: req.headers['x-api-key'] === 'service-key',
          }),
        );
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      const localAgent = app.agent(server);
      await localAgent.login(user.id);
      sameOrigin = localAgent.resource('customRequests');
      app.resourcer.getResource('customRequests').addAction('redirect', (ctx: Context) => {
        ctx.redirect(origin + '/api/receive');
      });
    });

    afterAll(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    async function sendTo(url: string, options: Record<string, unknown> = {}, caller = sameOrigin) {
      const config = await repo.create({ values: { options: { url, method: 'GET', ...options } } });
      const res = await caller.send({ filterByTk: config.get('key') });
      expect(res.status).toBe(200);
      return res.body;
    }

    it('keeps automatic authorization for relative API requests and relative API redirects', async () => {
      for (const url of ['/api/receive', 'api/receive', '/api/redirect']) {
        expect((await sendTo(url)).hasAuthorization).toBe(true);
      }
    });

    it('preserves the original base URL and proxy settings for relative API calls', async () => {
      const proxied = app.agent(server);
      await proxied.login(user.id);
      const config = await repo.create({ values: { options: { url: '/api/receive', method: 'GET' } } });
      const originalProxy = app.proxy;
      const request = vi.spyOn(axios, 'request').mockResolvedValueOnce({ data: { ok: true }, headers: {} });
      try {
        app.proxy = true;
        const res = await proxied
          .post(`/api/customRequests:send/${config.get('key')}`)
          .set({ Host: 'app.example.test:8443', 'X-Forwarded-Proto': 'https' })
          .send({});
        expect(res.status).toBe(200);
        const [outgoing] = request.mock.calls[0];
        expect(outgoing.baseURL).toBe('https://app.example.test:8443');
        expect(outgoing.url).toBe('/api/receive');
        expect(outgoing.proxy).toBeUndefined();
        expect(Boolean(outgoing.headers?.Authorization)).toBe(true);
      } finally {
        request.mockRestore();
        app.proxy = originalProxy;
      }
    });

    it('omits automatic authorization for absolute URLs, even on the same origin', async () => {
      const url = origin + '/api/receive';
      expect((await sendTo(url, {}, resource)).hasAuthorization).toBe(false);
      expect((await sendTo(url)).hasAuthorization).toBe(false);
      expect((await sendTo('/api/absolute')).hasAuthorization).toBe(false);
      expect((await sendTo('/api/receive', { baseURL: origin })).hasAuthorization).toBe(false);
    });

    it.each(['json', 'stream'])('isolates target authentication failures for %s requests', async (responseType) => {
      const config = await repo.create({
        values: { options: { url: origin + '/api/roles:list', method: 'GET', responseType } },
      });
      const res = await sameOrigin.send({ filterByTk: config.get('key') });
      expect(res.status).toBe(502);
      expect(res.body).toEqual({
        errors: [
          {
            code: 'CUSTOM_REQUEST_TARGET_UNAUTHORIZED',
            message: 'Authentication failed for the target service. Check the custom request settings.',
            targetStatus: 401,
          },
        ],
      });
      await sendTo('/api/roles:list');
    });

    it('keeps the application authentication error for an unauthenticated caller', async () => {
      const config = await repo.create({ values: { options: { url: '/api/receive', method: 'GET' } } });
      const res = await app
        .agent()
        .resource('customRequests')
        .send({ filterByTk: config.get('key') });
      expect(res.status).toBe(401);
      expect(res.body.errors[0].code).toBe('EMPTY_TOKEN');
    });

    it('preserves the target status and body for permission errors', async () => {
      const config = await repo.create({ values: { options: { url: '/api/forbidden', method: 'GET' } } });
      const res = await sameOrigin.send({ filterByTk: config.get('key') });
      expect(res.status).toBe(403);
      expect(res.body).toEqual({ message: 'Forbidden' });
    });

    it('checks the URL after rendering the request template', async () => {
      const options = { url: '{{currentRecord.destination}}', method: 'GET' };
      const config = await repo.create({ values: { options } });
      for (const destination of ['/api/receive', origin + '/api/receive']) {
        const values = { currentRecord: { data: { destination } } };
        const res = await sameOrigin.send({ filterByTk: config.get('key'), values });
        expect(res.status).toBe(200);
        expect(res.body.hasAuthorization).toBe(destination === '/api/receive');
      }
    });

    it('does not automatically authenticate requests routed to another application', async () => {
      const headers = [{ name: 'X-App', value: 'other' }];
      expect((await sendTo('/api/receive', { headers })).hasAuthorization).toBe(false);
      expect((await sendTo('/api/__app/other/receive')).hasAuthorization).toBe(false);
      expect((await sendTo('/api/receive?__appName=other')).hasAuthorization).toBe(false);
    });

    it('omits automatic authorization outside the API and on redirects leaving it', async () => {
      for (const url of ['/api-other', '/public', '/api/leave']) {
        expect((await sendTo(url)).hasAuthorization).toBe(false);
      }
      expect((await sendTo('/api/customRequests:redirect', {}, resource)).hasAuthorization).toBe(false);
    });

    it('keeps the configured API key without adding session authorization to an external request', async () => {
      const headers = [{ name: 'X-Api-Key', value: 'service-key' }];
      const body = await sendTo(origin + '/api/receive', { headers }, resource);
      expect(body).toMatchObject({ hasAuthorization: false, usesServiceKey: true });
    });

    it('preserves explicitly configured authorization for both relative and absolute URLs', async () => {
      const headers = [{ name: 'authorization', value: 'Bearer service-token' }];
      for (const url of ['/api/receive', origin + '/api/receive']) {
        expect((await sendTo(url, { headers })).usesServiceAuth).toBe(true);
      }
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
