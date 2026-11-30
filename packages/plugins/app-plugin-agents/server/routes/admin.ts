import {
  mayAccessRun,
  involvesRun,
  runVisibility as visibilityFilter,
  subjectVisibleForRun,
} from '../core/runs/access.js';
/**
 * The people-facing API, mounted at `/api/agents`: agents and their brief preview, variables, the skill library, runs,
 * usage and prices; runners and registration tokens are in `runners/admin.ts`. Every route is behind the guard the
 * route contribution passes (a signed-in user and their authorization context); `scoped` lets a scoped API key
 * through as well, on the routes whose every operation is a settings check its scope narrows. What each caller may do
 * is checked here, before the route's input is validated.
 *
 * - `agents.agents` read/manage: agents, skills, and every run. An agent's variables need manage.
 * - The `agents.agents` `edit` action's level: at `all`, changing every agent and editing every skill; at `related`,
 *   the agents the caller owns and the skills they created (their settings, skills and variables; archiving, restoring
 *   and deleting the agent; saving and restoring the skill). Such an editor does not hand an agent to another owner,
 *   and adds to it only business actions they hold themselves. Every edit names the revision it was made against;
 *   the agent's history (`GET /agents/:agentId/history`) is for anyone who reads agents.
 * - Reading agents is enough to see every runner (to pick where an agent runs).
 * - The variables and default skills of a working directory or of a scope the application registers: the scope's kind
 *   decides who reads them and who changes them (`agents.scopes`).
 * - Anyone signed in sees, cancels and retries the runs they started or own, and may ask for a fresh working
 *   directory on a subject they started work on.
 * - The vocabulary (what the application calls subjects and scopes) is labels only: anyone signed in reads it, for the
 *   run panels on the application's pages.
 * - Model services and the catalog of their models: `online/routes.ts`.
 * - Model prices, each of a source (a model service for chat, a coding tool for work), and the coding tools paid by
 *   subscription: `agents.prices` read shows them with the models coding tools reported, manage replaces them.
 * - Usage (`GET /agents/usage`, `shared/reports.ts`): what runs used and cost, for anyone signed in: every run for a
 *   reader of usage (`agents.prices` read), otherwise the runs the caller started or owns, on subjects
 *   they may see; and `GET /agents/usage/models`, the model use outside runs, rows only for the same readers.
 *   Other reports are the application's: it reads them from `agents.reporting`.
 */
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
  emptyResponse,
  listResponse,
  type ApiResponseObject,
  type OpenAPIV3_1,
} from '@nocobase/app-server/router';
import type { Context, Hono, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';

import {
  reaches,
  type BusinessKey,
  type Scope,
  type SettingsAction,
  type SettingsItem,
} from '../../shared/access.js';
import {
  GLOBAL_SKILL_TARGET,
  SKILL_UPLOAD_MAX_BYTES,
  type Skill,
  type SkillAgentRef,
  type SkillListItem,
  type SkillView,
} from '../../shared/skills.js';
import { CONVERSATION_SUBJECT } from '../../shared/conversations.js';
import type { ChatAudience } from '../../shared/agents.js';
import type { Run } from '../../shared/runs.js';
import type { VariableScope } from '../../shared/variables.js';
import type { AgentsVocabulary } from '../../shared/vocabulary.js';
import type { Agents } from '../composition.js';
import { agentConversations } from '../core/conversations/agent-conversations.js';
import type { SkillPolicy, UsagePolicy } from '../tokens.js';
import {
  AgentPatchSchema,
  OnlineAgentCreateSchema,
  agentViews,
  availableModelGroups,
  availableModelRows,
  onlineModelResolver,
} from '../core/agents/index.js';
import { ModelPricesSchema } from '../core/reports/index.js';
import {
  runMachineViewerFor,
  runForViewer,
  type RunMachineViewer,
} from '../core/runs/index.js';
import {
  SkillIdsSchema,
  SkillImportSchema,
  SkillInputSchema,
  SkillSaveSchema,
} from '../core/skills/index.js';
import {
  forbidden,
  invalid,
  notFound,
  precondition,
} from '../kernel/errors.js';
import {
  decodePageToken,
  domainRouter,
  encodePageToken,
} from '../kernel/http.js';
import { WORKDIR_TITLE } from '../kernel/scopes.js';
import type { KeyScope } from '@nocobase/authorization/core';
import { tags } from './openapi.js';
import {
  AgentActionOptionSchema,
  AgentChangeSchema,
  AgentConversationsSchema,
  AgentHistoryQuery,
  AgentParams,
  AgentListIncludeQuery,
  AgentResetSchema,
  OnlineAgentPreviewInputSchema,
  OnlineAgentPreviewSchema,
  AgentNameSchema,
  AgentSchema,
  AgentViewSchema,
  AvailableModelSchema,
  AvailableModelGroupSchema,
  AvailableModelsQuerySchema,
  BriefPreviewSchema,
  RunnerAgentCreateInputSchema,
  ModelUsageReportSchema,
  PageMetaSchema,
  PageTokenMetaSchema,
  PricesSchema,
  RunBriefSchema,
  RunDetailSchema,
  RunEventItemSchema,
  RunSchema,
  SeqPageMetaSchema,
  SkillArchiveQuery,
  SkillAttachmentsSchema,
  SkillDetailSchema,
  SkillFileQuery,
  SkillUploadSchema,
  SkillListItemSchema,
  SkillVersionDetailSchema,
  SkillVersionSchema,
  SkillViewSchema,
  UsageReportSchema,
  UserRefSchema,
  VariableAuditSchema,
  VariableSchema,
  VariableValueSchema,
  VocabularySchema,
  AuditListQuery,
  UsageRangeQuery,
  ModelUsageQuery,
  PreviewBriefQuery,
  RunEventsQuery,
  RunAgentsQuery,
  RunListQuery,
  RunParams,
  ScopeParams,
  SkillParams,
  SkillRestoreInput,
  SkillVersionParams,
  UsageQuerySchema,
  VariableParams,
  VariableValueInput,
  WorkspaceParams,
} from './schemas.js';
import type { OnlineAgentContext } from '../online/agent/types.js';

/** A multipart body of one file, as `file`. */
const skillUploadBody: OpenAPIV3_1.RequestBodyObject = {
  required: true,
  content: {
    'multipart/form-data': {
      schema: {
        type: 'object',
        required: ['file'],
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'The file, or a zip to import.',
          },
        },
      },
    },
  },
};

/** Room for the multipart envelope around one file. */
const ENVELOPE = 64 * 1024;

