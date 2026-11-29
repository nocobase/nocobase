/**
 * The runner collections: `agRunners`, their keys (`agRunnerCredentials`) and the one-time registration tokens
 * (`agRegistrationTokens`). Only this file reads or writes them.
 */
import {
  AGENT_TOOLS,
  NATIVE_AGENT_TOOLS,
  WorkspaceDecisionSchema,
  WorkspaceCleanupResultSchema,
  RunnerPolicySchema,
  RunnerVariableNamesSchema,
  ToolLoadSchema,
  ReportedToolInfoSchema,
  ToolSlotsSchema,
  type AgentTool,
  type RunnerFeature,
  type RunnerPolicy,
  type ToolInfo,
  type ToolLoad,
  type ToolSlots,
} from '@nocobase/agent-protocol';
import type { DatabaseConnection, Repository } from '@nocobase/db';

import type {
  Runner,
  RunnerStatus,
  RunnerTrust,
  RunnerWorkspace,
  RunnerWorkspaceDisk,
  RunnerWorkspaceUsage,
  UnavailableModel,
} from '../../shared/runners.js';
import { jsonObject, stringArray } from '../kernel/values.js';

export interface RunnerRecord {
  readonly id: string;
  readonly name: string;
  readonly hostname: string;
  readonly os: string;
  readonly arch: string;
  readonly version: string;
  readonly product: string | null;
  readonly protocolVersion: number;
  readonly features: readonly unknown[];
  readonly tools: readonly unknown[];
  readonly enabledTools: readonly unknown[] | null;
  readonly trust: RunnerTrust;
  readonly ownerUserId: string | null;
  readonly status: RunnerStatus;
  readonly slots: number;
  readonly toolSlots: unknown;
  readonly load: unknown;
  readonly acceptJobs: boolean;
  readonly policy: unknown;
  readonly variables?: unknown;
  readonly workspaceUsage?: unknown;
  readonly unavailableModels?: unknown;
  readonly quotaUsage?: unknown;
  readonly quotaLimits?: unknown;
  readonly quotaRevision?: number;
  /** Absent before the migration that added it ran (tests that build rows by hand). */
  readonly paused?: boolean | number | null;
  readonly installedTools?: unknown;
  readonly lastSeenAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CredentialRecord {
  readonly id: string;
  readonly runnerId: string;
  readonly keyHash: string;
  readonly keyPrefix: string;
  readonly revokedAt: string | null;
  readonly lastUsedAt: string | null;
  readonly createdAt: string;
}

export interface RegistrationTokenRecord {
  readonly id: string;
  readonly tokenHash: string;
  readonly createdById: string | null;
  readonly trust: RunnerTrust;
  readonly enabledTools: readonly unknown[] | null;
  readonly slots: number | null;
  readonly toolSlots: unknown;
  readonly expiresAt: string;
  readonly usedAt: string | null;
  readonly runnerId: string | null;
  readonly createdAt: string;
}

export function runnersRepo(
  conn: DatabaseConnection,
): Repository<RunnerRecord> {
  return conn.repository<RunnerRecord>('agRunners');
}

export function credentialsRepo(
  conn: DatabaseConnection,
): Repository<CredentialRecord> {
  return conn.repository<CredentialRecord>('agRunnerCredentials');
}

export function registrationTokensRepo(
  conn: DatabaseConnection,
): Repository<RegistrationTokenRecord> {
  return conn.repository<RegistrationTokenRecord>('agRegistrationTokens');
}

function toolList(value: unknown): ToolInfo[] {
  const list = Array.isArray(value) ? (value as unknown[]) : [];
  return list.flatMap((item) => {
    const parsed = ReportedToolInfoSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** A stored tool choice: null (every tool) stays null; otherwise the known tools in their canonical order. */
export function enabledToolList(value: unknown): AgentTool[] | null {
  if (value === null || value === undefined) return [...NATIVE_AGENT_TOOLS];
  const list = Array.isArray(value) ? (value as unknown[]) : [];
  return AGENT_TOOLS.filter((tool) => list.includes(tool));
}

/**
 * The coding tools a runner found installed, as stored: the tools this application knows, in the protocol's order;
 * null when it reported none (a runner from before the report).
 */
export function storedInstalledTools(value: unknown): AgentTool[] | null {
  if (!Array.isArray(value)) return null;
  const list = value as unknown[];
  return AGENT_TOOLS.filter((tool) => list.includes(tool));
}

/** A tool choice is always explicit; selecting all tools never opts in to later catalog additions. */
export function storedToolChoice(value: unknown): AgentTool[] | null {
  const list = enabledToolList(value);
  return list;
}

/**
 * Limits per coding tool as stored: the known tools in the protocol's order, each a whole number from 1 to 64; null
 * when none is left, so "no limits per tool" has one form.
 */
export function storedToolSlots(value: unknown): ToolSlots | null {
  if (value === null || value === undefined) return null;
  const object = jsonObject(value);
  const slots: Partial<Record<AgentTool, number>> = {};
  for (const tool of AGENT_TOOLS) {
    const parsed = ToolSlotsSchema.safeParse({ [tool]: object[tool] });
    if (parsed.success && parsed.data[tool] !== undefined)
      slots[tool] = parsed.data[tool];
  }
  return Object.keys(slots).length > 0 ? slots : null;
}

/** A runner's reported load per coding tool as stored: the known tools only; null for none. */
export function storedToolLoad(
  value: unknown,
): Partial<Record<AgentTool, ToolLoad>> | null {
  if (value === null || value === undefined) return null;
  const object = jsonObject(value);
  const load: Partial<Record<AgentTool, ToolLoad>> = {};
  for (const tool of AGENT_TOOLS) {
    const parsed = ToolLoadSchema.safeParse(object[tool]);
    if (parsed.success) load[tool] = parsed.data;
  }
  return Object.keys(load).length > 0 ? load : null;
}

/** A reported policy as stored: null for none (the runner takes anything its owner registered it for). */
export function storedPolicy(value: unknown): RunnerPolicy | null {
  if (value === null || value === undefined) return null;
  const parsed = RunnerPolicySchema.safeParse(jsonObject(value));
  if (!parsed.success) return null;
  const policy = parsed.data;
  return policy.agents === undefined &&
    policy.subjects === undefined &&
    policy.repos === undefined
    ? null
    : policy;
}

/** Reported variable names as stored: valid names, each once, sorted; null when it reported none. */
export function storedVariableNames(value: unknown): string[] | null {
  if (value === null || value === undefined) return null;
  const parsed = RunnerVariableNamesSchema.safeParse(
    typeof value === 'string' ? safeJson(value) : value,
  );
  return parsed.success ? [...new Set(parsed.data)].sort() : null;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function storedWorkspace(value: unknown): RunnerWorkspace | null {
  const item = jsonObject(value);
  if (
    (item.runId !== undefined && typeof item.runId !== 'string') ||
    typeof item.workDir !== 'string'
  )
    return null;
  const text = (field: unknown): string | null =>
    typeof field === 'string' ? field : null;
  return {
    ...(typeof item.runId === 'string' ? { runId: item.runId } : {}),
    ...(WorkspaceDecisionSchema.safeParse(item.decision).success
      ? { decision: WorkspaceDecisionSchema.parse(item.decision) }
      : {}),
    ...(WorkspaceCleanupResultSchema.safeParse(item.cleanup).success
      ? { cleanup: WorkspaceCleanupResultSchema.parse(item.cleanup) }
      : {}),
    workDir: item.workDir,
    ...(typeof item.subjectKey === 'string'
      ? { subjectKey: item.subjectKey }
      : {}),
    ...(isFiniteNumber(item.sizeBytes) ? { sizeBytes: item.sizeBytes } : {}),
    unpushed: item.unpushed === true,
    lastUsedAt: text(item.lastUsedAt) ?? '',
    subjectKind: text(item.subjectKind),
    subjectId: text(item.subjectId),
    settled: typeof item.settled === 'boolean' ? item.settled : null,
  };
}

function storedDisk(value: unknown): RunnerWorkspaceDisk | null {
  if (value === null || value === undefined) return null;
  const disk = jsonObject(value);
  if (!isFiniteNumber(disk.freeBytes) || !isFiniteNumber(disk.totalBytes))
    return null;
  return {
    freeBytes: disk.freeBytes,
    totalBytes: disk.totalBytes,
    minFreeBytes: isFiniteNumber(disk.minFreeBytes) ? disk.minFreeBytes : null,
  };
}

/** The tools and models marked unavailable on a runner, as stored; empty when there are none. */
export function storedUnavailableModels(value: unknown): UnavailableModel[] {
  const parsed = typeof value === 'string' ? safeJson(value) : value;
  if (!Array.isArray(parsed)) return [];
  return (parsed as unknown[]).flatMap((value): UnavailableModel[] => {
    const item = jsonObject(value);
    if (
      typeof item.tool !== 'string' ||
      !AGENT_TOOLS.includes(item.tool as AgentTool) ||
      typeof item.model !== 'string' ||
      typeof item.at !== 'string'
    )
      return [];
    return [
      {
        tool: item.tool as AgentTool,
        model: item.model,
        at: item.at,
        reported: stringArray(item.reported),
        ...(item.reason === 'toolQuota'
          ? {
              reason: 'toolQuota' as const,
              scope:
                item.scope === 'provider'
                  ? ('provider' as const)
                  : item.scope === 'model'
                    ? ('model' as const)
                    : ('tool' as const),
              window: typeof item.window === 'string' ? item.window : 'account',
              resetsAt:
                typeof item.resetsAt === 'string' ? item.resetsAt : null,
            }
          : {}),
      },
    ];
  });
}

/** A runner's last workspace report as stored: null when it never reported one. */
export function storedWorkspaceUsage(
  value: unknown,
  details = true,
): RunnerWorkspaceUsage | null {
  if (value === null || value === undefined) return null;
  const usage = jsonObject(value);
  if (typeof usage.measuredAt !== 'string' && usage.measuredAt !== null)
    return null;
  const needsDirectories =
    details ||
    !isFiniteNumber(usage.count) ||
    !isFiniteNumber(usage.unpushedCount);
  const workspaces = (
    needsDirectories && Array.isArray(usage.workspaces) ? usage.workspaces : []
  )
    .map(storedWorkspace)
    .filter((item): item is RunnerWorkspace => item !== null);
  const count = (field: unknown, fallback: number): number =>
    isFiniteNumber(field) ? field : fallback;
  return {
    disk: storedDisk(usage.disk),
    ...(typeof usage.diskMeasuredAt === 'string'
      ? { diskMeasuredAt: usage.diskMeasuredAt }
      : {}),
    count: count(usage.count, workspaces.length),
    unpushedCount: count(
      usage.unpushedCount,
      workspaces.filter((item) => item.unpushed).length,
    ),
    measuredAt: usage.measuredAt,
    ...(isFiniteNumber(usage.intervalMs)
      ? { intervalMs: usage.intervalMs }
      : {}),
    workspaces: details ? workspaces : [],
  };
}

export function toRunner(
  record: RunnerRecord,
  ownerName: string | null = null,
  workspaceDetails = true,
): Runner {
  return {
    id: record.id,
    name: record.name,
    hostname: record.hostname,
    os: record.os,
    arch: record.arch,
    version: record.version,
    product: record.product ?? null,
    protocolVersion: Number(record.protocolVersion),
    features: stringArray(record.features) as RunnerFeature[],
    tools: toolList(record.tools),
    enabledTools: enabledToolList(record.enabledTools),
    trust: record.trust,
    ownerUserId: record.ownerUserId,
    ownerName,
    status: record.status,
    slots: Number(record.slots),
    toolSlots: storedToolSlots(record.toolSlots),
    toolLoad: storedToolLoad(record.load),
    capacityReportedAt:
      typeof jsonObject(record.load).reportedAt === 'string'
        ? String(jsonObject(record.load).reportedAt)
        : undefined,
    reportedSlots:
      typeof jsonObject(record.load).slots === 'number'
        ? Number(jsonObject(record.load).slots)
        : undefined,
    capacitySource:
      jsonObject(record.load).capacitySource === 'online'
        ? 'online'
        : jsonObject(record.load).capacitySource === 'legacyLocal'
          ? 'legacyLocal'
          : undefined,
    globalFree:
      typeof jsonObject(record.load).free === 'number'
        ? Number(jsonObject(record.load).free)
        : undefined,
    draining:
      jsonObject(record.load).draining === 'updatePending'
        ? 'updatePending'
        : jsonObject(record.load).draining === 'pruning'
          ? 'pruning'
          : jsonObject(record.load).draining === 'diskLow'
            ? 'diskLow'
            : undefined,
    acceptJobs: Boolean(record.acceptJobs),
    paused: Boolean(record.paused),
    installedTools: storedInstalledTools(record.installedTools),
    policy: storedPolicy(record.policy),
    variables: storedVariableNames(record.variables),
    workspaceUsage: storedWorkspaceUsage(
      record.workspaceUsage,
      workspaceDetails,
    ),
    unavailableModels: storedUnavailableModels(record.unavailableModels),
    quotaLimits: record.quotaLimits ?? null,
    quotaRevision: Number(record.quotaRevision ?? 0),
    quotaUsage: (Array.isArray(record.quotaUsage)
      ? record.quotaUsage
      : []) as Runner['quotaUsage'],
    lastSeenAt: record.lastSeenAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function findRunner(
  conn: DatabaseConnection,
  id: string,
): Promise<Runner | null> {
  const record = await runnersRepo(conn).findOne({ filter: { id } });
  return record ? toRunner(record) : null;
}

/** Of `ids`, the runners that are not online (offline, revoked, or gone). */
export async function absentRunners(
  conn: DatabaseConnection,
  ids: readonly string[],
): Promise<string[]> {
  if (ids.length === 0) return [];
  const online = await runnersRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.or(ids.map((id) => f.string('id').eq(id))),
        f.string('status').eq('online'),
      ]),
  });
  const present = new Set(online.map((runner) => runner.id));
  return ids.filter((id) => !present.has(id));
}
