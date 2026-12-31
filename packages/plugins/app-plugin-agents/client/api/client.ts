/**
 * The browser API of `/api/agents`, typed with the `shared/` view models. One method per endpoint; answers are
 * unwrapped from `{ data }`. Failures throw `ApiClientError` (`status`, `reason`, `domain`). Runners and registration
 * tokens go through the runners' API (`RunnersApi`, `/api/agents/runners`).
 */
import type { QuotaMarkTarget } from '../../shared/quota.js';
import type { RunnerWorkspacePage } from '../../shared/runners.js';

import type { ApiClient } from '@nocobase/app-client';
import type { RunStatus } from '@nocobase/agent-protocol';

import type {
  Agent,
  AgentActionOption,
  AgentReach,
  AgentChange,
  AgentName,
  AgentPatch,
  ChatRole,
  AgentView,
  AvailableModelGroupsPage,
  AvailableModelsPage,
  ModelAvailabilityStatus,
  RunnerAgentCreateInput,
  ChatAgentCreateInput,
  UserRef,
} from '../../shared/agents.js';
import type { AgentTool } from '@nocobase/agent-protocol';
import type { BriefPreview, RunBrief } from '../../shared/briefs.js';
import type { PricesAnswer, PricesInput } from '../../shared/reports.js';
import type {
  CreateModelServiceRequest,
  ModelCatalog,
  ModelCheck,
  ModelConnectionCheckRequest,
  ModelConnectionRequest,
  ModelKind,
  ModelRef,
  ModelProviderOption,
  ModelServiceSaved,
  ModelServiceView,
  ProviderModels,
  UpdateModelServiceRequest,
} from '../../shared/models.js';
import type {
  RegistrationToken,
  RegistrationTokenInput,
  Runner,
  RunnerPatch,
  RunnerRunsPage,
  RunnerSummary,
  RunnerListItem,
} from '../../shared/runners.js';
import type { Run, RunDetail, RunEventPage } from '../../shared/runs.js';
import type {
  Skill,
  SkillDetail,
  SkillImport,
  SkillInput,
  SkillSave,
  SkillShippedUpdate,
  SkillUpload,
  SkillVersion,
  SkillVersionDetail,
  SkillView,
} from '../../shared/skills.js';
import type {
  Variable,
  VariableAudit,
  VariableScope,
  VariableValue,
} from '../../shared/variables.js';
import type {
  ModelUsageReport,
  UsageQuery,
  UsageReport,
} from '../../shared/reports.js';
import type { AgentsVocabulary } from '../../shared/vocabulary.js';
import { RunnersApi } from './runners.js';

type Method = 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type Query = Readonly<Record<string, string | number | boolean | undefined>>;

const BASE = 'agents';
const id = (value: string): string => encodeURIComponent(value);
const pathOf = (path: string): string => (path ? `${BASE}/${path}` : BASE);

/** Drops `undefined` and empty-string entries, so an omitted filter never reaches the query string as `?q=`. */
function cleanQuery(query: Query): Query {
  return Object.fromEntries(
    Object.entries(query).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  );
}

/** A list's answer: its items and what it says about itself. */
interface ListAnswer<T> {
  readonly data: T[];
  readonly meta: Readonly<Record<string, unknown>>;
}

/** Which runs to list; without a subject, every run the caller may see. */
export interface RunListQuery {
  readonly subjectKind?: string;
  readonly subjectId?: string;
  readonly agentId?: string;
  readonly status?: RunStatus;
  readonly pageSize?: number;
}

export class AgentsApi {
  private readonly api: ApiClient;
  /** Runners: the runners' API, which the runner pickers use. */
  private readonly runnersApi: RunnersApi;

  public constructor(
    api: ApiClient,
    private readonly surface: 'settings' | 'me' = 'settings',
  ) {
    this.api = api;
    this.runnersApi = new RunnersApi(api, surface);
  }

