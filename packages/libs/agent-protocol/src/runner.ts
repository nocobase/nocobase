import {
  DiagnosticsRequestSchema,
  type DiagnosticsRequest,
} from './diagnostics.js';
/**
 * The runner's side of the protocol (`RUNNER_ROUTES`): registering, staying connected, claiming runs and reporting on
 * them.
 */
import { z } from 'zod';
import { QuotaReportSchema, type QuotaReport } from './quota.js';
import { createRedactor } from './redact.js';

import {
  FailureReasonSchema,
  MAX_EVENTS_PER_BATCH,
  RunEventSchema,
  UsageSchema,
  type FailureReason,
  type RunEvent,
  type Usage,
} from './events.js';
import {
  ActiveJobSchema,
  JobPayloadSchema,
  type ActiveJob,
  type JobPayload,
} from './jobs.js';
import {
  DIST_PRODUCT_PATTERN,
  EXACT_VERSION_PATTERN,
  NPM_PACKAGE_PATTERN,
} from './dist.js';
import { RunnerPolicySchema, type RunnerPolicy } from './policy.js';
import {
  WorkspaceDiskSchema,
  type WorkspaceDisk,
  WorkspaceReportingSchema,
  type WorkspaceReporting,
} from './workspaces.js';
import {
  RunAppSchema,
  RunInputSchema,
  RunPayloadSchema,
  RunStatusSchema,
  type RunApp,
  type RunInput,
  type RunPayload,
  type RunStatus,
} from './run.js';
import {
  AgentToolSchema,
  isNativeTool,
  RunnerFeatureSchema,
  type AgentTool,
  type RunnerFeature,
} from './version.js';

/** Bounded, advisory capabilities, never an Agent configuration or an access guarantee. */
export const MAX_TOOL_MODELS = 256;
export const MAX_MODEL_ID_LENGTH = 200;
export const MAX_MODEL_EFFORTS = 16;
export const MAX_EFFORT_LENGTH = 40;

export interface ToolModel {
  readonly id: string;
  readonly name?: string;
  /** Absent when the tool cannot report this model's supported efforts. */
  readonly efforts?: readonly string[];
}

const modelRedactor = createRedactor();
const capabilityIdentifier = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:@/+-]*$/)
    .refine(
      (value) => !value.includes('://') && modelRedactor.text(value) === value,
      'Invalid capability identifier',
    );

export const ToolModelSchema: z.ZodType<ToolModel> = z.object({
  id: capabilityIdentifier(MAX_MODEL_ID_LENGTH),
  name: z
    .string()
    .min(1)
    .max(200)
    .refine(
      (value) =>
        [...value].every(
          (character) =>
            character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
        ) && modelRedactor.text(value) === value,
    )
    .optional(),
  efforts: z
    .array(capabilityIdentifier(MAX_EFFORT_LENGTH))
    .max(MAX_MODEL_EFFORTS)
    .optional(),
});

const reportedToolModelSchema = z.object({
  id: capabilityIdentifier(MAX_MODEL_ID_LENGTH),
  name: z
    .string()
    .min(1)
    .max(200)
    .refine(
      (value) =>
        [...value].every(
          (character) =>
            character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
        ) && modelRedactor.text(value) === value,
    )
    .optional(),
  efforts: z
    .unknown()
    .transform((value) => {
      if (!Array.isArray(value)) return undefined;
      return (value as unknown[])
        .slice(0, MAX_MODEL_EFFORTS)
        .flatMap((effort) => {
          const parsed =
            capabilityIdentifier(MAX_EFFORT_LENGTH).safeParse(effort);
          return parsed.success ? [parsed.data] : [];
        });
    })
    .optional(),
});

export type ModelsDetectionStatus = 'detected' | 'unsupported' | 'failed';
export const ModelsDetectionStatusSchema: z.ZodType<ModelsDetectionStatus> =
  z.enum(['detected', 'unsupported', 'failed']);
/** Fixed reasons keep command output, paths and credentials out of the contract. */
export type ModelsDetectionError =
  | 'Model detection failed'
  | 'Model detection timed out'
  | 'Model listing command failed'
  | 'Invalid model listing response';
export const ModelsDetectionErrorSchema: z.ZodType<ModelsDetectionError> =
  z.enum([
    'Model detection failed',
    'Model detection timed out',
    'Model listing command failed',
    'Invalid model listing response',
  ]);

/**
 * Where a tool's model list came from: asked of the tool (`detected`), or, for a tool that cannot list its models, the
 * runner's built-in list for it (`builtin`). Either may carry the runner owner's additions and removals.
 */
export type ModelsSource = 'detected' | 'builtin';
export const ModelsSourceSchema: z.ZodType<ModelsSource> = z.enum([
  'detected',
  'builtin',
]);

