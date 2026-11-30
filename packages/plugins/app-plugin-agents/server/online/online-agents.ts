/**
 * Agents that answer through a model service (`agOnlineAgents`): listing, adding, changing, restoring the built-in
 * one's defaults and deleting the others. Only this file reads or writes the collection; nothing here knows HTTP.
 */
import type { DatabaseConnection, Repository } from '@nocobase/db';
import { z } from 'zod';

import { normalizeChatRoles } from '../../shared/agents.js';
import {
  DEFAULT_ONLINE_AGENT_CAPABILITIES,
  ONLINE_AGENT_DEFAULT_NAME,
  ONLINE_AGENT_ID,
  type OnlineAgent,
  type OnlineAgentCapabilities,
  type OnlineAgentInput,
} from '../../shared/online-agents.js';
import type {
  AgentChange,
  AgentChangeAction,
  AgentFieldChange,
} from '../../shared/agents.js';
import type { Clock } from '../kernel/clock.js';
import { conflict, invalid, notFound } from '../kernel/errors.js';
import type { IdSource } from '../kernel/ids.js';
import type { People } from '../kernel/people.js';
import type { TxRunner } from '../kernel/tx.js';
import { asJson, jsonObject, stringArray } from '../kernel/values.js';

const ONLINE_AGENTS = 'agOnlineAgents';
const CHANGES = 'agOnlineAgentChanges';

interface ChangeRecord {
  readonly id: string;
  readonly agentId: string;
  readonly revision: number;
  readonly action: string;
  readonly actorUserId: string | null;
  readonly changes: unknown;
  readonly createdAt: string | Date;
}

/** The fields an agent's history records, in the order it shows them; the model service and model read as one. */
const HISTORY_FIELDS = [
  'name',
  'description',
  'model',
  'instructions',
  'capabilities',
  'skillIds',
  'chatRoles',
  'enabled',
] as const;

const CHANGE_ACTIONS: readonly AgentChangeAction[] = [
  'created',
  'updated',
  'enabled',
  'disabled',
  'restored',
];

function historyValue(
  agent: OnlineAgent,
  field: (typeof HISTORY_FIELDS)[number],
): unknown {
  if (field === 'model')
    return agent.modelService && agent.model
      ? `${agent.modelService} / ${agent.model}`
      : null;
  if (field === 'skillIds') return [...agent.skillIds].sort();
  if (field === 'chatRoles')
    return agent.chatRoles ? [...agent.chatRoles].sort() : null;
  return agent[field] ?? null;
}

/** The fields that differ between two states of an agent answering through a model service. */
export function diffOnlineAgents(
  before: OnlineAgent,
  after: OnlineAgent,
): AgentFieldChange[] {
  const changes: AgentFieldChange[] = [];
  for (const field of HISTORY_FIELDS) {
    const from = historyValue(before, field);
    const to = historyValue(after, field);
    if (JSON.stringify(from) !== JSON.stringify(to))
      changes.push({ field, before: from, after: to });
  }
  return changes;
}

interface OnlineAgentRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly instructions: string | null;
  readonly modelService: string | null;
  readonly model: string | null;
  readonly capabilities: unknown;
  readonly skillIds: unknown;
  readonly chatRoles: unknown;
  readonly builtIn: boolean | number;
  readonly enabled: boolean | number;
  readonly revision: number;
  readonly createdById: string | null;
  readonly createdAt: string | Date;
  readonly updatedAt: string | Date;
}

function repo(conn: DatabaseConnection): Repository<OnlineAgentRecord> {
  return conn.repository<OnlineAgentRecord>(ONLINE_AGENTS);
}

const iso = (value: string | Date): string => new Date(value).toISOString();

function capabilitiesOf(value: unknown): OnlineAgentCapabilities {
  const object = jsonObject(value);
  const flag = (key: keyof OnlineAgentCapabilities) =>
    typeof object[key] === 'boolean'
      ? object[key]
      : DEFAULT_ONLINE_AGENT_CAPABILITIES[key];
  return {
    webSearch: flag('webSearch'),
    attachments: flag('attachments'),
    appData: flag('appData'),
  };
}

