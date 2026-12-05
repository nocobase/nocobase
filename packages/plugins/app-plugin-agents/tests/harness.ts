import { createDriveManager, type AppDriveConfig } from '@nocobase/drive';
import {} from '@nocobase/app-plugin-file/server';
/**
 * A real database for the service and route tests, this plugin's migrations applied, and the services assembled
 * with a clock the test moves. The database is on the dialect `NOCOBASE_TEST_DB_DIALECT` selects, SQLite when it is
 * unset; each harness provisions its own and drops it again.
 *
 * The domain a run works on is faked: subjects of kind `sample` get a fixed context, and how runs end is recorded.
 */
import {
  createSecretsService,
  type SecretsService,
} from '@nocobase/app-server/secrets';
import type { AuthorizationContext } from '@nocobase/authorization/core';
import { createTestI18nRuntime } from '@nocobase/i18n/testing';
import { createI18nMiddleware } from '@nocobase/i18n/server';
import serverLocales from '../server/locales/index.js';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import {
  HEADERS,
  PROTOCOL_VERSION,
  ProtocolError,
  RUNNER_ROUTES,
  type ClaimRequest,
  type RegisterRequest,
  type RunPayload,
  type RunnerFeature,
  type AgentTool,
  type ToolInfo,
  type ToolPolicy,
} from '@nocobase/agent-protocol';
import { createTestDatabase } from '@nocobase/app-testing/server';
import type { DatabaseManager, MigrationSource } from '@nocobase/db';
import { type MiddlewareHandler, Hono } from 'hono';

import type {
  BusinessKey,
  Scope,
  SettingsAction,
  SettingsItem,
} from '../shared/access.js';
import type { AgentStatus, RunnerModelEntry } from '../shared/agents.js';
import { agentsRepo } from '../server/core/agents/agent.store.js';
import { replaceAttachments } from '../server/core/skills/skill.store.js';

/** An agent a test sets up: what the application's own agents take, and the fields only tests change directly. */
export interface TestAgentInput {
  readonly id?: string;
  readonly name?: string;
  readonly description?: string | null;
  readonly modelEntries?: readonly RunnerModelEntry[];
  readonly instructions?: string | null;
  readonly actions?: readonly string[];
  readonly skillIds?: readonly string[];
  readonly maxConcurrentRuns?: number;
  readonly maxAttempts?: number;
  readonly toolPolicy?: Partial<ToolPolicy> | null;
  readonly status?: AgentStatus;
  /**
   * `runner`: kept as one discovered from runners, with its first entry's tool and model and reported now, so the Agent
   * page lists it; the application's own (`system`) by default.
   */
  readonly source?: 'runner' | 'system';
}
import { composeSkillMarkdown } from '../shared/skills.js';
import type { RunnerTrust } from '../shared/runners.js';
import type { DistConfig } from '../server/distribution/index.js';
import type { Run } from '../shared/runs.js';
import { createAgents, type Agents } from '../server/composition.js';
import { memoryDisk } from '../server/core/skills/index.js';
import type { ChatFileStorage } from '../server/core/conversations/index.js';
import type {
  SubjectAssembly,
  SubjectDir,
  SubjectScope,
} from '../server/core/runs/index.js';
import { createAdminRoutes, type AdminEnv } from '../server/routes/admin.js';
import type { SkillPolicy, UsagePolicy } from '../server/tokens.js';
import { createChatRoutes } from '../server/routes/chat.js';
import { RunnerAgentCreateInputSchema } from '../server/routes/schemas.js';
import { domainRouter } from '../server/kernel/http.js';
import {
  resolveAgentDefinitions,
  type DefinitionsInput,
} from '../server/core/agents/definitions.js';
import { modelProviderOf } from '../server/online/provider-registry.js';
import { AgentPatchSchema } from '../server/core/agents/index.js';
import { createModelRoutes } from '../server/online/routes.js';
import { createRunRoutes } from '../server/routes/run.js';
import { createRunRequestRoutes } from '../server/routes/run-requests.js';
import { createRosterRoutes } from '../server/routes/roster.js';
import {
  createAdminRoutes as createRunnersAdminRoutes,
  type AdminEnv as RunnersAdminEnv,
} from '../server/routes/runners/admin.js';
import { createDistRoutes } from '../server/routes/runners/dist.js';
import { createRunnerRoutes } from '../server/routes/runners/runner.js';
import type { OnlineAgentRecoveryConfig } from '../server/online/agent/types.js';

