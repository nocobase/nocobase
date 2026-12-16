/**
 * Agents: one for each coding tool and model someone enabled, and the application's own (`ensureSystem`). A runner's
 * report (`syncRunner`) only auto-creates, already enabled, the combinations the application recommends
 * (`AgentDefaults.recommendedModels`); every other tool and model a runner reports only joins the available models
 * list (`GET /api/agents/availableModels`) until someone who manages agents creates one from it
 * (`createFromAvailable`) — this is deliberately narrower than "a tool reports it, an agent exists": one ACP tool
 * reporting hundreds of models once created hundreds of pending agents nobody wanted. Someone who manages agents
 * writes what an agent discovered from runners is good at, chooses its default reasoning effort and enables or
 * disables it (`update`); everything else about it is the application's, the same for each (`setDefaults`: its
 * instructions and business actions). Who may change an agent is the route's concern; the service checks the values
 * and the revision an edit was made against, and keeps the history of every change (`agent.history.ts`).
 *
 * Disabling an agent withdraws its queued runs and announces `agent.removed`, so the application lets go of the work
 * it gave the agent.
 */
import { createHash } from 'node:crypto';

import type { AgentTool } from '@nocobase/agent-protocol';
import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

import {
  AGENT_ACTION_SCOPES,
  effortsFor,
  normalizeChatRoles,
  MAX_MODEL_ENTRIES,
  type Agent,
  type AgentChange,
  type AgentName,
  type AgentPatch,
  type ChatAgentCreateInput,
  type ChatAgentModel,
  type RunnerAgentCreateInput,
  type SystemAgentInput,
} from '../../../shared/agents.js';
import {
  isReasoningLevel,
  REASONING_LEVELS,
  type ModelServiceView,
} from '../../../shared/models.js';
import {
  uniqueAgentName,
  agentNameOf,
  catalogEntry,
  normalizeModel,
  type CatalogModel,
} from '../../../shared/model-catalog.js';
import { reportedModels, type Runner } from '../../../shared/runners.js';
import type { Clock } from '../../kernel/clock.js';
import { invalid, notFound, ProtocolError } from '../../kernel/errors.js';
import type { IdSource } from '../../kernel/ids.js';
import type { People } from '../../kernel/people.js';
import type { Tx, TxRunner } from '../../kernel/tx.js';
import { cleanList } from '../../kernel/values.js';
import { teamDefaultAgentId } from '../conversations/conversation.store.js';
import {
  diffAgents,
  listChanges,
  recordChange,
  type HistoryOptions,
} from './agent.history.js';
import {
  agentDirectory,
  agentNamesOf,
  agentsRepo,
  findAgent,
  insertAgent,
  isRemoved,
  listAgents,
  lockAgentRow,
  reviseAgent,
  updateAgent,
  type AgentRecord,
} from './agent.store.js';

/** What changing an agent accepts. */
export const AgentPatchSchema: z.ZodType<AgentPatch> = z.strictObject({
  actionScope: z
    .enum(AGENT_ACTION_SCOPES)
    .optional()
    .describe(
      'How business actions are bounded: `caller_business` follows the waking user’s non-settings, non-human-only business actions; `custom` intersects `actions` with the waking user’s permissions.',
    ),
  actions: z
    .array(z.string().min(1))
    .optional()
    .describe('The permitted action keys from the agent action catalog.'),
  name: z.string().trim().max(200).optional().meta({
    description: 'Its name; an empty name restores the generated one.',
  }),
  description: z.string().max(10_000).nullable().optional().meta({
    description:
      'What it is good at: the project manager hands it work by this. Required to enable it.',
  }),
  effort: z.string().trim().max(32).nullable().optional().meta({
    description:
      "Its default reasoning effort, one of its tool's; null for the tool's default.",
  }),
  enabled: z
    .boolean()
    .optional()
    .meta({ description: 'Offer it work, or stop offering it.' }),
  chatRoles: z
    .array(z.string().trim().min(1).max(255))
    .max(100)
    .nullable()
    .optional()
    .meta({
      description:
        'Who may chat with it: null or an empty list for every signed-in person, else the keys of the permission sets (roles) whose members may. Managers of agents always may.',
    }),
  webSearch: z.boolean().optional().meta({
    description: 'A Chat Agent: whether it may search the web.',
  }),
  permissionMode: z.enum(['plan', 'acceptEdits', 'bypass']).optional().meta({
    description:
      'A Coding Agent: `plan` reads only, `acceptEdits` edits its working directory, `bypass` is unrestricted.',
  }),
  expectedRevision: z
    .number()
    .int()
    .min(1)
    .describe('The revision last read; reject if the record has changed.'),
});