function toOnlineAgent(record: OnlineAgentRecord): OnlineAgent {
  const roles = Array.isArray(record.chatRoles)
    ? stringArray(record.chatRoles)
    : null;
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    instructions: record.instructions,
    modelService: record.modelService,
    model: record.model,
    capabilities: capabilitiesOf(record.capabilities),
    skillIds: Array.isArray(record.skillIds)
      ? stringArray(record.skillIds)
      : [],
    chatRoles: roles && roles.length > 0 ? roles : null,
    builtIn: Boolean(record.builtIn),
    enabled: Boolean(record.enabled),
    revision: Number(record.revision),
    createdAt: iso(record.createdAt),
    updatedAt: iso(record.updatedAt),
  };
}

const text = (max: number) => z.string().trim().max(max).nullable().optional();

const CapabilitiesInput = z
  .strictObject({
    webSearch: z.boolean().optional(),
    attachments: z.boolean().optional(),
    appData: z.boolean().optional(),
  })
  .meta({
    description:
      'What it may do: search the web (`webSearch`), read attached files (`attachments`), read and change application data through its tools (`appData`).',
  });

/** The body of `POST /api/agents`. */
export const OnlineAgentInputSchema: z.ZodType<OnlineAgentInput> =
  z.strictObject({
    name: z.string().trim().min(1).max(200).describe('Its name.'),
    description: text(10_000).describe('What it is for.'),
    instructions: text(20_000).describe(
      'What it is told before every conversation.',
    ),
    modelService: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .nullable()
      .optional()
      .describe(
        'The model service it calls; null, with `model`, for the default chat model.',
      ),
    model: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .nullable()
      .optional()
      .describe('The chat model of `modelService`.'),
    capabilities: CapabilitiesInput.optional(),
    skillIds: z
      .array(z.string().min(1).max(64))
      .max(100)
      .optional()
      .describe('The skills it reads, by id.'),
    chatRoles: z
      .array(z.string().trim().min(1).max(255))
      .max(100)
      .nullable()
      .optional()
      .describe(
        'Who may chat with it: null or an empty list for every signed-in person, else permission set keys.',
      ),
    enabled: z.boolean().optional().describe('Offer it for chatting.'),
  });

/** What changing one takes: the same fields, each optional, against the revision it was read at. */
export interface OnlineAgentPatch extends Partial<OnlineAgentInput> {
  readonly expectedRevision: number;
  /** The built-in agent only: back to its default name, model, instructions and capabilities. */
  readonly restoreDefaults?: boolean;
  /** Who changes it, for its history. */
  readonly actorUserId?: string | null;
}

/** The names of agents answering through a model service, by id, in one query; unknown ids are left out. */
export async function onlineAgentNames(
  conn: DatabaseConnection,
  ids: readonly string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const records = await repo(conn).findMany({
    filter: (f) => f.or(unique.map((id) => f.string('id').eq(id))),
    select: (s) => s.fields('id', 'name'),
  });
  return new Map(records.map((record) => [record.id, record.name]));
}

/** One agent answering through a model service, read on `conn` (inside a transaction when it is one); null when unknown. */
export async function findOnlineAgent(
  conn: DatabaseConnection,
  id: string,
): Promise<OnlineAgent | null> {
  const record = await repo(conn).findOne({ filter: { id } });
  return record ? toOnlineAgent(record) : null;
}

export interface OnlineAgentService {
  list(): Promise<OnlineAgent[]>;
  get(id: string): Promise<OnlineAgent | null>;
  /** The agents by id, in one query; unknown ids are left out. */
  some(ids: readonly string[]): Promise<Map<string, OnlineAgent>>;
  create(userId: string, input: OnlineAgentInput): Promise<OnlineAgent>;
  update(id: string, patch: OnlineAgentPatch): Promise<OnlineAgent>;
  /** Deletes one that is not built in (400 `AGENT_BUILT_IN` for the built-in one). */
  remove(id: string): Promise<void>;
  /** Its history, newest first, a page at a time (`cursor`: the last change of the previous page). */
  history(
    id: string,
    options?: {
      readonly afterRevision?: number;
      readonly limit?: number;
      readonly cursor?: {
        readonly createdAt: string;
        readonly revision: number;
        readonly id: string;
      };
    },
  ): Promise<AgentChange[]>;
}

