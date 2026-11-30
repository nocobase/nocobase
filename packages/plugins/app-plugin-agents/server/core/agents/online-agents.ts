/**
 * Agents reached over a model API (`source: 'online'`, `shared/online-agents.ts`): created, changed and removed by who
 * manages agents. The built-in assistant (`online`) cannot be removed; restoring it returns its model and what it may
 * use to the built-in settings, keeping its name, purpose, instructions and who may chat with it. Every change raises
 * the agent's revision and lands in its history, like the other agents' (`agent.history.ts`).
 *
 * Whether a model service, model or skill exists is the caller's check (`OnlineAgentDeps.check`), made before the
 * transaction: they belong to other services.
 */
import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

import {
  normalizeChatRoles,
  type Agent,
  type AgentPatch,
} from '../../../shared/agents.js';
import { REASONING_LEVELS } from '../../../shared/models.js';
import {
  BUILTIN_ONLINE_AGENT_ID,
  BUILTIN_ONLINE_AGENT_SETTINGS,
  MAX_ONLINE_INSTRUCTIONS,
  MAX_ONLINE_OPENER_LENGTH,
  MAX_ONLINE_OPENERS,
  MAX_ONLINE_SKILLS,
  NEW_ONLINE_AGENT_SETTINGS,
  ONLINE_AGENT_ID_PREFIX,
  ONLINE_APP_DATA_MODES,
  type OnlineAgentCreateInput,
  type OnlineAgentSettings,
  type OnlineAgentSettingsInput,
} from '../../../shared/online-agents.js';
import type { Clock } from '../../kernel/clock.js';
import { invalid, notFound } from '../../kernel/errors.js';
import type { IdSource } from '../../kernel/ids.js';
import type { Tx, TxRunner } from '../../kernel/tx.js';
import { teamDefaultAgentId } from '../conversations/conversation.store.js';
import { diffAgents, recordChange } from './agent.history.js';
import { revisionConflict } from './agent.service.js';
import {
  findAgent,
  insertAgent,
  isRemoved,
  lockAgentRow,
  reviseAgent,
} from './agent.store.js';

const roles = z
  .array(z.string().trim().min(1).max(255))
  .max(100)
  .nullable()
  .optional()
  .meta({
    description:
      'Who may chat with it: null or an empty list for every signed-in person, else the keys of the permission sets (roles) whose members may.',
  });

/** An online agent's changeable settings; each one is changed only when named. */
const settingsShape = {
  modelService: z.string().trim().min(1).max(64).nullable().optional().meta({
    description:
      'Its model service; null, with a null model, to follow the default chat model.',
  }),
  model: z.string().trim().min(1).max(200).nullable().optional().meta({
    description: 'Its chat model of that service; null with the service.',
  }),
  allowModelSwitch: z.boolean().optional().meta({
    description:
      'Whether people may change the model during a conversation, to another chat model of the same service.',
  }),
  thinking: z.enum(REASONING_LEVELS).nullable().optional().meta({
    description: "Its thinking level; null for the provider's default.",
  }),
  webSearch: z
    .boolean()
    .optional()
    .meta({ description: 'Whether it may search the web.' }),
  attachments: z
    .boolean()
    .optional()
    .meta({ description: 'Whether it reads the files people attach.' }),
  appData: z.enum(ONLINE_APP_DATA_MODES).optional().meta({
    description:
      "How it reaches the application's data, always as the person chatting: off, read or write.",
  }),
  skills: z
    .array(z.string().trim().min(1).max(64))
    .max(MAX_ONLINE_SKILLS)
    .optional()
    .meta({ description: 'The skills it loads when needed, by skill id.' }),
  openers: z
    .array(z.string().trim().max(MAX_ONLINE_OPENER_LENGTH))
    .max(MAX_ONLINE_OPENERS)
    .optional()
    .meta({
      description:
        'Up to three example requests a new conversation offers; empty ones are dropped.',
    }),
};

