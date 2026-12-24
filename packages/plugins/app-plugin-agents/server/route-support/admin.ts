/** Shared schemas and request helpers for the Agents admin API. */
import { decodePageToken, encodePageToken } from '../kernel/http.js';
import type { RunFilter } from '../core/runs/run.service.js';
import {
  mayAccessRun,
  involvesRun,
  subjectVisibleForRun,
} from '../core/runs/access.js';
import {
  apiErrorResponse,
  apiValidator,
  type ApiResponseObject,
  type OpenAPIV3_1,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type Context, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import {
  levelActionsOf,
  reaches,
  type BusinessKey,
  type Scope,
  type SettingsAction,
  type SettingsItem,
} from '../../shared/access.js';
import { type Skill, type SkillView } from '../../shared/skills.js';
import { type ChatAudience } from '../../shared/agents.js';
import type { Run, RunEventPage } from '../../shared/runs.js';
import type {
  Variable,
  VariableAudit,
  VariableScope,
} from '../../shared/variables.js';
import { type Agents } from '../composition.js';
import { skillPolicyToken, usagePolicyToken } from '../tokens.js';
import {
  runForViewer,
  runMachineViewerFor,
  type RunMachineViewer,
} from '../core/runs/index.js';
import { forbidden, notFound, precondition } from '../kernel/errors.js';
import { type KeyScope } from '@nocobase/authorization/core';
import {
  type Paging,
  type RunListQuery,
  type RunEventsQuery,
  type VariableValueInput,
  AgentParams,
  RunParams,
  ScopeParams,
  SkillParams,
  SkillVersionParams,
  VariableParams,
} from './schemas.js';
import { type OnlineAgentContext } from '../online/agent/types.js';
/** A multipart body of one file, as `file`. */
export const skillUploadBody: OpenAPIV3_1.RequestBodyObject = {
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
export const ENVELOPE: number = 64 * 1024;

/** `filename*` per RFC 5987, so any name survives; the plain `filename` is an ASCII fallback. */
export function attachmentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]|["\\]/gu, '_') || 'file';
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/gu,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/** notFoundAs shared by the Agents HTTP routes. */
export const notFoundAs: (what: string) => ApiResponseObject = (
  what: string,
): ApiResponseObject =>
  apiErrorResponse(
    404,
    `${what} does not exist, or the caller may not see it.`,
  );

/** revisionConflict shared by the Agents HTTP routes. */
export const revisionConflict: (what: string) => ApiResponseObject = (
  what: string,
): ApiResponseObject =>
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

/** caller shared by the Agents HTTP routes. */
export function caller(context: Context<AdminEnv>): AdminCaller {
  return context.get('caller');
}

/** requireCan shared by the Agents HTTP routes. */
export async function requireCan(
  context: Context<AdminEnv>,
  item: SettingsItem,
  action: SettingsAction,
): Promise<AdminCaller> {
  const who = caller(context);
  if (!(await who.can(item, action)))
    throw forbidden(`This needs ${item} ${action} permission.`);
  return who;
}

/** What lets a caller edit a skill (`mayEdit`): managing them all, or a level of the edit action. */
export const SKILL_EDIT_ACTIONS: readonly string[] = [
  'agents.skills/manage',
  ...levelActionsOf('agents.workspace/edit').map(
    ({ name }) => `agents.workspace/${name}`,
  ),
];

/**
 * Whether the caller may change a record of `agents.workspace/edit` related to `relatedTo` (an agent's owner, a skill's
 * creator): managers of skills and `all` change every one, a set of users the ones related to them.
 */
export async function mayEdit(
  who: AdminCaller,
  relatedTo: string | null,
): Promise<boolean> {
  if (await who.can('agents.skills', 'manage')) return true;
  return reaches(await who.scope('agents.workspace/edit'), relatedTo);
}

/** RunPosition shared by the Agents HTTP routes. */
export const RunPosition: z.ZodObject<
  {
    createdAt: z.ZodString;
    id: z.ZodString;
  },
  z.core.$strip
> = z.object({ createdAt: z.string(), id: z.string() });

/** AuditPosition shared by the Agents HTTP routes. */
export const AuditPosition: z.ZodObject<
  {
    at: z.ZodString;
    id: z.ZodString;
  },
  z.core.$strip
> = z.object({ at: z.string(), id: z.string() });

/** ChangePosition shared by the Agents HTTP routes. */
export const ChangePosition: z.ZodObject<
  {
    createdAt: z.ZodString;
    revision: z.ZodNumber;
    id: z.ZodString;
  },
  z.core.$strip
> = z.object({
  createdAt: z.string(),
  revision: z.number(),
  id: z.string(),
});

/** A route on the variables or skills of a scope, once `scopeOf` read it. */
export interface ScopedEnv {
  Variables: {
    caller: AdminCaller;
    target: {
      readonly scope: VariableScope;
      readonly scopeId: string;
      readonly manage: boolean;
    };
  };
}

interface CursorPage<T> {
  data: T[];
  meta: { nextPageToken?: string };
}

/** Shared request helpers for admin endpoints. */
export function adminRequestHelpers(
  services: Agents,
  container: AppPluginApplication['container'],
): {
  runFilter: (query: z.output<typeof RunListQuery>) => RunFilter;
  runPage: (
    context: Context<AdminEnv>,
    runs: Run[],
    pageSize: number,
  ) => Promise<CursorPage<Run>>;
  eventPage: (
    id: string,
    query: z.output<typeof RunEventsQuery>,
  ) => Promise<{
    data: RunEventPage['events'];
    meta: { lastSeq: number; nextPageToken?: string };
  }>;
  cancelRun: (context: Context<AdminEnv>, id: string) => Promise<Run>;
  retryRun: (context: Context<AdminEnv>, id: string) => Promise<Run>;
  variableAudits: (
    target: ScopedEnv['Variables']['target'],
    query: Paging,
  ) => Promise<CursorPage<VariableAudit>>;
  setVariable: (
    target: ScopedEnv['Variables']['target'],
    variableName: string,
    body: z.output<typeof VariableValueInput>,
    userId: string,
  ) => Promise<Variable | null>;
  policyAllows: (
    action: 'canEdit' | 'canDelete',
    skill: Skill,
  ) => Promise<boolean>;
  protectedSkill: (what: string) => import('../kernel/errors.js').ProtocolError;
  can: (
    item: SettingsItem,
    action: SettingsAction,
  ) => MiddlewareHandler<AdminEnv>;
  editableSkill: MiddlewareHandler<AdminEnv>;
  ownScope: (manage: boolean) => MiddlewareHandler<ScopedEnv>;
  scopeOf: (
    withAgent: boolean,
    manage: boolean,
  ) => MiddlewareHandler<ScopedEnv>;
  variableParam: ReturnType<
    typeof apiValidator<typeof VariableParams, 'param'>
  >;
  scopeParam: ReturnType<typeof apiValidator<typeof ScopeParams, 'param'>>;
  scopeAccess: string;
  noScope: ApiResponseObject;
  viewOf: (context: Context<AdminEnv>, id: string) => Promise<SkillView>;
  skillParam: ReturnType<typeof apiValidator<typeof SkillParams, 'param'>>;
  versionParam: ReturnType<
    typeof apiValidator<typeof SkillVersionParams, 'param'>
  >;
  noSkill: ApiResponseObject;
  runParam: ReturnType<typeof apiValidator<typeof RunParams, 'param'>>;
  noRun: ApiResponseObject;
  runVisibility: string;
  machineViewer: (context: Context<AdminEnv>) => Promise<RunMachineViewer>;
  runAccess: (action: SettingsAction) => MiddlewareHandler<AdminEnv>;
  usageOfAll: (who: AdminCaller) => Promise<boolean>;
  agentParam: ReturnType<typeof apiValidator<typeof AgentParams, 'param'>>;
  noAgent: ApiResponseObject;
} {
  /** Whether the skill policy lets `action` happen to the skill; no policy, or no method, allows. */
  const policyAllows = async (
    action: 'canEdit' | 'canDelete',
    skill: Skill,
  ): Promise<boolean> => {
    const check = container.has(skillPolicyToken)
      ? container.resolve(skillPolicyToken)[action]
      : undefined;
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

  /** Ejected routes may only check sign-in before delegating scope authorization here. */
  const scopeOf =
    (withAgent: boolean, manage: boolean): MiddlewareHandler<ScopedEnv> =>
    async (context, next) => {
      const scope = context.req.param('scopeKind');
      const scopeId = context.req.param('scopeId') ?? '';
      if (withAgent) {
        if (scope !== 'agent') throw notFound('Scope');
        await services.agents.get(scopeId);
      } else if (scope !== 'global' || scopeId !== 'default')
        throw notFound('Scope');
      const who = context.get('caller');
      const item = scope === 'agent' ? 'agents.agents' : 'agents.skills';
      if (!(await who.can(item, manage ? 'manage' : 'read'))) {
        if (manage && (await who.can(item, 'read')))
          throw forbidden('You may not change this.');
        throw notFound(scope === 'agent' ? 'Agent' : 'Scope');
      }
      context.set('target', { scope, scopeId, manage });
      await next();
    };
  /** The host resolves work directories and other personal scopes for this user only. */
  const ownScope =
    (manage: boolean): MiddlewareHandler<ScopedEnv> =>
    async (context, next) => {
      const scope = context.req.param('scopeKind') ?? '';
      const scopeId = context.req.param('scopeId') ?? '';
      const userId = context.get('caller').userId;
      if (scope === 'agent' || scope === 'global' || !scopeId)
        throw notFound('Scope');
      const access = await services.scopes.access(scope, scopeId, userId);
      if (!access?.visible) throw notFound('Scope');
      if (manage && !access.manage) throw forbidden('You may not change this.');
      context.set('target', { scope, scopeId, manage: access.manage });
      await next();
    };
  const variableParam = apiValidator('param', VariableParams);
  const scopeParam = apiValidator('param', ScopeParams);
  const scopeAccess = 'Requires access to the indicated scope.';
  const noScope = notFoundAs('The scope');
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
  /** Ejected routes rely on this check to restrict all-run reports to usage readers by default. */
  const usageOfAll = async (who: AdminCaller): Promise<boolean> => {
    const policy = container.has(usagePolicyToken)
      ? container.resolve(usagePolicyToken)
      : undefined;
    return policy
      ? await policy.coversAllRuns(who)
      : await who.can('agents.prices', 'read');
  };
  // Agents, last: `/:agentId` would otherwise shadow the fixed segments above.
  const agentParam = apiValidator('param', AgentParams);
  const noAgent = notFoundAs('The agent');
  return {
    runFilter(query) {
      return {
        ...(query.subjectKind ? { subjectKind: query.subjectKind } : {}),
        ...(query.subjectId ? { subjectId: query.subjectId } : {}),
        ...(query.agentId ? { agentId: query.agentId } : {}),
        ...(query.status ? { status: query.status } : {}),
        limit: query.pageSize + 1,
        ...(query.pageToken === undefined
          ? {}
          : { cursor: decodePageToken(query.pageToken, RunPosition) }),
      };
    },
    async runPage(context, runs, pageSize) {
      const page = runs.slice(0, pageSize);
      const last = page.at(-1);
      const viewer = await machineViewer(context);
      return {
        data: page.map((run) => runForViewer(run, viewer)),
        meta:
          runs.length > pageSize && last
            ? {
                nextPageToken: encodePageToken({
                  createdAt: last.createdAt,
                  id: last.id,
                }),
              }
            : {},
      };
    },
    async eventPage(id, { after, pageSize, pageToken, type }) {
      const from =
        pageToken === undefined
          ? (after ?? 0)
          : decodePageToken(pageToken, z.number().int().min(0));
      const page = await services.runs.events(id, from, pageSize, type);
      return {
        data: page.events,
        meta: {
          lastSeq: page.lastSeq,
          ...(page.events.length === pageSize
            ? { nextPageToken: encodePageToken(page.lastSeq) }
            : {}),
        },
      };
    },
    async cancelRun(context, id) {
      return runForViewer(
        await services.runs.cancel(
          id,
          caller(context).userId,
          undefined,
          // A run's own token stops work as that agent, not as the person it acts for.
          caller(context).run
            ? { byRunId: caller(context).run!.id }
            : undefined,
        ),
        await machineViewer(context),
      );
    },
    async retryRun(context, id) {
      return runForViewer(
        await services.runs.retry(
          id,
          caller(context).userId,
          // Display attribution trusts the client header. Other HTTP callers,
          // including API-key scripts, are runRecord; api is for service callers.
          context.req.header('x-nocobase-client') === 'cli'
            ? 'cli'
            : 'runRecord',
        ),
        await machineViewer(context),
      );
    },
    async variableAudits(target, { pageSize, pageToken }) {
      const rows = await services.variables.audits(
        target,
        pageSize + 1,
        pageToken === undefined
          ? undefined
          : decodePageToken(pageToken, AuditPosition),
      );
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return {
        data,
        meta:
          rows.length > pageSize && last
            ? { nextPageToken: encodePageToken({ at: last.at, id: last.id }) }
            : {},
      };
    },
    async setVariable(target, variableName, body, userId) {
      await services.variables.set(target, variableName, body.value, userId, {
        ...(body.teamRunnersOnly === undefined
          ? {}
          : { teamRunnersOnly: body.teamRunnersOnly }),
        ...(body.fromRunner === undefined
          ? {}
          : { fromRunner: body.fromRunner }),
      });
      const variable = (await services.variables.list(target)).find(
        (item) => item.name === variableName,
      );
      return variable ?? null;
    },
    policyAllows,
    protectedSkill,
    can,
    editableSkill,
    scopeOf,
    ownScope,
    variableParam,
    scopeParam,
    scopeAccess,
    noScope,
    viewOf,
    skillParam,
    versionParam,
    noSkill,
    runParam,
    noRun,
    runVisibility,
    machineViewer,
    runAccess,
    usageOfAll,
    agentParam,
    noAgent,
  };
}

export { runVisibility as visibilityFilter } from '../core/runs/access.js';
export { bodyLimit } from 'hono/body-limit';
export { SKILL_UPLOAD_MAX_BYTES } from '../../shared/skills.js';
export { CONVERSATION_SUBJECT } from '../../shared/conversations.js';
export type { AgentReach } from '../../shared/agents.js';
export type { AgentsVocabulary } from '../../shared/vocabulary.js';
export type { Agents } from '../composition.js';
export type { SkillPolicy } from '../tokens.js';
export type { UsagePolicy } from '../tokens.js';
export { AgentPatchSchema } from '../core/agents/index.js';
export { ChatAgentCreateSchema } from '../core/agents/index.js';
export { agentViews } from '../core/agents/index.js';
export { availableModelGroups } from '../core/agents/index.js';
export { availableModelRows } from '../core/agents/index.js';
export { ModelPricesSchema } from '../core/reports/index.js';
export { runForViewer } from '../core/runs/index.js';
export { SkillIdsSchema } from '../core/skills/index.js';
export { SkillImportSchema } from '../core/skills/index.js';
export { SkillInputSchema } from '../core/skills/index.js';
export { SkillSaveSchema } from '../core/skills/index.js';
export {
  SkillApplyUpdateSchema,
  SkillDismissUpdateSchema,
} from '../core/skills/index.js';
export { forbidden } from '../kernel/errors.js';
export { invalid } from '../kernel/errors.js';
export { notFound } from '../kernel/errors.js';
export { decodePageToken } from '../kernel/http.js';
export { domainRouter } from '../kernel/http.js';
export { encodePageToken } from '../kernel/http.js';
export { WORKDIR_TITLE } from '../kernel/scopes.js';
export { tags } from './openapi.js';
export { AgentActionOptionSchema } from './schemas.js';
export { AgentReachQuery } from './schemas.js';
export { AgentReachSchema } from './schemas.js';
export { AgentChangeSchema } from './schemas.js';
export { AgentHistoryQuery } from './schemas.js';
export { AgentNameSchema } from './schemas.js';
export { AgentSchema } from './schemas.js';
export { AgentViewSchema } from './schemas.js';
export { AvailableModelSchema } from './schemas.js';
export { AvailableModelGroupSchema } from './schemas.js';
export { AvailableModelsQuerySchema } from './schemas.js';
export { BriefPreviewSchema } from './schemas.js';
export { RunnerAgentCreateInputSchema } from './schemas.js';
export { ModelUsageReportSchema } from './schemas.js';
export { PageMetaSchema } from './schemas.js';
export { PageTokenMetaSchema } from './schemas.js';
export { PricesSchema } from './schemas.js';
export { RunBriefSchema } from './schemas.js';
export { RunDetailSchema } from './schemas.js';
export { RunEventItemSchema } from './schemas.js';
export { RunSchema } from './schemas.js';
export { SeqPageMetaSchema } from './schemas.js';
export { SkillArchiveQuery } from './schemas.js';
export { SkillAttachmentsSchema } from './schemas.js';
export { SkillDetailSchema } from './schemas.js';
export { SkillFileQuery } from './schemas.js';
export { SkillUploadSchema } from './schemas.js';
export { SkillSchema } from './schemas.js';
export { SkillVersionDetailSchema } from './schemas.js';
export { SkillVersionSchema } from './schemas.js';
export { SkillShippedUpdateSchema } from './schemas.js';
export { SkillViewSchema } from './schemas.js';
export { UsageReportSchema } from './schemas.js';
export { UserRefSchema } from './schemas.js';
export { VariableAuditSchema } from './schemas.js';
export { VariableSchema } from './schemas.js';
export { VariableValueSchema } from './schemas.js';
export { VocabularySchema } from './schemas.js';
export { AuditListQuery } from './schemas.js';
export { UsageRangeQuery } from './schemas.js';
export { PreviewBriefQuery } from './schemas.js';
export { RunEventsQuery } from './schemas.js';
export { RunAgentsQuery } from './schemas.js';
export { RunListQuery } from './schemas.js';
export { SkillRestoreInput } from './schemas.js';
export { UsageQuerySchema } from './schemas.js';
export { VariableValueInput } from './schemas.js';
export { WorkspaceParams } from './schemas.js';