/** What adding Chat Agents accepts. */
export const ChatAgentCreateSchema: z.ZodType<ChatAgentCreateInput> =
  z.strictObject({
    modelService: z.string().trim().min(1).max(200).meta({
      description: 'The model service whose chat models become Chat Agents.',
    }),
    agents: z
      .array(
        z.strictObject({
          model: z.string().trim().min(1).max(200).meta({
            description: 'One of the service’s chat models.',
          }),
          description: z.string().max(10_000).nullable().optional().meta({
            description: 'What it is good at, shown where people pick it.',
          }),
          effort: z.enum(REASONING_LEVELS).nullable().optional().meta({
            description:
              "Its default thinking level; null or absent for the provider's default.",
          }),
          chatRoles: z
            .array(z.string().trim().min(1).max(255))
            .max(100)
            .nullable()
            .optional()
            .meta({
              description:
                'Who may chat with it: null or empty for every signed-in person, else permission set keys.',
            }),
          actionScope: z.enum(AGENT_ACTION_SCOPES).optional().meta({
            description:
              'How business actions are bounded; `caller_business` when absent (or `custom` if `actions` is provided).',
          }),
          actions: z.array(z.string().min(1)).optional().meta({
            description:
              'Initial permitted action keys when `actionScope` is `custom`.',
          }),
          enabled: z.boolean().optional().meta({
            description: 'Whether it starts enabled; true when absent.',
          }),
        }),
      )
      .min(1)
      .max(50),
  });

/** What every agent discovered from runners is: the application's instructions and business actions. */
export interface AgentDefaults {
  readonly instructions: string | null;
  readonly actions: readonly string[];
  /** Suggested descriptions by tool and normalized model id; never written by applyDefaults. */
  readonly modelDescriptions?: Readonly<
    Partial<Record<AgentTool, Readonly<Record<string, CatalogModel['goodAt']>>>>
  >;
  /**
   * Tool and model combinations the application wants enabled as soon as a runner reports them signed in, instead of
   * only listed for someone to create from (`AgentService.createFromAvailable`). A combination already kept as an
   * agent, enabled or not, is left exactly as it is: the list only ever creates, never re-enables or reconfigures.
   */
  readonly recommendedModels?: readonly {
    readonly tool: AgentTool;
    readonly model: string;
  }[];
}

const NO_DEFAULTS: AgentDefaults = { instructions: null, actions: [] };

/** The suggested description for a tool and model: the application's own list, else the model catalog's. */
function suggestionOf(
  defaults: AgentDefaults,
  tool: AgentTool,
  model: string,
): CatalogModel['goodAt'] | null {
  return (
    defaults.modelDescriptions?.[tool]?.[normalizeModel(tool, model)] ??
    catalogEntry(tool, model)?.goodAt ??
    null
  );
}

/** How often a runner's report refreshes when its tools and models were last seen. */
const REPORT_REFRESH_MS = 10 * 60_000;

/** How many runs of one discovered agent may run at once: as many as the runners' slots allow. */
const RUNNER_AGENT_CONCURRENCY = 100;

/** How many attempts a run of any agent gets. */
const AGENT_ATTEMPTS = 3;

/** The effort a discovered agent starts with: `medium` when its tool takes it, else the tool's default. */
function initialEffort(tool: AgentTool): string | null {
  return effortsFor({ tool }).includes('medium') ? 'medium' : null;
}

/** The fixed id of the Chat Agent of a model service's model: one Chat Agent per service and model. */
export function chatAgentId(modelService: string, model: string): string {
  const hash = createHash('sha256')
    .update(`${modelService}\u0000${model}`)
    .digest('hex')
    .slice(0, 24);
  return `chat-${hash}`;
}

/** The name a Chat Agent starts with: its service's title and the model's label (`DeepSeek · deepseek-v4`). */
export function chatAgentName(
  service: Pick<ModelServiceView, 'title'>,
  model: { readonly value: string; readonly label?: string },
): string {
  return `${service.title} · ${model.label || model.value}`.slice(0, 200);
}

/** The fixed id of the agent of a tool and model, so two runners reporting it at once create one. */
export function runnerAgentId(tool: AgentTool, model: string): string {
  const hash = createHash('sha256')
    .update(`${tool}\u0000${model}`)
    .digest('hex')
    .slice(0, 20);
  return `runner-${tool}-${hash}`;
}

