/** The example in `examples/hr`: its source alone, and in an application that adds it. */
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createTestApp } from '@nocobase/app-testing/server';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { DEMO_API_KEY, demoData } from '../../examples/hr/demo-hr.js';
import { hrSource } from '../../examples/hr/hr-source.js';
import { addHrExample } from '../../examples/hr/index.js';
import {
  userSyncSourceTypesToken,
  type UserSyncReadContext,
} from '../../server/index.js';
import { memoryStore, userSyncServer } from './app.js';

let server: Server | undefined;

afterEach(() => {
  server?.close();
  server = undefined;
});

async function hrSystem(listener: RequestListener): Promise<string> {
  server = createServer(listener).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const demo: RequestListener = (request, response) => {
  const allowed = request.headers.authorization === `Bearer ${DEMO_API_KEY}`;
  response.statusCode = allowed && request.url === '/organization' ? 200 : 401;
  response.end(JSON.stringify(demoData));
};

const context: UserSyncReadContext = {
  options: {},
  includeUsers: true,
  includeDepartments: true,
  signal: new AbortController().signal,
};

describe('HR source', () => {
  it('reads only what is asked for', async () => {
    const connection = {
      baseUrl: `${await hrSystem(demo)}/`,
      apiKey: DEMO_API_KEY,
    };
    await hrSource.test!(connection, context.signal);
    const all = await hrSource.read(connection, context);
    expect(all.departments).toEqual(demoData.departments);
    expect(all.users?.[1]).toEqual({
      id: 'e-1002',
      username: 'liam.chen',
      name: 'Liam Chen',
      email: 'liam.chen@example.com',
      disabled: false,
      departments: [{ id: 'd-2' }],
      primaryDepartmentId: 'd-2',
    });
    expect(all.users?.[3].departments).toEqual([]);
    expect(all.users?.filter(({ disabled }) => disabled)).toMatchObject([
      { username: 'ethan.brown' },
    ]);

    const usersOnly = await hrSource.read(connection, {
      ...context,
      includeDepartments: false,
    });
    expect(usersOnly).not.toHaveProperty('departments');
    expect(usersOnly.users?.[1]).not.toHaveProperty('departments');
  });

  it.each([
    ['ACCESS_DENIED', demo],
    ['UNREACHABLE', (_: unknown, response) => response.writeHead(500).end()],
    ['INVALID_DATA', (_: unknown, response) => response.end('<html>')],
  ] satisfies [string, RequestListener][])(
    'says why it failed: %s',
    async (code, listener) => {
      const connection = { baseUrl: await hrSystem(listener), apiKey: 'wrong' };
      await expect(
        hrSource.test!(connection, context.signal),
      ).rejects.toMatchObject({ name: 'UserSyncSourceError', code });
    },
  );

  it('rejects invalid saved addresses before testing or reading', async () => {
    const requests: string[] = [];
    const url = await hrSystem((req, res) => {
      requests.push(req.url!);
      res.end();
    });
    for (const prefix of [
      '\t',
      '\n',
      '\r',
      ' ',
      '\u0001',
      ',',
      ';',
      'user@',
      '@',
    ]) {
      const baseUrl = url.replace('//', `//${prefix}`);
      const connection = { baseUrl, apiKey: DEMO_API_KEY };
      expect(hrSource.connectionFields![0].validate!(baseUrl)).not.toBeNull();
      await expect(
        hrSource.test!(connection, context.signal),
      ).rejects.toMatchObject({ code: 'CONFIG_INVALID' });
      await expect(hrSource.read(connection, context)).rejects.toMatchObject({
        code: 'CONFIG_INVALID',
      });
    }
    expect(requests).toEqual([]);
  });

  it('stops at a redirect', async () => {
    const requests: string[] = [];
    const baseUrl = await hrSystem((req, res) => {
      requests.push(req.url!);
      res.writeHead(302, { location: '/other' }).end();
    });
    await expect(
      hrSource.read({ baseUrl, apiKey: DEMO_API_KEY }, context),
    ).rejects.toMatchObject({ code: 'UNREACHABLE' });
    expect(requests).toEqual(['/organization']);
  });

  it('accepts only a full address', () => {
    const { validate } = hrSource.connectionFields![0];
    expect(validate!('https://hr.example.com')).toBeNull();
    expect(validate!('hr.example.com')).not.toBeNull();
  });
});

describe('an application with the HR example', () => {
  it('syncs the demo organization, and keeps its source once the example is gone', async () => {
    const store = memoryStore();
    const key = { version: 1, key: randomBytes(32).toString('hex') };
    const open = async (previousConfig?: string) => {
      const startServer = userSyncServer(
        store,
        previousConfig ? {} : { extend: addHrExample },
      );
      const app = await createTestApp({
        createServer: (options) =>
          startServer({
            ...options,
            configPath: previousConfig ?? options.configPath,
          }),
        config: {
          app: { publicOrigin: 'http://localhost' },
          auth: { secret: randomUUID() },
          secrets: { keys: [key] },
        },
      });
      const admin = await signIn(app, DEFAULT_ADMIN_CREDENTIALS);
      const send = async (method: string, path: string, json?: unknown) => {
        const response = await admin.fetch(path, {
          method,
          headers: {
            origin: 'http://localhost',
            'accept-language': 'zh-CN',
            ...(json === undefined
              ? {}
              : { 'content-type': 'application/json' }),
          },
          ...(json === undefined ? {} : { body: JSON.stringify(json) }),
        });
        const body = await response.text();
        return {
          status: response.status,
          body: (body ? JSON.parse(body) : undefined) as any,
        };
      };
      return { app, send };
    };

    const { app, send } = await open();
    // Keep the installed database and keys until both servers have stopped.
    onTestFinished(() => app.config.dispose());
    let sourceId = '';
    try {
      expect((await send('GET', '/userSync/sourceTypes')).body.data).toEqual([
        expect.objectContaining({ type: 'hr', label: 'HR 系统' }),
      ]);
      // The demo route of the application, over HTTP as the source reads it.
      const baseUrl = await hrSystem((request, response) => {
        void Promise.resolve(
          app.request(`/userSyncExample${request.url}`, {
            headers: { authorization: request.headers.authorization ?? '' },
          }),
        ).then(async (answer) => {
          response.statusCode = answer.status;
          response.end(await answer.text());
        });
      });
      const connection = { baseUrl, apiKey: DEMO_API_KEY };
      const test = (apiKey: string) =>
        send('POST', '/userSync/sources/testConnection', {
          sourceType: 'hr',
          connection: { baseUrl, apiKey },
        });
      const refused = await test('wrong');
      expect(refused.status).toBe(400);
      expect(JSON.stringify(refused.body)).toContain(
        'HR 系统拒绝了该接口密钥。',
      );
      expect((await test(DEMO_API_KEY)).status).toBe(204);

      const added = await send('POST', '/userSync/sources', {
        name: 'HR',
        sourceType: 'hr',
        connectionMode: 'standalone',
        connection,
        users: {
          enabled: true,
          linkByUsername: true,
          linkByEmail: true,
          createAccounts: true,
        },
        departments: {
          enabled: true,
          parentId: null,
          createDepartment: false,
          departmentName: null,
        },
      });
      expect(added).toMatchObject({ status: 201 });
      sourceId = added.body.data.id;

      const run = (id: string, state: object) =>
        vi.waitFor(
          async () => {
            const { body } = await send('GET', `/userSync/runs/${id}`);
            expect(body.data).toMatchObject(state);
            return body.data;
          },
          { timeout: 20_000, interval: 10 },
        );
      const start = async (): Promise<string> =>
        (await send('POST', `/userSync/sources/${sourceId}/startSync`)).body
          .data.runId;
      const first = await start();
      await run(first, { phase: 'ready' });
      const preview = await send('POST', `/userSync/runs/${first}/preview`, {
        departments: [],
        users: [],
      });
      await send('POST', `/userSync/runs/${first}/confirm`, {
        planVersion: preview.body.data.planVersion,
      });
      await run(first, { status: 'finished', result: 'success' });

      const rows = (table: string) =>
        app.connection.query
          .selectFrom(table)
          .selectAll()
          .execute<Record<string, string>>();
      const departments = await rows('departments');
      expect(departments.map(({ name }) => name).sort()).toEqual([
        'Backend',
        'Frontend',
        'Product',
        'Sales',
      ]);
      // Everybody except the one who has left, with the department the HR system names.
      const users = await rows('user');
      expect(
        demoData.employees.map(({ name }) =>
          users.some((user) => user.name === name),
        ),
      ).toEqual(demoData.employees.map(({ active }) => active !== false));
      const liam = users.find(({ name }) => name === 'Liam Chen');
      expect(
        (await rows('departmentAssignments')).filter(
          ({ userId }) => userId === liam?.id,
        ),
      ).toMatchObject([
        {
          departmentId: departments.find(({ name }) => name === 'Frontend')?.id,
        },
      ]);

      await run(await start(), { status: 'finished', hasWrites: false });
    } finally {
      await app.server.close();
    }

    const without = await open(app.config.path);
    try {
      expect(
        (await without.send('GET', '/userSync/sourceTypes')).body.data,
      ).toEqual([]);
      expect(
        (await without.send('GET', '/userSync/sources')).body.data,
      ).toMatchObject([{ name: 'HR', problems: ['pluginDisabled'] }]);
      expect(
        (await without.app.request('/userSyncExample/organization')).status,
      ).toBe(404);
      const start = `/userSync/sources/${sourceId}/startSync`;
      expect((await without.send('POST', start)).status).toBe(400);
      // Its settings are still there once the type is.
      without.app.application.container
        .resolve(userSyncSourceTypesToken)
        .register(hrSource);
      expect((await without.send('POST', start)).status).toBe(202);
    } finally {
      await without.app.close();
    }
  }, 180_000);
});
