/**
 * What a new conversation offers before the first message: a few questions to start from, which fill the composer,
 * and, in the side panel, the person's three latest conversations with what each waits on, one click from reopening;
 * "All" opens the history.
 */
import type { ReactElement } from 'react';

import {
  chatIsRunning,
  useConversationList,
} from '@nocobase/app-plugin-agents/client/chat';
import { Button } from '#components/ui/button';
import { MessageSquareIcon } from 'lucide-react';
import { useChatTranslation } from './chat-i18n.js';

const SUGGESTIONS = ['summarize', 'draft', 'find'] as const;

export function EmptyStarters({
  insertText,
  onOpen,
  onAll,
}: {
  readonly insertText: (text: string) => void;
  /** Reopens one of the latest conversations; without it they are not listed. */
  readonly onOpen?: (conversationId: string) => void;
  readonly onAll?: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <div className='mt-4 flex w-full max-w-sm flex-col gap-4 text-left'>
      <div className='flex flex-col gap-1.5' data-testid='chat-suggestions'>
        {SUGGESTIONS.map((key) => (
          <Button
            key={key}
            variant='outline'
            size='sm'
            className='h-auto justify-start py-1.5 text-left whitespace-normal'
            onClick={() => insertText(t(`chat.starters.${key}`))}
          >
            {t(`chat.starters.${key}`)}
          </Button>
        ))}
      </div>
      {onOpen ? <RecentConversations onOpen={onOpen} onAll={onAll} /> : null}
    </div>
  );
}

function RecentConversations({
  onOpen,
  onAll,
}: {
  readonly onOpen: (conversationId: string) => void;
  readonly onAll?: () => void;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const list = useConversationList({ archived: false });
  const items = (list.data?.pages[0]?.items ?? []).slice(0, 3);
  if (items.length === 0) return null;
  return (
    <section className='flex flex-col gap-0.5' data-testid='chat-recent'>
      <div className='flex items-center justify-between'>
        <h3 className='text-xs font-medium text-muted-foreground'>
          {t('chat.starters.recent')}
        </h3>
        {onAll ? (
          <Button
            variant='link'
            size='xs'
            className='h-auto p-0'
            onClick={onAll}
          >
            {t('chat.starters.all')}
          </Button>
        ) : null}
      </div>
      <ul className='flex flex-col'>
        {items.map((item) => {
          const status = item.needsYou
            ? 'waiting'
            : chatIsRunning(item)
              ? 'running'
              : null;
          return (
            <li key={item.id}>
              <button
                type='button'
                onClick={() => onOpen(item.id)}
                className='flex w-full min-w-0 items-center gap-2 rounded-md px-1 py-1.5 text-left text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
              >
                {status ? (
                  <span
                    aria-hidden='true'
                    className={
                      status === 'waiting'
                        ? 'size-2 shrink-0 rounded-full bg-[color:var(--status-warning)]'
                        : 'size-2 shrink-0 rounded-full bg-primary'
                    }
                  />
                ) : (
                  <MessageSquareIcon
                    className='size-3.5 shrink-0 text-muted-foreground'
                    aria-hidden='true'
                  />
                )}
                <span className='min-w-0 flex-1 truncate'>
                  {item.title ?? t('chat.starters.untitled')}
                </span>
                {status ? (
                  <span className='shrink-0 text-xs text-muted-foreground'>
                    {t(`chat.starters.${status}`)}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