export interface AgentService {
  /** The agents not removed, by name. */
  list(): Promise<Agent[]>;
  /** 404 when absent or removed. */
  get(id: string): Promise<Agent>;
  /** Any agent by id, a removed one included (runs name it), read on `conn`. */
  find(conn: DatabaseConnection, id: string): Promise<Agent | null>;
  /** The names of agents by id, removed ones included, read on `conn`. */
  names(
    conn: DatabaseConnection,
    ids: readonly string[],
  ): Promise<Map<string, string>>;
  /** Every agent's name, removed ones and the application's own included, read on `conn`. */
  /** Every agent's name, removed ones included; with `ids`, only those agents'. */
  directory(
    conn: DatabaseConnection,
    ids?: readonly string[],
  ): Promise<AgentName[]>;
  /** The agent when it can be given work: enabled, with a tool and model, read on `conn`. */
  findWorkable(conn: DatabaseConnection, id: string): Promise<Agent | null>;
  /** The agents that can be given work, by name, read on `conn`. */
  listActive(conn: DatabaseConnection): Promise<Agent[]>;
  /**
   * Changes what an agent discovered from runners is good at, its default effort or whether it is enabled, as
   * `byUserId`, when it is still at `patch.expectedRevision`: 409 `REVISION_CONFLICT` with the current
   * `metadata.revision` otherwise. What it is good at is optional, whether it is enabled or not. The application's own
   * agents are changed through the application (400 `AGENT_MANAGED`). A patch that changes nothing changes no revision.
   */
  update(
    id: string,
    byUserId: string | null,
    patch: AgentPatch,
  ): Promise<Agent>;
  /**
   * Keeps an agent of the application's own as `input` says, creating it the first time; enabled, and recorded in its
   * history when something changed.
   */
  ensureSystem(
    input: SystemAgentInput,
    byUserId?: string | null,
  ): Promise<Agent>;
  /**
   * What `runner` reports, in the transaction of its report: an agent for each tool and model it has signed in that
   * the application recommends, already enabled, and when the others were last reported.
   */
  syncRunner(unit: Tx, runner: Runner): Promise<void>;
  /** Where every discovered agent's instructions and business actions come from; returns what removes it. */
  setDefaults(provider: () => AgentDefaults): () => void;
  /** The application's suggested description, falling back to the model catalog. */
  suggestion(
    this: void,
    tool: AgentTool,
    model: string,
  ): CatalogModel['goodAt'] | null;
  /** The tool and model combinations the application auto-enables when a runner reports them (`AgentDefaults.recommendedModels`). */
  recommended(): readonly {
    readonly tool: AgentTool;
    readonly model: string;
  }[];
  /** Writes the current defaults to every discovered agent that differs; answers how many changed. */
  applyDefaults(options?: { preserveInstructions?: boolean }): Promise<number>;
  /**
   * Creates and enables an agent for a tool and model nobody has kept one for yet, from the available models list
   * (`GET /api/agents/availableModels`): 400 `AGENT_EXISTS` when one already exists (enabled or disabled),
   * `EFFORT_UNSUPPORTED` for an effort its tool does not take. What it is good at is optional.
   */
  createFromAvailable(
    input: RunnerAgentCreateInput,
    byUserId: string | null,
  ): Promise<Agent>;
  /**
   * Adds a Chat Agent for each of a model service's chat models in `input`: 400 `SERVICE_UNAVAILABLE` for a service
   * that does not exist or is turned off, `MODEL_UNAVAILABLE` for a model it does not offer as a chat model,
   * `AGENT_EXISTS` for a model that already has one. A removed one is added again with what `input` says.
   */
  createChatAgents(
    input: ChatAgentCreateInput,
    byUserId: string | null,
  ): Promise<Agent[]>;
  /** Removes a Chat Agent; its conversations stay readable. A Coding Agent is disabled instead (400 `AGENT_MANAGED`). */
  remove(id: string, byUserId: string | null): Promise<void>;
  /** The agent's history, newest first; with `afterRevision`, the changes made after that revision. 404 when absent. */
  history(id: string, options?: HistoryOptions): Promise<AgentChange[]>;
  /** Records in the agent's history, on `conn`, that one of its variables was added, changed or removed. */
  noteVariable(
    conn: DatabaseConnection,
    agentId: string,
    variable: {
      readonly name: string;
      readonly change: 'added' | 'changed' | 'removed';
      readonly byUserId: string | null;
    },
  ): Promise<void>;
  /** Whether work may be given to the agent: it is enabled, with a tool and model. Anyone may wake such an agent. */
  mayInvoke(agent: Agent, userId: string): boolean;
}

export interface AgentServiceDeps {
  readonly tx: TxRunner;
  readonly ids: IdSource;
  readonly clock: Clock;
  /** Names of the people in the history. */
  readonly people: People;
  /** The model services, for adding Chat Agents: which exist, are on, and which chat models each offers. */
  readonly modelServices?: () => Promise<readonly ModelServiceView[]>;
  /** The agent's runs: disabling it withdraws its queued runs. */
  readonly owned?: {
    readonly withdrawQueued: (
      unit: Tx,
      agentId: string,
      byUserId: string | null,
    ) => Promise<void>;
  };
}

/** Thrown inside an update's transaction when the patch changes nothing, to roll the raised revision back. */
class Unchanged extends Error {
  public constructor(public readonly agent: Agent) {
    super('unchanged');
  }
}

