/** Shared schemas and request helpers for the Agents runnerAdmin API. */
import { z } from 'zod';
import type { QuotaMarkTarget } from '../../shared/quota.js';
import type { ApiResponseObject } from '@nocobase/app-server/router';
import { getRequestTranslator } from '@nocobase/i18n/server';
import {
  AgentToolSchema,
  MIN_PROTOCOL_VERSION,
  PROTOCOL_VERSION,
} from '@nocobase/agent-protocol';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
} from '@nocobase/app-server/router';
import { type Context } from 'hono';
import { type SettingsAction, type SettingsItem } from '../../shared/access.js';
import {
  workspaceCategory,
  workspaceSummary,
  type RunnerHeldItem,
  type RunnerWorkspacePage,
  runnerListItem,
  type RunnerListItem,
  type Runner,
  type RunnerSummary,
  type RunnerWorkTarget,
} from '../../shared/runners.js';
import { ACTIVE, runsRepo } from '../core/runs/run.store.js';
import { type Agents } from '../composition.js';
import { runnerForViewer } from '../core/runs/runner-view.js';
import { upgradeFor } from '../distribution/index.js';
import { forbidden, notFound } from '../kernel/errors.js';
import { RunnerParams } from './schemas.js';
/** Who is asking, and whether one of this plugin's settings grants is theirs. */
export interface AdminCaller {
  readonly userId: string;
  can(item: SettingsItem, action: SettingsAction): Promise<boolean>;
}

export interface AdminEnv {
  Variables: { caller: AdminCaller; runnerToManage: Runner };
}

/** caller shared by the Agents HTTP routes. */
export function caller(context: Context<AdminEnv>): AdminCaller {
  return context.get('caller');
}

/** Where a manager revoking someone else's runner is recorded: the application's logger. */
export interface AdminAuditLogger {
  info(details: Readonly<Record<string, unknown>>, message: string): void;
}

export interface AdminRoutesOptions {
  /** Without one, the record goes to the console. */
  readonly logger?: AdminAuditLogger;
}

/** conversationLabel shared by the Agents HTTP routes. */
export function conversationLabel(
  context: Context,
): (title: string | null) => string {
  const t = getRequestTranslator(context, '@nocobase/app-plugin-agents');
  return (title) =>
    title === null
      ? t('runnerConversation.other')
      : t('runnerConversation.title', {
          title: title || t('runnerConversation.untitled'),
        });
}

interface WorkspaceQuery {
  page: number;
  pageSize: number;
  status: 'all' | ReturnType<typeof workspaceCategory>;
}

function workspaceQuery(): z.ZodType<WorkspaceQuery> {
  return z.object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .default(1)
      .describe('One-based workspace page.'),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(50)
      .describe('Workspace rows per page, from 1 to 100.'),
    status: z
      .enum(['all', 'active', 'retained', 'ended'])
      .default('all')
      .describe(
        'All directories, active subjects, retained directories needing verification, or ended directories eligible for cleanup.',
      ),
  });
}

function quotaInput(): z.ZodType<QuotaMarkTarget> {
  return z.strictObject({
    tool: AgentToolSchema.describe(
      'The coding tool whose quota mark is selected.',
    ),
    scope: z
      .enum(['tool', 'provider', 'model'])
      .describe('The scope of the selected quota mark.'),
    target: z
      .string()
      .max(200)
      .describe('The provider or model id; empty for a whole-tool mark.'),
    window: z
      .string()
      .min(1)
      .max(100)
      .optional()
      .describe(
        'The selected usage window; every window of the target when left out.',
      ),
  });
}

function workspacePage(
  runner: Runner,
  seesMachine: boolean,
  query: WorkspaceQuery,
): RunnerWorkspacePage {
  const visible = runnerForViewer(
    {
      ...runner,
      workspaceUsage: runner.workspaceUsage
        ? workspaceSummary(runner.workspaceUsage)
        : null,
    },
    seesMachine,
  );

  const usage = visible.workspaceUsage;
  if (!usage)
    return {
      data: [],
      meta: {
        total: 0,
        page: query.page,
        pageSize: query.pageSize,
        usage: null,
      },
    };
  const { workspaces, ...totals } = usage;
  const rows = workspaces.filter(
    (workspace) =>
      query.status === 'all' || workspaceCategory(workspace) === query.status,
  );
  return {
    data: rows.slice(
      (query.page - 1) * query.pageSize,
      query.page * query.pageSize,
    ),
    meta: {
      total: rows.length,
      page: query.page,
      pageSize: query.pageSize,
      usage: totals,
    },
  };
}

