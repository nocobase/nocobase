import { z } from 'zod';

export const protocolVersion = 3 as const;

export function supportsProtocolVersion(
  version: number,
  nodeId?: string,
): boolean {
  // Protocol 2 clients can only read a UUID in credentials, scopes and welcome messages.
  return (
    version === protocolVersion ||
    (version === 2 && id.safeParse(nodeId).success)
  );
}
/**
 * Daemon features a Main checks before relying on them, listed in `describeHost`'s `daemonFeatures`. A Daemon that
 * predates a feature does not list it, and a Main must not send it the matching methods: an unknown method closes the
 * connection. `config`: `publishAppConfig` and `getAppConfigStatus`. `backup`: backup, restore, deletion and archive transfer.
 * `backupRetention`: remove an instance with `removeDeploymentKeepingBackups` and delete retained backups later.
 * `update`: request an in-place Daemon update with `updateDaemon`. `volumeClaim`: `claimVolume` and `releaseVolume`.
 */
export const daemonFeatures: readonly [
  'config',
  'backup',
  'filesOnly',
  'checkDatabase',
  'update',
  'volumeClaim',
  'stoppedRestore',
  'startDeployment',
  'stopDeployment',
  'restartApp',
] = [
  'config',
  'backup',
  'filesOnly',
  'checkDatabase',
  'update',
  'volumeClaim',
  'stoppedRestore',
  'startDeployment',
  'stopDeployment',
  'restartApp',
];
export const backupPath = '/api/deployment/daemons/backups/' as const;
export type DaemonFeature = (typeof daemonFeatures)[number];
// An upgrade header is ignored by older controllers. A positive response from the Host is still required for writes.
export const recycleHeader = 'x-nocobase-daemon-recycle' as const;
export const registrationPath = '/api/deployment/daemons/register' as const;
export const artifactPath = '/api/deployment/daemons/artifacts/' as const;
export const resourceReportHeader =
  'x-nocobase-daemon-resource-report' as const;
export const updateReportHeader = 'x-nocobase-daemon-update-report' as const;
export const storageReportHeader = 'x-nocobase-daemon-storage-report' as const;
export const connectPath = '/api/deployment/daemons/connect' as const;
export const daemonDistPath = '/api/deployment/daemon/dist' as const;
export const daemonProduct = 'nocobase-daemon' as const;
export const daemonMessageLimit: number = 8 * 1024 * 1024;
export const artifactGrantPattern: RegExp = /^(\d{13})\.([A-Za-z0-9_-]{43})$/;

export const daemonErrorCodes: readonly [
  'DAEMON_DISCONNECTED',
  'DAEMON_PROTOCOL_MISMATCH',
  'DAEMON_INVALID_MESSAGE',
  'DAEMON_HOST_UNAVAILABLE',
  'DAEMON_COMMAND_FAILED',
  'DAEMON_ARTIFACT_INVALID',
  'DAEMON_UP_TO_DATE',
  'DAEMON_UPDATE_BUSY',
  'DAEMON_UPDATE_RUNNING',
  'DAEMON_NOT_INSTALLED',
  'DAEMON_UPDATING',
] = [
  'DAEMON_DISCONNECTED',
  'DAEMON_PROTOCOL_MISMATCH',
  'DAEMON_INVALID_MESSAGE',
  'DAEMON_HOST_UNAVAILABLE',
  'DAEMON_COMMAND_FAILED',
  'DAEMON_ARTIFACT_INVALID',
  'DAEMON_UP_TO_DATE',
  'DAEMON_UPDATE_BUSY',
  'DAEMON_UPDATE_RUNNING',
  'DAEMON_NOT_INSTALLED',
  'DAEMON_UPDATING',
];

const id = z.uuid();
const nodeId = z.union([id, z.string().regex(/^[a-z0-9]{12}$/)]);
export const daemonNodeIdSchema: z.ZodType<string> = nodeId;
export const daemonAppIdSchema: z.ZodString = z
  .string()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/);
const appId = daemonAppIdSchema;
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const credential = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const hostname = z.string().min(1).max(253);
const mainUrl = z.url({ protocol: /^https?$/ });
// Main validates reported addresses and explains refusals without rejecting the rest of the node report.
const entryAddress = z.string().trim().min(1).max(2048).nullable();

