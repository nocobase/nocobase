import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import { databaseManagerToken } from '@nocobase/db';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiErrorResponse,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type Context, type Next } from 'hono';
import { z } from 'zod';
import { SkillProjectsService } from '../providers/skill-projects.js';

const Project = z.object({ id: z.string(), name: z.string() });
const Input = z.strictObject({ name: z.string().trim().min(1).max(100) });
const Params = z.object({ id: z.string().uuid() });
const ListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  sort: z.literal('name').optional(),
  order: z.enum(['asc', 'desc']).optional(),
});
const Header = z.object({ 'idempotency-key': z.string() });
const access = {
  resource: { type: 'page', id: 'skill-projects' },
  action: 'access',
} as const;
const agentReadSecurity = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];
const agentReadAction = 'skillProjects/read';

// The page grant manages this learning dataset; no role receives it automatically.
export const skillProjectsRoutes = defineApiRoutes(async (app: Application) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);
  if (!app.container.has(databaseManagerToken)) {
    router.all('*', describeRoute({ hide: true }), (c) =>
      apiErrorHandler(
        new ApiError({
          status: 'UNAVAILABLE',
          reason: 'DATABASE_UNAVAILABLE',
          domain: 'examples',
          message: 'The database is unavailable.',
        }),
        c,
      ),
    );
    return new Hono().route('/skillProjects', router);
  }
  const connection = app.container.resolve(databaseManagerToken).connection();
  const service = new SkillProjectsService(connection);
  const auth = app.container.resolve(authenticationToken);
  const read = auth.required({ scopedKeys: true });
  const write = auth.required({ scopedKeys: false });
  const authorize = [
    app.container.resolve(authorizationToken).middleware(),
    async (c: Context<AuthEnv & AuthorizationEnv>, next: Next) => {
      await c.get('authz').require(access);
      await next();
    },
  ] as const;
  router.get(
    '/',
    read,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsList',
      summary: 'List projects',
      security: agentReadSecurity,
      ...cliRoute({ command: 'projects:list', action: agentReadAction }),
      description:
        'Requires skill-projects page access. Returns at most 100 records whose name contains `q`, ordered by ascending ID or by `sort=name` and `order`, with the matching total.',
      responses: { 200: listResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => c.json(await service.list(c.req.valid('query'))),
  );
  router.get(
    '/summary',
    write,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsSummary',
      summary: 'Count projects',
      'x-agent-read-opt-out':
        'The dashboard uses this count. The agent can read the same total from the project list.',
      ...cliRoute({ command: 'projects:summary' }),
      description:
        'Requires skill-projects page access. Returns the total number of projects regardless of any list search.',
      responses: {
        200: dataResponse(z.object({ total: z.number().int() })),
        ...apiErrorResponses,
      },
    }),
    async (c) => c.json({ data: await service.summary() }),
  );
  router.get(
    '/:id',
    read,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsGet',
      summary: 'Read a project',
      security: agentReadSecurity,
      ...cliRoute({ command: 'projects:get', action: agentReadAction }),
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    async (c) => c.json({ data: await service.get(c.req.valid('param').id) }),
  );
  router.post(
    '/',
    write,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsCreate',
      summary: 'Create a project',
      description:
        'Requires page access and an Idempotency-Key. Commits the record and receipt atomically.',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', Input),
    async (c) => {
      const result = await executeIdempotentMutation({
        connection,
        key: c.req.valid('header')['idempotency-key'],
        principal: `${app.appName}:${c.get('auth')!.user.id}`,
        operation: 'skillProjects/create',
        input: c.req.valid('json'),
        authorize: async () => {
          await c.get('authz').require(access);
        },
        authorizeReplay: async () => {
          await c.get('authz').require(access);
        },
        execute: (transaction) =>
          new SkillProjectsService(transaction).save(c.req.valid('json')),
      });
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.patch(
    '/:id',
    write,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsUpdate',
      summary: 'Rename a project',
      description:
        'Requires page access and an Idempotency-Key. Commits the record and receipt atomically. A missing-record outcome is also recorded to fence delayed attempts with the same key.',
      responses: {
        200: dataResponse(Project),
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'PROJECT_UPDATE_NOT_APPLIED confirms a terminal receipt without an update. PROJECT_UPDATE_COMMITTED_RECORD_MISSING confirms a saved receipt whose project has since been removed.',
        ),
      },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    apiValidator('json', Input),
    async (c) => {
      const id = c.req.valid('param').id;
      const result = await executeIdempotentMutation({
        connection,
        key: c.req.valid('header')['idempotency-key'],
        principal: `${app.appName}:${c.get('auth')!.user.id}`,
        operation: `skillProjects/${id}/update`,
        input: c.req.valid('json'),
        authorize: async () => {
          await c.get('authz').require(access);
        },
        authorizeReplay: async () => {
          // The page grant controls this entire dataset, including its receipts.
          // Current row existence is checked after resolving the original outcome.
          await c.get('authz').require(access);
        },
        execute: async (transaction) => {
          try {
            return await new SkillProjectsService(transaction).save(
              c.req.valid('json'),
              id,
            );
          } catch (error) {
            if (
              !(error instanceof ApiError) ||
              error.reason !== 'PROJECT_NOT_FOUND'
            )
              throw error;
            // Commit the negative result under the same unique receipt claim.
            // A delayed original attempt can now only replay this outcome.
            return { notApplied: true as const };
          }
        },
      });
      c.header('Idempotency-Replayed', String(result.replayed));
      if ('notApplied' in result.data) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'PROJECT_UPDATE_NOT_APPLIED',
          domain: 'examples',
          message:
            'The project was removed before this update could be applied.',
        });
      }
      try {
        await service.get(id);
      } catch (error) {
        if (
          !(error instanceof ApiError) ||
          error.reason !== 'PROJECT_NOT_FOUND'
        )
          throw error;
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'PROJECT_UPDATE_COMMITTED_RECORD_MISSING',
          domain: 'examples',
          message:
            'The update committed, but the project has since been removed.',
        });
      }
      return c.json({ data: result.data });
    },
  );
  router.delete(
    '/:id',
    write,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsDelete',
      summary: 'Delete a project',
      description:
        'Requires page access and an Idempotency-Key. Commits the deletion and receipt atomically; retrying the same key after a lost response replays the original result. A missing project returns 404 and records nothing.',
      responses: {
        200: dataResponse(z.object({ id: z.string() })),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    async (c) => {
      const id = c.req.valid('param').id;
      const result = await executeIdempotentMutation({
        connection,
        key: c.req.valid('header')['idempotency-key'],
        principal: `${app.appName}:${c.get('auth')!.user.id}`,
        operation: `skillProjects/${id}/delete`,
        input: { id },
        authorize: async () => {
          await c.get('authz').require(access);
        },
        authorizeReplay: async () => {
          await c.get('authz').require(access);
        },
        execute: (transaction) =>
          new SkillProjectsService(transaction).remove(id),
      });
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  return new Hono().route('/skillProjects', router);
});