const MIGRATIONS = path.resolve(import.meta.dirname, '../database/migrations');
const PACKAGE = '@nocobase/app-plugin-agents';

/** A `SKILL.md` naming and describing a skill. */
export function skillMd(
  name: string,
  description: string,
  body: string = `# ${name}\n`,
): string {
  return composeSkillMarkdown({ name, description }, body);
}

export interface FakeClock {
  now(): Date;
  advance(ms: number): void;
}

export interface Harness {
  readonly database: DatabaseManager;
  readonly services: Agents;
  /** The services again, for the runners' side (`runners.runners`, `runners.jobs`, `runners.sweeper`). */
  readonly runners: Agents;
  /** One pass of the sweeper, which marks silent runners offline, then sweeps the runs and the jobs. */
  sweep(): Promise<{
    readonly runnersOffline: number;
    readonly requeued: number;
    readonly failed: number;
    readonly cancelled: number;
    readonly jobs: { requeued: number; failed: number; cancelled: number };
    readonly requestsExpired: number;
  }>;
  readonly clock: FakeClock;
  /** Where the contents of skills' files are stored. */
  readonly disk: ReturnType<typeof memoryDisk>;
  /** The bytes of files sent in chat, by key (`stored`); `removed` the keys deleted. */
  readonly chatFiles: {
    readonly stored: Map<string, Uint8Array>;
    readonly removed: string[];
  };
  /** The API as mounted under `/api`. */
  readonly app: Hono;
  /** Runs that ended, in order, as the work sink heard them. */
  readonly finished: Run[];
  /** Makes the fake context provider throw, to test failed assembly. */
  failAssembly: boolean;
  /**
   * The samples whose work is over, as the fake subject's `workspaces.settled` says; undefined for a subject kind that
   * cannot say (no `workspaces` member).
   */
  settled: Set<string> | undefined;
  /** The working directories the fake subject has. */
  dirs: SubjectDir[];
  /** The scopes (a registered `team`) whose variables and skills the fake subject's runs get. */
  scopes: SubjectScope[];
  /** What the fake subject adds to the turn of a resumed or a fresh session. */
  sessionNotes: { resumed?: string; fresh?: string };
  /** An enabled agent (unless `status` says otherwise), as the application's own agents are kept. */
  createAgent(input?: TestAgentInput): Promise<string>;
  /** Disables an agent as a manager of agents does (its queued runs withdrawn), or enables it again. */
  disableAgent(id: string): Promise<void>;
  enableAgent(id: string): Promise<void>;
  registerRunner(options?: RunnerOptions): Promise<RegisteredRunner>;
  enqueue(
    agentId: string,
    subjectId?: string,
    options?: { actorUserId?: string; text?: string },
  ): Promise<string>;
  /**
   * A request to the API (paths without `/api`): JSON body, runner key or run token, and for the people's routes the
   * caller.
   */
  request(
    method: string,
    path: string,
    options?: RequestOptions,
  ): Promise<{ status: number; body: any; headers: Headers }>;
  close(): Promise<void>;
}

export interface RunnerOptions {
  readonly name?: string;
  readonly features?: readonly RunnerFeature[];
  readonly trust?: RunnerTrust;
  readonly ownerUserId?: string | null;
  readonly tools?: readonly ToolInfo[];
  /** The tools the registration token enables; omitted for every tool. */
  readonly enabledTools?: readonly AgentTool[] | null;
  readonly slots?: number;
  /** Its own limits per coding tool, as it registers with them. */
  readonly toolSlots?: RegisterRequest['toolSlots'];
  /** What its owner's local policy lets it take, as it reports it. */
  readonly policy?: RegisterRequest['policy'];
}

export interface RegisteredRunner {
  readonly runnerId: string;
  readonly key: string;
}

export interface RequestOptions {
  readonly body?: unknown;
  readonly runnerKey?: string;
  readonly runToken?: string;
  /** For the people's routes: who asks, and which settings actions they hold (`agents.agents/read`). */
  readonly user?: string;
  readonly can?: readonly string[];
  /** For the people's routes: the levels of business actions (`agents.agents/edit=related`). */
  readonly scope?: readonly string[];
  readonly headers?: Readonly<Record<string, string>>;
  /** A multipart body in place of `body`. */
  readonly form?: FormData;
}

