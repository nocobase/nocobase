/**
 * The agent collection, `agAgents`. Only this file reads or writes it. A removed manually kept agent retains its row with
 * `deletedAt`, so the runs, comments and conversations that name it still show its name; lists leave it out.
 */
import type { DatabaseConnection, Repository } from '@nocobase/db';

import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';

import {
  AGENT_STATUSES,
  effortsFor,
  normalizeChatRoles,
  type Agent,
  type AgentName,
  type AgentSource,
  type AgentStatus,
  type RunnerModelEntry,
} from '../../../shared/agents.js';
import type { I18nText } from '../../../shared/i18n.js';
import { isReasoningLevel } from '../../../shared/models.js';
import {
  BUILTIN_ONLINE_AGENT_SETTINGS,
  MAX_ONLINE_OPENERS,
  ONLINE_APP_DATA_MODES,
  type OnlineAgentSettings,
  type OnlineAppDataMode,
} from '../../../shared/online-agents.js';
import { jsonObject, stringArray } from '../../kernel/values.js';

const AGENTS = 'agAgents';

export interface AgentRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly nameText: Readonly<Record<string, unknown>> | null;
  readonly descriptionText: Readonly<Record<string, unknown>> | null;
  readonly avatar: string | null;
  readonly type: string;
  readonly source: string | null;
  readonly status: string;
  readonly tool: string | null;
  readonly model: string | null;
  readonly modelEntries: readonly unknown[];
  readonly instructions: string | null;
  readonly runnerIds: readonly unknown[];
  readonly actions: readonly unknown[];
  readonly access: string;
  readonly ownerUserId: string;
  readonly maxConcurrentRuns: number;
  readonly maxAttempts: number;
  readonly toolPolicy: Readonly<Record<string, unknown>> | null;
  readonly chatRoles: unknown;
  /** An online agent's settings (`OnlineAgentSettings`); null for every other agent. */
  readonly onlineSettings?: Readonly<Record<string, unknown>> | null;
  readonly lastClaimAt: string | null;
  readonly lastReportedAt: string | null;
  readonly archivedAt: string | null;
  readonly deletedAt: string | null;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export function agentsRepo(conn: DatabaseConnection): Repository<AgentRecord> {
  return conn.repository<AgentRecord>(AGENTS);
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null;

const isTool = (value: unknown): value is AgentTool =>
  typeof value === 'string' && AGENT_TOOLS.includes(value as AgentTool);

/** The stored entries, dropping any that names no coding tool (an online agent's, kept by earlier versions). */
export function entriesOf(value: unknown): RunnerModelEntry[] {
  let list: unknown = value;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list) as unknown;
    } catch {
      list = [];
    }
  }
  const entries: RunnerModelEntry[] = [];
  for (const item of Array.isArray(list) ? (list as unknown[]) : []) {
    if (item === null || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    if (isTool(raw.tool))
      entries.push({
        tool: raw.tool,
        model: text(raw.model),
        effort: text(raw.effort),
      });
  }
  return entries;
}

/** A runner agent is one tool and model; a stored entry may supply its existing reasoning effort. */
export function runnerModelEntries(
  record: Pick<AgentRecord, 'source' | 'tool' | 'model' | 'modelEntries'>,
): RunnerModelEntry[] {
  if (record.source !== 'runner' || !isTool(record.tool))
    return entriesOf(record.modelEntries);
  const model = text(record.model);
  const existing = entriesOf(record.modelEntries).find(
    (entry) => entry.tool === record.tool && entry.model === model,
  );
  return [
    {
      tool: record.tool,
      model,
      effort: existing
        ? existing.effort
        : effortsFor({ tool: record.tool }).includes('medium')
          ? 'medium'
          : null,
    },
  ];
}

/** A stored `{ key, ns }` i18n reference, or null. */
function i18nTextOf(value: unknown): I18nText | null {
  const object = jsonObject(value);
  return typeof object.key === 'string' && typeof object.ns === 'string'
    ? { key: object.key, ns: object.ns }
    : null;
}