export const OnlineAgentSettingsInputSchema: z.ZodType<OnlineAgentSettingsInput> =
  z.strictObject(settingsShape).meta({ id: 'AgentsOnlineAgentSettingsInput' });

/** Creating an online agent (`POST /api/agents`). */
export const OnlineAgentCreateSchema: z.ZodType<OnlineAgentCreateInput> = z
  .strictObject({
    name: z.string().trim().min(1).max(200),
    description: z
      .string()
      .trim()
      .min(1)
      .max(10_000)
      .meta({ description: 'What it is good at, shown where people pick it.' }),
    avatar: z.string().trim().max(500).nullable().optional(),
    instructions: z.string().max(MAX_ONLINE_INSTRUCTIONS).nullable().optional(),
    chatRoles: roles,
    enabled: z
      .boolean()
      .optional()
      .meta({ description: 'Offer it in conversations; true by default.' }),
    online: z.strictObject({
      ...settingsShape,
      modelService: z.string().trim().min(1).max(64).nullable(),
      model: z.string().trim().min(1).max(200).nullable(),
    }),
  })
  .meta({ id: 'AgentsOnlineAgentCreate' });

export interface OnlineAgentDeps {
  readonly tx: TxRunner;
  readonly ids: IdSource;
  readonly clock: Clock;
  /** Refuses settings naming a model service, model or skill that does not exist (400). */
  readonly check?: (settings: OnlineAgentSettings) => Promise<void>;
}

export interface OnlineAgents {
  /** Creates an online agent, enabled unless said otherwise. */
  create(
    input: OnlineAgentCreateInput,
    byUserId: string | null,
  ): Promise<Agent>;
  /**
   * Changes an online agent made against `patch.expectedRevision` (409 `REVISION_CONFLICT` otherwise). A reasoning
   * effort belongs to agents on runners (400).
   */
  update(
    id: string,
    byUserId: string | null,
    patch: AgentPatch,
  ): Promise<Agent>;
  /** Removes an online agent other than the built-in assistant (400 `AGENT_BUILTIN`) or the team default. */
  remove(id: string, byUserId: string | null): Promise<void>;
  /** Restores the built-in assistant's model and what it may use. */
  reset(
    id: string,
    byUserId: string | null,
    expectedRevision: number,
  ): Promise<Agent>;
}

/** `settings` with the named changes; a model service and its model change together. */
export function mergeOnlineSettings(
  current: OnlineAgentSettings,
  input: OnlineAgentSettingsInput,
): OnlineAgentSettings {
  const namesService = input.modelService !== undefined;
  const namesModel = input.model !== undefined;
  if (namesService !== namesModel)
    throw invalid('Name the model service and the model together.', {
      field: namesService ? 'model' : 'modelService',
    });
  const modelService = namesService
    ? (input.modelService ?? null)
    : current.modelService;
  const model = namesModel ? (input.model ?? null) : current.model;
  if ((modelService === null) !== (model === null))
    throw invalid(
      'Choose both a model service and a model, or neither to follow the default chat model.',
      { field: 'model' },
    );
  return {
    builtin: current.builtin,
    modelService,
    model,
    allowModelSwitch: input.allowModelSwitch ?? current.allowModelSwitch,
    thinking: input.thinking === undefined ? current.thinking : input.thinking,
    webSearch: input.webSearch ?? current.webSearch,
    attachments: input.attachments ?? current.attachments,
    appData: input.appData ?? current.appData,
    skills: input.skills ? [...new Set(input.skills)] : current.skills,
    openers: input.openers
      ? input.openers.filter((opener) => opener.trim() !== '')
      : current.openers,
  };
}

const text = (value: string | null | undefined): string | null =>
  value?.trim() ? value.trim() : null;