/**
 * Chat files in memory, standing in for the file plugin's repository: a row as it inserts one (the file's fixed
 * columns and the uploader), its bytes in `bytes` under the row's key.
 */
function memoryChatFiles(
  database: DatabaseManager,
  clock: FakeClock,
  disk: string,
): ChatFileStorage & {
  readonly stored: Map<string, Uint8Array>;
  readonly removed: string[];
} {
  const stored = new Map<string, Uint8Array>();
  const removed: string[] = [];
  const read = (key: string): Uint8Array => {
    const found = stored.get(key);
    if (!found) throw new Error(`No stored file ${key}.`);
    return found;
  };
  return {
    stored,
    removed,
    async store(file, uploaderId) {
      const id = randomUUID();
      const key = `chat/${id}`;
      stored.set(key, new Uint8Array(await file.arrayBuffer()));
      const dot = file.name.lastIndexOf('.');
      const at = clock.now();
      await database
        .connection()
        .repository('agChatAttachments')
        .createOne({
          values: {
            id,
            disk,
            key,
            filename: file.name,
            ext: dot > 0 ? file.name.slice(dot + 1).toLowerCase() : '',
            mimeType: file.type || 'application/octet-stream',
            size: file.size,
            uploaderId,
            conversationId: null,
            messageId: null,
            createdAt: at,
            updatedAt: at,
          },
        });
      return id;
    },
    bytes: (object) => Promise.resolve(read(object.key)),
    stream: (object) => {
      const data = read(object.key);
      return Promise.resolve(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(data);
            controller.close();
          },
        }),
      );
    },
    remove: (object) => {
      stored.delete(object.key);
      removed.push(object.key);
      return Promise.resolve();
    },
  };
}

/** A fresh database on the test dialect, with no migrations applied; `drop` removes it. */
export async function openDatabase(): Promise<{
  database: DatabaseManager;
  drop: () => Promise<void>;
}> {
  const testDatabase = await createTestDatabase();
  return {
    database: testDatabase.database,
    drop: () => testDatabase.destroy(),
  };
}

/** A secrets service over a fixed test key. */
export function testSecrets(
  keys: { version: number; key: string }[] = [
    { version: 1, key: 'a'.repeat(64) },
  ],
): SecretsService {
  return createSecretsService({ keys });
}