export function createOnlineAgents(deps: {
  readonly tx: TxRunner;
  readonly clock: Clock;
  readonly ids: IdSource;
  readonly people?: People;
}): OnlineAgentService {
  const { tx, clock, ids } = deps;

  async function recordChange(
    conn: DatabaseConnection,
    entry: Omit<ChangeRecord, 'id' | 'createdAt'> & {
      readonly changes: readonly AgentFieldChange[];
    },
  ): Promise<void> {
    await conn.repository<ChangeRecord>(CHANGES).createOne({
      values: {
        ...entry,
        id: ids.next(),
        changes: asJson(entry.changes),
        createdAt: clock.now().toISOString(),
      },
    });
  }

  async function required(
    conn: DatabaseConnection,
    id: string,
  ): Promise<OnlineAgentRecord> {
    const record = await repo(conn).findOne({ filter: { id } });
    if (!record) throw notFound('Agent');
    return record;
  }

  function checkModel(
    modelService: string | null | undefined,
    model: string | null | undefined,
  ): void {
    if (((modelService ?? null) === null) !== ((model ?? null) === null))
      throw invalid('Name a model service and its model together.', {
        field: modelService ? 'model' : 'modelService',
      });
  }

  return {
    async list() {
      const records = await repo(tx.read()).findMany({
        sort: (sort) => [
          sort.field('builtIn').desc(),
          sort.field('name').asc(),
          sort.field('id').asc(),
        ],
      });
      return records.map(toOnlineAgent);
    },

    async get(id) {
      const record = await repo(tx.read()).findOne({ filter: { id } });
      return record ? toOnlineAgent(record) : null;
    },

    async some(list) {
      const unique = [...new Set(list)];
      if (unique.length === 0) return new Map();
      const records = await repo(tx.read()).findMany({
        filter: (f) => f.or(unique.map((id) => f.string('id').eq(id))),
      });
      return new Map(
        records.map((record) => [record.id, toOnlineAgent(record)]),
      );
    },

    create(userId, input) {
      checkModel(input.modelService, input.model);
      return tx.run(async ({ conn }) => {
        const id = ids.next();
        const now = clock.now().toISOString();
        await repo(conn).createOne({
          values: {
            id,
            name: input.name.trim(),
            description: input.description ?? null,
            instructions: input.instructions ?? null,
            modelService: input.modelService ?? null,
            model: input.model ?? null,
            capabilities: asJson({
              ...DEFAULT_ONLINE_AGENT_CAPABILITIES,
              ...input.capabilities,
            }),
            skillIds: asJson([...new Set(input.skillIds ?? [])]),
            chatRoles: asJson(normalizeChatRoles(input.chatRoles ?? null)),
            builtIn: false,
            enabled: input.enabled ?? true,
            revision: 1,
            createdById: userId,
            createdAt: now,
            updatedAt: now,
          },
        });
        await recordChange(conn, {
          agentId: id,
          revision: 1,
          action: 'created',
          actorUserId: userId,
          changes: [],
        });
        return toOnlineAgent(await required(conn, id));
      });
    },

    update(id, patch) {
      return tx.run(async ({ conn }) => {
        const current = await required(conn, id);
        if (Number(current.revision) !== patch.expectedRevision)
          throw conflict('The agent changed since it was read.', {
            reason: 'REVISION_CONFLICT',
            revision: Number(current.revision),
          });
        if (patch.restoreDefaults && !current.builtIn)
          throw invalid('Only the built-in agent has defaults to restore.');
        const values: Record<string, unknown> = patch.restoreDefaults
          ? {
              name: ONLINE_AGENT_DEFAULT_NAME,
              description: null,
              instructions: null,
              modelService: null,
              model: null,
              capabilities: null,
              skillIds: null,
            }
          : {};
        if (patch.name !== undefined) values.name = patch.name.trim();
        if (patch.description !== undefined)
          values.description = patch.description;
        if (patch.instructions !== undefined)
          values.instructions = patch.instructions;
        if (patch.modelService !== undefined || patch.model !== undefined) {
          const modelService =
            patch.modelService === undefined
              ? current.modelService
              : patch.modelService;
          const model = patch.model === undefined ? current.model : patch.model;
          checkModel(modelService, model);
          values.modelService = modelService ?? null;
          values.model = model ?? null;
        }
        if (patch.capabilities !== undefined)
          values.capabilities = asJson({
            ...capabilitiesOf(current.capabilities),
            ...patch.capabilities,
          });
        if (patch.skillIds !== undefined)
          values.skillIds = asJson([...new Set(patch.skillIds)]);
        if (patch.chatRoles !== undefined)
          values.chatRoles = asJson(normalizeChatRoles(patch.chatRoles));
        if (patch.enabled !== undefined) {
          if (current.builtIn && !patch.enabled)
            throw invalid('The built-in agent cannot be disabled.', {
              reason: 'AGENT_BUILT_IN',
            });
          values.enabled = patch.enabled;
        }
        await repo(conn).updateMany({
          filter: { id, revision: Number(current.revision) },
          values: {
            ...values,
            revision: Number(current.revision) + 1,
            updatedAt: clock.now().toISOString(),
          },
        });
        const saved = toOnlineAgent(await required(conn, id));
        const changes = diffOnlineAgents(toOnlineAgent(current), saved);
        if (changes.length > 0 || patch.restoreDefaults)
          await recordChange(conn, {
            agentId: id,
            revision: saved.revision,
            action: patch.restoreDefaults
              ? 'restored'
              : changes.length === 1 && changes[0]?.field === 'enabled'
                ? saved.enabled
                  ? 'enabled'
                  : 'disabled'
                : 'updated',
            actorUserId: patch.actorUserId ?? null,
            changes,
          });
        return saved;
      });
    },

    remove(id) {
      return tx.run(async ({ conn }) => {
        const current = await required(conn, id);
        if (current.builtIn || id === ONLINE_AGENT_ID)
          throw invalid('The built-in agent cannot be deleted.', {
            reason: 'AGENT_BUILT_IN',
          });
        await conn
          .repository<ChangeRecord>(CHANGES)
          .deleteMany({ filter: { agentId: id } });
        await repo(conn).deleteMany({ filter: { id } });
      });
    },

    async history(id, options = {}) {
      const conn = tx.read();
      const { afterRevision } = options;
      const records = await conn.repository<ChangeRecord>(CHANGES).findMany({
        filter: (f) =>
          f.and([
            f.string('agentId').eq(id),
            ...(afterRevision === undefined
              ? []
              : [f.number('revision').gt(afterRevision)]),
          ]),
        sort: (sort) => [
          sort.field('createdAt').desc(),
          sort.field('revision').desc(),
          sort.field('id').desc(),
        ],
        limit: options.limit ?? 200,
        ...(options.cursor ? { cursor: options.cursor } : {}),
      });
      const actors = records.flatMap((record) =>
        record.actorUserId ? [record.actorUserId] : [],
      );
      const names =
        deps.people && actors.length > 0
          ? await deps.people.names(conn, actors)
          : new Map<string, string>();
      return records.map((record) => {
        const parsed: unknown =
          typeof record.changes === 'string'
            ? JSON.parse(record.changes)
            : record.changes;
        return {
          id: record.id,
          agentId: record.agentId,
          revision: Number(record.revision),
          action: CHANGE_ACTIONS.includes(record.action as AgentChangeAction)
            ? (record.action as AgentChangeAction)
            : 'updated',
          actorUserId: record.actorUserId,
          actorName: record.actorUserId
            ? (names.get(record.actorUserId) ?? null)
            : null,
          changes: Array.isArray(parsed) ? (parsed as AgentFieldChange[]) : [],
          createdAt: iso(record.createdAt),
        };
      });
    },
  };
}