const nodeReportShape = z.strictObject({
  name: z.string().trim().min(1).max(200),
  host: hostname,
  port: z.number().int().min(1).max(65535).nullable(),
  internalAddress: entryAddress,
  publicAddress: entryAddress,
});

const wireVersion = z.number().int().positive().max(2147483647);

/** Validates the Daemon's enrollment request. */
export const registerSchema: z.ZodObject<
  { protocolVersion: z.ZodNumber; name: z.ZodString },
  z.core.$strict
> = z.strictObject({
  protocolVersion: wireVersion.meta({
    description: 'Daemon protocol version at enrollment.',
  }),
  name: nodeReportShape.shape.name.meta({
    description: 'Name of the registered Host node.',
  }),
}) satisfies z.ZodType<RegisterInput>;

/** Describes the identity and credential returned once at enrollment. */
export const nodeIdentitySchema: z.ZodObject<
  {
    serverId: z.ZodUnion<readonly [z.ZodUUID, z.ZodString]>;
    nodeId: z.ZodUnion<readonly [z.ZodUUID, z.ZodString]>;
    credential: z.ZodString;
  },
  z.core.$strict
> = z.strictObject({
  serverId: nodeId.meta({ description: 'Stable Daemon server identifier.' }),
  nodeId: nodeId.meta({ description: 'Stable Deployment node identifier.' }),
  credential: credential.meta({
    description: 'Node credential shown once at registration.',
  }),
}) satisfies z.ZodType<NodeIdentity>;

const scopeId = z.templateLiteral(['dpl.', nodeId]);
const scope = z.strictObject({
  id: scopeId,
  backend: z.literal('in-process'),
});
const deployment = z
  .strictObject({
    id: appId,
    appId,
    operationId: id,
    scope,
    retryCapacity: z.literal(true).optional(),
    artifact: z.strictObject({
      key: z.string().regex(/^archives\/[a-f0-9]{64}\.tar\.gz$/),
      appId,
      version: z.string().min(1).max(200),
      checksum: digest,
    }),
    desiredState: z.enum(['running', 'stopped']),
    backend: z.literal('in-process'),
    activation: z.literal('eager'),
    idleStopMs: z.literal(0),
    dormantAfterMs: z.literal(0),
    basePath: z.string().max(2048),
    config: z.strictObject({
      provider: z.literal('file'),
      revision: z.string().max(32),
      content: z.string().max(2 * 1024 * 1024),
    }),
    env: z.record(z.string(), z.string()).optional(),
  })
  .refine(
    (value) =>
      value.id === value.appId &&
      value.artifact.appId === value.appId &&
      value.artifact.key === `archives/${value.artifact.checksum}.tar.gz`,
  );

const artifactTransferShape = z.strictObject({
  url: mainUrl,
  grant: z.string().regex(artifactGrantPattern),
  digest,
  size: z.number().int().positive(),
});

const sequence = z.number().int().positive();
const fence = { nodeId, hostId: id, operationId: id, sequence };
const policy = z.strictObject({ revision: sequence, enabled: z.boolean() });
const memory = z.strictObject({
  heapUsed: z.number().nonnegative(),
  rss: z.number().nonnegative(),
});
const reason = z.string().regex(/^[A-Z][A-Z0-9_]{0,79}$/);
const timestamp = z.number().int().nonnegative();
const receipt = z.strictObject({
  ...fence,
  phase: z.enum([
    'draining',
    'restarting',
    'ready',
    'waiting',
    'restoring',
    'restored',
    'failed',
  ]),
  startedAt: timestamp,
  updatedAt: timestamp,
  policyRevision: sequence.optional(),
  before: memory.optional(),
  after: memory.optional(),
  errorCode: reason.optional(),
  restore: z
    .strictObject({
      hostId: id,
      revision: sequence,
      digest,
      items: z.array(
        z.strictObject({
          appId,
          revision: sequence,
          errorCode: reason.optional(),
        }),
      ),
    })
    .optional(),
});

