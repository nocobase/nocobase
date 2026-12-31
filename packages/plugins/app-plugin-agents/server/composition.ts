import {
  createRunnerDiagnostics,
  type RunnerDiagnostics,
} from './runners/diagnostics.js';
import { OnlineAgentUIStreams } from './online/agent/transport/streams.js';
import type { OnlineAgentRecoveryConfig } from './online/agent/types.js';
import { OnlineAgentConfigurator } from './online/agent/configuration.js';
import { registerChatAgentScope } from './online/agent/chat-agent-scope.js';
import {
  chatAudienceOf,
  mayChat,
  type ChatAudience,
} from '../shared/agents.js';
import { forbidden, invalid } from './kernel/errors.js';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { usableChatAgents } from './core/agents/chat-agents.js';
import { RunnerOnlineAgentAdapter } from './online/agent/runner/backend.js';
import type { ServiceResolver } from '@nocobase/service-provider';
import { OnlineAgentService } from './online/agent/service.js';
import { createSessionManager } from './online/agent/persistence/manager.js';
import { NativeFileInputs } from './online/files/service.js';
import type { FileInputsConfig } from './online/files/types.js';
/**
 * The one place the plugin's services are assembled from their dependencies. The provider binds the result to
 * `agentsToken`; tests call it directly against a real database.
 *
 * Runner agents run on the runners people connect (`runners/`): one long-poll hands out their runs and the jobs of the
 * off-by-default runner build method (`jobs/`) from the runners' shared slots, and jobs open the stored variables they
 * name here. The runner and CLI tarballs the application serves are `distribution/`.
 *
 * Runner reports refresh existing agents and auto-create enabled agents for recommended models (`agents.syncRunner`).
 * Administrators add other reported models from the live available-model list. Subject kinds (what runs work on),
 * scopes, business actions, runner-agent instructions and who holds which action are added later by the application
 * that assembles the plugin (through `subjects`, `scopes`, `actions`, `agents.setDefaults`, `gate`); this plugin
 * brings the
 * `conversation` subject.
 */
import {
  DEFAULT_FILE_UPLOAD_LIMIT,
  type DriveUploadLimit,
} from '@nocobase/app-plugin-file/server';
import type { RunApp } from '@nocobase/agent-protocol';
import { createRunDataPurge } from './core/runs/run-data-purge.js';
import {
  createModelSelectionPolicies,
  type ModelSelectionPolicies,
} from './core/runs/selection.js';
import type { DatabaseConnection, DatabaseManager } from '@nocobase/db';

