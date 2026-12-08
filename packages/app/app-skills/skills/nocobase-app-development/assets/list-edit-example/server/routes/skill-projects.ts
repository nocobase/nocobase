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
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import { skillProjectExportsToken } from '../providers/skill-project-exports.js';
import { SkillProjectsService } from '../providers/skill-projects.js';

// The enumerated values the client shows through StatusBadge; keep both lists in step.
const Status = z.enum(['planning', 'active', 'done']);
const DateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);
const Project = z.object({
  id: z.string(),
  name: z.string(),
  status: Status,
  dueDate: DateOnly.nullable(),
  description: z.string().nullable(),
});
const Input = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status: Status.optional(),
  dueDate: DateOnly.nullable().optional(),
  description: z
    .string()
    .trim()
    .max(2000)
    .transform((value) => value || null)
    .nullable()
    .optional(),
});
const Settings = z.object({
  defaultStatus: Status,
  exportPrefix: z.string(),
});
// Each settings card sends only its own fields.
const SettingsInput = z
  .strictObject({
    defaultStatus: Status,
    exportPrefix: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]{1,40}$/u),
  })
  .partial();
const ProjectExport = z.object({
  id: z.string(),
  status: z.enum(['queued', 'running', 'completed', 'failed']),
  processed: z.number().int(),
  total: z.number().int().nullable(),
  fileName: z.string().nullable(),
  createdAt: z.string(),
});
const ExportParams = z.object({
  id: z.string().uuid(),
  exportId: z.string().uuid(),
});
const Params = z.object({ id: z.string().uuid() });
const ListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: Status.optional(),
  sort: z.enum(['name', 'dueDate']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
});
const Header = z.object({ 'idempotency-key': z.string() });
const access = {
  resource: { type: 'page', id: 'skill-projects' },
  action: 'access',
} as const;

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
  router.use(
    '*',
    app.container.resolve(authenticationToken).required({ scopedKeys: false }),
    app.container.resolve(authorizationToken).middleware(),
    async (c, next) => {
      await c.get('authz').require(access);
      await next();
    },
  );
  router.get(
    '/',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsList',
      summary: 'List projects',
      description:
        'Requires skill-projects page access. Returns at most 100 records whose name contains `q` and whose status equals `status`, ordered by ascending ID or by `sort` (`name` or `dueDate`) and `order`, with the matching total.',
      responses: { 200: listResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => c.json(await service.list(c.req.valid('query'))),
  );
  router.get(
    '/summary',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsSummary',
      summary: 'Count projects',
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
    '/settings',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsSettingsGet',
      summary: 'Read the project settings',
      description:
        'Requires skill-projects page access. Returns the defaults before the first save.',
      responses: { 200: dataResponse(Settings), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.settings() }),
  );
  router.patch(
    '/settings',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsSettingsUpdate',
      summary: 'Update the project settings',
      description:
        'Requires page access and an Idempotency-Key. Saves only the fields sent, so each settings card saves on its own.',
      responses: { 200: dataResponse(Settings), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', SettingsInput),
    async (c) => {
      const result = await executeIdempotentMutation({
        connection,
        key: c.req.valid('header')['idempotency-key'],
        principal: `${app.appName}:${c.get('auth')!.user.id}`,
        operation: 'skillProjects/settings/update',
        input: c.req.valid('json'),
        authorize: async () => {
          await c.get('authz').require(access);
        },
        authorizeReplay: async () => {
          await c.get('authz').require(access);
        },
        execute: (transaction) =>
          new SkillProjectsService(transaction).saveSettings(
            c.req.valid('json'),
          ),
      });
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/:id',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsGet',
      summary: 'Read a project',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    async (c) => c.json({ data: await service.get(c.req.valid('param').id) }),
  );
  router.post(
    '/',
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
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsUpdate',
      summary: 'Update a project',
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
  router.get(
    '/:id/exports',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsExportsList',
      summary: "List a project's exports",
      description:
        'Requires skill-projects page access. Returns the latest five exports, newest first, without their files.',
      responses: {
        200: dataResponse(z.array(ProjectExport)),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', Params),
    async (c) =>
      c.json({ data: await service.listExports(c.req.valid('param').id) }),
  );
  router.post(
    '/:id/exports',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsExportsCreate',
      summary: 'Export a project',
      description:
        'Requires page access and an Idempotency-Key. Records a queued export and starts its background job; read the export list for its progress.',
      responses: { 200: dataResponse(ProjectExport), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    async (c) => {
      const id = c.req.valid('param').id;
      const result = await executeIdempotentMutation({
        connection,
        key: c.req.valid('header')['idempotency-key'],
        principal: `${app.appName}:${c.get('auth')!.user.id}`,
        operation: `skillProjects/${id}/export`,
        input: { id },
        authorize: async () => {
          await c.get('authz').require(access);
        },
        authorizeReplay: async () => {
          await c.get('authz').require(access);
        },
        execute: (transaction) =>
          new SkillProjectsService(transaction).createExport(id),
      });
      // The job starts once the record is committed; a replay finds it already started.
      if (!result.replayed)
        await app.container
          .resolve(skillProjectExportsToken)
          .enqueue(result.data.id);
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/:id/exports/:exportId/file',
    describeRoute({
      tags: ['Examples'],
      operationId: 'skillProjectsExportsFile',
      summary: "Download an export's file",
      description:
        'Requires skill-projects page access. Answers the CSV file of a completed export as an attachment.',
      responses: {
        200: { description: 'The CSV file.', content: { 'text/csv': {} } },
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ExportParams),
    async (c) => {
      const { id, exportId } = c.req.valid('param');
      const file = await service.exportFile(id, exportId);
      return c.body(file.content, 200, {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${file.fileName}"`,
      });
    },
  );
  return new Hono().route('/skillProjects', router);
});