function revisionConflict(current: number): Error {
  return new ProtocolError(
    'REVISION_CONFLICT',
    'The agent was changed by someone else since you opened it. Reload it to see what changed, then make your change again.',
    { revision: current },
  );
}

/** Whether work may be given to the agent: enabled, with at least one tool and model. */
export function isWorkable(agent: Agent): boolean {
  return agent.status === 'enabled' && agent.modelEntries.length > 0;
}

/** The tools and models a runner reports signed in, normalized, each once. */
export function reportedCombos(
  runner: Runner,
): { readonly tool: AgentTool; readonly model: string }[] {
  const tools = [...new Set(runner.tools.map((tool) => tool.kind))];
  return tools.flatMap((tool) =>
    reportedModels(runner, tool).map((model) => ({ tool, model })),
  );
}

export function createAgentService(deps: AgentServiceDeps): AgentService {
  const { tx, ids, clock, people } = deps;
  let defaults: () => AgentDefaults = () => NO_DEFAULTS;

  const require = async (
    conn: DatabaseConnection,
    id: string,
  ): Promise<Agent> => {
    const agent = await findAgent(conn, id);
    if (!agent || (await isRemoved(conn, id))) throw notFound('Agent');
    return agent;
  };

  const removed = (unit: Tx, agent: Agent, byUserId: string | null): void =>
    unit.emit({
      type: 'agent.removed',
      agentId: agent.id,
      name: agent.name,
      reason: 'disabled',
      byUserId,
    });

  /** The defaults as stored: the instructions, and the actions each once. */
  const currentDefaults = (): AgentDefaults => {
    const value = defaults();
    return {
      instructions: value.instructions,
      actions: cleanList(value.actions),
    };
  };

  /** The name a new agent of `tool` and `model` is saved with (`uniqueAgentName`), against the non-removed agents. */
  async function newAgentName(
    conn: DatabaseConnection,
    tool: AgentTool,
    model: string,
    displayModel: string | undefined,
  ): Promise<string> {
    const base = agentNameOf(tool, model, displayModel);
    const clashes = await agentsRepo(conn).findMany({
      filter: (f) =>
        f.and([f.string('name').startsWith(base), f.date('deletedAt').empty()]),
    });
    const taken = new Set(clashes.map((record) => record.name));
    return uniqueAgentName(
      tool,
      model,
      (name) => taken.has(name),
      displayModel,
    );
  }

  /** The name an agent is given when someone clears theirs: the one it was created with. */
  async function defaultNameOf(agent: Agent): Promise<string | null> {
    if (agent.source === 'runner' && agent.tool)
      return agentNameOf(agent.tool, agent.model ?? '');
    if (agent.source !== 'service' || !agent.chat) return null;
    const chat = agent.chat;
    const service = (await deps.modelServices?.())?.find(
      (item) => item.name === chat.modelService,
    );
    return chatAgentName(
      service ?? { title: chat.modelService },
      service?.models.find((item) => item.value === chat.model) ?? {
        value: chat.model,
      },
    );
  }

  async function createRunnerAgent(
    unit: Tx,
    tool: AgentTool,
    model: string,
    now: string,
    displayModel: string | undefined,
  ): Promise<boolean> {
    const id = runnerAgentId(tool, model);
    const { instructions, actions } = currentDefaults();
    const description = suggestionOf(defaults(), tool, model)?.en ?? null;
    const name = await newAgentName(unit.conn, tool, model, displayModel);
    try {
      // A savepoint: another runner's report creating the same agent at once leaves this transaction usable.
      await unit.conn.transaction((conn) =>
        insertAgent(conn, {
          id,
          name,
          description,
          nameText: null,
          descriptionText: null,
          avatar: null,
          type: 'runner',
          source: 'runner',
          status: 'enabled',
          tool,
          model: model || null,
          modelEntries: [
            { tool, model: model || null, effort: initialEffort(tool) },
          ],
          instructions,
          runnerIds: [],
          actionScope: 'caller_business',
          actions: [...actions],
          access: 'everyone',
          ownerUserId: 'system',
          maxConcurrentRuns: RUNNER_AGENT_CONCURRENCY,
          maxAttempts: AGENT_ATTEMPTS,
          toolPolicy: null,
          lastReportedAt: now,
          createdAt: now,
          updatedAt: now,
        }),
      );
    } catch (error) {
      if (await agentsRepo(unit.conn).findOne({ filter: { id } })) return false;
      throw error;
    }
    await recordChange(unit.conn, {
      id: ids.next(),
      agentId: id,
      revision: 1,
      action: 'created',
      actorUserId: null,
      changes: [],
      createdAt: now,
    });
    return true;
  }

  return {
    list: () => listAgents(tx.read()),
    get: (id) => require(tx.read(), id),
    find: findAgent,
    names: agentNamesOf,
    directory: agentDirectory,
    async findWorkable(conn, id) {
      const agent = await findAgent(conn, id);
      if (!agent || !isWorkable(agent) || (await isRemoved(conn, id)))
        return null;
      return agent;
    },
    async listActive(conn) {
      return (await listAgents(conn)).filter(isWorkable);
    },
    async update(id, byUserId, patch) {
      const current = await require(tx.read(), id);
      if (current.source === 'system')
        throw invalid(
          'This agent is kept by the application: change it in the application’s settings.',
          { reason: 'AGENT_MANAGED' },
        );
      const isChat = current.source === 'service';
      const effort = patch.effort === undefined ? undefined : patch.effort;
      const entry = current.modelEntries[0];
      if (isChat && effort && !isReasoningLevel(effort))
        throw invalid(
          `A Chat Agent takes no thinking level ${effort}: use one of ${REASONING_LEVELS.join(', ')}.`,
          { reason: 'EFFORT_UNSUPPORTED' },
        );
      if (!isChat && effort && entry && !effortsFor(entry).includes(effort))
        throw invalid(
          `${entry.tool} takes no reasoning effort ${effort}: use one of ${effortsFor(entry).join(', ')}.`,
          { reason: 'EFFORT_UNSUPPORTED' },
        );
      if (isChat && patch.permissionMode !== undefined)
        throw invalid('A Chat Agent has no coding tool permissions.', {
          reason: 'FIELD_UNSUPPORTED',
          field: 'permissionMode',
        });
      if (!isChat && patch.webSearch !== undefined)
        throw invalid('A Coding Agent searches the web through its tool.', {
          reason: 'FIELD_UNSUPPORTED',
          field: 'webSearch',
        });
      const description =
        patch.description === undefined
          ? current.description
          : patch.description?.trim()
            ? patch.description.trim()
            : null;
      const status =
        patch.enabled === undefined
          ? current.status
          : patch.enabled
            ? 'enabled'
            : 'disabled';
      // An empty name goes back to the default, read before the transaction: the services are read on their own.
      const defaultName =
        patch.name !== undefined && !patch.name.trim()
          ? await defaultNameOf(current)
          : null;
      try {
        return await tx.run(async (unit) => {
          const { conn, emit } = unit;
          const limiting =
            patch.chatRoles !== undefined &&
            normalizeChatRoles(patch.chatRoles) !== null;
          // Limiting who may chat with it races making it the team default (`chat-settings.ts`): both lock the
          // agent's row before reading the other's state, so the later one sees what the earlier one saved.
          if (limiting) await lockAgentRow(conn, id);
          const before = await require(conn, id);
          if (patch.expectedRevision !== before.revision)
            throw revisionConflict(before.revision);
          // The team's default is everyone's: it stays open to everyone while it is the default.
          if (limiting && (await teamDefaultAgentId(conn)) === id)
            throw invalid(
              'The team default agent must stay open to everyone: choose another team default first.',
              { field: 'chatRoles', reason: 'AGENT_TEAM_DEFAULT' },
            );
          const now = clock.now().toISOString();
          const modelEntries: readonly unknown[] =
            isChat && before.chat
              ? [
                  {
                    ...before.chat,
                    ...(effort === undefined ? {} : { effort }),
                    ...(patch.webSearch === undefined
                      ? {}
                      : { webSearch: patch.webSearch }),
                  } satisfies ChatAgentModel,
                ]
              : (effort === undefined
                  ? [...before.modelEntries]
                  : before.modelEntries.map((item, index) =>
                      index === 0 ? { ...item, effort } : item,
                    )
                ).slice(0, MAX_MODEL_ENTRIES);
          const name =
            patch.name === undefined
              ? undefined
              : patch.name.trim() || defaultName || before.name;
          if (
            !(await reviseAgent(conn, id, before.revision, {
              ...(name === undefined ? {} : { name, nameText: null }),
              ...(patch.permissionMode === undefined
                ? {}
                : {
                    toolPolicy: {
                      ...(before.toolPolicy ?? {}),
                      permissionMode: patch.permissionMode,
                    },
                  }),
              description,
              descriptionText:
                description === before.description && before.descriptionText
                  ? {
                      key: before.descriptionText.key,
                      ns: before.descriptionText.ns,
                    }
                  : null,
              status,
              modelEntries: [...modelEntries],
              ...(patch.actionScope === undefined
                ? {}
                : { actionScope: patch.actionScope }),
              ...(patch.actions === undefined
                ? {}
                : { actions: cleanList(patch.actions) }),
              ...(patch.chatRoles === undefined
                ? {}
                : { chatRoles: normalizeChatRoles(patch.chatRoles) }),
              updatedAt: now,
            }))
          )
            throw revisionConflict((await require(conn, id)).revision);
          const after = await require(conn, id);
          const changes = diffAgents(before, after);
          if (changes.length === 0) throw new Unchanged(before);
          await recordChange(conn, {
            id: ids.next(),
            agentId: id,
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
          if (before.status === 'enabled' && after.status !== 'enabled') {
            await deps.owned?.withdrawQueued(unit, id, byUserId);
            removed(unit, after, byUserId);
          }
          emit({ type: 'agent.changed', agentId: id });
          return after;
        });
      } catch (error) {
        if (error instanceof Unchanged) return error.agent;
        throw error;
      }
    },
    ensureSystem: (input, byUserId = null) =>
      tx.run(async ({ conn, emit }) => {
        const now = clock.now().toISOString();
        const values = {
          name: input.name,
          nameText: input.nameText ? { ...input.nameText } : null,
          description: input.description,
          instructions: input.instructions,
          actions: cleanList(input.actions),
          modelEntries: input.modelEntries
            .slice(0, MAX_MODEL_ENTRIES)
            .map((entry) => ({ ...entry })),
        };
        const before = await findAgent(conn, input.id);
        if (!before) {
          await insertAgent(conn, {
            id: input.id,
            ...values,
            descriptionText: null,
            avatar: null,
            type: 'runner',
            source: 'system',
            status: 'enabled',
            tool: null,
            model: null,
            runnerIds: [],
            access: 'everyone',
            ownerUserId: 'system',
            maxConcurrentRuns: RUNNER_AGENT_CONCURRENCY,
            maxAttempts: AGENT_ATTEMPTS,
            toolPolicy: null,
            lastReportedAt: null,
            createdAt: now,
            updatedAt: now,
          });
          await recordChange(conn, {
            id: ids.next(),
            agentId: input.id,
            revision: 1,
            action: 'created',
            actorUserId: byUserId,
            changes: [],
            createdAt: now,
          });
          emit({ type: 'agent.changed', agentId: input.id });
          return (await findAgent(conn, input.id))!;
        }
        const unchanged =
          !(await isRemoved(conn, input.id)) &&
          before.source === 'system' &&
          before.status === 'enabled' &&
          before.name === values.name &&
          JSON.stringify(before.nameText) === JSON.stringify(values.nameText) &&
          before.description === values.description &&
          before.instructions === values.instructions &&
          JSON.stringify(before.actions) === JSON.stringify(values.actions) &&
          JSON.stringify(before.modelEntries) ===
            JSON.stringify(
              values.modelEntries.map((entry) => ({
                tool: entry.tool,
                model: entry.model ?? null,
                effort: entry.effort ?? null,
              })),
            );
        if (unchanged) return before;
        await reviseAgent(conn, input.id, before.revision, {
          ...values,
          source: 'system',
          status: 'enabled',
          archivedAt: null,
          deletedAt: null,
          updatedAt: now,
        });
        const after = (await findAgent(conn, input.id))!;
        await recordChange(conn, {
          id: ids.next(),
          agentId: input.id,
          revision: after.revision,
          action: 'updated',
          actorUserId: byUserId,
          changes: diffAgents(before, after),
          createdAt: now,
        });
        emit({ type: 'agent.changed', agentId: input.id });
        return after;
      }),
    async syncRunner(unit, runner) {
      const combos = reportedCombos(runner);
      if (combos.length === 0) return;
      const now = clock.now();
      const nowText = now.toISOString();
      const known = new Map<string, AgentRecord>();
      // Several selected ACP tools can each report 256 models. Bound SQL parameters and OR depth on every dialect.
      for (let offset = 0; offset < combos.length; offset += 200) {
        const batch = combos.slice(offset, offset + 200);
        const records = await agentsRepo(unit.conn).findMany({
          filter: (f) =>
            f.or(
              batch.map((combo) =>
                f.string('id').eq(runnerAgentId(combo.tool, combo.model)),
              ),
            ),
        });
        for (const record of records) known.set(record.id, record);
      }
      const recommended = new Set(
        (defaults().recommendedModels ?? []).map(
          (item) => `${item.tool}\u0000${item.model}`,
        ),
      );
      const created: string[] = [];
      const stale: string[] = [];
      for (const combo of combos) {
        const id = runnerAgentId(combo.tool, combo.model);
        const record = known.get(id);
        if (!record) {
          // Everything else a runner signs in to only joins the available models list (`AgentService.createFromAvailable`
          // builds its rows); creating one per reported model is how one ACP tool once produced hundreds of pending agents.
          if (!recommended.has(`${combo.tool}\u0000${combo.model}`)) continue;
          if (
            await createRunnerAgent(
              unit,
              combo.tool,
              combo.model,
              nowText,
              runner.tools
                .find((tool) => tool.kind === combo.tool)
                ?.models?.find((model) => model.id === combo.model)?.name,
            )
          )
            created.push(id);
          continue;
        }
        if (
          !record.lastReportedAt ||
          now.getTime() - Date.parse(record.lastReportedAt) >= REPORT_REFRESH_MS
        )
          stale.push(id);
      }
      for (let offset = 0; offset < stale.length; offset += 200) {
        const batch = stale.slice(offset, offset + 200);
        await agentsRepo(unit.conn).updateMany({
          filter: (f) => f.or(batch.map((id) => f.string('id').eq(id))),
          values: { lastReportedAt: nowText },
        });
      }
      for (const id of created)
        unit.emit({ type: 'agent.changed', agentId: id });
    },
    setDefaults(provider) {
      defaults = provider;
      return () => {
        if (defaults === provider) defaults = () => NO_DEFAULTS;
      };
    },
    suggestion(tool, model) {
      return suggestionOf(defaults(), tool, model);
    },
    recommended() {
      return defaults().recommendedModels ?? [];
    },
    async createFromAvailable(input, byUserId) {
      const tool = input.tool;
      const model = input.model;
      const description = input.description?.trim() || null;
      const efforts = effortsFor({ tool });
      const effort =
        input.effort === undefined
          ? initialEffort(tool)
          : input.effort
            ? input.effort
            : null;
      if (effort && !efforts.includes(effort))
        throw invalid(
          `${tool} takes no reasoning effort ${effort}: use one of ${efforts.join(', ')}.`,
          { reason: 'EFFORT_UNSUPPORTED' },
        );
      return tx.run(async (unit) => {
        const { conn, emit } = unit;
        const id = runnerAgentId(tool, model);
        if (await agentsRepo(conn).findOne({ filter: { id } }))
          throw invalid(
            'An agent for this tool and model already exists: enable it from the agent list instead.',
            { reason: 'AGENT_EXISTS' },
          );
        const now = clock.now().toISOString();
        const name = await newAgentName(conn, tool, model, input.displayModel);
        const { instructions, actions } = currentDefaults();
        const actionScope =
          input.actionScope ??
          (input.actions !== undefined ? 'custom' : 'caller_business');
        const initialActions =
          input.actions !== undefined ? cleanList(input.actions) : [...actions];
        await insertAgent(conn, {
          id,
          name,
          description,
          nameText: null,
          descriptionText: null,
          avatar: null,
          type: 'runner',
          source: 'runner',
          status: 'enabled',
          tool,
          model: model || null,
          modelEntries: [{ tool, model: model || null, effort }],
          instructions,
          runnerIds: [],
          actionScope,
          actions: initialActions,
          access: 'everyone',
          ownerUserId: 'system',
          maxConcurrentRuns: RUNNER_AGENT_CONCURRENCY,
          maxAttempts: AGENT_ATTEMPTS,
          toolPolicy: null,
          // It came from the available models list, built from current reports: treat creation itself as a report.
          lastReportedAt: now,
          createdAt: now,
          updatedAt: now,
        });
        await recordChange(conn, {
          id: ids.next(),
          agentId: id,
          revision: 1,
          action: 'created',
          actorUserId: byUserId,
          changes: [],
          createdAt: now,
        });
        emit({ type: 'agent.changed', agentId: id });
        return (await findAgent(conn, id))!;
      });
    },
    async createChatAgents(input, byUserId) {
      const service = (await deps.modelServices?.())?.find(
        (item) => item.name === input.modelService,
      );
      if (!service || !service.enabled)
        throw invalid(
          'This model service does not exist or is turned off: turn it on under Model services first.',
          { reason: 'SERVICE_UNAVAILABLE', field: 'modelService' },
        );
      const seen = new Set<string>();
      for (const item of input.agents) {
        if (seen.has(item.model))
          throw invalid(`${item.model} is listed twice.`, {
            reason: 'MODEL_DUPLICATE',
            field: 'agents',
          });
        seen.add(item.model);
        const offered = service.models.find(
          (model) => model.value === item.model && model.kind === 'chat',
        );
        if (!offered)
          throw invalid(
            `${service.title} offers no chat model ${item.model}: add it to the service first.`,
            { reason: 'MODEL_UNAVAILABLE', field: 'agents' },
          );
      }
      return tx.run(async ({ conn, emit }) => {
        const now = clock.now().toISOString();
        const created: Agent[] = [];
        const defaultActions = currentDefaults().actions;
        for (const item of input.agents) {
          const id = chatAgentId(service.name, item.model);
          const existing = await agentsRepo(conn).findOne({ filter: { id } });
          if (existing && existing.deletedAt === null)
            throw invalid(
              `${service.title} · ${item.model} is already a Chat Agent.`,
              { reason: 'AGENT_EXISTS', field: 'agents' },
            );
          const model = service.models.find(
            (option) => option.value === item.model,
          )!;
          const actionScope =
            item.actionScope ??
            (item.actions !== undefined ? 'custom' : 'caller_business');
          const initialActions =
            item.actions !== undefined
              ? cleanList(item.actions)
              : [...defaultActions];
          const values = {
            name: chatAgentName(service, model),
            description: item.description?.trim() || null,
            nameText: null,
            descriptionText: null,
            avatar: null,
            type: 'online',
            source: 'service',
            status: item.enabled === false ? 'disabled' : 'enabled',
            tool: null,
            model: item.model,
            modelEntries: [
              {
                modelService: service.name,
                model: item.model,
                effort: item.effort ?? null,
                webSearch: true,
              } satisfies ChatAgentModel,
            ],
            instructions: null,
            runnerIds: [],
            actionScope,
            actions: initialActions,
            access: 'everyone',
            ownerUserId: 'system',
            maxConcurrentRuns: RUNNER_AGENT_CONCURRENCY,
            maxAttempts: AGENT_ATTEMPTS,
            toolPolicy: null,
            lastReportedAt: null,
            updatedAt: now,
          } as const;
          let revision = 1;
          if (existing) {
            // Added again after it was removed: the same id, so its old conversations find it.
            revision = Number(existing.revision) + 1;
            await updateAgent(conn, id, {
              ...values,
              modelEntries: [...values.modelEntries],
              runnerIds: [],
              actions: [...initialActions],
              chatRoles: normalizeChatRoles(item.chatRoles),
              archivedAt: null,
              deletedAt: null,
              revision,
            });
          } else {
            await insertAgent(conn, {
              id,
              ...values,
              modelEntries: [...values.modelEntries],
              runnerIds: [],
              actions: [...initialActions],
              createdAt: now,
            });
            if (item.chatRoles?.length)
              await updateAgent(conn, id, {
                chatRoles: normalizeChatRoles(item.chatRoles),
              });
          }
          await recordChange(conn, {
            id: ids.next(),
            agentId: id,
            revision,
            action: 'created',
            actorUserId: byUserId,
            changes: [],
            createdAt: now,
          });
          emit({ type: 'agent.changed', agentId: id });
          created.push((await findAgent(conn, id))!);
        }
        return created;
      });
    },
    async remove(id, byUserId) {
      const current = await require(tx.read(), id);
      if (current.source !== 'service')
        throw invalid(
          'Only a Chat Agent is removed: disable a Coding Agent instead.',
          { reason: 'AGENT_MANAGED' },
        );
      await tx.run(async (unit) => {
        const { conn, emit } = unit;
        await lockAgentRow(conn, id);
        if ((await teamDefaultAgentId(conn)) === id)
          throw invalid(
            'This agent is the team default: choose another team default first.',
            { reason: 'AGENT_TEAM_DEFAULT' },
          );
        const before = await require(conn, id);
        const now = clock.now().toISOString();
        await updateAgent(conn, id, {
          status: 'disabled',
          deletedAt: now,
          updatedAt: now,
          revision: before.revision + 1,
        });
        await recordChange(conn, {
          id: ids.next(),
          agentId: id,
          revision: before.revision + 1,
          action: 'archived',
          actorUserId: byUserId,
          changes: [],
          createdAt: now,
        });
        removed(unit, before, byUserId);
        emit({ type: 'agent.changed', agentId: id });
      });
    },
    async applyDefaults(options = {}) {
      const { instructions, actions } = currentDefaults();
      return tx.run(async ({ conn, emit }) => {
        const records = await agentsRepo(conn).findMany({
          filter: (f) =>
            f.and([
              f.string('source').eq('runner'),
              f.date('deletedAt').empty(),
            ]),
        });
        let changed = 0;
        for (const record of records) {
          const agent = (await findAgent(conn, record.id))!;
          if (
            (options.preserveInstructions ||
              agent.instructions === instructions) &&
            JSON.stringify(agent.actions) === JSON.stringify(actions)
          )
            continue;
          await updateAgent(conn, record.id, {
            ...(options.preserveInstructions ? {} : { instructions }),
            actions: [...actions],
            updatedAt: clock.now().toISOString(),
          });
          emit({ type: 'agent.changed', agentId: record.id });
          changed += 1;
        }
        return changed;
      });
    },
    async history(id, options = {}) {
      const conn = tx.read();
      await require(conn, id);
      return listChanges(conn, people, id, options);
    },
    async noteVariable(conn, agentId, variable) {
      const agent = await findAgent(conn, agentId);
      if (!agent) return;
      await recordChange(conn, {
        id: ids.next(),
        agentId,
        revision: agent.revision,
        action: 'variables',
        actorUserId: variable.byUserId,
        changes: [
          {
            field: 'variable',
            name: variable.name,
            change: variable.change,
          },
        ],
        createdAt: clock.now().toISOString(),
      });
    },
    mayInvoke: (agent) => isWorkable(agent),
  };
}