export interface ToolCapabilities {
  readonly models?: readonly ToolModel[];
  /** Absent from runners that predate it, which only report detected lists. */
  readonly modelsSource?: ModelsSource;
  readonly modelsDetectedAt?: string;
  readonly modelsDetectionStatus?: ModelsDetectionStatus;
  readonly modelsDetectionError?: ModelsDetectionError;
  /** A redacted diagnostic for the latest failed model listing. */
  readonly modelsDetectionDetail?: string;
}

/**
 * Why `status` is what it is, when the runner can say more than the status alone: the tool is installed but its
 * version answers that it predates ACP support (`versionTooOld`), its handshake failed because it has no provider or
 * model configured (`notConfigured`), the program found under the expected name is not this tool (`otherProgram`),
 * detection ran out of time (`timeout`), it started but the handshake or first session failed for another reason
 * (`startFailed`), it is simply not signed in (`notLoggedIn`), or its handshake succeeds whether or not it is signed
 * in, so sign-in could not be confirmed one way or the other (`signInUnconfirmed`; reported as detection failure,
 * never as confirmed missing setup or as `ready` from a handshake alone), or the tool refuses to work for the root user
 * the runner runs as (`rootUser`). Added within version 13: absent from a runner that
 * predates it, or when the runner has nothing more specific to say than `status` itself.
 */
export type ToolStatusReason =
  | 'notLoggedIn'
  | 'versionTooOld'
  | 'notConfigured'
  | 'otherProgram'
  | 'timeout'
  | 'startFailed'
  | 'signInUnconfirmed'
  | 'rootUser';

export const TOOL_STATUS_REASONS: readonly ToolStatusReason[] = [
  'notLoggedIn',
  'versionTooOld',
  'notConfigured',
  'otherProgram',
  'timeout',
  'startFailed',
  'signInUnconfirmed',
  'rootUser',
];

export const ToolStatusReasonSchema: z.ZodType<ToolStatusReason> = z.enum([
  'notLoggedIn',
  'versionTooOld',
  'notConfigured',
  'otherProgram',
  'timeout',
  'startFailed',
  'signInUnconfirmed',
  'rootUser',
]);

/** How much of a tool's own words about its status the runner keeps, redacted and cut to this length. */
export const MAX_STATUS_DETAIL_LENGTH = 300;

const statusDetailRedactor = createRedactor();

/** The tool's own words, redacted, control characters stripped, cut to {@link MAX_STATUS_DETAIL_LENGTH}. */
export const ToolStatusDetailSchema: z.ZodType<string> = z
  .string()
  .min(1)
  .max(MAX_STATUS_DETAIL_LENGTH)
  .refine(
    (value) =>
      [...value].every(
        (character) =>
          character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
      ) && statusDetailRedactor.text(value) === value,
  );

/** A coding tool found on the runner's host. */
export interface ToolInfo extends ToolCapabilities {
  readonly kind: AgentTool;
  readonly version?: string;
  readonly path?: string;
  readonly authenticated: boolean;
  readonly status?:
    'checking' | 'notInstalled' | 'needsLogin' | 'ready' | 'failed';
  /** Why `status` is what it is, when the runner can say more (protocol 7); absent when it cannot. */
  readonly statusReason?: ToolStatusReason;
  /** The tool's own words about its status, redacted and bounded (protocol 7); absent when it said nothing useful. */
  readonly statusDetail?: string;
}

const toolInfoFields = {
  kind: AgentToolSchema,
  version: z.string().optional(),
  path: z.string().optional(),
  authenticated: z.boolean(),
  status: z
    .enum(['checking', 'notInstalled', 'needsLogin', 'ready', 'failed'])
    .optional(),
  statusReason: ToolStatusReasonSchema.optional(),
  statusDetail: ToolStatusDetailSchema.optional(),
};

/** ACP model ids are opaque: preserve spelling, spaces and provider punctuation without accepting controls or secrets. */
export const AcpToolModelSchema: z.ZodType<ToolModel> = z.object({
  id: z
    .string()
    .min(1)
    .max(MAX_MODEL_ID_LENGTH)
    .refine(
      (value) =>
        value.trim() === value &&
        [...value].every(
          (character) =>
            character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
        ) &&
        !value.includes('://') &&
        modelRedactor.text(value) === value,
    ),
  name: reportedToolModelSchema.shape.name,
  efforts: z
    .array(capabilityIdentifier(MAX_EFFORT_LENGTH))
    .max(MAX_MODEL_EFFORTS)
    .optional(),
});

export const ToolInfoSchema: z.ZodType<ToolInfo> = z
  .object({
    ...toolInfoFields,
    models: z.array(AcpToolModelSchema).max(MAX_TOOL_MODELS).optional(),
    modelsSource: ModelsSourceSchema.optional(),
    modelsDetectedAt: z.iso.datetime().optional(),
    modelsDetectionStatus: ModelsDetectionStatusSchema.optional(),
    modelsDetectionError: ModelsDetectionErrorSchema.optional(),
    modelsDetectionDetail: ToolStatusDetailSchema.optional(),
  })
  .superRefine((tool, context) => {
    if (isNativeTool(tool.kind))
      for (const [index, model] of (tool.models ?? []).entries()) {
        if (!ToolModelSchema.safeParse(model).success)
          context.addIssue({
            code: 'custom',
            message: 'Invalid native tool model',
            path: ['models', index],
          });
      }
  });

