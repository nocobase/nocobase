/**
 * Who new conversations go to: the team's system default chat agent (`agSettings`, key `chat`) and each person's own
 * default (`agChatPreferences`), which also keeps the kind of runner their runs go to first (`runnerPreference`).
 */
import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

import type {
  ChatPreferences,
  ChatPreferencesPatch,
  ChatSettings,
  ChatSettingsPatch,
} from '../../../shared/conversations.js';
import {
  RUNNER_PREFERENCES,
  toRunnerPreference,
} from '../../../shared/conversations.js';
import type { Clock } from '../../kernel/clock.js';
import { forbidden, invalid } from '../../kernel/errors.js';
import type { TxRunner } from '../../kernel/tx.js';
import { asJson, jsonObject } from '../../kernel/values.js';
import type { AgentService } from '../agents/index.js';
import { PREFERRED_EFFORTS, type Agent } from '../../../shared/agents.js';
import { findAgent, lockAgentRow } from '../agents/index.js';
import { preferencesRepo, settingsRepo } from './conversation.store.js';

const CHAT_SETTINGS_KEY = 'chat';

export const ChatPreferencesPatchSchema: z.ZodType<ChatPreferencesPatch> = z
  .strictObject({
    defaultAgentId: z
      .string()
      .min(1)
      .max(64)
      .nullable()
      .describe('The default agent identifier.'),
    runnerPreference: z
      .enum(RUNNER_PREFERENCES)
      .describe(
        'Which kind of runner runs queued from now on go to first: auto, personal or team.',
      ),
    effort: z
      .enum(PREFERRED_EFFORTS)
      .nullable()
      .describe(
        'The reasoning effort new conversations take when none is chosen, where the agent offers it; null: each agent’s default.',
      ),
  })
  .partial();

export const ChatSettingsPatchSchema: z.ZodType<ChatSettingsPatch> = z
  .strictObject({
    defaultAgentId: z
      .string()
      .min(1)
      .max(64)
      .nullable()
      .describe('The default agent identifier.'),
  })
  .partial();

export interface ChatSettingsService {
  settings(conn?: DatabaseConnection): Promise<ChatSettings>;
  /** Who may change it is the route's concern (`agents.agents` manage). */
  updateSettings(
    byUserId: string,
    patch: ChatSettingsPatch,
  ): Promise<ChatSettings>;
  preferences(
    userId: string,
    conn?: DatabaseConnection,
  ): Promise<ChatPreferences>;
  /** The default agent must be one the person may wake. */
  updatePreferences(
    userId: string,
    patch: ChatPreferencesPatch,
  ): Promise<ChatPreferences>;
}