export function createOnlineAgents(deps: OnlineAgentDeps): OnlineAgents {
  const { tx, ids, clock } = deps;

  const require = async (
    conn: DatabaseConnection,
    id: string,
  ): Promise<Agent & { readonly online: OnlineAgentSettings }> => {
    const agent = await findAgent(conn, id);
    if (!agent || agent.source !== 'online' || (await isRemoved(conn, id)))
      throw notFound('Agent');
    return agent as Agent & { readonly online: OnlineAgentSettings };
  };

  /** Writes `values` against `before`'s revision and records what changed; the agent as it is now. */
  async function revise(
    unit: Tx,
    before: Agent,
    byUserId: string | null,
    values: Parameters<typeof reviseAgent>[3],
  ): Promise<Agent> {
    const { conn, emit } = unit;
    const now = clock.now().toISOString();
    if (
      !(await reviseAgent(conn, before.id, before.revision, {
        ...values,
        updatedAt: now,
      }))
    )
      throw revisionConflict((await require(conn, before.id)).revision);
    const after = await require(conn, before.id);
    const changes = diffAgents(before, after);
    if (changes.length === 0) throw new Unchanged(before);
    await recordChange(conn, {
      id: ids.next(),
      agentId: before.id,
      revision: after.revision,
      action:
        before.status !== after.status
          ? after.status === 'enabled'
            ? 'enabled'
            : 'disabled'
          : 'updated',
      actorUserId: byUserId,
      changes,
      createdAt: now,
    });
    if (before.status === 'enabled' && after.status !== 'enabled')
      emit({
        type: 'agent.removed',
        agentId: before.id,
        name: after.name,
        reason: 'disabled',
        byUserId,
      });
    emit({ type: 'agent.changed', agentId: before.id });
    return after;
  }

  async function unchangedOr(work: () => Promise<Agent>): Promise<Agent> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof Unchanged) return error.agent;
      throw error;
    }
  }

  return {
    async create(input, byUserId) {
      const settings = mergeOnlineSettings(
        NEW_ONLINE_AGENT_SETTINGS,
        input.online,
      );
      await deps.check?.(settings);
      const id = `${ONLINE_AGENT_ID_PREFIX}${ids.next()}`;
      return tx.run(async ({ conn, emit }) => {
        const now = clock.now().toISOString();
        await insertAgent(conn, {
          id,
          name: input.name.trim(),
          description: input.description.trim(),
          nameText: null,
          descriptionText: null,
          avatar: text(input.avatar),
          type: 'online',
          source: 'online',
          status: input.enabled === false ? 'disabled' : 'enabled',
          tool: null,
          model: null,
          modelEntries: [],
          instructions: text(input.instructions),
          runnerIds: [],
          actions: [],
          access: 'everyone',
          ownerUserId: byUserId ?? 'system',
          maxConcurrentRuns: 2,
          maxAttempts: 3,
          toolPolicy: null,
          lastReportedAt: null,
          chatRoles: normalizeChatRoles(input.chatRoles ?? null),
          onlineSettings: settings,
          createdAt: now,
          updatedAt: now,
        });
        const created = await require(conn, id);
        await recordChange(conn, {
          id: ids.next(),
          agentId: id,
          revision: created.revision,
          action: 'created',
          actorUserId: byUserId,
          changes: [],
          createdAt: now,
        });
        emit({ type: 'agent.changed', agentId: id });
        return created;
      });
    },

    async update(id, byUserId, patch) {
      const current = await require(tx.read(), id);
      if (patch.effort !== undefined)
        throw invalid('Online agents take a thinking level, not an effort.', {
          field: 'effort',
          reason: 'EFFORT_UNSUPPORTED',
        });
      if (patch.name !== undefined && !patch.name.trim())
        throw invalid('Name the agent.', { field: 'name' });
      if (
        patch.instructions &&
        patch.instructions.length > MAX_ONLINE_INSTRUCTIONS
      )
        throw invalid('The instructions are too long.', {
          field: 'instructions',
        });
      const settings = patch.online
        ? mergeOnlineSettings(current.online, patch.online)
        : current.online;
      if (patch.online) await deps.check?.(settings);
      const description =
        patch.description === undefined
          ? current.description
          : text(patch.description);
      const status =
        patch.enabled === undefined
          ? current.status
          : patch.enabled
            ? 'enabled'
            : 'disabled';
      if (status === 'enabled' && !description)
        throw invalid('Write what the agent is good at before enabling it.', {
          reason: 'GOOD_AT_REQUIRED',
        });
      return unchangedOr(() =>
        tx.run(async (unit) => {
          const limiting =
            patch.chatRoles !== undefined &&
            normalizeChatRoles(patch.chatRoles) !== null;
          if (limiting) await lockAgentRow(unit.conn, id);
          const before = await require(unit.conn, id);
          if (patch.expectedRevision !== before.revision)
            throw revisionConflict(before.revision);
          if (limiting && (await teamDefaultAgentId(unit.conn)) === id)
            throw invalid(
              'The team default agent must stay open to everyone: choose another team default first.',
              { field: 'chatRoles', reason: 'AGENT_TEAM_DEFAULT' },
            );
          const name =
            patch.name === undefined ? before.name : patch.name.trim();
          return revise(unit, before, byUserId, {
            name,
            // An application's wording stays translated until someone writes their own.
            nameText:
              name === before.name && before.nameText
                ? { key: before.nameText.key, ns: before.nameText.ns }
                : null,
            description,
            descriptionText:
              description === before.description && before.descriptionText
                ? {
                    key: before.descriptionText.key,
                    ns: before.descriptionText.ns,
                  }
                : null,
            ...(patch.avatar === undefined
              ? {}
              : { avatar: text(patch.avatar) }),
            ...(patch.instructions === undefined
              ? {}
              : { instructions: text(patch.instructions) }),
            status,
            ...(patch.chatRoles === undefined
              ? {}
              : { chatRoles: normalizeChatRoles(patch.chatRoles) }),
            onlineSettings: settings,
          });
        }),
      );
    },

    async remove(id, byUserId) {
      await tx.run(async ({ conn, emit }) => {
        await lockAgentRow(conn, id);
        const agent = await require(conn, id);
        if (agent.online.builtin || id === BUILTIN_ONLINE_AGENT_ID)
          throw invalid(
            'The built-in assistant cannot be removed; disable it instead.',
            {
              reason: 'AGENT_BUILTIN',
            },
          );
        if ((await teamDefaultAgentId(conn)) === id)
          throw invalid(
            'The team default agent cannot be removed: choose another team default first.',
            { reason: 'AGENT_TEAM_DEFAULT' },
          );
        const now = clock.now().toISOString();
        if (
          !(await reviseAgent(conn, id, agent.revision, {
            status: 'disabled',
            deletedAt: now,
            updatedAt: now,
          }))
        )
          throw revisionConflict(agent.revision);
        await recordChange(conn, {
          id: ids.next(),
          agentId: id,
          revision: agent.revision + 1,
          action: 'archived',
          actorUserId: byUserId,
          changes: [],
          createdAt: now,
        });
        emit({
          type: 'agent.removed',
          agentId: id,
          name: agent.name,
          reason: 'deleted',
          byUserId,
        });
        emit({ type: 'agent.changed', agentId: id });
      });
    },

    async reset(id, byUserId, expectedRevision) {
      const current = await require(tx.read(), id);
      if (!current.online.builtin)
        throw invalid('Only the built-in assistant has settings to restore.', {
          reason: 'AGENT_NOT_BUILTIN',
        });
      return unchangedOr(() =>
        tx.run(async (unit) => {
          const before = await require(unit.conn, id);
          if (expectedRevision !== before.revision)
            throw revisionConflict(before.revision);
          return revise(unit, before, byUserId, {
            onlineSettings: {
              ...BUILTIN_ONLINE_AGENT_SETTINGS,
              openers: before.online.openers,
            },
          });
        }),
      );
    },
  };
}

/** Thrown inside a change's transaction when it changes nothing, to roll the raised revision back. */
class Unchanged extends Error {
  public constructor(public readonly agent: Agent) {
    super('unchanged');
  }
}