/** Only revisions and outcomes cross the receipt boundary. Neither configuration nor environment values are stored. */
export interface RecycleFence {
  nodeId: string;
  hostId: string;
  operationId: string;
  sequence: number;
}
export interface RecycleReceipt extends RecycleFence {
  phase:
    | 'draining'
    | 'restarting'
    | 'ready'
    | 'waiting'
    | 'restoring'
    | 'restored'
    | 'failed';
  startedAt: number;
  updatedAt: number;
  policyRevision?: number;
  before?: { heapUsed: number; rss: number };
  after?: { heapUsed: number; rss: number };
  errorCode?: string;
  restore?: {
    hostId: string;
    revision: number;
    digest: string;
    items: { appId: string; revision: number; errorCode?: string }[];
  };
}
export interface RecycleJournal {
  nodeId: string;
  sequence: number;
  policy?: { revision: number; enabled: boolean };
  attempts: number[];
  receipt?: RecycleReceipt;
}
export const recycleJournalSchema: z.ZodType<RecycleJournal> = z.strictObject({
  nodeId,
  sequence: z.number().int().nonnegative(),
  policy: policy.optional(),
  attempts: z.array(timestamp),
  receipt: receipt.optional(),
});
export interface BackupToolReport {
  database: 'sqlite' | 'postgres' | 'mysql' | 'mariadb';
  tools: { name: string; version: string | null }[];
}
export const backupToolsSchema: z.ZodType<BackupToolReport[]> = z
  .array(
    z.strictObject({
      database: z
        .enum(['sqlite', 'postgres', 'mysql', 'mariadb'])
        .meta({ description: 'Database engine.' }),
      tools: z
        .array(
          z.strictObject({
            name: z
              .string()
              .max(32)
              .meta({ description: 'Required command-line tool.' }),
            version: z
              .string()
              .max(128)
              .nullable()
              .meta({ description: 'Tool version or null if unavailable.' }),
          }),
        )
        .max(3)
        .meta({
          description: 'Database clients required for backup and restore.',
        }),
    }),
  )
  .max(4);

// Only in-process records may be reinstalled. In particular, never accept a backend location or path.
const backupRecord = z.strictObject({
  backupId: id,
  appId,
  createdAt: z.iso.datetime(),
  size: z.number().int().positive(),
  sha256: digest,
  filesOnly: z.literal(true).optional(),
  complete: z.literal(true),
  manifest: z.record(z.string(), z.json()),
  version: z.string().nullable(),
  artifact: z.string().nullable(),
  configRevision: z.string().optional(),
  configSha256: digest.optional(),
});
export interface BackupRecord {
  backupId: string;
  appId: string;
  createdAt: string;
  size: number;
  sha256: string;
  filesOnly?: true;
  complete: true;
  manifest: Record<string, JsonValue>;
  version: string | null;
  artifact: string | null;
  configRevision?: string;
  configSha256?: string;
}
export const backupRecordSchema: z.ZodType<BackupRecord> = backupRecord;
const backupTarget = { scope, appId, backupId: id };
const backupTransfer = z.strictObject({
  scope,
  record: backupRecord,
  direction: z.enum(['upload', 'download']),
  createDatabase: z.boolean().optional(),
  grant: z.string().regex(artifactGrantPattern),
});
export interface BackupTransfer {
  scope: Scope;
  record: BackupRecord;
  direction: 'upload' | 'download';
  createDatabase?: boolean;
  grant: string;
}