export async function createHarness(
  options: {
    readonly migrations?: readonly MigrationSource[];
    readonly modelServices?: boolean;
    /** The `agents` configuration's services and agents (`docs/agents-config.md`), with `env` for `apiKeyEnv`. */
    readonly config?: DefinitionsInput;
    readonly env?: Readonly<Record<string, string>>;
    readonly uiRecovery?: OnlineAgentRecoveryConfig;
    readonly drive?: AppDriveConfig;
    readonly measureOnlineAgent?: (phase: string, durationMs: number) => void;
    /** `null` for an application without secrets keys. */
    readonly secrets?: SecretsService | null;
    readonly dist?: DistConfig;
    readonly retryBaseDelayMs?: number;
    /** How a claim waits its turn (`claimPace`); skipped by default, so a test sees who is first, not how long. */
    readonly claimPause?: (ms: number, signal?: AbortSignal) => Promise<void>;
    /** The application's skill policy the admin routes enforce. */
    readonly skillPolicy?: SkillPolicy;
    readonly usagePolicy?: UsagePolicy;
  } = {},
): Promise<Harness> {
  const testDatabase = await createTestDatabase({
    template: true,
    migrations: [
      { directory: MIGRATIONS, packageName: PACKAGE },
      ...(options.migrations ?? []),
    ],
  });
  const { database, destroy: drop } = testDatabase;

  let current = Date.parse('2026-10-01T00:00:00.000Z');
  const clock: FakeClock = {
    now: () => new Date(current),
    advance: (ms) => {
      current += ms;
    },
  };
  let next = 0;
  let runnerCount = 0;
  const idGenerator = {
    generateString: () => String((next += 1)).padStart(8, '0'),
  };
  const disk = memoryDisk();
  const drive = createDriveManager(
    options.drive ?? {
      default: 'memory',
      disks: {
        memory: { driver: 'fs', location: '/unused', visibility: 'private' },
      },
    },
  );
  const chatFiles = memoryChatFiles(
    database,
    clock,
    options.drive?.default ?? 'memory',
  );
  const services = createAgents({
    modelServices: options.modelServices,
    ...(options.config
      ? {
          definitions: resolveAgentDefinitions(options.config, {
            provider: (type) => modelProviderOf(type),
            env: (name) => options.env?.[name],
          }),
        }
      : {}),
    limitForDisk: (disk) => drive.getUploadLimit(disk),
    measureOnlineAgent: options.measureOnlineAgent,
    uiRecovery: options.uiRecovery,
    database,
    idGenerator,
    chatFiles,
    basePath: () => '/main',
    // The application the tests stand in for: Acme, with its `acme` CLI.
    app: { id: 'acme', name: 'Acme' },
    skillDisk: () => disk,
    ...(options.dist ? { dist: options.dist } : {}),
    ...(options.retryBaseDelayMs === undefined
      ? {}
      : { retryBaseDelayMs: options.retryBaseDelayMs }),
    ...(options.secrets === null
      ? {}
      : { secrets: options.secrets ?? testSecrets() }),
    clock,
    claimPause: options.claimPause ?? (async () => undefined),
    onError: () => undefined,
  });

  if (options.config) await services.applyConfiguration();
  const runners = services;
  const finished: Run[] = [];
  const harness = {
    failAssembly: false,
    settled: undefined,
    dirs: [],
    scopes: [],
    sessionNotes: {},
  } as {
    failAssembly: boolean;
    settled: Set<string> | undefined;
    dirs: SubjectDir[];
    scopes: SubjectScope[];
    sessionNotes: { resumed?: string; fresh?: string };
  };
  services.subjects.register({
    kind: 'sample',
    title: { key: 'subjects.sample', ns: 'test' },
    path: '/samples/{id}',
    triggers: { nudge: { key: 'triggers.nudge', ns: 'test' } },
    // A made-up sample, rendered as a real one would be.
    preview: {
      assemble: (_conn, claim): Promise<SubjectAssembly> =>
        Promise.resolve({
          subject: {
            key: `SMP-${claim.run.subject.id}`,
            title: '[sample] A sample',
            url: '/samples/sample',
            noun: 'sample',
          },
          task: 'Work on the sample.',
          context: '[sample] Sample context',
          turn: {
            prompt: claim.inputs.map((input) => input.text).join('\n'),
          },
          data: {},
          dirs: [],
          scopes: [],
        }),
    },
    context: {
      assemble(_conn, claim): Promise<SubjectAssembly> {
        if (harness.failAssembly)
          return Promise.reject(new Error('The sample is gone.'));
        return Promise.resolve({
          subject: {
            key: `SMP-${claim.run.subject.id}`,
            url: `/samples/SMP-${claim.run.subject.id}`,
            noun: 'sample',
          },
          task: 'Work on the sample.',
          context: `Sample ${claim.run.subject.id}`,
          turn: {
            prompt: claim.inputs.map((input) => input.text).join('\n'),
            ...harness.sessionNotes,
          },
          data: { sampleId: claim.run.subject.id },
          dirs: harness.dirs,
          scopes: harness.scopes,
        });
      },
    },
    sink: {
      onRunFinished(_tx, run) {
        finished.push(run);
        return Promise.resolve();
      },
    },
    get workspaces() {
      const settled = harness.settled;
      return settled === undefined
        ? undefined
        : {
            settled: (_conn: unknown, ids: readonly string[]) =>
              Promise.resolve(new Set(ids.filter((id) => settled.has(id)))),
          };
    },
  });

  const guard: MiddlewareHandler<AdminEnv> = async (context, next) => {
    const user = context.req.header('x-test-user');
    if (!user) throw new ProtocolError('UNAUTHORIZED', 'Sign in first.');
    const grants = (context.req.header('x-test-can') ?? '')
      .split(',')
      .filter(Boolean);
    // `agents.agents/edit=related`: the levels of business actions; `related` reaches the caller alone.
    const levels = new Map(
      (context.req.header('x-test-scope') ?? '')
        .split(',')
        .filter(Boolean)
        .map((entry) => entry.split('=') as [string, string]),
    );
    context.set('caller', {
      userId: user,
      onlineContext: {
        user: { id: user },
        credentials: { kind: 'test-session', userId: user },
        authorization: {
          identity: { principal: { type: 'user', id: user } },
        } as AuthorizationContext,
      },
      can: (item: SettingsItem, action: SettingsAction) =>
        Promise.resolve(
          grants.includes(`${item}/${action}`) ||
            (action === 'read' && grants.includes(`${item}/manage`)),
        ),
      scope: (key: BusinessKey) => {
        const level = levels.get(key) ?? 'none';
        return Promise.resolve(
          (level === 'related' ? { users: [user] } : level) as Scope,
        );
      },
      // `x-test-roles`: the caller's permission sets; `x-test-unrestricted: yes` (root) chats with every agent.
      chatAudience: () =>
        Promise.resolve(
          context.req.header('x-test-unrestricted') === 'yes'
            ? ('all' as const)
            : new Set(
                (context.req.header('x-test-roles') ?? '')
                  .split(',')
                  .filter(Boolean),
              ),
        ),
    });
    await next();
  };
  // A person as `guard` has it, or a run by its token: the run's owner, and the subject it works on.
  const personOrRun: MiddlewareHandler<AdminEnv> = async (context, next) => {
    const token = context.req.header(HEADERS.runToken);
    if (!token) return guard(context, next);
    const { run } = await services.runs.authenticateToken(token);
    context.set('caller', {
      userId: run.actorUserId,
      can: () => Promise.resolve(false),
      scope: () => Promise.resolve('none' as Scope),
      chatAudience: () => Promise.resolve(new Set<string>()),
      run: {
        id: run.id,
        subjectKind: run.subjectKind,
        subjectId: run.subjectId,
      },
    });
    await next();
  };
  const runnersGuard: MiddlewareHandler<RunnersAdminEnv> = async (
    context,
    next,
  ) => {
    const user = context.req.header('x-test-user');
    if (!user) throw new ProtocolError('UNAUTHORIZED', 'Sign in first.');
    const grants = (context.req.header('x-test-can') ?? '')
      .split(',')
      .filter(Boolean);
    context.set('caller', {
      userId: user,
      can: (item, action) =>
        Promise.resolve(
          grants.includes(`${item}/${action}`) ||
            (action === 'read' && grants.includes(`${item}/manage`)),
        ),
    });
    await next();
  };
  const app = new Hono();
  app.use(
    '*',
    createI18nMiddleware(
      await createTestI18nRuntime({ namespaces: { [PACKAGE]: serverLocales } }),
    ),
  );
  app.route(
    '/agents/runners',
    createRunnerRoutes(runners, { pollTimeoutMs: 200 }),
  );
  app.route('/agents/runners', createRunnersAdminRoutes(runners, runnersGuard));
  app.route(
    '/agents/dist',
    createDistRoutes(runners, {
      authenticatePerson: async (context, next) => {
        if (!context.req.header('x-test-user'))
          throw new ProtocolError('UNAUTHORIZED', 'Sign in first.');
        await next();
      },
      person: runnersGuard,
    }),
  );
  app.route('/agents', createRunRoutes(services));
  app.route('/agents', createRunRequestRoutes(services, guard));
  app.route('/agents', createRosterRoutes(services, guard));
  app.route('/agents', createChatRoutes(services, guard, personOrRun));
  app.route('/agents', createModelRoutes(services, guard));
  app.route(
    '/agents',
    createAdminRoutes(
      services,
      guard,
      guard,
      () => options.skillPolicy,
      () => options.usagePolicy,
    ),
  );

  // Agents are defined in the configuration, so their HTTP writes answer READ_ONLY. The tests of what the agent
  // service does with a change still reach it, through these test-only routes behind the same permission.
  const legacy = domainRouter<AdminEnv>();
  legacy.patch('/agents/:agentId', guard, async (context) => {
    if (!(await context.get('caller').can('agents.agents', 'manage')))
      throw new ProtocolError('FORBIDDEN', 'Managing agents is needed.');
    const patch = AgentPatchSchema.safeParse(await context.req.json());
    if (!patch.success)
      throw new ProtocolError('INVALID_REQUEST', patch.error.message);
    return context.json({
      data: await services.agents.update(
        context.req.param('agentId'),
        context.get('caller').userId,
        patch.data,
      ),
    });
  });
  legacy.post('/agents/runnerAgents', guard, async (context) => {
    if (!(await context.get('caller').can('agents.agents', 'manage')))
      throw new ProtocolError('FORBIDDEN', 'Managing agents is needed.');
    const input = RunnerAgentCreateInputSchema.safeParse(
      await context.req.json(),
    );
    if (!input.success)
      throw new ProtocolError('INVALID_REQUEST', input.error.message);
    return context.json(
      {
        data: await services.agents.createFromAvailable(
          input.data,
          context.get('caller').userId,
        ),
      },
      201,
    );
  });
  app.route('/test-legacy', legacy);

  const request: Harness['request'] = async (method, url, options = {}) => {
    const headers: Record<string, string> = {
      ...(options.form ? {} : { 'content-type': 'application/json' }),
      [HEADERS.protocol]: String(PROTOCOL_VERSION),
      ...(options.headers ?? {}),
    };
    if (options.runnerKey) headers[HEADERS.runnerKey] = options.runnerKey;
    if (options.runToken) headers[HEADERS.runToken] = options.runToken;
    if (options.user) headers['x-test-user'] = options.user;
    if (options.can) headers['x-test-can'] = options.can.join(',');
    if (options.scope) headers['x-test-scope'] = options.scope.join(',');
    const response = await app.request(url, {
      method,
      headers,
      ...(options.form
        ? { body: options.form }
        : options.body === undefined
          ? {}
          : { body: JSON.stringify(options.body) }),
    });
    const text = await response.text();
    const json = (response.headers.get('content-type') ?? '').includes(
      'application/json',
    );
    return {
      status: response.status,
      body: text && json ? (JSON.parse(text) as unknown) : text || null,
      headers: response.headers,
    };
  };

  /** An agent changed as one discovered from runners, which a manager of agents may enable and disable. */
  async function setEnabled(id: string, enabled: boolean): Promise<void> {
    await services.tx.run(async ({ conn }) => {
      const record = await agentsRepo(conn).findOne({ filter: { id } });
      await agentsRepo(conn).updateMany({
        filter: { id },
        values: {
          source: 'runner',
          description: record?.description ?? 'Works on samples',
        },
      });
    });
    const agent = await services.agents.get(id);
    await services.agents.update(id, 'owner', {
      enabled,
      expectedRevision: agent.revision,
    });
  }

  return Object.assign(harness, {
    database,
    services,
    runners,
    async sweep() {
      return services.sweeper.sweep();
    },
    clock,
    disk,
    chatFiles,
    app,
    finished,
    request,
    async createAgent(input: TestAgentInput = {}) {
      const id = input.id ?? `agent-${randomUUID().slice(0, 8)}`;
      await services.agents.ensureSystem({
        id,
        name: input.name ?? 'Coder',
        description: input.description ?? null,
        instructions: input.instructions ?? null,
        actions: input.actions ?? [],
        modelEntries: input.modelEntries ?? [{ tool: 'claude', model: null }],
      });
      await services.tx.run(async ({ conn }) => {
        await agentsRepo(conn).updateMany({
          filter: { id },
          values: {
            maxConcurrentRuns: input.maxConcurrentRuns ?? 2,
            maxAttempts: input.maxAttempts ?? 3,
            toolPolicy: input.toolPolicy ?? null,
            ...(input.status ? { status: input.status } : {}),
            ...(input.source === 'runner'
              ? {
                  source: 'runner',
                  tool: (input.modelEntries ?? [])[0]?.tool ?? 'claude',
                  model: (input.modelEntries ?? [])[0]?.model ?? null,
                  lastReportedAt: clock.now().toISOString(),
                }
              : {}),
          },
        });
        if (input.skillIds)
          await replaceAttachments(
            conn,
            'agent',
            id,
            [...input.skillIds],
            () => randomUUID(),
            new Date().toISOString(),
          );
      });
      return id;
    },
    async disableAgent(id: string) {
      await setEnabled(id, false);
    },
    async enableAgent(id: string) {
      await setEnabled(id, true);
    },
    async registerRunner(options: RunnerOptions = {}) {
      const token = await runners.runners.createRegistrationToken(
        options.ownerUserId === undefined ? 'owner' : options.ownerUserId,
        {
          trust: options.trust ?? 'team',
          slots: options.slots ?? 2,
          ...(options.toolSlots ? { toolSlots: options.toolSlots } : {}),
          ...(options.enabledTools !== undefined
            ? { enabledTools: options.enabledTools }
            : { enabledTools: ['claude', 'codex', 'opencode', 'pi'] }),
        },
      );
      const registration: RegisterRequest = {
        registrationToken: token.token,
        name:
          options.name ??
          (++runnerCount === 1 ? 'runner' : `runner-${runnerCount}`),
        hostname: 'host',
        os: 'darwin',
        arch: 'arm64',
        version: '0.0.1',
        protocolVersion: PROTOCOL_VERSION,
        features: [
          ...(options.features ?? [
            'workspaceKey',
            'input',
            'checkout',
            'directories',
            'attachments',
            'skills',
            'secrets',
          ]),
        ],
        tools: [
          ...(options.tools ?? [{ kind: 'claude', authenticated: true }]),
        ],
        slots: options.slots ?? 2,
        ...(options.toolSlots ? { toolSlots: options.toolSlots } : {}),
        ...(options.policy ? { policy: options.policy } : {}),
      };
      const response = await request('POST', api(RUNNER_ROUTES.register), {
        body: registration,
      });
      if (response.status !== 200)
        throw new Error(
          `Registration failed: ${JSON.stringify(response.body)}`,
        );
      await database
        .connection()
        .query.updateTable('agRunners')
        .set({ load: { free: options.slots ?? 2, slots: options.slots ?? 2 } })
        .where('id', '=', response.body.data.runnerId as string)
        .execute();
      return {
        runnerId: response.body.data.runnerId as string,
        key: response.body.data.runnerKey as string,
      };
    },
    async enqueue(
      agentId: string,
      subjectId = '1',
      options: { actorUserId?: string; text?: string } = {},
    ) {
      const result = await services.runs.enqueue({
        agentId,
        subject: { kind: 'sample', id: subjectId },
        actorUserId: options.actorUserId ?? 'owner',
        input: {
          type: 'comment',
          actor: { kind: 'user', id: 'owner', name: 'Owner' },
          text: options.text ?? 'Please do it.',
        },
      });
      return result.runId;
    },
    close: drop,
  });
}