function reportedModelsOf(
  kind: AgentTool,
  value: unknown,
): ToolModel[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const schema = isNativeTool(kind)
    ? reportedToolModelSchema
    : AcpToolModelSchema;
  const models = (value as unknown[])
    .slice(0, MAX_TOOL_MODELS)
    .flatMap((model) => {
      const parsed = schema.safeParse(model);
      return parsed.success ? [parsed.data] : [];
    });
  return value.length > 0 && models.length === 0 ? undefined : models;
}

/** Keep a runner connected when an independently released sender reports unfamiliar advisory capabilities. */
export const ReportedToolInfoSchema: z.ZodType<ToolInfo> = z
  .object({
    ...toolInfoFields,
    models: z.unknown().optional(),
    modelsSource: ModelsSourceSchema.optional().catch(undefined),
    modelsDetectedAt: z.iso.datetime().optional().catch(undefined),
    modelsDetectionStatus:
      ModelsDetectionStatusSchema.optional().catch(undefined),
    modelsDetectionError:
      ModelsDetectionErrorSchema.optional().catch(undefined),
    modelsDetectionDetail: ToolStatusDetailSchema.optional().catch(undefined),
    statusReason: ToolStatusReasonSchema.optional().catch(undefined),
    statusDetail: ToolStatusDetailSchema.optional().catch(undefined),
  })
  .transform((tool) => {
    const models = reportedModelsOf(tool.kind, tool.models);
    return {
      ...tool,
      models,
      modelsDetectionStatus:
        tool.modelsDetectionStatus === 'detected' && models === undefined
          ? undefined
          : tool.modelsDetectionStatus,
    };
  });

/**
 * How many runs of each coding tool a runner may hold at once, beside its total slots: `{ claude: 2, codex: 1 }`. A tool
 * left out has no limit of its own and is bounded by the total only; a limit above the total is bounded by the total.
 * Jobs use no coding tool and count against the total only.
 */
export type ToolSlots = Readonly<Partial<Record<AgentTool, number>>>;

export const ToolSlotsSchema: z.ZodType<ToolSlots> = z.partialRecord(
  AgentToolSchema,
  z.number().int().positive().max(64),
);

/** How many runs of one coding tool a runner holds at most (`slots`) and could take now (`free`). */
export interface ToolLoad {
  readonly slots: number;
  readonly free: number;
}

export const ToolLoadSchema: z.ZodType<ToolLoad> = z.object({
  slots: z.number().int().nonnegative(),
  free: z.number().int().nonnegative(),
});

/**
 * A runner does not choose its trust level: the person who created the registration token did (`team` or
 * `ownerOnly`, with the token's creator as the runner's owner), and people change it on the server afterwards. What a
 * runner offers is reported, never configured: its system, its features and its coding tools with whether each is
 * signed in.
 */
/** Complete capacity for one application; omitted tools have no additional limit. */
export interface RunnerCapacity {
  readonly slots: number;
  readonly toolSlots: ToolSlots;
}
export const RunnerCapacitySchema: z.ZodType<RunnerCapacity> = z.object({
  slots: z.number().int().positive().max(64),
  toolSlots: ToolSlotsSchema,
});

/**
 * The code hosts whose official command line a runner can find or install for a run (`RunGit.tools`), by the name a
 * connection to them uses, and the executable each one is: GitHub `gh`, GitLab `glab`, Gitea `gt` (not Graphite's `gt`)
 * and Gitee `gitee`.
 */
export const HOST_TOOL_PLATFORMS = [
  'github',
  'gitlab',
  'gitea',
  'gitee',
] as const;
export type HostToolPlatform = (typeof HOST_TOOL_PLATFORMS)[number];
export const HostToolPlatformSchema: z.ZodType<HostToolPlatform> =
  z.enum(HOST_TOOL_PLATFORMS);
export const HOST_TOOL_BINS: Readonly<Record<HostToolPlatform, string>> = {
  github: 'gh',
  gitlab: 'glab',
  gitea: 'gt',
  gitee: 'gitee',
};

/** How long a reported installation error may be; the runner redacts it and cuts it to this length. */
export const MAX_HOST_TOOL_ERROR_LENGTH = 300;

/**
 * One code host CLI as the runner last found it: `ready` with where it came from (`system`: the machine's own on
 * `PATH`; `managed`: installed by the runner into its own directory) and its version; `missing` when neither exists
 * (the runner installs it on the first call of a run); `failed` when the last installation failed, with the redacted
 * reason. Never carries a path.
 */
