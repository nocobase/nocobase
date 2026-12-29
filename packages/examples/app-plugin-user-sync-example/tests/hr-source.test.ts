import { once } from 'node:events';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import {
  userSyncSourceTypesToken,
  type UserSyncReadContext,
  type UserSyncSourceType,
} from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, describe, expect, it } from 'vitest';

import { DEMO_API_KEY, demoData } from '../server/demo-hr.js';
import { hrSource } from '../server/hr-source.js';
import { HrSyncProvider } from '../server/provider.js';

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
  it('is offered while the plugin is enabled', async () => {
    const types = new Map<string, UserSyncSourceType>();
    const container = new ServiceContainer();
    container.instance(userSyncSourceTypesToken, {
      register: (definition) => {
        types.set(definition.type, definition);
        return () => types.delete(definition.type);
      },
      get: (type) => types.get(type),
      list: () => [...types.values()],
    });
    const provider = new HrSyncProvider({
      container,
    } as unknown as AppPluginApplication);
    await provider.boot();
    expect(types.get('hr')).toBe(hrSource);
    await provider.shutdown();
    expect(types.size).toBe(0);
  });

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

  it('accepts only a full address', () => {
    const { validate } = hrSource.connectionFields![0];
    expect(validate!('https://hr.example.com')).toBeNull();
    expect(validate!('hr.example.com')).not.toBeNull();
  });
});
