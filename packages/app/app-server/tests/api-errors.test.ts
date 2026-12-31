import {
  databaseManagerToken,
  type DatabaseManager,
  RepositoryError,
} from '@nocobase/db';
import { Hono, type Context, type Next } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it } from 'vitest';

import { Application } from '../src/application/index.js';
import { AppConfig, createAppPaths } from '../src/config/index.js';
import { validator } from 'hono/validator';

import {
  ApiError,
  type ApiInputSchema,
  parseApiInput,
  apiErrorHandler,
  defineApiRoutes,
  defineRepositoryApiRoutes,
  defineRootRoutes,
  type AppApiRouteContribution,
} from '../src/router/index.js';
import {
  defineServerPlugin,
  type ResolvedAppServerPlugins,
} from '../src/plugins/index.js';

const config = new AppConfig();
await config.loadAll();
config.mergeDefaults({
  app: {
    name: 'main',
    publicBasePath: '/main',
    internalBasePath: '',
    publicApiUrl: '/main/api',
  },
});

// Shaped like zod's `safeParse`, which `parseApiInput` matches structurally.
const deployInput: ApiInputSchema<{ releaseId: string }> = {
  safeParse(value) {
    const releaseId = (value as { releaseId?: unknown } | null)?.releaseId;
    return typeof releaseId === 'string'
      ? { success: true, data: { releaseId } }
      : {
          success: false,
          error: {
            issues: [
              {
                path: ['releaseId'],
                message: 'Expected a string.',
                code: 'invalid_type',
              },
            ],
          },
        };
  },
};

function createApp(): Application {
  const app = new Application({
    config,
    paths: createAppPaths({ rootDir: '/test/app' }),
  });
  app.addRoutes(
    defineRootRoutes(() => {
      const router = new Hono();
      router.get('/*', (context) => context.html('<!doctype html>'));
      return router;
    }),
  );
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.get('/workflows/:id', (context) => {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'WORKFLOW_NOT_FOUND',
          domain: 'workflow',
          message: `Workflow ${context.req.param('id')} was not found.`,
          localizedMessage: { locale: 'zh-CN', message: '工作流不存在。' },
        });
      });
      router.post('/workflows', () => {
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          reason: 'INVALID_WORKFLOW',
          domain: 'workflow',
          message: 'The workflow is invalid.',
          fieldViolations: [{ field: 'title', description: 'Required.' }],
        });
      });
      router.get('/exception', () => {
        throw new HTTPException(403, { message: 'Nope.' });
      });
      router.get('/denied', () => {
        throw Object.assign(new Error('Not yours.'), {
          status: 403,
          reason: 'AUTHORIZATION_DENIED',
          domain: 'authorization',
        });
      });
      router.post('/orders/:orderId/close', () => {
        throw new RepositoryError('VERSION_CONFLICT', 'The order changed.');
      });
      router.post('/orders/relink', () => {
        throw new RepositoryError(
          'RELATION_TARGET_NOT_FOUND',
          'The customer was not found.',
          { path: ['values', 'customer'], details: { relation: 'customer' } },
        );
      });
      router.post('/orders/broken', () => {
        throw new RepositoryError('INVALID_POLICY', 'Policy secret detail.');
      });
      router.get('/crash', () => {
        throw new Error('database password is hunter2');
      });
      router.get('/ok', (context) => context.json({ data: true }));
      // `Response.redirect()` answers with immutable headers, as a response passed through from upstream does.
      router.get('/moved', () => Response.redirect('http://localhost/ok'));
      router.get(
        '/download',
        () =>
          new Response('a,b', {
            headers: {
              'content-type': 'text/csv',
              'content-disposition': 'attachment; filename="orders.csv"',
              'cache-control': 'private, no-store',
            },
          }),
      );
      router.get('/custom-sniffing', (context) =>
        context.text('ok', 200, { 'X-Content-Type-Options': 'custom' }),
      );
      router.post(
        '/apps/:appId/deploy',
        validator('json', (value) => parseApiInput(deployInput, value)),
        (context) => context.json({ data: context.req.valid('json') }, 202),
      );
      return router;
    }),
  );
  app.addRoutes(
    defineApiRoutes(() => {
      const router = new Hono();
      router.onError((_error, context) => context.json({ own: true }, 418));
      router.get('/own', () => {
        throw new Error('handled by the route');
      });
      return router;
    }),
  );
  return app;
}

async function request(
  app: Application,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  return app.fetch(new Request(`http://localhost${path}`, init));
}