export interface HostToolState {
  readonly platform: HostToolPlatform;
  readonly bin: string;
  readonly status: 'ready' | 'missing' | 'failed';
  readonly source?: 'system' | 'managed';
  readonly version?: string;
  readonly error?: string;
}

export const HostToolStateSchema: z.ZodType<HostToolState> = z.object({
  platform: HostToolPlatformSchema,
  bin: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/u),
  status: z.enum(['ready', 'missing', 'failed']),
  source: z.enum(['system', 'managed']).optional(),
  version: z.string().max(64).optional(),
  error: z.string().max(MAX_HOST_TOOL_ERROR_LENGTH).optional(),
});

/**
 * The code host CLIs of a runner (`HeartbeatRequest.hostTools`): one entry per platform, and whether this machine's
 * system and architecture are ones the runner installs them on by itself (macOS and Linux on amd64 and arm64); on any
 * other a missing CLI has to be installed by hand. Optional and within protocol 11: older runners leave it out and
 * older servers ignore it.
 */
export interface HostToolsReport {
  readonly installSupported: boolean;
  readonly tools: readonly HostToolState[];
}

export const HostToolsReportSchema: z.ZodType<HostToolsReport> = z.object({
  installSupported: z.boolean(),
  tools: z.array(HostToolStateSchema).max(HOST_TOOL_PLATFORMS.length),
});

export interface RegisterRequest {
  /** The one-time token from "Add runner"; it decides the runner's trust level and owner. */
  readonly registrationToken: string;
  readonly name: string;
  readonly hostname: string;
  readonly os: string;
  readonly arch: string;
  /** The runner's own version, shown to people; never compared. */
  readonly version: string;
  /**
   * The product the runner runs as and updates itself to (`DIST_ROUTES.resolve`): `RUNNER_PRODUCT`, or the CLI that
   * carries it. Runners from before it was reported leave it out and are offered no update.
   */
  readonly product?: string;
  readonly protocolVersion: number;
  readonly features: readonly RunnerFeature[];
  readonly tools: readonly ToolInfo[];
  /** Legacy registration hint; current servers use only the online token configuration (default four). */
  readonly slots?: number;
  /** Legacy registration hint; current servers use the online token tool limits. */
  readonly toolSlots?: ToolSlots;
  /** What its owner's local policy lets it take (protocol 7); absent for anything. */
  readonly policy?: RunnerPolicy;
  /** The names of the variables it provides to a run that asks for them (`RunnerVariableNamesSchema`); absent for unknown. */
  readonly variables?: readonly string[];
  /** As in `HeartbeatRequest`: the code host CLIs it has. */
  readonly hostTools?: HostToolsReport;
}

/** How many variable names a runner reports at most. */
export const MAX_RUNNER_VARIABLES = 200;

/**
 * The names of the variables a runner provides to a run that asks for them by name (`RunWorkspace.passthrough`): its
 * local variables and the names its owner passes from its environment. Names only, never values; a runner from before
 * they were reported leaves them out.
 */
export const RunnerVariableNamesSchema: z.ZodType<readonly string[]> = z
  .array(z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,127}$/u))
  .max(MAX_RUNNER_VARIABLES);

export const RegisterRequestSchema: z.ZodType<RegisterRequest> = z.object({
  registrationToken: z.string().min(1),
  name: z.string().min(1).max(200),
  hostname: z.string().max(255),
  os: z.string().max(64),
  arch: z.string().max(64),
  version: z.string().max(64),
  product: z.string().regex(DIST_PRODUCT_PATTERN).optional(),
  protocolVersion: z.number().int(),
  features: z.array(RunnerFeatureSchema),
  tools: z.array(ReportedToolInfoSchema),
  slots: z.number().int().positive().max(64).optional(),
  toolSlots: ToolSlotsSchema.optional(),
  policy: RunnerPolicySchema.optional(),
  variables: RunnerVariableNamesSchema.optional(),
  hostTools: HostToolsReportSchema.optional(),
});

export interface RegisterResponse {
  readonly enabledTools?: readonly AgentTool[];
  /** The application the runner registered with; a runner keeps one registration per application `id`. */
  readonly app?: RunApp;
  readonly runnerId: string;
  /** Shown only here; the server keeps a hash. */
  readonly runnerKey: string;
  readonly heartbeatIntervalMs: number;
  readonly pollTimeoutMs: number;
  readonly leaseRenewMs: number;
  /** ISO 8601, for the runner to notice clock skew. */
  readonly serverTime: string;
  /** Online registration capacity; current servers default to four. */
  readonly slots?: number;
  /** The limits per coding tool the application gave it: its own when it sent them, else its registration token's. */
  readonly toolSlots?: ToolSlots;
}