export function createChatSettingsService(deps: {
  readonly tx: TxRunner;
  readonly clock: Clock;
  readonly agents: Pick<AgentService, 'mayInvoke'>;
  readonly nativeAvailable: () => Promise<boolean>;
  /** The Chat Agents that can answer now, whoever may chat with them: the route checks the person's roles. */
  readonly chatAgents: () => Promise<readonly Agent[]>;
}): ChatSettingsService {
  const { tx, clock } = deps;

  async function readSettings(conn: DatabaseConnection): Promise<ChatSettings> {
    const row = await settingsRepo(conn).findOne({
      filter: { key: CHAT_SETTINGS_KEY },
    });
    const value = jsonObject(row?.value);
    return {
      defaultAgentId:
        typeof value.defaultAgentId === 'string' ? value.defaultAgentId : null,
    };
  }

  async function readPreferences(
    conn: DatabaseConnection,
    userId: string,
  ): Promise<ChatPreferences> {
    const row = await preferencesRepo(conn).findOne({ filter: { userId } });
    return {
      defaultAgentId: row?.defaultAgentId ?? null,
      runnerPreference: toRunnerPreference(row?.runnerPreference),
      effort: row?.effort ?? null,
    };
  }

  async function validateOnlineDefault(
    patch: ChatSettingsPatch,
  ): Promise<void> {
    if (patch.defaultAgentId === 'online' && !(await deps.nativeAvailable()))
      throw invalid('No enabled chat model is configured.', {
        field: 'defaultAgentId',
        reason: 'NO_CHAT_MODEL',
      });
  }

  return {
    settings: (conn) => readSettings(conn ?? tx.read()),

    updateSettings: async (byUserId, patch) => {
      // Nothing to change: answer without writing. Writing the whole row back would restore a default another manager
      // replaced meanwhile, possibly one since limited to roles, because this path takes no agent lock.
      if (patch.defaultAgentId === undefined) return readSettings(tx.read());
      await validateOnlineDefault(patch);
      return tx.run(async ({ conn }) => {
        const current = await readSettings(conn);
        const next: ChatSettings = { ...current, ...patch };
        if (
          patch.defaultAgentId !== undefined &&
          next.defaultAgentId !== null &&
          next.defaultAgentId !== 'online'
        ) {
          // Making it the default races limiting who may chat with it (`agent.service.ts`): both lock the agent's row
          // before reading the other's state, so the later one sees what the earlier one saved.
          await lockAgentRow(conn, next.defaultAgentId);
          const agent = await findAgent(conn, next.defaultAgentId);
          if (!agent || agent.status !== 'enabled')
            throw invalid('defaultAgentId names no enabled agent.', {
              field: 'defaultAgentId',
            });
          // Everyone's default: an agent only some roles may chat with cannot be it.
          if (agent.chatRoles?.length)
            throw invalid(
              'The team default agent must be one everyone may chat with.',
              { field: 'defaultAgentId', reason: 'AGENT_CHAT_LIMITED' },
            );
        }
        const now = clock.now().toISOString();
        const values = {
          value: asJson(next),
          updatedById: byUserId,
          updatedAt: now,
        };
        const existing = await settingsRepo(conn).findOne({
          filter: { key: CHAT_SETTINGS_KEY },
        });
        if (existing)
          await settingsRepo(conn).updateMany({
            filter: { key: CHAT_SETTINGS_KEY },
            values,
          });
        else
          await settingsRepo(conn).createOne({
            values: { key: CHAT_SETTINGS_KEY, ...values },
          });
        return next;
      });
    },

    preferences: (userId, conn) => readPreferences(conn ?? tx.read(), userId),

    updatePreferences: async (userId, patch) => {
      await validateOnlineDefault(patch);
      const chatAgents = patch.defaultAgentId ? await deps.chatAgents() : [];
      return tx.run(async ({ conn }) => {
        const current = await readPreferences(conn, userId);
        const next: ChatPreferences = { ...current, ...patch };
        if (
          patch.defaultAgentId !== undefined &&
          next.defaultAgentId !== null &&
          next.defaultAgentId !== 'online'
        ) {
          const agent = await findAgent(conn, next.defaultAgentId);
          if (!agent)
            throw invalid('defaultAgentId names no agent.', {
              field: 'defaultAgentId',
            });
          // A Chat Agent has a chat model instead of the runner models `mayInvoke` asks for.
          if (
            agent.source === 'service'
              ? !chatAgents.some((usable) => usable.id === agent.id)
              : !deps.agents.mayInvoke(agent, userId)
          )
            throw forbidden('You may not chat with this agent.');
        }
        const values = {
          defaultAgentId: next.defaultAgentId,
          runnerPreference:
            next.runnerPreference === 'auto' ? null : next.runnerPreference,
          effort: next.effort,
          updatedAt: clock.now().toISOString(),
        };
        const existing = await preferencesRepo(conn).findOne({
          filter: { userId },
        });
        if (existing)
          await preferencesRepo(conn).updateMany({
            filter: { userId },
            values,
          });
        else
          await preferencesRepo(conn).createOne({
            values: { userId, ...values },
          });
        return next;
      });
    },
  };
}