const commandShape = z.discriminatedUnion('method', [
  z.strictObject({
    method: z.literal('updateDaemon'),
    input: z.strictObject({ operationId: id }),
  }),
  z.strictObject({
    method: z.literal('setRecyclePolicy'),
    input: z.strictObject({ nodeId, hostId: id, policy }),
  }),
  z.strictObject({
    method: z.literal('recycleHost'),
    input: z.strictObject({
      ...fence,
      policyRevision: sequence,
      drain: z.literal(true).optional(),
    }),
  }),
  z.strictObject({
    method: z.literal('recoverHost'),
    input: z.strictObject({
      ...fence,
      scope,
      revision: sequence,
      deployments: z.array(deployment),
      revisions: z.array(sequence),
    }),
  }),
  z.strictObject({
    method: z.literal('confirmRecovery'),
    input: z.strictObject({
      ...fence,
      digest: digest.optional(),
    }),
  }),
  z.strictObject({
    method: z.literal('setCapacityPolicy'),
    input: z.strictObject({ evictIdleOnCapacity: z.boolean() }),
  }),
  z.strictObject({
    method: z.literal('createBackup'),
    input: z.strictObject({
      scope,
      appId,
      operationId: id,
      offline: z.boolean().optional(),
      filesOnly: z.boolean().optional(),
    }),
  }),
  z.strictObject({
    method: z.literal('deleteBackup'),
    input: z.strictObject(backupTarget),
  }),
  z.strictObject({
    method: z.literal('restoreBackup'),
    input: z
      .strictObject({
        ...backupTarget,
        filesOnly: z.boolean().optional(),
        operationId: id,
        sha256: digest,
        deployment,
      })
      .refine(
        (input) =>
          input.appId === input.deployment.appId &&
          input.scope.id === input.deployment.scope.id &&
          input.operationId === input.deployment.operationId,
      ),
  }),
  z.strictObject({
    method: z.literal('transferBackup'),
    input: backupTransfer,
  }),
  z.strictObject({
    method: z.literal('prepareArtifact'),
    input: artifactTransferShape,
  }),
  z.strictObject({ method: z.literal('startDeployment'), input: deployment }),
  z.strictObject({
    method: z.literal('stopDeployment'),
    input: z.strictObject({ appId, scope }),
  }),
  z.strictObject({
    method: z.literal('restartApp'),
    input: z.strictObject({
      appId,
      scope,
      reason: z.string().max(512).optional(),
    }),
  }),
  z.strictObject({ method: z.literal('applyDeployment'), input: deployment }),
  z.strictObject({
    method: z.literal('restoreDeploymentSet'),
    input: z.strictObject({
      revision: z.number().int().nonnegative(),
      scope,
      partial: z.literal(true),
      deployments: z.array(deployment),
    }),
  }),
  z.strictObject({
    method: z.literal('removeDeploymentKeepingBackups'),
    input: z.strictObject({ appId, scope }),
  }),
  z.strictObject({
    method: z.literal('removeDeployment'),
    input: z.strictObject({ appId, scope, purgeData: z.boolean().optional() }),
  }),
  z.strictObject({
    method: z.literal('claimVolume'),
    input: z.strictObject({ appId, scope, claim: id }),
  }),
  z.strictObject({
    method: z.literal('releaseVolume'),
    input: z.strictObject({ appId, scope, claim: id }),
  }),
  z.strictObject({
    method: z.literal('cancelDeployment'),
    input: z.strictObject({
      operationId: id,
      appId,
      scope,
      queuedOnly: z.boolean().optional(),
    }),
  }),
  z.strictObject({
    method: z.literal('publishAppConfig'),
    input: z.strictObject({
      appId,
      scope,
      content: z.string().max(2 * 1024 * 1024),
      revision: z.string().regex(/^\d{1,32}$/),
      mode: z.enum(['live-only', 'any']),
    }),
  }),
]);

const queryShape = z.discriminatedUnion('method', [
  z.strictObject({
    method: z.literal('checkDatabase'),
    input: z.strictObject({
      host: z.string().trim().min(1).max(255),
      port: z.number().int().min(1).max(65535),
      allowLoopback: z.boolean(),
    }),
  }),
  z.strictObject({ method: z.literal('getRecycleState') }),
  z.strictObject({ method: z.literal('describeHost') }),
  z.strictObject({ method: z.literal('checkScope'), input: scope }),
  z.strictObject({
    method: z.literal('getStatus'),
    input: z.strictObject({
      scope: scopeId,
      appIds: z.array(appId).optional(),
    }),
  }),
  z.strictObject({
    method: z.literal('getOperation'),
    input: z.strictObject({ operationId: id, scope }),
  }),
  z.strictObject({
    method: z.literal('deploymentProgress'),
    input: z.strictObject({ operationId: id, appId, scope }),
  }),
  z.strictObject({
    method: z.literal('readAppLogs'),
    input: z.strictObject({
      appId,
      scope,
      query: z.strictObject({
        cursor: z.string().max(4096).optional(),
        search: z.string().max(500).optional(),
        since: z.string().max(64).optional(),
        until: z.string().max(64).optional(),
        fromStart: z.boolean().optional(),
        source: z.string().max(64).optional(),
        level: z.string().max(64).optional(),
      }),
    }),
  }),
  z.strictObject({
    method: z.literal('getAppConfigStatus'),
    input: z.strictObject({ appId, scope }),
  }),
]);

const outcome = z.discriminatedUnion('ok', [
  z.strictObject({ ok: z.literal(true), value: z.json() }),
  z.strictObject({
    ok: z.literal(false),
    code: z.string().regex(/^[A-Z][A-Z0-9_]{0,79}$/),
  }),
]);
const resultShape = z.strictObject({
  type: z.literal('result'),
  operationId: id,
  outcome,
});