export const RegisterResponseSchema: z.ZodType<RegisterResponse> = z.object({
  enabledTools: z.array(AgentToolSchema).optional(),
  app: RunAppSchema.optional(),
  runnerId: z.string(),
  runnerKey: z.string(),
  heartbeatIntervalMs: z.number().int().positive(),
  pollTimeoutMs: z.number().int().positive(),
  leaseRenewMs: z.number().int().positive(),
  serverTime: z.string(),
  slots: z.number().int().positive().optional(),
  toolSlots: ToolSlotsSchema.optional(),
});

export interface ActiveRun {
  readonly runId: string;
  readonly pid?: number;
  readonly startedAt?: string;
}

export const ActiveRunSchema: z.ZodType<ActiveRun> = z.object({
  runId: z.string(),
  pid: z.number().int().optional(),
  startedAt: z.string().optional(),
});

/** Host measurements available at this heartbeat, independent of the runner's slot capacity. */
export interface HostResources {
  /** Busy time since the preceding sample, absent until two samples are available. */
  readonly cpuPercent?: number;
  readonly cpuCores?: number;
  /** One, five and fifteen minute load averages. */
  readonly loadAvg?: readonly [number, number, number];
  readonly memoryTotalBytes?: number;
  readonly memoryAvailableBytes?: number;
  readonly swapTotalBytes?: number;
  readonly swapUsedBytes?: number;
  readonly uptimeSeconds?: number;
  readonly measuredAt?: string;
}

const bytes = z.number().int().nonnegative();
const loadAverage = z.number().nonnegative();

export const HostResourcesSchema: z.ZodType<HostResources> = z.object({
  cpuPercent: z.number().min(0).max(100).optional(),
  cpuCores: z.number().int().positive().optional(),
  loadAvg: z.tuple([loadAverage, loadAverage, loadAverage]).optional(),
  memoryTotalBytes: bytes.optional(),
  memoryAvailableBytes: bytes.optional(),
  swapTotalBytes: bytes.optional(),
  swapUsedBytes: bytes.optional(),
  uptimeSeconds: z.number().nonnegative().optional(),
  measuredAt: z.iso.datetime({ offset: true }).optional(),
});

/** What a runner reports every `heartbeatIntervalMs`: what it offers now, and the runs and jobs it holds. */
export interface HeartbeatRequest {
  readonly hostResources?: HostResources;
  /** The code host CLIs it has (`HostToolsReport`); absent from runners that do not report them. */
  readonly hostTools?: HostToolsReport;
  /** Disk sampled for this heartbeat; null when measurement failed. */
  readonly disk?: WorkspaceDisk | null;
  readonly version: string;
  /** As in `RegisterRequest`: the product the runner runs as. */
  readonly product?: string;
  readonly features: readonly RunnerFeature[];
  readonly tools: readonly ToolInfo[];
  /** The runs the runner is holding. */
  readonly active: readonly ActiveRun[];
  /** The jobs the runner is holding (protocol 4); a runner that takes none leaves it out. */
  readonly jobs?: readonly ActiveJob[];
  /**
   * Slots are shared by runs and jobs. `tools` holds, for each coding tool it has a limit for, how many runs of it the
   * runner holds at most and could take now within this application; absent from runners that keep no
   * limits per tool.
   */
  readonly load: {
    /** diskLow reports no intake while workspace disk capacity is below its configured threshold. */
    readonly draining?: 'updatePending' | 'pruning' | 'diskLow';
    readonly capacitySource?: 'online' | 'legacyLocal';
    readonly slots: number;
    readonly free: number;
    readonly tools?: Readonly<Partial<Record<AgentTool, ToolLoad>>>;
  };
  /** What its owner's local policy lets it take now (protocol 7); absent for anything. */
  readonly policy?: RunnerPolicy;
  /** As in `RegisterRequest`: the names of the variables it provides now. */
  readonly variables?: readonly string[];
}

export const HeartbeatRequestSchema: z.ZodType<HeartbeatRequest> = z.object({
  hostResources: HostResourcesSchema.optional(),
  hostTools: HostToolsReportSchema.optional(),
  disk: WorkspaceDiskSchema.nullable().optional(),
  version: z.string().max(64),
  product: z.string().regex(DIST_PRODUCT_PATTERN).optional(),
  features: z.array(RunnerFeatureSchema),
  tools: z.array(ReportedToolInfoSchema),
  active: z.array(ActiveRunSchema),
  jobs: z.array(ActiveJobSchema).optional(),
  load: z.object({
    capacitySource: z.enum(['online', 'legacyLocal']).optional(),
    draining: z.enum(['updatePending', 'pruning', 'diskLow']).optional(),
    slots: z.number().int().nonnegative(),
    free: z.number().int().nonnegative(),
    tools: z.partialRecord(AgentToolSchema, ToolLoadSchema).optional(),
  }),
  policy: RunnerPolicySchema.optional(),
  variables: RunnerVariableNamesSchema.optional(),
});

