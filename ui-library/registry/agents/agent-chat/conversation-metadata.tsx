import {
  useAgentText,
  useFormatters,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ConversationDetail } from '@nocobase/app-plugin-agents/shared/conversations';
import { BotIcon, ServerIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { cn } from 'cn';
import { ConversationMetaChip } from './conversation-header.js';
import { useChatTranslation } from './chat-i18n.js';

export function ConversationMetadata({
  conversation,
  children,
}: {
  readonly conversation: ConversationDetail;
  readonly children?: ReactNode;
}): ReactElement {
  const text = useAgentText();
  const { t } = useChatTranslation();
  const name = text.name(conversation.agent) ?? t('chat.deletedAgent');
  // Only a Runner conversation already bound to a named runner shows one; online agents run on no runner.
  const runner = conversation.mode === 'online' ? null : conversation.runner;
  const runnerName = runner?.name ?? null;
  return (
    <>
      <ConversationMetaChip
        data-testid='chat-agent'
        title={name}
        className='max-w-40 shrink-0'
      >
        <BotIcon className='size-4 shrink-0' />
        <span className='truncate'>{name}</span>
      </ConversationMetaChip>
      {children}
      {runner && runnerName && (
        <ConversationMetaChip
          title={runnerName}
          data-testid='conversation-runner'
          data-status={runner.status}
        >
          <ServerIcon className='size-4 shrink-0' />
          <span className='truncate'>{runnerName}</span>
          <span
            className={cn(
              'size-2 shrink-0 rounded-full',
              runner.status === 'online'
                ? 'bg-emerald-500'
                : 'border-[1.5px] border-muted-foreground',
            )}
          />
        </ConversationMetaChip>
      )}
    </>
  );
}

/**
 * The page header's line under the title: the agent, where it runs (the bound runner with its state, or the agent's
 * model) and when the conversation started, then the application's own chips.
 */
export function ConversationMetaLine({
  conversation,
  children,
}: {
  readonly conversation: ConversationDetail;
  readonly children?: ReactNode;
}): ReactElement {
  const text = useAgentText();
  const format = useFormatters();
  const { t } = useChatTranslation();
  const name = text.name(conversation.agent) ?? t('chat.deletedAgent');
  const runner = conversation.mode === 'online' ? null : conversation.runner;
  const model = conversation.agent.shortName ?? conversation.agent.model;
  return (
    <div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 px-1 text-xs text-muted-foreground'>
      <span className='flex min-w-0 items-center gap-1.5 truncate'>
        <span data-testid='chat-agent' className='truncate' title={name}>
          {name}
        </span>
        {runner?.name ? (
          <>
            <span aria-hidden='true'>·</span>
            <span
              className='inline-flex min-w-0 items-center gap-1'
              title={runner.name}
              data-testid='conversation-runner'
              data-status={runner.status}
            >
              <span className='truncate'>{runner.name}</span>
              <span
                className={cn(
                  'size-1.5 shrink-0 rounded-full',
                  runner.status === 'online'
                    ? 'bg-emerald-500'
                    : 'border border-muted-foreground',
                )}
              />
            </span>
          </>
        ) : model ? (
          <>
            <span aria-hidden='true'>·</span>
            <span
              className='truncate'
              title={conversation.agent.modelTitle ?? model}
            >
              {model}
            </span>
          </>
        ) : null}
        <span aria-hidden='true'>·</span>
        <time className='shrink-0' dateTime={conversation.createdAt}>
          {t('chat.panel.page.startedAt', {
            time: format.dateTime(conversation.createdAt),
          })}
        </time>
      </span>
      {children}
    </div>
  );
}