const helloShape = z.strictObject({
  type: z.literal('hello'),
  protocolVersion: wireVersion,
  serverId: nodeId,
});

export interface NodeResourceReading {
  sampledAt: string;
  cpuPercent: number | null;
  memory: { totalBytes: number; availableBytes: number } | null;
  disk: {
    totalBytes: number;
    usedBytes: number;
    availableBytes: number;
  } | null;
  loadAverage: { one: number; five: number; fifteen: number } | null;
}

const bytes = (description: string) =>
  z.number().int().nonnegative().meta({ description });

export const nodeResourceReadingSchema: z.ZodType<NodeResourceReading> = z
  .strictObject({
    sampledAt: z.iso
      .datetime()
      .meta({ description: 'Daemon sample time in UTC.' }),
    cpuPercent: z.number().min(0).max(100).nullable().meta({
      description:
        'Busy CPU time across all machine CPUs, as a percentage, or null.',
    }),
    memory: z
      .strictObject({
        totalBytes: bytes(
          'Machine memory capped at the cgroup limit, in bytes.',
        ),
        availableBytes: bytes(
          'Memory available to the machine and cgroup, in bytes.',
        ),
      })
      .nullable()
      .meta({ description: 'Machine memory, or null when unavailable.' }),
    disk: z
      .strictObject({
        totalBytes: bytes('Total filesystem space, in bytes.'),
        usedBytes: bytes('Allocated filesystem space, in bytes.'),
        availableBytes: bytes(
          'Filesystem space available to unprivileged users, excluding reserved blocks, in bytes.',
        ),
      })
      .nullable()
      .meta({
        description:
          'Filesystem containing the Host data directory, or null when unavailable.',
      }),
    loadAverage: z
      .strictObject({
        one: z
          .number()
          .nonnegative()
          .meta({ description: 'One-minute average.' }),
        five: z
          .number()
          .nonnegative()
          .meta({ description: 'Five-minute average.' }),
        fifteen: z
          .number()
          .nonnegative()
          .meta({ description: 'Fifteen-minute average.' }),
      })
      .nullable()
      .meta({
        description: 'Machine load averages, or null when unavailable.',
      }),
  })
  .meta({ ref: 'DeploymentNodeResourceReading' });

export interface InstanceStorageReport {
  sampledAt: string;
  bytesByApp: Record<string, number>;
}
export const instanceStorageReportSchema: z.ZodType<InstanceStorageReport> =
  z.strictObject({
    sampledAt: z.iso.datetime(),
    bytesByApp: z.record(appId, z.number().int().nonnegative()),
  });

const mainMessageShape = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('welcome'),
    protocolVersion: wireVersion,
    nodeId,
    resourceReports: z.literal(true).optional(),
    updateReports: z.literal(true).optional(),
    storageReports: z.literal(true).optional(),
  }),
  z.strictObject({
    type: z.literal('command'),
    requestId: id,
    command: commandShape,
  }),
  z.strictObject({
    type: z.literal('query'),
    requestId: id,
    query: queryShape,
  }),
  z.strictObject({ type: z.literal('ack'), operationId: id }),
]);
export const hostStartupErrorSchema: z.ZodType<HostStartupErrorCode> = z.enum([
  'HOST_PORT_IN_USE',
  'HOST_START_FAILED',
]);
export type HostStartupErrorCode = 'HOST_PORT_IN_USE' | 'HOST_START_FAILED';

export interface DaemonUpdate {
  autoUpdate: {
    mode: 'cron' | 'immediate' | 'off' | 'unavailable';
    cron: string | null;
    timeZone: string;
    utcOffset: string;
    offeredVersion: string | null;
    nextAttemptAt: string | null;
    skippedVersion: string | null;
  };
  activity: DaemonUpdateActivity | null;
}

export interface DaemonUpdateActivity {
  trigger: 'auto' | 'manual' | 'cli';
  fromVersion: string;
  targetVersion: string;
  status: 'downloading' | 'restarting' | 'succeeded' | 'failed';
  code?: string;
  startedAt: string;
  finishedAt?: string;
}

const version = z.string().regex(/^[a-zA-Z0-9.+-]{1,100}$/);
export const daemonUpdateActivitySchema: z.ZodType<DaemonUpdateActivity> =
  z.strictObject({
    trigger: z.enum(['auto', 'manual', 'cli']),
    fromVersion: version,
    targetVersion: version,
    status: z.enum(['downloading', 'restarting', 'succeeded', 'failed']),
    code: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]{0,79}$/)
      .optional(),
    startedAt: z.iso.datetime(),
    finishedAt: z.iso.datetime().optional(),
  });