/**
 * A newer runner the application serves for this runner's target. A runner installed from the application's tarballs
 * downloads `downloadUrl` (with its key), checks `sha256`, and restarts on it between runs.
 */
export interface UpgradeNotice {
  readonly minVersion: string;
  readonly latestVersion: string;
  readonly downloadUrl: string;
  readonly reason: string;
  readonly sha256?: string;
  readonly channel?: string;
}

/**
 * A newer runner the application names on the npm registry instead of serving it as a tarball: install
 * `<package>@<latestVersion>` (an exact version) with the Node.js the machine has, and restart on it between runs.
 * Sent in `HeartbeatResponse.npmUpgrade`, only to a runner with the `npm` feature and never together with `upgrade`; a
 * runner without the feature is offered no update for a product the application has no tarball of, as before.
 */
export interface NpmUpgradeNotice {
  readonly latestVersion: string;
  readonly package: string;
  readonly reason: string;
  readonly channel?: string;
}

export const NpmUpgradeNoticeSchema: z.ZodType<NpmUpgradeNotice> = z.object({
  latestVersion: z.string().max(64).regex(EXACT_VERSION_PATTERN),
  package: z.string().max(214).regex(NPM_PACKAGE_PATTERN),
  reason: z.string(),
  channel: z.string().optional(),
});

/**
 * The server cannot work with a runner speaking this protocol. It keeps the runner connected and shows it as needing
 * an upgrade, answers its claims with no work and releases what it holds; the runner stays up, keeps sending
 * heartbeats and stops claiming until an answer comes without it (it was upgraded, or the server was).
 */
export interface UpgradeRequired {
  readonly status: 'upgradeRequired';
  /** The protocol the runner speaks, as the server read it. */
  readonly runnerProtocolVersion: number;
  /** The protocols the server serves. */
  readonly minProtocolVersion: number;
  readonly protocolVersion: number;
  readonly message: string;
}

export const UpgradeRequiredSchema: z.ZodType<UpgradeRequired> = z.object({
  status: z.literal('upgradeRequired'),
  runnerProtocolVersion: z.number().int(),
  minProtocolVersion: z.number().int(),
  protocolVersion: z.number().int(),
  message: z.string(),
});

export type FreeSpace =
  { readonly bytes: number } | { readonly percent: number };

export const FreeSpaceSchema: z.ZodType<FreeSpace> = z.union([
  z.strictObject({ bytes: z.number().int().positive() }),
  z.strictObject({ percent: z.number().gt(0).lt(100) }),
]);

export interface HeartbeatResponse {
  /** Omit to inherit local settings, or send null to disable this application's disk reserve. */
  readonly minFreeDisk?: FreeSpace | null;
  readonly diagnostics?: DiagnosticsRequest;
  /** The application accepts gzip-compressed JSON for run and job event and terminal reports. */
  readonly gzipRequests?: boolean;
  readonly enabledTools?: readonly AgentTool[];
  readonly detectTools?: boolean;
  readonly capacity?: RunnerCapacity;
  readonly ok: true;
  readonly serverTime: string;
  readonly upgrade?: UpgradeNotice;
  /** A newer runner to install from npm (`NpmUpgradeNotice`), for a runner with the `npm` feature only. */
  readonly npmUpgrade?: NpmUpgradeNotice;
  /** Present when the server cannot work with the runner's protocol: claim nothing until it is gone. */
  readonly compatibility?: UpgradeRequired;
  /** Runs among `active` whose cancellation was requested: stop them and acknowledge (`cancelAck`). */
  readonly cancelRequested: readonly string[];
  /** Runs among `active` this runner no longer holds (finished, or given back to the queue): stop them, report nothing. */
  readonly release: readonly string[];
  /** The same for the jobs the heartbeat reported (`HeartbeatRequest.jobs`); absent when it reported none. */
  readonly jobs?: {
    readonly cancelRequested: readonly string[];
    readonly release: readonly string[];
  };
  /** The application accepts reports of the runner's working directories (`workspaces.ts`); absent when it does not. */
  readonly workspaces?: WorkspaceReporting;
  /**
   * The protocol the server speaks (`PROTOCOL_VERSION`), added within version 11: a runner speaking an older one is
   * served but not handed runs that need what it lacks, so it updates or tells its owner. Absent from older servers.
   */
  readonly protocolVersion?: number;
}