/** Claims for a runner without waiting; the run ids claimed. */
export async function claim(
  harness: Harness,
  runner: RegisteredRunner,
  free = 1,
  tools?: ClaimRequest['tools'],
): Promise<any[]> {
  const response = await harness.request('POST', api(RUNNER_ROUTES.claim), {
    runnerKey: runner.key,
    body: { free, ...(tools ? { tools } : {}) },
  });
  if (response.status !== 200)
    throw new Error(`Claim failed: ${JSON.stringify(response.body)}`);
  return response.body.data.runs as any[];
}

/**
 * Claims as a runner does: one run per request, asking again at once with one slot fewer, until `free` runs are taken
 * or a request takes none; the payloads claimed.
 */
export async function claimRepeatedly(
  harness: Harness,
  runner: RegisteredRunner,
  free: number,
  tools?: ClaimRequest['tools'],
): Promise<any[]> {
  const payloads: any[] = [];
  while (payloads.length < free) {
    const runs = await claim(harness, runner, free - payloads.length, tools);
    if (runs.length === 0) break;
    payloads.push(...runs);
  }
  return payloads;
}

/**
 * Claims up to `free` runs for a runner in one call of the claim service, as one request did before the runners'
 * route handed out one run per request; the payloads claimed.
 */
export async function claimMany(
  harness: Harness,
  registered: RegisteredRunner,
  free: number,
): Promise<RunPayload[]> {
  const runner = await harness.services.runners.authenticate(registered.key, {
    touch: false,
  });
  return harness.services.claims.claim(runner, free);
}

/** A protocol route as the harness serves it: without the `/api` prefix. */
export function api(route: string): string {
  return route.replace(/^\/api/u, '');
}