const updateShape = z.strictObject({
  autoUpdate: z.strictObject({
    mode: z.enum(['cron', 'immediate', 'off', 'unavailable']),
    cron: z.string().max(256).nullable(),
    timeZone: z.string().min(1).max(100),
    utcOffset: z.string().regex(/^[+-]\d{2}:\d{2}$/),
    offeredVersion: version.nullable(),
    nextAttemptAt: z.iso.datetime().nullable(),
    skippedVersion: version.nullable(),
  }),
  activity: daemonUpdateActivitySchema.nullable(),
});
export const daemonUpdateSchema: z.ZodType<DaemonUpdate> = updateShape;

const daemonMessageShape = z.discriminatedUnion('type', [
  helloShape,
  updateShape.extend({ type: z.literal('update') }),
  z.strictObject({
    type: z.literal('report'),
    revision: z.number().int().positive(),
    hostReady: z.boolean(),
    hostErrorCode: hostStartupErrorSchema.optional(),
    config: nodeReportShape,
  }),
  z.strictObject({
    type: z.literal('heartbeat'),
    hostReady: z.boolean(),
    hostErrorCode: hostStartupErrorSchema.optional(),
  }),
  z.strictObject({
    type: z.literal('resources'),
    reading: nodeResourceReadingSchema,
  }),
  z.strictObject({
    type: z.literal('storage'),
    reading: instanceStorageReportSchema,
  }),
  resultShape,
  z.strictObject({ type: z.literal('response'), requestId: id, outcome }),
  z.strictObject({
    type: z.literal('progress'),
    requestId: id,
    entry: z.record(z.string(), z.json()),
  }),
]);

export interface NodeReport {
  name: string;
  host: string;
  port: number | null;
  internalAddress: string | null;
  publicAddress: string | null;
}
export interface RegisterInput {
  protocolVersion: number;
  name: string;
}
export interface NodeIdentity {
  serverId: string;
  nodeId: string;
  credential: string;
}
export interface ArtifactTransfer {
  url: string;
  digest: string;
  size: number;
  grant: string;
}

interface Scope {
  id: string;
  backend: 'in-process';
}
interface Deployment {
  id: string;
  appId: string;
  operationId: string;
  scope: Scope;
  retryCapacity?: true;
  artifact: { key: string; appId: string; version: string; checksum: string };
  desiredState: 'running' | 'stopped';
  backend: 'in-process';
  activation: 'eager';
  idleStopMs: 0;
  dormantAfterMs: 0;
  basePath: string;
  config: { provider: 'file'; revision: string; content: string };
  env?: Record<string, string>;
}
interface LogQuery {
  cursor?: string;
  search?: string;
  since?: string;
  until?: string;
  fromStart?: boolean;
  source?: string;
  level?: string;
}

export type RecycleCommand =
  | {
      method: 'setRecyclePolicy';
      input: {
        nodeId: string;
        hostId: string;
        policy: { revision: number; enabled: boolean };
      };
    }
  | {
      method: 'recycleHost';
      input: RecycleFence & { policyRevision: number; drain?: true };
    }
  | {
      method: 'recoverHost';
      input: RecycleFence & {
        scope: Scope;
        revision: number;
        deployments: Deployment[];
        revisions: number[];
      };
    }
  | { method: 'confirmRecovery'; input: RecycleFence & { digest?: string } };

export type BackupCommand =
  | {
      method: 'createBackup';
      input: {
        scope: Scope;
        appId: string;
        operationId: string;
        offline?: boolean;
        filesOnly?: boolean;
      };
    }
  | {
      method: 'deleteBackup';
      input: { scope: Scope; appId: string; backupId: string };
    }
  | {
      method: 'restoreBackup';
      input: {
        scope: Scope;
        appId: string;
        operationId: string;
        backupId: string;
        filesOnly?: boolean;
        sha256: string;
        deployment: Deployment;
      };
    }
  | { method: 'transferBackup'; input: BackupTransfer };