export const HeartbeatResponseSchema: z.ZodType<HeartbeatResponse> = z.object({
  minFreeDisk: FreeSpaceSchema.nullable().optional(),
  diagnostics: DiagnosticsRequestSchema.optional(),
  gzipRequests: z.boolean().optional(),
  enabledTools: z.array(AgentToolSchema).optional(),
  detectTools: z.boolean().optional(),
  capacity: RunnerCapacitySchema.optional(),
  ok: z.literal(true),
  serverTime: z.string(),
  upgrade: z
    .object({
      minVersion: z.string(),
      latestVersion: z.string(),
      downloadUrl: z.string(),
      reason: z.string(),
      sha256: z
        .string()
        .regex(/^[0-9a-f]{64}$/u)
        .optional(),
      channel: z.string().optional(),
    })
    .optional(),
  npmUpgrade: NpmUpgradeNoticeSchema.optional(),
  compatibility: UpgradeRequiredSchema.optional(),
  cancelRequested: z.array(z.string()),
  release: z.array(z.string()),
  jobs: z
    .object({
      cancelRequested: z.array(z.string()),
      release: z.array(z.string()),
    })
    .optional(),
  workspaces: WorkspaceReportingSchema.optional(),
  protocolVersion: z.number().int().optional(),
});

export interface ClaimRequest {
  /** How many runs and jobs together the runner can take now. */
  readonly free: number;
  /**
   * How many runs of each coding tool it can take now, for the tools it keeps a limit for; a tool left out is bounded
   * by `free` only. Absent from runners that keep no limits per tool.
   */
  readonly tools?: Readonly<Partial<Record<AgentTool, number>>>;
}

export const ClaimRequestSchema: z.ZodType<ClaimRequest> = z.object({
  free: z.number().int().nonnegative().max(64),
  tools: z
    .partialRecord(AgentToolSchema, z.number().int().nonnegative().max(64))
    .optional(),
});

/**
 * An empty `runs` (and no `jobs`) means the wait ended without work; claim again. Together they hold at most `free`
 * items. `jobs` (protocol 4) only ever holds jobs of kinds the runner announced (`jobs.<kind>` features).
 */
export interface ClaimResponse {
  readonly runs: readonly RunPayload[];
  readonly jobs?: readonly JobPayload[];
}

export const ClaimResponseSchema: z.ZodType<ClaimResponse> = z.object({
  runs: z.array(RunPayloadSchema),
  jobs: z.array(JobPayloadSchema).optional(),
});

export type LeaseRequest = Readonly<Record<string, never>>;

export const LeaseRequestSchema: z.ZodType<LeaseRequest> = z.object({});

export interface LeaseResponse {
  readonly leaseExpiresAt: string;
  readonly cancelRequested: boolean;
  /** Input not yet reported as handled, including what was given at claim time. */
  readonly inputs: readonly RunInput[];
}

export const LeaseResponseSchema: z.ZodType<LeaseResponse> = z.object({
  leaseExpiresAt: z.string(),
  cancelRequested: z.boolean(),
  inputs: z.array(RunInputSchema),
});

export interface StartRequest {
  readonly workDir: string;
  readonly adapter: { readonly kind: AgentTool; readonly version?: string };
  /** Whether the agent takes input while running; if not, input waits for the next run. */
  readonly acceptsInput: boolean;
  readonly sessionId?: string | null;
}

export const StartRequestSchema: z.ZodType<StartRequest> = z.object({
  workDir: z.string().max(1024),
  adapter: z.object({
    kind: AgentToolSchema,
    version: z.string().max(64).optional(),
  }),
  acceptsInput: z.boolean(),
  sessionId: z.string().max(200).nullable().optional(),
});

export interface StartResponse {
  readonly status: RunStatus;
  readonly leaseExpiresAt: string;
  readonly cancelRequested: boolean;
  readonly inputs: readonly RunInput[];
}

export const StartResponseSchema: z.ZodType<StartResponse> = z.object({
  status: RunStatusSchema,
  leaseExpiresAt: z.string(),
  cancelRequested: z.boolean(),
  inputs: z.array(RunInputSchema),
});

export interface EventsRequest {
  readonly events: readonly RunEvent[];
}

export const EventsRequestSchema: z.ZodType<EventsRequest> = z.object({
  events: z.array(RunEventSchema).max(MAX_EVENTS_PER_BATCH),
});

export interface EventsResponse {
  /** Events stored by this request. */
  readonly accepted: number;
  /** Events already stored by an earlier request. */
  readonly duplicates: number;
  readonly cancelRequested: boolean;
  /**
   * A run's input that arrived since its runner last asked, now delivered to it (as a status poll would): what a
   * person sends while the agent works reaches it with the next events, not the next poll. Absent from older servers.
   */
  readonly inputs?: readonly RunInput[];
}

export const EventsResponseSchema: z.ZodType<EventsResponse> = z.object({
  accepted: z.number().int().nonnegative(),
  duplicates: z.number().int().nonnegative(),
  cancelRequested: z.boolean(),
  inputs: z.array(RunInputSchema).optional(),
});

export interface StatusResponse {
  readonly status: RunStatus;
  readonly cancelRequested: boolean;
  readonly inputs: readonly RunInput[];
  readonly leaseExpiresAt: string | null;
}

