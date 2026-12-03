/** The kind of an agent the Agent page shows, and what its rows and settings say of it. */
import { useTranslation } from '@nocobase/i18n/client';

import type { AgentView, AvailableModel } from '../../../shared/agents.js';
import { agentModelOf, TOOL_LABELS } from '../../../shared/model-catalog.js';

export type AgentKindName = 'chat' | 'coding';

export function kindOf(agent: Pick<AgentView, 'source'>): AgentKindName {
  return agent.source === 'service' ? 'chat' : 'coding';
}

/** A Chat Agent's service title, or a Coding Agent's tool label. */
export function sourceTitle(agent: AgentView): string {
  if (agent.chat) return agent.serviceTitle ?? agent.chat.modelService;
  return agent.tool ? (TOOL_LABELS[agent.tool] ?? agent.tool) : '';
}

/** The model id the agent answers with. */
export function modelIdOf(agent: AgentView): string | null {
  return agent.chat?.model ?? agentModelOf(agent).model ?? null;
}

/** Where a Coding Agent can run now, in a few words. */
export function useWhere(): (agent: AgentView) => string {
  const { t } = useTranslation();
  return ({ runners }) =>
    runners.team + runners.personal === 0
      ? t('agents.where.noneOnline')
      : runners.team > 0 && runners.personal > 0
        ? t('agents.where.both', {
            team: runners.team,
            personal: runners.personal,
          })
        : runners.team > 0
          ? t('agents.where.team', { count: runners.team })
          : t('agents.where.personal', { count: runners.personal });
}

/** A YAML scalar: JSON's quoting is YAML's too. */
const yamlValue = (value: string): string => JSON.stringify(value);

/** A key for an agent the configuration does not name yet: its name, lowercased, with dashes. */
function keyOf(agent: AgentView): string {
  if (agent.configKey) return agent.configKey;
  const slug = agent.name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 48);
  return slug || agent.id;
}

/** The agent as `agents.agents` in config.yml writes it: what "Copy configuration" copies. */
export function agentSnippet(agent: AgentView): string {
  const lines = [`${keyOf(agent)}:`];
  if (agent.chat)
    lines.push(
      `  chat: { service: ${yamlValue(agent.chat.modelService)}, model: ${yamlValue(agent.chat.model)} }`,
    );
  else if (agent.tool && agent.model)
    lines.push(
      `  coding: { tool: ${yamlValue(agent.tool)}, model: ${yamlValue(agent.model)} }`,
    );
  const name = agent.nameText?.values;
  if (name)
    lines.push(
      '  name:',
      ...Object.entries(name).map(
        ([locale, text]) => `    ${locale}: ${yamlValue(text)}`,
      ),
    );
  else lines.push(`  name: ${yamlValue(agent.name)}`);
  const description = agent.descriptionText?.values;
  if (description)
    lines.push(
      '  description:',
      ...Object.entries(description).map(
        ([locale, text]) => `    ${locale}: ${yamlValue(text)}`,
      ),
    );
  else if (agent.description)
    lines.push(`  description: ${yamlValue(agent.description)}`);
  if (agent.effort) lines.push(`  effort: ${agent.effort}`);
  if (agent.chat) lines.push(`  webSearch: ${agent.chat.webSearch}`);
  const permissionMode = agent.toolPolicy?.permissionMode;
  if (!agent.chat && permissionMode)
    lines.push(`  permissionMode: ${permissionMode}`);
  if (agent.chatRoles?.length)
    lines.push(`  chatRoles: [${agent.chatRoles.map(yamlValue).join(', ')}]`);
  lines.push(`  enabled: ${agent.status !== 'disabled'}`);
  return `${lines.join('\n')}\n`;
}

/** A reported model as `agents.agents` writes it. */
export function reportedModelSnippet(
  model: AvailableModel,
  locale: string | undefined,
): string {
  const key = `${model.tool}-${model.model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
  const description =
    (locale?.startsWith('zh') ? model.suggestion?.zh : model.suggestion?.en) ??
    '';
  return [
    `${key}:`,
    `  coding: { tool: ${JSON.stringify(model.tool)}, model: ${JSON.stringify(model.model)} }`,
    `  description: ${JSON.stringify(description)}`,
    '',
  ].join('\n');
}