export type Command =
  | { method: 'updateDaemon'; input: { operationId: string } }
  | BackupCommand
  | RecycleCommand
  | { method: 'setCapacityPolicy'; input: { evictIdleOnCapacity: boolean } }
  | { method: 'prepareArtifact'; input: ArtifactTransfer }
  | { method: 'startDeployment'; input: Deployment }
  | { method: 'stopDeployment'; input: { appId: string; scope: Scope } }
  | {
      method: 'restartApp';
      input: { appId: string; scope: Scope; reason?: string };
    }
  | { method: 'applyDeployment'; input: Deployment }
  | {
      method: 'restoreDeploymentSet';
      input: {
        revision: number;
        scope: Scope;
        partial: true;
        deployments: Deployment[];
      };
    }
  /** Only for a Daemon advertising backupRetention. Never retry an ambiguous result as a purge. */
  | {
      method: 'removeDeploymentKeepingBackups';
      input: { appId: string; scope: Scope };
    }
  | {
      method: 'removeDeployment';
      input: { appId: string; scope: Scope; purgeData?: boolean };
    }
  /** Creates the App's volume for a new copy, refusing a volume someone else left; the claim proves it later. */
  | {
      method: 'claimVolume';
      input: { appId: string; scope: Scope; claim: string };
    }
  /** Removes the App, and its volume only when the claim created it; answers `{ purged }`. */
  | {
      method: 'releaseVolume';
      input: { appId: string; scope: Scope; claim: string };
    }
  | {
      method: 'cancelDeployment';
      input: {
        operationId: string;
        appId: string;
        scope: Scope;
        queuedOnly?: boolean;
      };
    }
  | {
      method: 'publishAppConfig';
      input: {
        appId: string;
        scope: Scope;
        content: string;
        revision: string;
        mode: 'live-only' | 'any';
      };
    };

export type Query =
  | {
      method: 'checkDatabase';
      input: { host: string; port: number; allowLoopback: boolean };
    }
  | { method: 'getRecycleState' }
  | { method: 'describeHost' }
  | { method: 'checkScope'; input: Scope }
  | { method: 'getStatus'; input: { scope: string; appIds?: string[] } }
  | { method: 'getOperation'; input: { operationId: string; scope: Scope } }
  | {
      method: 'deploymentProgress';
      input: { operationId: string; appId: string; scope: Scope };
    }
  | {
      method: 'readAppLogs';
      input: { appId: string; scope: Scope; query: LogQuery };
    }
  | { method: 'getAppConfigStatus'; input: { appId: string; scope: Scope } };

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type Outcome =
  { ok: true; value: JsonValue } | { ok: false; code: string };
export interface Result {
  type: 'result';
  operationId: string;
  outcome: Outcome;
}
export type MainMessage =
  | {
      type: 'welcome';
      protocolVersion: number;
      nodeId: string;
      resourceReports?: true;
      updateReports?: true;
      storageReports?: true;
    }
  | { type: 'command'; requestId: string; command: Command }
  | { type: 'query'; requestId: string; query: Query }
  | { type: 'ack'; operationId: string };

export interface DaemonHello {
  type: 'hello';
  protocolVersion: number;
  serverId: string;
}
export const daemonHelloSchema: z.ZodType<DaemonHello> = helloShape;

export type DaemonMessage =
  | ({ type: 'update' } & DaemonUpdate)
  | DaemonHello
  | {
      type: 'report';
      revision: number;
      hostReady: boolean;
      hostErrorCode?: HostStartupErrorCode;
      config: NodeReport;
    }
  | {
      type: 'heartbeat';
      hostReady: boolean;
      hostErrorCode?: HostStartupErrorCode;
    }
  | { type: 'resources'; reading: NodeResourceReading }
  | { type: 'storage'; reading: InstanceStorageReport }
  | Result
  | { type: 'response'; requestId: string; outcome: Outcome }
  | { type: 'progress'; requestId: string; entry: Record<string, JsonValue> };

export const nodeReportSchema: z.ZodType<NodeReport> = nodeReportShape;
export const artifactTransferSchema: z.ZodType<ArtifactTransfer> =
  artifactTransferShape;
export const commandSchema: z.ZodType<Command> = commandShape;
export const querySchema: z.ZodType<Query> = queryShape;
export const resultSchema: z.ZodType<Result> = resultShape;
export const mainMessageSchema: z.ZodType<MainMessage> = mainMessageShape;
export const daemonMessageSchema: z.ZodType<DaemonMessage> = daemonMessageShape;