export const StatusResponseSchema: z.ZodType<StatusResponse> = z.object({
  status: RunStatusSchema,
  cancelRequested: z.boolean(),
  inputs: z.array(RunInputSchema),
  leaseExpiresAt: z.string().nullable(),
});

/**
 * Why the runner could not push a repository at the end of a run:
 *
 * - `authFailed`: the remote refused the credential, also after one fresh one;
 * - `credentialUnavailable`: the application could not issue a credential just now (its code host unavailable or slow);
 * - `credentialDenied`: the application will not issue one (no access to the repository, an installation gone);
 * - `leaseLost`: the run was no longer this runner's, so nothing was pushed;
 * - `rejected`: the remote or the push guard refused the push itself (not a fast-forward, a protected branch);
 * - `sshAuthFailed`, `sshHostKeyMismatch`, `sshPushRejected` and `sshUnreachable`: SSH transport or push failures;
 * - `error`: anything else, such as the network.
 */
export const REPO_PUSH_FAILURES = [
  'authFailed',
  'credentialUnavailable',
  'credentialDenied',
  'leaseLost',
  'rejected',
  'sshAuthFailed',
  'sshHostKeyMismatch',
  'sshPushRejected',
  'sshUnreachable',
  'error',
] as const;

export type RepoPushFailure = (typeof REPO_PUSH_FAILURES)[number];

export const RepoPushFailureSchema: z.ZodType<RepoPushFailure> =
  z.enum(REPO_PUSH_FAILURES);

export interface RepoReport {
  readonly url: string;
  /** The remote target branch, including for runners using private local branch aliases. */
  readonly branch: string;
  readonly targetBranch?: string;
  readonly localBranch?: string;
  readonly pushed: boolean;
  readonly headSha?: string;
  /** Why it was not pushed, when the runner tried and failed (protocol 9); `message` is redacted and safe to show. */
  readonly failure?: {
    readonly reason: RepoPushFailure;
    readonly message: string;
  };
}

export const RepoReportSchema: z.ZodType<RepoReport> = z.object({
  url: z.string().min(1),
  branch: z.string().min(1),
  targetBranch: z.string().min(1).optional(),
  localBranch: z.string().min(1).optional(),
  pushed: z.boolean(),
  headSha: z.string().max(64).optional(),
  failure: z
    .object({
      reason: RepoPushFailureSchema,
      message: z.string().max(2000),
    })
    .optional(),
});

export interface CompleteRequest {
  readonly summary: string;
  /** Durable conversation events skipped or still queued at completion. */
  readonly undeliveredEvents?: number;
  /**
   * Must cover every input the run was given, or the server answers `RUN_INPUT_PENDING` with the rest
   * (`details.inputIds`, `details.inputs`). An input counts as handled once it was delivered to the agent (the runner
   * reports an `input` event for it); input that arrived after the agent's last turn must be delivered in another turn
   * before the run completes.
   */
  readonly handledInputIds: readonly string[];
  readonly usage?: readonly Usage[];
  readonly sessionId?: string;
  readonly repos?: readonly RepoReport[];
}

export const CompleteRequestSchema: z.ZodType<CompleteRequest> = z.object({
  summary: z.string().max(100_000),
  undeliveredEvents: z.number().int().nonnegative().optional(),
  handledInputIds: z.array(z.string()),
  usage: z.array(UsageSchema).optional(),
  sessionId: z.string().max(200).optional(),
  repos: z.array(RepoReportSchema).optional(),
});

export interface FailRequest {
  readonly quota?: QuotaReport;
  readonly reason: FailureReason;
  readonly detail?: string;
  readonly handledInputIds?: readonly string[];
  readonly usage?: readonly Usage[];
  readonly sessionId?: string;
  readonly repos?: readonly RepoReport[];
}

export const FailRequestSchema: z.ZodType<FailRequest> = z.object({
  quota: QuotaReportSchema.optional(),
  reason: FailureReasonSchema,
  detail: z.string().max(10_000).optional(),
  handledInputIds: z.array(z.string()).optional(),
  usage: z.array(UsageSchema).optional(),
  sessionId: z.string().max(200).optional(),
  repos: z.array(RepoReportSchema).optional(),
});

export interface CancelAckRequest {
  readonly sessionId?: string;
  readonly handledInputIds?: readonly string[];
  readonly usage?: readonly Usage[];
}

export const CancelAckRequestSchema: z.ZodType<CancelAckRequest> = z.object({
  sessionId: z.string().max(200).optional(),
  handledInputIds: z.array(z.string()).optional(),
  usage: z.array(UsageSchema).optional(),
});

/** The answer to `complete`, `fail` and `cancelAck`. */
export interface FinishResponse {
  readonly status: RunStatus;
  /** Set when a failed attempt went back to the queue: when the next attempt may start. */
  readonly retryAt?: string;
}

export const FinishResponseSchema: z.ZodType<FinishResponse> = z.object({
  status: RunStatusSchema,
  retryAt: z.string().optional(),
});