/** The stored roles who may chat, or null for everyone (a missing column reads as everyone too). */
function chatRolesOf(value: unknown): readonly string[] | null {
  let list: unknown = value;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list) as unknown;
    } catch {
      return null;
    }
  }
  return normalizeChatRoles(
    Array.isArray(list)
      ? list.filter((item): item is string => typeof item === 'string')
      : null,
  );
}

/** An online agent's stored settings, each missing or unreadable one read as the built-in assistant's. */
export function onlineSettingsOf(value: unknown): OnlineAgentSettings {
  let raw: unknown = value;
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw) as unknown;
    } catch {
      raw = null;
    }
  }
  const object = jsonObject(raw);
  const base = BUILTIN_ONLINE_AGENT_SETTINGS;
  const flag = (key: string, fallback: boolean): boolean =>
    typeof object[key] === 'boolean' ? object[key] : fallback;
  const modelService = text(object.modelService);
  const model = text(object.model);
  return {
    builtin: flag('builtin', false),
    modelService: modelService && model ? modelService : null,
    model: modelService && model ? model : null,
    allowModelSwitch: flag('allowModelSwitch', base.allowModelSwitch),
    thinking: isReasoningLevel(object.thinking) ? object.thinking : null,
    webSearch: flag('webSearch', base.webSearch),
    attachments: flag('attachments', base.attachments),
    appData: (ONLINE_APP_DATA_MODES as readonly unknown[]).includes(
      object.appData,
    )
      ? (object.appData as OnlineAppDataMode)
      : base.appData,
    skills: [...new Set(stringArray(object.skills))],
    openers: stringArray(object.openers)
      .filter((opener) => opener.trim() !== '')
      .slice(0, MAX_ONLINE_OPENERS),
  };
}

function sourceOf(value: string | null): AgentSource {
  return value === 'system' || value === 'online' ? value : 'runner';
}

export function toAgent(record: AgentRecord): Agent {
  const toolPolicy =
    record.toolPolicy === null ? null : jsonObject(record.toolPolicy);
  const source = sourceOf(record.source);
  const isRunner = record.source === 'runner';
  const status: AgentStatus =
    !isRunner && (record.deletedAt || record.archivedAt)
      ? 'disabled'
      : (AGENT_STATUSES as readonly string[]).includes(record.status)
        ? (record.status as AgentStatus)
        : 'disabled';
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    nameText: i18nTextOf(record.nameText),
    descriptionText: i18nTextOf(record.descriptionText),
    avatar: record.avatar,
    source,
    status,
    tool: isTool(record.tool) ? record.tool : null,
    model: record.model,
    modelEntries: runnerModelEntries(record),
    instructions: record.instructions,
    actions: stringArray(record.actions),
    maxConcurrentRuns: Number(record.maxConcurrentRuns),
    maxAttempts: Number(record.maxAttempts),
    toolPolicy,
    chatRoles: chatRolesOf(record.chatRoles),
    ...(source === 'online'
      ? { online: onlineSettingsOf(record.onlineSettings) }
      : {}),
    lastReportedAt: record.lastReportedAt,
    revision: Number(record.revision),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/** Any agent by id, a removed one included: runs and comments name it. */
export async function findAgent(
  conn: DatabaseConnection,
  id: string,
): Promise<Agent | null> {
  const record = await agentsRepo(conn).findOne({ filter: { id } });
  if (!record) return null;
  return toAgent(record);
}

/** Load candidate agents in one query; skills belong to run scopes. */
export async function findAgents(
  conn: DatabaseConnection,
  ids: readonly string[],
): Promise<Map<string, Agent>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const records = await agentsRepo(conn).findMany({
    filter: (f) => f.or(unique.map((id) => f.string('id').eq(id))),
  });
  return new Map(records.map((record) => [record.id, toAgent(record)]));
}

/** Whether the agent is gone, or a manually kept agent was removed by an earlier version. */
export async function isRemoved(
  conn: DatabaseConnection,
  id: string,
): Promise<boolean> {
  const record = await agentsRepo(conn).findOne({ filter: { id } });
  return !record || (record.source !== 'runner' && record.deletedAt !== null);
}