describe('/api errors', () => {
  it('renders a thrown ApiError as the standard error body', async () => {
    const response = await request(createApp(), '/api/workflows/42', {
      headers: { 'x-request-id': 'trace-1' },
    });

    expect(response.status).toBe(404);
    expect(response.headers.get('x-request-id')).toBe('trace-1');
    expect(await response.json()).toEqual({
      error: {
        code: 404,
        status: 'NOT_FOUND',
        reason: 'WORKFLOW_NOT_FOUND',
        domain: 'workflow',
        message: 'Workflow 42 was not found.',
        localizedMessage: { locale: 'zh-CN', message: '工作流不存在。' },
        requestId: 'trace-1',
      },
    });
  });

  it('includes field violations', async () => {
    const response = await request(createApp(), '/api/workflows', {
      method: 'POST',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: {
        status: 'INVALID_ARGUMENT',
        fieldViolations: [{ field: 'title', description: 'Required.' }],
      },
    });
  });

  it('keeps the status and message of an HTTPException', async () => {
    const response = await request(createApp(), '/api/exception');

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: {
        code: 403,
        status: 'PERMISSION_DENIED',
        reason: 'HTTP_403',
        domain: 'app',
        message: 'Nope.',
      },
    });
  });

  it('keeps the 4xx status, reason and domain an error carries', async () => {
    const response = await request(createApp(), '/api/denied');

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: {
        status: 'PERMISSION_DENIED',
        reason: 'AUTHORIZATION_DENIED',
        domain: 'authorization',
        message: 'Not yours.',
      },
    });
  });

  it('answers an unexpected error with a 500 that reveals nothing', async () => {
    const response = await request(createApp(), '/api/crash');
    const body = (await response.json()) as { error: { requestId: string } };

    expect(response.status).toBe(500);
    expect(body).toMatchObject({
      error: {
        code: 500,
        status: 'INTERNAL',
        reason: 'INTERNAL_ERROR',
        message: 'Internal server error.',
      },
    });
    expect(JSON.stringify(body)).not.toContain('hunter2');
    expect(body.error.requestId).toBe(response.headers.get('x-request-id'));
  });

  it('answers an unknown API path with a JSON 404 instead of the SPA page', async () => {
    const response = await request(createApp(), '/api/missing');

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      error: { status: 'NOT_FOUND', reason: 'ROUTE_NOT_FOUND', domain: 'app' },
    });
    expect(
      (await request(createApp(), '/settings')).headers.get('content-type'),
    ).toContain('text/html');
  });

  it("leaves a route's own error handler in charge", async () => {
    const response = await request(createApp(), '/api/own');

    expect(response.status).toBe(418);
    expect(await response.json()).toEqual({ own: true });
  });

  it.each([
    ['a successful response', '/api/ok', 200],
    ['a response with immutable headers', '/api/moved', 302],
    ['a standard error', '/api/workflows/42', 404],
    ['an unexpected failure', '/api/crash', 500],
    ['an unknown path', '/api/missing', 404],
    ["a route's own error answer", '/api/own', 418],
  ])('tells browsers not to sniff %s', async (_name, path, status) => {
    const response = await request(createApp(), path);

    expect(response.status).toBe(status);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('keeps the headers a route sets itself', async () => {
    const download = await request(createApp(), '/api/download');

    expect(Object.fromEntries(download.headers)).toMatchObject({
      'content-type': 'text/csv',
      'content-disposition': 'attachment; filename="orders.csv"',
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    });
    expect(await download.text()).toBe('a,b');
    const custom = await request(createApp(), '/api/custom-sniffing');
    expect(custom.headers.get('x-content-type-options')).toBe('custom');
  });

  it('generates a request id when the caller sends none or an unsafe one', async () => {
    const generated = await request(createApp(), '/api/ok');
    const unsafe = await request(createApp(), '/api/ok', {
      headers: { 'x-request-id': 'a b<script>' },
    });

    expect(generated.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
    expect(unsafe.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('validates input and names the invalid fields', async () => {
    const deploy = (body: unknown) =>
      request(createApp(), '/api/apps/7/deploy', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    const accepted = await deploy({ releaseId: 'r1' });
    expect(accepted.status).toBe(202);
    expect(await accepted.json()).toEqual({ data: { releaseId: 'r1' } });

    const rejected = await deploy({});
    expect(rejected.status).toBe(400);
    expect(await rejected.json()).toMatchObject({
      error: {
        status: 'INVALID_ARGUMENT',
        reason: 'INVALID_INPUT',
        domain: 'app',
        fieldViolations: [
          {
            field: 'releaseId',
            description: 'Expected a string.',
            reason: 'invalid_type',
          },
        ],
      },
    });
  });

  it("answers a Repository error a route lets propagate, and hides one that is the server's fault", async () => {
    const conflict = await request(createApp(), '/api/orders/7/close', {
      method: 'POST',
    });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({
      error: { status: 'ABORTED', reason: 'VERSION_CONFLICT', domain: 'app' },
    });

    const relink = await request(createApp(), '/api/orders/relink', {
      method: 'POST',
    });
    expect(relink.status).toBe(400);
    expect(await relink.json()).toMatchObject({
      error: {
        status: 'INVALID_ARGUMENT',
        reason: 'RELATION_TARGET_NOT_FOUND',
        domain: 'app',
        fieldViolations: [
          {
            field: 'values.customer',
            reason: 'RELATION_TARGET_NOT_FOUND',
          },
        ],
        metadata: {
          path: ['values', 'customer'],
          details: { relation: 'customer' },
        },
      },
    });
    const broken = await request(createApp(), '/api/orders/broken', {
      method: 'POST',
    });
    const body = JSON.stringify(await broken.json());
    expect(broken.status).toBe(500);
    expect(body).toContain('INTERNAL_ERROR');
    expect(body).not.toContain('secret');
  });

  it('renders recognized errors from a router mounted on a bare Hono and rethrows the rest', async () => {
    const router = new Hono();
    router.onError(apiErrorHandler);
    router.get('/missing', () => {
      throw new RepositoryError('RECORD_NOT_FOUND', 'No such order.');
    });
    router.get('/crash', () => {
      throw new Error('boom');
    });
    const outer = new Hono();
    outer.onError((_error, context) => context.text('outer', 500));
    outer.route('/', router);

    const missing = await outer.request('/missing');
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      error: { reason: 'RECORD_NOT_FOUND' },
    });
    expect(await (await outer.request('/crash')).text()).toBe('outer');
  });
});

function routesOf(
  register: (router: Hono) => void,
): ReturnType<typeof defineApiRoutes<Application>> {
  return defineApiRoutes(() => {
    const router = new Hono();
    register(router);
    return router;
  });
}

function createBareApp(): Application {
  return new Application({
    config,
    paths: createAppPaths({ rootDir: '/test/app' }),
  });
}

const ok = (context: Context): Response => context.json({ data: true });

describe('duplicate API routes', () => {
  it('fails start when two contributions register the same method and path', async () => {
    const app = createBareApp();
    app.addRoutes(
      routesOf((router) => router.post('/x/y', ok)),
      { owner: '@nocobase/app-plugin-first' },
    );
    app.addRoutes(
      routesOf((router) => router.post('/x/y', ok)),
      { owner: '@nocobase/app-plugin-second' },
    );

    await expect(app.start()).rejects.toThrow(
      'Duplicate API route: POST /api/x/y from @nocobase/app-plugin-first and POST /api/x/y from @nocobase/app-plugin-second',
    );
  });

  it('names a plugin by its package name and an unlabelled contribution by its position', async () => {
    const app = createBareApp();
    app.addRoutes(routesOf((router) => router.get('/healthz', ok)));
    app.addServerPlugins({
      appPackageName: '@nocobase/app-test',
      plugins: [
        defineServerPlugin({
          baseDir: import.meta.dirname,
          packageName: '@nocobase/app-plugin-health',
          routes: [routesOf((router) => router.get('/healthz', ok))],
        }),
      ].map((definition) => ({
        definition,
        metadata: {
          packageName: definition.packageName,
          version: 'test',
          rootDir: '/test/plugins/health',
          jobLocations: [],
        },
      })),
    });

    await expect(app.start()).rejects.toThrow(
      'GET /api/healthz from route contribution #1 and GET /api/healthz from @nocobase/app-plugin-health',
    );
  });

  it('treats parameter names as irrelevant and an ALL route as every method', async () => {
    const renamed = createBareApp();
    renamed.addRoutes(routesOf((router) => router.get('/a/:id', ok)));
    renamed.addRoutes(routesOf((router) => router.get('/a/:orderId', ok)));
    await expect(renamed.start()).rejects.toThrow(
      'GET /api/a/:id from route contribution #1 and GET /api/a/:orderId from route contribution #2',
    );

    const all = createBareApp();
    all.addRoutes(routesOf((router) => router.delete('/b', ok)));
    all.addRoutes(routesOf((router) => router.all('/b', ok)));
    await expect(all.start()).rejects.toThrow('Duplicate API route');
  });

  it('fails start when one router registers the same handler route twice', async () => {
    const app = createBareApp();
    app.addRoutes(
      routesOf((router) => {
        router.get('/twice', ok);
        router.get('/twice', ok);
      }),
      { owner: 'app' },
    );

    await expect(app.start()).rejects.toThrow(
      'GET /api/twice from app and GET /api/twice from app',
    );
  });

  it('accepts the same path under different methods, a parameter beside a fixed segment, middleware and handler chains', async () => {
    const app = createBareApp();
    const guard = async (_context: Context, next: Next): Promise<void> => {
      await next();
    };
    app.addRoutes(
      routesOf((router) => {
        router.use('*', guard);
        router.use('/x/*', guard);
        router.get('/x/y', guard, ok);
        router.post(
          '/apps/:appId/deploy',
          guard,
          validator('json', (value) => parseApiInput(deployInput, value)),
          ok,
        );
        router.get('/users/findMany', ok);
      }),
    );
    app.addRoutes(
      routesOf((router) => {
        router.use('*', guard);
        router.use('/x/*', guard);
        router.post('/x/y', guard, ok);
        router.get('/users/:userId', ok);
        router.route('/nested', new Hono().get('/z', ok));
      }),
    );

    await app.start();
    expect((await request(app, '/api/x/y', { method: 'POST' })).status).toBe(
      200,
    );
    expect((await request(app, '/api/users/7')).status).toBe(200);
    expect((await request(app, '/api/nested/z')).status).toBe(200);
  });

  it('fails start when a data endpoint collides with a hand-written route', async () => {
    const app = createBareApp();
    app.container.instance(databaseManagerToken, {
      repository: () => ({}),
    } as unknown as DatabaseManager);
    app.addRoutes(
      defineRepositoryApiRoutes({
        principal: () => undefined,
        repositories: [
          {
            name: 'users',
            policy: () => ({ read: true }),
            actions: { findMany: {} },
          },
        ],
      }),
      { owner: 'the users exposure' },
    );
    app.addRoutes(
      routesOf((router) => router.post('/users/findMany', ok)),
      { owner: '@nocobase/app-plugin-users' },
    );

    await expect(app.start()).rejects.toThrow(
      'POST /api/users/findMany from the users exposure and POST /api/users/findMany from @nocobase/app-plugin-users',
    );
  });
});

function resolvedPlugins(
  plugins: Record<string, readonly AppApiRouteContribution<Application>[]>,
): ResolvedAppServerPlugins {
  return {
    appPackageName: '@nocobase/app-test',
    plugins: Object.entries(plugins).map(([packageName, routes]) => ({
      definition: defineServerPlugin({
        baseDir: import.meta.dirname,
        packageName,
        routes,
      }),
      metadata: {
        packageName,
        version: 'test',
        rootDir: `/test/plugins/${packageName}`,
        jobLocations: [],
      },
    })),
  };
}

/** An application composed the way a runtime definition composes it: plugins, its own routes and its overrides. */
function createComposedApp(options: {
  readonly plugins: Record<
    string,
    readonly AppApiRouteContribution<Application>[]
  >;
  readonly routes?: readonly AppApiRouteContribution<Application>[];
  readonly apiRouteOverrides: readonly AppApiRouteContribution<Application>[];
}): Application {
  const app = createBareApp();
  app.addRuntimeContributions({
    plugins: resolvedPlugins(options.plugins),
    serviceProviders: [],
    routes: options.routes ?? [],
    apiRouteOverrides: options.apiRouteOverrides,
  });
  return app;
}

class PluginDomainError extends Error {}
class OverrideDomainError extends Error {}

/** Shaped like a plugin router: a router-level guard, a fixed segment before a parameter, its own error mapping. */
const usersPluginRoutes = routesOf((router) => {
  router.onError((error, context) =>
    error instanceof PluginDomainError
      ? context.json({ mappedBy: 'plugin' }, 409)
      : apiErrorHandler(error, context),
  );
  router.use('*', async (context, next) => {
    context.header('x-plugin-guard', 'ran');
    await next();
  });
  router.get('/users/options', (context) =>
    context.json({ data: 'plugin options' }),
  );
  router.get(
    '/users/:userId',
    async (_context, next) => {
      await next();
    },
    (context) => context.json({ data: 'plugin user' }),
  );
  router.get('/users/:userId/roles', () => {
    throw new PluginDomainError('no roles');
  });
  // Registered after the parameter route: answering /users/7 instead of the override would mean the override was
  // mounted after the plugin's routes rather than in place of its endpoint.
  router.get('/users/*', (context) =>
    context.json({ data: 'plugin fallback' }),
  );
});

const userOverride = routesOf((router) => {
  router.onError((error, context) =>
    error instanceof OverrideDomainError
      ? context.json({ mappedBy: 'override' }, 422)
      : apiErrorHandler(error, context),
  );
  router.get(
    '/users/:id',
    async (context, next) => {
      context.header('x-override-guard', 'ran');
      await next();
    },
    (context) => {
      if (context.req.param('id') === 'broken') {
        throw new OverrideDomainError('broken');
      }
      return context.json({ data: `override user ${context.req.param('id')}` });
    },
  );
});

describe('API route overrides', () => {
  it('replace a plugin endpoint in place, keeping the routes registered around it and both routers’ error handling', async () => {
    const app = createComposedApp({
      plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
      apiRouteOverrides: [userOverride],
    });
    await app.start();

    const user = await request(app, '/api/users/7');
    expect(await user.json()).toEqual({ data: 'override user 7' });
    // The plugin's router-level middleware still runs ahead of the override, then the override's inline guard.
    expect(user.headers.get('x-plugin-guard')).toBe('ran');
    expect(user.headers.get('x-override-guard')).toBe('ran');
    // The fixed segment registered before the parameter route is still answered by its own handler.
    expect(await (await request(app, '/api/users/options')).json()).toEqual({
      data: 'plugin options',
    });
    expect(await (await request(app, '/api/users/7/x/y')).json()).toEqual({
      data: 'plugin fallback',
    });

    const pluginError = await request(app, '/api/users/7/roles');
    expect(pluginError.status).toBe(409);
    expect(await pluginError.json()).toEqual({ mappedBy: 'plugin' });
    const overrideError = await request(app, '/api/users/broken');
    expect(overrideError.status).toBe(422);
    expect(await overrideError.json()).toEqual({ mappedBy: 'override' });

    expect(app.overriddenApiRoutes).toEqual([
      {
        method: 'GET',
        path: '/users/:id',
        owner: '@nocobase/app-test',
        provider: '@nocobase/app-plugin-users',
      },
    ]);
  });

  it('list nothing before start or when the application overrides nothing', async () => {
    const app = createComposedApp({
      plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
      apiRouteOverrides: [],
    });
    expect(app.overriddenApiRoutes).toEqual([]);
    await app.start();
    expect(app.overriddenApiRoutes).toEqual([]);
    expect(await (await request(app, '/api/users/7')).json()).toEqual({
      data: 'plugin user',
    });
  });

  it.each([
    [
      'a use()',
      routesOf((router) => {
        router.use('*', async (_context, next) => {
          await next();
        });
        router.get('/users/:userId', ok);
      }),
      'API route override from @nocobase/app-test registers ALL /api/*, which is not one of its endpoints. An override registers one endpoint per route with all of its middleware inline',
    ],
    [
      'middleware on another path',
      routesOf((router) => {
        router.get('/users/options', async (_context, next) => {
          await next();
        });
        router.get('/users/:userId', ok);
      }),
      'registers GET /api/users/options, which is not one of its endpoints',
    ],
    [
      'a wildcard all()',
      routesOf((router) => router.all('*', ok)),
      'API route override ALL /api/* from @nocobase/app-test answers every method',
    ],
    [
      'no endpoint',
      routesOf(() => undefined),
      'API route override from @nocobase/app-test registers no endpoint',
    ],
  ])(
    'fail start on an override router with %s',
    async (_case, override, message) => {
      const app = createComposedApp({
        plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
        apiRouteOverrides: [override],
      });

      await expect(app.start()).rejects.toThrow(message);
    },
  );

  it('fail start naming the override when its router cannot be built, keeping the error as the cause', async () => {
    const missing = new Error(
      'Service "@nocobase/app/authentication" is not registered.',
    );
    const app = createComposedApp({
      plugins: {},
      apiRouteOverrides: [
        userOverride,
        defineApiRoutes(() => {
          throw missing;
        }),
      ],
    });

    const failure = await app.start().then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toBe(
      'API route override #2 of 2 from @nocobase/app-test could not build its router: Service "@nocobase/app/authentication" is not registered. This most likely means the plugin whose route it overrides is not registered in this application. An application started with a reduced plugin list must also leave that plugin\'s overrides out of apiRouteOverrides.',
    );
    expect((failure as Error).cause).toBe(missing);
  });

  it('fail start when an endpoint overrides nothing', async () => {
    const app = createComposedApp({
      plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
      apiRouteOverrides: [routesOf((router) => router.post('/users/:id', ok))],
    });

    await expect(app.start()).rejects.toThrow(
      'API route override POST /api/users/:id from @nocobase/app-test overrides nothing: no route answers POST /api/users/:id.',
    );
  });

  it('fail start when an endpoint targets one of the application’s own routes', async () => {
    const app = createComposedApp({
      plugins: {},
      routes: [routesOf((router) => router.get('/reports/:reportId', ok))],
      apiRouteOverrides: [routesOf((router) => router.get('/reports/:id', ok))],
    });

    await expect(app.start()).rejects.toThrow(
      "targets GET /api/reports/:reportId from @nocobase/app-test, one of the application's own routes",
    );
  });

  it('replace a framework route', async () => {
    const app = createComposedApp({
      plugins: {},
      apiRouteOverrides: [
        routesOf((router) =>
          router.get('/swagger', (context) => context.json({ data: 'ours' })),
        ),
      ],
    });
    await app.start();

    expect(await (await request(app, '/api/swagger')).json()).toEqual({
      data: 'ours',
    });
    expect(app.overriddenApiRoutes).toEqual([
      {
        method: 'GET',
        path: '/swagger',
        owner: '@nocobase/app-test',
        provider: '@nocobase/app-server',
      },
    ]);
  });

  it('take a single path from a catch-all route, ahead of its inline middleware', async () => {
    const app = createComposedApp({
      plugins: {
        '@nocobase/app-plugin-authentication': [
          routesOf((router) =>
            router.on(
              ['GET', 'POST'],
              '/auth/*',
              async (context, next) => {
                context.header('x-catch-all-guard', 'ran');
                await next();
              },
              (context) => context.json({ data: 'catch-all' }),
            ),
          ),
        ],
      },
      apiRouteOverrides: [
        routesOf((router) =>
          router.post('/auth/sign-up/email', (context) =>
            context.json({ data: 'ours' }),
          ),
        ),
      ],
    });
    await app.start();

    const ours = await request(app, '/api/auth/sign-up/email', {
      method: 'POST',
    });
    expect(await ours.json()).toEqual({ data: 'ours' });
    expect(ours.headers.get('x-catch-all-guard')).toBeNull();
    // Another method on the same path, and every other path, still reach the catch-all.
    for (const [path, method] of [
      ['/api/auth/sign-up/email', 'GET'],
      ['/api/auth/sign-in/email', 'POST'],
    ]) {
      const response = await request(app, path, { method });
      expect(await response.json()).toEqual({ data: 'catch-all' });
      expect(response.headers.get('x-catch-all-guard')).toBe('ran');
    }
    expect(app.overriddenApiRoutes).toEqual([
      {
        method: 'POST',
        path: '/auth/sign-up/email',
        owner: '@nocobase/app-test',
        provider: '@nocobase/app-plugin-authentication',
      },
    ]);
  });

  it('fail start when another route answers the path before any catch-all', async () => {
    const app = createComposedApp({
      plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
      apiRouteOverrides: [routesOf((router) => router.get('/users/me', ok))],
    });

    await expect(app.start()).rejects.toThrow(
      'API route override GET /api/users/me from @nocobase/app-test overrides nothing: GET /api/users/me is answered by GET /api/users/:userId from @nocobase/app-plugin-users, a route with another path.',
    );
  });

  it('fail start when two overrides replace the same endpoint', async () => {
    const app = createComposedApp({
      plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
      apiRouteOverrides: [userOverride, userOverride],
    });

    await expect(app.start()).rejects.toThrow(
      'GET /api/users/:userId from @nocobase/app-plugin-users is overridden twice',
    );
  });

  it('leave an ordinary duplicate an error that points to plugin eject', async () => {
    const app = createComposedApp({
      plugins: { '@nocobase/app-plugin-users': [usersPluginRoutes] },
      routes: [routesOf((router) => router.get('/users/:id', ok))],
      apiRouteOverrides: [],
    });

    await expect(app.start()).rejects.toThrow(
      /Duplicate API route: .*To change a plugin's route, take it over with `nocobase plugin eject <package> <operationId>`/,
    );
  });
});
