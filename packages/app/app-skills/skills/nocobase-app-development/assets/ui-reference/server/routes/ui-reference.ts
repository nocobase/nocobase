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
  type AppRouteContribution,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
  listResponse,
} from '@nocobase/app-server/router';
import {
  defineFileRepositoryApiRoutes,
  serverFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/server';
import { Hono, type Context, type Next } from 'hono';
import { z } from 'zod';
import { uiReferenceExportsToken } from '../providers/ui-reference-exports.js';
import {
  MAX_BUDGET_LINES,
  PROJECT_TRANSITIONS,
  UiReferenceService,
  type ProjectFileRow,
} from '../providers/ui-reference.js';
import {
  ASSIGNEE_ROLE,
  UiReferenceTaskService,
} from '../providers/ui-reference-tasks.js';

// The enumerated values the client shows through StatusBadge; keep both lists in step.
const Status = z.enum(['planning', 'active', 'done', 'cancelled']);
// The statuses a project may start in; later ones are reached by a transition.
const InitialStatus = z.enum(['planning', 'active']);
const Transition = z.enum(
  PROJECT_TRANSITIONS.map((transition) => transition.name) as [
    (typeof PROJECT_TRANSITIONS)[number]['name'],
    ...(typeof PROJECT_TRANSITIONS)[number]['name'][],
  ],
);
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
// The fields a project's form edits. Its status is not one of them: a transition changes it.
const Input = z.strictObject({
  name: z.string().trim().min(1).max(100),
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
  // The uploaded files the project keeps.
  fileIds: z.array(z.string().uuid()).max(10).optional(),
});
// Creating may also name the initial status; the wizard does.
const CreateInput = Input.extend({ status: InitialStatus.optional() });
const Settings = z.object({
  defaultStatus: InitialStatus,
  exportPrefix: z.string(),
  defaultOwner: z.string().nullable(),
});
// Each settings card sends only its own fields.
const SettingsInput = z
  .strictObject({
    defaultStatus: InitialStatus,
    defaultOwner: OptionalText(100).transform((value) => value ?? null),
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
  // The relation pickers pass it: a cancelled project cannot be chosen.
  selectable: z.literal('true').optional(),
  // The batch dialog passes the selected projects, so a reload or a shared link keeps them.
  ids: z
    .string()
    .regex(/^[0-9a-f-]{36}(,[0-9a-f-]{36}){0,99}$/u)
    .optional(),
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
    z.strictObject({ owner: OptionalText(100).transform((v) => v ?? null) }),
    z.strictObject({ dueDate: DateOnly.nullable() }),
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
const StatusChange = z.object({
  id: z.string(),
  fromStatus: Status.nullable(),
  toStatus: Status,
  transition: z.string(),
  actorName: z.string(),
  createdAt: z.string(),
});
const TransitionInput = z.strictObject({ transition: Transition });
const ProjectFile = z.object({
  id: z.string(),
  filename: z.string(),
  ext: z.string(),
  mimeType: z.string(),
  size: z.union([z.number(), z.string()]),
  contentUrl: z.string(),
});
const TaskStatus = z.enum(['open', 'inProgress', 'blocked', 'done']);
const ProjectRef = z.object({ id: z.string(), name: z.string() });
const Task = z.object({
  id: z.string(),
  projectId: z.string(),
  projectName: z.string().nullable(),
  relatedProjects: z.array(ProjectRef),
  title: z.string(),
  status: TaskStatus,
  assigneeId: z.string().nullable(),
  assignee: z.string().nullable(),
  dueDate: DateOnly.nullable(),
  notes: z.string().nullable(),
  updatedAt: z.string(),
});
const TaskInput = z.strictObject({
  title: z.string().trim().min(1).max(200),
  projectId: z.string().uuid(),
  relatedProjectIds: z.array(z.string().uuid()).max(10).optional(),
  status: TaskStatus.optional(),
  assigneeId: z.string().min(1).max(64).nullable().optional(),
  dueDate: DateOnly.nullable().optional(),
  notes: OptionalText(2000),
});
const TaskListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: TaskStatus.optional(),
});
const TaskStatusInput = z.strictObject({ status: TaskStatus });
const AssigneeQuery = z.object({ q: z.string().trim().max(100).optional() });
const access = {
  resource: { type: 'page', id: 'ui-reference' },
  action: 'access',
} as const;

/** The business action the Agent's read commands name; `server/providers/cli-action-gate.ts` maps it to the page grant. */
const AGENT_READ_ACTION = 'uiReference/read';
/** The list and detail reads keep the browser and API key callers and add the Agent's run token. */
const agentReadSecurity: { [scheme: string]: string[] }[] = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];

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
  const auth = app.container.resolve(authenticationToken);
  // The list and detail reads accept scoped credentials, the built-in Agent's run token included; every other
  // route keeps a signed-in person's credential. All of them check the same page grant.
  const agentRead = auth.required({ scopedKeys: true });
  const person = auth.required({ scopedKeys: false });
  const authorize = [
    app.container.resolve(authorizationToken).middleware(),
    async (c: Context<AuthEnv & AuthorizationEnv>, next: Next) => {
      await c.get('authz').require(access);
      await next();
    },
  ] as const;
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
    agentRead,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsList',
      security: agentReadSecurity,
      ...cliRoute({
        command: 'ui-reference projects list',
        action: AGENT_READ_ACTION,
      }),
      summary: 'List projects',
      description:
        'Requires ui-reference page access. Returns at most 100 projects (only `ids`, comma-separated, when given) whose name contains `q` and whose status equals `status`, ordered by ID or by `sort` (`name`, `dueDate` or `amount`) and `order`, with the matching total.',
      responses: { 200: listResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const { selectable, ...query } = c.req.valid('query');
      return c.json(
        await service.list({ ...query, selectable: selectable === 'true' }),
      );
    },
  );
  router.get(
    '/settings',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceSettingsGet',
      'x-agent-read-opt-out':
        'Page settings for the people who manage the example; the Agent has no use for them.',
      summary: 'Read the project settings',
      description:
        'Requires ui-reference page access. Returns the defaults before the first save.',
      responses: { 200: dataResponse(Settings), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.settings() }),
  );
  router.patch(
    '/settings',
    person,
    ...authorize,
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
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceOverviewGet',
      'x-agent-read-opt-out':
        'The overview totals come from the project list, which the Agent can read.',
      summary: 'Read the project overview',
      description:
        'Requires ui-reference page access. Returns project counts and amounts per status, task counts per status, and the five open projects due next.',
      responses: { 200: dataResponse(Overview), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.overview() }),
  );
  router.post(
    '/batch',
    person,
    ...authorize,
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
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceDraftGet',
      'x-agent-read-opt-out': "The signed-in person's own wizard draft.",
      summary: "Read the caller's wizard draft",
      description:
        "Requires ui-reference page access. Returns the caller's unfinished project wizard, or null.",
      responses: { 200: dataResponse(Draft), ...apiErrorResponses },
    }),
    async (c) => c.json({ data: await service.draft(c.get('auth')!.user.id) }),
  );
  router.put(
    '/drafts/current',
    person,
    ...authorize,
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
    person,
    ...authorize,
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
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceDraftComplete',
      summary: 'Create the project a wizard collected',
      description:
        "Requires page access and an Idempotency-Key. Creates the project and removes the caller's draft in one transaction.",
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', CreateInput),
    async (c) => {
      const input = c.req.valid('json');
      const { id: userId, name } = c.get('auth')!.user;
      const result = await mutate(c, 'uiReference/wizard', input, (s) =>
        s.completeDraft(userId, input, name),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/:id',
    agentRead,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsGet',
      security: agentReadSecurity,
      ...cliRoute({
        command: 'ui-reference projects get',
        action: AGENT_READ_ACTION,
      }),
      summary: 'Read a project',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    async (c) => c.json({ data: await service.get(c.req.valid('param').id) }),
  );
  router.post(
    '/',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsCreate',
      summary: 'Create a project',
      description:
        'Requires page access and an Idempotency-Key. A project without a status or owner starts at the settings defaults; `fileIds` links uploaded files.',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('header', Header),
    apiValidator('json', CreateInput),
    async (c) => {
      const input = c.req.valid('json');
      const actor = c.get('auth')!.user.name;
      const result = await mutate(c, 'uiReference/create', input, (s) =>
        s.save(input, undefined, actor),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.patch(
    '/:id',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsUpdate',
      summary: 'Update a project',
      description:
        'Requires page access and an Idempotency-Key. Changes the fields, not the status; `fileIds` replaces the linked uploads.',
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
  router.post(
    '/:id/transitions',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsTransition',
      summary: "Change a project's status",
      description:
        'Requires page access and an Idempotency-Key. Fires one transition of the status flow; a transition that does not start from the current status answers FAILED_PRECONDITION. Records the change in the history.',
      responses: { 200: dataResponse(Project), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    apiValidator('header', Header),
    apiValidator('json', TransitionInput),
    async (c) => {
      const id = c.req.valid('param').id;
      const input = c.req.valid('json');
      const actor = c.get('auth')!.user.name;
      const result = await mutate(
        c,
        `uiReference/${id}/transition`,
        input,
        (s) => s.transition(id, input.transition, actor),
      );
      c.header('Idempotency-Replayed', String(result.replayed));
      return c.json({ data: result.data });
    },
  );
  router.get(
    '/:id/history',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsHistory',
      'x-agent-read-opt-out':
        'Read with the project on its page; the Agent reads the project itself.',
      summary: "List a project's status changes",
      description:
        'Requires ui-reference page access. Returns the latest 50 changes, newest first, each with who made it.',
      responses: {
        200: dataResponse(z.array(StatusChange)),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', Params),
    async (c) =>
      c.json({ data: await service.history(c.req.valid('param').id) }),
  );
  router.get(
    '/:id/files',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceProjectsFiles',
      'x-agent-read-opt-out':
        'File metadata for the project page; the Agent reads the project itself.',
      summary: "List a project's uploaded files",
      description:
        'Requires ui-reference page access. Returns the files uploaded in its form, each with its content URL for previews and downloads.',
      responses: {
        200: dataResponse(z.array(ProjectFile)),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', Params),
    async (c) => {
      const rows = await service.projectFiles(c.req.valid('param').id);
      return c.json({ data: rows.map((row) => withContentUrl(app, row)) });
    },
  );
  router.get(
    '/:id/budget',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceBudgetGet',
      'x-agent-read-opt-out':
        'Budget lines are edited on their own page; the project carries the total the Agent reads.',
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
    person,
    ...authorize,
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
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceAttachmentsList',
      'x-agent-read-opt-out':
        'Files the system attached, listed for the project page.',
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
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceAttachmentsFile',
      'x-agent-read-opt-out': 'Downloads a file for a signed-in person.',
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
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceExportsList',
      'x-agent-read-opt-out':
        'Export jobs belong to the person who started them.',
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
    person,
    ...authorize,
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
    agentRead,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksList',
      security: agentReadSecurity,
      ...cliRoute({
        command: 'ui-reference tasks list',
        action: AGENT_READ_ACTION,
      }),
      summary: 'List tasks',
      description:
        "Requires ui-reference page access. Returns at most 100 tasks whose title contains `q` and whose status equals `status`, most recently changed first, each with its project's name, and the matching total.",
      responses: { 200: listResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('query', TaskListQuery),
    async (c) => c.json(await taskService.list(c.req.valid('query'))),
  );
  tasks.get(
    '/assignees',
    person,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksAssignees',
      'x-agent-read-opt-out':
        'Lists people for the assignee picker, which only a signed-in person uses.',
      summary: 'List the people a task can be assigned to',
      description: `Requires ui-reference page access. Returns at most 20 enabled users holding the \`${ASSIGNEE_ROLE.key}\` role whose name contains \`q\`; an empty list when nobody holds it yet.`,
      responses: {
        200: dataResponse(z.array(ProjectRef)),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', AssigneeQuery),
    async (c) =>
      c.json({ data: await taskService.assignees(c.req.valid('query')) }),
  );
  tasks.get(
    '/:id',
    agentRead,
    ...authorize,
    describeRoute({
      tags: ['Examples'],
      operationId: 'uiReferenceTasksGet',
      security: agentReadSecurity,
      ...cliRoute({
        command: 'ui-reference tasks get',
        action: AGENT_READ_ACTION,
      }),
      summary: 'Read a task',
      responses: { 200: dataResponse(Task), ...apiErrorResponses },
    }),
    apiValidator('param', Params),
    async (c) =>
      c.json({ data: await taskService.get(c.req.valid('param').id) }),
  );
  tasks.post(
    '/',
    person,
    ...authorize,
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
    person,
    ...authorize,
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
    person,
    ...authorize,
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

/** Where uploaded project files live; the file collection is created by the second migration. */
const PROJECT_FILES = {
  name: 'uiReferenceProjectFiles',
  collection: 'uiReferenceProjectFiles',
  connection: 'main',
  disk: 'local',
  accessPath: '/uploads/ui-reference',
} as const;

/** A project file as the client's file components take it: without its storage key, with its content URL. */
function withContentUrl(app: Application, row: ProjectFileRow) {
  const files = app.container
    .resolve(serverFileRepositoryManagerToken)
    .repository(PROJECT_FILES.collection, {
      connection: PROJECT_FILES.connection,
      disk: PROJECT_FILES.disk,
      accessPath: PROJECT_FILES.accessPath,
      policy: { read: true, create: false, update: false, delete: false },
    });
  const { key: _key, projectId: _project, ...file } = row;
  return {
    ...file,
    contentUrl: `${(app.publicBasePath ?? '').replace(/\/$/u, '')}${files.getUrl(row)}`,
  };
}

/**
 * Uploading project files: the file plugin's upload and delete actions on the file collection, behind the same page
 * grant. A file is linked to its project when the project form saves (`fileIds`). The content route under
 * `accessPath` is public to whoever holds a file's URL, the file plugin's documented contract.
 */
const fileRoutes = defineFileRepositoryApiRoutes({
  repositories: [
    {
      ...PROJECT_FILES,
      accessMode: 'stream',
      // Uploads create rows with no caller fields; nothing else writes them through this exposure.
      policy: {
        read: true,
        create: { scope: true },
        update: false,
        delete: true,
      },
      actions: { uploadOne: {}, deleteOne: {} },
    },
  ],
});
export const uiReferenceFileRoutes: readonly AppRouteContribution<Application>[] =
  [
    defineApiRoutes(async (app: Application) => {
      const router = new Hono<AuthEnv & AuthorizationEnv>();
      for (const action of ['uploadOne', 'deleteOne'])
        router.use(
          `/${PROJECT_FILES.name}/${action}`,
          app.container
            .resolve(authenticationToken)
            .required({ scopedKeys: false }),
          app.container.resolve(authorizationToken).middleware(),
          async (c, next) => {
            await c.get('authz').require(access);
            await next();
          },
        );
      for (const route of fileRoutes)
        if (route.scope === 'api')
          router.route('/', await route.createRouter(app));
      return new Hono().route('/', router);
    }),
    ...fileRoutes.filter((route) => route.scope !== 'api'),
  ];
