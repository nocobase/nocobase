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
import {
  MAX_BUDGET_LINES,
  UiReferenceService,
} from '../providers/ui-reference.js';
import { UiReferenceTaskService } from '../providers/ui-reference-tasks.js';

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
// Quantities and prices in cents: at most two decimal places.
const Cents = (max: number) =>
  z
    .number()
    .min(0)
    .max(max)
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
      message: 'Use at most two decimal places.',
    });
const BudgetLine = z.object({
  id: z.string(),
  item: z.string(),
  quantity: z.number(),
  unitPrice: z.number(),
});
const Budget = z.object({
  project: Project,
  lines: z.array(BudgetLine),
  total: z.number(),
});
const BudgetInput = z.strictObject({
  lines: z
    .array(
      z.strictObject({
        item: z.string().trim().min(1).max(200),
        quantity: Cents(999_999).refine((value) => value > 0, {
          message: 'Use a quantity above zero.',
        }),
        unitPrice: Cents(9_999_999.99),
      }),
    )
    .max(MAX_BUDGET_LINES),
});
// One field for every selected project: a status, or an owner (empty clears it).
const BatchInput = z.strictObject({
  ids: z.array(z.string().uuid()).min(1).max(100),
  values: z.union([
    z.strictObject({ status: Status }),
    z.strictObject({ owner: OptionalText(100).transform((v) => v ?? null) }),
  ]),
});
const BatchResult = z.object({
  updated: z.number().int(),
  missing: z.array(z.string()),
});
const Overview = z.object({
  projects: z.array(
    z.object({ status: z.string(), count: z.number(), amount: z.number() }),
  ),
  tasks: z.array(z.object({ status: z.string(), count: z.number() })),
  dueNext: z.array(Project),
});
const Draft = z
  .object({
    step: z.number().int(),
    values: z.record(z.string(), z.unknown()),
    updatedAt: z.string(),
  })
  .nullable();
// A draft keeps whatever the wizard holds, complete or not; only its size is bounded.
const DraftInput = z.strictObject({
  step: z.number().int().min(0).max(3),
  values: z
    .record(z.string(), z.union([z.string().max(2000), z.null()]))
    .refine((values) => Object.keys(values).length <= 20),
});
const TaskStatus = z.enum(['open', 'inProgress', 'blocked', 'done']);
const Task = z.object({
  id: z.string(),
  projectId: z.string(),
  projectName: z.string().nullable(),
  title: z.string(),
  status: TaskStatus,
  assignee: z.string().nullable(),
  dueDate: DateOnly.nullable(),
  notes: z.string().nullable(),
  updatedAt: z.string(),
});
const TaskInput = z.strictObject({
  title: z.string().trim().min(1).max(200),
  projectId: z.string().uuid(),
  status: TaskStatus.optional(),
  assignee: OptionalText(100),
  dueDate: DateOnly.nullable().optional(),
  notes: OptionalText(2000),
});
const TaskListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: TaskStatus.optional(),
});
const TaskStatusInput = z.strictObject({ status: TaskStatus });
const access = {
  resource: { type: 'page', id: 'ui-reference' },
  action: 'access',
} as const;