/** The names of agents by id, removed ones included: runs name them. */
export async function agentNamesOf(
  conn: DatabaseConnection,
  ids: readonly string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const records = await agentsRepo(conn).findMany({
    filter: (f) => f.or(unique.map((id) => f.string('id').eq(id))),
  });
  return new Map(records.map((record) => [record.id, record.name]));
}

/** Every runner and application agent's name (or, with `ids`, those agents'), removed ones included, by name. */
export async function agentDirectory(
  conn: DatabaseConnection,
  ids?: readonly string[],
): Promise<AgentName[]> {
  const unique = ids ? [...new Set(ids)] : undefined;
  if (unique?.length === 0) return [];
  const records = await agentsRepo(conn).findMany({
    // Without ids, the agents runs name: online agents run none.
    filter: unique
      ? (f) => f.or(unique.map((id) => f.string('id').eq(id)))
      : (f) => f.string('source').ne('online'),
    sort: (sort) => [sort.field('name').asc(), sort.field('id').asc()],
  });
  return records.map((record) => ({
    id: record.id,
    name: record.name,
    nameText: i18nTextOf(record.nameText),
  }));
}

/** The agents, removed runner agents included; online agents only when asked for, the work of runners never naming them. */
export async function listAgents(
  conn: DatabaseConnection,
  options: { readonly includeOnline?: boolean } = {},
): Promise<Agent[]> {
  const records = await agentsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.or([f.date('deletedAt').empty(), f.string('source').eq('runner')]),
        ...(options.includeOnline ? [] : [f.string('source').ne('online')]),
      ]),
    sort: (sort) => [sort.field('name').asc(), sort.field('id').asc()],
  });
  return records.map(toAgent);
}

export async function insertAgent(
  conn: DatabaseConnection,
  values: Omit<
    AgentRecord,
    | 'lastClaimAt'
    | 'archivedAt'
    | 'deletedAt'
    | 'revision'
    | 'chatRoles'
    | 'onlineSettings'
  > & {
    readonly chatRoles?: readonly string[] | null;
    readonly onlineSettings?: Readonly<Record<string, unknown>> | null;
  },
): Promise<void> {
  await agentsRepo(conn).createOne({
    values: {
      ...values,
      lastClaimAt: null,
      archivedAt: null,
      deletedAt: null,
      revision: 1,
    },
  });
}

export async function updateAgent(
  conn: DatabaseConnection,
  id: string,
  values: Partial<Omit<AgentRecord, 'id' | 'createdAt'>>,
): Promise<void> {
  await agentsRepo(conn).updateMany({ filter: { id }, values });
}

/**
 * Writes a change made against `revision`, raising it by one. False, writing nothing, when the agent is no longer at
 * that revision.
 */
export async function reviseAgent(
  conn: DatabaseConnection,
  id: string,
  revision: number,
  values: Partial<Omit<AgentRecord, 'id' | 'createdAt' | 'revision'>>,
): Promise<boolean> {
  const { updatedCount } = await agentsRepo(conn).updateMany({
    filter: { id, revision },
    values: { ...values, revision: revision + 1 },
  });
  return updatedCount > 0;
}

/**
 * Locks the agent's row until the transaction ends, changing nothing: an update of its id to itself, which every
 * dialect turns into a row lock (SQLite, the whole database). Changing who may chat with an agent and making it the
 * team's default both take it before they read the other's state, so the two never pass each other's check.
 */
export async function lockAgentRow(
  conn: DatabaseConnection,
  id: string,
): Promise<void> {
  await conn.query
    .updateTable(AGENTS)
    .set({ id })
    .where('id', '=', id)
    .execute();
}

/**
 * Takes the agent's claim lock: an update of its row, which on databases with row locks makes concurrent claims for
 * the same agent wait for each other until the claiming transaction ends.
 */
export async function lockAgentForClaim(
  conn: DatabaseConnection,
  id: string,
  now: string,
): Promise<void> {
  await agentsRepo(conn).updateMany({
    filter: { id },
    values: { lastClaimAt: now },
  });
}