  private endpoint(path: string): string {
    if (path.startsWith('settings/')) return path;
    if (path === 'models' || !path) return 'settings/' + pathOf(path);
    if (/^(?:usage|agentNames|runAgents|runs|workspaces)(?:\/|$)/u.test(path))
      return this.surface + '/' + pathOf(path);
    if (/^(?:variables|skillAttachments)\//u.test(path))
      return (
        (/^(?:variables\/agent|skillAttachments\/global)\//u.test(path)
          ? 'settings'
          : 'me') +
        '/' +
        pathOf(path)
      );
    return pathOf(path);
  }

  // Agents

  /** The business actions an agent may be configured with. */
  public agentActions(): Promise<AgentActionOption[]> {
    return this.list('actions');
  }

  /** The services and models of `kind` (chat by default). */
  public async models(kind?: ModelKind): Promise<ModelCatalog> {
    const services = await this.list<ModelCatalog['services'][number]>(
      'models',
      kind && kind !== 'chat' ? { kind } : {},
    );
    return { services };
  }

  /** Whether a model answers a short test request. */
  public checkModel(ref: ModelRef): Promise<ModelCheck> {
    return this.send('checkModel', 'POST', ref);
  }

  // Model services

  public services(): Promise<ModelServiceView[]> {
    return this.list('services');
  }

  /** The providers a service can use: the built-in ones, then those other plugins registered. */
  public modelProviders(): Promise<ModelProviderOption[]> {
    return this.list('modelProviders');
  }

  public createService(
    input: CreateModelServiceRequest,
  ): Promise<ModelServiceSaved> {
    return this.send('services', 'POST', input);
  }

  public updateService(
    name: string,
    input: UpdateModelServiceRequest,
  ): Promise<ModelServiceSaved> {
    return this.send(`services/${id(name)}`, 'PATCH', input);
  }

  public deleteService(name: string): Promise<void> {
    return this.send(`services/${id(name)}`, 'DELETE');
  }

  /** The models a provider lists over a connection being edited or saved. */
  public providerModels(
    connection: ModelConnectionRequest,
  ): Promise<ProviderModels> {
    return this.send('discoverModels', 'POST', connection);
  }

  /** Whether a model answers over a connection being edited or saved. */
  public checkConnection(
    request: ModelConnectionCheckRequest,
  ): Promise<ModelCheck> {
    return this.send('checkConnection', 'POST', request);
  }

  // Model prices

  /** The prices, the coding tools paid by subscription, and the models coding tools reported. */
  public prices(): Promise<PricesAnswer> {
    return this.get('prices');
  }

  /** Replaces the whole price table and the subscriptions. */
  public savePrices(input: PricesInput): Promise<PricesAnswer> {
    return this.send('prices', 'PUT', input);
  }

  /** What the agent would hold were `userId` to wake it: of its business actions, those the person holds. */
  public agentReach(agentId: string, userId: string): Promise<AgentReach> {
    return this.get(`${id(agentId)}/reach`, { userId });
  }

  /** People to pick from (who may use an agent); empty without a directory of people. */
  public userPage(query: {
    q?: string;
    id?: string;
    pageToken?: string;
  }): Promise<ListAnswer<UserRef>> {
    return this.page('users', { ...query, pageSize: 25 });
  }

  public users(): Promise<UserRef[]> {
    return this.list('users');
  }

  public agents(): Promise<AgentView[]> {
    return this.list('');
  }

  /** One row per tool a runner has selected, with its model count and aggregated availability. */
  public availableModelGroups(
    filter: {
      readonly q?: string;
      readonly status?: ModelAvailabilityStatus;
    } = {},
  ): Promise<AvailableModelGroupsPage> {
    return this.api.request<AvailableModelGroupsPage>({
      path: pathOf('availableModels'),
      query: cleanQuery(filter),
    });
  }

  /** One tool's models, a page at a time, whether or not an agent exists for each yet. */
  public availableModelRows(
    tool: AgentTool,
    filter: {
      readonly q?: string;
      readonly status?: ModelAvailabilityStatus;
      readonly page?: number;
      readonly pageSize?: number;
    } = {},
  ): Promise<AvailableModelsPage> {
    return this.api.request<AvailableModelsPage>({
      path: pathOf('availableModels'),
      query: cleanQuery({ tool, ...filter }),
    });
  }

  /** Creates and enables an agent for a tool and model from the available models list. */
  public createRunnerAgent(input: RunnerAgentCreateInput): Promise<Agent> {
    return this.send('runnerAgents', 'POST', input);
  }

  /** Adds a Chat Agent for each listed chat model of a model service. */
  public createChatAgents(input: ChatAgentCreateInput): Promise<Agent[]> {
    return this.send<Agent[]>('chatAgents', 'POST', input);
  }

  /** Removes a Chat Agent; its conversations stay readable. */
  public deleteAgent(agentId: string): Promise<void> {
    return this.send(id(agentId), 'DELETE');
  }

  public agent(agentId: string): Promise<AgentView> {
    return this.get('settings/agents/' + id(agentId));
  }

  /** Every agent's name, removed ones and the application's own included, for the runs that name them. */
  public agentNames(): Promise<AgentName[]> {
    return this.list('agentNames');
  }

  /**
   * What the agent is good at, its default effort, whether it is enabled; against `patch.expectedRevision`, 409
   * `REVISION_CONFLICT` when it changed since.
   */
  /** The roles an agent's chat may be limited to. */
  public chatRoles(): Promise<ChatRole[]> {
    return this.list('chatRoles');
  }

  public updateAgent(agentId: string, patch: AgentPatch): Promise<Agent> {
    return this.send(id(agentId), 'PATCH', patch);
  }

  /** The agent's history, newest first; with `afterRevision`, the changes made after it. */
  public agentHistory(
    agentId: string,
    afterRevision?: number,
  ): Promise<AgentChange[]> {
    return this.list(
      `${id(agentId)}/history`,
      afterRevision === undefined ? {} : { afterRevision },
    );
  }

  /** What a run of the agent would be sent now in `scenario` (a subject kind), on a made-up subject; the first by default. */
  public briefPreview(
    agentId: string,
    scenario: string | null,
  ): Promise<BriefPreview> {
    return this.get(
      `${id(agentId)}/previewBrief`,
      scenario ? { scenario } : {},
    );
  }

  // Runners

  public runners(): Promise<RunnerListItem[]> {
    return this.runnersApi.runners();
  }

  public clearQuota(runnerId: string, target: QuotaMarkTarget): Promise<void> {
    return this.runnersApi.clearQuota(runnerId, target);
  }
  public runnerWorkspaces(
    runnerId: string,
    status = 'all',
    page = 1,
  ): Promise<RunnerWorkspacePage> {
    return this.runnersApi.runnerWorkspaces(runnerId, status, page);
  }
  public runner(runnerId: string): Promise<RunnerSummary> {
    return this.runnersApi.runner(runnerId);
  }

  /** A runner's latest runs, newest first. */
  public runnerRuns(
    runnerId: string,
    cursor?: string,
  ): Promise<RunnerRunsPage> {
    return this.runnersApi.runnerRuns(runnerId, cursor);
  }

  public createRegistrationToken(
    input: RegistrationTokenInput,
  ): Promise<RegistrationToken> {
    return this.runnersApi.createRegistrationToken(input);
  }

  public updateRunner(
    runnerId: string,
    patch: RunnerPatch,
  ): Promise<Omit<Runner, 'quotaRevision'>> {
    return this.runnersApi.updateRunner(runnerId, patch);
  }

  public revokeRunner(
    runnerId: string,
  ): Promise<Omit<Runner, 'quotaRevision'>> {
    return this.runnersApi.revokeRunner(runnerId);
  }

  public deleteRunner(runnerId: string): Promise<void> {
    return this.runnersApi.deleteRunner(runnerId);
  }

  /** What runs used and cost (`USAGE_ROUTE`); needs the usage page's grant. */
  public usage(query: UsageQuery): Promise<UsageReport> {
    return this.get('usage', { ...query });
  }

  public usageGroups(query: {
    readonly from?: string;
    readonly to?: string;
  }): Promise<AgentName[]> {
    return this.get('usage/groups', { ...query });
  }

  /** What model calls outside runs used (`MODEL_USAGE_ROUTE`); needs the usage page's grant. */
  public modelUsage(query: {
    readonly from?: string;
    readonly to?: string;
  }): Promise<ModelUsageReport> {
    return this.get('usage/models', { ...query });
  }

  /** What the application calls the subjects runs work on and the scopes of variables and skills. */
  public vocabulary(): Promise<AgentsVocabulary> {
    return this.get('vocabulary');
  }

  // Variables (an agent's, a working directory's, or a scope the application registers)

  public variables(scope: VariableScope, scopeId: string): Promise<Variable[]> {
    return this.list(`variables/${scope}/${id(scopeId)}`);
  }

  /**
   * Creates or replaces a variable; the value is never read back except through `revealVariables`. Without `value`,
   * an existing variable keeps its value and changes only what `options` says. `fromRunner` keeps no value: the
   * runner that takes a run provides it.
   */
  public async setVariable(
    scope: VariableScope,
    scopeId: string,
    name: string,
    value: string | undefined,
    options: {
      readonly teamRunnersOnly?: boolean;
      readonly fromRunner?: boolean;
    } = {},
  ): Promise<void> {
    await this.send<Variable>(
      `variables/${scope}/${id(scopeId)}/${id(name)}`,
      'PUT',
      {
        ...(value === undefined ? {} : { value }),
        ...(options.teamRunnersOnly === undefined
          ? {}
          : { teamRunnersOnly: options.teamRunnersOnly }),
        ...(options.fromRunner === undefined
          ? {}
          : { fromRunner: options.fromRunner }),
      },
    );
  }

  public deleteVariable(
    scope: VariableScope,
    scopeId: string,
    name: string,
  ): Promise<void> {
    return this.send(`variables/${scope}/${id(scopeId)}/${id(name)}`, 'DELETE');
  }

  /** Every value of the scope; recorded in its audit log. */
  public async revealVariables(
    scope: VariableScope,
    scopeId: string,
  ): Promise<VariableValue[]> {
    return this.send<VariableValue[]>(
      `variables/${scope}/${id(scopeId)}/reveal`,
      'POST',
    );
  }

  public variableAudits(
    scope: VariableScope,
    scopeId: string,
  ): Promise<VariableAudit[]> {
    // The latest 100, the most a page holds: the access log filters them by variable.
    return this.list(`variables/${scope}/${id(scopeId)}/audits`, {
      pageSize: 100,
    });
  }

  // Skills

  public skills(): Promise<Skill[]> {
    return this.list('skills');
  }

  public skill(skillId: string): Promise<SkillView> {
    return this.get(`skills/${id(skillId)}`);
  }

  public createSkill(input: SkillInput): Promise<SkillDetail> {
    return this.send('skills', 'POST', input);
  }

  /** Saves a new version, made against `save.expectedRevision`; 409 `REVISION_CONFLICT` when another save came first. */
  public saveSkill(skillId: string, save: SkillSave): Promise<SkillView> {
    return this.send(`skills/${id(skillId)}`, 'PATCH', save);
  }

  /** Deletes the skill and detaches it everywhere. */
  public deleteSkill(skillId: string): Promise<void> {
    return this.send(`skills/${id(skillId)}`, 'DELETE');
  }

  public skillVersions(skillId: string): Promise<SkillVersion[]> {
    return this.list(`skills/${id(skillId)}/versions`);
  }

  public skillVersion(
    skillId: string,
    version: number,
  ): Promise<SkillVersionDetail> {
    return this.get(`skills/${id(skillId)}/versions/${version}`);
  }

  /** Makes `version` current again, as a new version, when the skill is still at `expectedRevision`. */
  public restoreSkillVersion(
    skillId: string,
    version: number,
    expectedRevision: number,
  ): Promise<SkillView> {
    return this.send(
      `skills/${id(skillId)}/versions/${version}/restore`,
      'POST',
      { expectedRevision },
    );
  }

  /** The newer content the application ships for a changed skill, to compare. */
  public skillShippedUpdate(skillId: string): Promise<SkillShippedUpdate> {
    return this.get(`skills/${id(skillId)}/shippedUpdate`);
  }

  /** Takes the reviewed content (`hash`) as a new version. */
  public applySkillShippedUpdate(
    skillId: string,
    hash: string,
    expectedRevision: number,
  ): Promise<SkillView> {
    return this.send(`skills/${id(skillId)}/applyShippedUpdate`, 'POST', {
      hash,
      expectedRevision,
    });
  }

  /** Keeps the skill as it is: this content is not offered again. */
  public dismissSkillShippedUpdate(
    skillId: string,
    hash: string,
  ): Promise<SkillView> {
    return this.send(`skills/${id(skillId)}/dismissShippedUpdate`, 'POST', {
      hash,
    });
  }

  /** Stores a file (or a zip to import) for a save or an import to name by its `id`. */
  public async uploadSkillFile(file: Blob): Promise<SkillUpload> {
    const form = new FormData();
    form.append('file', file);
    const answer = await this.api.request<{ readonly data: SkillUpload }>({
      path: pathOf('skills/uploads'),
      method: 'POST',
      body: form,
    });
    return answer.data;
  }

  /** A zip in the Agent Skills layout as a new skill, or as a new version of `input.skillId`. */
  public importSkill(input: SkillImport): Promise<SkillView> {
    return this.send('skills/import', 'POST', input);
  }

  /** A version (the current one by default) as a zip. */
  public exportSkill(skillId: string, version?: number): Promise<Blob> {
    return this.blob(
      `skills/${id(skillId)}/archive`,
      version === undefined ? undefined : { version },
    );
  }

  /** One file of a version, as stored. */
  public skillFile(
    skillId: string,
    version: number,
    path: string,
  ): Promise<Blob> {
    return this.blob(`skills/${id(skillId)}/versions/${version}/file`, {
      path,
    });
  }

  /** The skills attached to a working directory or a registered scope, as defaults for every run there. */
  public async scopeSkills(scope: string, scopeId: string): Promise<string[]> {
    const { skillIds } = await this.get<{ readonly skillIds: string[] }>(
      `skillAttachments/${scope}/${id(scopeId)}`,
    );
    return skillIds;
  }

  public async setScopeSkills(
    scope: string,
    scopeId: string,
    skillIds: readonly string[],
  ): Promise<string[]> {
    const result = await this.send<{ readonly skillIds: string[] }>(
      `skillAttachments/${scope}/${id(scopeId)}`,
      'PUT',
      { skillIds },
    );
    return result.skillIds;
  }

  // Runs

  public runs(query: RunListQuery = {}): Promise<Run[]> {
    return this.list('runs', { ...query });
  }

  public run(runId: string): Promise<RunDetail> {
    return this.get(`runs/${id(runId)}`);
  }

  /** The transcript after `after` (a `seq`), at most `pageSize` events. */
  public async runEvents(
    runId: string,
    after: number,
    pageSize = 500,
  ): Promise<RunEventPage> {
    const page = await this.page<RunEventPage['events'][number]>(
      `runs/${id(runId)}/events`,
      { after, pageSize },
    );
    return { events: page.data, lastSeq: Number(page.meta.lastSeq ?? after) };
  }

  /** The brief the run's latest attempt was given; `BRIEF_NOT_FOUND` before its first claim. */
  public runBrief(runId: string): Promise<RunBrief> {
    return this.get(`runs/${id(runId)}/brief`);
  }

  /** The next run on the subject starts from a fresh working directory (a new checkout). */
  public resetWorkspace(subjectKind: string, subjectId: string): Promise<void> {
    return this.send(
      `workspaces/${id(subjectKind)}/${id(subjectId)}/reset`,
      'POST',
    );
  }

  public cancelRun(runId: string): Promise<Run> {
    return this.send(`runs/${id(runId)}/cancel`, 'POST');
  }

  /** The new run that retries `runId`. */
  public retryRun(runId: string): Promise<Run> {
    return this.send(`runs/${id(runId)}/retry`, 'POST');
  }

  private async list<T>(path: string, query?: Query): Promise<T[]> {
    return (await this.page<T>(path, query)).data;
  }

  private page<T>(path: string, query?: Query): Promise<ListAnswer<T>> {
    return this.read<ListAnswer<T>>(path, query);
  }

  private async blob(path: string, query?: Query): Promise<Blob> {
    const stream = await this.api.stream({
      path: this.endpoint(path),
      ...(query ? { query } : {}),
    });
    return new Response(stream).blob();
  }

  private async get<T>(path: string, query?: Query): Promise<T> {
    return (await this.read<{ readonly data: T }>(path, query)).data;
  }

  private read<T>(path: string, query?: Query): Promise<T> {
    const clean = query
      ? Object.fromEntries(
          Object.entries(query).filter(
            ([, value]) => value !== undefined && value !== '',
          ),
        )
      : undefined;
    return this.api.request<T>({
      path: this.endpoint(path),
      ...(clean && Object.keys(clean).length > 0 ? { query: clean } : {}),
    });
  }

  private async send<T = void>(
    path: string,
    method: Method,
    json?: unknown,
  ): Promise<T> {
    const answer = await this.api.request<{ readonly data: T } | undefined>({
      path: this.endpoint(path),
      method,
      ...(json === undefined ? {} : { json }),
    });
    return answer?.data as T;
  }
}