/** Shared request helpers for runnerAdmin endpoints. */
export function runnerAdminRequestHelpers(services: Agents): {
  workspaceQuery: typeof workspaceQuery;
  quotaInput: typeof quotaInput;
  workspacePage: typeof workspacePage;
  runnerDetail: (
    context: Context<AdminEnv>,
    runner: Runner,
  ) => Promise<RunnerSummary>;
  heldWork: (
    runnerId: string,
    runs: readonly RunnerHeldItem[],
  ) => Promise<{ data: RunnerHeldItem[]; meta: { total: number } }>;
  runnerParam: ReturnType<typeof apiValidator<typeof RunnerParams, 'param'>>;
  notVisible: ApiResponseObject;
  revokeErrors: Readonly<Record<string, ApiResponseObject>>;
  can: (
    who: AdminCaller,
    item: SettingsItem,
    action: SettingsAction,
  ) => Promise<boolean>;
  runnerRights: (
    context: Context<AdminEnv>,
    runner: Runner,
    inactive?: ReadonlySet<string>,
  ) => Promise<{
    readonly see: boolean;
    readonly edit: boolean;
    readonly revoke: boolean;
    readonly machine: boolean;
  }>;
  takesOf: (
    runners: readonly Runner[],
  ) => Promise<ReadonlyMap<string, readonly RunnerWorkTarget[]>>;
  summarizeRunner: (
    context: Context<AdminEnv>,
    runner: Runner,
    takes: ReadonlyMap<string, readonly RunnerWorkTarget[]>,
    prefetched?: {
      readonly held: ReadonlyMap<
        string,
        {
          runs: number;
          jobs: number;
          byTool: Record<string, number>;
        }
      >;
      readonly inactive: ReadonlySet<string>;
    },
  ) => Promise<Omit<RunnerSummary, 'recentRunsCount'>>;
  revocableRunner: (context: Context<AdminEnv>) => Promise<Runner>;
  visibleRunner: (context: Context<AdminEnv>) => Promise<Runner>;
} {
  const runnerParam = apiValidator('param', RunnerParams);
  const notVisible = apiErrorResponse(
    404,
    'The runner does not exist, or the caller may not see it.',
  );
  const revokeErrors = {
    ...apiErrorResponses,
    403: apiErrorResponse(
      403,
      "Only the runner's owner or a manager of runners (`agents.runners` manage) may revoke or delete it.",
    ),
    404: notVisible,
  };
  const grants = new WeakMap<AdminCaller, Map<string, Promise<boolean>>>();
  const can = (
    who: AdminCaller,
    item: SettingsItem,
    action: SettingsAction,
  ): Promise<boolean> => {
    let cached = grants.get(who);
    if (!cached) {
      cached = new Map();
      grants.set(who, cached);
    }
    const key = `${item}/${action}`;
    let value = cached.get(key);
    if (!value) {
      value = who.can(item, action);
      cached.set(key, value);
    }
    return value;
  };
  const seesEveryRunner = (who: AdminCaller): Promise<boolean> =>
    can(who, 'agents.runners', 'read');
  /** Whether the caller may wake at least one agent; asked once per request. */
  const usesAgents = new WeakMap<AdminCaller, Promise<boolean>>();
  const mayUseAgents = (who: AdminCaller): Promise<boolean> => {
    let found = usesAgents.get(who);
    if (!found) {
      found = services.agents
        .list()
        .then((agents) =>
          agents.some((agent) => services.agents.mayInvoke(agent, who.userId)),
        );
      usesAgents.set(who, found);
    }
    return found;
  };
  /** Whether nobody can act as the runner's owner: none recorded, or one the directory reports disabled or deleted. */
  const ownerGone = async (runner: Runner): Promise<boolean> =>
    runner.ownerUserId === null ||
    (
      await services.people.inactive(services.tx.read(), [runner.ownerUserId])
    ).has(runner.ownerUserId);
  /** What the caller may do with a runner, or 404 when they may not see it. */
  const runnerRights = async (
    context: Context<AdminEnv>,
    runner: Runner,
    inactive?: ReadonlySet<string>,
  ): Promise<{
    readonly see: boolean;
    readonly edit: boolean;
    readonly revoke: boolean;
    readonly machine: boolean;
  }> => {
    const who = caller(context);
    const own = runner.ownerUserId === who.userId;
    const revoke = own || (await can(who, 'agents.runners', 'manage'));
    const edit =
      own ||
      (revoke &&
        (inactive
          ? !runner.ownerUserId || inactive.has(runner.ownerUserId)
          : await ownerGone(runner)));
    const see = revoke || (await seesEveryRunner(who));
    const machine = revoke || (see && (await mayUseAgents(who)));
    return { see, edit, revoke, machine };
  };
  /** The agents each runner takes. */
  const takesOf = async (
    runners: readonly Runner[],
  ): Promise<ReadonlyMap<string, readonly RunnerWorkTarget[]>> =>
    runners.length > 0
      ? services.runnerView.takes(runners)
      : new Map<string, readonly RunnerWorkTarget[]>();
  const summarizeRunner = async (
    context: Context<AdminEnv>,
    runner: Runner,
    takes: ReadonlyMap<string, readonly RunnerWorkTarget[]>,
    prefetched?: {
      readonly held: ReadonlyMap<
        string,
        { runs: number; jobs: number; byTool: Record<string, number> }
      >;
      readonly inactive: ReadonlySet<string>;
    },
  ): Promise<Omit<RunnerSummary, 'recentRunsCount'>> => {
    const rights = await runnerRights(context, runner, prefetched?.inactive);
    const held =
      prefetched?.held.get(runner.id) ??
      (await services.slots.held(services.tx.read(), runner.id));
    const visible = runnerForViewer(runner, rights.machine);
    return {
      ...visible,
      activeRuns: held.runs,
      activeJobs: held.jobs,
      activeByTool: held.byTool ?? {},
      takes: takes.get(runner.id) ?? [],
      canManage: rights.edit,
      canManageTools:
        runner.ownerUserId === caller(context).userId ||
        (runner.trust === 'team' &&
          (await can(caller(context), 'agents.runners', 'manage'))),
      canChangeTrust: rights.edit,
      canRevoke: rights.revoke,
      canClearQuota: rights.revoke,
      updateVersion:
        (await upgradeFor(services.dist, runner))?.latestVersion ?? null,
      requiredProtocol: { min: MIN_PROTOCOL_VERSION, max: PROTOCOL_VERSION },
      offersJobs: services.jobs.kinds().length > 0,
    };
  };
  /** The runner named in the path if the caller may revoke or delete it: 404 when they may not see it, else 403. */
  const revocableRunner = async (
    context: Context<AdminEnv>,
  ): Promise<Runner> => {
    const runner = await services.runners.get(
      context.req.param('runnerId') ?? '',
    );
    const rights = await runnerRights(context, runner);
    if (!rights.see) throw notFound('Runner');
    if (!rights.revoke)
      throw forbidden(
        "Only the runner's owner or a manager of runners may revoke or delete it.",
      );
    return runner;
  };
  // Runners.
  /** The runner named in the path, or 404 when the caller may not see it. */
  const visibleRunner = async (context: Context<AdminEnv>): Promise<Runner> => {
    const runner = await services.runners.get(
      context.req.param('runnerId') ?? '',
    );
    if (!(await runnerRights(context, runner)).see) throw notFound('Runner');
    return runner;
  };
  return {
    workspaceQuery,
    quotaInput,
    workspacePage,
    async runnerDetail(context, runner) {
      return {
        ...(await summarizeRunner(
          context,
          {
            ...runner,
            workspaceUsage: runner.workspaceUsage
              ? {
                  ...workspaceSummary(runner.workspaceUsage),
                  workspaces: [],
                }
              : null,
          },
          await takesOf([runner]),
        )),
        recentRunsCount: await services.runnerView.recentCount(runner.id),
      };
    },
    async heldWork(runnerId, runs) {
      const jobs = (await services.jobs.list({ runnerId, limit: 200 })).filter(
        (job) => job.status === 'dispatched' || job.status === 'running',
      );
      const data: RunnerHeldItem[] = [
        ...runs,
        ...jobs.map((job) => ({
          id: job.id,
          kind: 'job' as const,
          title: job.title ?? job.kind,
          status: job.status as RunnerHeldItem['status'],
          startedAt: job.startedAt ?? job.dispatchedAt,
          path: null,
        })),
      ];
      return { data, meta: { total: data.length } };
    },
    runnerParam,
    notVisible,
    revokeErrors,
    can,
    runnerRights,
    takesOf,
    summarizeRunner,
    revocableRunner,
    visibleRunner,
  };
}