/** `filename*` per RFC 5987, so any name survives; the plain `filename` is an ASCII fallback. */
function attachmentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]|["\\]/gu, '_') || 'file';
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/gu,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

const notFoundAs = (what: string): ApiResponseObject =>
  apiErrorResponse(
    404,
    `${what} does not exist, or the caller may not see it.`,
  );
const revisionConflict = (what: string): ApiResponseObject =>
  apiErrorResponse(
    409,
    `The ${what} changed since \`expectedRevision\` (\`REVISION_CONFLICT\`, \`metadata.revision\` the current one).`,
  );

/** Who is asking, what the settings items allow them, and how far their business actions reach. */
export interface AdminCaller {
  readonly onlineContext?: OnlineAgentContext;
  readonly userId: string;
  readonly keyScope?: KeyScope;
  can(item: SettingsItem, action: SettingsAction): Promise<boolean>;
  scope(key: BusinessKey): Promise<Scope>;
  /** Who the caller is to an agent that limits who may chat with it (`mayChat`), read once per request. */
  chatAudience(): Promise<ChatAudience>;
  /** Set when a run's token authenticated the request: the subject the run works on. */
  readonly run?: {
    readonly id: string;
    readonly subjectKind: string;
    readonly subjectId: string;
  } | null;
}

export interface AdminEnv {
  Variables: { caller: AdminCaller };
}

function caller(context: Context<AdminEnv>): AdminCaller {
  return context.get('caller');
}

async function requireCan(
  context: Context<AdminEnv>,
  item: SettingsItem,
  action: SettingsAction,
): Promise<AdminCaller> {
  const who = caller(context);
  if (!(await who.can(item, action)))
    throw forbidden(`This needs ${item} ${action} permission.`);
  return who;
}

/**
 * Whether the caller may change a record of `agents.agents/edit` related to `relatedTo` (an agent's owner, a skill's
 * creator): managers of skills and `all` change every one, a set of users the ones related to them.
 */
async function mayEdit(
  who: AdminCaller,
  relatedTo: string | null,
): Promise<boolean> {
  if (await who.can('agents.skills', 'manage')) return true;
  return reaches(await who.scope('agents.agents/edit'), relatedTo);
}

const RunPosition = z.object({ createdAt: z.string(), id: z.string() });
const AuditPosition = z.object({ at: z.string(), id: z.string() });
const ChangePosition = z.object({
  createdAt: z.string(),
  revision: z.number(),
  id: z.string(),
});

/**
 * `guard` authenticates the request and sets `caller`; `scoped` does too, and lets a scoped API key through. The route
 * contribution passes the real ones, tests a fake.
 */
export function createAdminRoutes(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  scoped: MiddlewareHandler<AdminEnv> = guard,
  /** The application's skill policy, read on each request: it may be bound after the routes are made. */
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  /** The application's usage policy, read on each request like `skillPolicy`. */
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  /** Whether the skill policy lets `action` happen to the skill; no policy, or no method, allows. */
  const policyAllows = async (
    action: 'canEdit' | 'canDelete',
    skill: Skill,
  ): Promise<boolean> => {
    const check = skillPolicy()?.[action];
    return check ? await check(skill) : true;
  };
  const protectedSkill = (what: string) =>
    precondition(
      'SKILL_PROTECTED',
      `This skill is protected by the application: it may not be ${what}.`,
    );

  /** Lets the request through when the caller holds `action` on `item`. */
  const can =
    (item: SettingsItem, action: SettingsAction): MiddlewareHandler<AdminEnv> =>
    async (context, next) => {
      await requireCan(context, item, action);
      await next();
    };

  /** The run, if the caller may see it (404 otherwise, as if it did not exist). */
  const visibleRun = async (
    context: Context<AdminEnv>,
    action: SettingsAction,
  ): Promise<Run> => {
    const who = caller(context);
    const run = await services.runs.get(context.req.param('runId') ?? '');
    if (
      !(await mayAccessRun(
        run,
        who.userId,
        isPrivate(run),
        () => who.can('agents.agents', 'read'),
        () =>
          subjectVisibleForRun(
            services.tx.read(),
            services.subjects,
            run,
            who.userId,
          ),
      ))
    )
      throw notFound('Run');
    if (
      action === 'manage' &&
      !involvesRun(run, who.userId) &&
      !(await who.can('agents.agents', 'manage'))
    )
      throw forbidden('This needs agents.agents manage permission.');
    return run;
  };

  const isPrivate = (run: Run): boolean =>
    services.subjects.get(run.subject.kind)?.private === true;

  const nameOf = async (userId: string): Promise<string> =>
    (await services.people.names(services.tx.read(), [userId])).get(userId) ??
    userId;

  /** Only a caller who may edit the skill of the path goes on: 404 when they may not read it, 403 when not edit it. */
  const editableSkill: MiddlewareHandler<AdminEnv> = async (context, next) => {
    const who = caller(context);
    const skill = await services.skills.get(context.req.param('skillId') ?? '');
    if (!(await mayEdit(who, skill.createdById))) {
      if (!(await who.can('agents.skills', 'read'))) throw notFound('Skill');
      throw forbidden(
        'Only its creator (with the related level of agents.agents edit) or a manager of skills may edit this skill.',
      );
    }
    if (!(await policyAllows('canEdit', skill))) throw protectedSkill('edited');
    await next();
  };

  /**
   * The scope of a variables or skills path, with what the caller may do there (404 when they may not see it).
   * `withAgent`: an agent's own may be named (variables; an agent's skills are its own field).
   */
  const scopeRights = async (
    context: Context<AdminEnv>,
    withAgent: boolean,
  ): Promise<{
    readonly scope: VariableScope;
    readonly scopeId: string;
    readonly manage: boolean;
  }> => {
    const scope = context.req.param('scopeKind') ?? '';
    const scopeId = context.req.param('scopeId') ?? '';
    const allowed = services.scopes
      .keys()
      .filter((key) => withAgent || key !== 'agent');
    const who = caller(context);
    if (!withAgent && scope === 'global') {
      if (scopeId !== 'default') throw notFound('Scope');
      const manage = await who.can('agents.skills', 'manage');
      if (!manage && !(await who.can('agents.skills', 'read')))
        throw notFound('Scope');
      return { scope, scopeId, manage };
    }
    if (!allowed.includes(scope) || !scopeId) throw notFound('Scope');
    if (scope === 'agent') {
      await services.agents.get(scopeId);
      const manage = await who.can('agents.agents', 'manage');
      if (!manage && !(await who.can('agents.agents', 'read')))
        throw notFound('Agent');
      return { scope: 'agent', scopeId, manage };
    }
    const access = await services.scopes.access(scope, scopeId, who.userId);
    if (!access?.visible) throw notFound('Scope');
    return { scope, scopeId, manage: access.manage };
  };

  /** Reads the scope of the path into `target`; with `manage`, only a caller who may change it goes on. */
  const scopeOf =
    (withAgent: boolean, manage: boolean): MiddlewareHandler<ScopedEnv> =>
    async (context, next) => {
      const target = await scopeRights(
        context as unknown as Context<AdminEnv>,
        withAgent,
      );
      if (manage && !target.manage) throw forbidden('You may not change this.');
      context.set('target', target);
      await next();
    };

  // The business actions an agent may be configured with.
  router.get(
    '/actions',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'List the business actions an agent may be given',
      operationId: 'agentsListActions',
      ...cliRoute({
        command: 'agent action list',
        columns: ['key', 'group', 'defaultOn', 'grantable', 'types'],
      }),
      description:
        'As the application offers them. Needs `agents.agents` read.',
      responses: {
        200: listResponse(AgentActionOptionSchema),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const data = services.actions.list();
      return context.json({ data, meta: { total: data.length } });
    },
  );

  // What the application calls the subjects runs work on and the scopes of variables and skills.
  router.get(
    '/vocabulary',
    guard,
    describeRoute({
      tags,
      summary: 'Get the agents vocabulary',
      operationId: 'agentsGetVocabulary',
      // UI-only: the labels the run panels show.
      ...cliRoute(false),
      description:
        'What the application calls the subjects runs work on, the scopes of variables and skills, and the places conversations start from. Labels only: anyone signed in reads it.',
      responses: {
        200: dataResponse(VocabularySchema),
        ...apiErrorResponses,
      },
    }),
    (context) => {
      const registered = services.scopes.list();
      const vocabulary: AgentsVocabulary = {
        subjects: services.subjects.list().map((binding) => ({
          kind: binding.kind,
          title: binding.title ?? null,
          groupTitle: binding.groupTitle ?? null,
          path: binding.path ?? null,
          groupPath: binding.groupPath ?? null,
          triggers: binding.triggers ?? {},
          preview: binding.preview !== undefined,
        })),
        sources: services.conversations.sources
          .list()
          .map((source) => ({ key: source.key, title: source.title })),
        scopes: [
          ...registered.map((kind) => ({
            key: kind.key,
            title: kind.title,
            description: kind.description ?? null,
          })),
          ...(registered.some((kind) => kind.key === 'workdir')
            ? []
            : [{ key: 'workdir', title: WORKDIR_TITLE, description: null }]),
        ],
      };
      return context.json({ data: vocabulary });
    },
  );

  // People to pick from: the directory, every active person (a picker shows them all).
  router.get(
    '/users',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'List the people agents can be given to',
      operationId: 'agentsListUsers',
      // UI-only: the people picker.
      ...cliRoute(false),
      description:
        'Every active person in the directory, for pickers. Needs `agents.agents` read.',
      responses: { 200: listResponse(UserRefSchema), ...apiErrorResponses },
    }),
    async (context) => {
      const data = await services.people.list(services.tx.read());
      return context.json({ data, meta: { total: data.length } });
    },
  );

  router.get(
    '/availableModels',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'List tools, or one tool’s models, to create an agent from',
      operationId: 'agentsListAvailableModels',
      ...cliRoute({
        command: 'agent model list',
        examples: ['agent model list', 'agent model list --tool codex'],
      }),
      description:
        'Without `tool`: one row per coding tool a runner has selected, with its model count and aggregated availability, for the enable drawer’s group headers. With `tool`: that tool’s models, a page at a time, whether or not an agent exists for each yet. The application’s recommended combinations create and enable themselves as soon as a runner reports them; create the rest with `POST /runnerAgents`. Needs `agents.agents` read.',
      responses: {
        200: listResponse(
          z.union([AvailableModelGroupSchema, AvailableModelSchema]),
          PageMetaSchema,
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', AvailableModelsQuerySchema),
    async (context) => {
      const query = context.req.valid('query');
      const conn = services.tx.read();
      const [runners, agents] = await Promise.all([
        services.runners.all(conn),
        services.agents.list(),
      ]);
      const options = {
        recommendedModels: services.agents.recommended(),
        suggestion: services.agents.suggestion,
      };
      if (query.tool === undefined) {
        const data = availableModelGroups(runners, agents, options, {
          q: query.q,
          status: query.status,
        });
        return context.json({
          data,
          meta: { total: data.length, page: 1, pageSize: data.length },
        });
      }
      const rows = availableModelRows(runners, agents, options, query.tool, {
        q: query.q,
        status: query.status,
      });
      const start = (query.page - 1) * query.pageSize;
      return context.json({
        data: rows.slice(start, start + query.pageSize),
        meta: {
          total: rows.length,
          page: query.page,
          pageSize: query.pageSize,
        },
      });
    },
  );

  router.post(
    '/runnerAgents',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Create an agent from an available model',
      operationId: 'agentsCreateRunnerAgent',
      ...cliRoute({
        command: 'agent create',
        bodyFile: 'input',
        flags: { description: { name: 'good-at', contentFile: true } },
        examples: [
          'agent create --tool gemini --model gemini-2.5-pro --good-at "..."',
        ],
      }),
      description:
        'Creates and enables an agent for an available model. An existing agent for the same tool and model returns `AGENT_EXISTS` and can be enabled from the agent list. Needs `agents.agents` manage.',
      responses: {
        201: dataResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'An agent for this tool and model already exists (`AGENT_EXISTS`), no description was given (`GOOD_AT_REQUIRED`), or the effort is not one its tool takes (`EFFORT_UNSUPPORTED`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', RunnerAgentCreateInputSchema),
    async (context) => {
      const data = await services.agents.createFromAvailable(
        context.req.valid('json'),
        caller(context).userId,
      );
      context.status(201);
      return context.json({ data });
    },
  );

  // Every agent's name, removed ones and the application's own included, for the runs that name them.
  router.get(
    '/agentNames',
    guard,
    describeRoute({
      tags,
      summary: 'List the names of agents',
      operationId: 'agentsListAgentNames',
      // UI-only: the names runs show.
      ...cliRoute(false),
      description:
        'Every agent there has been, removed ones and the application’s own included, by id and name: what the runs that name them show.',
      responses: {
        200: listResponse(AgentNameSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const data = await services.agents.directory(services.tx.read());
      return context.json({ data, meta: { total: data.length } });
    },
  );

  // Variables of an agent, a working directory, or a scope the application registers.
  const scopedRouter = router as unknown as Hono<ScopedEnv>;
  const variableParam = apiValidator('param', VariableParams);
  const scopeParam = apiValidator('param', ScopeParams);
  const scopeAccess =
    "The scope kind (`agent`, `workdir` or one the application registers, see the vocabulary) decides who may read and change it; an agent's own needs edit rights on the agent.";
  const noScope = notFoundAs('The scope');
  scopedRouter.get(
    '/variables/:scopeKind/:scopeId',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, false),
    describeRoute({
      tags,
      summary: "List a scope's variables",
      operationId: 'agentsListVariables',
      ...cliRoute({
        command: 'variable list',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `agent`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: an agent id, a working directory id, or the id the application gives.',
          },
        },
        columns: ['name', 'updatedByName', 'updatedAt'],
        examples: ['variable list agent <agent>'],
      }),
      description: `Names and who changed them, never values. ${scopeAccess}`,
      responses: {
        200: listResponse(VariableSchema),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    async (context) => {
      const data = await services.variables.list(context.get('target'));
      return context.json({ data, meta: { total: data.length } });
    },
  );
  scopedRouter.get(
    '/variables/:scopeKind/:scopeId/audits',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: "List a scope's variable audit",
      operationId: 'agentsListVariableAudits',
      ...cliRoute({
        command: 'variable audit list',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `agent`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: an agent id, a working directory id, or the id the application gives.',
          },
          pageSize: { name: 'limit' },
        },
        columns: ['at', 'action', 'names', 'userName', 'runId'],
      }),
      description: `Who set, deleted, revealed or received the scope's variables, newest first. Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        200: listResponse(VariableAuditSchema, PageTokenMetaSchema),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    apiValidator('query', AuditListQuery),
    async (context) => {
      const { pageSize, pageToken } = context.req.valid('query');
      const rows = await services.variables.audits(
        context.get('target'),
        pageSize + 1,
        pageToken === undefined
          ? undefined
          : decodePageToken(pageToken, AuditPosition),
      );
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? { nextPageToken: encodePageToken({ at: last.at, id: last.id }) }
            : {},
      });
    },
  );
  scopedRouter.post(
    '/variables/:scopeKind/:scopeId/reveal',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: "Reveal a scope's variable values",
      operationId: 'agentsRevealVariables',
      ...cliRoute({
        command: 'variable reveal',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `agent`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: an agent id, a working directory id, or the id the application gives.',
          },
        },
        confirm:
          'Show every value of this scope? The reveal is recorded in its audit.',
      }),
      description: `Every value of the scope, recorded in its audit as revealed by the caller. Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        200: dataResponse(z.array(VariableValueSchema)),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    async (context) =>
      context.json({
        data: await services.variables.reveal(
          context.get('target'),
          caller(context as unknown as Context<AdminEnv>).userId,
        ),
      }),
  );
  scopedRouter.put(
    '/variables/:scopeKind/:scopeId/:variableName',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: 'Set a variable',
      operationId: 'agentsSetVariable',
      ...cliRoute({
        command: 'variable set',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `agent`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: an agent id, a working directory id, or the id the application gives.',
          },
          variableName: { name: 'name' },
          value: {
            prompt: true,
            contentFile: true,
            description:
              'The value; stored encrypted and never shown again. Asked for when left out.',
          },
          teamRunnersOnly: {
            description:
              'Only shared runners receive it; personal runners leave a run that gets it.',
          },
          fromRunner: {
            description:
              'Take it from the runner: no value here; the runner that takes the run provides it (`nocobase-runner env set NAME`).',
          },
        },
        examples: [
          'variable set agent <agent> NPM_TOKEN --value-file token.txt',
          'variable set agent <agent> DEPLOY_KEY --value-file key.txt --team-runners-only',
          'variable set agent <agent> OPENAI_API_KEY --from-runner',
        ],
      }),
      description: `Creates or replaces the variable; the value is encrypted at rest and never answered. A run's variables go to the runner that takes it, a personal runner of anyone who may use the agent included, unless one is marked \`teamRunnersOnly\`: then only a shared runner takes the run. Leave \`value\` out to change only \`teamRunnersOnly\` of an existing variable. With \`fromRunner\` the variable is a name only: the runner that takes the run provides its value from its own configuration (\`nocobase-runner env set NAME\` or \`--pass-env NAME\`), and a runner that does not fails the run before the agent starts. Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        200: dataResponse(VariableSchema.nullable()),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    variableParam,
    apiValidator('json', VariableValueInput),
    async (context) => {
      const target = context.get('target');
      const { variableName } = context.req.valid('param');
      const body = context.req.valid('json');
      await services.variables.set(
        target,
        variableName,
        body.value,
        caller(context as unknown as Context<AdminEnv>).userId,
        {
          ...(body.teamRunnersOnly === undefined
            ? {}
            : { teamRunnersOnly: body.teamRunnersOnly }),
          ...(body.fromRunner === undefined
            ? {}
            : { fromRunner: body.fromRunner }),
        },
      );
      const variable = (await services.variables.list(target)).find(
        (item) => item.name === variableName,
      );
      return context.json({ data: variable ?? null });
    },
  );
  scopedRouter.delete(
    '/variables/:scopeKind/:scopeId/:variableName',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(true, true),
    describeRoute({
      tags,
      summary: 'Delete a variable',
      operationId: 'agentsDeleteVariable',
      ...cliRoute({
        command: 'variable delete',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `agent`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: an agent id, a working directory id, or the id the application gives.',
          },
          variableName: { name: 'name' },
        },
        confirm: 'Delete this variable?',
      }),
      description: `Needs the right to change the scope. ${scopeAccess}`,
      responses: {
        204: emptyResponse(),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    variableParam,
    async (context) => {
      await services.variables.remove(
        context.get('target'),
        context.req.valid('param').variableName,
        caller(context as unknown as Context<AdminEnv>).userId,
      );
      return context.body(null, 204);
    },
  );

  // Skills.
  /** The skill with whether the caller may edit it. */
  const viewOf = async (
    context: Context<AdminEnv>,
    id: string,
  ): Promise<SkillView> => {
    const skill = await services.skills.get(id);
    const names = new Map<
      string,
      ReadonlyMap<string, { readonly name: string; readonly href?: string }>
    >();
    for (const scope of new Set(skill.attachments.map((item) => item.scope))) {
      const kind = services.scopes.get(scope);
      if (kind?.describe)
        names.set(
          scope,
          await kind.describe(
            skill.attachments
              .filter((item) => item.scope === scope)
              .map((item) => item.scopeId),
            caller(context).userId,
            caller(context).keyScope,
          ),
        );
    }
    return {
      ...skill,
      attachments: skill.attachments.map((item) => ({
        ...item,
        ...names.get(item.scope)?.get(item.scopeId),
      })),
      canEdit:
        (await mayEdit(caller(context), skill.createdById)) &&
        (await policyAllows('canEdit', skill)),
      canDelete:
        (await caller(context).can('agents.skills', 'manage')) &&
        (await policyAllows('canDelete', skill)),
    };
  };
  const skillParam = apiValidator('param', SkillParams);
  const versionParam = apiValidator('param', SkillVersionParams);
  const noSkill = notFoundAs('The skill');
  router.get(
    '/skills',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'List skills',
      operationId: 'agentsListSkills',
      ...cliRoute({
        command: 'skill list',
        columns: ['id', 'name', 'version', 'updatedAt'],
      }),
      description:
        'The skill library, each with where it is used (the team defaults, the agents that load it) and who saved its current version. Needs `agents.skills` read.',
      responses: {
        200: listResponse(SkillListItemSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      const skills = await services.skills.list();
      const global = new Set(
        await services.skills.attached(GLOBAL_SKILL_TARGET),
      );
      const elsewhere = await services.skills.attachedElsewhere();
      const usedBy = new Map<string, SkillAgentRef[]>();
      for (const agent of await services.agents.list({ includeOnline: true }))
        for (const skillId of agent.online?.skills ?? [])
          usedBy.set(skillId, [
            ...(usedBy.get(skillId) ?? []),
            { id: agent.id, name: agent.name, nameText: agent.nameText },
          ]);
      const names = await services.people.names(
        services.tx.read(),
        skills.map((skill) => skill.updatedById),
      );
      const data: SkillListItem[] = skills.map((skill) => ({
        ...skill,
        global: global.has(skill.id),
        agents: usedBy.get(skill.id) ?? [],
        elsewhere: elsewhere.has(skill.id),
        updatedByName: skill.updatedById
          ? (names.get(skill.updatedById) ?? null)
          : null,
      }));
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.post(
    '/skills',
    scoped,
    can('agents.skills', 'manage'),
    describeRoute({
      tags,
      summary: 'Create a skill',
      operationId: 'agentsCreateSkill',
      ...cliRoute({
        command: 'skill create',
        bodyFile: 'file',
        flags: { content: { contentFile: true } },
        examples: ['skill create --content-file SKILL.md'],
      }),
      description:
        "Named and described by its SKILL.md front matter, checked against the Agent Skills specification: a problem answers 400 with each one's `field` and `reason` in `metadata.problems` (`taken` when another skill has the name). Needs `agents.skills` manage.",
      responses: {
        201: dataResponse(SkillDetailSchema, 'Created.'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', SkillInputSchema),
    async (context) =>
      context.json(
        {
          data: await services.skills.create(
            caller(context).userId,
            context.req.valid('json'),
          ),
        },
        201,
      ),
  );
  router.get(
    '/skills/:skillId',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Get a skill',
      operationId: 'agentsGetSkill',
      ...cliRoute({
        command: 'skill get',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
      }),
      description:
        'Its body, files and where it is attached, with whether the caller may edit it. Needs `agents.skills` read.',
      responses: {
        200: dataResponse(SkillViewSchema),
        404: noSkill,
        ...apiErrorResponses,
      },
    }),
    skillParam,
    async (context) =>
      context.json({
        data: await viewOf(context, context.req.valid('param').skillId),
      }),
  );
  router.patch(
    '/skills/:skillId',
    scoped,
    editableSkill,
    describeRoute({
      tags,
      summary: 'Save a skill',
      operationId: 'agentsSaveSkill',
      ...cliRoute({
        command: 'skill update',
        args: ['skillId'],
        flags: {
          skillId: { name: 'skill' },
          content: { contentFile: true },
          expectedRevision: { name: 'revision' },
        },
        bodyFile: 'file',
        examples: ['skill update <skill> --content-file SKILL.md --revision 3'],
      }),
      description:
        "Saves a new version with everything it holds, its SKILL.md checked as a new skill's is; a new front matter `name` renames the skill. Its creator (at the related level of `agents.agents` edit) or a manager of skills may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.",
      responses: {
        200: dataResponse(SkillViewSchema),
        404: noSkill,
        409: revisionConflict('skill'),
        ...apiErrorResponses,
      },
    }),
    skillParam,
    apiValidator('json', SkillSaveSchema),
    async (context) => {
      const saved = await services.skills.save(
        context.req.valid('param').skillId,
        caller(context).userId,
        context.req.valid('json'),
      );
      return context.json({ data: await viewOf(context, saved.id) });
    },
  );
  router.delete(
    '/skills/:skillId',
    scoped,
    can('agents.skills', 'manage'),
    describeRoute({
      tags,
      summary: 'Delete a skill',
      operationId: 'agentsDeleteSkill',
      ...cliRoute({
        command: 'skill delete',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
        confirm: 'Delete this skill from the library?',
      }),
      description:
        'Needs `agents.skills` manage. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
      responses: {
        204: emptyResponse(),
        404: noSkill,
        ...apiErrorResponses,
      },
    }),
    skillParam,
    async (context) => {
      const { skillId } = context.req.valid('param');
      if (
        !(await policyAllows('canDelete', await services.skills.get(skillId)))
      )
        throw protectedSkill('deleted');
      await services.skills.remove(skillId);
      return context.body(null, 204);
    },
  );
  router.get(
    '/skills/:skillId/versions',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: "List a skill's versions",
      operationId: 'agentsListSkillVersions',
      ...cliRoute({
        command: 'skill version list',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
        columns: ['version', 'name', 'note', 'createdByName', 'createdAt'],
      }),
      description: 'Newest first. Needs `agents.skills` read.',
      responses: {
        200: listResponse(SkillVersionSchema),
        404: noSkill,
        ...apiErrorResponses,
      },
    }),
    skillParam,
    async (context) => {
      const data = await services.skills.versions(
        context.req.valid('param').skillId,
      );
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.get(
    '/skills/:skillId/versions/:version',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Get a skill version',
      operationId: 'agentsGetSkillVersion',
      ...cliRoute({
        command: 'skill version get',
        args: ['skillId', 'version'],
        flags: { skillId: { name: 'skill' } },
      }),
      description: 'Needs `agents.skills` read.',
      responses: {
        200: dataResponse(SkillVersionDetailSchema),
        404: notFoundAs('The skill or version'),
        ...apiErrorResponses,
      },
    }),
    versionParam,
    async (context) => {
      const { skillId, version } = context.req.valid('param');
      return context.json({
        data: await services.skills.version(skillId, version),
      });
    },
  );
  router.post(
    '/skills/:skillId/versions/:version/restore',
    scoped,
    editableSkill,
    describeRoute({
      tags,
      summary: 'Restore a skill version',
      operationId: 'agentsRestoreSkillVersion',
      ...cliRoute({
        command: 'skill version restore',
        args: ['skillId', 'version'],
        flags: {
          skillId: { name: 'skill' },
          expectedRevision: { name: 'revision' },
        },
        confirm: 'Make this version the current one?',
      }),
      description:
        'The version becomes current again, as a new version. Its creator (at the related level of `agents.agents` edit) or a manager of skills may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
      responses: {
        200: dataResponse(SkillViewSchema),
        400: apiErrorResponse(
          400,
          'The version is the current one (`SKILL_VERSION_CURRENT`).',
        ),
        404: notFoundAs('The skill or version'),
        409: revisionConflict('skill'),
        ...apiErrorResponses,
      },
    }),
    versionParam,
    apiValidator('json', SkillRestoreInput),
    async (context) => {
      const { skillId, version } = context.req.valid('param');
      const restored = await services.skills.restore(
        skillId,
        version,
        caller(context).userId,
        context.req.valid('json').expectedRevision,
      );
      return context.json({ data: await viewOf(context, restored.id) });
    },
  );

  /** A caller who may create skills, or edit some: who may store their files. */
  const mayUpload: MiddlewareHandler<AdminEnv> = async (context, next) => {
    const who = caller(context);
    if (
      !(await who.can('agents.skills', 'manage')) &&
      (await who.scope('agents.agents/edit')) === 'none'
    )
      throw forbidden(
        'This needs agents.skills manage, or the edit action on skills.',
      );
    await next();
  };
  router.post(
    '/skills/uploads',
    scoped,
    mayUpload,
    describeRoute({
      tags,
      summary: 'Upload a skill file or archive',
      operationId: 'agentsUploadSkillFile',
      ...cliRoute({ command: 'skill upload' }),
      description: `Stores one file (the \`file\` field of a multipart body, at most ${SKILL_UPLOAD_MAX_BYTES} bytes) once per content and answers its SHA-256 as \`id\`: a save names it as a file's \`hash\`, an import as its \`archive\`. What no version names is deleted after an hour. Needs \`agents.agents\` manage, or the edit action on skills.`,
      requestBody: skillUploadBody,
      responses: {
        201: dataResponse(SkillUploadSchema, 'Stored.'),
        413: apiErrorResponse(
          413,
          `The file is over ${SKILL_UPLOAD_MAX_BYTES} bytes (\`FILE_TOO_LARGE\`).`,
        ),
        ...apiErrorResponses,
      },
    }),
    bodyLimit({
      maxSize: SKILL_UPLOAD_MAX_BYTES + ENVELOPE,
      onError: () => {
        throw invalid(`An upload is at most ${SKILL_UPLOAD_MAX_BYTES} bytes.`, {
          reason: 'FILE_TOO_LARGE',
          maxBytes: SKILL_UPLOAD_MAX_BYTES,
        });
      },
    }),
    async (context) => {
      let body: Record<string, unknown>;
      try {
        body = await context.req.parseBody();
      } catch {
        throw invalid('Send one file as multipart form data, as `file`.');
      }
      const file = body.file;
      if (!(file instanceof File))
        throw invalid('Send one file as multipart form data, as `file`.');
      return context.json(
        {
          data: await services.skills.upload(
            new Uint8Array(await file.arrayBuffer()),
          ),
        },
        201,
      );
    },
  );
  router.post(
    '/skills/import',
    scoped,
    describeRoute({
      tags,
      summary: 'Import a skill',
      operationId: 'agentsImportSkill',
      ...cliRoute({
        command: 'skill import',
        flags: {
          skillId: {
            name: 'skill',
            description:
              'Import as a new version of this skill instead of a new skill.',
          },
          expectedRevision: { name: 'revision' },
        },
        uploads: {
          archive: {
            upload: 'agentsUploadSkillFile',
            field: 'archive',
            maxBytes: SKILL_UPLOAD_MAX_BYTES,
            description:
              "The zip: SKILL.md (with `name` and `description` in its front matter) at its root or in a single top folder named as `name`, beside the skill's files.",
          },
        },
        examples: [
          'skill import --archive release-notes.zip',
          'skill import --archive release-notes.zip --skill <skill> --revision 3',
        ],
      }),
      description:
        'A zip in the Agent Skills layout, uploaded first (`agentsUploadSkillFile`): a new skill named by its front matter, or with `skillId` a new version of that skill, checked as a save is. Executable files stay executable. A new skill needs `agents.skills` manage; a new version, the right to edit the skill. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
      responses: {
        201: dataResponse(SkillViewSchema, 'Imported.'),
        404: noSkill,
        409: revisionConflict('skill'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', SkillImportSchema),
    async (context) => {
      const input = context.req.valid('json');
      const who = caller(context);
      if (input.skillId) {
        const skill = await services.skills.get(input.skillId);
        if (!(await mayEdit(who, skill.createdById))) {
          if (!(await who.can('agents.skills', 'read')))
            throw notFound('Skill');
          throw forbidden(
            'Only its creator (with the related level of agents.agents edit) or a manager of skills may edit this skill.',
          );
        }
        if (!(await policyAllows('canEdit', skill)))
          throw protectedSkill('edited');
      } else await requireCan(context, 'agents.skills', 'manage');
      const imported = await services.skills.importArchive(who.userId, input);
      return context.json({ data: await viewOf(context, imported.id) }, 201);
    },
  );
  router.get(
    '/skills/:skillId/archive',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Export a skill',
      operationId: 'agentsExportSkill',
      ...cliRoute({
        command: 'skill export',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
        examples: ['skill export <skill> --version 2 --out skills/'],
      }),
      description:
        'A version (the current one by default) as a zip in the Agent Skills layout: `<slug>/SKILL.md` with its front matter, and its files, executable ones with the executable bit. Needs `agents.skills` read.',
      responses: {
        200: {
          description: 'The zip.',
          headers: {
            'Content-Disposition': {
              description: '`attachment`, named `<slug>-v<version>.zip`.',
              schema: { type: 'string' },
            },
          },
          content: {
            'application/zip': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
        404: notFoundAs('The skill or version'),
        ...apiErrorResponses,
      },
    }),
    skillParam,
    apiValidator('query', SkillArchiveQuery),
    async (context) => {
      const archive = await services.skills.exportArchive(
        context.req.valid('param').skillId,
        context.req.valid('query').version,
      );
      return new Response(Buffer.from(archive.bytes), {
        headers: {
          'Content-Type': 'application/zip',
          'Content-Length': String(archive.bytes.length),
          'Content-Disposition': attachmentDisposition(archive.filename),
        },
      });
    },
  );
  router.get(
    '/skills/:skillId/versions/:version/file',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Download a skill file',
      operationId: 'agentsGetSkillFile',
      ...cliRoute({
        command: 'skill file get',
        args: ['skillId', 'version'],
        flags: { skillId: { name: 'skill' } },
        examples: ['skill file get <skill> 3 --path assets/logo.png --out .'],
      }),
      description:
        "One file of a version, as it is stored, named by its path's last part. Needs `agents.skills` read.",
      responses: {
        200: {
          description: 'The file.',
          content: {
            'application/octet-stream': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
        404: notFoundAs('The skill, version or file'),
        ...apiErrorResponses,
      },
    }),
    versionParam,
    apiValidator('query', SkillFileQuery),
    async (context) => {
      const { skillId, version } = context.req.valid('param');
      const file = await services.skills.file(
        skillId,
        version,
        context.req.valid('query').path,
      );
      return new Response(Buffer.from(file.bytes), {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(file.bytes.length),
          'Content-Disposition': attachmentDisposition(
            file.path.split('/').pop() ?? 'file',
          ),
        },
      });
    },
  );

  // Default skills of a working directory, or of a scope the application registers.
  scopedRouter.get(
    '/skillAttachments/:scopeKind/:scopeId',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(false, false),
    describeRoute({
      tags,
      summary: "Get a scope's default skills",
      operationId: 'agentsGetSkillAttachments',
      ...cliRoute({
        command: 'skill attachment get',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `global`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: `default` for global, a working directory id, or the id the application gives.',
          },
        },
      }),
      description:
        'The skills every run gets: global default, then application scopes, then working directories; later scopes override the same slug. Global reads require agents.skills read or manage.',
      responses: {
        200: dataResponse(SkillAttachmentsSchema),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    async (context) =>
      context.json({
        data: {
          skillIds: await services.skills.attached(context.get('target')),
        },
      }),
  );
  scopedRouter.put(
    '/skillAttachments/:scopeKind/:scopeId',
    guard as unknown as MiddlewareHandler<ScopedEnv>,
    scopeOf(false, true),
    describeRoute({
      tags,
      summary: "Replace a scope's default skills",
      operationId: 'agentsReplaceSkillAttachments',
      ...cliRoute({
        command: 'skill attachment set',
        flags: {
          scopeKind: {
            name: 'kind',
            description:
              'The scope kind: `global`, `workdir`, or one the application registers.',
          },
          scopeId: {
            name: 'scope',
            description:
              'The scope: `default` for global, a working directory id, or the id the application gives.',
          },
          skillIds: { name: 'skills' },
        },
        examples: [
          'skill attachment set global default --skills <skill>,<skill>',
          'skill attachment set global default --file empty-skills.json',
          'skill attachment set workdir <workdir> --skills <skill>,<skill>',
        ],
      }),
      description:
        'Makes `skillIds` the skills attached to the scope. Global accepts only default and requires agents.skills manage; other scopes need the right to change that scope. An empty skillIds array clears attachments. Agent attachments are refused. A skill the application keeps out of the scope is refused with 403 `SKILL_PROTECTED` when newly attached.',
      responses: {
        200: dataResponse(SkillAttachmentsSchema),
        400: apiErrorResponse(
          400,
          'A skill id is unknown (`INVALID_ARGUMENT`).',
        ),
        404: noScope,
        ...apiErrorResponses,
      },
    }),
    scopeParam,
    apiValidator('json', SkillIdsSchema),
    async (context) => {
      const target = context.get('target');
      const { skillIds } = context.req.valid('json');
      const canAttach = skillPolicy()?.canAttach;
      if (canAttach) {
        const before = new Set(await services.skills.attached(target));
        const added = new Set(skillIds.filter((id) => !before.has(id)));
        // Only the newly attached skills are read, whatever the library's size.
        for (const skill of await services.skills.list([...added]))
          if (!(await canAttach(skill, target)))
            throw protectedSkill(`attached here (${skill.slug})`);
      }
      return context.json({
        data: { skillIds: await services.skills.attach(target, skillIds) },
      });
    },
  );

  // Runs.
  const runParam = apiValidator('param', RunParams);
  const noRun = notFoundAs('The run');
  const runVisibility =
    'The caller sees the runs they started or own, and runs on visible, non-private subjects with `agents.agents` read.';
  const machineViewer = async (
    context: Context<AdminEnv>,
  ): Promise<RunMachineViewer> => {
    const who = caller(context);
    const manage = await who.can('agents.runners', 'manage');
    const see =
      manage ||
      (await who.can('agents.runners', 'read')) ||
      (await who.can('agents.agents', 'read'));
    return runMachineViewerFor(services.agents, {
      userId: who.userId,
      manage,
      read: see,
    });
  };
  /** Only a caller who may see the run of the path (or, with `manage`, act on it) goes on. */
  const runAccess =
    (action: SettingsAction): MiddlewareHandler<AdminEnv> =>
    async (context, next) => {
      await visibleRun(context, action);
      await next();
    };
  router.get(
    '/runs',
    guard,
    describeRoute({
      tags,
      summary: 'List runs',
      operationId: 'agentsListRuns',
      ...cliRoute({
        command: 'run list',
        flags: {
          subjectId: { name: 'subject' },
          agentId: { name: 'agent' },
          pageSize: { name: 'limit' },
        },
        columns: [
          'id',
          'agentId',
          'subject.kind',
          'subject.id',
          'status',
          'createdAt',
        ],
        examples: ['run list --status failed', 'run list --agent <agent>'],
      }),
      description: `Newest first, a page at a time. ${runVisibility}`,
      responses: {
        200: listResponse(RunSchema, PageTokenMetaSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', RunListQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      const all = await who.can('agents.agents', 'read');
      const runs = await services.runs.list({
        ...(query.subjectKind ? { subjectKind: query.subjectKind } : {}),
        ...(query.subjectId ? { subjectId: query.subjectId } : {}),
        ...(query.agentId ? { agentId: query.agentId } : {}),
        ...(query.status ? { status: query.status } : {}),
        limit: query.pageSize + 1,
        ...(query.pageToken === undefined
          ? {}
          : { cursor: decodePageToken(query.pageToken, RunPosition) }),
        visibility: await visibilityFilter(
          services.tx.read(),
          services.subjects,
          who.userId,
          all,
        ),
      });
      const page = runs.slice(0, query.pageSize);
      const last = page.at(-1);
      const viewer = await machineViewer(context);
      return context.json({
        data: page.map((run) => runForViewer(run, viewer)),
        meta:
          runs.length > query.pageSize && last
            ? {
                nextPageToken: encodePageToken({
                  createdAt: last.createdAt,
                  id: last.id,
                }),
              }
            : {},
      });
    },
  );
  // The agents a subject's run filter offers: those with a run on it the caller may see, removed ones included.
  router.get(
    '/runAgents',
    guard,
    describeRoute({
      tags,
      summary: "List the agents of a subject's runs",
      operationId: 'agentsListRunAgents',
      // UI-only: the options of a run history's agent filter.
      ...cliRoute(false),
      description: `Every agent with at least one run on the subject, removed ones included, by id and name, each once. Counts the runs \`GET /api/agents/runs\` shows the caller: ${runVisibility}`,
      responses: {
        200: listResponse(AgentNameSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', RunAgentsQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      // The same runs `GET /runs` shows: a private subject's only to the people involved.
      const all =
        services.subjects.get(query.subjectKind)?.private !== true &&
        (await who.can('agents.agents', 'read'));
      const ids = await services.runs.agentIds({
        subjectKind: query.subjectKind,
        subjectId: query.subjectId,
        visibility: await visibilityFilter(
          services.tx.read(),
          services.subjects,
          who.userId,
          all,
        ),
      });
      const data = await services.agents.directory(services.tx.read(), ids);
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.get(
    '/runs/:runId',
    guard,
    runAccess('read'),
    describeRoute({
      tags,
      summary: 'Get a run',
      operationId: 'agentsGetRun',
      ...cliRoute({
        command: 'run get',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
      }),
      description: `With its inputs, repositories and usage. ${runVisibility}`,
      responses: {
        200: dataResponse(RunDetailSchema),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: runForViewer(
          await services.runs.detail(context.req.valid('param').runId),
          await machineViewer(context),
        ),
      }),
  );
  router.get(
    '/runs/:runId/brief',
    guard,
    runAccess('read'),
    describeRoute({
      tags,
      summary: "Get a run's brief",
      operationId: 'agentsGetRunBrief',
      ...cliRoute({
        command: 'run brief',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
      }),
      description: `The brief the run's latest attempt was given. ${runVisibility}`,
      responses: {
        200: dataResponse(RunBriefSchema),
        404: notFoundAs('The run or its brief'),
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: await services.runs.brief(context.req.valid('param').runId),
      }),
  );
  router.get(
    '/runs/:runId/events',
    guard,
    runAccess('read'),
    describeRoute({
      tags,
      summary: "List a run's events",
      operationId: 'agentsListRunEvents',
      ...cliRoute({
        command: 'run events',
        args: ['runId'],
        flags: { runId: { name: 'run' }, pageSize: { name: 'limit' } },
        columns: ['seq', 'at', 'type', 'tool'],
      }),
      description: `The run's transcript as JSON pages, in order: a page holds the events after \`after\` (a \`seq\`), up to \`pageSize\`. Repeat \`type\` to filter raw event types before paging; omit it for all events. Keep the same types while paging. Not a stream: to follow a run, ask again with \`after\` set to \`meta.lastSeq\`, when the run's realtime topic announces a change. ${runVisibility}`,
      responses: {
        200: listResponse(RunEventItemSchema, SeqPageMetaSchema),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    apiValidator('query', RunEventsQuery),
    async (context) => {
      const { after, pageSize, pageToken, type } = context.req.valid('query');
      const from =
        pageToken === undefined
          ? (after ?? 0)
          : decodePageToken(pageToken, z.number().int().min(0));
      const page = await services.runs.events(
        context.req.valid('param').runId,
        from,
        pageSize,
        type,
      );
      return context.json({
        data: page.events,
        meta: {
          lastSeq: page.lastSeq,
          ...(page.events.length === pageSize
            ? { nextPageToken: encodePageToken(page.lastSeq) }
            : {}),
        },
      });
    },
  );
  router.post(
    '/runs/:runId/cancel',
    guard,
    runAccess('manage'),
    describeRoute({
      tags,
      summary: 'Cancel a run',
      operationId: 'agentsCancelRun',
      ...cliRoute({
        command: 'run cancel',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
        confirm: 'Cancel this run?',
      }),
      description:
        'A queued run is cancelled at once; a held one is asked to stop. Whoever started or owns it, or a manager of agents, may.',
      responses: {
        200: dataResponse(RunSchema),
        400: apiErrorResponse(400, 'The run has ended (`RUN_NOT_ACTIVE`).'),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: runForViewer(
          await services.runs.cancel(
            context.req.valid('param').runId,
            caller(context).userId,
            undefined,
            // A run's own token stops work as that agent, not as the person it acts for.
            caller(context).run
              ? { byRunId: caller(context).run!.id }
              : undefined,
          ),
          await machineViewer(context),
        ),
      }),
  );
  router.post(
    '/runs/:runId/retry',
    guard,
    runAccess('manage'),
    describeRoute({
      tags,
      summary: 'Retry a run',
      operationId: 'agentsRetryRun',
      ...cliRoute({
        command: 'run retry',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
      }),
      description:
        'Queues a new run with the same input once. Whoever started or owns it, or a manager of agents, may. Repeating a retry returns RUN_ALREADY_RETRIED (FAILED_PRECONDITION) with the replacement run id.',
      responses: {
        200: dataResponse(RunSchema),
        400: apiErrorResponse(
          400,
          'The run cannot be retried (`RUN_NOT_RETRYABLE`) or has already been retried (`RUN_ALREADY_RETRIED`).',
        ),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: runForViewer(
          await services.runs.retry(
            context.req.valid('param').runId,
            caller(context).userId,
            // Display attribution trusts the client header. Other HTTP callers,
            // including API-key scripts, are runRecord; api is for service callers.
            context.req.header('x-nocobase-client') === 'cli'
              ? 'cli'
              : 'runRecord',
          ),
          await machineViewer(context),
        ),
      }),
  );

  /**
   * Whether the usage report covers every run: for a reader of usage (`agents.prices` read), or whom the application's
   * usage policy admits instead; everyone else, a reader of agents included, sees the runs they started or own.
   */
  const usageOfAll = async (who: AdminCaller): Promise<boolean> => {
    const policy = usagePolicy();
    return policy
      ? await policy.coversAllRuns(who)
      : await who.can('agents.prices', 'read');
  };
  router.get(
    '/usage',
    scoped,
    describeRoute({
      tags,
      summary: 'Get the usage report',
      operationId: 'agentsGetUsage',
      ...cliRoute({
        command: 'run usage',
        flags: {
          groupId: { name: 'group' },
          agentId: { name: 'agent' },
          userId: { name: 'user' },
        },
        examples: ['run usage --group-by agent --from 2026-09-01'],
      }),
      description:
        "What runs used and cost, grouped by `groupBy`, over `from` to `to` (UTC days, the last 30 by default, at most 366; with `subjectKind` and `subjectId`, that subject's runs, every day of them up to `to` unless `from` is given). Runs the caller counts on subjects they may no longer see add up to an unnamed row (`key` `''`) by subject or group, and a report of such a subject is empty. Every run for a reader of usage (`agents.prices` read, or whom the application's usage policy admits), otherwise the runs the caller started or owns.",
      responses: {
        200: dataResponse(UsageReportSchema),
        400: apiErrorResponse(
          400,
          '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', UsageQuerySchema),
    async (context) => {
      const who = caller(context);
      const { groupBy, ...filters } = context.req.valid('query');
      return context.json({
        data: await services.reporting.usage(
          {
            userId: who.userId,
            allRuns: await usageOfAll(who),
          },
          {
            ...Object.fromEntries(
              Object.entries(filters).filter(([, value]) => value),
            ),
            groupBy,
          },
        ),
      });
    },
  );

  router.get(
    '/usage/groups',
    scoped,
    describeRoute({
      tags,
      summary: 'List visible groups with run usage',
      operationId: 'agentsListUsageGroups',
      ...cliRoute(false),
      description:
        'The filter options for the usage report. Lists the caller’s visible groups with run usage in the selected UTC date range, using the same run permissions as the report.',
      responses: {
        200: dataResponse(
          z.array(z.object({ id: z.string(), name: z.string() })),
        ),
        400: apiErrorResponse(
          400,
          'The UTC date range is invalid (INVALID_ARGUMENT).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', UsageRangeQuery),
    async (context) => {
      const who = caller(context);
      return context.json({
        data: await services.reporting.usageGroups(
          { userId: who.userId, allRuns: await usageOfAll(who) },
          context.req.valid('query'),
        ),
      });
    },
  );

  // Model use outside runs, including native online agent turns.
  router.get(
    '/usage/models',
    scoped,
    describeRoute({
      tags,
      summary: 'Get the model usage outside runs',
      operationId: 'agentsGetModelUsage',
      ...cliRoute({ command: 'model usage' }),
      description:
        "Model use outside runs, including native online agent turns, over `from` to `to`; with `unattributed=true`, only calls recorded without an agent. Rows only for a reader of usage (`agents.prices` read, or whom the application's usage policy admits).",
      responses: {
        200: dataResponse(ModelUsageReportSchema),
        400: apiErrorResponse(
          400,
          '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ModelUsageQuery),
    async (context) => {
      const who = caller(context);
      const range = Object.fromEntries(
        Object.entries(context.req.valid('query')).filter(([, value]) => value),
      );
      return context.json({
        data: await services.reporting.modelUsage(
          {
            userId: who.userId,
            allRuns: await usageOfAll(who),
          },
          range,
        ),
      });
    },
  );

  // Model prices.
  router.get(
    '/prices',
    scoped,
    can('agents.prices', 'read'),
    describeRoute({
      tags,
      summary: 'Get the model prices',
      operationId: 'agentsGetPrices',
      ...cliRoute({ command: 'model price get' }),
      description:
        'The prices reports estimate costs from, the coding tools paid by subscription, and the models coding tools reported. Needs `agents.prices` read.',
      responses: { 200: dataResponse(PricesSchema), ...apiErrorResponses },
    }),
    async (context) => context.json({ data: await services.prices.list() }),
  );
  router.put(
    '/prices',
    scoped,
    can('agents.prices', 'manage'),
    describeRoute({
      tags,
      summary: 'Replace the model prices',
      operationId: 'agentsReplacePrices',
      ...cliRoute({
        command: 'model price set',
        bodyFile: 'file',
        confirm: 'Replace the whole price table and the subscriptions?',
        examples: ['model price set --file prices.json'],
      }),
      description:
        'Replaces the whole price table and the subscriptions; a model may appear once per source. Needs `agents.prices` manage.',
      responses: {
        200: dataResponse(PricesSchema),
        400: apiErrorResponse(
          400,
          'A model is priced twice for one source (`INVALID_ARGUMENT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ModelPricesSchema),
    async (context) =>
      context.json({
        data: await services.prices.replace(context.req.valid('json')),
      }),
  );

  // A fresh working directory for the next run on a subject.
  router.post(
    '/workspaces/:subjectKind/:subjectId/reset',
    guard,
    async (context, next) => {
      const who = caller(context);
      if (!(await who.can('agents.agents', 'manage'))) {
        const mine = await services.runs.list({
          subjectKind: context.req.param('subjectKind') ?? '',
          subjectId: context.req.param('subjectId') ?? '',
          involvingUserId: who.userId,
          limit: 1,
        });
        if (mine.length === 0)
          throw forbidden(
            'Only someone who started work on it, or a manager of agents, may reset its working directory.',
          );
      }
      await next();
    },
    describeRoute({
      tags,
      summary: 'Reset the working directory of a subject',
      operationId: 'agentsResetWorkspace',
      ...cliRoute({
        command: 'run workspace reset',
        flags: {
          subjectKind: { name: 'kind' },
          subjectId: { name: 'subject' },
        },
        confirm:
          'Start the next run on this subject in a fresh working directory?',
      }),
      description:
        'The next run on the subject starts in a fresh working directory. Whoever started work on it, or a manager of agents, may.',
      responses: { 204: emptyResponse(), ...apiErrorResponses },
    }),
    apiValidator('param', WorkspaceParams),
    async (context) => {
      const { subjectKind, subjectId } = context.req.valid('param');
      await services.runs.resetWorkspace(
        { kind: subjectKind, id: subjectId },
        caller(context).userId,
      );
      return context.body(null, 204);
    },
  );

  // Agents, last: `/:agentId` would otherwise shadow the fixed segments above.
  const agentParam = apiValidator('param', AgentParams);
  const noAgent = notFoundAs('The agent');
  router.get(
    '/',
    guard,
    describeRoute({
      tags,
      summary: 'List agents',
      operationId: 'agentsListAgents',
      ...cliRoute({
        command: 'agent list-all',
        columns: ['id', 'name', 'status', 'unusable', 'busy', 'description'],
        examples: ['agent list-all', 'agent list-all --json'],
      }),
      description:
        'Every agent discovered from runners: one for each coding tool and model they report, with whether it is enabled, what it is good at, where it can run now (team and personal runners, the caller’s own among them), why it cannot take the caller’s work, and whether the caller may change it. With `include=online`, the agents reached over a model API too (`source: online`, with their settings in `online`; `unusable: modelUnavailable` when no enabled model service offers their model). Anyone signed in may read them; only a manager of agents (`agents.agents` manage) changes them.',
      responses: {
        200: listResponse(AgentViewSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', AgentListIncludeQuery),
    async (context) => {
      const who = caller(context);
      const data = await services.views(services.tx.read(), who.userId, {
        canEdit: await who.can('agents.agents', 'manage'),
        includeOnline: context.req.valid('query').include === 'online',
      });
      return context.json({ data, meta: { total: data.length } });
    },
  );
  router.post(
    '/',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Create an online agent',
      operationId: 'agentsCreateOnlineAgent',
      ...cliRoute({
        command: 'agent create',
        flags: {
          description: { name: 'good-at' },
          instructions: { contentFile: true },
        },
        examples: ['agent create --file agent.json'],
      }),
      description:
        'Creates an agent reached over a model API: its name, what it is good at, its instructions, its model (both null to follow the default chat model), what it may use and who may chat with it. It is enabled unless `enabled` is false, and listed with `include=online`. Needs `agents.agents` manage.',
      responses: {
        201: dataResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'A model service, model or skill that does not exist, or a model service without a model.',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', OnlineAgentCreateSchema),
    async (context) =>
      context.json(
        {
          data: await services.onlineAgents.create(
            context.req.valid('json'),
            caller(context).userId,
          ),
        },
        201,
      ),
  );
  router.post(
    '/preview',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Preview an online agent',
      operationId: 'agentsPreviewOnlineAgent',
      ...cliRoute({
        command: 'agent preview',
        flags: { instructions: { contentFile: true } },
        examples: [
          'agent preview --model-service openai --model gpt-5.2 --prompt "Hello"',
        ],
      }),
      description:
        "One answer from an online agent's settings before they are saved: its instructions and model (both null for the default chat model), without tools, skills or the application's data. Nothing is stored and no conversation is created; the model call is recorded in usage like other utility calls. Needs `agents.agents` manage.",
      responses: {
        200: dataResponse(OnlineAgentPreviewSchema),
        400: apiErrorResponse(
          400,
          'No enabled model service offers the model, or the provider refused the call.',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', OnlineAgentPreviewInputSchema),
    async (context) => {
      const input = context.req.valid('json');
      const models = services.models;
      const ref =
        input.modelService && input.model
          ? { modelService: input.modelService, model: input.model }
          : ((await models.services.catalog()).defaultModel ?? null);
      if (!ref)
        throw invalid('No enabled chat model is configured.', {
          field: 'model',
        });
      const started = performance.now();
      const answer = await models.gateway
        .generate({
          model: ref,
          ...(input.instructions?.trim()
            ? { system: input.instructions.trim() }
            : {}),
          prompt: input.prompt,
          maxOutputTokens: 2000,
          source: 'agentPreview',
          signal: context.req.raw.signal,
        })
        .catch((error: unknown) => {
          throw invalid(
            error instanceof Error
              ? error.message
              : 'The model did not answer.',
            { reason: 'MODEL_FAILED' },
          );
        });
      return context.json({
        data: {
          text: answer.text,
          modelService: ref.modelService,
          model: ref.model,
          durationMs: Math.round(performance.now() - started),
          totalTokens: answer.totalTokens ?? null,
        },
      });
    },
  );
  router.get(
    '/:agentId',
    guard,
    describeRoute({
      tags,
      summary: 'Get an agent',
      operationId: 'agentsGetAgent',
      ...cliRoute({
        command: 'agent get',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
      }),
      description:
        'An agent as the Agent page shows it. An application’s own agent, such as a project manager, is answered too.',
      responses: {
        200: dataResponse(AgentViewSchema),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    async (context) => {
      const who = caller(context);
      const agent = await services.agents.get(
        context.req.valid('param').agentId,
      );
      const [data] = await agentViews(services.tx.read(), [agent], {
        availability: services.availability,
        suggestion: services.agents.suggestion,
        userId: who.userId,
        canEdit: await who.can('agents.agents', 'manage'),
        now: services.clock.now(),
        ...(agent.source === 'online'
          ? { onlineModel: await onlineModelResolver(services.models.services) }
          : {}),
      });
      return context.json({ data });
    },
  );
  router.get(
    '/:agentId/conversationSummary',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: "Summarize an agent's conversations",
      operationId: 'agentsSummarizeAgentConversations',
      ...cliRoute({
        command: 'agent conversations',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
      }),
      description:
        'How many conversations people started with the agent in the last 30 days and how many people did, and its latest conversations by title. Only titles: what was said is read by each conversation’s owner alone. Needs `agents.agents` read.',
      responses: {
        200: dataResponse(AgentConversationsSchema),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    async (context) => {
      const agent = await services.agents.get(
        context.req.valid('param').agentId,
      );
      return context.json({
        data: await agentConversations(
          services.tx.read(),
          services.people,
          agent.id,
          services.clock.now(),
        ),
      });
    },
  );
  router.get(
    '/:agentId/history',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: "List an agent's history",
      operationId: 'agentsListAgentHistory',
      ...cliRoute({
        command: 'agent history',
        args: ['agentId'],
        flags: {
          agentId: { name: 'agent' },
          afterRevision: { name: 'after' },
          pageSize: { name: 'limit' },
        },
        columns: ['revision', 'action', 'actorName', 'createdAt'],
      }),
      description:
        "The changes to the agent's configuration, newest first; `afterRevision` reads only those after a revision. A variable is named, never its value. Needs `agents.agents` read.",
      responses: {
        200: listResponse(AgentChangeSchema, PageTokenMetaSchema),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('query', AgentHistoryQuery),
    async (context) => {
      const { afterRevision, pageSize, pageToken } = context.req.valid('query');
      const rows = await services.agents.history(
        context.req.valid('param').agentId,
        {
          ...(afterRevision === undefined ? {} : { afterRevision }),
          limit: pageSize + 1,
          ...(pageToken === undefined
            ? {}
            : { cursor: decodePageToken(pageToken, ChangePosition) }),
        },
      );
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? {
                nextPageToken: encodePageToken({
                  createdAt: last.createdAt,
                  revision: last.revision,
                  id: last.id,
                }),
              }
            : {},
      });
    },
  );
  router.patch(
    '/:agentId',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Update an agent',
      operationId: 'agentsUpdateAgent',
      ...cliRoute({
        command: 'agent update',
        args: ['agentId'],
        flags: {
          agentId: { name: 'agent' },
          description: { name: 'good-at', contentFile: true },
        },
        examples: [
          'agent update <agent> --good-at "Code review" --enabled --expected-revision 2',
          'agent update <agent> --no-enabled --expected-revision 3',
        ],
      }),
      description:
        "Writes what an agent discovered from runners is good at, its default reasoning effort, and enables or disables it, against the revision the edit was made from. An agent is enabled only with a description. Disabling withdraws its queued runs. An application's own agent is changed through the application. Needs `agents.agents` manage.",
      responses: {
        200: dataResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'Enabling without a description (`GOOD_AT_REQUIRED`), an effort its tool does not take (`EFFORT_UNSUPPORTED`), or an application’s own agent (`AGENT_MANAGED`).',
        ),
        404: noAgent,
        409: apiErrorResponse(
          409,
          'Someone changed the agent since the revision named (`REVISION_CONFLICT`, `metadata.revision`).',
        ),
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('json', AgentPatchSchema),
    async (context) => {
      const { agentId } = context.req.valid('param');
      const patch = context.req.valid('json');
      const current = await services.agents.find(services.tx.read(), agentId);
      return context.json({
        data:
          current?.source === 'online'
            ? await services.onlineAgents.update(
                agentId,
                caller(context).userId,
                patch,
              )
            : await services.agents.update(
                agentId,
                caller(context).userId,
                patch,
              ),
      });
    },
  );
  router.delete(
    '/:agentId',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Remove an online agent',
      operationId: 'agentsRemoveOnlineAgent',
      ...cliRoute({
        command: 'agent remove',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
      }),
      description:
        'Removes an agent reached over a model API. Its conversations stay, naming it. The built-in assistant cannot be removed (`AGENT_BUILTIN`), nor the team default (`AGENT_TEAM_DEFAULT`); agents on runners are disabled instead. Needs `agents.agents` manage.',
      responses: {
        204: { description: 'Removed.' },
        400: apiErrorResponse(
          400,
          'The built-in assistant (`AGENT_BUILTIN`) or the team default (`AGENT_TEAM_DEFAULT`).',
        ),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    async (context) => {
      await services.onlineAgents.remove(
        context.req.valid('param').agentId,
        caller(context).userId,
      );
      return context.body(null, 204);
    },
  );
  router.post(
    '/:agentId/reset',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Restore the built-in assistant',
      operationId: 'agentsResetBuiltinAgent',
      ...cliRoute({
        command: 'agent reset',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
        examples: ['agent reset online --expected-revision 3'],
      }),
      description:
        "Returns the built-in assistant's model and what it may use to the built-in settings: the default chat model, any model during a conversation, web search, attachments and the application's data. Its name, purpose, instructions, opening examples and who may chat with it stay. Needs `agents.agents` manage.",
      responses: {
        200: dataResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'Not the built-in assistant (`AGENT_NOT_BUILTIN`).',
        ),
        404: noAgent,
        409: apiErrorResponse(
          409,
          'Someone changed the agent since the revision named (`REVISION_CONFLICT`, `metadata.revision`).',
        ),
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('json', AgentResetSchema),
    async (context) =>
      context.json({
        data: await services.onlineAgents.reset(
          context.req.valid('param').agentId,
          caller(context).userId,
          context.req.valid('json').expectedRevision,
        ),
      }),
  );
  router.get(
    '/:agentId/previewBrief',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: "Preview an agent's full prompt",
      operationId: 'agentsPreviewAgentBrief',
      ...cliRoute({
        command: 'agent brief',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
        examples: [
          'agent brief <agent>',
          'agent brief <agent> --scenario conversation',
        ],
      }),
      description:
        "What a run of the agent would be sent now in a scenario, rendered on a made-up subject whose values are marked `[sample]`: the system prompt in one (the rules, the task, the context and, last, the agent's own prompt) and the first message. `scenario` is a subject kind that offers a sample (for example, `issue` or `conversation`), the application's first by default. Needs `agents.agents` read.",
      responses: {
        200: dataResponse(BriefPreviewSchema),
        400: apiErrorResponse(
          400,
          'The scenario offers no sample, or no scenario is given and none offers one (`INVALID_ARGUMENT`).',
        ),
        404: notFoundAs('The agent'),
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('query', PreviewBriefQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      // The application's own kinds first: a conversation is previewed only when asked for.
      const offered = services.subjects
        .list()
        .filter((binding) => binding.preview);
      const scenario =
        query.scenario ??
        offered.find((binding) => binding.kind !== CONVERSATION_SUBJECT)
          ?.kind ??
        offered[0]?.kind;
      if (!scenario)
        throw invalid('scenario is required: no subject offers a preview.', {
          field: 'scenario',
        });
      return context.json({
        data: await services.briefs.preview(
          context.req.valid('param').agentId,
          scenario,
          { id: who.userId, name: await nameOf(who.userId) },
        ),
      });
    },
  );

  return router;
}

/** A route on the variables or skills of a scope, once `scopeOf` read it. */
interface ScopedEnv {
  Variables: {
    caller: AdminCaller;
    target: {
      readonly scope: VariableScope;
      readonly scopeId: string;
      readonly manage: boolean;
    };
  };
}