import {
  createDistService,
  createDownloadTokenService,
  type DownloadTokenService,
  upgradeFor,
  type DistConfig,
  type DistService,
} from './distribution/index.js';
import {
  createJobKindRegistry,
  createJobService,
  type JobService,
} from './jobs/index.js';
import { systemClock, type Clock } from './kernel/clock.js';
import {
  createSealer,
  MODEL_SERVICE_KEY_SECRET_PURPOSE,
  VARIABLES_SECRET_PURPOSE,
  type AgentsSecrets,
} from './kernel/secrets.js';
import { createEventBus, type AgentsEventBus } from './kernel/events.js';
import { createIdSource } from './kernel/ids.js';
import { createPeople, type People } from './kernel/people.js';
import { createSecretMemory } from './kernel/redaction.js';
import { createScopeKinds, type ScopeKindRegistry } from './kernel/scopes.js';
import { createTxRunner, type TxRunner } from './kernel/tx.js';
import {
  createRunnerService,
  createRunnerSweeper,
  createRunnerWorkspaces,
  createSlots,
  createWorkSignal,
  type RunnerService,
  type RunnerSweeper,
  type RunnerWorkspaces,
  type Slots,
  type WorkSignal,
} from './runners/index.js';
import {
  agentViews,
  availableAgents,
  createAgentActionCatalog,
  createAgentService,
  findAgent,
  listAgents,
  type AgentActionCatalog,
  type AgentService,
} from './core/agents/index.js';
import type { Agent, AgentView, AvailableAgent } from '../shared/agents.js';
import {
  createChatAttachments,
  createChatFileStorage,
  createChatSettingsService,
  createConversationService,
  createPageContextKinds,
  type ChatAttachmentService,
  type ChatFileStorage,
  type ChatSettingsService,
  type ConversationService,
  type ResolvedRef,
} from './core/conversations/index.js';
import { createCallerGate, type CallerGate } from './core/callers/index.js';
import {
  createModelUsageRecorder,
  createPriceService,
  createReportService,
  type PriceService,
  type ReportService,
} from './core/reports/index.js';
import {
  createSkillBlobs,
  createSkillService,
  memoryDisk,
  type SkillDisk,
  type SkillService,
} from './core/skills/index.js';
import {
  createVariableService,
  type VariableService,
} from './core/variables/index.js';
import {
  createModelGateway,
  createModelServices,
  type ModelGateway,
  type ModelServices,
} from './online/index.js';
import {
  modelProviders,
  type ModelProviderRegistry,
} from './online/provider-registry.js';
import {
  createBriefPreviewer,
  createBriefSectionRegistry,
  createClaimEligibility,
  createClaimService,
  createGitCredentialService,
  createNpmCredentialRegistry,
  createNpmCredentialService,
  createRepoAccessRegistry,
  createRunMountRegistry,
  createRunnerReports,
  createRunService,
  createOnlineTurnRecorder,
  createAvailability,
  createSubjectRegistry,
  createRunnerView,
  createSweeper,
  resolveAgentCli,
  runsHeldSnapshot,
  openCounts,
  type AgentCli,
  type Availability,
  type BriefPreviewer,
  type ClaimEligibility,
  type ClaimService,
  type GitCredentialService,
  type NpmCredentialRegistry,
  type NpmCredentialService,
  type RunnerReports,
  type RepoAccessRegistry,
  type RunMountRegistry,
  type RunnerView,
  type RunService,
  type SubjectRegistry,
} from './core/runs/index.js';

import { createSandboxProvider } from './online/sandbox/provider.js';
import type { OnlineAgentSandboxOptions } from './online/sandbox/types.js';
/** Display and onboarding metadata for the application's branded CLI (`package.json -> nocobase.cli`). */
export interface AppCliBrandInfo {
  readonly bin: string;
  readonly displayName: string;
  readonly envPrefix?: string;
  readonly hasSkills: boolean;
}

export interface AgentsDeps {
  readonly modelServices?: boolean;
  readonly uiRecovery?: OnlineAgentRecoveryConfig;
  readonly fileInputs?: FileInputsConfig;
  readonly measureOnlineAgent?: (phase: string, durationMs: number) => void;
  readonly resolver?: ServiceResolver;
  readonly sandbox?: OnlineAgentSandboxOptions;
  readonly runRetentionDays?: () => number;
  /** The first back-off of a failed run attempt (`agents.runs.retryBaseDelayMs`); 30 seconds when left out. */
  readonly retryBaseDelayMs?: number;
  readonly database: Pick<DatabaseManager, 'transaction' | 'connection'>;
  readonly idGenerator: { generateString(): string };
  /**
   * Who hands out work, as runners see it. The plugin passes `agents.app`, else the application's name; left out (tests,
   * a standalone composition), the CLI's name, else `defaultRunApp`.
   */
  readonly app?: RunApp;
  /** Where the tarballs of the runner and the CLI are, and which channel and versions to serve (`agents.dist`). */
  readonly dist?: DistConfig;
  /** The application's secrets service (`secrets.keys`); variables and model keys cannot be stored without it. */
  readonly secrets?: AgentsSecrets;
  /** The manifest URL handed to runners, as they reach the server. */
  readonly manifestUrl?: string;
  /** The application CLI a run exposes to its agent (`agents.cli`); named after `app` when left out (`resolveAgentCli`). */
  readonly cli?: Partial<AgentCli>;
  /** Brand metadata for the "Use <App> in agent" onboarding flow, read from `package.json -> nocobase.cli`. */
  readonly cliBrand?: Partial<AppCliBrandInfo>;
  readonly clock?: Clock;
  /** How a runner's claim waits its turn for a run (`claimPace`); real timers when left out. */
  readonly claimPause?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /**
   * Where the contents of skills' files are stored: the application's drive, asked on each use, with the name of the
   * disk a stored file's record holds. Memory when absent, which only tests and a throwaway application should rely on.
   */
  readonly skillDisk?: (recorded?: string) => SkillDisk | Promise<SkillDisk>;
  /** The name of the disk new contents go to, recorded with each. */
  readonly skillDiskName?: () => string | undefined;
  /**
   * Where the files people send in chat are stored: the file plugin's repository and Drive in an application. Without
   * it an upload answers 503 `NOT_IMPLEMENTED`.
   */
  readonly chatFiles?: ChatFileStorage;
  readonly limitForDisk?: (disk?: string) => DriveUploadLimit;
  /** The application's public base path (`/app`, or empty), for the URLs of files sent in chat. */
  readonly basePath?: () => string;
  readonly onError?: (message: string, error: unknown) => void;
}