// Both list routes have already selected the authorized runners. Batch all lookups for the selected rows.
export async function runnerList(
  services: Agents,
  context: Context<AdminEnv>,
  all: readonly Runner[],
): Promise<RunnerListItem[]> {
  if (!all.length) return [];
  const { takesOf, summarizeRunner } = runnerAdminRequestHelpers(services);
  const conn = services.tx.read();
  const inactive = await services.people.inactive(conn, [
    ...new Set(
      all.flatMap((runner) => (runner.ownerUserId ? [runner.ownerUserId] : [])),
    ),
  ]);
  const jobs = await services.slots.jobsByRunner(conn);
  const runs = await runsRepo(conn).findMany({
    filter: (f) =>
      f.or([...ACTIVE.map((status) => f.string('status').eq(status))]),
    select: (s) => s.fields('runnerId', 'tool'),
  });
  const held = new Map<
    string,
    { runs: number; jobs: number; byTool: Record<string, number> }
  >(
    all.map((runner) => [
      runner.id,
      {
        runs: 0,
        jobs: jobs.get(runner.id) ?? 0,
        byTool: {},
      },
    ]),
  );
  for (const run of runs) {
    const item = run.runnerId ? held.get(run.runnerId) : undefined;
    if (item) {
      item.runs++;
      if (run.tool) item.byTool[run.tool] = (item.byTool[run.tool] ?? 0) + 1;
    }
  }
  const takes = await takesOf(all);
  const now = services.clock.now().getTime();
  return Promise.all(
    all.map(async (runner): Promise<RunnerListItem> => {
      const summary = await summarizeRunner(context, runner, takes, {
        held,
        inactive,
      });
      return runnerListItem(summary, now);
    }),
  );
}

