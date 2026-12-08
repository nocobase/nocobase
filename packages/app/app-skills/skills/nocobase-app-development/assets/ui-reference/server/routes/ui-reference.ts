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
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { uiReferenceExportsToken } from '../providers/ui-reference-exports.js';
import { UiReferenceService } from '../providers/ui-reference.js';

// The enumerated values the client shows through StatusBadge; keep both lists in step.
const Status = z.enum(['planning', 'active', 'done']);
const DateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);
const Project = z.object({
  id: z.string(),
  name: z.string(),
  status: Status,
  owner: z.string().nullable(),
  dueDate: DateOnly.nullable(),
  amount: z.number().nullable(),
  description: z.string().nullable(),
});
// Empty optional text is stored as null.
const OptionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()
    .optional();
const Input = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status: Status.optional(),
  owner: OptionalText(100),
  dueDate: DateOnly.nullable().optional(),
  amount: z
    .number()
    .min(0)
    .max(9_999_999_999.99)
    // Cents, so at most two decimal places; floating point keeps a little noise.
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
      message: 'Use at most two decimal places.',
    })
    .nullable()
    .optional(),
  description: OptionalText(2000),
});
const Settings = z.object({ defaultStatus: Status, exportPrefix: z.string() });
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
const Attachment = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number().int(),
  createdAt: z.string(),
});
const ProjectExport = z.object({
  id: z.string(),
  projectId: z.string(),
  status: z.enum(['queued', 'running', 'completed', 'failed']),
  processed: z.number().int(),
  total: z.number().int().nullable(),
  createdAt: z.string(),
});
const Params = z.object({ id: z.string().uuid() });
const FileParams = z.object({
  id: z.string().uuid(),
  attachmentId: z.string().uuid(),
});
const ListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: Status.optional(),
  sort: z.enum(['name', 'dueDate', 'amount']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
});
const Header = z.object({ 'idempotency-key': z.string() });
const access = {
  resource: { type: 'page', id: 'ui-reference' },
  action: 'access',
} as const;

// The page grant manages this reference dataset; no role receives it automatically.
export const uiReferenceRoutes = defineApiRoutes(async (app: Application) => {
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
    return new Hono().route('/uiReferenceProjects', router);
  }
  const connection = app.container.resolve(databaseManagerToken).connection();
  const service = new UiReferenceService(connection);
  router.use(
    '*',
    app.container.resolve(authenticationToken).required({ scopedKeys: false }),
    app.container.resolve(authorizationToken).middleware(),
    async (c, next) => {
      await c.get('authz').require(access);
      await next();
    },
  );
  /** One idempotent write under the caller's key: a retry after a lost response replays the first result. */
  const mutate = <T>(
    c: Context<AuthEnv & AuthorizationEnv>,
    operation: string,
    input: unknown,
    execute: (service: UiReferenceService) => Promise<T>,
  ) =>
    executeIdempotentMutation({
      connection,
      key: c.req.header('idempotency-key')!,
      principal: `${app.appName}:${c.get('auth')!.user.id}`,
      operation,
      input,
      authorize: async () => {
        await c.get('authz').require(access);
      },
      authorizeReplay: async () => {
        await c.get('authz').require(access);
      },
      execute: (transaction) => execute(new UiReferenceService(transaction)),
    });
  router.get(
    '/',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsList',
      summary: 'List projects',
      description:
        'Requires ui-reference page access. Returns at most 100 projects whose name contains `q` and whose status equals `status`, ordered by ID or by `sort` (`name`, `dueDate` or `amount`) and `order`, with the matching total.',
      responses: { 200: listResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => c.json(await service.list(c.req.valid('query'))),
  );
  router.get(
    '/settings',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceSettingsGet',
      summary: 'Read the project settings',
      description:
        'Requires ui-reference page access. Returns the defaults before the first save.',
      responses: { 200: dataResponse(Settings), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.settings() }),
  );
  router.patch(
    '/settings',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceSettingsUpdate',
      summary: 'Update the project settings',
      description:
        'Requires page access and an Idempotency-Key. Saves only the fields sent, so each settings card saves on its own.',
      responses: { 200: dataResponse(Settings), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', SettingsInput),
    async (c) => {
      const input = c.req.valid('json');
      const result = await mutate(c, 'uiReference/settings', input, (s) =>
        s.saveSettings(input),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/:id',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsGet',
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
      operationId: 'uiReferenceProjectsCreate',
      summary: 'Create a project',
      description:
        'Requires page access and an Idempotency-Key. A project without a status starts at the settings default.',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', Input),
    async (c) => {
      const input = c.req.valid('json');
      const result = await mutate(c, 'uiReference/create', input, (s) =>
        s.save(input),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.patch(
    '/:id',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsUpdate',
      summary: 'Update a project',
      description: 'Requires page access and an Idempotency-Key.',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    apiValidator('json', Input),
    async (c) => {
      const id = c.req.valid('param').id;
      const input = c.req.valid('json');
      const result = await mutate(c, `uiReference/${id}/update`, input, (s) =>
        s.save(input, id),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/:id/attachments',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceAttachmentsList',
      summary: "List a project's files",
      description:
        'Requires ui-reference page access. Returns the files newest first, without their contents.',
      responses: {
        200: dataResponse(z.array(Attachment)),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', Params),
    async (c) =>
      c.json({ data: await service.listAttachments(c.req.valid('param').id) }),
  );
  router.get(
    '/:id/attachments/:attachmentId/file',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceAttachmentsFile',
      summary: 'Download a file',
      description:
        'Requires ui-reference page access. Answers the file as an attachment.',
      responses: {
        200: { description: 'The file.', content: { 'text/plain': {} } },
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', FileParams),
    async (c) => {
      const { id, attachmentId } = c.req.valid('param');
      const file = await service.attachmentFile(id, attachmentId);
      return c.body(file.content, 200, {
        'content-type': file.name.endsWith('.csv')
          ? 'text/csv; charset=utf-8'
          : 'text/plain; charset=utf-8',
        'content-disposition': `attachment; filename="${encodeURIComponent(file.name)}"`,
      });
    },
  );
  router.get(
    '/:id/exports',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceExportsList',
      summary: "List a project's exports",
      description:
        'Requires ui-reference page access. Returns the latest five exports, newest first.',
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
      operationId: 'uiReferenceExportsCreate',
      summary: 'Export a project',
      description:
        "Requires page access and an Idempotency-Key. Records a queued export and starts its background job; the CSV file joins the project's files when it completes.",
      responses: { 200: dataResponse(ProjectExport), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    async (c) => {
      const id = c.req.valid('param').id;
      const result = await mutate(c, `uiReference/${id}/export`, { id }, (s) =>
        s.createExport(id),
      );
      // The job starts once the record is committed; a replay finds it already started.
      if (!result.replayed)
        await app.container
          .resolve(uiReferenceExportsToken)
          .enqueue(result.data.id);
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  return new Hono().route('/uiReferenceProjects', router);
});
