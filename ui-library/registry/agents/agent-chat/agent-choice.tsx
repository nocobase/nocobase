import {
  thinkingLevelText,
  useAgentText,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ChatAgent } from '@nocobase/app-plugin-agents/shared/conversations';
import type {
  ModelRef,
  ModelService,
} from '@nocobase/app-plugin-agents/shared/models';
import type { ReactElement } from 'react';

import { AgentPicker, type AgentPickerModels } from '#components/agent-picker';

import { useAgentPickerLabels, useChatTranslation } from './chat-i18n.js';
import { ThinkingMenu, type ThinkingMenuProps } from './thinking-menu.js';

type ThinkingChoice = ThinkingMenuProps;

function modelSummary(
  thinking: ThinkingChoice | undefined,
  t: ReturnType<typeof useChatTranslation>['t'],
): AgentPickerModels['summary'] {
  if (!thinking) return undefined;
  return () => {
    // A level not chosen yet is left to the Agent's default, which the chat does not know.
    if (thinking.value === undefined) return null;
    const text = thinkingLevelText(thinking.value, t);
    return { text, label: t('chat.thinking.choose', { level: text }) };
  };
}

function modelSettings(
  thinking?: ThinkingChoice,
): AgentPickerModels['renderSettings'] {
  if (!thinking) return undefined;
  return () => <ThinkingMenu {...thinking} />;
}

export interface NewChatChoiceProps {
  readonly agents: readonly ChatAgent[];
  /** Whether a Chat Agent conversation can be started (the catalog's `chatAgentsAvailable`): its models are offered. */
  readonly chatAgentsAvailable: boolean;
  readonly agent: ChatAgent | null;
  readonly services: readonly ModelService[];
  readonly model: ModelRef | null;
  readonly thinking?: ThinkingChoice;
  readonly onModelChange: (model: ModelRef) => void;
  readonly onAgentChange: (agentId: string) => void;
  readonly modelsDisabled?: boolean;
  readonly disabled?: boolean;
}

/** Chat Agents are chosen by their models; Coding Agents retain the existing Agent row and all its metadata. */
export function NewChatChoice({
  agents,
  chatAgentsAvailable,
  agent,
  services,
  model,
  thinking,
  onModelChange,
  onAgentChange,
  modelsDisabled,
  disabled,
}: NewChatChoiceProps): ReactElement {
  const labels = useAgentPickerLabels();
  const { t } = useChatTranslation();
  const text = useAgentText();
  // Chat Agents are offered as the models they stand for; the picker's agents are the Coding Agents.
  const native = chatAgentsAvailable;
  const chatAgent = agent?.mode === 'online';
  return (
    <AgentPicker
      agents={agents.filter((item) => item.mode !== 'online')}
      value={chatAgent ? null : (agent?.id ?? null)}
      onSelect={onAgentChange}
      {...(native
        ? {
            models: {
              services,
              value: chatAgent ? model : null,
              onSelect: onModelChange,
              disabled: modelsDisabled ?? false,
              renderSettings: modelSettings(thinking),
              summary: modelSummary(thinking, t),
            },
          }
        : {})}
      agentName={(item) => text.name(item)}
      labels={{
        ...labels,
        modelPlaceholder:
          !modelsDisabled && !model
            ? t('chat.agents.defaultModel')
            : labels.modelPlaceholder,
      }}
      disabled={disabled ?? false}
      showHint={native ? false : undefined}
      appearance='toolbar'
      flat
      className='h-7 shrink px-1.5 @md:px-2'
      data-testid='chat-agent-picker'
    />
  );
}

/**
 * Existing native conversations may change their model, never their Agent: the same plain list as `NewChatChoice`, of
 * the Chat Agents the conversation allows.
 */
export function ConversationModelChoice({
  services,
  model,
  allowedModels,
  thinking,
  onModelChange,
  disabled,
}: {
  readonly services: readonly ModelService[];
  readonly model: ModelRef | null;
  readonly allowedModels?: readonly string[];
  readonly thinking?: ThinkingChoice;
  readonly onModelChange: (model: ModelRef) => void;
  readonly disabled: boolean;
}): ReactElement {
  const labels = useAgentPickerLabels();
  const { t } = useChatTranslation();
  const offered = services.map((service) => ({
    ...service,
    models: service.models.filter(
      (item) =>
        !allowedModels?.length ||
        allowedModels.includes(`${service.name}/${item.value}`),
    ),
  }));
  return (
    <AgentPicker
      agents={[]}
      value={null}
      onSelect={() => {}}
      models={{
        services: offered,
        value: model,
        onSelect: onModelChange,
        disabled,
        renderSettings: modelSettings(thinking),
        summary: modelSummary(thinking, t),
      }}
      labels={{
        ...labels,
        modelPlaceholder: model?.model ?? labels.modelPlaceholder,
        modelSwitch: t('chat.agents.modelOnlySwitch', {
          name: '{name}',
          service: '{service}',
        }),
      }}
      disabled={disabled}
      showHint={false}
      appearance='toolbar'
      flat
      className='h-7 shrink px-1.5 @md:px-2'
      data-testid='chat-model-picker'
    />
  );
}
