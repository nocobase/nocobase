import { BotIcon, SquareIcon } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

import { MessageItem } from '#extensions/nocobase-agent-chat/message-item';
import { cn } from 'cn';

import {
  PROCESS_SCENARIOS,
  type ProcessScenario,
} from './agent-chat-process-scenarios.js';

const zh =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('lang') === 'zh-CN';
const L = (en: string, cn: string): string => (zh ? cn : en);

const agentName = (agentId: string | undefined): string =>
  agentId === 'online'
    ? L('Online agent', '在线 Agent')
    : L('Coding agent', '编码 Agent');

async function noApproval(): Promise<void> {}
async function noRetry(): Promise<void> {}

/** One scenario in a frame as wide as the chat panel: its header, its messages and the composer's corner. */
function Frame({
  scenario,
}: {
  readonly scenario: ProcessScenario;
}): ReactElement {
  return (
    <section
      className='flex flex-col gap-1.5'
      data-process-scenario={scenario.key}
    >
      <h3 className='text-[13px] font-semibold'>{scenario.title}</h3>
      {scenario.note ? (
        <p className='-mt-1 text-xs text-muted-foreground'>{scenario.note}</p>
      ) : null}
      <div className='flex w-full max-w-[420px] flex-col overflow-hidden rounded-xl border bg-background text-foreground'>
        <div className='flex h-10 items-center gap-2 border-b px-3 text-sm font-medium'>
          <span className='min-w-0 flex-1 truncate'>
            {scenario.conversation}
          </span>
          <span className='inline-flex items-center gap-1 rounded-full border px-2 text-[11px] font-normal text-muted-foreground'>
            <BotIcon className='size-3' aria-hidden='true' />
            {agentName(scenario.messages.at(-1)?.message.metadata?.agentId)}
          </span>
        </div>
        <ol
          role='log'
          className='flex min-w-0 flex-col gap-4 px-4 py-3'
          aria-label={scenario.title}
        >
          {scenario.messages.map((entry) => (
            <MessageItem
              key={entry.message.id}
              message={entry.message}
              agentName={agentName}
              streaming={entry.streaming ?? false}
              working={entry.working ?? false}
              {...(entry.failure
                ? {
                    failure: {
                      started: entry.failure.started,
                      ...(entry.failure.retry ? { onRetry: noRetry } : {}),
                      ...(entry.failure.sendAgain ? { sendAgain: true } : {}),
                    },
                  }
                : {})}
              {...(entry.approval ? { onApproval: noApproval } : {})}
            />
          ))}
        </ol>
        <div className='mx-3 mb-3 flex items-center justify-between rounded-lg border px-3 py-2 text-xs text-muted-foreground'>
          <span>
            {L(
              'Ask, or describe the work to organize…',
              '提问，或者描述要安排的工作…',
            )}
          </span>
          {scenario.running ? (
            <span className='grid size-5 place-items-center rounded-full bg-foreground'>
              <SquareIcon
                className='size-2 fill-background text-background'
                aria-hidden='true'
              />
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Every state of an agent's reply in the chat, each in a panel-wide frame: at work, finished, needing the person,
 * failed, edge cases, system messages and dark mode. The frames render the block's `MessageItem` with sample replies
 * (`agent-chat-process-scenarios.ts`). `?theme=dark` shows the whole page dark; `?group=<key>` only one group.
 */
export function AgentChatProcessDemo(): ReactElement {
  const params = new URLSearchParams(window.location.search);
  const [dark, setDark] = useState(params.get('theme') === 'dark');
  const only = params.get('group');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);
  return (
    <div className='min-h-svh bg-muted/40 px-4 py-5 text-foreground sm:px-7'>
      <header className='mb-4 flex flex-wrap items-center gap-3'>
        <h1 className='text-lg font-semibold'>
          {L('Agent chat · every state of a reply', 'Agent 会话 · 全部状态')}
        </h1>
        <button
          type='button'
          className='rounded-md border bg-background px-2 py-0.5 text-xs'
          onClick={() => setDark((value) => !value)}
          aria-pressed={dark}
        >
          {L('Dark mode', '深色模式')}
        </button>
      </header>
      {PROCESS_SCENARIOS.filter(
        (group) => only === null || group.key === only,
      ).map((group) => (
        <section
          key={group.key}
          className='mb-8'
          data-process-group={group.key}
        >
          <h2 className='mb-3 text-base font-semibold'>{group.title}</h2>
          <div
            className={cn(
              'grid grid-cols-1 items-start gap-5',
              'md:grid-cols-[repeat(auto-fill,minmax(380px,420px))]',
            )}
          >
            {group.scenarios.map((scenario) => (
              <Frame key={scenario.key} scenario={scenario} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