export interface Agents {
  readonly onlineAgent: OnlineAgentService;
  readonly events: AgentsEventBus;
  readonly tx: TxRunner;
  readonly clock: Clock;
  readonly agents: AgentService;
  /**
   * Per agent, whether it could start work now (an online runner with its tool and model, installed and signed in,
   * among the runners it may use and whose owner's policy lets it), and how many of its runs have not finished.
   */
  readonly availability: Availability;
  /**
   * The agents a person may give work to, read on `conn` (the roster a project manager picks from): enabled agents
   * discovered from runners and reported recently, each with whether a runner would take the person's work now.
   */
  readonly roster: (
    conn: DatabaseConnection,
    userId: string,
  ) => Promise<AvailableAgent[]>;
  /** Every agent as the Agent page shows it to a person, read on `conn`. */
  readonly views: (
    conn: DatabaseConnection,
    userId: string,
    options: { readonly canEdit: boolean },
  ) => Promise<AgentView[]>;
  /**
   * Whether a runner would actually take an agent's work done as a person, by the claim's rules: trust, features and
   * whether it may receive the work's variables. For deciding before a run exists; call it outside a transaction.
   */
  readonly eligibility: ClaimEligibility;
  /** Who runners register with: the application's id and name. */
  readonly app: RunApp;
  /** The application's CLI (`agents.cli`, resolved): what runs talk to it with and what the install script installs. */
  readonly cli: AgentCli;
  /** Brand metadata for the "Use <App> in agent" onboarding UI. */
  readonly cliBrand: AppCliBrandInfo;
  /** The runners people connect (each a runtime): registration, keys, heartbeats, what people change about one. */
  readonly runners: RunnerService;
  readonly diagnostics: RunnerDiagnostics;
  /** Which agents each runner may run and which runs one holds, for the runtimes pages. */
  readonly runnerView: RunnerView;
  /**
   * The working directories runners report: which may go because their subject's work is over, and the disk they
   * take, kept for the runtimes pages.
   */
  readonly workspaces: RunnerWorkspaces;
  /**
   * Jobs: deterministic steps runners execute without a model (a build), of the kinds the application registers; used
   * by the off-by-default runner build method.
   */
  readonly jobs: JobService;
  /** A runner's slots, shared by its runs and its jobs. */
  readonly slots: Slots;
  /** Wakes long-polling runners; notified whenever work may have arrived. */
  readonly signal: WorkSignal;
  /** The runner and CLI tarballs the application serves. */
  readonly dist: DistService;
  /** Short-lived tokens that let the install script download the CLI for one platform. */
  readonly downloadTokens: DownloadTokenService;
  readonly runs: RunService;
  readonly claims: ClaimService;
  readonly selectionPolicies: ModelSelectionPolicies;
  readonly reports: RunnerReports;
  /** Repository credentials a runner asks for while it holds a run (`RepoAccessProvider.issue`). */
  readonly gitCredentials: GitCredentialService;
  /** The private npm registry's token a runner asks for while it holds a run (`NpmCredentialProvider.issue`). */
  readonly npmCredentials: NpmCredentialService;
  /** Marks silent runners offline, then takes back and ends the runs and jobs nobody will finish. */
  readonly sweeper: RunnerSweeper;
  readonly purgeRunData: () => Promise<number>;
  /** Variables of agents, working directories and the scopes the application registers. */
  readonly variables: VariableService;
  /** The skill library and where skills are attached. */
  readonly skills: SkillService;
  /**
   * What a run of an agent on a subject would be told now, and the sections the application adds to every brief
   * (`briefs.sections`).
   */
  readonly briefs: BriefPreviewer;
  /**
   * Directories of files the application places beside the agent: offered per run at claim to runners with the
   * `mounts` feature, served while the runner holds the run.
   */
  readonly mounts: RunMountRegistry;
  /** Who a run's commits name and the short-lived credentials its checkouts push with, as the application gives them. */
  readonly repoAccess: RepoAccessRegistry;
  /** Where the token of NocoBase's private npm registry comes from, as the application gives it. */
  readonly npmCredentialProviders: NpmCredentialRegistry;
  /** Names of people, from the directory the application plugs in. */
  readonly people: People;
  /**
   * The scopes variables and default skills are kept in besides an agent's own: `workdir`, and the ones the
   * application registers, with who may see and change what is kept there.
   */
  readonly scopes: ScopeKindRegistry;
  /** Where the domain a run works on plugs in its context and hears how runs end. */
  readonly subjects: SubjectRegistry;
  /** Which business actions each caller holds, as the application says (`gate.set`). */
  readonly gate: CallerGate;
  /** The business actions an agent has: saved on the agent at creation or by an editor. */
  readonly agentActions: (agent: Agent) => readonly string[];
  /** The business actions an agent may be configured with, as the application offers them. */
  readonly actions: AgentActionCatalog;
  /** What runs used and cost (`usage`), and how they went (`runFigures`), for the application's reports. */
  readonly reporting: ReportService;
  /** The model prices reports estimate costs from. */
  readonly prices: PriceService;
  /** People's conversations with agents: the `conversation` subject kind of runs. */
  readonly conversations: ConversationService;
  /** The files people send with chat messages: uploads, reading them, and purging those never sent. */
  readonly chatAttachments: ChatAttachmentService;
  /** The system default chat agent, and each person's default and "always confirm". */
  readonly chat: ChatSettingsService;
  /**
   * The model services the application calls models of (`agModelServices`), and the gateway that calls them for its
   * embedding, rerank and utility text calls (`embed`, `rerank`, `generate`), such as a knowledge base's search.
   */
  readonly models: {
    readonly enabled?: boolean;
    readonly services: ModelServices;
    readonly gateway: ModelGateway;
    /** The providers a service can use: register one with `providers.register` (`online/provider-registry.ts`). */
    readonly providers: ModelProviderRegistry;
  };
}