export { requestToolDetection } from '../runners/tool-detection.js';
export { runnerListItem } from '../../shared/runners.js';
export { workspaceCategory } from '../../shared/runners.js';
export { workspaceSummary } from '../../shared/runners.js';
export { AgentToolSchema } from '@nocobase/agent-protocol';
export type { Runner } from '../../shared/runners.js';
export type { RunnerHeldItem } from '../../shared/runners.js';
export type { RunnerListItem } from '../../shared/runners.js';
export type { Agents } from '../composition.js';
export { runnerForViewer } from '../core/runs/runner-view.js';
export { runnerPublicData } from '../core/runs/runner-view.js';
export { forbidden } from '../kernel/errors.js';
export { notFound } from '../kernel/errors.js';
export { domainRouter } from '../kernel/http.js';
export { ACTIVE } from '../core/runs/run.store.js';
export { runsRepo } from '../core/runs/run.store.js';
export { tags } from './openapi.js';
export { RegistrationTokenInputSchema } from './schemas.js';
export { RegistrationTokenSchema } from './schemas.js';
export { RegistrationTokenListQuery } from './schemas.js';
export { RegistrationTokenSummarySchema } from './schemas.js';
export { RunnerHeldItemSchema } from './schemas.js';
export { RunnerPatchInput } from './schemas.js';
export { RunnerRecentRunSchema } from './schemas.js';
export { RunnerRunsQuery } from './schemas.js';
export { RunnerRunsPageMetaSchema } from './schemas.js';
export { RunnerSchema } from './schemas.js';
export { RunnerSummarySchema } from './schemas.js';
export { RunnerWorkspaceSchema } from './schemas.js';
export { RunnerWorkspacePageMetaSchema } from './schemas.js';
export { RunnerListItemSchema } from './schemas.js';