// The page grant manages this reference dataset; no role receives it automatically.
export const uiReferenceRoutes = defineApiRoutes(async (app: Application) => {
  // Projects and their tasks are two resources behind the same page grant.
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  const tasks = new Hono<AuthEnv & AuthorizationEnv>();
  const mount = () =>
    new Hono()
      .route('/uiReferenceProjects', router)
      .route('/uiReferenceTasks', tasks);
  for (const resource of [router, tasks]) resource.onError(apiErrorHandler);
  if (!app.container.has(databaseManagerToken)) {
    for (const resource of [router, tasks])
      resource.all('*', describeRoute({ hide: true }), (c) =>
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
    return mount();
  }
  const connection = app.container.resolve(databaseManagerToken).connection();
  const service = new UiReferenceService(connection);
  const taskService = new UiReferenceTaskService(connection);
  for (const resource of [router, tasks])
    resource.use(
      '*',
      app.container
        .resolve(authenticationToken)
        .required({ scopedKeys: false }),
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
    execute: (
      service: UiReferenceService,
      tasks: UiReferenceTaskService,
    ) => Promise<T>,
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
      execute: (transaction) =>
        execute(
          new UiReferenceService(transaction),
          new UiReferenceTaskService(transaction),
        ),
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
    '/overview',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceOverviewGet',
      summary: 'Read the project overview',
      description:
        'Requires ui-reference page access. Returns project counts and amounts per status, task counts per status, and the five open projects due next.',
      responses: { 200: dataResponse(Overview), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.overview() }),
  );
  router.post(
    '/batch',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsBatchUpdate',
      summary: 'Update several projects',
      description:
        'Requires page access and an Idempotency-Key. Sets one field (`status` or `owner`) on 1–100 projects; projects removed meanwhile are returned in `missing`.',
      responses: { 200: dataResponse(BatchResult), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', BatchInput),
    async (c) => {
      const input = c.req.valid('json');
      const result = await mutate(c, 'uiReference/batch', input, (s) =>
        s.batchUpdate(input),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/drafts/current',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceDraftGet',
      summary: "Read the caller's wizard draft",
      description:
        "Requires ui-reference page access. Returns the caller's unfinished project wizard, or null.",
      responses: { 200: dataResponse(Draft), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.draft(c.get('auth')!.user.id) }),
  );
  router.put(
    '/drafts/current',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceDraftSave',
      summary: "Save the caller's wizard draft",
      description:
        'Requires page access and an Idempotency-Key. Keeps the step and the values as they are, complete or not.',
      responses: { 200: dataResponse(Draft), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', DraftInput),
    async (c) => {
      const input = c.req.valid('json');
      const userId = c.get('auth')!.user.id;
      const result = await mutate(c, 'uiReference/draft', input, (s) =>
        s.saveDraft(userId, input),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.delete(
    '/drafts/current',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceDraftDelete',
      summary: "Discard the caller's wizard draft",
      description:
        'Requires ui-reference page access. Succeeds when there is no draft.',
      responses: { 200: dataResponse(z.null()), ...apiErrorResponses },
    }),
    async (c) => {
      await service.deleteDraft(c.get('auth')!.user.id);
      return c.json({ data: null });
    },
  );
  router.post(
    '/drafts/current/complete',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceDraftComplete',
      summary: 'Create the project a wizard collected',
      description:
        "Requires page access and an Idempotency-Key. Creates the project and removes the caller's draft in one transaction.",
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', Input),
    async (c) => {
      const input = c.req.valid('json');
      const userId = c.get('auth')!.user.id;
      const result = await mutate(c, 'uiReference/wizard', input, (s) =>
        s.completeDraft(userId, input),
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
    '/:id/budget',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceBudgetGet',
      summary: "Read a project's budget",
      description:
        'Requires ui-reference page access. Returns the project, its budget lines in order and their total.',
      responses: { 200: dataResponse(Budget), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    async (c) =>
      c.json({ data: await service.budget(c.req.valid('param').id) }),
  );
  router.put(
    '/:id/budget',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceBudgetSave',
      summary: "Replace a project's budget",
      description: `Requires page access and an Idempotency-Key. Replaces every line (at most ${MAX_BUDGET_LINES}) and sets the project's amount to their total in one transaction.`,
      responses: { 200: dataResponse(Budget), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    apiValidator('json', BudgetInput),
    async (c) => {
      const id = c.req.valid('param').id;
      const input = c.req.valid('json');
      const result = await mutate(c, `uiReference/${id}/budget`, input, (s) =>
        s.saveBudget(id, input.lines),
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
  tasks.get(
    '/',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksList',
      summary: 'List tasks',
      description:
        "Requires ui-reference page access. Returns at most 100 tasks whose title contains `q` and whose status equals `status`, most recently changed first, each with its project's name, and the matching total.",
      responses: { 200: listResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('query', TaskListQuery),
    async (c) => c.json(await taskService.list(c.req.valid('query'))),
  );
  tasks.get(
    '/:id',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksGet',
      summary: 'Read a task',
      responses: { 200: dataResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    async (c) =>
      c.json({ data: await taskService.get(c.req.valid('param').id) }),
  );
  tasks.post(
    '/',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksCreate',
      summary: 'Create a task',
      description:
        'Requires page access and an Idempotency-Key. The project must exist; a task without a status starts open.',
      responses: { 200: dataResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', TaskInput),
    async (c) => {
      const input = c.req.valid('json');
      const result = await mutate(
        c,
        'uiReference/tasks/create',
        input,
        (_, s) => s.save(input),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  tasks.patch(
    '/:id',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksUpdate',
      summary: 'Update a task',
      description:
        'Requires page access and an Idempotency-Key. The project must exist.',
      responses: { 200: dataResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    apiValidator('json', TaskInput),
    async (c) => {
      const id = c.req.valid('param').id;
      const input = c.req.valid('json');
      const result = await mutate(
        c,
        `uiReference/tasks/${id}/update`,
        input,
        (_, s) => s.save(input, id),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  tasks.post(
    '/:id/status',
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksSetStatus',
      summary: "Change a task's status",
      description: 'Requires page access and an Idempotency-Key.',
      responses: { 200: dataResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    apiValidator('json', TaskStatusInput),
    async (c) => {
      const id = c.req.valid('param').id;
      const input = c.req.valid('json');
      const result = await mutate(
        c,
        `uiReference/tasks/${id}/status`,
        input,
        (_, s) => s.setStatus(id, input.status),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  return mount();
});
