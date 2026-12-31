/**
 * What a Chat Agent brings to a chat-panel conversation beyond its model: the team's default skills
 * (`GLOBAL_SKILL_TARGET`), loaded into the sandbox the way an application's scope names skills. Registered as a scope
 * so the skills come from code, never from the request that starts the chat.
 */
import type { ChatAgentModel } from '../../../shared/agents.js';
import { isReasoningLevel } from '../../../shared/models.js';
import { invalid } from '../../kernel/errors.js';
import type { OnlineAgentRealtimeOptions } from './types.js';
import { GLOBAL_SKILL_TARGET } from '../../../shared/skills.js';
import type { SkillService } from '../../core/skills/skill.service.js';
import type { OnlineAgentConfigurator } from './configuration.js';

export const CHAT_AGENT_SCOPE = 'agents.chatAgent';

export function registerChatAgentScope(
  configurator: OnlineAgentConfigurator,
  skills: Pick<SkillService, 'attached'>,
): void {
  configurator.registerOnlineAgentScope(CHAT_AGENT_SCOPE, async () => ({
    skill: await skills.attached(GLOBAL_SKILL_TARGET),
  }));
}

/** Expand the choice before configuration and backend selection. Web search is an opt-in capability. */
export function chatAgentOptions(
  options: OnlineAgentRealtimeOptions,
  chat: ChatAgentModel,
): OnlineAgentRealtimeOptions {
  if (options.projectId != null)
    throw invalid('Only Runner conversations can select a project.', {
      field: 'projectId',
    });
  const { modelService, model } = chat;
  if (
    options.selectedModel &&
    (options.selectedModel.modelService !== modelService ||
      options.selectedModel.model !== model)
  )
    throw invalid('selectedModel must match the selected Chat Agent.', {
      field: 'selectedModel',
    });
  return {
    ...options,
    ...(options.agentId ? { agentId: 'online' } : {}),
    selectedModel: { modelService, model },
    ...(options.thinking === undefined && isReasoningLevel(chat.effort)
      ? { thinking: chat.effort }
      : {}),
    ...(chat.webSearch ? {} : { webSearch: false }),
    extraScope: [...new Set([...(options.extraScope ?? []), CHAT_AGENT_SCOPE])],
  };
}
