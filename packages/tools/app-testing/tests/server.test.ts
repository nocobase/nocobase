import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

import { describe, expect, it, vi } from 'vitest';

import {
  createAppTest,
  createTestApp,
  createTestAppConfig,
  inspectCollection,
  requestOverriddenApiRoutesAnonymously,
  testDatabaseDialect,
} from '../src/server/index.js';
import { createStandaloneServer } from './fixtures/app/server/standalone.js';

describe('createTestApp', () => {
  it('starts the application through its own server, installed on test databases of its own', async () => {
    const testApp = await createTestApp({
      createServer: createStandaloneServer,
    });
    const { directory } = testApp.config;
    try {
      expect(testApp.connection.dialect).toBe(testDatabaseDialect());
      const response = await testApp.request('/items');
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        data: [{ name: 'first' }, { name: 'second' }],
      });
    } finally {
      await testApp.close();
    }
    expect(existsSync(directory)).toBe(false);
  });

  it('leaves installing to the test when asked', async () => {
    const testApp = await createTestApp({
      createServer: createStandaloneServer,
      install: false,
    });
    try {
      await expect(
        inspectCollection(testApp.connection, 'fixtureItems'),
      ).resolves.toBeUndefined();
    } finally {
      await testApp.close();
    }
  });

  it('keeps applications started side by side apart', async () => {
    const [left, right] = await Promise.all([
      createTestApp({ createServer: createStandaloneServer }),
      createTestApp({ createServer: createStandaloneServer }),
    ]);
    try {
      await left.connection.query
        .insertInto('fixtureItems')
        .values({ name: 'left only' })
        .execute();
      await expect(
        (await right.request('/items')).json(),
      ).resolves.toMatchObject({ data: { length: 2 } });
      await expect(
        (await left.request('/items')).json(),
      ).resolves.toMatchObject({ data: { length: 3 } });
    } finally {
      await Promise.all([left.close(), right.close()]);
    }
  });
});

describe('createTestAppConfig', () => {
  const written = async (
    options: Parameters<typeof createTestAppConfig>[0] = {},
  ): Promise<Record<string, unknown>> => {
    const config = await createTestAppConfig(options);
    try {
      return JSON.parse(await readFile(config.path, 'utf8')) as Record<
        string,
        unknown
      >;
    } finally {
      await config.dispose();
    }
  };

  it('writes only the sections the test passes beside the test databases', async () => {
    const config = await written({ config: { foundation: { other: 1 } } });
    expect(Object.keys(config).sort()).toEqual(['database', 'foundation']);
    expect(config.foundation).toEqual({ other: 1 });
    expect(await written()).not.toHaveProperty('foundation');
  });
});

const test = createAppTest({ createServer: createStandaloneServer });

describe('createAppTest', () => {
  test('carries the started application and its schema', async ({
    request,
    expectCollection,
  }) => {
    await expectCollection('fixtureItems').toHaveField('name');
    await expect((await request('/items')).json()).resolves.toMatchObject({
      data: { length: 2 },
    });
  });
});

describe('requestOverriddenApiRoutesAnonymously', () => {
  it('requests every overridden endpoint without credentials or a body, with a placeholder for each parameter', async () => {
    const request = vi.fn(async (path: string) =>
      path === '/users'
        ? new Response(null, { status: 401 })
        : Response.json({ data: true }),
    );
    const overridden = (method: string, path: string) => ({
      method,
      path,
      owner: '@acme/app',
      provider: '@nocobase/app-plugin-users',
    });

    const responses = await requestOverriddenApiRoutesAnonymously({
      application: {
        overriddenApiRoutes: [
          overridden('GET', '/users'),
          overridden('PUT', '/users/:userId/roleScopes/:scope'),
        ],
      },
      request,
    });

    expect(request.mock.calls).toEqual([
      ['/users', { method: 'GET' }],
      ['/users/1/roleScopes/1', { method: 'PUT' }],
    ]);
    expect(responses).toEqual([
      { method: 'GET', path: '/users', status: 401 },
      { method: 'PUT', path: '/users/:userId/roleScopes/:scope', status: 200 },
    ]);
  });
});
