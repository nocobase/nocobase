/**
 * What a Chat Agent brings to a chat-panel conversation beyond its model: the team's default skills
 * (`GLOBAL_SKILL_TARGET`), loaded into the sandbox the way an application's scope names skills. Registered as a scope
 * so the skills come from code, never from the request that starts the chat.
 */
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