/** The application work comes from when nothing names it: the CLI's name, else a neutral one. */
export function defaultRunApp(cli?: Partial<AgentCli>): RunApp {
  const id = cli?.name ?? 'app';
  return { id, name: id };
}

export function createAgents(deps: AgentsDeps): Agents {
  const onError =
    deps.onError ??
    ((message: string, error: unknown) => console.error(message, error));
  const events = createEventBus((error) =>
    onError('Agents event listener failed.', error),
  );
  const tx = createTxRunner(deps.database, events);
  const ids = createIdSource(deps.idGenerator);
  const clock = deps.clock ?? systemClock;
  const subjects = createSubjectRegistry();
  const signal = createWorkSignal();
  const transitions = {
    clock,
    subjects,
    ...(deps.retryBaseDelayMs === undefined
      ? {}
      : { retryBaseDelayMs: deps.retryBaseDelayMs }),
  };
  const app = deps.app ?? defaultRunApp(deps.cli);
  const cli = resolveAgentCli(deps.cli, app);

  const people = createPeople();
  const dist = createDistService(deps.dist);
  const slots = createSlots(runsHeldSnapshot);
  const runners = createRunnerService({
    quotaAgents: (unit) => agents.listActive(unit.conn),
    tx,
    ids,
    clock,
    app,
    people,
    latestRunner: async (runner) =>
      (await upgradeFor(dist, runner))?.latestVersion ?? null,
    // Reports auto-create enabled agents only for recommended models; other models stay in the live available list.
    onReport: (unit, runner) => agents.syncRunner(unit, runner),
  });
  const jobs = createJobService({
    tx,
    ids,
    clock,
    events,
    kinds: createJobKindRegistry(),
    app,
    slotsUsed: (conn, runnerId) => slots.used(conn, runnerId),
    onError,
  });
  const modelServicesEnabled = deps.modelServices !== false;
  const modelServices = createModelServices({
    enabled: modelServicesEnabled,
    tx,
    clock,
    box: createSealer(deps.secrets, MODEL_SERVICE_KEY_SECRET_PURPOSE),
  });
  const modelUsage = createModelUsageRecorder({ tx, ids, clock });
  const gateway = createModelGateway(modelServices, {
    usage: modelUsage,
    onError,
  });
  const actions = createAgentActionCatalog();
  const scopes = createScopeKinds();
  const variables = createVariableService({
    tx,
    ids,
    clock,
    box: createSealer(deps.secrets, VARIABLES_SECRET_PURPOSE),
    people,
    cli: cli.name,
    // An agent's variables are part of its configuration: their changes go into its history, without values.
    onChange: (conn, target, change) =>
      target.scope === 'agent'
        ? agents.noteVariable(conn, target.scopeId, change)
        : Promise.resolve(),
  });
  const fallbackDisk = deps.skillDisk ? undefined : memoryDisk();
  const skills = createSkillService({
    tx,
    ids,
    clock,
    people,
    blobs: createSkillBlobs({
      tx,
      clock,
      disk: deps.skillDisk ?? (() => fallbackDisk!),
      diskName: deps.skillDiskName,
    }),
  });
  const agents: AgentService = createAgentService({
    tx,
    ids,
    clock,
    people,
    ...(modelServicesEnabled
      ? { modelServices: () => modelServices.list() }
      : {}),
    owned: {
      withdrawQueued: async (unit, agentId, byUserId) => {
        await runs.withdrawQueued(
          { agentId, byUserId, detail: 'The agent was disabled.' },
          unit,
        );
      },
    },
  });
  agents.setDefaults(() => ({
    instructions: null,
    actions: actions.defaults(),
  }));
  const eligibility = createClaimEligibility({
    clock,
    runners,
    variables,
  });
  const availability = createAvailability({
    clock,
    runners,
    eligibility,
    openRuns: openCounts,
  });
  const runs = createRunService({
    reconcileCommentConsent: (unit, runId) =>
      claims.reconcileCommentConsent(unit, runId),
    diagnose: (conn, run, agent) => claims.diagnose(conn, run, agent),
    ...transitions,
    tx,
    ids,
    agents,
    cliName: cli.name,
    appName: app.name,
    runners: {
      all: (conn) => runners.all(conn),
      find: (conn, id) => runners.find(conn, id),
      jobsByRunner: (conn) => slots.jobsByRunner(conn),
    },
    eligibility,
    people,
  });
  const sections = createBriefSectionRegistry();
  const mounts = createRunMountRegistry();
  const repoAccess = createRepoAccessRegistry();
  const npmCredentialProviders = createNpmCredentialRegistry();
  // The secrets claims hand out, so what runners report is redacted of them before it is stored.
  const secrets = createSecretMemory();
  const selectionPolicies = createModelSelectionPolicies();
  const claims = createClaimService({
    selectionPolicies,
    runners,
    people,
    sections,
    mounts,
    repoAccess,
    dist,
    slotsHeld: (conn, runnerId) => slots.held(conn, runnerId),
    ...(deps.claimPause ? { pause: deps.claimPause } : {}),
    ...transitions,
    tx,
    ids,
    variables,
    skills,
    manifestUrl: deps.manifestUrl ?? '/api/cli/manifest',
    app,
    cli,
    secrets,
    onClaimFailure: (runId, error) =>
      onError(`Agents could not assemble run ${runId}.`, error),
  });
  const reports = createRunnerReports({
    onOutput: (runId, event) => runnerOnlineAgent.output(runId, event),
    ...transitions,
    tx,
    ids,
    secrets,
    cliName: cli.name,
    appName: app.name,
    onQuota: (unit, runnerId, tool, model, quota, observation) =>
      runners.reportQuota(unit, runnerId, tool, model, quota, observation),
    onModelUnavailable: (unit, runnerId, tool, model) =>
      runners.markModelUnavailable(unit, runnerId, tool, model),
  });
  const gitCredentials = createGitCredentialService({
    tx,
    clock,
    reports,
    repoAccess,
    subjects,
    secrets,
    onError,
  });
  const npmCredentials = createNpmCredentialService({
    tx,
    clock,
    reports,
    providers: npmCredentialProviders,
    secrets,
    onError,
  });
  const sweeper = createRunnerSweeper({
    clock,
    runners,
    runs: createSweeper({
      ...transitions,
      tx,
      ids,
      runners,
      reconcileCommentQueue: () => claims.reconcileCommentQueue(),
    }),
    jobs,
    requests: runs.requests,
  });
  // Jobs open the stored variables they name here.
  jobs.provideSecrets({
    open: (conn, refs, delivery) => variables.forJob(conn, refs, delivery),
  });
  const nativeAvailable = async () =>
    Boolean((await modelServices.defaults()).effectiveChat);
  const chatAgentsFor = async (audience: ChatAudience) =>
    usableChatAgents(await agents.list(), await modelServices.list(), audience);
  const chat = createChatSettingsService({
    tx,
    clock,
    agents,
    nativeAvailable,
    chatAgents: () => chatAgentsFor('all'),
  });
  const basePath = deps.basePath ?? (() => '');
  const chatAttachments = createChatAttachments({
    limitForDisk: deps.limitForDisk ?? (() => DEFAULT_FILE_UPLOAD_LIMIT),
    tx,
    basePath,
    now: () => clock.now(),
    storage:
      deps.chatFiles ??
      createChatFileStorage({
        uploader: () => null,
        disks: () => null,
        disk: () => 'local',
      }),
  });
  const conversations = createConversationService({
    measure: deps.measureOnlineAgent,
    tx,
    ids,
    clock,
    agents,
    runners,
    eligibility,
    runs,
    people,
    settings: chat,
    nativeAvailable,
    onlineAgent: () => onlineAgent,
    chatAgents: chatAgentsFor,
    modelServiceTitles: async () =>
      new Map(
        (await modelServices.list()).map((service) => [
          service.name,
          service.title,
        ]),
      ),
    nativeHistory: async (values) =>
      sessions.native.messages.public(
        await sessions.native.messages.validate(values),
      ),
    nativeNotice: (unit, row, id, parts) =>
      sessions.native.deliver(row.userId, row.id, id, parts, { unit, row }),
    runnerBusy: (id) => runnerOnlineAgent.busy(id),
    nativeActive: (id, persistedRunning) =>
      onlineAgent.producerAvailable(id, persistedRunning),
    contextKinds: createPageContextKinds(),
    attachments: chatAttachments.links,
    basePath,
  });
  const uiStreams = new OnlineAgentUIStreams({
    tx,
    measure: deps.measureOnlineAgent,
    recovery: deps.uiRecovery,
    onError: (error) => onError('OnlineAgent UI recovery failed.', error),
  });
  const configurator = new OnlineAgentConfigurator();
  registerChatAgentScope(configurator, skills);
  const runnerOnlineAgent = new RunnerOnlineAgentAdapter({
    configurator,
    measure: deps.measureOnlineAgent,
    tx,
    conversations,
    streams: uiStreams,
    now: () => clock.now().toISOString(),
    basePath,
    onError: (error) =>
      onError('Runner OnlineAgent synchronization failed.', error),
  });
  const sessions = createSessionManager({
    contextKinds: conversations.contextKinds,
    tx,
    ids,
    attachments: chatAttachments.links,
    basePath,
    now: () => clock.now().toISOString(),
  });
  const fileInputs = new NativeFileInputs({
    connectionFor: (ref) => modelServices.connectionFor(ref),
    files: chatAttachments.service,
    config: deps.fileInputs,
    onWarning: (message) => onError(message, new Error(message)),
  });
  const onlineAgent = new OnlineAgentService({
    linkFirstMessage: conversations.links.linkFirstMessage,
    async chatAgent(context, id) {
      const agent = await findAgent(tx.read(), id);
      if (agent?.source !== 'service' || !agent.chat) return null;
      if (agent.chatRoles?.length) {
        const sets = deps.resolver?.resolve(authorizationToken).permissionSets;
        const identity = context.authorization.identity;
        if (
          !sets ||
          !mayChat(
            agent,
            chatAudienceOf(
              await sets.getEffective(identity),
              (key) => sets.protection(key)?.unrestricted === true,
            ),
          )
        )
          throw forbidden('You may not chat with this agent.');
      }
      if (
        !modelServicesEnabled ||
        !usableChatAgents([agent], await modelServices.list(), 'all').length
      )
        throw invalid('This Chat Agent is unavailable.', {
          reason: 'CHAT_AGENT_UNAVAILABLE',
        });
      return agent.chat;
    },
    nativeEnabled: modelServicesEnabled,
    configurator,
    sandboxProvider: createSandboxProvider({
      skills,
      findAgent: (id) => findAgent(tx.read(), id),
      ...deps.sandbox,
    }),
    runner: runnerOnlineAgent,
    uiStreams,
    sessions,
    ids,
    resolver: deps.resolver,
    webSearch: {
      capabilities: (ref) => modelServices.capabilities(ref),
      search: (request) => gateway.search(request),
    },
    fileInputs,
    onlineTurns: createOnlineTurnRecorder({ tx, ids, clock }),
    model: (ref, sessionId) => fileInputs.model(ref, sessionId),
    defaultModel: async () =>
      (await modelServices.catalog()).defaultModel ?? null,
    onError: (error) =>
      onError('OnlineAgent execution or finalization failed.', error),
  });
  subjects.register(conversations.binding);
  registerCoreContextKinds(conversations, agents, runs);
  const gate = createCallerGate();
  const agentActions = (agent: Agent): readonly string[] => agent.actions;

  events.on('run.queued', () => signal.notify());
  events.on('run.requeued', () => signal.notify());
  events.on('agent.changed', () => signal.notify());
  events.on('job.queued', () => signal.notify());
  events.on('runner.changed', () => signal.notify());
  // The agent's text in a conversation becomes messages as the runner reports it; the run's end and reading the
  // messages catch up on anything missed here.
  events.on('run.events', (event) => {
    if (runnerOnlineAgent.notify(event.runId)) return;
    conversations
      .syncRun(event.runId)
      .catch((error: unknown) =>
        onError(
          `Agents could not record the replies of run ${event.runId}.`,
          error,
        ),
      );
  });
  // The panel shows whether the agent is working: tell the owner when a conversation's run changes.
  events.on('run.changed', (event) => {
    runnerOnlineAgent.notify(event.runId);
    runs
      .get(event.runId)
      .then(async (run) => {
        const conversation = await conversations.homeOf(tx.read(), run);
        if (conversation)
          events.emit({
            type: 'conversation.changed',
            conversationId: conversation.id,
            userId: conversation.userId,
          });
      })
      .catch(() => undefined);
  });

  return {
    diagnostics: createRunnerDiagnostics(() =>
      runners.list({ workspaceDetails: false }),
    ),
    purgeRunData: createRunDataPurge({
      tx,
      retentionDays: deps.runRetentionDays ?? (() => 14),
    }),
    events,
    tx,
    clock,
    agents,
    availability,
    roster: async (conn, userId) =>
      availableAgents(conn, await agents.listActive(conn), {
        availability,
        userId,
        now: clock.now(),
      }),
    views: async (conn, userId, options) => {
      const shown = (await listAgents(conn)).filter(
        (agent) =>
          agent.source === 'runner' ||
          (modelServicesEnabled && agent.source === 'service'),
      );
      return agentViews(conn, shown, {
        availability,
        userId,
        canEdit: options.canEdit,
        now: clock.now(),
        suggestion: agents.suggestion,
        actionsOf: agentActions,
        // Only Chat Agents need the services, which cost a read.
        modelServices: shown.some((agent) => agent.source === 'service')
          ? await modelServices.list()
          : [],
      });
    },
    eligibility,
    app,
    cli,
    cliBrand: {
      bin: deps.cliBrand?.bin ?? cli.name,
      displayName: deps.cliBrand?.displayName ?? app.name,
      ...(deps.cliBrand?.envPrefix
        ? { envPrefix: deps.cliBrand.envPrefix }
        : {}),
      hasSkills: deps.cliBrand?.hasSkills ?? false,
    },
    runners,
    runnerView: createRunnerView({
      agents,
      conversations,
      subjects,
      tx,
      clock,
    }),
    workspaces: createRunnerWorkspaces({ tx, clock, subjects }),
    jobs,
    slots,
    signal,
    dist,
    downloadTokens: createDownloadTokenService({
      tx,
      ids,
      clock,
      product: cli.name,
    }),
    runs,
    claims,
    selectionPolicies,
    reports,
    gitCredentials,
    npmCredentials,
    sweeper,
    variables,
    skills,
    briefs: createBriefPreviewer({
      tx,
      clock,
      subjects,
      skills,
      cliName: cli.name,
      appName: app.name,
      sections,
    }),
    mounts,
    repoAccess,
    npmCredentialProviders,
    people,
    scopes,
    subjects,
    gate,
    agentActions,
    actions,
    reporting: createReportService({
      tx,
      clock,
      people,
      subjects,
      serviceTitles: async () =>
        new Map(
          (await modelServices.list()).map((service) => [
            service.name,
            service.title,
          ]),
        ),
    }),
    prices: createPriceService({
      tx,
      ids,
      clock,
      services: () => modelServices.list(),
    }),
    conversations,
    chatAttachments: chatAttachments.service,
    chat,
    onlineAgent,
    models: {
      enabled: modelServicesEnabled,
      services: modelServices,
      gateway,
      providers: modelProviders,
    },
  };
}

/** The page context kinds this plugin knows: agents the person may wake, and runs they started or own. */
function registerCoreContextKinds(
  conversations: ConversationService,
  agents: AgentService,
  runs: RunService,
): void {
  conversations.contextKinds.register('agent', async (conn, userId, ids) => {
    const found = new Map<string, ResolvedRef>();
    for (const id of ids) {
      const agent = await agents.find(conn, id);
      if (agent && agents.mayInvoke(agent, userId))
        found.set(id, { title: agent.name, key: null, url: null });
    }
    return found;
  });
  conversations.contextKinds.register('run', async (conn, userId, ids) => {
    const found = new Map<string, ResolvedRef>();
    for (const id of ids) {
      const run = await runs.get(id).catch(() => null);
      if (run && (run.actorUserId === userId || run.ownerUserId === userId)) {
        const agent = await agents.find(conn, run.agentId);
        found.set(id, {
          title: `${agent?.name ?? run.agentId} on ${run.subject.kind} ${run.subject.id}`,
          key: null,
          url: null,
        });
      }
    }
    return found;
  });
}
