import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { OnlineAgentRecoveryConfig } from '../online/agent/types.js';
import type { CliAccessConfig } from '../cli-access/config.js';
import type { McpConfig } from '../mcp/config.js';
import { mayAccessRun, subjectVisibleForRun } from '../core/runs/access.js';
/**
 * Binds the plugin's services, and at boot connects them to the platform: realtime announcements of runs and
 * conversations. The runners' side (their announcements, the sweeper and the wake-ups of
 * work sent back with a back-off) is `runners.ts`.
 */
import {
  EXACT_VERSION_PATTERN,
  HEADERS,
  RUNNER_PRODUCT,
  type RunApp,
} from '@nocobase/agent-protocol';
import {
  archivedRetentionDays,
  runRetentionDays,
} from '../core/runs/run-data-purge.js';
import { retryBaseDelayMs } from '../core/runs/policy.js';
import {
  DEFAULT_FILE_UPLOAD_LIMIT,
  serverFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/server';
import { resolveConfigStoreType } from '@nocobase/app-server/config';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import {
  authenticationToken,
  type AuthSession,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { actionAccess } from '@nocobase/authorization/core';
import { apiDocsToken, cliToken } from '@nocobase/app-server/router';
import type { Context } from 'hono';
import { every } from 'hono/combine';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import {
  CONVERSATIONS_TOPIC,
  type ConversationChanged,
} from '../../shared/conversations.js';
import { runTopic, type RunChanged } from '../../shared/realtime.js';

import {
  createAgents,
  type Agents,
  type AppCliBrandInfo,
} from '../composition.js';
import { findAgent } from '../core/agents/index.js';
import { createChatFileStorage } from '../core/conversations/index.js';
import { directoryDisk, recordSkillBlobDisk } from '../core/skills/index.js';
import { createAgentsSecretsStores } from '../secrets-stores.js';
import type { DistConfig } from '../distribution/index.js';
import { resolveAgentCli, type AgentCli } from '../core/runs/index.js';
import {
  runCredentialResolver,
  withGrantedActions,
} from '../cli/run-credential.js';
import { bindCliSurface, type CliSurface } from '../cli/surface.js';
import { agentsSecurityFragment } from '../route-support/openapi.js';
import { agentsAccessToken, agentsToken } from '../tokens.js';
import {
  cliAccessServiceToken,
  createCliAccessMiddleware,
  createCliAccessService,
} from '../cli-access/index.js';
import { createMcpService, mcpServiceToken } from '../mcp/index.js';
import {
  installBusinessActionFallbacks,
  runActionPolicy,
} from './business-actions.js';
import type { CallerIdentity } from '../core/callers/index.js';
import type { CommandSurface } from '../online/sandbox/types.js';
import {
  OnlineAgentCredentials,
  onlineAgentCredentialsToken,
} from '../cli/online-credential.js';

/** `agents` in the application's configuration. */
export interface AgentsConfig {
  /** Enable application-hosted model services. Runner models are independent. Defaults to true. */
  readonly modelServices?: boolean;
  readonly uiRecovery?: OnlineAgentRecoveryConfig;
  readonly fileInputs?: import('../online/files/types.js').FileInputsConfig;
  /**
   * Completed runs' events and prompt snapshots are kept `retentionDays`: 14 days by default, 0 disables cleanup. A
   * failed attempt waits `retryBaseDelayMs` before the next, doubling up to ten minutes: 30 seconds by default.
   */
  readonly runs?: {
    readonly retentionDays?: number;
    readonly retryBaseDelayMs?: number;
  };
  /**
   * Archived conversations are deleted `archivedRetentionDays` days after they were archived, with their messages,
   * files and links: 30 by default, 0 keeps them. Checked once a day.
   */
  readonly conversations?: { readonly archivedRetentionDays?: number };
  /** How often the runners sweep runs (`sweepIntervalMs`): every 30 seconds by default. */
  readonly runners?: { readonly sweepIntervalMs?: number };
  /**
   * The MCP Server external AI clients call (`/api/mcp`): off by default; System settings › AI › MCP Server changes it
   * while the application runs.
   */
  readonly mcp?: McpConfig;
  /**
   * The CLI agents talk to the application with, where runners get it, and external CLI access settings:
   * deployment-only `name`, `package` and `credentialFile` (`AgentCli`), plus runtime-writable `enabled`, `readOnly`,
   * `bin`, `displayName` and `excludedModules` (`CliAccessConfig`, managed in System settings › AI › CLI).
   */
  readonly cli?: Partial<AgentCli> & CliAccessConfig;
  /**
   * How runners name this application, which they keep one registration per `id` for: the CLI's `name`, else the
   * application's name (`appName`), by default. An application may set its own, such as `{ id: 'acme', name: 'Acme' }`.
   */
  readonly app?: RunApp;
  /**
   * The tarballs of the runner and the application's CLI this application serves (`/api/agents/dist`): built into
   * `storage/runners/dist` by default, on the `stable` channel, the highest version unless `versions` pins one.
   */
  readonly dist?: DistConfig;
  /** @deprecated Remove this disabled legacy setting. Active vector stores are no longer supported. */
  readonly vectors?: { readonly store: false };
  /** Skills: `disk`, the Drive disk their files' contents go to (Drive's default disk by default). */
  readonly skills?: {
    readonly disk?: string;
  };
}

/** The first purge of chat files never sent waits this long after boot, then runs every `PURGE_INTERVAL_MS`. */
const PURGE_DELAY_MS = 60_000;
const PURGE_INTERVAL_MS = 60 * 60_000;

export class AgentsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = ACCESS_NAMESPACE;
  private readonly releases: (() => void)[] = [];
  private surface: CliSurface | undefined;

  /** Historical command surface, with execution-local authentication and cancellation. */
  private commandsOf(
    identity: CallerIdentity,
    token: string,
  ): Promise<CommandSurface | undefined> {
    const { container } = this.app;
    const surface = this.surface;
    if (!surface || !container.has(cliToken) || !container.has(apiDocsToken))
      return Promise.resolve(undefined);
    const cli = container.resolve(cliToken);
    const base = this.app.publicBasePath.replace(/\/+$/u, '');
    const config = this.app.config.get<AgentsConfig>('agents');
    const bin = resolveAgentCli(config?.cli, this.runApp(config)).name;
    return (async () => {
      const manifest = cli.manifestFor(
        await container.resolve(apiDocsToken).getDocument(),
        await surface.callerOf(identity),
      );
      return {
        bin,
        commands: manifest.commands,
        send: async (request, signal) => {
          const path =
            base && request.path.startsWith(`${base}/`)
              ? request.path.slice(base.length)
              : request.path;
          return this.app.router.fetch(
            new Request(`http://application${path}`, {
              method: request.method,
              headers: {
                [HEADERS.runToken]: token,
                accept: 'application/json',
                'x-nocobase-client': 'cli',
                ...(typeof request.body === 'string'
                  ? { 'content-type': 'application/json' }
                  : {}),
              },
              ...(request.body === undefined ? {} : { body: request.body }),
              signal,
            }),
          );
        },
      };
    })();
  }

  private validateSettings(): void {
    // Read untyped configuration too: YAML and JavaScript callers can still carry an active legacy store.
    const vectors: unknown =
      this.app.config.get<AgentsConfig>('agents')?.vectors;
    if (
      vectors !== undefined &&
      (vectors === null ||
        typeof vectors !== 'object' ||
        !('store' in vectors) ||
        vectors.store !== false)
    )
      throw new Error(
        'Agents vector collections have been removed. Migrate consumers before upgrading and remove agents.vectors; see @nocobase/app-plugin-agents/docs/vectors-migration.md.',
      );
    runRetentionDays(
      this.app.config.get<AgentsConfig>('agents')?.runs?.retentionDays,
    );
    archivedRetentionDays(
      this.app.config.get<AgentsConfig>('agents')?.conversations
        ?.archivedRetentionDays,
    );
    retryBaseDelayMs(
      this.app.config.get<AgentsConfig>('agents')?.runs?.retryBaseDelayMs,
    );
  }

  public override register(): void {
    if (resolveConfigStoreType(this.app.config) === 'none')
      this.validateSettings();
    this.app.container.singleton(
      onlineAgentCredentialsToken,
      (resolver) =>
        new OnlineAgentCredentials(undefined, (id) =>
          resolver.has(databaseManagerToken)
            ? findAgent(resolver.resolve(databaseManagerToken).connection(), id)
            : Promise.resolve(null),
        ),
    );
    this.app.container.singleton(mcpServiceToken, (resolver) =>
      createMcpService({
        config: () => this.app.config.get<AgentsConfig>('agents')?.mcp,
        document: () => resolver.resolve(apiDocsToken).getDocument(),
        commandsOf: (document) =>
          resolver.resolve(cliToken).commandsOf(document),
        offeredTo: (document, caller) =>
          resolver.resolve(cliToken).manifestFor(document, caller).commands,
        callerOf: async (identity) => this.surface?.callerOf(identity),
        dispatch: (request) => Promise.resolve(this.app.router.fetch(request)),
        basePath: this.app.publicBasePath,
      }),
    );
    this.app.container.singleton(cliAccessServiceToken, (resolver) =>
      createCliAccessService({
        config: () => this.app.config.get<AgentsConfig>('agents')?.cli,
        appTitle: () =>
          this.app.config.get<{ readonly app?: { readonly title?: string } }>(
            'client',
          )?.app?.title,
        agents: () => resolver.resolve(agentsToken),
        npmSources: () =>
          this.app.config.get<AgentsConfig>('agents')?.dist?.npm,
        document: () => resolver.resolve(apiDocsToken).getDocument(),
        commandsOf: (document) =>
          resolver.resolve(cliToken).commandsOf(document),
        basePath: this.app.publicBasePath,
      }),
    );
    this.app.router?.use(
      '/api/*',
      createCliAccessMiddleware({
        cliAccess: () =>
          this.app.container.has(cliAccessServiceToken) &&
          this.app.container.has(apiDocsToken) &&
          this.app.container.has(cliToken)
            ? this.app.container.resolve(cliAccessServiceToken)
            : undefined,
        auth: () =>
          this.app.container.has(authenticationToken)
            ? this.app.container.resolve(authenticationToken)
            : undefined,
        canUse: (context, session) => this.canUseCli(context, session),
      }),
    );
    this.app.container.singleton(agentsToken, (resolver) => {
      const config = this.app.config.get<AgentsConfig>('agents');
      const cliBrand = this.resolveCliBrand(config);
      const resolvedCli = config?.cli
        ? {
            ...(cliBrand.bin ? { name: cliBrand.bin } : {}),
            ...config.cli,
          }
        : cliBrand.bin
          ? { name: cliBrand.bin, package: { kind: 'served' as const } }
          : undefined;
      return createAgents({
        modelServices: config?.modelServices,
        limitForDisk: resolver.has(driveManagerToken)
          ? (disk) => {
              const drive = resolver.resolve(driveManagerToken);
              if (disk !== undefined) return drive.getUploadLimit(disk);
              // The default disk may be unusable, such as an S3 disk without a bucket. The application still starts
              // with the default limit so the file storage page can say why.
              try {
                return drive.getUploadLimit();
              } catch {
                return DEFAULT_FILE_UPLOAD_LIMIT;
              }
            }
          : undefined,
        resolver,
        sandbox: {
          bin: () => {
            const current = this.app.config.get<AgentsConfig>('agents');
            const brand = this.resolveCliBrand(current);
            const cliConfig = current?.cli
              ? {
                  ...(brand.bin ? { name: brand.bin } : {}),
                  ...current.cli,
                }
              : brand.bin
                ? { name: brand.bin, package: { kind: 'served' as const } }
                : undefined;
            return resolveAgentCli(cliConfig, this.runApp(current)).name;
          },
          cli: () => ({
            auth: resolver.resolve(authenticationToken),
            credentials: resolver.resolve(onlineAgentCredentialsToken),
            commandsOf: (identity, token) => this.commandsOf(identity, token),
          }),
        },
        retryBaseDelayMs: retryBaseDelayMs(config?.runs?.retryBaseDelayMs),
        runRetentionDays: () =>
          runRetentionDays(
            this.app.config.get<AgentsConfig>('agents')?.runs?.retentionDays,
          ),
        database: resolver.resolve(databaseManagerToken),
        idGenerator: resolver.resolve(idGeneratorToken),
        app: this.runApp(config),
        dist: this.resolveDistConfig(config),
        ...(resolver.has(secretsServiceToken)
          ? { secrets: resolver.resolve(secretsServiceToken) }
          : {}),
        ...(resolvedCli ? { cli: resolvedCli } : {}),
        cliBrand,
        uiRecovery: config?.uiRecovery,
        fileInputs: config?.fileInputs,
        manifestUrl: `${this.app.publicBasePath}/api/cli/manifest`,
        // The contents of skills' files: on the Drive disk `agents.skills.disk` names (Drive's default), else under the
        // application's storage. Asked on each use, so a configuration reload applies.
        skillDisk: resolver.has(driveManagerToken)
          ? (recorded) => {
              const drive = resolver.resolve(driveManagerToken);
              return recorded
                ? drive.useRecorded(recorded)
                : drive.use(this.skillDiskName());
            }
          : (() => {
              const disk = directoryDisk(this.app.paths.storage('agents'));
              return () => disk;
            })(),
        skillDiskName: () =>
          resolver.has(driveManagerToken) ? this.skillDiskName() : undefined,
        // Files sent in chat: the application's default Drive disk, through the file plugin when it is registered, as
        // the projects plugin stores issue files. Asked on each use.
        chatFiles: createChatFileStorage({
          uploader: () =>
            resolver.has(serverFileRepositoryManagerToken)
              ? resolver.resolve(serverFileRepositoryManagerToken)
              : null,
          disks: () =>
            resolver.has(driveManagerToken)
              ? resolver.resolve(driveManagerToken)
              : null,
          disk: () =>
            this.app.config.get<{ readonly default?: string }>('drive')
              ?.default ?? 'local',
          onError: (error) =>
            console.error('Agents could not delete a stored chat file.', error),
        }),
        basePath: () => this.app.publicBasePath,
      });
    });
    this.registerSecretsStores();
  }

  /** The Drive disk skills' files go to: `agents.skills.disk`, else the default disk. */
  private skillDiskName(): string | undefined {
    const { config } = this.app;
    return (
      config.get<AgentsConfig>('agents')?.skills?.disk ||
      config.get<{ readonly default?: string }>('drive')?.default
    );
  }

  /** Gives the skill files stored before their disk was recorded the disk in use now, unless Drive cannot use it. */
  private async recordSkillFileDisk(): Promise<void> {
    const { container } = this.app;
    const disk = this.skillDiskName();
    if (
      disk &&
      container.has(driveManagerToken) &&
      Object.hasOwn(container.resolve(driveManagerToken).limits, disk)
    )
      await recordSkillBlobDisk(
        container.resolve(databaseManagerToken).connection(),
        disk,
      );
  }

  /** How runners name this application: `agents.app`, else the CLI's name, else the application's. */
  private runApp(config: AgentsConfig | undefined): RunApp {
    if (config?.app) return config.app;
    const id = config?.cli?.name ?? this.app.appName;
    return { id, name: id };
  }

  /**
   * Resolves distribution directories and default npm runner pin:
   * - An explicit `agents.dist.dir` stays single-directory for full backwards compatibility.
   * - Otherwise `storage/runners/dist` wins and falls back to build-time `runners` / `dist/runners`.
   * - When `agents.dist.npm['nocobase-runner']` is omitted, pins the installed `@nocobase/agent-runner` version if
   *   resolvable (a tarball in any dist directory always takes precedence over npm).
   */
  private resolveDistConfig(config: AgentsConfig | undefined): DistConfig {
    const dir = config?.dist?.dir
      ? this.app.paths.root(config.dist.dir)
      : this.app.paths.storage('runners/dist');
    const fallbackDirs = config?.dist?.dir
      ? undefined
      : [
          ...new Set([
            this.app.paths.root('runners'),
            this.app.paths.root('dist/runners'),
          ]),
        ];
    const defaultRunnerNpm =
      config?.dist?.npm?.[RUNNER_PRODUCT] === undefined
        ? this.installedRunnerNpm()
        : undefined;
    const npm = defaultRunnerNpm
      ? { [RUNNER_PRODUCT]: defaultRunnerNpm, ...config?.dist?.npm }
      : config?.dist?.npm;
    return {
      ...config?.dist,
      dir,
      ...(fallbackDirs ? { fallbackDirs } : {}),
      ...(npm ? { npm } : {}),
    };
  }

  private installedRunnerNpm():
    { readonly package: string; readonly version: string } | undefined {
    let current = path.resolve(this.app.paths.root());
    for (;;) {
      const candidate = path.join(
        current,
        'node_modules',
        '@nocobase',
        'agent-runner',
        'package.json',
      );
      if (existsSync(candidate)) {
        try {
          const pkg = JSON.parse(readFileSync(candidate, 'utf8')) as {
            version?: unknown;
          };
          if (
            typeof pkg.version === 'string' &&
            EXACT_VERSION_PATTERN.test(pkg.version)
          )
            return { package: '@nocobase/agent-runner', version: pkg.version };
        } catch {
          // Ignore unreadable manifest and fall through to build metadata.
        }
        break;
      }
      const parent = path.dirname(current);
      if (parent === current) break;
      current = parent;
    }
    for (const candidate of [
      this.app.paths.root('runners/runner-npm.json'),
      this.app.paths.root('dist/runners/runner-npm.json'),
    ]) {
      if (!existsSync(candidate)) continue;
      try {
        const meta = JSON.parse(readFileSync(candidate, 'utf8')) as {
          package?: unknown;
          version?: unknown;
        };
        if (
          typeof meta.package === 'string' &&
          meta.package.trim() !== '' &&
          typeof meta.version === 'string' &&
          EXACT_VERSION_PATTERN.test(meta.version)
        )
          return { package: meta.package.trim(), version: meta.version };
      } catch {
        // Ignore unreadable metadata and keep checking.
      }
    }
    return undefined;
  }

  /** Reads `package.json -> nocobase.cli` (present in both source checkouts and built `dist/package.json`). */
  private resolveCliBrand(
    config: AgentsConfig | undefined,
  ): Partial<AppCliBrandInfo> {
    const manifestPath = this.app.paths.root('package.json');
    let manifest: {
      displayName?: unknown;
      nocobase?: {
        cli?: {
          bin?: unknown;
          displayName?: unknown;
          envPrefix?: unknown;
          skills?: unknown;
        };
      };
    } = {};
    if (existsSync(manifestPath)) {
      try {
        manifest = JSON.parse(
          readFileSync(manifestPath, 'utf8'),
        ) as typeof manifest;
      } catch {
        // Unreadable manifest falls back to runtime defaults.
      }
    }
    const cli = manifest.nocobase?.cli;
    const bin =
      (typeof cli?.bin === 'string' && cli.bin.trim()) || config?.cli?.name;
    const displayName =
      (typeof cli?.displayName === 'string' && cli.displayName.trim()) ||
      (typeof manifest.displayName === 'string' &&
        manifest.displayName.trim()) ||
      config?.app?.name ||
      bin;
    const envPrefix =
      typeof cli?.envPrefix === 'string' && cli.envPrefix.trim()
        ? cli.envPrefix.trim()
        : undefined;
    const hasSkills = Array.isArray(cli?.skills) && cli.skills.length > 0;
    return {
      ...(bin ? { bin } : {}),
      ...(displayName ? { displayName } : {}),
      ...(envPrefix ? { envPrefix } : {}),
      hasSkills,
    };
  }

  /** Where the plugin keeps sealed values, for `nocobase secrets status` and `secrets rotate`. */
  private registerSecretsStores(): void {
    const { container } = this.app;
    if (!container.has(secretsServiceToken)) return;
    const secrets = container.resolve(secretsServiceToken);
    for (const store of createAgentsSecretsStores(() =>
      container.resolve(databaseManagerToken).connection(),
    ))
      secrets.registerStore(store);
  }

  public override async boot(): Promise<void> {
    if (resolveConfigStoreType(this.app.config) !== 'none')
      this.validateSettings();
    // Listed on the file storage settings page, with the disk its files go to and how many it holds.
    if (this.app.container.has(serverFileRepositoryManagerToken)) {
      const files = this.app.container.resolve(
        serverFileRepositoryManagerToken,
      );
      files.registerUsage({
        id: 'agents.chatAttachments',
        title: {
          key: 'fileUsage',
          ns: '@nocobase/app-plugin-agents',
          defaultValue: 'Chat attachments',
        },
        plugin: '@nocobase/app-plugin-agents',
        collection: 'agChatAttachments',
        disk: { default: true },
        download: 'authenticated',
      });
      if (this.app.container.has(driveManagerToken))
        files.registerUsage({
          id: 'agents.skillFiles',
          title: {
            key: 'skillFileUsage',
            ns: '@nocobase/app-plugin-agents',
            defaultValue: 'Skill files',
          },
          plugin: '@nocobase/app-plugin-agents',
          collection: 'agSkillBlobs',
          disk: { config: 'agents.skills.disk' },
          download: 'authenticated',
          objectKey: { field: 'hash', prefix: 'skills/blobs/' },
        });
    }
    if (this.releases.length > 0) return;
    const { container } = this.app;
    const services = container.resolve(agentsToken);
    // The business actions of the other plugins, for an application that wires none of its own.
    if (container.has(authorizationToken)) {
      const authz = container.resolve(authorizationToken);
      this.releases.push(installBusinessActionFallbacks(authz, services));
    }
    // Command hosts also start Providers, but do not replace the serving process. Detected by
    // `consoleLogStream`, which `app-cli` sets to `stderr` for a command and leaves unset for
    // `start`/`dev`; a host that changes this logging configuration would need another signal.
    if (this.app.consoleLogStream !== 'stderr') {
      await services.onlineAgent.recoverAtStartup();
      await this.recordSkillFileDisk();
    }
    this.announce(services);
    // The run token, runner key and registration token as security schemes of the API document.
    if (container.has(apiDocsToken))
      this.releases.push(
        container.resolve(apiDocsToken).addFragment(agentsSecurityFragment),
      );
    this.bindAuthentication(services);
    this.purgeChatFiles(services);
    return Promise.resolve();
  }

  /** Deletes the chat files never sent with a message, a minute after boot and then every hour. */
  private purgeChatFiles(services: Agents): void {
    const purge = () => {
      services.chatAttachments.purge().catch((error: unknown) => {
        console.error('Agents could not purge unsent chat files.', error);
      });
    };
    const first = setTimeout(purge, PURGE_DELAY_MS);
    const every = setInterval(purge, PURGE_INTERVAL_MS);
    first.unref();
    every.unref();
    this.releases.push(() => {
      clearTimeout(first);
      clearInterval(every);
    });
  }

  /** Whether the authorization identity set on `context` holds `agents.cli/use`. */
  private async holdsCliUse(context: Context): Promise<boolean> {
    const { container } = this.app;
    const authz = (context as unknown as Context<AuthorizationEnv>).get(
      'authz',
    );
    if (!authz) return false;
    if (await authz.can(actionAccess('agents.cli', 'use'))) return true;
    return (
      container.has(agentsAccessToken) &&
      (await container
        .resolve(agentsAccessToken)
        .scopeOf(authz.identity, 'agents.cli/use')) !== 'none'
    );
  }

  /** `holdsCliUse` for `session` before the route authenticated the request; the route starts from a clean context. */
  private async canUseCli(
    context: Context,
    session: NonNullable<AuthSession>,
  ): Promise<boolean> {
    const { container } = this.app;
    if (!container.has(authorizationToken)) return true;
    const identified = context as unknown as Context<AuthorizationEnv, string>;
    context.set('auth', session);
    try {
      let allowed = false;
      await container.resolve(authorizationToken).middleware()(
        identified,
        async () => {
          allowed = await this.holdsCliUse(context);
        },
      );
      return allowed;
    } finally {
      context.set('auth', undefined);
      context.set('authz', undefined);
    }
  }

  /**
   * Teaches the application's authentication the run token (a scoped session for the person who woke the agent), and
   * its command line who calls and which commands are custom.
   */
  private bindAuthentication(services: Agents): void {
    const { container } = this.app;
    if (!container.has(authenticationToken)) return;
    const auth = container.resolve(authenticationToken);
    this.releases.push(
      auth.addCredentialResolver(
        withGrantedActions(runCredentialResolver(services), services.gate),
      ),
      auth.addCredentialResolver(
        withGrantedActions(
          container.resolve(onlineAgentCredentialsToken).resolve,
          services.gate,
        ),
      ),
    );
    if (!container.has(authorizationToken)) return;
    const authorization = container.resolve(authorizationToken);
    this.releases.push(
      auth.addCredentialRoutePolicy(runActionPolicy(authorization, services)),
    );
    if (!container.has(cliToken)) return;
    const cli = container.resolve(cliToken);
    const cliAccess = container.has(cliAccessServiceToken)
      ? container.resolve(cliAccessServiceToken)
      : undefined;
    if (cliAccess) {
      cli.describe(() => {
        const brand = cliAccess.brand();
        return { bin: brand.bin, title: brand.displayName };
      });
    }
    const surface = bindCliSurface({
      cli,
      auth: () => container.resolve(authenticationToken),
      authenticatePerson: every(
        auth.required({ scopedKeys: true }),
        authorization.middleware(),
      ),
      gate: services.gate,
      ...(cliAccess
        ? {
            cliAccess: {
              settings: () => cliAccess.settings(),
              canUse: (context: Context) => this.holdsCliUse(context),
            },
          }
        : {}),
    });
    this.surface = surface;
    this.releases.push(() => {
      surface.release();
      this.surface = undefined;
    });
  }

  public override async shutdown(): Promise<void> {
    try {
      await this.app.container
        .resolveIfCreated(agentsToken)
        ?.onlineAgent.shutdown();
    } finally {
      for (const release of this.releases.splice(0)) release();
    }
  }

  /** Tells open pages what changed; they fetch the details through the API, which checks access. */
  private announce(services: Agents): void {
    const { container } = this.app;
    if (!container.has(realtimeServiceToken)) return;
    const realtime = container.resolve(realtimeServiceToken);
    const publish = (topic: string, payload: RunChanged) => {
      void realtime
        .publish(topic, payload)
        .catch((error: unknown) =>
          console.error('Agents realtime announcement failed.', error),
        );
    };
    const runsTopic = realtime.defineTopicFamily<{ runId: string }, RunChanged>(
      'agents:runs:{runId}',
      {
        audience: 'public',
        authenticated: true,
        authorize: async ({ principal, params }) => {
          if (!principal) return false;
          const run = await services.runs.get(params.runId);
          return mayAccessRun(
            run,
            principal.userId,
            services.subjects.get(run.subject.kind)?.private === true,
            async () => {
              if (!container.has(authorizationToken)) return false;
              const authorization = container.resolve(authorizationToken);
              const identity = { type: 'user', id: principal.userId };
              const subjects = [
                { type: 'authenticated', id: '*' },
                ...(await authorization.subjects.resolveFor(identity)),
              ];
              return authorization.for({ principal: identity, subjects }).can({
                resource: { type: 'resource', id: 'agents.agents' },
                action: 'read',
              });
            },
            () =>
              subjectVisibleForRun(
                services.tx.read(),
                services.subjects,
                run,
                principal.userId,
              ),
          );
        },
      },
    );
    this.releases.push(() => runsTopic.close());
    let conversationsTopic = false;
    try {
      this.releases.push(
        realtime.registerTopic(CONVERSATIONS_TOPIC, { audience: 'user' }),
      );
      conversationsTopic = true;
    } catch (error) {
      console.error(
        'Agents could not register the conversations topic.',
        error,
      );
    }
    const announceConversation = (
      userId: string,
      payload: ConversationChanged,
    ) => {
      if (!conversationsTopic) return;
      void realtime
        .publish(CONVERSATIONS_TOPIC, payload, { userId })
        .catch((error: unknown) =>
          console.error('Agents realtime announcement failed.', error),
        );
    };
    this.releases.push(
      services.events.onAny((event) => {
        switch (event.type) {
          case 'conversation.historyReplaced':
            announceConversation(event.userId, {
              kind: 'conversation.historyReplaced',
              conversationId: event.conversationId,
              messageId: event.messageId,
              seq: event.seq,
              revision: event.revision,
              lastSeq: event.lastSeq,
              executionId: event.executionId,
            });
            return;
          case 'conversation.changed':
            announceConversation(
              event.userId,
              event.messageId !== undefined && event.revision !== undefined
                ? {
                    kind: 'conversation.messageUpdated',
                    conversationId: event.conversationId,
                    messageId: event.messageId,
                    revision: event.revision,
                  }
                : event.lastSeq === undefined
                  ? {
                      kind: 'conversation.changed',
                      conversationId: event.conversationId,
                      ...(event.seenSeq === undefined
                        ? {}
                        : { seenSeq: event.seenSeq }),
                    }
                  : {
                      kind: 'conversation.messages',
                      conversationId: event.conversationId,
                      lastSeq: event.lastSeq,
                    },
            );
            return;
          case 'run.changed':
            publish(runTopic(event.runId), {
              kind: 'run.status',
              runId: event.runId,
              status: event.status,
            });
            return;
          case 'run.retried':
            publish(runTopic(event.retryOfRunId), {
              kind: 'run.status',
              runId: event.retryOfRunId,
              status: event.previousStatus,
            });
            return;
          case 'run.events':
            publish(runTopic(event.runId), {
              kind: 'run.events',
              runId: event.runId,
              lastSeq: event.lastSeq,
            });
            return;
          case 'run.input':
            publish(runTopic(event.runId), {
              kind: 'run.input',
              runId: event.runId,
            });
            return;
          default:
            return;
        }
      }),
    );
  }
}
